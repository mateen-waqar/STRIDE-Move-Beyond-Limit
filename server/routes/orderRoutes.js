import { Router } from 'express';
import {
  cancelMyOrder,
  createOrder,
  getMyOrderById,
  getMyOrders,
} from '../controllers/orderController.js';
import { authorizeRoles, protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect, authorizeRoles('customer'));

router.post('/', createOrder);
router.get('/', getMyOrders);
router.get('/:id', getMyOrderById);
router.post('/:id/cancel', cancelMyOrder);

export default router;
