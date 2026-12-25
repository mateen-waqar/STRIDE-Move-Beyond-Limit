import api from './api.js';

export async function createOrderApi(shippingAddress, expectedTotal, checkoutId) {
  const response = await api.post('/orders', {
    shippingAddress,
    expectedTotal,
    checkoutId,
  });
  return response.data;
}

export async function fetchMyOrdersApi() {
  const response = await api.get('/orders');
  return response.data.orders || [];
}

export async function fetchMyOrderByIdApi(id) {
  const response = await api.get(`/orders/${id}`);
  return response.data.order;
}

export async function cancelMyOrderApi(id, reason = '') {
  const response = await api.post(`/orders/${id}/cancel`, { reason });
  return response.data;
}
