'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthContext, UserRole } from '@/context/AuthContext';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

/* ── Types ─────────────────────────────────────────────────────── */

interface ProtectedRouteProps {
  children: React.ReactNode;
  /** Optional list of roles allowed to view this page. If omitted any
   *  authenticated user is allowed. */
  requiredRoles?: UserRole[];
}

/* ── ProtectedRoute ────────────────────────────────────────────── */

export default function ProtectedRoute({
  children,
  requiredRoles,
}: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuthContext();
  const router = useRouter();

  useEffect(() => {
    // Wait for auth state to resolve before deciding
    if (isLoading) return;

    // Not authenticated -> redirect to login
    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }

    // Authenticated but wrong role -> redirect to dashboard
    if (requiredRoles && requiredRoles.length > 0 && user) {
      if (!requiredRoles.includes(user.role)) {
        router.replace('/dashboard');
      }
    }
  }, [isLoading, isAuthenticated, user, requiredRoles, router]);

  // ── Loading state ──────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-warm-50">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  // ── Not authenticated (redirect in progress) ──────────────────
  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-warm-50">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  // ── Role check failed (redirect in progress) ──────────────────
  if (requiredRoles && requiredRoles.length > 0 && user) {
    if (!requiredRoles.includes(user.role)) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-warm-50">
          <div className="text-center animate-fade-in">
            <div className="mb-4">
              <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-alert-100">
                <svg
                  className="h-8 w-8 text-alert-500"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z"
                  />
                </svg>
              </div>
            </div>
            <h2 className="text-lg font-heading font-semibold text-gray-900">
              Access Denied
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              You do not have permission to access this page.
            </p>
          </div>
        </div>
      );
    }
  }

  // ── Authorized ─────────────────────────────────────────────────
  return <>{children}</>;
}
