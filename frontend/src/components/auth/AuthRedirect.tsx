'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthContext } from '@/context/AuthContext';

/**
 * Redirects authenticated users to the dashboard.
 * Renders nothing — drop into any Server Component page that should be
 * public-only.
 */
export default function AuthRedirect({ to = '/dashboard' }: { to?: string }) {
  const { isAuthenticated, isLoading } = useAuthContext();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace(to);
    }
  }, [isAuthenticated, isLoading, router, to]);

  return null;
}
