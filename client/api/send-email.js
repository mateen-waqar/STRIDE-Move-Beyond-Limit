import { createHash, timingSafeEqual } from 'node:crypto';
import nodemailer from 'nodemailer';

const digest = (value) => createHash('sha256').update(String(value)).digest();
const isText = (value) => typeof value === 'string' && value.length > 0;

/**
 * POST /api/send-email (Vercel function, called only by the STRIDE back end)
 * Sends one email through the shop's own mailbox. It lives here because Render's free plan
 * blocks the SMTP ports and Vercel does not. Without the shared EMAIL_SECRET it does nothing.
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, code: 'METHOD_NOT_ALLOWED' });
  }

  const secret = process.env.EMAIL_SECRET?.trim();
  const user = process.env.SMTP_USER?.trim() || 'info@sanestix.com';
  const pass = process.env.SMTP_PASSWORD;
  if (!secret || !pass) {
    return res.status(500).json({ success: false, code: 'NOT_CONFIGURED' });
  }
  if (!timingSafeEqual(digest(req.headers['x-email-secret']), digest(secret))) {
    return res.status(401).json({ success: false, code: 'WRONG_SECRET' });
  }

  const { to, subject, html, text, replyTo } = req.body || {};
  if (![to, subject, html, text].every(isText)) {
    return res.status(400).json({ success: false, code: 'MISSING_FIELD' });
  }

  const port = Number(process.env.SMTP_PORT) || 465;
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST?.trim() || 'smtp.hostinger.com',
    port,
    secure: port === 465,
    // Any other port must switch to encryption before the password is sent
    requireTLS: port !== 465,
    auth: { user, pass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });

  try {
    await transport.sendMail({
      from: { name: 'STRIDE', address: user },
      // As an object, so the text can only ever be one address
      to: { name: '', address: to },
      subject,
      html,
      text,
      ...(isText(replyTo) && { replyTo }),
    });
    return res.status(200).json({ success: true });
  } catch (error) {
    // The full message can quote the customer's address, so only the codes are passed on
    const code = [error.code, error.responseCode].filter(Boolean).join(' ') || 'UNKNOWN';
    // 503 means the mail server was never reached, so trying again cannot send it twice
    return res.status(error.command === 'CONN' ? 503 : 502).json({ success: false, code });
  } finally {
    transport.close();
  }
}
