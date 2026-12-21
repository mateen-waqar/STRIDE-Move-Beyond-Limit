import { Router } from 'express';
import { getPublicCategories } from '../controllers/categoryController.js';

const router = Router();

router.get('/', getPublicCategories);

export default router;
