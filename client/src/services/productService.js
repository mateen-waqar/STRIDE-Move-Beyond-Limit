import api from './api.js';

export async function fetchPublicProducts(params = {}) {
  const response = await api.get('/products', { params });
  return response.data.products || [];
}

export async function fetchPublicProductById(id) {
  const response = await api.get(`/products/${id}`);
  return response.data.product;
}

export async function fetchPublicCategories() {
  const response = await api.get('/categories');
  return response.data.categories || [];
}
