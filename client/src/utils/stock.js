/**
 * Adds the stock each size had when it was loaded. The server uses it to keep sales that
 * happened while the seller was editing.
 */
export function withPreviousStock(sizes, savedSizes) {
  const saved = new Map(savedSizes.map((s) => [s.size, s.stock]));
  return sizes.map(({ size, stock }) => ({ size, stock, previousStock: saved.get(size) }));
}
