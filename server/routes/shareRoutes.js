import { Router } from 'express';
import { getProductPreview, getSitemap } from '../controllers/shareController.js';

const router = Router();

router.get('/product/:id', getProductPreview);
router.get('/sitemap.xml', getSitemap);

export default router;
