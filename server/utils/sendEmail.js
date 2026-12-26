const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';
const DEFAULT_SENDER = 'info@sanestix.com';
const TIMEOUT_MS = 10000;
const RETRY_DELAYS_MS = [2000, 10000];

const getApiKey = () => process.env.BREVO_API_KEY?.trim();
const getSender = () => process.env.EMAIL_FROM?.trim() || DEFAULT_SENDER;

export const isEmailEnabled = () => Boolean(getApiKey());

/** For the server log, so it is easy to see whether customers get emails. */
export function describeEmailSetup() {
  return isEmailEnabled()
    ? `Order emails are on, sent from ${getSender()}.`
    : 'Order emails are off. Set BREVO_API_KEY to turn them on.';
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Sends one email through Brevo's web API. SMTP is not an option here, because Render's free
 * plan blocks its ports. Tries again only when Brevo definitely did not accept the email, so a
 * lost reply never sends the same email twice.
 */
export async function sendEmail({ to, subject, html, text, replyTo }) {
  const body = JSON.stringify({
    sender: { name: 'STRIDE', email: getSender() },
    to: [{ email: to }],
    subject,
    htmlContent: html,
    textContent: text,
    ...(replyTo && { replyTo: { email: replyTo } }),
  });

  for (let attempt = 0; ; attempt++) {
    const response = await fetch(BREVO_URL, {
      method: 'POST',
      headers: {
        'api-key': getApiKey(),
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.ok) return;

    const canRetry = response.status === 429 || response.status === 503;
    if (!canRetry || attempt >= RETRY_DELAYS_MS.length) {
      // Brevo's message can quote the customer's address, so only its error code is kept
      const { code } = await response.json().catch(() => ({}));
      throw new Error(`Brevo answered ${response.status}${code ? ` (${code})` : ''}`);
    }
    await wait(RETRY_DELAYS_MS[attempt]);
  }
}
