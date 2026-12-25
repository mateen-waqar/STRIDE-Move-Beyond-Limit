import assert from 'node:assert/strict';
import { after, before, it } from 'node:test';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { createClient, createProduct, startTestStore } from './helpers.js';

let store;
before(async () => {
  store = await startTestStore({ replicaSet: false });
  const categories = await Category.create([
    { name: 'Boots', slug: 'boots' },
    { name: 'Joggers', slug: 'joggers' },
  ]);
  const add = async (name, category, color) => {
    const product = await createProduct();
    await Product.updateOne(
      { _id: product._id },
      { name, description: 'Clean pair.', colors: [{ name: color }], ...(category && { category }) }
    );
  };
  await add('Suede Chelsea Boot', categories[0]._id, 'Brown');
  await add('Timber Six Inch', categories[0]._id, 'Black');
  await add('Gel Runner', categories[1]._id, 'Black');
  await add('Court Classic', null, 'White');
});
after(() => store?.stop());

async function search(text) {
  const res = await createClient(store.baseUrl).get(`/products?search=${encodeURIComponent(text)}`);
  assert.equal(res.status, 200, res.body.message);
  return res.body.products.map((p) => p.name).sort();
}

it('finds shoes by category, in singular or plural', async () => {
  const boots = ['Suede Chelsea Boot', 'Timber Six Inch'];
  for (const text of ['boots', 'Boot', ' BOOTS ', "men's boots"]) {
    assert.deepEqual(await search(text), boots, text);
  }
  assert.deepEqual(await search('sneakers'), ['Court Classic']);
  assert.deepEqual(await search('joggers'), ['Gel Runner']);
});

it('finds shoes by colour and by words in any order', async () => {
  assert.deepEqual(await search('black'), ['Gel Runner', 'Timber Six Inch']);
  assert.deepEqual(await search('black boots'), ['Timber Six Inch']);
  assert.deepEqual(await search('boot chelsea'), ['Suede Chelsea Boot']);
});

it('finds nothing for unknown words, and treats symbols as plain text', async () => {
  assert.deepEqual(await search('sandals'), []);
  assert.deepEqual(await search('.*'), []);
  assert.equal((await search('shoes')).length, 4);
});
