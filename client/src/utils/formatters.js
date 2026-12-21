export function formatPKR(amount) {
  return `PKR ${Number(amount || 0).toLocaleString('en-PK')}`;
}

export const FALLBACK_SHOE_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='750' viewBox='0 0 600 750'%3E%3Crect width='600' height='750' fill='%23f5f5f5'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%23a3a3a3' font-family='sans-serif' font-size='20' letter-spacing='6'%3ESTRIDE%3C/text%3E%3C/svg%3E";

export function handleImageFallback(e) {
  if (e.currentTarget.dataset.fallbackApplied) return;
  e.currentTarget.dataset.fallbackApplied = 'true';
  e.currentTarget.src = FALLBACK_SHOE_IMAGE;
}
