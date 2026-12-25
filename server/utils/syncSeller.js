import bcrypt from 'bcryptjs';
import User from '../models/User.js';

/**
 * Makes SELLER_EMAIL and SELLER_PASSWORD work for sign-in, creating the seller if needed.
 *
 * The last password applied from the environment is remembered as a hash on the account.
 * The account is only changed when SELLER_PASSWORD itself changes, so a restart never undoes
 * a password that was changed some other way. Customer accounts are never promoted.
 *
 * Returns a status only. Callers must not log the email or password.
 */
export async function syncSeller(env = process.env) {
  const name = env.SELLER_NAME?.trim() || 'STRIDE Admin';
  const email = env.SELLER_EMAIL?.trim().toLowerCase();
  // Pasted values often carry a stray space or line break.
  const password = env.SELLER_PASSWORD?.trim();

  if (!email || !password) return 'not_configured';
  if (password.length < 6) return 'password_too_short';

  const existing = await User.findOne({ email }).select('+envPasswordHash');
  if (existing && existing.role !== 'seller') return 'email_used_by_customer';
  if (existing?.envPasswordHash && (await bcrypt.compare(password, existing.envPasswordHash))) {
    return 'unchanged';
  }

  const seller = existing || new User({ name, email, role: 'seller' });
  seller.password = password;
  seller.envPasswordHash = await bcrypt.hash(password, 10);
  await seller.save();
  return existing ? 'password_updated' : 'created';
}

export const SELLER_SYNC_MESSAGES = {
  not_configured: 'SELLER_EMAIL and SELLER_PASSWORD are not both set. No seller account was changed.',
  password_too_short: 'SELLER_PASSWORD must be at least 6 characters. No seller account was changed.',
  email_used_by_customer:
    'SELLER_EMAIL belongs to a customer account, so it was not made a seller. Use a different email.',
  unchanged: 'Seller account already matches the last applied SELLER_PASSWORD.',
  password_updated: 'Seller password updated from SELLER_PASSWORD.',
  created: 'Seller account created from SELLER_EMAIL and SELLER_PASSWORD.',
};
