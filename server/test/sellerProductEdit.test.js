import assert from 'node:assert/strict';
import { after, before, it } from 'node:test';
import Category from '../models/Category.js';
import { createProduct, signInSeller, startTestStore, stockOf } from './helpers.js';

let store;
let seller;
before(async () => {
  store = await startTestStore({ replicaSet: false });
  seller = await signInSeller(store.baseUrl);
});
after(() => store?.stop());

it('opens a product for editing and saves the change', async () => {
  const product = await createProduct();

  const opened = await seller.get(`/seller/products/${product._id}`);
  assert.equal(opened.status, 200, opened.body.message);
  assert.equal(opened.body.product.name, product.name);
  assert.equal(opened.body.product.category.slug, 'sneakers');

  const saved = await seller.put(`/products/${product._id}`, {
    ...opened.body.product,
    category: opened.body.product.category._id,
    price: 4200,
  });
  assert.equal(saved.status, 200, saved.body.message);

  const reopened = await seller.get(`/seller/products/${product._id}`);
  assert.equal(reopened.body.product.price, 4200);
});

it('reports success when stock is saved', async () => {
  const product = await createProduct({ stock: 5 });
  const res = await seller.patch(`/seller/inventory/${product._id}`, {
    sizes: [{ size: 'UK 8', stock: 2 }],
  });
  assert.equal(res.status, 200, res.body.message);
  assert.equal(res.body.product.sizes[0].stock, 2);
  assert.equal(await stockOf(product), 2);
});

it('still opens a product whose category is hidden, so the seller can move it', async () => {
  const product = await createProduct();
  await Category.updateOne({ _id: product.category }, { status: 'inactive' });
  const res = await seller.get(`/seller/products/${product._id}`);
  await Category.updateOne({ _id: product.category }, { status: 'active' });
  assert.equal(res.status, 200, res.body.message);
});

it('answers 404 only when the product does not exist', async () => {
  const missing = '000000000000000000000000';
  assert.equal((await seller.get(`/seller/products/${missing}`)).status, 404);
  const res = await seller.patch(`/seller/inventory/${missing}`, {
    sizes: [{ size: 'UK 8', stock: 2 }],
  });
  assert.equal(res.status, 404);
});
