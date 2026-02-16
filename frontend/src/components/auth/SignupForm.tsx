'use client';

import React, { useState, useEffect, FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FiMail, FiLock, FiEye, FiEyeOff, FiUser } from 'react-icons/fi';
import { GoogleLogin } from '@react-oauth/google';
import { useAuthContext, DadType } from '@/context/AuthContext';
import { extractValidationErrors } from '@/lib/validationErrors';
import { useGoogleEnabled } from '@/components/providers/GoogleAuthWrapper';
import Button from '@/components/ui/Button';

/* ── DadType options ───────────────────────────────────────────── */

interface DadTypeOption {
  value: DadType;
  label: string;
}

const dadTypeOptions: DadTypeOption[] = [
  { value: 'NEW_DAD', label: 'New Dad' },
  { value: 'EXPECTING', label: 'Expecting' },
  { value: 'EXPERIENCED_DAD', label: 'Experienced Dad' },
  { value: 'SINGLE_DAD', label: 'Single Dad' },
  { value: 'STAY_AT_HOME_DAD', label: 'Stay-at-Home Dad' },
  { value: 'WORKING_DAD', label: 'Working Dad' },
];

/* ── Validation ────────────────────────────────────────────────── */

interface FormErrors {
  displayName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  dadType?: string;
}

