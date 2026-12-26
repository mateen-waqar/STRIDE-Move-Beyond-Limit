// Defaults used until the seller saves their own values in Store Settings.
export const FREE_SHIPPING_THRESHOLD = 25000;
export const STANDARD_SHIPPING_FEE = 500;

export const formatPrice = (amount) => `PKR ${amount.toLocaleString('en-US')}`;

export function calculateShippingFee(subtotal, settings = {}) {
  const { shippingFee = STANDARD_SHIPPING_FEE, freeShippingThreshold = FREE_SHIPPING_THRESHOLD } =
    settings;
  if (subtotal <= 0) return 0;
  return subtotal < freeShippingThreshold ? shippingFee : 0;
}
