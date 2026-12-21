import mongoose from 'mongoose';

export function ensureDatabaseConnected(res) {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({
      success: false,
      message: 'Database is not connected. Configure MONGODB_URI in server/.env.',
    });
    return false;
  }
  return true;
}

export function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}
