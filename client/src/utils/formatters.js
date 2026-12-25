export function formatPKR(amount) {
  return `PKR ${Number(amount || 0).toLocaleString('en-PK')}`;
}

export const FALLBACK_SHOE_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='600' viewBox='0 0 600 600'%3E%3Crect width='600' height='600' fill='%23f1f1f1'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%23757575' font-family='sans-serif' font-size='20' letter-spacing='6'%3ESTRIDE%3C/text%3E%3C/svg%3E";

export function handleImageFallback(e) {
  if (e.currentTarget.dataset.fallbackApplied) return;
  e.currentTarget.dataset.fallbackApplied = 'true';
  e.currentTarget.removeAttribute('srcset');
  e.currentTarget.src = FALLBACK_SHOE_IMAGE;
}

export function formatDate(value, { time = false } = {}) {
  return new Date(value).toLocaleString('en-PK', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...(time && { hour: '2-digit', minute: '2-digit' }),
  });
}

export function pluralize(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}

/** Shipping amount as shown to customers. */
export function formatShipping(fee) {
  return fee === 0 ? 'Free' : formatPKR(fee);
}

export const isInStock = (product) => (product.sizes || []).some((s) => s.stock > 0);

/** Sizes in stock, written the way they appear on a shoebox: "UK 7, 8, 9". */
export function describeSizes(sizes = []) {
  const inStock = sizes.filter((s) => (s.stock !== undefined ? s.stock > 0 : s.available));
  if (inStock.length === 0) return 'Sold out';
  return `UK ${inStock.map((s) => s.size.replace(/^UK\s*/i, '')).join(', ')}`;
}
