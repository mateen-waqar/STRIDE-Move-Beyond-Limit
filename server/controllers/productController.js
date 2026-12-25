import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { ALLOWED_CATEGORY_SLUGS, isAllowedCategorySlug } from '../utils/allowedCategories.js';
import { CATEGORY_FIELDS, isOnSale } from '../utils/availability.js';
import { cleanText, ensureDatabaseConnected, isValidObjectId } from '../utils/dbCheck.js';
import { escapeRegex } from '../utils/regex.js';
import { buildProductSearch } from '../utils/productSearch.js';
import { slugify } from '../utils/slugify.js';
import {
  findDuplicateSize,
  normalizeSize,
  parsePreviousStock,
  sortSizes,
  updateProductWithStock,
} from '../utils/stockUpdate.js';

const duplicateSizeMessage = (size) => `${size} is listed more than once. Keep one entry per size.`;

/** Sends the current product with a stock conflict, so the form can show the latest numbers. */
async function sendStockConflict(res, id, message) {
  const product = await Product.findById(id).populate('category', 'name slug');
  return res.status(409).json({ success: false, message, product });
}

// Names for the fields that two open tabs can change, as the seller sees them
const FIELD_LABELS = {
  name: 'The name',
  subtitle: 'The short line',
  description: 'The description',
  price: 'The price',
  compareAtPrice: 'The price when new',
  condition: 'The condition',
  category: 'The category',
  images: 'The photos',
  colors: 'The colours',
  sku: 'The SKU',
  status: 'The status',
  featured: 'The "Show first" choice',
  specifications: 'The details',
};

/**
 * Keeps changes saved in another tab. `opened` is the product as the form first showed it: a field
 * the seller left alone keeps its saved value, and one changed in both places is refused.
 */
function mergeProductFields(changes, opened, saved) {
  const isSame = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const merged = { ...changes };
  for (const [field, label] of Object.entries(FIELD_LABELS)) {
    if (changes[field] === undefined || isSame(opened[field], saved[field])) continue;
    if (isSame(changes[field], opened[field])) merged[field] = saved[field];
    else if (!isSame(changes[field], saved[field])) {
      const error = new Error(
        `${label} was also changed in another tab. Reload this page to see it, then edit again.`
      );
      error.statusCode = 409;
      throw error;
    }
  }
  return merged;
}

function sanitizeProductPayload(body) {
  const images = Array.isArray(body.images)
    ? body.images.map((u) => String(u).trim()).filter(Boolean)
    : [];

  const colors = Array.isArray(body.colors)
    ? body.colors
        .map((c) =>
          typeof c === 'string'
            ? { name: c.trim(), hex: '#171717' }
            : { name: String(c?.name || '').trim(), hex: String(c?.hex || '#171717').trim() }
        )
        .filter((c) => c.name.length > 0)
    : [];

  const sizes = Array.isArray(body.sizes)
    ? body.sizes
        .map((s) => ({
          size: normalizeSize(cleanText(s?.size)),
          stock: Number(s?.stock),
          previousStock: parsePreviousStock(s?.previousStock),
        }))
        .filter((s) => s.size.length > 0)
    : [];

  return {
    name: cleanText(body.name),
    subtitle: cleanText(body.subtitle),
    description: cleanText(body.description),
    price: Number(body.price),
    compareAtPrice:
      body.compareAtPrice !== undefined && body.compareAtPrice !== null && body.compareAtPrice !== ''
        ? Number(body.compareAtPrice)
        : null,
    // Left out when missing, so an update without it keeps the saved condition
    ...(body.condition !== undefined && { condition: Number(body.condition) }),
    category: String(body.category?._id || body.category || ''),
    gender: body.gender !== undefined ? String(body.gender).trim() : 'Men',
    images,
    colors,
    sizes,
    sku: cleanText(body.sku).toUpperCase(),
    status: cleanText(body.status) || 'draft',
    featured: Boolean(body.featured),
    specifications: {
      upper: cleanText(body.specifications?.upper),
      midsole: cleanText(body.specifications?.midsole),
      outsole: cleanText(body.specifications?.outsole),
      weight: cleanText(body.specifications?.weight),
      drop: cleanText(body.specifications?.drop),
    },
  };
}

