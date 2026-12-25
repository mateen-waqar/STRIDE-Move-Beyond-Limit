import Category from '../models/Category.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import {
  ANALYTICS_RANGES,
  buildAnalyticsRange,
  DEFAULT_ANALYTICS_RANGE,
  STORE_TIMEZONE,
} from '../utils/analyticsRange.js';
import { ensureDatabaseConnected } from '../utils/dbCheck.js';
import { UNPAID_STATUSES } from '../utils/orderWorkflow.js';

const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'];
const TOP_PRODUCT_LIMIT = 5;

function summarizeStatuses(rows) {
  const byStatus = new Map(rows.map((r) => [r._id, r]));
  const statuses = ORDER_STATUSES.map((status) => ({
    status,
    count: byStatus.get(status)?.count || 0,
    value: byStatus.get(status)?.value || 0,
  }));

  const totalOrders = statuses.reduce((sum, s) => sum + s.count, 0);
  const cancelledOrders = statuses.find((s) => s.status === 'cancelled').count;
  // Revenue excludes cancelled and returned orders, matching the dashboard
  const paying = statuses.filter((s) => !UNPAID_STATUSES.includes(s.status));
  const keptOrders = paying.reduce((sum, s) => sum + s.count, 0);
  const revenue = paying.reduce((sum, s) => sum + s.value, 0);

  return {
    statuses,
    summary: {
      revenue,
      totalOrders,
      cancelledOrders,
      averageOrderValue: keptOrders > 0 ? Math.round(revenue / keptOrders) : 0,
      cancellationRate: totalOrders > 0 ? cancelledOrders / totalOrders : 0,
    },
  };
}

function groupByStatus(createdAt) {
  return Order.aggregate([
    { $match: { createdAt } },
    { $group: { _id: '$orderStatus', count: { $sum: 1 }, value: { $sum: '$total' } } },
  ]);
}

/**
 * GET /api/seller/analytics?range=7d|30d|12w|12m
 */
export async function getSellerAnalytics(req, res, next) {
  try {
    const rangeKey = req.query.range || DEFAULT_ANALYTICS_RANGE;
    if (typeof rangeKey !== 'string' || !Object.hasOwn(ANALYTICS_RANGES, rangeKey)) {
      return res.status(400).json({ success: false, message: 'Invalid analytics range.' });
    }

    if (!ensureDatabaseConnected(res)) return;

    const range = buildAnalyticsRange(rangeKey);
    const createdAt = { $gte: range.start, $lte: range.end };
    const keptOrders = { createdAt, orderStatus: { $nin: UNPAID_STATUSES } };

    const [statusRows, previousStatusRows, dailyRows, productRows] = await Promise.all([
      groupByStatus(createdAt),
      groupByStatus({ $gte: range.previousStart, $lt: range.previousEnd }),
      Order.aggregate([
        { $match: keptOrders },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: STORE_TIMEZONE },
            },
            revenue: { $sum: '$total' },
            orders: { $sum: 1 },
          },
        },
      ]),
      Order.aggregate([
        { $match: keptOrders },
        { $sort: { createdAt: 1 } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.product',
            name: { $last: '$items.name' },
            units: { $sum: '$items.quantity' },
            sales: { $sum: '$items.lineTotal' },
          },
        },
        { $sort: { sales: -1, _id: 1 } },
      ]),
    ]);

    const current = summarizeStatuses(statusRows);
    const previous = summarizeStatuses(previousStatusRows);

    const series = new Map(range.buckets.map((date) => [date, { date, revenue: 0, orders: 0 }]));
    for (const row of dailyRows) {
      const bucket = series.get(range.bucketFor(row._id));
      if (!bucket) continue;
      bucket.revenue += row.revenue;
      bucket.orders += row.orders;
    }

    // Orders do not store a category, so sales count toward the product's category today
    const [products, categories] = await Promise.all([
      Product.find({ _id: { $in: productRows.map((r) => r._id) } }, 'category').lean(),
      Category.find({}, 'name').lean(),
    ]);
    const categoryNames = new Map(categories.map((c) => [String(c._id), c.name]));
    const productCategories = new Map(
      products.map((p) => [String(p._id), categoryNames.get(String(p.category))])
    );

    const categorySales = new Map();
    for (const row of productRows) {
      const name = productCategories.get(String(row._id)) || 'Uncategorized';
      const entry = categorySales.get(name) || { name, units: 0, sales: 0 };
      entry.units += row.units;
      entry.sales += row.sales;
      categorySales.set(name, entry);
    }

    res.status(200).json({
      success: true,
      range: rangeKey,
      unit: range.unit,
      summary: current.summary,
      previousSummary: previous.summary,
      statuses: current.statuses,
      series: [...series.values()],
      topProducts: productRows.slice(0, TOP_PRODUCT_LIMIT).map((r) => ({
        ...r,
        exists: productCategories.has(String(r._id)),
      })),
      categories: [...categorySales.values()].sort((a, b) => b.sales - a.sales),
    });
  } catch (error) {
    next(error);
  }
}
