import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { ensureDatabaseConnected } from '../utils/dbCheck.js';

export async function getSellerDashboard(req, res, next) {
  try {
    if (!ensureDatabaseConnected(res)) return;

    const parsedThreshold = Number(req.query.lowStockThreshold);
    const lowStockThreshold =
      !Number.isNaN(parsedThreshold) && parsedThreshold >= 0 ? parsedThreshold : 5;

    const [totalProducts, activeProducts, draftProducts, totalCategories, recentProducts, allProducts] =
      await Promise.all([
        Product.countDocuments(),
        Product.countDocuments({ status: 'active' }),
        Product.countDocuments({ status: 'draft' }),
        Category.countDocuments(),
        Product.find().populate('category', 'name slug').sort({ createdAt: -1 }).limit(5),
        Product.find({}, 'name sku status sizes price category').populate('category', 'name'),
      ]);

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
        totalOrders: 0,
        totalRevenue: 0,
        lowStockCount: lowStockProducts.length,
        lowStockThreshold,
      },
      lowStockProducts: lowStockProducts.slice(0, 6),
      recentProducts,
    });
  } catch (error) {
    next(error);
  }
}
