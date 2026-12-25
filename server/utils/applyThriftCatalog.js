import Product from '../models/Product.js';
import StoreSettings from '../models/StoreSettings.js';
import { getStoreSettings } from './storeSettings.js';

const OLD_FREE_SHIPPING = 25000;
const NEW_FREE_SHIPPING = 10000;

// Placeholder photos (Pexels and Unsplash licences) until the seller adds photos of the real pairs.
const pexels = (id) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&fit=crop&w=1000&h=1000`;
const unsplash = (id) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1000&h=1000&q=80`;

const THRIFT_CATALOG = [
  { sku: 'STR-SNK-001', oldPrice: 21900, price: 4999, image: unsplash('1730099685684-7d848cc65e7f') },
  { sku: 'STR-SNK-002', oldPrice: 22900, price: 4499, image: pexels(27540533) },
  { sku: 'STR-SNK-003', oldPrice: 17500, price: 2199, image: pexels(1031188) },
  { sku: 'STR-SNK-004', oldPrice: 23900, price: 3999, image: pexels(7187252) },
  { sku: 'STR-JOG-001', oldPrice: 32500, price: 5499, image: pexels(786003) },
  { sku: 'STR-JOG-002', oldPrice: 28900, price: 4499, image: pexels(8381746) },
  { sku: 'STR-JOG-003', oldPrice: 26800, price: 3299, image: pexels(1522380) },
  { sku: 'STR-JOG-004', oldPrice: 29500, price: 5499, image: unsplash('1715516071088-4e1b260b863e') },
  { sku: 'STR-BOT-001', oldPrice: 29500, price: 6999, image: pexels(2830912) },
  { sku: 'STR-BOT-002', oldPrice: 31900, price: 7999, image: pexels(30229926) },
  { sku: 'STR-BOT-003', oldPrice: 34500, price: 8999, image: unsplash('1511283402428-355853756676') },
  { sku: 'STR-BOT-004', oldPrice: 25900, price: 5999, image: pexels(15232890) },
];

/**
 * Moves the original catalog to thrift prices and photos when the server starts.
 * It runs once and only changes products that still have their original price, so it never
 * overwrites later edits made in the seller dashboard.
 */
export async function applyThriftCatalog() {
  const settings = await getStoreSettings();
  if (settings.thriftCatalogApplied || !(await Product.exists({}))) return 0;

  const pending = THRIFT_CATALOG.map(({ sku, oldPrice }) => ({ sku, price: oldPrice }));
  const hasPending = await Product.exists({ $or: pending });

  // Settings go first: if a later step fails, the next start tries again.
  if (hasPending && settings.freeShippingThreshold === OLD_FREE_SHIPPING) {
    await StoreSettings.updateOne(
      { key: 'store' },
      { $set: { freeShippingThreshold: NEW_FREE_SHIPPING } },
      { upsert: true }
    );
  }

  let updated = 0;
  for (const { sku, oldPrice, price, image } of THRIFT_CATALOG) {
    const result = await Product.updateOne(
      { sku, price: oldPrice },
      { $set: { price, compareAtPrice: null, images: [image] } }
    );
    updated += result.modifiedCount;
  }
  await StoreSettings.updateOne(
    { key: 'store' },
    { $set: { thriftCatalogApplied: true } },
    { upsert: true }
  );
  return updated;
}
