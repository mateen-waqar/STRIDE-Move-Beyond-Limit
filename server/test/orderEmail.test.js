import assert from 'node:assert/strict';
import { after, afterEach, before, beforeEach, describe, it } from 'node:test';
import StoreSettings from '../models/StoreSettings.js';
import { buildOrderEmail } from '../utils/orderEmail.js';
import {
  createProduct,
  SHIPPING_ADDRESS,
  signInSeller,
  signUpCustomer,
  startTestStore,
} from './helpers.js';

const realFetch = globalThis.fetch;

describe('order status emails', () => {
  let store;
  let seller;
  let sent;
  let brevoReply;

  before(async () => {
    store = await startTestStore({ replicaSet: true });
    seller = await signInSeller(store.baseUrl);
    await StoreSettings.create({ supportEmail: 'help@example.com' });
  });
  after(() => store?.stop());

  beforeEach(() => {
    process.env.BREVO_API_KEY = 'test-key';
    sent = [];
    brevoReply = () => Response.json({ messageId: '<1@test>' }, { status: 201 });
    // Nothing leaves the computer: calls to Brevo are caught here
    globalThis.fetch = async (url, options) => {
      if (!String(url).startsWith('https://api.brevo.com/')) return realFetch(url, options);
      sent.push({ headers: options.headers, ...JSON.parse(options.body) });
      return brevoReply();
    };
  });
  afterEach(() => {
    globalThis.fetch = realFetch;
    delete process.env.BREVO_API_KEY;
  });

  async function waitForEmails(count) {
    for (let i = 0; i < 100 && sent.length < count; i++) {
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    // A little longer, to catch an email that should not have been sent
    await new Promise((resolve) => setTimeout(resolve, 50));
    assert.equal(sent.length, count);
    return sent.at(-1);
  }

  async function placeOrder(customer, body = {}) {
    const product = await createProduct({ price: 10000 });
    await customer.post('/cart/items', { productId: product._id, size: 'UK 8', quantity: 1 });
    const res = await customer.post('/orders', { shippingAddress: SHIPPING_ADDRESS, ...body });
    assert.equal(res.status, 201, res.body.message);
    return res.body.order;
  }

  const setStatus = async (order, status, reason) => {
    const res = await seller.patch(`/seller/orders/${order._id}/status`, { status, reason });
    assert.equal(res.status, 200, res.body.message);
  };

  it('emails the checkout address when the order is placed', async () => {
    const order = await placeOrder(await signUpCustomer(store.baseUrl));
    const email = await waitForEmails(1);

    assert.equal(email.headers['api-key'], 'test-key');
    assert.deepEqual(email.to, [{ email: SHIPPING_ADDRESS.email }]);
    assert.deepEqual(email.sender, { name: 'STRIDE', email: 'info@sanestix.com' });
    assert.deepEqual(email.replyTo, { email: 'help@example.com' });
    assert.equal(email.subject, `We have your order (${order.orderNumber})`);
    for (const body of [email.htmlContent, email.textContent]) {
      assert.match(body, /PKR 10,500/);
      assert.ok(body.includes(`/orders/${order._id}`));
      assert.ok(body.includes(order.items[0].name));
      assert.ok(!body.includes(SHIPPING_ADDRESS.fullName));
    }
  });

  it('emails once for each status the seller sets', async () => {
    const order = await placeOrder(await signUpCustomer(store.baseUrl));
    await waitForEmails(1);
    const subjects = {
      confirmed: /confirmed/,
      processing: /preparing/,
      shipped: /on its way/,
      delivered: /delivered/,
    };
    let count = 1;
    for (const [status, subject] of Object.entries(subjects)) {
      await setStatus(order, status, status === 'shipped' ? 'Tracking no. 123' : undefined);
      const email = await waitForEmails(++count);
      assert.match(email.subject, subject);
      assert.equal(/Tracking no\. 123/.test(email.textContent), status === 'shipped');
    }
  });

  it('emails when an order is cancelled or returned, with the seller’s reason', async () => {
    const customer = await signUpCustomer(store.baseUrl);

    const cancelledByCustomer = await placeOrder(customer);
    await waitForEmails(1);
    const res = await customer.post(`/orders/${cancelledByCustomer._id}/cancel`, {});
    assert.equal(res.status, 200);
    assert.match((await waitForEmails(2)).subject, /cancelled/);

    const cancelledBySeller = await placeOrder(customer);
    await waitForEmails(3);
    await setStatus(cancelledBySeller, 'cancelled', 'Damaged <pair>');
    const email = await waitForEmails(4);
    assert.match(email.textContent, /Damaged <pair>/);
    assert.match(email.htmlContent, /Damaged &lt;pair&gt;/);

    const returned = await placeOrder(customer);
    await waitForEmails(5);
    for (const status of ['confirmed', 'processing', 'shipped', 'returned']) {
      await setStatus(returned, status);
    }
    await waitForEmails(9);
    assert.equal(sent.filter((e) => /returned/.test(e.subject)).length, 1);
  });

  it('sends nothing for a rejected change or a repeated checkout', async () => {
    const customer = await signUpCustomer(store.baseUrl);
    const order = await placeOrder(customer, { checkoutId: 'same-checkout' });
    await waitForEmails(1);

    const rejected = await seller.patch(`/seller/orders/${order._id}/status`, {
      status: 'delivered',
    });
    assert.equal(rejected.status, 400);
    const repeated = await customer.post('/orders', {
      shippingAddress: SHIPPING_ADDRESS,
      checkoutId: 'same-checkout',
    });
    assert.equal(repeated.status, 200);
    await waitForEmails(1);
  });

  it('keeps the order when the email fails, and logs it without the address', async (t) => {
    const log = t.mock.method(console, 'error', () => {});
    brevoReply = () =>
      Response.json(
        { code: 'invalid_parameter', message: `Bad address ${SHIPPING_ADDRESS.email}` },
        { status: 400 }
      );
    const order = await placeOrder(await signUpCustomer(store.baseUrl));
    await waitForEmails(1);

    const line = log.mock.calls.map((call) => call.arguments.join(' ')).join('\n');
    assert.match(line, /was not sent: Brevo answered 400 \(invalid_parameter\)/);
    assert.ok(line.includes(order.orderNumber));
    assert.ok(!line.includes(SHIPPING_ADDRESS.email));

    brevoReply = () => {
      throw new TypeError('fetch failed');
    };
    await setStatus(order, 'confirmed');
    await waitForEmails(2);
  });

  it('sends nothing without an API key', async () => {
    delete process.env.BREVO_API_KEY;
    await placeOrder(await signUpCustomer(store.baseUrl));
    await waitForEmails(0);
  });

  it('escapes product names in the HTML', () => {
    const { html } = buildOrderEmail({
      _id: '1',
      orderNumber: 'STR-1',
      orderStatus: 'pending',
      items: [{ name: '<b>Shoe</b>', size: 'UK 8', quantity: 1, lineTotal: 1 }],
      shippingFee: 0,
      total: 1,
    });
    assert.ok(html.includes('&lt;b&gt;Shoe&lt;/b&gt;'));
    assert.ok(!html.includes('<b>Shoe'));
  });
});
