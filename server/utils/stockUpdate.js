import Product from '../models/Product.js';

const MAX_ATTEMPTS = 5;

function stockError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

/** Returns the first size listed more than once, or null. Sales only ever use the first entry. */
export function findDuplicateSize(sizes) {
  const seen = new Set();
  for (const { size } of sizes) {
    const key = size.toLowerCase();
    if (seen.has(key)) return size;
    seen.add(key);
  }
  return null;
}

/** The stock a form showed when it was opened, or undefined when the form did not send it. */
export function parsePreviousStock(value) {
  return Number.isInteger(value) ? value : undefined;
}

/**
 * Combines the sizes from a seller's form with the stock saved right now.
 * A size the seller left alone keeps its current stock, so a sale made while the form was
 * open is not undone. A size the seller did change is refused if its stock moved meanwhile.
 */
function mergeSizes(submitted, current) {
  const stockNow = new Map(current.map((s) => [s.size, s.stock]));
  return submitted.map(({ size, stock, previousStock }) => {
    const now = stockNow.get(size);
    if (previousStock === undefined || now === undefined || now === previousStock) {
      return { size, stock };
    }
    if (stock === previousStock) return { size, stock: now };
    throw stockError(
      409,
      `Stock for ${size} changed from ${previousStock} to ${now} while you were editing. ` +
        'The pairs now show the latest numbers. Check them and save again.'
    );
  });
}

/**
 * Applies `changes` and the submitted sizes to a product in one step. If a sale lands between
 * reading and writing the stock, nothing is written and the merge runs again on the new stock.
 * Returns the updated product, or null when it does not exist.
 */
export async function updateProductWithStock(id, sizes, changes = {}) {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const current = await Product.findById(id, 'sizes').lean();
    if (!current) return null;

    const updated = await Product.findOneAndUpdate(
      {
        _id: id,
        $and: current.sizes.map(({ size, stock }) => ({ sizes: { $elemMatch: { size, stock } } })),
      },
      { $set: { ...changes, sizes: mergeSizes(sizes, current.sizes) } },
      { returnDocument: 'after', runValidators: true }
    ).populate('category', 'name slug');
    if (updated) return updated;
  }
  throw stockError(409, 'Stock is changing right now. Please save again.');
}
