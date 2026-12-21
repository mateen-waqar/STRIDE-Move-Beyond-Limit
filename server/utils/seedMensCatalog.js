import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { slugify } from './slugify.js';

dotenv.config();

const MENS_CATEGORIES = [
  {
    name: 'Sneakers',
    description: "Architectural men's court and street sneakers.",
  },
  {
    name: 'Casual Shoes',
    description: "Everyday men's leather and canvas casual footwear.",
  },
  {
    name: 'Formal Shoes',
    description: "Tailored men's oxfords, derbies, and dress loafers.",
  },
  {
    name: 'Sports Shoes',
    description: "Multi-directional men's gym and court training shoes.",
  },
  {
    name: 'Running Shoes',
    description: "Carbon-plated and cushioned men's road runners.",
  },
  {
    name: 'Boots',
    description: "Rugged and dress men's Chelsea and combat boots.",
  },
  {
    name: 'Sandals & Slides',
    description: "Recovery slides and warm-weather men's sandals.",
  },
];

async function seedMensCatalog() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    console.error('[Seed] MONGODB_URI is missing in server/.env');
    process.exit(1);
  }

  try {
    await mongoose.connect(uri);

    // Safely archive any non-Men's products without deleting records referenced by orders
    const archiveRes = await Product.updateMany(
      { gender: { $ne: 'Men' }, status: { $ne: 'archived' } },
      { $set: { status: 'archived' } }
    );
    console.log(`[Seed] Archived ${archiveRes.modifiedCount} non-Men's product(s).`);

    // Ensure the 7 Men's Footwear categories exist
    for (const cat of MENS_CATEGORIES) {
      const slug = slugify(cat.name);
      await Category.findOneAndUpdate(
        { slug },
        {
          $setOnInsert: {
            name: cat.name,
            slug,
            description: cat.description,
            status: 'active',
          },
        },
        { upsert: true, new: true }
      );
    }
    console.log(`[Seed] Verified ${MENS_CATEGORIES.length} Men's footwear categories.`);
  } catch (error) {
    console.error(`[Seed] Failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedMensCatalog();
