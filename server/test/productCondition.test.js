import assert from 'node:assert/strict';
import { after, before, it } from 'node:test';
import Product from '../models/Product.js';
import { createClient, createProduct, signInSeller, startTestStore } from './helpers.js';

let store;
before(async () => {
  store = await startTestStore({ replicaSet: false });
});
after(() => store?.stop());

it('shows 8/10 for older products and lets the seller change it', async () => {
  const product = await createProduct();
  // Products saved before the field existed have no condition in the database.
  await Product.collection.updateOne({ _id: product._id }, { $unset: { condition: '' } });

  const visitor = createClient(store.baseUrl);
  const shown = async () => (await visitor.get(`/products/${product._id}`)).body.product.condition;
  assert.equal(await shown(), 8);

  const seller = await signInSeller(store.baseUrl);
  const { condition: _, ...saved } = product.toObject();
  const save = (changes) => seller.put(`/products/${product._id}`, { ...saved, ...changes });

  assert.equal((await save({ condition: 9.5 })).status, 200);
  assert.equal(await shown(), 9.5);

  // Saving without a condition keeps the current one.
  assert.equal((await save({ price: 4000 })).status, 200);
  assert.equal(await shown(), 9.5);

  for (const condition of [0, 11, 8.3, 'good', null]) {
    assert.equal((await save({ condition })).status, 400);
  }
  assert.equal(await shown(), 9.5);
});
