'use client';

import Link from 'next/link';
import SignupForm from '@/components/auth/SignupForm';

export default function SignupPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-dad-50 via-white to-gold-50 dark:from-night-900 dark:via-night-900 dark:to-night-800 px-4 py-12">
      {/* Background decoration */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-20 right-10 w-64 h-64 bg-dad-200/20 rounded-full blur-3xl" />
        <div className="absolute bottom-20 left-10 w-80 h-80 bg-sage-200/15 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-md">
        {/* Branding */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2.5 mb-4">
            <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-dad-600 to-dad-800 dark:from-violet-600 dark:to-violet-800 flex items-center justify-center shadow-lg shadow-dad-600/20">
              <span className="text-white font-bold text-xl">D</span>
            </div>
            <span className="text-2xl font-heading font-bold text-gray-900 dark:text-gray-100">
              Dad<span className="text-dad-600 dark:text-violet-400">Space</span>
            </span>
          </Link>
          <h1 className="text-2xl font-heading font-bold text-gray-900 dark:text-gray-100 mt-4">
            Create your account
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Join the community built for fathers, by fathers
          </p>
        </div>

        {/* Card */}
        <div className="bg-white dark:bg-night-800 rounded-2xl shadow-card border border-gray-100 dark:border-night-600 p-8">
          <SignupForm />
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-gray-400 dark:text-gray-500 mt-8">
          By creating an account you agree to our{' '}
          <Link href="/guidelines" className="underline hover:text-gray-600 dark:hover:text-gray-400">
            Community Guidelines
          </Link>{' '}
          and Terms of Service
        </p>
      </div>
    </div>
  );
}
