import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { ALLOWED_CATEGORY_SLUGS, isAllowedCategorySlug } from '../utils/allowedCategories.js';
import { cleanText, ensureDatabaseConnected, isValidObjectId } from '../utils/dbCheck.js';
import { escapeRegex } from '../utils/regex.js';
import { slugify } from '../utils/slugify.js';

export async function getPublicCategories(_req, res, next) {
  try {
    if (!ensureDatabaseConnected(res)) return;
    const categories = await Category.find({
      status: 'active',
      slug: { $in: ALLOWED_CATEGORY_SLUGS },
    }).sort({ name: 1 });
    res.status(200).json({ success: true, categories });
  } catch (error) {
    next(error);
  }
}

export async function getSellerCategories(_req, res, next) {
  try {
    if (!ensureDatabaseConnected(res)) return;
    const categories = await Category.find().sort({ name: 1 }).lean();
    const counts = await Product.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

    const enriched = categories.map((cat) => ({
      ...cat,
      productCount: countMap.get(String(cat._id)) || 0,
    }));

    res.status(200).json({ success: true, categories: enriched });
  } catch (error) {
    next(error);
  }
}

export async function createCategory(req, res, next) {
  try {
    const { status } = req.body;
    const name = req.body.name === undefined ? undefined : cleanText(req.body.name);
    const description =
      req.body.description === undefined ? undefined : cleanText(req.body.description);

    if (!name?.trim() || name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Category name must be at least 2 characters.',
      });
    }

    const slug = slugify(name);
    if (!slug) {
      return res.status(400).json({
        success: false,
        message: 'Category name must contain alphanumeric characters.',
      });
    }

    if (!isAllowedCategorySlug(slug)) {
      return res.status(400).json({
        success: false,
        message: 'STRIDE only supports Sneakers, Boots, and Joggers categories.',
      });
    }

    if (status && !['active', 'inactive'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Category status must be active or inactive.',
      });
    }

    if (!ensureDatabaseConnected(res)) return;

    const existing = await Category.findOne({
      $or: [{ slug }, { name: new RegExp(`^${escapeRegex(name.trim())}$`, 'i') }],
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'A category with this name or slug already exists.',
      });
    }

    const category = await Category.create({
      name: name.trim(),
      slug,
      description: description?.trim() || '',
      status: status || 'active',
    });

    res.status(201).json({
      success: true,
      message: 'Category created successfully.',
      category,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A category with this name or slug already exists.',
      });
    }
    next(error);
  }
}

export async function updateCategory(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid category ID.' });
    }

    const { status } = req.body;
    const name = req.body.name === undefined ? undefined : cleanText(req.body.name);
    const description =
      req.body.description === undefined ? undefined : cleanText(req.body.description);
    if (name !== undefined && (!name?.trim() || name.trim().length < 2)) {
      return res.status(400).json({
        success: false,
        message: 'Category name must be at least 2 characters.',
      });
    }

    if (status && !['active', 'inactive'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Category status must be active or inactive.',
      });
    }

    if (!ensureDatabaseConnected(res)) return;

    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    if (name?.trim()) {
      const newSlug = slugify(name);
      if (!isAllowedCategorySlug(newSlug)) {
        return res.status(400).json({
          success: false,
          message: 'STRIDE only supports Sneakers, Boots, and Joggers categories.',
        });
      }
      const duplicate = await Category.findOne({
        _id: { $ne: id },
        $or: [{ slug: newSlug }, { name: new RegExp(`^${escapeRegex(name.trim())}$`, 'i') }],
      });
      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: 'Another category with this name or slug already exists.',
        });
      }
      category.name = name.trim();
      category.slug = newSlug;
    }

    if (description !== undefined) category.description = description.trim();
    if (status !== undefined) category.status = status;

    await category.save();

    res.status(200).json({
      success: true,
      message: 'Category updated successfully.',
      category,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteCategory(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid category ID.' });
    }

    if (!ensureDatabaseConnected(res)) return;

    const productCount = await Product.countDocuments({ category: id });
    if (productCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete category because ${productCount} product(s) are assigned to it.`,
      });
    }

    const deleted = await Category.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Category deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
}