function validateForm(fields: {
  displayName: string;
  email: string;
  password: string;
  confirmPassword: string;
  dadType: string;
}): FormErrors {
  const errors: FormErrors = {};

  if (!fields.displayName.trim()) {
    errors.displayName = 'Display name is required.';
  } else if (fields.displayName.trim().length < 2) {
    errors.displayName = 'Display name must be at least 2 characters.';
  } else if (fields.displayName.trim().length > 50) {
    errors.displayName = 'Display name must be 50 characters or fewer.';
  }

  if (!fields.email.trim()) {
    errors.email = 'Email address is required.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!fields.password) {
    errors.password = 'Password is required.';
  } else if (fields.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  }

  if (!fields.confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.';
  } else if (fields.password !== fields.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  if (!fields.dadType) {
    errors.dadType = 'Please select your dad type.';
  }

  return errors;
}

/* ── SignupForm ─────────────────────────────────────────────────── */

export default function SignupForm() {
  const router = useRouter();
  const { signup, googleLogin, isLoading, error, clearError } = useAuthContext();
  const googleEnabled = useGoogleEnabled();
  const [googleError, setGoogleError] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [dadType, setDadType] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FormErrors>({});
  const [mounted, setMounted] = useState(false);

  // Clear any stale auth error from a previous page (e.g. login)
  useEffect(() => {
    clearError();
  }, [clearError]);

  useEffect(() => { setMounted(true); }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    clearError();

    const errors = validateForm({
      displayName,
      email,
      password,
      confirmPassword,
      dadType,
    });
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) return;

    try {
      await signup({
        displayName: displayName.trim(),
        email: email.trim(),
        password,
        dadType: dadType as DadType,
      });
      router.push('/onboarding');
    } catch (err: unknown) {
      const result = extractValidationErrors(err, '');
      if (Object.keys(result.fieldErrors).length > 0) {
        setFieldErrors(result.fieldErrors);
      }
    }
  };

  const handleGoogleSuccess = async (credential?: string) => {
    if (!credential) {
      setGoogleError('Google sign-in failed.');
      return;
    }
    setGoogleError(null);
    clearError();
    try {
      const { isNewUser } = await googleLogin(credential);
      router.push(isNewUser ? '/onboarding' : '/dashboard');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Google sign-in failed.';
      setGoogleError(message);
    }
  };

  /** Helper: build input className based on error state */
  const inputCls = (hasError: boolean) =>
    `block w-full rounded-lg border bg-white dark:bg-night-800 py-2.5 text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none transition-colors ${
      hasError
        ? 'border-alert-400 focus:border-alert-500 focus:ring-2 focus:ring-alert-200'
        : 'border-gray-300 dark:border-night-500 focus:border-dad-400 focus:ring-2 focus:ring-dad-200 dark:focus:ring-violet-500/30'
    }`;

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
          Join DiaperDad
        </h1>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          Create your account and connect with other dads
        </p>
      </div>

      {/* Server error */}
      {error && (
        <div
          className="mb-6 rounded-lg border border-alert-200 bg-alert-50 dark:bg-alert-900/30 px-4 py-3 text-sm text-alert-700 dark:text-alert-400 animate-fade-in"
          role="alert"
        >
          <p>{error}</p>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {/* Display Name */}
        <div>
          <label
            htmlFor="signup-displayName"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
          >
            Display Name
          </label>
          <div className="relative">
            <FiUser
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500"
            />
            <input
              id="signup-displayName"
              type="text"
              autoComplete="name"
              value={displayName}
              onChange={(e) => {
                setDisplayName(e.target.value);
                if (fieldErrors.displayName)
                  setFieldErrors((prev) => ({ ...prev, displayName: undefined }));
              }}
              placeholder="How should we call you?"
              className={`${inputCls(!!fieldErrors.displayName)} pl-10 pr-4`}
              disabled={isLoading}
            />
          </div>
          {fieldErrors.displayName && (
            <p className="mt-1.5 text-sm text-alert-500" role="alert">
              {fieldErrors.displayName}
            </p>
          )}
        </div>

        {/* Email */}
        <div>
          <label
            htmlFor="signup-email"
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
              id="signup-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email)
                  setFieldErrors((prev) => ({ ...prev, email: undefined }));
              }}
              placeholder="you@example.com"
              className={`${inputCls(!!fieldErrors.email)} pl-10 pr-4`}
              disabled={isLoading}
            />
          </div>
          {fieldErrors.email && (
            <p className="mt-1.5 text-sm text-alert-500" role="alert">
              {fieldErrors.email}
            </p>
          )}
        </div>

        {/* Password */}
        <div>
          <label
            htmlFor="signup-password"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
          >
            Password
          </label>
          <div className="relative">
            <FiLock
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500"
            />
            <input
              id="signup-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password)
                  setFieldErrors((prev) => ({ ...prev, password: undefined }));
              }}
              placeholder="At least 8 characters"
              className={`${inputCls(!!fieldErrors.password)} pl-10 pr-10`}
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
          {fieldErrors.password && (
            <p className="mt-1.5 text-sm text-alert-500" role="alert">
              {fieldErrors.password}
            </p>
          )}
        </div>

        {/* Confirm Password */}
        <div>
          <label
            htmlFor="signup-confirmPassword"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
          >
            Confirm Password
          </label>
          <div className="relative">
            <FiLock
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500"
            />
            <input
              id="signup-confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (fieldErrors.confirmPassword)
                  setFieldErrors((prev) => ({
                    ...prev,
                    confirmPassword: undefined,
                  }));
              }}
              placeholder="Re-enter your password"
              className={`${inputCls(!!fieldErrors.confirmPassword)} pl-10 pr-10`}
              disabled={isLoading}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-400 transition-colors"
              aria-label={
                showConfirmPassword ? 'Hide password' : 'Show password'
              }
              tabIndex={-1}
            >
              {showConfirmPassword ? (
                <FiEyeOff size={16} />
              ) : (
                <FiEye size={16} />
              )}
            </button>
          </div>
          {fieldErrors.confirmPassword && (
            <p className="mt-1.5 text-sm text-alert-500" role="alert">
              {fieldErrors.confirmPassword}
            </p>
          )}
        </div>

        {/* Dad Type */}
        <div>
          <label
            htmlFor="signup-dadType"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
          >
            What type of dad are you?
          </label>
          <select
            id="signup-dadType"
            value={dadType}
            onChange={(e) => {
              setDadType(e.target.value);
              if (fieldErrors.dadType)
                setFieldErrors((prev) => ({ ...prev, dadType: undefined }));
            }}
            className={`${inputCls(!!fieldErrors.dadType)} px-3 appearance-none ${
              !dadType ? 'text-gray-400 dark:text-gray-500' : ''
            }`}
            disabled={isLoading}
          >
            <option value="" disabled>
              Select your dad type
            </option>
            {dadTypeOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {fieldErrors.dadType && (
            <p className="mt-1.5 text-sm text-alert-500" role="alert">
              {fieldErrors.dadType}
            </p>
          )}
        </div>

        {/* Submit */}
        <Button
          type="submit"
          loading={isLoading}
          disabled={isLoading}
          className="w-full bg-dad-600 dark:bg-violet-600 hover:bg-dad-700 dark:hover:bg-violet-700 focus:ring-dad-300"
          size="lg"
        >
          {isLoading ? 'Creating account...' : 'Create Account'}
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

          {googleError && (
            <div
              className="mb-4 rounded-lg border border-alert-200 bg-alert-50 dark:bg-alert-900/30 px-4 py-3 text-sm text-alert-700 dark:text-alert-400 animate-fade-in"
              role="alert"
            >
              <p>{googleError}</p>
            </div>
          )}
          <div className="flex justify-center">
            <GoogleLogin
              onSuccess={(response) => handleGoogleSuccess(response.credential)}
              onError={() => setGoogleError('Google sign-in failed. Please try again.')}
              size="large"
              text="continue_with"
              width="400"
            />
          </div>
        </>
      )}

      {/* Login link */}
      <p className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
        Already have an account?{' '}
        <Link
          href="/login"
          className="font-semibold text-dad-600 dark:text-violet-400 hover:text-dad-700 dark:hover:text-violet-300 transition-colors"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
