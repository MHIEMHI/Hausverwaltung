'use client';

import { useFetchAccessToken, useAuth } from 'kitcn/react';
import { useEffect, useState } from 'react';

export function useAuthReady() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const fetchAccessToken = useFetchAccessToken();
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    if (authLoading || !isAuthenticated) {
      setAuthReady(false);
      return;
    }

    let cancelled = false;

    void (async () => {
      for (let attempt = 0; attempt < 20; attempt += 1) {
        const token = await fetchAccessToken?.({
          forceRefreshToken: attempt === 0,
        });
        if (token) {
          if (!cancelled) {
            setAuthReady(true);
          }
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 150));
      }

      if (!cancelled) {
        setAuthReady(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authLoading, fetchAccessToken, isAuthenticated]);

  return {
    authReady,
    authLoading,
    isAuthenticated,
  };
}
