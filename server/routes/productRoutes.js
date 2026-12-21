import { Router } from 'express';
import {
  createProduct,
  deleteProduct,
  getPublicProductById,
  getPublicProducts,
  updateProduct,
} from '../controllers/productController.js';
import { authorizeRoles, protect } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', getPublicProducts);
router.get('/:id', getPublicProductById);

router.post('/', protect, authorizeRoles('seller'), createProduct);
router.put('/:id', protect, authorizeRoles('seller'), updateProduct);
router.delete('/:id', protect, authorizeRoles('seller'), deleteProduct);

export default router;
