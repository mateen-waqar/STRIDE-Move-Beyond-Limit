import crypto from 'crypto';
import mongoose from 'mongoose';
import Cart from '../models/Cart.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { ensureDatabaseConnected, isValidObjectId } from '../utils/dbCheck.js';
import { calculateShippingFee } from '../utils/pricing.js';
import { getStoreSettings } from '../utils/storeSettings.js';
import {
  cancelOrderAndRestoreStock,
  CUSTOMER_CANCELLABLE_STATUSES,
  isTransactionUnsupportedError,
} from '../utils/orderWorkflow.js';

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `STR-${datePart}-${randPart}`;
}

const formatPrice = (amount) => `PKR ${amount.toLocaleString('en-US')}`;

/** Stops an order whose total is not the one the customer was looking at. */
function assertExpectedTotal(expectedTotal, total) {
  if (expectedTotal === undefined || expectedTotal === total) return;
  const err = new Error(
    `Your total is now ${formatPrice(total)}, not ${formatPrice(expectedTotal)}. A price, the ` +
      'delivery fee or your bag has changed. Check your order, then place it again.'
  );
  err.statusCode = 409;
  throw err;
}

function validateShippingAddress(addr) {
  if (!addr || typeof addr !== 'object') {
    return 'Shipping address is required.';
  }
  const required = [
    ['fullName', 'Full name'],
    ['email', 'Email'],
    ['phone', 'Phone number'],
    ['address', 'Street address'],
    ['city', 'City'],
    ['province', 'Province'],
  ];
  for (const [key, label] of required) {
    if (!addr[key] || !String(addr[key]).trim()) {
      return `${label} is required.`;
    }
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(addr.email).trim())) {
    return 'Please provide a valid email address.';
  }
  return null;
}

function buildSanitizedAddress(addr) {
  return {
    fullName: String(addr.fullName).trim(),
    email: String(addr.email).trim().toLowerCase(),
    phone: String(addr.phone).trim(),
    address: String(addr.address).trim(),
    city: String(addr.city).trim(),
    province: String(addr.province).trim(),
    postalCode: addr.postalCode ? String(addr.postalCode).trim() : '',
  };
}

async function prepareValidatedOrderItems(cartItems, session = null) {
  const snapshots = [];

  for (const item of cartItems) {
    const query = Product.findById(item.product);
    if (session) query.session(session);
    const product = await query;

    if (!product || product.status !== 'active') {
      const err = new Error('One or more items in your bag are no longer available.');
      err.statusCode = 400;
      throw err;
    }

    const sizeEntry = product.sizes.find((s) => s.size === item.size);
    if (!sizeEntry) {
      const err = new Error(`Selected size "${item.size}" is no longer available for ${product.name}.`);
      err.statusCode = 400;
      throw err;
    }

    if (!Number.isInteger(item.quantity) || item.quantity < 1) {
      const err = new Error(`Invalid quantity for ${product.name}.`);
      err.statusCode = 400;
      throw err;
    }

    if (sizeEntry.stock < item.quantity) {
      const err = new Error(
        `Insufficient stock for ${product.name} (${item.size}). Available: ${sizeEntry.stock}.`
      );
      err.statusCode = 400;
      throw err;
    }

    snapshots.push({
      product: product._id,
      name: product.name,
      price: product.price,
      image: product.images?.[0] || '',
      size: item.size,
      color: item.color || 'Default',
      quantity: item.quantity,
      lineTotal: product.price * item.quantity,
    });
  }

  return snapshots;
}

/**
 * POST /api/orders
 * Creates a Cash on Delivery (COD) order using server-calculated totals. The browser sends the
 * total it showed as `expectedTotal`, only so a changed total is confirmed before it is charged.
 */
