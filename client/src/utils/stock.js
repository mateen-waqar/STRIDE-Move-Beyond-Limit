/**
 * Adds the stock each size had when it was loaded. The server uses it to keep sales that
 * happened while the seller was editing.
 */
export function withPreviousStock(sizes, savedSizes) {
  const saved = new Map(savedSizes.map((s) => [s.size, s.stock]));
  return sizes.map(({ size, stock }) => ({ size, stock, previousStock: saved.get(size) }));
}

/** Pairs left in one size of a product. */
export function getStock(product, size) {
  return (product.sizes || []).find((s) => s.size === size)?.stock ?? 0;
}

/** Pairs of one size in a bag. Stock is per size, so every colour counts toward it. */
export function pairsInBag(items, productId, size) {
  return items
    .filter((item) => item.productId === productId && item.size === size)
    .reduce((sum, item) => sum + item.quantity, 0);
}
