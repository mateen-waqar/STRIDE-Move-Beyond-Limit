import Cart from '../models/Cart.js';

const MAX_ATTEMPTS = 10;

/**
 * Loads the customer's bag, lets `change` edit it and saves it. Two quick taps can arrive at the
 * same moment, so if another request saved the bag first, the change is made again on the new bag.
 * `change` returns { status, message } to refuse. Resolves to that refusal, or to undefined.
 */
export async function updateCart(userId, change) {
  for (let attempt = 1; ; attempt += 1) {
    const cart = (await Cart.findOne({ user: userId })) || new Cart({ user: userId, items: [] });
    const refusal = await change(cart);
    if (refusal) return refusal;
    try {
      await cart.save();
      return undefined;
    } catch (error) {
      const changedMeanwhile = error.name === 'VersionError' || error.code === 11000;
      if (!changedMeanwhile || attempt === MAX_ATTEMPTS) throw error;
      await new Promise((resolve) => setTimeout(resolve, Math.random() * 20 * attempt));
    }
  }
}
