import Product from '../models/Product.js';
import Wishlist from '../models/Wishlist.js';
import { ensureDatabaseConnected, isValidObjectId } from '../utils/dbCheck.js';

async function getPopulatedWishlist(userId) {
  const doc = await Wishlist.findOne({ user: userId }).populate({
    path: 'products',
    match: { status: 'active' },
    populate: { path: 'category', select: 'name slug' },
  });
  return doc?.products || [];
}

export async function getWishlist(req, res, next) {
  try {
    if (!ensureDatabaseConnected(res)) return;
    const products = await getPopulatedWishlist(req.user._id);
    res.status(200).json({ success: true, products });
  } catch (error) {
    next(error);
  }
}

export async function addToWishlist(req, res, next) {
  try {
    const { productId } = req.params;
    if (!isValidObjectId(productId)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }

    if (!ensureDatabaseConnected(res)) return;

    const product = await Product.findOne({ _id: productId, status: 'active', gender: 'Men' });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    await Wishlist.findOneAndUpdate(
      { user: req.user._id },
      { $addToSet: { products: product._id } },
      { upsert: true, returnDocument: 'after' }
    );

    const products = await getPopulatedWishlist(req.user._id);
    res.status(200).json({
      success: true,
      message: 'Saved to wishlist.',
      products,
    });
  } catch (error) {
    next(error);
  }
}

export async function removeFromWishlist(req, res, next) {
  try {
    const { productId } = req.params;
    if (!isValidObjectId(productId)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }

    if (!ensureDatabaseConnected(res)) return;

    await Wishlist.findOneAndUpdate(
      { user: req.user._id },
      { $pull: { products: productId } }
    );

    const products = await getPopulatedWishlist(req.user._id);
    res.status(200).json({
      success: true,
      message: 'Removed from wishlist.',
      products,
    });
  } catch (error) {
    next(error);
  }
}
