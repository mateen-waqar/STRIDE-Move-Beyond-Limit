import { useEffect, useState } from 'react';
import { fetchPublicProducts } from '../services/productService.js';

/**
 * Loads products for the given filters. While new filters load, the previous products stay
 * available so the page does not jump.
 */
export function useProducts(params) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ key: null, products: [], error: '' });
  const query = JSON.stringify(params);
  const key = `${attempt}:${query}`;

  useEffect(() => {
    let active = true;
    fetchPublicProducts(JSON.parse(query))
      .then((products) => {
        if (active) setResult({ key, products, error: '' });
      })
      .catch((err) => {
        if (!active) return;
        const error =
          err.response?.data?.message || 'We could not load the shoes. Check your connection.';
        setResult({ key, products: [], error });
      });
    return () => {
      active = false;
    };
  }, [key, query]);

  const loading = result.key !== key;
  return {
    products: result.products,
    loading,
    error: loading ? '' : result.error,
    retry: () => setAttempt((n) => n + 1),
  };
}
