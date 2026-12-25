import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import {
  createProduct,
  SHIPPING_ADDRESS,
  signInSeller,
  signUpCustomer,
  startTestStore,
  stockOf,
} from './helpers.js';

let store;
let seller;
let customer;
before(async () => {
  store = await startTestStore({ replicaSet: true });
  seller = await signInSeller(store.baseUrl);
  customer = await signUpCustomer(store.baseUrl);
});
after(() => store?.stop());

async function buyOne(product, size = 'UK 8') {
  const added = await customer.post('/cart/items', { productId: product._id, size });
  assert.equal(added.status, 200, added.body.message);
  const order = await customer.post('/orders', { shippingAddress: SHIPPING_ADDRESS });
  assert.equal(order.status, 201, order.body.message);
}

const size = (label, stock, previousStock) => ({ size: label, stock, previousStock });

function editForm(product, changes) {
  return { ...product.toObject(), category: String(product.category), ...changes };
}

describe('a sale while the seller is editing', () => {
  it('is kept when the inventory form changes another size', async () => {
    const product = await createProduct({ stock: 5 });
    await buyOne(product);
    const res = await seller.patch(`/seller/inventory/${product._id}`, {
      sizes: [size('UK 8', 5, 5), size('UK 9', 9, 5)],
    });
    assert.equal(res.status, 200, res.body.message);
    assert.equal(await stockOf(product, 'UK 8'), 4);
    assert.equal(await stockOf(product, 'UK 9'), 9);
  });

  it('is kept when the product form changes the price', async () => {
    const product = await createProduct({ stock: 5 });
    await buyOne(product);
    const res = await seller.put(
      `/products/${product._id}`,
      editForm(product, { price: 4200, sizes: [size('UK 8', 5, 5), size('UK 9', 5, 5)] })
    );
    assert.equal(res.status, 200, res.body.message);
    assert.equal(res.body.product.price, 4200);
    assert.equal(await stockOf(product), 4);
  });

  it('stops both forms changing the size that sold, and returns the latest stock', async () => {
    const product = await createProduct({ stock: 5 });
    await buyOne(product);
    const sizes = [size('UK 8', 10, 5), size('UK 9', 5, 5)];
    for (const res of [
      await seller.patch(`/seller/inventory/${product._id}`, { sizes }),
      await seller.put(`/products/${product._id}`, editForm(product, { price: 1, sizes })),
    ]) {
      assert.equal(res.status, 409);
      assert.match(res.body.message, /UK 8 changed from 5 to 4/);
      assert.equal(res.body.product.sizes[0].stock, 4);
    }
    const saved = await Product.findById(product._id);
    assert.equal(saved.price, product.price);
    assert.equal(saved.sizes[0].stock, 4);
  });

  it('never loses a sale that lands while the form is being saved', async () => {
    const product = await createProduct({ stock: 50 });
    const sell = () =>
      Product.updateOne({ _id: product._id, 'sizes.size': 'UK 8' }, { $inc: { 'sizes.$.stock': -1 } });
    const save = (stock) =>
      seller.patch(`/seller/inventory/${product._id}`, {
        sizes: [size('UK 8', 50, 50), { size: 'UK 9', stock }],
      });
    await Promise.all(Array.from({ length: 20 }, (_, i) => (i % 2 ? save(i) : sell())));
    assert.equal(await stockOf(product), 40);
  });
});

