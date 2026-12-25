import crypto from 'crypto';
import LoginAttempt from '../models/LoginAttempt.js';

const MAX_ATTEMPTS = 10;
const WINDOW_MINUTES = 15;

/**
 * Attempts are counted per account, not per address: requests reach the API through Vercel, so
 * many customers can seem to share one address. A browser that has signed in to the account before
 * has its own count, so a stranger guessing passwords cannot lock the owner out of it.
 */
function attemptKey(email, deviceId) {
  return crypto.createHash('sha256').update(`${email}|${deviceId || ''}`).digest('hex');
}

/**
 * Counts this attempt before the password is checked, so many at once cannot slip through.
 * Returns 0 when it may go ahead, or the minutes left to wait.
 */
export async function countLoginAttempt(email, deviceId) {
  const now = new Date();
  const isOver = { $lte: [{ $ifNull: ['$expiresAt', now] }, now] };
  const update = [
    {
      $set: {
        count: { $cond: [isOver, 1, { $add: ['$count', 1] }] },
        expiresAt: {
          $cond: [isOver, new Date(now.getTime() + WINDOW_MINUTES * 60 * 1000), '$expiresAt'],
        },
      },
    },
  ];
  const save = () =>
    LoginAttempt.findOneAndUpdate({ key: attemptKey(email, deviceId) }, update, {
      upsert: true,
      returnDocument: 'after',
      updatePipeline: true,
    });

  // Two first attempts at the same moment can both try to create the record
  const attempt = await save().catch((error) => {
    if (error.code === 11000) return save();
    throw error;
  });
  if (attempt.count <= MAX_ATTEMPTS) return 0;
  return Math.max(1, Math.ceil((attempt.expiresAt - now) / 60000));
}

export async function clearLoginAttempts(email, deviceId) {
  await LoginAttempt.deleteOne({ key: attemptKey(email, deviceId) });
}
