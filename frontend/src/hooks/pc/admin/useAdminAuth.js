import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/stores';
import { fetchApi } from '@/api/client';

async function verifySession(token, signal) {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (signal.aborted) cancel();
  else signal.addEventListener('abort', cancel, { once: true });
  // A request left pending while the browser was suspended must not block recovery.
  const timeout = setTimeout(cancel, 10000);
  try {
    return await fetchApi('/auth/verify', {
      headers: { Authorization: `Bearer ${token}` }, signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener('abort', cancel);
  }
}

function useVerifiedSession() {
  const token = useAuthStore(state => state.token);
  const query = useQuery({
    queryKey: ['admin', 'auth', 'verify', token],
    queryFn: ({ signal }) => verifySession(token, signal),
    enabled: !!token,
    // Only transient failures are retried; an expired/revoked session stays rejected.
    retry: (count, error) => count < 2 && (!error.status || error.status === 408 || error.status >= 500),
    retryDelay: attempt => Math.min(1000 * 2 ** attempt, 2000),
    staleTime: 60 * 1000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });
  const { refetch } = query;
  useEffect(() => {
    if (!token) return;
    // BFCache restoration may not produce a focus/visibility change.
    const restore = event => {
      if (event.persisted) refetch({ cancelRefetch: false });
    };
    window.addEventListener('pageshow', restore);
    return () => window.removeEventListener('pageshow', restore);
  }, [token, refetch]);
  useEffect(() => {
    if (query.error?.status === 401 && useAuthStore.getState().token === token) {
      useAuthStore.getState().logout();
    }
  }, [query.error, token]);
  return { ...query, token };
}

export function useAdminAuth(options = {}) {
  const { redirectTo = '/admin', required = true } = options;
  const navigate = useNavigate();
  const session = useVerifiedSession();
  useEffect(() => {
    if (required && !session.token) navigate(redirectTo, { replace: true });
  }, [session.token, required, navigate, redirectTo]);
  return {
    user: session.data?.user,
    isLoading: !!session.token && session.isPending,
    isAuthenticated: !!session.token && !!session.data?.valid && !session.isError,
    isError: !!session.token && session.isError && session.error?.status !== 401,
    error: session.error,
    retry: session.refetch,
    isFetching: session.isFetching,
    isPaused: session.fetchStatus === 'paused',
  };
}

export function useRedirectIfAuthenticated(redirectTo = '/admin/dashboard') {
  const navigate = useNavigate();
  const session = useVerifiedSession();
  useEffect(() => {
    if (session.token && session.data?.valid && !session.isError) navigate(redirectTo, { replace: true });
  }, [session.token, session.data, session.isError, navigate, redirectTo]);
  return {
    isLoading: !!session.token && session.isPending,
    isAuthenticated: !!session.token && !!session.data?.valid && !session.isError,
    isError: !!session.token && session.isError && session.error?.status !== 401,
    retry: session.refetch,
    isFetching: session.isFetching,
    isPaused: session.fetchStatus === 'paused',
  };
}
