import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import { ensureDatabaseConnected, isValidObjectId } from '../utils/dbCheck.js';
import { calculateShippingFee } from '../utils/pricing.js';
import { getStoreSettings } from '../utils/storeSettings.js';

const MAX_GUEST_ITEMS = 100;

/** Pairs of one size already in the bag. Stock is per size, so every color counts toward it. */
function pairsInBag(cart, productId, size) {
  return cart.items
    .filter((item) => item.product.toString() === productId.toString() && item.size === size)
    .reduce((sum, item) => sum + item.quantity, 0);
}

async function formatCartPayload(cartDoc) {
  const validItems = (cartDoc?.items || []).filter(
    (item) => item.product && item.product.status === 'active'
  );

  const items = validItems.map((item) => {
    const product = item.product;
    const sizeEntry = (product.sizes || []).find((s) => s.size === item.size);
    return {
      _id: item._id,
      productId: product._id,
      name: product.name,
      category: product.category?.name || 'Footwear',
      price: product.price,
      image: product.images?.[0] || '',
      size: item.size,
      color: item.color || 'Default',
      quantity: item.quantity,
      availableStock: sizeEntry ? sizeEntry.stock : 0,
      lineTotal: product.price * item.quantity,
    };
  });

  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const shippingFee = calculateShippingFee(subtotal, await getStoreSettings());
  const total = subtotal + shippingFee;
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return {
    items,
    itemCount,
    subtotal,
    shippingFee,
    total,
  };
}

async function getPopulatedCart(userId) {
  const cart = await Cart.findOne({ user: userId }).populate({
    path: 'items.product',
    select: 'name price images sizes colors status category',
    populate: { path: 'category', select: 'name' },
  });

  // Archived or deleted products are hidden from the bag, so also remove them from
  // the saved cart. Otherwise checkout rejects an item the customer cannot see.
  const unavailableIds = (cart?.items || [])
    .filter((item) => item.product?.status !== 'active')
    .map((item) => item._id);
  if (unavailableIds.length > 0) {
    await Cart.updateOne(
      { _id: cart._id },
      { $pull: { items: { _id: { $in: unavailableIds } } } }
    );
  }

  return cart;
}

export async function getCart(req, res, next) {
  try {
    if (!ensureDatabaseConnected(res)) return;
    const cart = await getPopulatedCart(req.user._id);
    res.status(200).json({
      success: true,
      cart: await formatCartPayload(cart),
    });
  } catch (error) {
    next(error);
  }
}