function validateProductFields(data) {
  if (!data.name || data.name.length < 2) {
    return 'Product name must be at least 2 characters.';
  }
  if (!data.description || data.description.length < 10) {
    return 'Product description must be at least 10 characters.';
  }
  if (!Number.isFinite(data.price) || data.price <= 0) {
    return 'Price must be more than 0.';
  }
  if (data.compareAtPrice !== null && !(data.compareAtPrice > data.price)) {
    return 'The price when new must be higher than the price. Leave it empty if you are not sure.';
  }
  if (
    data.condition !== undefined &&
    !(data.condition >= 1 && data.condition <= 10 && Number.isInteger(data.condition * 2))
  ) {
    return 'Condition must be between 1 and 10, in steps of 0.5.';
  }
  if (!data.category || !isValidObjectId(data.category)) {
    return 'A valid category is required.';
  }
  if (data.gender && data.gender !== 'Men') {
    return "STRIDE exclusively sells Men's footwear. Women's, Kids', and Unisex products are not permitted.";
  }
  if (!data.images.length) {
    return 'At least one product image URL is required.';
  }
  if (!data.sizes.length) {
    return 'At least one UK shoe size with stock is required.';
  }
  for (const s of data.sizes) {
    if (Number.isNaN(s.stock) || s.stock < 0 || !Number.isInteger(s.stock)) {
      return `Stock for ${s.size} must be a non-negative whole number.`;
    }
  }
  const duplicateSize = findDuplicateSize(data.sizes);
  if (duplicateSize) {
    return duplicateSizeMessage(duplicateSize);
  }
  if (!data.sku) {
    return 'Product SKU is required.';
  }
  if (!['active', 'draft', 'archived'].includes(data.status)) {
    return 'Status must be active, draft, or archived.';
  }
  return null;
}

/**
 * GET /api/products (Public - active products only)
 */
export async function getPublicProducts(req, res, next) {
  try {
    if (!ensureDatabaseConnected(res)) return;

    const { category, size, color, minPrice, maxPrice, featured, inStock, search, sort } =
      req.query;

    const allowedCats = await Category.find(
      { status: 'active', slug: { $in: ALLOWED_CATEGORY_SLUGS } },
      '_id slug name'
    );
    const allowedCatIds = allowedCats.map((c) => c._id);

    const filter = {
      status: 'active',
      gender: 'Men',
      category: { $in: allowedCatIds },
    };

    if (category && category !== 'All') {
      const matchedCat = isValidObjectId(category)
        ? allowedCats.find((c) => c._id.toString() === category)
        : allowedCats.find(
            (c) =>
              c.slug === category.toLowerCase() ||
              c.name.toLowerCase() === category.toLowerCase()
          );

      if (!matchedCat) {
        return res.status(200).json({ success: true, products: [] });
      }
      filter.category = matchedCat._id;
    }

    if (featured === 'true') {
      filter.featured = true;
    }

    if (inStock === 'true') {
      filter['sizes.stock'] = { $gt: 0 };
    }

    if (size) {
      filter.sizes = { $elemMatch: { size, stock: { $gt: 0 } } };
    }

    if (color) {
      filter['colors.name'] = new RegExp(escapeRegex(color), 'i');
    }

    const lowest = Number(minPrice || NaN);
    const highest = Number(maxPrice || NaN);
    if (!Number.isNaN(lowest) || !Number.isNaN(highest)) {
      filter.price = {
        ...(!Number.isNaN(lowest) && { $gte: lowest }),
        ...(!Number.isNaN(highest) && { $lte: highest }),
      };
    }

    const searchFilters = buildProductSearch(search, allowedCats);
    if (searchFilters.length > 0) {
      filter.$and = searchFilters;
    }

    let sortOption = { featured: -1, createdAt: -1 };
    if (sort === 'newest') sortOption = { createdAt: -1 };
    if (sort === 'price-asc') sortOption = { price: 1 };
    if (sort === 'price-desc') sortOption = { price: -1 };

    const products = await Product.find(filter)
      .populate('category', 'name slug status')
      .sort(sortOption);

    res.status(200).json({ success: true, products });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/products/:id (Public - active product by ObjectId or slug)
 */
export async function getPublicProductById(req, res, next) {
  try {
    if (!ensureDatabaseConnected(res)) return;

    const { id } = req.params;
    const product = await Product.findOne(
      isValidObjectId(id) ? { _id: id } : { slug: id.toLowerCase() }
    ).populate('category', CATEGORY_FIELDS);

    if (!isOnSale(product)) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    res.status(200).json({ success: true, product });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/seller/products (Seller only - all statuses)
 */
export async function getSellerProducts(req, res, next) {
  try {
    if (!ensureDatabaseConnected(res)) return;

    const { search, category, status, sort } = req.query;
    const filter = {};

    if (status && status !== 'all') {
      filter.status = status;
    }

    if (category && category !== 'all' && isValidObjectId(category)) {
      filter.category = category;
    }

    if (search?.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ name: regex }, { sku: regex }];
    }

    let sortOption = { createdAt: -1 };
    if (sort === 'price-asc') sortOption = { price: 1 };
    if (sort === 'price-desc') sortOption = { price: -1 };

    const products = await Product.find(filter)
      .populate('category', 'name slug')
      .sort(sortOption);

    res.status(200).json({ success: true, products });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/seller/products/:id (Seller only)
 */
export async function getSellerProductById(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }

    if (!ensureDatabaseConnected(res)) return;

    const product = await Product.findById(id).populate('category', 'name slug');
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    res.status(200).json({ success: true, product });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/products (Seller only)
 */
export async function createProduct(req, res, next) {
  try {
    const payload = sanitizeProductPayload(req.body);
    const validationError = validateProductFields(payload);
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    if (!ensureDatabaseConnected(res)) return;

    const categoryDoc = await Category.findById(payload.category);
    if (!categoryDoc) {
      return res.status(400).json({ success: false, message: 'Selected category does not exist.' });
    }
    if (categoryDoc.status !== 'active' || !isAllowedCategorySlug(categoryDoc.slug)) {
      return res.status(400).json({
        success: false,
        message: 'Products can only be assigned to active Sneakers, Boots, or Joggers categories.',
      });
    }

    // A name without English letters or numbers, such as one in Urdu, gives no slug
    const baseSlug = slugify(payload.name) || slugify(payload.sku) || 'shoe';
    const slugExists = await Product.findOne({ slug: baseSlug });
    const finalSlug = slugExists ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const skuExists = await Product.findOne({ sku: payload.sku });
    if (skuExists) {
      return res.status(409).json({
        success: false,
        message: `SKU "${payload.sku}" is already assigned to another product.`,
      });
    }

    const product = await Product.create({
      ...payload,
      sizes: sortSizes(payload.sizes),
      slug: finalSlug,
    });

    const populated = await product.populate('category', 'name slug');

    res.status(201).json({
      success: true,
      message: 'Product created successfully.',
      product: populated,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A product with this SKU or slug already exists.',
      });
    }
    next(error);
  }
}

/**
 * PUT /api/products/:id (Seller only)
 */
export async function updateProduct(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }

    if (!ensureDatabaseConnected(res)) return;

    const existingProduct = await Product.findById(id);
    if (!existingProduct) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    let payload = sanitizeProductPayload(req.body);
    if (req.body.opened && typeof req.body.opened === 'object') {
      payload = mergeProductFields(
        payload,
        sanitizeProductPayload(req.body.opened),
        sanitizeProductPayload(existingProduct.toObject())
      );
    }
    const validationError = validateProductFields(payload);
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    const categoryDoc = await Category.findById(payload.category);
    if (!categoryDoc) {
      return res.status(400).json({ success: false, message: 'Selected category does not exist.' });
    }
    // A product may stay in a category that was switched off, so its other details can be edited
    const keepsCategory = payload.category === String(existingProduct.category);
    if (
      !keepsCategory &&
      (categoryDoc.status !== 'active' || !isAllowedCategorySlug(categoryDoc.slug))
    ) {
      return res.status(400).json({
        success: false,
        message: 'Products can only be assigned to active Sneakers, Boots, or Joggers categories.',
      });
    }

    const skuConflict = await Product.findOne({ _id: { $ne: id }, sku: payload.sku });
    if (skuConflict) {
      return res.status(409).json({
        success: false,
        message: `SKU "${payload.sku}" is already used by another product.`,
      });
    }

    // The slug stays as it is after a rename, so links shared earlier keep working
    const { sizes, ...changes } = payload;
    const openedSizes = Array.isArray(req.body.openedSizes)
      ? req.body.openedSizes.map((size) => String(size).trim())
      : null;
    const product = await updateProductWithStock(id, sizes, changes, { openedSizes });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Product updated successfully.',
      product,
    });
  } catch (error) {
    if (error.statusCode === 409) {
      return sendStockConflict(res, req.params.id, error.message).catch(next);
    }
    next(error);
  }
}

