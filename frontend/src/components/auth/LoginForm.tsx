'use client';

import React, { useState, useEffect, FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FiMail, FiLock, FiEye, FiEyeOff } from 'react-icons/fi';
import { GoogleLogin } from '@react-oauth/google';
import { useAuthContext } from '@/context/AuthContext';
import { extractValidationErrors } from '@/lib/validationErrors';
import { useGoogleEnabled } from '@/components/providers/GoogleAuthWrapper';
import Button from '@/components/ui/Button';

export default function LoginForm() {
  const router = useRouter();
  const { login, googleLogin, isLoading, error, clearError } = useAuthContext();
  const googleEnabled = useGoogleEnabled();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  // Clear any stale auth error from a previous page (e.g. signup)
  useEffect(() => {
    clearError();
  }, [clearError]);

  useEffect(() => { setMounted(true); }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearError();

    // Client-side validation
    if (!email.trim()) {
      setLocalError('Please enter your email address.');
      return;
    }
    if (!password) {
      setLocalError('Please enter your password.');
      return;
    }

    try {
      await login(email.trim(), password);
      // Support redirect after login (e.g. from invite page)
      const params = new URLSearchParams(window.location.search);
      const redirect = params.get('redirect');
      router.push(redirect && redirect.startsWith('/') ? redirect : '/dashboard');
    } catch (err: unknown) {
      // AuthContext already sets the error state; extract specific message as fallback
      const result = extractValidationErrors(err, 'Login failed. Please try again.');
      if (result.message) {
        setLocalError(result.message);
      }
    }
  };

  const handleGoogleSuccess = async (credential?: string) => {
    if (!credential) {
      setLocalError('Google sign-in failed.');
      return;
    }
    setLocalError(null);
    clearError();
    try {
      const { isNewUser } = await googleLogin(credential);
      if (isNewUser) {
        router.push('/onboarding');
      } else {
        const params = new URLSearchParams(window.location.search);
        const redirect = params.get('redirect');
        router.push(redirect && redirect.startsWith('/') ? redirect : '/dashboard');
      }
    } catch (err: unknown) {
      const result = extractValidationErrors(err, 'Google sign-in failed.');
      if (result.message) {
        setLocalError(result.message);
      }
    }
  };

  const displayError = localError || error;

  return (
    <div className="w-full max-w-md mx-auto">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="flex justify-center mb-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-dad-600 dark:bg-violet-600 text-white font-heading font-bold text-lg">
            DD
          </div>
        </div>
        <h1 className="text-2xl font-heading font-bold text-gray-900 dark:text-gray-100">
          Welcome back
        </h1>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          Sign in to your DiaperDad account
        </p>
      </div>

      {/* Error display */}
      {displayError && (
        <div
          className="mb-6 rounded-lg border border-alert-200 bg-alert-50 dark:bg-alert-900/30 px-4 py-3 text-sm text-alert-700 dark:text-alert-400 animate-fade-in"
          role="alert"
        >
          <p>{displayError}</p>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {/* Email */}
        <div>
          <label
            htmlFor="login-email"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
          >
            Email address
          </label>
          <div className="relative">
            <FiMail
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500"
            />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="block w-full rounded-lg border border-gray-300 dark:border-night-500 bg-white dark:bg-night-800 py-2.5 pl-10 pr-4 text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:border-dad-400 focus:ring-2 focus:ring-dad-200 dark:focus:ring-violet-500/30 focus:outline-none transition-colors"
              disabled={isLoading}
            />
          </div>
        </div>

        {/* Password */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="login-password"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-dad-600 dark:text-violet-400 hover:text-dad-700 dark:hover:text-violet-300 transition-colors"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <FiLock
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500"
            />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="block w-full rounded-lg border border-gray-300 dark:border-night-500 bg-white dark:bg-night-800 py-2.5 pl-10 pr-10 text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:border-dad-400 focus:ring-2 focus:ring-dad-200 dark:focus:ring-violet-500/30 focus:outline-none transition-colors"
              disabled={isLoading}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-400 transition-colors"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              tabIndex={-1}
            >
              {showPassword ? <FiEyeOff size={16} /> : <FiEye size={16} />}
            </button>
          </div>
        </div>

        {/* Submit */}
        <Button
          type="submit"
          loading={isLoading}
          disabled={isLoading}
          className="w-full bg-dad-600 dark:bg-violet-600 hover:bg-dad-700 dark:hover:bg-violet-700 focus:ring-dad-300"
          size="lg"
        >
          {isLoading ? 'Signing in...' : 'Sign In'}
        </Button>
      </form>

      {/* Google Sign-In (only when a real Client ID is configured) */}
      {googleEnabled && mounted && (
        <>
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200 dark:border-night-600" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="bg-white dark:bg-night-800 px-4 text-gray-400 dark:text-gray-500">or</span>
            </div>
          </div>

          <div className="flex justify-center">
            <GoogleLogin
              onSuccess={(response) => handleGoogleSuccess(response.credential)}
              onError={() => setLocalError('Google sign-in failed. Please try again.')}
              size="large"
              text="continue_with"
              width="400"
            />
          </div>
        </>
      )}

      {/* Sign up link */}
      <p className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
        Don&apos;t have an account?{' '}
        <Link
          href="/signup"
          className="font-semibold text-dad-600 dark:text-violet-400 hover:text-dad-700 dark:hover:text-violet-300 transition-colors"
        >
          Create one
        </Link>
      </p>
    </div>
  );
}
