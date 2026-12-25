import Product from '../models/Product.js';

const MAX_ATTEMPTS = 5;

function stockError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function editConflict(whatHappened) {
  return stockError(
    409,
    `${whatHappened} while you were editing. ` +
      'The pairs now show the latest numbers. Check them and save again.'
  );
}

/** Writes a size the way the shop's size filter expects it: "9", "uk9" and "UK 9" are all "UK 9". */
export function normalizeSize(size) {
  const [, number] = size.match(/^(?:uk\s*)?(\d{1,2}(?:\.5)?)$/i) || [];
  return number ? `UK ${Number(number)}` : size;
}

const sizeKey = (size) => normalizeSize(size).toLowerCase();

/** Smallest size first. Labels that are not a number go last, in the order they were typed. */
export function sortSizes(sizes) {
  const toNumber = ({ size }) => Number(size.replace(/^UK\s*/i, '')) || Infinity;
  return [...sizes].sort((a, b) => {
    const [first, second] = [toNumber(a), toNumber(b)];
    return first === second ? 0 : first - second;
  });
}

/** Returns the first size listed more than once, or null. Sales only ever use the first entry. */
export function findDuplicateSize(sizes) {
  const seen = new Set();
  for (const { size } of sizes) {
    const key = sizeKey(size);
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
 *
 * A saved size missing from the form is removed, except when `keepUnlisted` is set (the
 * inventory page cannot remove sizes) or when it is not in `openedSizes`, the sizes the form was
 * opened with. That size was added somewhere else, and the seller never saw it.
 */
function mergeSizes(submitted, current, { keepUnlisted = false, openedSizes = null }) {
  const savedNow = new Map(current.map((s) => [sizeKey(s.size), s]));
  const opened = openedSizes && new Set(openedSizes.map(sizeKey));
  const merged = [];

  for (const { size, stock, previousStock } of submitted) {
    const now = savedNow.get(sizeKey(size))?.stock;
    if (now === undefined) {
      // A size the form was opened with is gone, so it was removed somewhere else
      if (previousStock === undefined) merged.push({ size, stock });
      else if (stock !== previousStock) throw editConflict(`${size} was removed`);
    } else if (previousStock === undefined) {
      if (opened && !opened.has(sizeKey(size))) throw editConflict(`${size} was added`);
      merged.push({ size, stock });
    } else if (now === previousStock) {
      merged.push({ size, stock });
    } else if (stock === previousStock) {
      merged.push({ size, stock: now });
    } else {
      throw editConflict(`Stock for ${size} changed from ${previousStock} to ${now}`);
    }
  }

  const listed = new Set(submitted.map((s) => sizeKey(s.size)));
  for (const { size, stock } of current) {
    const addedElsewhere = opened && !opened.has(sizeKey(size));
    if (!listed.has(sizeKey(size)) && (keepUnlisted || addedElsewhere)) merged.push({ size, stock });
  }

  if (merged.length === 0) throw editConflict('These sizes were removed');
  return sortSizes(merged);
}

/**
 * Applies `changes` and the submitted sizes to a product in one step. If a sale or a new size
 * lands between reading and writing the stock, nothing is written and the merge runs again on the
 * new stock.
 * Returns the updated product, or null when it does not exist.
 */
export async function updateProductWithStock(id, sizes, changes = {}, mergeOptions = {}) {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const current = await Product.findById(id, 'sizes').lean();
    if (!current) return null;

    const updated = await Product.findOneAndUpdate(
      {
        _id: id,
        $and: [
          { sizes: { $size: current.sizes.length } },
          ...current.sizes.map(({ size, stock }) => ({ sizes: { $elemMatch: { size, stock } } })),
        ],
      },
      { $set: { ...changes, sizes: mergeSizes(sizes, current.sizes, mergeOptions) } },
      { returnDocument: 'after', runValidators: true }
    ).populate('category', 'name slug');
    if (updated) return updated;
  }
  throw stockError(409, 'Stock is changing right now. Please save again.');
}
