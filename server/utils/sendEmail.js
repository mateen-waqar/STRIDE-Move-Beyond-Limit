import { getSiteUrl } from './siteUrl.js';

// Longer than the mail server's own time limits in client/api/send-email.js
const TIMEOUT_MS = 45000;
const RETRY_DELAYS_MS = [2000, 10000];

const getSecret = () => process.env.EMAIL_SECRET?.trim();

export const isEmailEnabled = () => Boolean(getSecret());

/** For the server log, so it is easy to see whether customers get emails. */
export function describeEmailSetup() {
  return isEmailEnabled()
    ? `Order emails are on, sent through ${getSiteUrl()}.`
    : 'Order emails are off. Set EMAIL_SECRET to turn them on.';
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Hands one email to the shop's Vercel function (client/api/send-email.js), which sends it over
 * SMTP. Render's free plan blocks the SMTP ports, so it cannot be sent from here. Tries again
 * only when the mail server was not reached, so the same email is never sent twice.
 */
export async function sendEmail({ to, subject, html, text, replyTo }) {
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(`${getSiteUrl()}/api/send-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Email-Secret': getSecret() },
      body: JSON.stringify({ to, subject, html, text, replyTo }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.ok) return;

    if (response.status !== 503 || attempt >= RETRY_DELAYS_MS.length) {
      const { code } = await response.json().catch(() => ({}));
      throw new Error(`the email function answered ${response.status}${code ? ` (${code})` : ''}`);
    }
    await wait(RETRY_DELAYS_MS[attempt]);
  }
}
