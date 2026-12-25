import AppliedUpdate from '../models/AppliedUpdate.js';
import Category from '../models/Category.js';
import Product from '../models/Product.js';

// One-off pairs from the seller's own stock.
const THRIFT_PAIRS = [
  {
    category: 'sneakers',
    product: {
      name: 'Adidas Samba, White / Black',
      slug: 'adidas-samba-white-black',
      sku: 'THR-SNK-001',
      subtitle: 'Pre-loved original, one pair only',
      description:
        "Pre-loved original Adidas Samba in white with black side stripes, a grey toe and a gum sole. Size EU 42 (UK 8). Condition: 8–9/10. This is a single thrifted pair, so once it sells, it's gone.",
      price: 7999,
      images: ['/products/adidas-samba-white-black.jpg'],
      colors: [{ name: 'White / Black', hex: '#f5f5f5' }],
      sizes: [{ size: 'UK 8', stock: 1 }],
      status: 'active',
      featured: true,
    },
  },
];

/**
 * Adds the seller's thrift pairs when the server starts. Each pair is added once:
 * if the seller later sells, edits or deletes it, it is never added back.
 */
export async function addThriftPairs() {
  let added = 0;
  for (const { category, product } of THRIFT_PAIRS) {
    const key = `thrift-pair:${product.sku}`;
    if (await AppliedUpdate.exists({ key })) continue;

    if (!(await Product.exists({ sku: product.sku }))) {
      const categoryDoc = await Category.findOne({ slug: category, status: 'active' });
      if (!categoryDoc) throw new Error(`Category "${category}" was not found.`);
      await Product.create({ ...product, category: categoryDoc._id });
      added += 1;
    }
    await AppliedUpdate.create({ key });
  }
  return added;
}
