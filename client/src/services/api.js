import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Calls `callback` when the server says the sign-in has ended, so the page asks for it again
 * instead of looking empty. The sign-in requests themselves are left out.
 */
export function onSignInExpired(callback) {
  const id = api.interceptors.response.use(undefined, (error) => {
    const isAuthRequest = error.config?.url?.startsWith('/auth/');
    if (error.response?.status === 401 && !isAuthRequest) callback();
    return Promise.reject(error);
  });
  return () => api.interceptors.response.eject(id);
}

export async function checkApiHealth() {
  const response = await api.get('/health');
  return response.data;
}

export default api;
