import mongoose from 'mongoose';
import { MongoMemoryReplSet, MongoMemoryServer } from 'mongodb-memory-server-core';
import app from '../app.js';
import Cart from '../models/Cart.js';
import Category from '../models/Category.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import LoginAttempt from '../models/LoginAttempt.js';
import User from '../models/User.js';

const PASSWORD = 'test-password';
let counter = 0;
const unique = () => `${Date.now()}-${++counter}`;

/**
 * Starts a throwaway local MongoDB and the real Express app on a random port.
 * MONGODB_URI and server/.env are never read, so the tests cannot reach a live database.
 */
export async function startTestStore({ replicaSet }) {
  process.env.JWT_SECRET = 'test-only-secret';
  process.env.NODE_ENV = 'test';

  const mongo = replicaSet
    ? await MongoMemoryReplSet.create({ replSet: { count: 1 } })
    : await MongoMemoryServer.create();

  let server;
  const stop = async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    await mongo.stop();
  };

  try {
    await mongoose.connect(mongo.getUri('stride_test'));
    await Promise.all([Cart, Category, LoginAttempt, Order, Product, User].map((m) => m.createIndexes()));

    server = await new Promise((resolve, reject) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
      s.once('error', reject);
    });
  } catch (error) {
    await stop();
    throw error;
  }

  return { baseUrl: `http://127.0.0.1:${server.address().port}`, stop };
}

/** Minimal HTTP client that keeps the sign-in cookie, like a browser would. */
export function createClient(baseUrl) {
  const cookies = new Map();

  async function request(method, path, body, headers = {}) {
    const response = await fetch(`${baseUrl}/api${path}`, {
      method,
      headers: {
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(cookies.size > 0 && {
          Cookie: [...cookies].map(([name, value]) => `${name}=${value}`).join('; '),
        }),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const [setCookie] = response.headers.getSetCookie();
    for (const line of response.headers.getSetCookie()) {
      const [, name, value] = line.match(/^([^=]+)=([^;]*)/);
      cookies.set(name, value);
    }
    return { status: response.status, body: await response.json(), setCookie };
  }

  return {
    get: (path) => request('GET', path),
    post: (path, body, headers) => request('POST', path, body, headers),
    put: (path, body) => request('PUT', path, body),
    patch: (path, body) => request('PATCH', path, body),
  };
}

export function newAccount() {
  return { name: 'Test Customer', email: `customer-${unique()}@example.com`, password: PASSWORD };
}

export async function signUpCustomer(baseUrl) {
  const client = createClient(baseUrl);
  const res = await client.post('/auth/register', newAccount());
  if (res.status !== 201) throw new Error(`Sign-up failed: ${res.body.message}`);
  return client;
}

/** Sellers cannot self-register, so create one directly, as `npm run seed:seller` does. */
export async function signInSeller(baseUrl) {
  const email = `seller-${unique()}@example.com`;
  await User.create({ name: 'Test Seller', email, password: PASSWORD, role: 'seller' });
  const client = createClient(baseUrl);
  const res = await client.post('/auth/login', { email, password: PASSWORD });
  if (res.status !== 200) throw new Error(`Seller sign-in failed: ${res.body.message}`);
  return client;
}

export async function createProduct({ price = 10000, stock = 5 } = {}) {
  const category = await Category.findOneAndUpdate(
    { slug: 'sneakers' },
    { $setOnInsert: { name: 'Sneakers', slug: 'sneakers' } },
    { upsert: true, returnDocument: 'after' }
  );
  const id = unique();
  return Product.create({
    name: `Test Sneaker ${id}`,
    slug: `test-sneaker-${id}`,
    sku: `TEST-${id}`,
    description: 'A sneaker used only by the automated tests.',
    price,
    category: category._id,
    images: ['https://example.com/shoe.jpg'],
    sizes: [
      { size: 'UK 8', stock },
      { size: 'UK 9', stock },
    ],
    status: 'active',
  });
}

export async function stockOf(product, size = 'UK 8') {
  const fresh = await Product.findById(product._id);
  return fresh.sizes.find((s) => s.size === size).stock;
}

export const SHIPPING_ADDRESS = {
  fullName: 'Test Customer',
  email: 'delivery@example.com',
  phone: '03000000000',
  address: '1 Test Street',
  city: 'Lahore',
  province: 'Punjab',
};
