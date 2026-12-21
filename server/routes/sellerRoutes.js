import { Router } from 'express';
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

export default router;
