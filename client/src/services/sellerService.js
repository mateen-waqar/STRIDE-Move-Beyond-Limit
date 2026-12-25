import api from './api.js';

export async function fetchSellerDashboard() {
  const response = await api.get('/seller/dashboard');
  return response.data;
}

export async function fetchSellerProducts(params = {}) {
  const response = await api.get('/seller/products', { params });
  return response.data.products || [];
}

export async function fetchSellerProductById(id) {
  const response = await api.get(`/seller/products/${id}`);
  return response.data.product;
}

export async function createProduct(payload) {
  const response = await api.post('/products', payload);
  return response.data;
}

export async function updateProduct(id, payload) {
  const response = await api.put(`/products/${id}`, payload);
  return response.data;
}

export async function deleteProduct(id) {
  const response = await api.delete(`/products/${id}`);
  return response.data;
}

export async function updateProductInventory(id, sizes) {
  const response = await api.patch(`/seller/inventory/${id}`, { sizes });
  return response.data;
}

export async function fetchSellerCategories() {
  const response = await api.get('/seller/categories');
  return response.data.categories || [];
}

export async function createCategory(payload) {
  const response = await api.post('/seller/categories', payload);
  return response.data;
}

export async function updateCategory(id, payload) {
  const response = await api.put(`/seller/categories/${id}`, payload);
  return response.data;
}

export async function deleteCategory(id) {
  const response = await api.delete(`/seller/categories/${id}`);
  return response.data;
}

export async function fetchSellerOrders(params = {}) {
  const response = await api.get('/seller/orders', { params });
  return response.data;
}

export async function fetchSellerOrderById(id) {
  const response = await api.get(`/seller/orders/${id}`);
  return response.data;
}

export async function updateSellerOrderStatus(id, status, reason = '') {
  const response = await api.patch(`/seller/orders/${id}/status`, { status, reason });
  return response.data;
}

export async function fetchSellerCustomers(params = {}) {
  const response = await api.get('/seller/customers', { params });
  return response.data;
}

export async function fetchSellerAnalytics(range) {
  const response = await api.get('/seller/analytics', { params: { range } });
  return response.data;
}

export async function fetchSellerSettings() {
  const response = await api.get('/seller/settings');
  return response.data.settings;
}

export async function updateSellerSettings(payload) {
  const response = await api.put('/seller/settings', payload);
  return response.data;
}
