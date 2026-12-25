import api from './api.js';

export async function fetchWishlist() {
  const response = await api.get('/wishlist');
  return response.data.products || [];
}

export async function addWishlistApi(productId) {
  const response = await api.post(`/wishlist/${productId}`);
  return response.data.products || [];
}

export async function mergeGuestWishlistApi(productIds) {
  const response = await api.post('/wishlist/merge', { productIds });
  return response.data.products || [];
}

export async function removeWishlistApi(productId) {
  const response = await api.delete(`/wishlist/${productId}`);
  return response.data.products || [];
}
