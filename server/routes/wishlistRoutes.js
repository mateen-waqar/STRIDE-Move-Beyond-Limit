import { Router } from 'express';
import {
  addToWishlist,
  getWishlist,
  mergeGuestWishlist,
  removeFromWishlist,
} from '../controllers/wishlistController.js';
import { authorizeRoles, protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect, authorizeRoles('customer'));

router.get('/', getWishlist);
router.post('/merge', mergeGuestWishlist);
router.post('/:productId', addToWishlist);
router.delete('/:productId', removeFromWishlist);

export default router;
