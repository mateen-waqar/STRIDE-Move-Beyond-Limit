import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import healthRoutes from './routes/healthRoutes.js';
import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import sellerRoutes from './routes/sellerRoutes.js';
import cartRoutes from './routes/cartRoutes.js';
import wishlistRoutes from './routes/wishlistRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import newsletterRoutes from './routes/newsletterRoutes.js';
import { blockCrossSiteWrites } from './middleware/crossSiteMiddleware.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

const app = express();

// Browsers send the origin without a trailing slash, so one in CLIENT_URL would never match.
const allowedOrigin = (process.env.CLIENT_URL?.trim() || 'http://localhost:5173').replace(/\/+$/, '');

app.use(
  cors({
    origin: allowedOrigin,
    credentials: true,
  })
);
app.use(blockCrossSiteWrites(allowedOrigin));
// JSON only: another website can submit a form here, but a browser won't let it send JSON
app.use(express.json());
app.use((req, _res, next) => {
  req.body ??= {};
  next();
});
app.use(cookieParser());

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'STRIDE – Move Beyond Limits API',
    healthCheck: '/api/health',
  });
});

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/seller', sellerRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/newsletter', newsletterRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
