import { useCallback, useEffect, useState } from 'react';
import { get } from './client';

export function useFetch(url, params, { enabled = true } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState(null);
  const key = JSON.stringify(params ?? {});

  const reload = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      const res = await get(url, typeof params === 'object' ? params : undefined);
      setData(res);
      setError(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [url, key, enabled]);

  useEffect(() => { reload(); }, [reload]);
  useEffect(() => {
    const refresh = () => reload();
    window.addEventListener('gate:refresh', refresh);
    return () => window.removeEventListener('gate:refresh', refresh);
  }, [reload]);
  return { data, loading, error, reload, setData };
}
