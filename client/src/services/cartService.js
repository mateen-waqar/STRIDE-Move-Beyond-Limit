import api from './api.js';

export async function fetchCart() {
  const response = await api.get('/cart');
  return response.data.cart;
}

export async function addCartItemApi(payload) {
  const response = await api.post('/cart/items', payload);
  return response.data.cart;
}

export async function mergeGuestCartApi(items, mergeId) {
  const response = await api.post('/cart/merge', { items, mergeId });
  return response.data;
}

export async function updateCartItemApi(itemId, quantity) {
  const response = await api.patch(`/cart/items/${itemId}`, { quantity });
  return response.data.cart;
}

export async function removeCartItemApi(itemId) {
  const response = await api.delete(`/cart/items/${itemId}`);
  return response.data.cart;
}

export async function clearCartApi() {
  const response = await api.delete('/cart');
  return response.data.cart;
}
