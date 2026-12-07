import { useCallback, useEffect, useState } from 'react';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface MeResponse {
  authenticated: boolean;
  email?: string;
}

const LOGIN_ERROR_MESSAGES: Record<string, string> = {
  forbidden:
    'This Google account is not allowlisted for ATOM. Contact your administrator for access.',
  not_verified: 'Your Google account email is not verified. Verify your email and try again.'
};

function loginErrorMessage(raw: string | null): string {
  if (!raw) return 'Sign-in failed. Please try again.';
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    // Keep the raw value if it is not valid percent-encoding
  }
  const known = LOGIN_ERROR_MESSAGES[decoded.toLowerCase()];
  if (known) return known;
  return `Sign-in failed: ${decoded.replace(/[_-]+/g, ' ')}`;
}

export function useAuth() {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [email, setEmail] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | undefined>(undefined);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
      const data = (await res.json()) as MeResponse;
      if (data.authenticated) {
        setStatus('authenticated');
        setEmail(data.email);
      } else {
        setStatus('unauthenticated');
        setEmail(undefined);
      }
    } catch {
      setStatus('unauthenticated');
      setEmail(undefined);
      setError((prev) => prev ?? 'Could not reach the ATOM server. Check your connection and try again.');
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const loginError = params.get('login_error');
    if (params.get('login') === 'success' || loginError) {
      window.history.replaceState({}, '', '/');
    }
    if (loginError) setError(loginErrorMessage(loginError));
    void refresh();
  }, [refresh]);

  const signIn = useCallback(() => {
    window.location.assign('/api/auth/google/start');
  }, []);

  const signOut = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
    } catch {
      // Still drop the session UI so the gate offers a way back in
    }
    setStatus('unauthenticated');
    setEmail(undefined);
  }, []);

  const clearError = useCallback(() => setError(undefined), []);

  return { status, email, error, signIn, signOut, refresh, clearError };
}
