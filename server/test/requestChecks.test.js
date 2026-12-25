import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import Category from '../models/Category.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import {
  createClient,
  createProduct,
  newAccount,
  SHIPPING_ADDRESS,
  signInSeller,
  signUpCustomer,
  startTestStore,
  stockOf,
} from './helpers.js';

let store;
let seller;
before(async () => {
  store = await startTestStore({ replicaSet: true });
  seller = await signInSeller(store.baseUrl);
});
after(() => store?.stop());

const visitor = () => createClient(store.baseUrl);
const customer = () => signUpCustomer(store.baseUrl);
const add = (client, product, quantity = 1, size = 'UK 8') =>
  client.post('/cart/items', { productId: product._id, size, quantity });
const order = (client, address = {}, extra = {}) =>
  client.post('/orders', { shippingAddress: { ...SHIPPING_ADDRESS, ...address }, ...extra });
const form = (product, changes) => ({
  ...product.toObject(),
  category: String(product.category),
  ...changes,
});
const save = (product, changes) => seller.put(`/products/${product._id}`, form(product, changes));

describe('bad input', () => {
  it('gets a clear message, not a server error', async () => {
    const shopper = await customer();
    const product = await createProduct();
    const responses = [
      await visitor().post('/auth/login'),
      await visitor().post('/auth/register'),
      await visitor().post('/auth/login', { email: { a: 1 }, password: ['x'] }),
      await shopper.post('/cart/items'),
      await shopper.post('/cart/merge'),
      await shopper.post('/wishlist/merge'),
      await shopper.post('/orders'),
      await seller.post('/products'),
      await seller.put(`/products/${product._id}`),
      await seller.patch(`/seller/inventory/${product._id}`),
      await seller.post('/seller/categories'),
      await seller.patch(`/seller/orders/${product._id}/status`),
      await save(product, { name: 'x'.repeat(121) }),
      await save(product, { price: '' }),
      await save(product, { price: 0 }),
      await save(product, { compareAtPrice: product.price }),
    ];
    for (const [index, res] of responses.entries()) {
      assert.equal(res.status, 400, `#${index}: ${res.status} ${res.body.message}`);
      assert.ok(res.body.message);
    }
  });

  it('in an address is ignored or read as plain text', async () => {
    await createProduct();
    for (const path of [
      '/products?minPrice=abc',
      '/products?category=boots&category=sneakers',
      '/products?search=a&search=b',
    ]) {
      assert.equal((await visitor().get(path)).status, 200, path);
    }
    assert.equal((await seller.get('/seller/orders?startDate=zz')).status, 200);
  });

  it('accepts a phone number sent as a number at sign-up', async () => {
    const res = await visitor().post('/auth/register', { ...newAccount(), phone: 3001234567 });
    assert.equal(res.status, 201);
  });
});

describe('delivery details', () => {
  it('are refused when nobody could deliver to them', async () => {
    const shopper = await customer();
    await add(shopper, await createProduct());
    for (const wrong of [
      { phone: 'abc' },
      { phone: '0300 12345' },
      { phone: '+1 212 555 0100' },
      { city: '9' },
      { fullName: 'x'.repeat(81) },
      { fullName: { first: 'Ali' } },
      { address: 'x' },
    ]) {
      assert.equal((await order(shopper, wrong)).status, 400, JSON.stringify(wrong));
    }
    assert.equal(
      (await order(shopper, { phone: '+92 300-1234567', city: 'لاہور', fullName: 'علی خان' })).status,
      201
    );
  });
});

describe('order limits', () => {
  it('stop one account taking all the stock', async () => {
    const shopper = await customer();
    const product = await createProduct({ stock: 50 });
    await add(shopper, product, 11);
    const res = await order(shopper);
    assert.equal(res.status, 400);
    assert.match(res.body.message, /up to 10 pairs/);

    const busy = await customer();
    for (let i = 0; i < 10; i += 1) {
      await add(busy, product);
      assert.equal((await order(busy)).status, 201);
    }
    await add(busy, product);
    assert.equal((await order(busy)).status, 429);
    assert.equal(await stockOf(product), 40);
  });
});

describe('an order whose reply was lost', () => {
  it('is not placed twice when the customer tries again', async () => {
    const shopper = await customer();
    const product = await createProduct({ stock: 5 });
    await add(shopper, product);
    const checkout = { checkoutId: 'checkout-1' };
    const first = await order(shopper, {}, checkout);
    const again = await order(shopper, {}, checkout);
    assert.equal(first.status, 201);
    assert.equal(again.status, 200);
    assert.equal(again.body.order._id, first.body.order._id);
    assert.equal(await stockOf(product), 4);

    await add(shopper, product);
    const together = await Promise.all(
      [1, 2, 3].map(() => order(shopper, {}, { checkoutId: 'checkout-2' }))
    );
    assert.equal(new Set(together.map((r) => r.body.order?._id)).size, 1);
    assert.equal(await stockOf(product), 3);

    // The ID belongs to one customer
    const other = await customer();
    await add(other, product);
    assert.equal((await order(other, {}, checkout)).status, 201);
  });
});

