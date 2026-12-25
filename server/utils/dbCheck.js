import mongoose from 'mongoose';

export function ensureDatabaseConnected(res) {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({
      success: false,
      message: 'The shop is not available right now. Please try again in a few minutes.',
    });
    return false;
  }
  return true;
}

/** Trimmed text from a request. Anything that is not text or a number counts as empty. */
export function cleanText(value) {
  return typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';
}

export function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}
