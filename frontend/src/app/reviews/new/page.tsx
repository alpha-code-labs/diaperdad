'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { useAuthContext } from '@/context/AuthContext';
import ReviewForm from '@/components/reviews/ReviewForm';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

interface ReviewCategory {
  id: string;
  name: string;
  slug: string;
}

export default function NewReviewPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuthContext();

  const [categories, setCategories] = useState<ReviewCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  // Fetch categories
  useEffect(() => {
    const fetchCategories = async () => {
      setLoading(true);
      try {
        const res = await api.get<{ data: ReviewCategory[] }>('/reviews/categories');
        setCategories(Array.isArray(res.data.data) ? res.data.data : []);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Failed to load categories.';
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    if (isAuthenticated) {
      fetchCategories();
    }
  }, [isAuthenticated]);

  const handleSuccess = () => {
    setSubmitted(true);
  };

  // Loading auth
  if (authLoading) {
    return (
      <div className="py-20">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  // Not authenticated
  if (!isAuthenticated) {
    return null; // Will redirect in useEffect
  }

  // Success state
  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-100 mb-4">
          <svg
            className="w-8 h-8 text-emerald-600"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4.5 12.75l6 6 9-13.5"
            />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">Review Submitted!</h2>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          Thank you for sharing your experience. Your review helps other dads make better decisions.
        </p>
        <div className="flex items-center justify-center gap-4">
          <Link href="/reviews" className="btn-primary">
            Browse Reviews
          </Link>
          <button
            onClick={() => setSubmitted(false)}
            className="btn-secondary"
          >
            Write Another
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Breadcrumb */}
      <nav className="mb-6 text-sm text-gray-500 dark:text-gray-400" aria-label="Breadcrumb">
        <ol className="flex items-center gap-2">
          <li>
            <Link href="/reviews" className="hover:text-blue-600 transition-colors">
              Reviews
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-gray-900 dark:text-gray-100 font-medium">Write a Review</li>
        </ol>
      </nav>

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Write a Review</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Share your honest opinion about products you have used as a dad.
        </p>
      </div>

      {/* Loading categories */}
      {loading && (
        <div className="py-12">
          <LoadingSpinner size="md" />
        </div>
      )}

      {/* Error loading categories */}
      {error && !loading && (
        <div className="py-12 text-center">
          <p className="text-gray-700 dark:text-gray-300 font-medium">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 btn-primary"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Review Form */}
      {!loading && !error && (
        <div className="bg-white dark:bg-night-800 rounded-xl border border-gray-200 dark:border-night-600 shadow-sm p-6 md:p-8">
          <ReviewForm categories={categories} onSuccess={handleSuccess} />
        </div>
      )}
    </div>
  );
}
