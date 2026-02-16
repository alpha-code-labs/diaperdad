'use client';

import React, { useState, useEffect, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { FiArrowLeft, FiSend } from 'react-icons/fi';
import api from '@/lib/api';
import { extractValidationErrors } from '@/lib/validationErrors';
import { useAuthContext } from '@/context/AuthContext';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export default function FeatureRequestPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuthContext();

  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const wordCount = countWords(content);
  const isOverLimit = wordCount > 500;

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    if (!content.trim()) {
      setFormError('Please describe the feature you would like.');
      return;
    }

    if (isOverLimit) {
      setFormError('Feature request must not exceed 500 words.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/feature-requests', { content: content.trim() });
      router.push('/dashboard');
    } catch (err: unknown) {
      const result = extractValidationErrors(err, 'Failed to submit feature request. Please try again.');
      if (Object.keys(result.fieldErrors).length > 0) {
        setFieldErrors(result.fieldErrors);
      }
      if (result.message) {
        setFormError(result.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!isAuthenticated) return null;

  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="mb-6">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition-colors mb-4"
        >
          <FiArrowLeft size={14} />
          Back to Dashboard
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Submit Product Feature</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Tell us what feature you&apos;d like to see. We read every submission.
        </p>
      </div>

      {/* Error banner */}
      {formError && (
        <div className="mb-6 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 px-4 py-3">
          <p className="text-sm font-medium text-red-700 dark:text-red-400">{formError}</p>
        </div>
      )}

      <Card className="p-6">
        <form onSubmit={handleSubmit}>
          {/* User name (read-only) */}
          <div className="mb-5">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Submitted by
            </label>
            <p className="text-sm text-gray-900 dark:text-gray-100 bg-gray-50 dark:bg-night-700 rounded-lg border border-gray-200 dark:border-night-600 px-3.5 py-2.5">
              {user?.displayName}
            </p>
          </div>

          {/* Feature description textarea */}
          <div className="mb-5">
            <label htmlFor="content" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Feature Description <span className="text-red-500">*</span>
            </label>
            <textarea
              id="content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Describe the feature you'd like us to build..."
              rows={8}
              className={`
                block w-full rounded-lg border px-3.5 py-2.5
                text-gray-900 dark:text-gray-100 text-sm placeholder:text-gray-400 dark:placeholder:text-gray-500
                focus:outline-none transition-colors duration-150 resize-y dark:bg-night-800
                ${
                  fieldErrors.content || isOverLimit
                    ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-200'
                    : 'border-gray-300 dark:border-night-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-200'
                }
              `.trim()}
            />
            {fieldErrors.content && (
              <p className="mt-1.5 text-sm text-red-500 dark:text-red-400">{fieldErrors.content}</p>
            )}
            <p className={`mt-1.5 text-xs ${isOverLimit ? 'text-red-500 dark:text-red-400 font-medium' : 'text-gray-400 dark:text-gray-500'}`}>
              {wordCount} / 500 words
              {isOverLimit && ' — please shorten your description'}
            </p>
          </div>

          {/* Submit */}
          <div className="flex justify-end">
            <Button type="submit" loading={submitting} disabled={isOverLimit}>
              <FiSend size={16} className="mr-1.5" />
              Submit Feature Request
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
