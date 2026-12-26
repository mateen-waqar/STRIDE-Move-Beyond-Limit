import Category from '../models/Category.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import { cleanText, ensureDatabaseConnected, isValidObjectId } from '../utils/dbCheck.js';
import { emailOrderStatus } from '../utils/orderEmail.js';
import { escapeRegex } from '../utils/regex.js';
import { startOfStoreDay } from '../utils/analyticsRange.js';
import { getStoreSettings } from '../utils/storeSettings.js';
import {
  ALLOWED_STATUS_TRANSITIONS,
  cancelOrderAndRestoreStock,
  canTransitionStatus,
  UNPAID_STATUSES,
} from '../utils/orderWorkflow.js';

export async function getSellerDashboard(req, res, next) {
  try {
    if (!ensureDatabaseConnected(res)) return;

    // Falls back to the seller's saved threshold when the query does not set one
    const parsedThreshold = parseFloat(req.query.lowStockThreshold);
    const lowStockThreshold =
      !Number.isNaN(parsedThreshold) && parsedThreshold >= 0
        ? parsedThreshold
        : (await getStoreSettings()).lowStockThreshold;

    const [
      totalProducts,
      activeProducts,
      draftProducts,
      totalCategories,
      recentProducts,
      allProducts,
      orderStatusStats,
      revenueAgg,
      recentOrders,
    ] = await Promise.all([
      Product.countDocuments(),
      // A product whose category is switched off is not on sale
      Category.find({ status: 'active' })
        .distinct('_id')
        .then((ids) => Product.countDocuments({ status: 'active', category: { $in: ids } })),
      Product.countDocuments({ status: 'draft' }),
      Category.countDocuments(),
      Product.find().populate('category', 'name slug').sort({ createdAt: -1 }).limit(5),
      Product.find({}, 'name sku status sizes price category').populate('category', 'name'),
      Order.aggregate([{ $group: { _id: '$orderStatus', count: { $sum: 1 } } }]),
      // Revenue excludes cancelled and returned orders
      Order.aggregate([
        { $match: { orderStatus: { $nin: UNPAID_STATUSES } } },
        { $group: { _id: null, totalRevenue: { $sum: '$total' } } },
      ]),
      Order.find()
        .populate('user', 'name email')
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    const statusCountMap = new Map(orderStatusStats.map((s) => [s._id, s.count]));
    const pendingOrders = statusCountMap.get('pending') || 0;
    const confirmedOrders = statusCountMap.get('confirmed') || 0;
    const processingOrders = statusCountMap.get('processing') || 0;
    const shippedOrders = statusCountMap.get('shipped') || 0;
    const deliveredOrders = statusCountMap.get('delivered') || 0;
    const cancelledOrders = statusCountMap.get('cancelled') || 0;
    const returnedOrders = statusCountMap.get('returned') || 0;
    const totalOrders =
      pendingOrders +
      confirmedOrders +
      processingOrders +
      shippedOrders +
      deliveredOrders +
      cancelledOrders +
      returnedOrders;

    const totalRevenue = revenueAgg[0]?.totalRevenue || 0;

    const lowStockProducts = allProducts
      .map((p) => {
        const lowSizes = (p.sizes || []).filter((s) => s.stock <= lowStockThreshold);
        const totalStock = (p.sizes || []).reduce((sum, s) => sum + s.stock, 0);
        return {
          _id: p._id,
          name: p.name,
          sku: p.sku,
          status: p.status,
          category: p.category?.name || 'Uncategorized',
          totalStock,
          lowSizes,
        };
      })
      .filter((p) => p.lowSizes.length > 0);

    res.status(200).json({
      success: true,
      metrics: {
        totalProducts,
        activeProducts,
        draftProducts,
        totalCategories,
        totalOrders,
        pendingOrders,
        confirmedOrders,
        processingOrders,
        shippedOrders,
        deliveredOrders,
        cancelledOrders,
        returnedOrders,
        totalRevenue,
        lowStockCount: lowStockProducts.length,
        lowStockThreshold,
      },
      lowStockProducts: lowStockProducts.slice(0, 6),
      recentProducts,
      recentOrders,
    });
  } catch (error) {
    next(error);
  }
}

export async function getSellerOrders(req, res, next) {
  try {
    if (!ensureDatabaseConnected(res)) return;

    const { search, status, startDate, endDate, sort = 'newest', page = 1, limit = 10 } = req.query;

    const filter = {};
    if (status && status !== 'all') {
      filter.orderStatus = status;
    }

    const start = startDate && startOfStoreDay(startDate);
    const end = endDate && startOfStoreDay(endDate, 1);
    if (start || end) {
      filter.createdAt = { ...(start && { $gte: start }), ...(end && { $lt: end }) };
    }

    if (search?.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { orderNumber: regex },
        { 'shippingAddress.fullName': regex },
        { 'shippingAddress.email': regex },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;
    const sortOption = sort === 'oldest' ? { createdAt: 1 } : { createdAt: -1 };

    const [orders, totalCount] = await Promise.all([
      Order.find(filter)
        .populate('user', 'name email phone')
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum),
      Order.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      orders,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / limitNum)),
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getSellerOrderById(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid order ID.' });
    }

    if (!ensureDatabaseConnected(res)) return;

    const order = await Order.findById(id).populate('user', 'name email phone createdAt');
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    res.status(200).json({
      success: true,
      order,
      allowedTransitions: ALLOWED_STATUS_TRANSITIONS[order.orderStatus] || [],
    });
  } catch (error) {
    next(error);
  }
}

export async function updateSellerOrderStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status: nextStatus } = req.body;
    const reason = cleanText(req.body.reason).slice(0, 300);

    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid order ID.' });
    }

    const validStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'];
    if (!validStatuses.includes(nextStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid order status.' });
    }

    if (!ensureDatabaseConnected(res)) return;

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    if (order.orderStatus === nextStatus) {
      return res.status(400).json({
        success: false,
        message: `Order is already "${nextStatus}".`,
      });
    }

    if (!canTransitionStatus(order.orderStatus, nextStatus)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from "${order.orderStatus}" to "${nextStatus}".`,
      });
    }

    if (UNPAID_STATUSES.includes(nextStatus)) {
      const cancelled = await cancelOrderAndRestoreStock({
        orderId: order._id,
        status: nextStatus,
        cancelledBy: 'seller',
        reason,
        allowedCurrentStatuses: [order.orderStatus],
      });

      if (!cancelled) {
        return res.status(409).json({
          success: false,
          message: 'Order was changed by someone else. Refresh and try again.',
        });
      }

      emailOrderStatus(cancelled, { note: reason });
      const populated = await Order.findById(cancelled._id).populate(
        'user',
        'name email phone createdAt'
      );

      return res.status(200).json({
        success: true,
        message: `Order ${nextStatus}${
          cancelled.cancellation.notRestocked?.length > 0 ? '.' : ' and stock restored.'
        }`,
        order: populated,
        allowedTransitions: [],
      });
    }

    // Only update if the status is still the one checked above, so a simultaneous
    // cancellation is never overwritten after its stock has been restored.
    const populated = await Order.findOneAndUpdate(
      { _id: order._id, orderStatus: order.orderStatus },
      {
        $set: {
          orderStatus: nextStatus,
          ...(nextStatus === 'delivered' &&
            order.paymentMethod === 'COD' && { paymentStatus: 'paid' }),
        },
        $push: {
          statusHistory: {
            status: nextStatus,
            changedAt: new Date(),
            note: reason || `Status updated to ${nextStatus}`,
          },
        },
      },
      { returnDocument: 'after' }
    ).populate('user', 'name email phone createdAt');

    if (!populated) {
      return res.status(409).json({
        success: false,
        message: 'Order was changed by someone else. Refresh and try again.',
      });
    }

    emailOrderStatus(populated, { note: reason });
    res.status(200).json({
      success: true,
      message: `Order status updated to ${nextStatus}.`,
      order: populated,
      allowedTransitions: ALLOWED_STATUS_TRANSITIONS[populated.orderStatus] || [],
    });
  } catch (error) {
    next(error);
  }
}

export async function getSellerCustomers(req, res, next) {
  try {
    if (!ensureDatabaseConnected(res)) return;

    const { search, page = 1, limit = 10 } = req.query;
    const filter = { role: 'customer' };

    if (search?.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [users, totalCount] = await Promise.all([
      User.find(filter)
        .select('name email phone createdAt')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      User.countDocuments(filter),
    ]);

    const userIds = users.map((u) => u._id);
    const orderStats = await Order.aggregate([
      { $match: { user: { $in: userIds } } },
      {
        $group: {
          _id: '$user',
          totalOrders: { $sum: 1 },
          totalSpending: {
            $sum: {
              $cond: [{ $in: ['$orderStatus', UNPAID_STATUSES] }, 0, '$total'],
            },
          },
          lastOrderDate: { $max: '$createdAt' },
        },
      },
    ]);

    const statsMap = new Map(orderStats.map((s) => [String(s._id), s]));

    const customers = users.map((u) => {
      const stats = statsMap.get(String(u._id));
      return {
        _id: u._id,
        name: u.name,
        email: u.email,
        phone: u.phone || '—',
        createdAt: u.createdAt,
        totalOrders: stats?.totalOrders || 0,
        totalSpending: stats?.totalSpending || 0,
        lastOrderDate: stats?.lastOrderDate || null,
      };
    });

    res.status(200).json({
      success: true,
      customers,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / limitNum)),
      },
    });
  } catch (error) {
    next(error);
  }
}
