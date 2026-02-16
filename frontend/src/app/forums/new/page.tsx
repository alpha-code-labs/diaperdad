'use client';

import React, { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { FiChevronRight, FiMessageSquare } from 'react-icons/fi';
import { useAuthContext } from '@/context/AuthContext';
import PostForm from '@/components/forums/PostForm';
import Card from '@/components/ui/Card';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

/* ── Inner component (uses useSearchParams) ─────────────────────── */

function NewPostPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, isLoading } = useAuthContext();

  const categoryFromQuery = searchParams.get('category') || undefined;
  const groupFromQuery = searchParams.get('group') || undefined;

  /* Redirect unauthenticated users */
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push(`/login?redirect=${encodeURIComponent('/forums/new')}`);
    }
  }, [isLoading, isAuthenticated, router]);

  /* Handle successful post creation */
  const handleSuccess = (post: { id: string }) => {
    router.push(`/forums/post/${post.id}`);
  };

  /* Loading auth state */
  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <LoadingSpinner size="lg" label="Checking authentication..." />
      </div>
    );
  }

  /* Not authenticated – will redirect, show spinner in the meantime */
  if (!isAuthenticated) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <LoadingSpinner size="md" label="Redirecting to login..." />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-sm text-gray-400 dark:text-gray-500 mb-6">
        <Link href="/forums" className="hover:text-blue-600 transition-colors">
          Forums
        </Link>
        <FiChevronRight className="h-3.5 w-3.5" />
        <span className="text-gray-700 dark:text-gray-300 font-medium">New Post</span>
      </nav>

      {/* Page header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-3">
          <FiMessageSquare className="h-7 w-7 text-blue-600" />
          Create a New Discussion
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Share your thoughts, ask questions, or start a conversation with fellow dads.
        </p>
      </div>

      {/* Form Card */}
      <Card className="p-6">
        <PostForm
          categoryId={categoryFromQuery}
          groupId={groupFromQuery}
          onSuccess={handleSuccess}
        />
      </Card>
    </div>
  );
}

/* ── Page component (Suspense boundary) ─────────────────────────── */

export default function NewPostPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-3xl mx-auto px-4 py-16">
          <LoadingSpinner size="lg" label="Loading..." />
        </div>
      }
    >
      <NewPostPageInner />
    </Suspense>
  );
}