/**
 * DELETE /api/products/:id (Seller only)
 */
export async function deleteProduct(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }

    if (!ensureDatabaseConnected(res)) return;

    const deleted = await Product.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/seller/inventory/:id (Seller only)
 */
export async function updateProductInventory(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }

    const { sizes } = req.body;
    if (!Array.isArray(sizes) || sizes.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'A non-empty sizes array is required.',
      });
    }

    const sanitizedSizes = [];
    for (const item of sizes) {
      const sizeLabel = normalizeSize(cleanText(item?.size));
      const stockNum = Number(item?.stock);
      if (!sizeLabel) {
        return res.status(400).json({ success: false, message: 'Each entry must have a size.' });
      }
      if (Number.isNaN(stockNum) || stockNum < 0 || !Number.isInteger(stockNum)) {
        return res.status(400).json({
          success: false,
          message: `Stock for ${sizeLabel} must be a non-negative whole number.`,
        });
      }
      sanitizedSizes.push({
        size: sizeLabel,
        stock: stockNum,
        previousStock: parsePreviousStock(item?.previousStock),
      });
    }
    const duplicateSize = findDuplicateSize(sanitizedSizes);
    if (duplicateSize) {
      return res
        .status(400)
        .json({ success: false, message: duplicateSizeMessage(duplicateSize) });
    }

    if (!ensureDatabaseConnected(res)) return;

    const product = await updateProductWithStock(id, sanitizedSizes, {}, { keepUnlisted: true });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Inventory updated successfully.',
      product,
    });
  } catch (error) {
    if (error.statusCode === 409) {
      return sendStockConflict(res, req.params.id, error.message).catch(next);
    }
    next(error);
  }
}
