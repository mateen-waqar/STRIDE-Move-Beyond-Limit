import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import LoginAttempt from '../models/LoginAttempt.js';
import {
  createClient,
  createProduct,
  newAccount,
  SHIPPING_ADDRESS,
  signUpCustomer,
  startTestStore,
  stockOf,
} from './helpers.js';

const CROSS_SITE = { 'Sec-Fetch-Site': 'cross-site', Origin: 'https://evil.example' };

let store;
before(async () => {
  store = await startTestStore({ replicaSet: false });
});
after(() => store?.stop());

const visitor = () => createClient(store.baseUrl);
const guess = (client, email) => client.post('/auth/login', { email, password: 'wrong-password' });

describe('password guessing', () => {
  it('stops after 10 wrong passwords, even when they all arrive at once', async () => {
    const account = newAccount();
    await visitor().post('/auth/register', account);
    const results = await Promise.all(
      Array.from({ length: 30 }, () => guess(visitor(), account.email))
    );
    assert.equal(results.filter((r) => r.status === 401).length, 10);
    const blocked = results.filter((r) => r.status === 429);
    assert.equal(blocked.length, 20);
    assert.match(blocked[0].body.message, /Try again in 15 minutes/);
    assert.equal((await visitor().post('/auth/login', account)).status, 429);
    assert.equal((await visitor().post('/auth/login', { ...account, email: account.email.toUpperCase() })).status, 429);
  });

  it('does not lock out the owner on a browser they have used before', async () => {
    const account = newAccount();
    const owner = visitor();
    await owner.post('/auth/register', account);
    await owner.post('/auth/logout');
    for (let i = 0; i < 11; i += 1) await guess(visitor(), account.email);
    assert.equal((await owner.post('/auth/login', account)).status, 200);

    // That browser has a limit of its own, and is no help with other accounts
    const other = newAccount();
    await visitor().post('/auth/register', other);
    for (const email of [account.email, other.email]) {
      for (let i = 0; i < 10; i += 1) assert.equal((await guess(owner, email)).status, 401);
      assert.equal((await guess(owner, email)).status, 429);
    }
  });

  it('starts again after the right password, or when the wait is over', async () => {
    const account = newAccount();
    await visitor().post('/auth/register', account);
    for (let round = 0; round < 2; round += 1) {
      for (let i = 0; i < 9; i += 1) await guess(visitor(), account.email);
      assert.equal((await visitor().post('/auth/login', account)).status, 200);
    }
    for (let i = 0; i < 11; i += 1) await guess(visitor(), account.email);
    await LoginAttempt.updateMany({}, { expiresAt: new Date(Date.now() - 1000) });
    assert.equal((await visitor().post('/auth/login', account)).status, 200);
  });

  it('does not accept the remembered-browser cookie as a sign-in', async () => {
    const res = await fetch(`${store.baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newAccount()),
    });
    const device = res.headers.getSetCookie().find((c) => c.startsWith('stride_device='));
    const token = device.split(';')[0].replace('stride_device=', 'stride_token=');
    const me = await fetch(`${store.baseUrl}/api/auth/me`, { headers: { Cookie: token } });
    assert.equal(me.status, 401);
  });
});

describe('requests from another website', () => {
  it('cannot change anything for a signed-in customer', async () => {
    const customer = await signUpCustomer(store.baseUrl);
    const product = await createProduct({ stock: 5 });
    await customer.post('/cart/items', { productId: product._id, size: 'UK 8' });
    const order = { shippingAddress: SHIPPING_ADDRESS };
    assert.equal((await customer.post('/orders', order, CROSS_SITE)).status, 403);

    // An older browser sends no Sec-Fetch-Site, but a form still cannot send JSON
    for (const type of ['application/x-www-form-urlencoded', 'text/plain']) {
      const res = await customer.post('/orders', order, { 'Content-Type': type });
      assert.equal(res.status, 400);
    }
    assert.equal(await stockOf(product), 5);
    assert.equal(
      (await customer.post('/orders', order, { 'Sec-Fetch-Site': 'same-origin' })).status,
      201
    );
  });

  it('do not carry the sign-in cookie on the live shop', async () => {
    process.env.NODE_ENV = 'production';
    const res = await visitor().post('/auth/register', newAccount());
    process.env.NODE_ENV = 'test';
    assert.match(res.setCookie, /SameSite=Lax/);
    assert.match(res.setCookie, /Secure/);
  });
});
