export const FREE_SHIPPING_THRESHOLD = 25000;
export const STANDARD_SHIPPING_FEE = 500;

export function calculateShippingFee(subtotal) {
  if (subtotal <= 0) return 0;
  return subtotal < FREE_SHIPPING_THRESHOLD ? STANDARD_SHIPPING_FEE : 0;
}