export async function addCartItem(req, res, next) {
  try {
    const { productId, size, color, quantity = 1 } = req.body;

    if (!productId || !isValidObjectId(productId)) {
      return res.status(400).json({ success: false, message: 'Valid productId is required.' });
    }

    const cleanSize = String(size || '').trim();
    if (!cleanSize) {
      return res.status(400).json({ success: false, message: 'Shoe size is required.' });
    }

    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      return res.status(400).json({
        success: false,
        message: 'Quantity must be a positive whole number.',
      });
    }

    if (!ensureDatabaseConnected(res)) return;

    const product = await Product.findById(productId);
    if (!product || product.status !== 'active' || product.gender !== 'Men') {
      return res.status(404).json({
        success: false,
        message: 'Product is unavailable or not found.',
      });
    }

    const sizeEntry = product.sizes.find((s) => s.size === cleanSize);
    if (!sizeEntry) {
      return res.status(400).json({
        success: false,
        message: `Size "${cleanSize}" does not exist for ${product.name}.`,
      });
    }

    const cleanColor = String(color || product.colors?.[0]?.name || 'Default').trim();

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [] });
    }

    const existingItem = cart.items.find(
      (item) =>
        item.product.toString() === product._id.toString() &&
        item.size === cleanSize &&
        item.color === cleanColor
    );

    const desiredTotalQty = (existingItem ? existingItem.quantity : 0) + qty;
    if (pairsInBag(cart, product._id, cleanSize) + qty > sizeEntry.stock) {
      return res.status(400).json({
        success: false,
        message: `Only ${sizeEntry.stock} pair(s) available for ${product.name} (${cleanSize}).`,
      });
    }

    if (existingItem) {
      existingItem.quantity = desiredTotalQty;
    } else {
      cart.items.push({
        product: product._id,
        size: cleanSize,
        color: cleanColor,
        quantity: qty,
      });
    }

    await cart.save();
    const populated = await getPopulatedCart(req.user._id);

    res.status(200).json({
      success: true,
      message: 'Added to shopping bag.',
      cart: await formatCartPayload(populated),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/cart/merge
 * Adds a guest bag to the account bag at sign-in. Quantities for the same product,
 * size and color are combined, and capped so a size never exceeds its stock.
 * Items that cannot be kept in full are reported in `notices` instead of failing the merge.
 */
export async function mergeGuestCart(req, res, next) {
  try {
    const { items, mergeId } = req.body;

    if (!Array.isArray(items) || items.length > MAX_GUEST_ITEMS) {
      return res.status(400).json({
        success: false,
        message: `Guest items must be a list of at most ${MAX_GUEST_ITEMS} items.`,
      });
    }

    if (!ensureDatabaseConnected(res)) return;

    const cart =
      (await Cart.findOne({ user: req.user._id })) || new Cart({ user: req.user._id, items: [] });
    const cleanMergeId = typeof mergeId === 'string' ? mergeId.slice(0, 100) : null;
    const alreadyMerged = Boolean(cleanMergeId) && cart.lastGuestMergeId === cleanMergeId;
    const notices = new Set();

    if (!alreadyMerged) {
      const productIds = items
        .map((item) => item?.productId)
        .filter((id) => typeof id === 'string' && isValidObjectId(id));
      const products = await Product.find({
        _id: { $in: productIds },
        status: 'active',
        gender: 'Men',
      });
      const productsById = new Map(products.map((p) => [p._id.toString(), p]));

      for (const guestItem of items) {
        const qty = Number(guestItem?.quantity);
        if (!Number.isInteger(qty) || qty < 1) continue;

        const product = productsById.get(String(guestItem.productId));
        const size = String(guestItem.size || '').trim();
        const sizeEntry = product?.sizes.find((s) => s.size === size);
        if (!sizeEntry || sizeEntry.stock < 1) {
          const name = product?.name || String(guestItem.name || 'An item').slice(0, 120);
          notices.add(`${name}${size ? ` (${size})` : ''} is no longer available.`);
          continue;
        }

        const color = String(guestItem.color || product.colors?.[0]?.name || 'Default').trim();
        const existingItem = cart.items.find(
          (item) =>
            item.product.toString() === product._id.toString() &&
            item.size === size &&
            item.color === color
        );

        const inBag = pairsInBag(cart, product._id, size);
        const addable = Math.min(qty, Math.max(0, sizeEntry.stock - inBag));
        if (addable < qty) {
          notices.add(`Only ${sizeEntry.stock} pair(s) available for ${product.name} (${size}).`);
        }
        if (addable === 0) continue;

        if (existingItem) {
          existingItem.quantity += addable;
        } else {
          cart.items.push({ product: product._id, size, color, quantity: addable });
        }
      }

      cart.lastGuestMergeId = cleanMergeId;
      await cart.save();
    }

    const populated = await getPopulatedCart(req.user._id);
    res.status(200).json({
      success: true,
      cart: await formatCartPayload(populated),
      notices: [...notices],
    });
  } catch (error) {
    next(error);
  }
}

export async function updateCartItem(req, res, next) {
  try {
    const { itemId } = req.params;
    const { quantity } = req.body;

    if (!isValidObjectId(itemId)) {
      return res.status(400).json({ success: false, message: 'Invalid cart item ID.' });
    }

    const qty = Number(quantity);
    if (!Number.isInteger(qty)) {
      return res.status(400).json({
        success: false,
        message: 'Quantity must be a whole number.',
      });
    }

    if (!ensureDatabaseConnected(res)) return;

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.status(404).json({ success: false, message: 'Cart not found.' });
    }

    const item = cart.items.id(itemId);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Cart item not found.' });
    }

    if (qty <= 0) {
      item.deleteOne();
      await cart.save();
      const populated = await getPopulatedCart(req.user._id);
      return res.status(200).json({
        success: true,
        message: 'Item removed from bag.',
        cart: await formatCartPayload(populated),
      });
    }

    const product = await Product.findById(item.product);
    if (!product || product.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'This product is no longer available.',
      });
    }

    const sizeEntry = product.sizes.find((s) => s.size === item.size);
    const totalForSize = pairsInBag(cart, item.product, item.size) - item.quantity + qty;
    // Lowering a quantity is always allowed, even while the bag still holds more than is left
    if (qty > item.quantity && (!sizeEntry || totalForSize > sizeEntry.stock)) {
      return res.status(400).json({
        success: false,
        message: `Only ${sizeEntry ? sizeEntry.stock : 0} pair(s) available in ${item.size}.`,
      });
    }

    item.quantity = qty;
    await cart.save();
    const populated = await getPopulatedCart(req.user._id);

    res.status(200).json({
      success: true,
      cart: await formatCartPayload(populated),
    });
  } catch (error) {
    next(error);
  }
}

export async function removeCartItem(req, res, next) {
  try {
    const { itemId } = req.params;
    if (!isValidObjectId(itemId)) {
      return res.status(400).json({ success: false, message: 'Invalid cart item ID.' });
    }

    if (!ensureDatabaseConnected(res)) return;

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.status(404).json({ success: false, message: 'Cart not found.' });
    }

    const item = cart.items.id(itemId);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Cart item not found.' });
    }

    item.deleteOne();
    await cart.save();
    const populated = await getPopulatedCart(req.user._id);

    res.status(200).json({
      success: true,
      cart: await formatCartPayload(populated),
    });
  } catch (error) {
    next(error);
  }
}

export async function clearCart(req, res, next) {
  try {
    if (!ensureDatabaseConnected(res)) return;

    await Cart.findOneAndUpdate(
      { user: req.user._id },
      { items: [] },
      { upsert: true }
    );

    res.status(200).json({
      success: true,
      cart: { items: [], itemCount: 0, subtotal: 0, shippingFee: 0, total: 0 },
    });
  } catch (error) {
    next(error);
  }
}
