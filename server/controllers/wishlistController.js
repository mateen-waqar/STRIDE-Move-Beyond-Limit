import Product from '../models/Product.js';
import Wishlist from '../models/Wishlist.js';
import { CATEGORY_FIELDS, isOnSale } from '../utils/availability.js';
import { ensureDatabaseConnected, isValidObjectId } from '../utils/dbCheck.js';

async function getPopulatedWishlist(userId) {
  const doc = await Wishlist.findOne({ user: userId }).populate({
    path: 'products',
    populate: { path: 'category', select: CATEGORY_FIELDS },
  });
  return (doc?.products || []).filter(isOnSale);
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

/**
 * POST /api/wishlist/merge
 * Adds a guest wishlist to the account wishlist at sign-in, without duplicates.
 */
export async function mergeGuestWishlist(req, res, next) {
  try {
    const { productIds } = req.body;
    if (!Array.isArray(productIds)) {
      return res.status(400).json({ success: false, message: 'productIds must be a list.' });
    }

    if (!ensureDatabaseConnected(res)) return;

    const validIds = productIds.filter((id) => typeof id === 'string' && isValidObjectId(id));
    const available = await Product.find({
      _id: { $in: validIds },
      status: 'active',
      gender: 'Men',
    }).distinct('_id');

    await Wishlist.findOneAndUpdate(
      { user: req.user._id },
      { $addToSet: { products: { $each: available } } },
      { upsert: true }
    );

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
