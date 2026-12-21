import { useCallback, useEffect, useState } from 'react';
import { checkApiHealth } from '../services/api.js';

export function useHealthCheck() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchHealth = useCallback(async () => {
    try {
      const data = await checkApiHealth();
      setHealth(data);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to reach API');
      setHealth(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    await fetchHealth();
  }, [fetchHealth]);

  useEffect(() => {
    let active = true;

    checkApiHealth()
      .then((data) => {
        if (active) {
          setHealth(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.message || err.message || 'Unable to reach API');
          setHealth(null);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return { health, loading, error, refresh };
}