export async function createOrder(req, res, next) {
  try {
    const addressError = validateShippingAddress(req.body.shippingAddress);
    if (addressError) {
      return res.status(400).json({ success: false, message: addressError });
    }

    const { expectedTotal } = req.body;
    if (expectedTotal !== undefined && !Number.isFinite(expectedTotal)) {
      return res.status(400).json({ success: false, message: 'The order total is not valid.' });
    }

    if (!ensureDatabaseConnected(res)) return;

    const shippingAddress = buildSanitizedAddress(req.body.shippingAddress);
    const storeSettings = await getStoreSettings();
    let createdOrder = null;

    // 1. Attempt MongoDB ACID transaction (supported on Atlas / Replica Sets)
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        const cart = await Cart.findOne({ user: req.user._id }).session(session);
        if (!cart || cart.items.length === 0) {
          const err = new Error('Your shopping bag is empty.');
          err.statusCode = 400;
          throw err;
        }

        const snapshots = await prepareValidatedOrderItems(cart.items, session);

        // Atomically decrement stock inside transaction
        for (const item of snapshots) {
          const updated = await Product.findOneAndUpdate(
            {
              _id: item.product,
              status: 'active',
              sizes: { $elemMatch: { size: item.size, stock: { $gte: item.quantity } } },
            },
            { $inc: { 'sizes.$.stock': -item.quantity } },
            { session, returnDocument: 'after' }
          );

          if (!updated) {
            const err = new Error(
              `Insufficient stock for ${item.name} (${item.size}). Please update your bag.`
            );
            err.statusCode = 400;
            throw err;
          }
        }

        const subtotal = snapshots.reduce((sum, i) => sum + i.lineTotal, 0);
        const shippingFee = calculateShippingFee(subtotal, storeSettings);
        const total = subtotal + shippingFee;
        assertExpectedTotal(expectedTotal, total);

        const [order] = await Order.create(
          [
            {
              orderNumber: generateOrderNumber(),
              user: req.user._id,
              items: snapshots,
              shippingAddress,
              subtotal,
              shippingFee,
              total,
              paymentMethod: 'COD',
              paymentStatus: 'pending',
              orderStatus: 'pending',
            },
          ],
          { session }
        );

        cart.items = [];
        await cart.save({ session });
        createdOrder = order;
      });
    } catch (txError) {
      if (!isTransactionUnsupportedError(txError)) {
        throw txError;
      }

      // 2. Safe atomic fallback with compensating rollback for standalone MongoDB
      const cart = await Cart.findOne({ user: req.user._id });
      if (!cart || cart.items.length === 0) {
        return res.status(400).json({ success: false, message: 'Your shopping bag is empty.' });
      }

      const snapshots = await prepareValidatedOrderItems(cart.items);
      const decremented = [];

      try {
        for (const item of snapshots) {
          const updated = await Product.findOneAndUpdate(
            {
              _id: item.product,
              status: 'active',
              sizes: { $elemMatch: { size: item.size, stock: { $gte: item.quantity } } },
            },
            { $inc: { 'sizes.$.stock': -item.quantity } },
            { returnDocument: 'after' }
          );

          if (!updated) {
            const err = new Error(
              `Insufficient stock for ${item.name} (${item.size}). Please update your bag.`
            );
            err.statusCode = 400;
            throw err;
          }
          decremented.push(item);
        }

        const subtotal = snapshots.reduce((sum, i) => sum + i.lineTotal, 0);
        const shippingFee = calculateShippingFee(subtotal, storeSettings);
        const total = subtotal + shippingFee;
        assertExpectedTotal(expectedTotal, total);

        createdOrder = await Order.create({
          orderNumber: generateOrderNumber(),
          user: req.user._id,
          items: snapshots,
          shippingAddress,
          subtotal,
          shippingFee,
          total,
          paymentMethod: 'COD',
          paymentStatus: 'pending',
          orderStatus: 'pending',
        });

        cart.items = [];
        await cart.save();
      } catch (fallbackError) {
        // Undo the order and any stock deductions if a later step failed
        if (createdOrder) {
          await Order.deleteOne({ _id: createdOrder._id });
        }
        for (const item of decremented) {
          await Product.updateOne(
            { _id: item.product, 'sizes.size': item.size },
            { $inc: { 'sizes.$.stock': item.quantity } }
          );
        }
        throw fallbackError;
      }
    } finally {
      await session.endSession();
    }

    res.status(201).json({
      success: true,
      message: 'Order placed successfully.',
      order: createdOrder,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/orders (Customer's own orders)
 */
export async function getMyOrders(req, res, next) {
  try {
    if (!ensureDatabaseConnected(res)) return;
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, orders });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/orders/:id (Customer's own order detail)
 */
export async function getMyOrderById(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid order ID.' });
    }

    if (!ensureDatabaseConnected(res)) return;

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    if (order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view your own orders.',
      });
    }

    res.status(200).json({ success: true, order });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/orders/:id/cancel (Customer cancels own eligible order)
 */
export async function cancelMyOrder(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid order ID.' });
    }

    if (!ensureDatabaseConnected(res)) return;

    const existing = await Order.findById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    if (existing.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only cancel your own orders.',
      });
    }

    if (existing.orderStatus === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Order has already been cancelled.',
      });
    }

    if (existing.orderStatus === 'delivered') {
      return res.status(400).json({
        success: false,
        message: 'Delivered orders cannot be cancelled.',
      });
    }

    if (!CUSTOMER_CANCELLABLE_STATUSES.includes(existing.orderStatus)) {
      return res.status(400).json({
        success: false,
        message: `Orders in "${existing.orderStatus}" status cannot be cancelled by customer.`,
      });
    }

    const cancelled = await cancelOrderAndRestoreStock({
      orderId: existing._id,
      cancelledBy: 'customer',
      reason: req.body?.reason || 'Cancelled by customer',
      allowedCurrentStatuses: CUSTOMER_CANCELLABLE_STATUSES,
    });

    if (!cancelled) {
      return res.status(409).json({
        success: false,
        message: 'Order could not be cancelled or was already cancelled.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Order cancelled and stock restored.',
      order: cancelled,
    });
  } catch (error) {
    next(error);
  }
}