describe('a size changed in another tab', () => {
  const sizesOf = async (product) =>
    (await Product.findById(product._id)).sizes.map((s) => [s.size, s.stock]);
  const setSizes = (product, sizes) => Product.updateOne({ _id: product._id }, { $set: { sizes } });
  const opened = [size('UK 8', 5), size('UK 9', 5)];
  const loaded = [size('UK 8', 5, 5), size('UK 9', 7, 5)];
  const openedSizes = ['UK 8', 'UK 9'];

  it('is kept by the inventory page and the product form', async () => {
    const product = await createProduct({ stock: 5 });
    for (const save of [
      () => seller.patch(`/seller/inventory/${product._id}`, { sizes: loaded }),
      () => seller.put(`/products/${product._id}`, editForm(product, { sizes: loaded, openedSizes })),
    ]) {
      await setSizes(product, [...opened, size('UK 11', 3)]);
      const res = await save();
      assert.equal(res.status, 200, res.body.message);
      assert.deepEqual(await sizesOf(product), [['UK 8', 5], ['UK 9', 7], ['UK 11', 3]]);
    }
  });

  it('can still be removed in the product form', async () => {
    const product = await createProduct({ stock: 5 });
    const res = await seller.put(
      `/products/${product._id}`,
      editForm(product, { sizes: [size('UK 8', 5, 5)], openedSizes })
    );
    assert.equal(res.status, 200, res.body.message);
    assert.deepEqual(await sizesOf(product), [['UK 8', 5]]);
  });

  it('does not come back after being removed', async () => {
    const product = await createProduct({ stock: 5 });
    const path = `/seller/inventory/${product._id}`;
    await setSizes(product, [size('UK 8', 5)]);
    const untouched = [size('UK 8', 6, 5), size('UK 9', 5, 5)];
    assert.equal((await seller.patch(path, { sizes: untouched })).status, 200);
    assert.deepEqual(await sizesOf(product), [['UK 8', 6]]);

    const changed = await seller.patch(path, { sizes: loaded });
    assert.equal(changed.status, 409);
    assert.match(changed.body.message, /UK 9 was removed/);
  });

  it('is not overwritten when both tabs add the same size', async () => {
    const product = await createProduct({ stock: 5 });
    await setSizes(product, [...opened, size('UK 11', 3)]);
    const sizes = [...loaded, size('uk 11', 1)];
    const res = await seller.put(
      `/products/${product._id}`,
      editForm(product, { sizes, openedSizes })
    );
    assert.equal(res.status, 409);
    assert.deepEqual((await sizesOf(product))[2], ['UK 11', 3]);
  });
});

it('refuses the same size twice', async () => {
  const product = await createProduct();
  const sizes = [size('UK 8', 1), size('uk 8', 2)];
  const inventory = await seller.patch(`/seller/inventory/${product._id}`, { sizes });
  const form = await seller.put(`/products/${product._id}`, editForm(product, { sizes }));
  assert.equal(inventory.status, 400);
  assert.equal(form.status, 400);
  assert.match(form.body.message, /more than once/);
});

describe('bag quantities', () => {
  it('counts every color of a size toward its stock', async () => {
    const product = await createProduct({ stock: 2 });
    const add = (color, quantity) =>
      customer.post('/cart/items', { productId: product._id, size: 'UK 8', color, quantity });
    const black = await add('Black', 1);
    assert.equal((await add('White', 2)).status, 400);
    assert.equal((await add('White', 1)).status, 200);
    const itemId = black.body.cart.items[0]._id;
    assert.equal((await customer.patch(`/cart/items/${itemId}`, { quantity: 2 })).status, 400);
    await customer.post('/orders', { shippingAddress: SHIPPING_ADDRESS });
  });

  it('lets a quantity go down while it is still above what is left', async () => {
    const product = await createProduct({ stock: 5 });
    const added = await customer.post('/cart/items', {
      productId: product._id,
      size: 'UK 8',
      quantity: 5,
    });
    await Product.updateOne({ _id: product._id }, { $set: { 'sizes.0.stock': 2 } });
    const path = `/cart/items/${added.body.cart.items[0]._id}`;
    assert.equal((await customer.patch(path, { quantity: 4 })).status, 200);
    assert.equal((await customer.patch(path, { quantity: 5 })).status, 400);
  });
});

it('filters seller orders by the day in Pakistan', async () => {
  const [order] = await Order.find().limit(1);
  // 1 AM on 10 March in Pakistan, which is still 9 March in UTC
  await Order.collection.updateOne(
    { _id: order._id },
    { $set: { createdAt: new Date('2025-03-09T20:00:00Z') } }
  );
  const count = async (day) =>
    (await seller.get(`/seller/orders?startDate=${day}&endDate=${day}`)).body.orders.length;
  assert.equal(await count('2025-03-10'), 1);
  assert.equal(await count('2025-03-09'), 0);
});
