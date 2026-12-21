import mongoose from 'mongoose';

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

/**
 * Connect to MongoDB Atlas using Mongoose when MONGODB_URI is provided.
 * Skips connection gracefully if credentials are not yet configured.
 */
export async function connectDB() {
  const uri = process.env.MONGODB_URI?.trim();

  if (!uri) {
    console.warn(
      '[DB] MONGODB_URI is not set. Skipping MongoDB connection. Add your connection string to server/.env.'
    );
    return null;
  }

  try {
    const conn = await mongoose.connect(uri);
    console.log(`[DB] MongoDB connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`[DB] MongoDB connection error: ${error.message}`);
    throw error;
  }
}

export function getDatabaseStatus() {
  if (!process.env.MONGODB_URI?.trim()) {
    return 'not_configured';
  }
  return READY_STATE_LABELS[mongoose.connection.readyState] || 'unknown';
}
