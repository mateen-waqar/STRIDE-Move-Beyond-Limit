import crypto from 'crypto';
import mongoose from 'mongoose';
import Cart from '../models/Cart.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { CATEGORY_FIELDS, isOnSale } from '../utils/availability.js';
import { cleanText, ensureDatabaseConnected, isValidObjectId } from '../utils/dbCheck.js';
import { emailOrderStatus } from '../utils/orderEmail.js';
import { calculateShippingFee, formatPrice } from '../utils/pricing.js';
import { readShippingAddress } from '../utils/shippingAddress.js';
import { getStoreSettings } from '../utils/storeSettings.js';
import {
  cancelOrderAndRestoreStock,
  CUSTOMER_CANCELLABLE_STATUSES,
  isTransactionUnsupportedError,
} from '../utils/orderWorkflow.js';

// One account must not be able to take the whole stock on cash on delivery
const MAX_PAIRS_PER_ORDER = 10;
const MAX_ORDERS_PER_HOUR = 10;

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `STR-${datePart}-${randPart}`;
}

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

function findPlacedOrder(userId, checkoutId) {
  const id = cleanText(checkoutId).slice(0, 100);
  return id ? Order.findOne({ user: userId, checkoutId: id }) : Promise.resolve(null);
}

function sendPlacedOrder(res, status, order) {
  return res.status(status).json({ success: true, message: 'Order placed successfully.', order });
}

async function prepareValidatedOrderItems(cartItems, session = null) {
  const pairs = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  if (pairs > MAX_PAIRS_PER_ORDER) {
    const err = new Error(
      `One order can have up to ${MAX_PAIRS_PER_ORDER} pairs. Remove some from your bag first.`
    );
    err.statusCode = 400;
    throw err;
  }

  const snapshots = [];

  for (const item of cartItems) {
    const product = await Product.findById(item.product)
      .populate('category', CATEGORY_FIELDS)
      .session(session);

    if (!isOnSale(product)) {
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
    const { address: shippingAddress, error: addressError } = readShippingAddress(
      req.body.shippingAddress
    );
    if (addressError) {
      return res.status(400).json({ success: false, message: addressError });
    }

    const { expectedTotal } = req.body;
    if (expectedTotal !== undefined && !Number.isFinite(expectedTotal)) {
      return res.status(400).json({ success: false, message: 'The order total is not valid.' });
    }

    if (!ensureDatabaseConnected(res)) return;

    // Set when the reply to an earlier try was lost, so trying again finds that order
    const checkoutId = cleanText(req.body.checkoutId).slice(0, 100) || undefined;
    const alreadyPlaced = await findPlacedOrder(req.user._id, checkoutId);
    if (alreadyPlaced) return sendPlacedOrder(res, 200, alreadyPlaced);

    const recentOrders = await Order.countDocuments({
      user: req.user._id,
      createdAt: { $gte: new Date(Date.now() - 60 * 60 * 1000) },
    });
    if (recentOrders >= MAX_ORDERS_PER_HOUR) {
      return res.status(429).json({
        success: false,
        message: 'You have placed many orders in the last hour. Please try again later.',
      });
    }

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
              checkoutId,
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
        const err = new Error('Your shopping bag is empty.');
        err.statusCode = 400;
        throw err;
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
          checkoutId,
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

    emailOrderStatus(createdOrder);
    return sendPlacedOrder(res, 201, createdOrder);
  } catch (error) {
    // The same checkout sent twice at once: the other request has just placed this order
    const placed = await findPlacedOrder(req.user._id, req.body.checkoutId).catch(() => null);
    if (placed) return sendPlacedOrder(res, 200, placed);
    if (error.name === 'VersionError') {
      error.statusCode = 409;
      error.message = 'Your bag changed while you were ordering. Check it, then place your order.';
    }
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
        message: 'This order is already past the stage where it can be cancelled.',
      });
    }

    const cancelled = await cancelOrderAndRestoreStock({
      orderId: existing._id,
      cancelledBy: 'customer',
      reason: cleanText(req.body.reason).slice(0, 300) || 'Cancelled by customer',
      allowedCurrentStatuses: CUSTOMER_CANCELLABLE_STATUSES,
    });

    if (!cancelled) {
      return res.status(409).json({
        success: false,
        message: 'Order could not be cancelled or was already cancelled.',
      });
    }

    emailOrderStatus(cancelled);
    res.status(200).json({
      success: true,
      message: 'Order cancelled.',
      order: cancelled,
    });
  } catch (error) {
    next(error);
  }
}
