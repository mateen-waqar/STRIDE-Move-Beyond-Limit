import assert from 'node:assert/strict';
import { after, before, it } from 'node:test';
import Product from '../models/Product.js';
import { addThriftPairs } from '../utils/addThriftPairs.js';
import { applyThriftCatalog } from '../utils/applyThriftCatalog.js';
import { getStoreSettings } from '../utils/storeSettings.js';
import { createProduct, startTestStore, stockOf } from './helpers.js';

let store;
before(async () => {
  store = await startTestStore({ replicaSet: false });
});
after(() => store?.stop());

it('moves original products to thrift prices once and keeps seller edits', async () => {
  const original = await createProduct({ price: 17500, stock: 7 });
  await Product.updateOne({ _id: original._id }, { sku: 'STR-SNK-003', compareAtPrice: 19000 });
  const edited = await createProduct({ price: 12345 });
  await Product.updateOne({ _id: edited._id }, { sku: 'STR-BOT-003' });

  assert.equal(await applyThriftCatalog(), 1);

  const moved = await Product.findById(original._id);
  assert.equal(moved.price, 2199);
  assert.equal(moved.compareAtPrice, null);
  assert.equal(moved.images.length, 1);
  assert.match(moved.images[0], /^https:\/\/images\.pexels\.com\//);
  assert.equal(await stockOf(original), 7);
  assert.equal((await Product.findById(edited._id)).price, 12345);
  assert.equal((await getStoreSettings()).freeShippingThreshold, 10000);

  // A later start changes nothing, even if the seller goes back to the old shipping limit.
  const settings = await getStoreSettings();
  settings.freeShippingThreshold = 25000;
  await settings.save();
  assert.equal(await applyThriftCatalog(), 0);
  assert.equal((await getStoreSettings()).freeShippingThreshold, 25000);
});

it('adds each thrift pair once and does not bring back a deleted one', async () => {
  await createProduct(); // makes sure the Sneakers category exists
  assert.equal(await addThriftPairs(), 1);

  const samba = await Product.findOne({ sku: 'THR-SNK-001' });
  assert.equal(samba.price, 7999);
  assert.equal(samba.status, 'active');
  assert.deepEqual(samba.sizes.map(({ size, stock }) => ({ size, stock })), [{ size: 'UK 8', stock: 1 }]);
  assert.equal(await addThriftPairs(), 0);

  await samba.deleteOne();
  assert.equal(await addThriftPairs(), 0);
  assert.equal(await Product.exists({ sku: 'THR-SNK-001' }), null);
});
