import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { ALLOWED_CATEGORIES, ALLOWED_CATEGORY_SLUGS } from './allowedCategories.js';

dotenv.config();

async function seedMensCatalog() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    console.error('[Seed] MONGODB_URI is missing in server/.env');
    process.exit(1);
  }

  try {
    await mongoose.connect(uri);

    // 1. Ensure the 3 official Men's Footwear categories exist and are active
    const allowedIds = [];
    for (const cat of ALLOWED_CATEGORIES) {
      const doc = await Category.findOneAndUpdate(
        { slug: cat.slug },
        {
          $set: {
            name: cat.name,
            slug: cat.slug,
            description: cat.description,
            status: 'active',
          },
        },
        { upsert: true, returnDocument: 'after' }
      );
      allowedIds.push(doc._id);
    }

    // 2. Safely deactivate any other categories without deleting historical references
    const deactivatedCats = await Category.updateMany(
      { slug: { $nin: ALLOWED_CATEGORY_SLUGS }, status: { $ne: 'inactive' } },
      { $set: { status: 'inactive' } }
    );

    // 3. Safely archive non-Men's products or products in removed categories (preserving order history)
    const archivedProds = await Product.updateMany(
      {
        $or: [{ gender: { $ne: 'Men' } }, { category: { $nin: allowedIds } }],
        status: { $ne: 'archived' },
      },
      { $set: { status: 'archived' } }
    );

    console.log(`[Seed] Verified 3 active Men's categories: Sneakers, Boots, Joggers.`);
    console.log(`[Seed] Deactivated ${deactivatedCats.modifiedCount} legacy category(ies).`);
    console.log(`[Seed] Archived ${archivedProds.modifiedCount} legacy product(s).`);
  } catch (error) {
    console.error(`[Seed] Failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedMensCatalog();
