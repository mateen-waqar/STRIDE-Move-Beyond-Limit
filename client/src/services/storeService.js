import api from './api.js';

export async function fetchStoreSettings() {
  const response = await api.get('/settings');
  return response.data.settings;
}

export async function subscribeToNewsletter(email) {
  const response = await api.post('/newsletter', { email });
  return response.data;
}
