import { Router } from 'express';
import {
  createCategory,
  deleteCategory,
  getSellerCategories,
  updateCategory,
} from '../controllers/categoryController.js';
import {
  getSellerProductById,
  getSellerProducts,
  updateProductInventory,
} from '../controllers/productController.js';
import {
  getSellerCustomers,
  getSellerDashboard,
  getSellerOrderById,
  getSellerOrders,
  updateSellerOrderStatus,
} from '../controllers/sellerController.js';
import { getSellerAnalytics } from '../controllers/analyticsController.js';
import { getSellerSettings, updateSellerSettings } from '../controllers/settingsController.js';
import { authorizeRoles, protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect, authorizeRoles('seller'));

router.get('/overview', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Seller dashboard access verified.',
    seller: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
    },
  });
});

router.get('/dashboard', getSellerDashboard);
router.get('/products', getSellerProducts);
router.get('/products/:id', getSellerProductById);
router.patch('/inventory/:id', updateProductInventory);

router.get('/categories', getSellerCategories);
router.post('/categories', createCategory);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);

router.get('/orders', getSellerOrders);
router.get('/orders/:id', getSellerOrderById);
router.patch('/orders/:id/status', updateSellerOrderStatus);

router.get('/customers', getSellerCustomers);

router.get('/analytics', getSellerAnalytics);

router.get('/settings', getSellerSettings);
router.put('/settings', updateSellerSettings);

export default router;
