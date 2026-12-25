import assert from 'node:assert/strict';
import { after, before, beforeEach, it } from 'node:test';
import User from '../models/User.js';
import { syncSeller } from '../utils/syncSeller.js';
import { createClient, startTestStore } from './helpers.js';

const EMAIL = 'owner@example.com';
const env = (SELLER_PASSWORD, SELLER_EMAIL = EMAIL) => ({ SELLER_EMAIL, SELLER_PASSWORD });

let store;
before(async () => {
  store = await startTestStore({ replicaSet: false });
});
after(() => store?.stop());
beforeEach(() => User.deleteMany({}));

const signIn = (password) =>
  createClient(store.baseUrl).post('/auth/login', { email: EMAIL, password });

it('creates a seller who can sign in and open the dashboard', async () => {
  assert.equal(await syncSeller(env(' first-pass\n', ' Owner@Example.com ')), 'created');

  const client = createClient(store.baseUrl);
  const res = await client.post('/auth/login', { email: EMAIL, password: 'first-pass' });
  assert.equal(res.status, 200);
  assert.equal(res.body.user.role, 'seller');
  assert.equal((await client.get('/seller/dashboard')).status, 200);
});

it('replaces the old password of a seller made before this existed', async () => {
  await User.create({ name: 'Owner', email: EMAIL, password: 'old-pass', role: 'seller' });

  assert.equal(await syncSeller(env('new-pass')), 'password_updated');
  assert.equal((await signIn('new-pass')).status, 200);
  assert.equal((await signIn('old-pass')).status, 401);
});

it('keeps a password changed elsewhere until SELLER_PASSWORD changes', async () => {
  await syncSeller(env('first-pass'));
  const seller = await User.findOne({ email: EMAIL });
  seller.password = 'changed-elsewhere';
  await seller.save();

  assert.equal(await syncSeller(env('first-pass')), 'unchanged');
  assert.equal((await signIn('changed-elsewhere')).status, 200);

  assert.equal(await syncSeller(env('second-pass')), 'password_updated');
  assert.equal((await signIn('second-pass')).status, 200);
});

it('ends earlier sign-ins when the password changes', async () => {
  await syncSeller(env('first-pass'));
  const client = createClient(store.baseUrl);
  await client.post('/auth/login', { email: EMAIL, password: 'first-pass' });
  await syncSeller(env('first-pass'));
  assert.equal((await client.get('/seller/dashboard')).status, 200);
  await syncSeller(env('second-pass'));
  assert.equal((await client.get('/seller/dashboard')).status, 401);
});

it('removes seller access from the previous email, and gives it back on return', async () => {
  await syncSeller(env('seller-pass'));
  const client = createClient(store.baseUrl);
  await client.post('/auth/login', { email: EMAIL, password: 'seller-pass' });

  assert.equal(await syncSeller(env('seller-pass', 'new@example.com')), 'created');
  assert.equal((await client.get('/seller/dashboard')).status, 401);
  assert.equal((await signIn('seller-pass')).body.user.role, 'customer');

  assert.equal(await syncSeller(env('seller-pass')), 'password_updated');
  assert.equal((await signIn('seller-pass')).body.user.role, 'seller');
  assert.equal(await User.countDocuments({ role: 'seller' }), 1);
});

it('never changes a customer account', async () => {
  await User.create({ name: 'Customer', email: EMAIL, password: 'customer-pass' });

  assert.equal(await syncSeller(env('seller-pass')), 'email_used_by_customer');
  const res = await signIn('customer-pass');
  assert.equal(res.status, 200);
  assert.equal(res.body.user.role, 'customer');
  assert.equal((await signIn('seller-pass')).status, 401);
});

it('does nothing when the values are missing or too short', async () => {
  assert.equal(await syncSeller({}), 'not_configured');
  assert.equal(await syncSeller(env('')), 'not_configured');
  assert.equal(await syncSeller(env('short')), 'password_too_short');
  assert.equal(await User.countDocuments(), 0);
});
