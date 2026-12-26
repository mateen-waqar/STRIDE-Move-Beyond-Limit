import { formatPrice } from './pricing.js';
import { isEmailEnabled, sendEmail } from './sendEmail.js';
import { getSiteUrl } from './siteUrl.js';
import { getStoreSettings } from './storeSettings.js';

const cashReminder = (order) => `Keep ${formatPrice(order.total)} in cash ready for delivery.`;

// What the customer reads at each order status
const STATUS_CONTENT = {
  pending: {
    subject: 'We have your order',
    heading: 'Order placed',
    text: (order) => `Thank you for your order. We will email you when it is confirmed. ${cashReminder(order)}`,
  },
  confirmed: {
    subject: 'Your order is confirmed',
    heading: 'Order confirmed',
    text: () => 'We have confirmed your order and will start preparing it soon.',
  },
  processing: {
    subject: 'We are preparing your order',
    heading: 'Being prepared',
    text: () => 'We are packing your order. We will email you when it ships.',
  },
  shipped: {
    subject: 'Your order is on its way',
    heading: 'On its way',
    text: (order) => `Your order has shipped. ${cashReminder(order)}`,
  },
  delivered: {
    subject: 'Your order was delivered',
    heading: 'Delivered',
    text: () => 'Your order has been delivered. Thank you for shopping with STRIDE.',
  },
  cancelled: {
    subject: 'Your order was cancelled',
    heading: 'Order cancelled',
    text: () => 'Your order has been cancelled. There is nothing to pay.',
  },
  returned: {
    subject: 'Your order was returned',
    heading: 'Order returned',
    text: () => 'Your parcel came back to us, so this order is now closed. There is nothing to pay.',
  },
};

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);

/**
 * Builds the email for the order's current status. The name and address typed at checkout are
 * left out on purpose: anyone can type any email there, so their text must not reach strangers.
 */
export function buildOrderEmail(order, { note = '', supportEmail = '', supportPhone = '' } = {}) {
  const content = STATUS_CONTENT[order.orderStatus];
  const message = content.text(order);
  const orderUrl = `${getSiteUrl()}/orders/${order._id}`;
  const contact = [supportEmail, supportPhone].filter(Boolean).join(' or ');
  const help = contact ? `Need help? Contact us at ${contact}.` : '';

  const rows = [
    ...order.items.map((item) => [
      `${item.name}, ${item.size} × ${item.quantity}`,
      formatPrice(item.lineTotal),
    ]),
    ['Delivery', order.shippingFee === 0 ? 'Free' : formatPrice(order.shippingFee)],
    ['Total (cash on delivery)', formatPrice(order.total)],
  ];

  const text = [
    content.heading,
    `Order ${order.orderNumber}`,
    message,
    note && `Note from STRIDE: ${note}`,
    rows.map(([label, amount]) => `${label}: ${amount}`).join('\n'),
    `See your order: ${orderUrl}`,
    help,
  ]
    .filter(Boolean)
    .join('\n\n');

  const rowsHtml = rows
    .map(([label, amount], index) => {
      const weight = index === rows.length - 1 ? 'bold' : 'normal';
      const cell = `padding:12px 0;border-top:1px solid #d5d2cc;font-weight:${weight};vertical-align:top`;
      return `<tr><td style="${cell}">${escapeHtml(label)}</td><td align="right" style="${cell};padding-left:16px;white-space:nowrap">${escapeHtml(amount)}</td></tr>`;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(content.subject)}</title></head>
<body style="margin:0;padding:0;background:#efeeea">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#efeeea"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#17181a">
<tr><td style="padding:20px 28px;background:#17181a;color:#ffffff;font-size:20px;font-weight:bold;letter-spacing:4px">STRIDE</td></tr>
<tr><td style="padding:32px 28px">
<h1 style="margin:0 0 4px;font-size:30px;line-height:1.2">${escapeHtml(content.heading)}</h1>
<p style="margin:0 0 20px;color:#55534f">Order ${escapeHtml(order.orderNumber)}</p>
<p style="margin:0 0 20px">${escapeHtml(message)}</p>
${note ? `<p style="margin:0 0 20px;padding:12px 16px;background:#efeeea"><strong>Note from STRIDE:</strong> ${escapeHtml(note)}</p>` : ''}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 28px;font-size:16px;border-bottom:1px solid #d5d2cc">${rowsHtml}</table>
<a href="${escapeHtml(orderUrl)}" style="display:inline-block;padding:14px 24px;background:#7b2d26;color:#ffffff;font-weight:bold;text-decoration:none">See your order</a>
${help ? `<p style="margin:28px 0 0;color:#55534f">${escapeHtml(help)}</p>` : ''}
</td></tr></table>
</td></tr></table>
</body>
</html>`;

  return { subject: `${content.subject} (${order.orderNumber})`, html, text };
}

/**
 * Emails the customer about the order's current status, at the address given at checkout.
 * Never throws and is not awaited by callers: a failed email must not fail or slow the order.
 */
export async function emailOrderStatus(order, { note } = {}) {
  if (!isEmailEnabled()) return;
  try {
    const { supportEmail, supportPhone } = await getStoreSettings();
    await sendEmail({
      to: order.shippingAddress.email,
      replyTo: supportEmail,
      ...buildOrderEmail(order, { note, supportEmail, supportPhone }),
    });
  } catch (error) {
    console.error(
      `[Email] ${order.orderNumber} "${order.orderStatus}" email was not sent: ${error.message}`
    );
  }
}
