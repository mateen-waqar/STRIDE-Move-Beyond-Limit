import { Router } from 'express';
import { createOrder, getMyOrderById, getMyOrders } from '../controllers/orderController.js';
import { authorizeRoles, protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect, authorizeRoles('customer'));

router.post('/', createOrder);
router.get('/', getMyOrders);
router.get('/:id', getMyOrderById);

export default router;