describe('a new bag', () => {
  it('keeps every pair when several are added at once', async () => {
    const shopper = await customer();
    const product = await createProduct({ stock: 5 });
    const results = await Promise.all(Array.from({ length: 6 }, () => add(shopper, product)));
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 200, 200, 200, 200, 400]);
    assert.equal((await shopper.get('/cart')).body.cart.itemCount, 5);
  });
});

describe('a category that is switched off', () => {
  it('takes its shoes off sale, but they can still be edited', async () => {
    const product = await createProduct();
    const shopper = await customer();
    await add(shopper, product);
    await Category.updateOne({ _id: product.category }, { status: 'inactive' });
    const bought = await order(shopper);
    const added = await add(shopper, product);
    const dashboard = await seller.get('/seller/dashboard');
    const edited = await save(product, { price: 4321 });
    await Category.updateOne({ _id: product.category }, { status: 'active' });

    assert.equal(bought.status, 400);
    assert.equal(added.status, 404);
    assert.equal(dashboard.body.metrics.activeProducts, 0);
    assert.equal(edited.status, 200, edited.body.message);
  });
});

describe('product details', () => {
  it('keep the old link after a rename, and allow a name in Urdu', async () => {
    const product = await createProduct();
    assert.equal((await save(product, { name: 'جوتے' })).status, 200);
    assert.equal((await visitor().get(`/products/${product.slug}`)).body.product.name, 'جوتے');

    const { _id, slug: _, ...copy } = form(product, { name: 'جوتے', sku: `URDU-${product.sku}` });
    const created = await seller.post('/products', copy);
    assert.equal(created.status, 201, created.body.message);
    assert.match(created.body.product.slug, /^urdu-test/);
  });

  it('get tidy sizes, smallest first', async () => {
    const product = await createProduct();
    const sizes = ['10', 'uk7', 'UK 8.5', 'uk 9'].map((size) => ({ size, stock: 1 }));
    const res = await save(product, { sizes });
    assert.deepEqual(res.body.product.sizes.map((s) => s.size), ['UK 7', 'UK 8.5', 'UK 9', 'UK 10']);
  });

  it('changed in two tabs are both kept, or refused when they clash', async () => {
    const product = await createProduct({ price: 5000 });
    const opened = form(product);
    assert.equal((await save(product, { price: 4000, opened })).status, 200);
    assert.equal((await save(product, { subtitle: 'Second tab', opened })).status, 200);
    const saved = await Product.findById(product._id);
    assert.equal(saved.price, 4000);
    assert.equal(saved.subtitle, 'Second tab');

    const clash = await save(product, { price: 3000, opened });
    assert.equal(clash.status, 409);
    assert.match(clash.body.message, /The price was also changed/);
  });
});

describe('a delivery the customer refused', () => {
  const ship = async (product, quantity = 1) => {
    const shopper = await customer();
    await add(shopper, product, quantity);
    const { order: placed } = (await order(shopper)).body;
    for (const status of ['confirmed', 'processing', 'shipped']) {
      await seller.patch(`/seller/orders/${placed._id}/status`, { status });
    }
    return placed;
  };

  it('puts the pairs back and leaves revenue', async () => {
    const product = await createProduct({ price: 7000, stock: 5 });
    const revenue = async () => (await seller.get('/seller/analytics')).body.summary.revenue;
    const before = await revenue();
    const placed = await ship(product, 2);
    assert.equal(await revenue(), before + placed.total);

    const setReturned = () =>
      seller.patch(`/seller/orders/${placed._id}/status`, { status: 'returned' });
    const res = await setReturned();
    assert.equal(res.status, 200, res.body.message);
    assert.equal(res.body.order.orderStatus, 'returned');
    assert.equal(await stockOf(product), 5);
    assert.equal(await revenue(), before);
    assert.equal((await setReturned()).status, 400);
    assert.equal(await stockOf(product), 5);
  });

  it('says which pairs could not go back into stock', async () => {
    const product = await createProduct({ stock: 5 });
    const placed = await ship(product);
    await Product.updateOne({ _id: product._id }, { $pull: { sizes: { size: 'UK 8' } } });
    const res = await seller.patch(`/seller/orders/${placed._id}/status`, { status: 'returned' });
    assert.equal(res.body.message, 'Order returned.');
    const saved = await Order.findById(placed._id).lean();
    assert.deepEqual(saved.cancellation.notRestocked, [
      { name: product.name, size: 'UK 8', quantity: 1 },
    ]);
  });
});

describe('link previews and the sitemap', () => {
  const page = async (path) => {
    const res = await fetch(`${store.baseUrl}/api/share${path}`);
    return { status: res.status, text: await res.text() };
  };

  it('show the photo, name and price, with symbols made safe', async () => {
    const product = await createProduct({ price: 4500 });
    await Product.updateOne({ _id: product._id }, { name: 'Boot "><script>' });
    const { status, text } = await page(`/product/${product._id}`);
    assert.equal(status, 200);
    assert.match(text, /og:title" content="Boot &quot;&gt;&lt;script&gt;, PKR 4,500"/);
    assert.match(text, /og:image" content="https:\/\/example\.com\/shoe\.jpg"/);
    assert.ok(!text.includes('<script'));
    assert.equal((await page('/product/unknown')).status, 404);
    assert.match((await page('/sitemap.xml')).text, new RegExp(`/product/${product._id}</loc>`));
  });
});
