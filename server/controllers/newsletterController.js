import NewsletterSubscriber from '../models/NewsletterSubscriber.js';
import { ensureDatabaseConnected } from '../utils/dbCheck.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * POST /api/newsletter
 * Saves a sign-up. Repeat sign-ups get the same response, so the endpoint
 * never reveals whether an address is already on the list.
 */
export async function subscribeToNewsletter(req, res, next) {
  try {
    const rawEmail = req.body?.email;
    const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';

    if (!email || email.length > 254 || !EMAIL_PATTERN.test(email)) {
      return res
        .status(400)
        .json({ success: false, message: 'Please provide a valid email address.' });
    }

    if (!ensureDatabaseConnected(res)) return;

    try {
      await NewsletterSubscriber.updateOne(
        { email },
        { $setOnInsert: { email } },
        { upsert: true }
      );
    } catch (error) {
      // Two simultaneous sign-ups for one address: the other request already saved it
      if (error?.code !== 11000) throw error;
    }

    res.status(200).json({ success: true, message: 'You are on the list.' });
  } catch (error) {
    next(error);
  }
}
