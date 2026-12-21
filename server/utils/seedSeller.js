import dotenv from 'dotenv';
import mongoose from 'mongoose';
import User from '../models/User.js';

dotenv.config();

async function seedSeller() {
  const uri = process.env.MONGODB_URI?.trim();
  const name = process.env.SELLER_NAME?.trim() || 'STRIDE Admin';
  const email = process.env.SELLER_EMAIL?.trim().toLowerCase();
  const password = process.env.SELLER_PASSWORD;

  if (!uri) {
    console.error('[Seed] MONGODB_URI is missing in server/.env');
    process.exit(1);
  }

  if (!email || !password) {
    console.error('[Seed] SELLER_EMAIL and SELLER_PASSWORD must be set in server/.env');
    process.exit(1);
  }

  if (password.length < 6) {
    console.error('[Seed] SELLER_PASSWORD must be at least 6 characters.');
    process.exit(1);
  }

  try {
    await mongoose.connect(uri);

    const existing = await User.findOne({ email });
    if (existing) {
      if (existing.role !== 'seller') {
        console.error(`[Seed] A non-seller account already exists with email ${email}.`);
        process.exit(1);
      }
      console.log(`[Seed] Seller account already exists: ${existing.email}`);
      return;
    }

    const seller = await User.create({
      name,
      email,
      password,
      role: 'seller',
    });

    console.log(`[Seed] Seller account created successfully: ${seller.email}`);
  } catch (error) {
    console.error(`[Seed] Failed to seed seller: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedSeller();
