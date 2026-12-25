import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { SELLER_SYNC_MESSAGES, syncSeller } from './syncSeller.js';

dotenv.config();

async function seedSeller() {
  const uri = process.env.MONGODB_URI?.trim();

  if (!uri) {
    console.error('[Seed] MONGODB_URI is missing in server/.env');
    process.exit(1);
  }

  try {
    await mongoose.connect(uri);
    const status = await syncSeller();
    const ok = ['created', 'password_updated', 'unchanged'].includes(status);
    console[ok ? 'log' : 'error'](`[Seed] ${SELLER_SYNC_MESSAGES[status]}`);
    if (!ok) process.exitCode = 1;
  } catch (error) {
    console.error(`[Seed] Failed to seed seller: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedSeller();
