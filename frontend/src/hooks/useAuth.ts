'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect } from 'react';
import { useAuthContext } from '@/context/AuthContext';

// Re-export the core hook for convenience
export { useAuthContext };

// ---------------------------------------------------------------------------
// Types re-exported from context for easy importing
// ---------------------------------------------------------------------------
export type { User, UserRole, DadType, SignupData } from '@/context/AuthContext';

// ---------------------------------------------------------------------------
// useRequireAuth – redirect to login if not authenticated
// ---------------------------------------------------------------------------

/**
 * Hook that ensures the user is authenticated.
 * If not, it redirects to the login page.
 * Returns the auth context once the user is verified.
 */
export function useRequireAuth(redirectTo: string = '/login') {
  const auth = useAuthContext();
  const router = useRouter();

  useEffect(() => {
    if (!auth.isLoading && !auth.isAuthenticated) {
      router.replace(redirectTo);
    }
  }, [auth.isLoading, auth.isAuthenticated, router, redirectTo]);

  return auth;
}

// ---------------------------------------------------------------------------
// useRedirectIfAuthenticated – redirect away from login/signup if already
// logged in (e.g. redirect to dashboard)
// ---------------------------------------------------------------------------

/**
 * Hook used on public pages (login, signup) to redirect authenticated
 * users to the dashboard.
 */
export function useRedirectIfAuthenticated(redirectTo: string = '/dashboard') {
  const auth = useAuthContext();
  const router = useRouter();

  useEffect(() => {
    if (!auth.isLoading && auth.isAuthenticated) {
      router.replace(redirectTo);
    }
  }, [auth.isLoading, auth.isAuthenticated, router, redirectTo]);

  return auth;
}

// ---------------------------------------------------------------------------
// useAuthActions – convenience wrapper around common auth actions
// ---------------------------------------------------------------------------

/**
 * Returns memoised auth action helpers for components that only need
 * to trigger login / signup / logout without reading the full state.
 */
export function useAuthActions() {
  const { login, signup, logout } = useAuthContext();

  const handleLogin = useCallback(
    async (email: string, password: string) => {
      return login(email, password);
    },
    [login],
  );

  const handleSignup = useCallback(
    async (data: { email: string; password: string; displayName: string; dadType: string }) => {
      return signup(data as Parameters<typeof signup>[0]);
    },
    [signup],
  );

  const handleLogout = useCallback(async () => {
    return logout();
  }, [logout]);

  return { login: handleLogin, signup: handleSignup, logout: handleLogout };
}
