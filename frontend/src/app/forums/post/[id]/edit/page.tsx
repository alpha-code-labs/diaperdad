'use client';

import React, { useState, useEffect, FormEvent } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { FiChevronRight, FiEdit2 } from 'react-icons/fi';
import api from '@/lib/api';
import { useAuthContext } from '@/context/AuthContext';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

/* ── Types ─────────────────────────────────────────────────────── */

interface PostData {
  id: string;
  title: string;
  body: string;
  authorId?: string;
  author?: { id: string; displayName: string };
  category?: { id: string; name: string; slug: string };
}

/* ── Page component ────────────────────────────────────────────── */

export default function EditPostPage() {
  const params = useParams();
  const router = useRouter();
  const postId = params.id as string;
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuthContext();

  /* State */
  const [post, setPost] = useState<PostData | null>(null);
  const [isLoadingPost, setIsLoadingPost] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  /* Redirect unauthenticated users */
  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      router.push(`/login?redirect=${encodeURIComponent(`/forums/post/${postId}/edit`)}`);
    }
  }, [isAuthLoading, isAuthenticated, router, postId]);

  /* Fetch the post */
  useEffect(() => {
    const fetchPost = async () => {
      setIsLoadingPost(true);
      setLoadError('');
      try {
        const response = await api.get(`/posts/${postId}`);
        const raw = response.data?.data || response.data;
        const p = raw?.post || raw;
        setPost(p);
        setTitle(p.title || '');
        setBody(p.body || '');
      } catch {
        setLoadError('Failed to load post. It may have been deleted or does not exist.');
      } finally {
        setIsLoadingPost(false);
      }
    };

    if (postId && isAuthenticated) fetchPost();
  }, [postId, isAuthenticated]);

  /* Check ownership once post + user are loaded */
  const authorId = post?.author?.id || post?.authorId;
  const isAuthor = user && authorId && user.id === authorId;

  /* Handle save */
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (!title.trim()) {
      setSubmitError('Title is required.');
      return;
    }
    if (!body.trim()) {
      setSubmitError('Content is required.');
      return;
    }

    setIsSubmitting(true);
    try {
      await api.put(`/posts/${postId}`, {
        title: title.trim(),
        body: body.trim(),
      });
      router.push(`/forums/post/${postId}`);
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosErr = err as {
          response?: { status?: number; data?: { message?: string; errors?: { field: string; message: string }[] } };
        };
        const data = axiosErr.response?.data;
        if (axiosErr.response?.status === 403) {
          setSubmitError('You are not authorized to edit this post.');
        } else if (data?.errors?.length) {
          setSubmitError(data.errors.map((e) => e.message).join('. '));
        } else {
          setSubmitError(data?.message || 'Failed to update post. Please try again.');
        }
      } else {
        setSubmitError('Failed to update post. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  /* ── Loading auth ─────────────────────────────────────────────── */

  if (isAuthLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <LoadingSpinner size="lg" label="Checking authentication..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <LoadingSpinner size="md" label="Redirecting to login..." />
      </div>
    );
  }

  /* ── Loading post ─────────────────────────────────────────────── */

  if (isLoadingPost) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <LoadingSpinner size="lg" label="Loading post..." />
      </div>
    );
  }

  /* ── Load error ───────────────────────────────────────────────── */

  if (loadError || !post) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 px-6 py-8">
          <p className="text-red-700 dark:text-red-400 font-medium mb-2">Oops!</p>
          <p className="text-sm text-red-600 dark:text-red-400">{loadError || 'Post not found.'}</p>
          <Link href="/forums" className="inline-block mt-4">
            <Button variant="secondary" size="sm">Back to Forums</Button>
          </Link>
        </div>
      </div>
    );
  }

  /* ── Not the author ───────────────────────────────────────────── */

  if (!isAuthor) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 px-6 py-8">
          <p className="text-red-700 dark:text-red-400 font-medium mb-2">Not Authorized</p>
          <p className="text-sm text-red-600 dark:text-red-400">You can only edit your own posts.</p>
          <Link href={`/forums/post/${postId}`} className="inline-block mt-4">
            <Button variant="secondary" size="sm">Back to Post</Button>
          </Link>
        </div>
      </div>
    );
  }

  /* ── Render edit form ─────────────────────────────────────────── */

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-sm text-gray-400 dark:text-gray-500 mb-6 flex-wrap">
        <Link href="/forums" className="hover:text-blue-600 transition-colors">
          Forums
        </Link>
        <FiChevronRight className="h-3.5 w-3.5" />
        <Link href={`/forums/post/${postId}`} className="hover:text-blue-600 transition-colors truncate max-w-[200px]">
          {post.title}
        </Link>
        <FiChevronRight className="h-3.5 w-3.5" />
        <span className="text-gray-700 dark:text-gray-300 font-medium">Edit</span>
      </nav>

      {/* Page header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-3">
          <FiEdit2 className="h-7 w-7 text-blue-600" />
          Edit Post
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Update your post title or content below.
        </p>
      </div>

      {/* Form Card */}
      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Error message */}
          {submitError && (
            <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 px-4 py-3 text-sm text-red-700 dark:text-red-400">
              {submitError}
            </div>
          )}

          {/* Title */}
          <Input
            label="Title"
            placeholder="What's on your mind?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            maxLength={300}
          />

          {/* Category (read-only) */}
          {post.category && (
            <div className="w-full">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                Category
              </label>
              <div className="block w-full rounded-lg border border-gray-300 dark:border-night-500 px-3.5 py-2.5 text-gray-500 dark:text-gray-400 text-sm bg-gray-50 dark:bg-night-900 cursor-not-allowed">
                {post.category.name}
              </div>
            </div>
          )}

          {/* Body */}
          <div className="w-full">
            <label
              htmlFor="post-body"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
            >
              Content
            </label>
            <textarea
              id="post-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Share your thoughts..."
              rows={8}
              required
              className="
                block w-full rounded-lg border border-gray-300 dark:border-night-500 px-3.5 py-2.5
                text-gray-900 dark:text-gray-100 text-sm bg-white dark:bg-night-800 placeholder:text-gray-400 dark:placeholder:text-gray-500
                transition-colors duration-150
                focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none
                resize-y min-h-[160px]
              "
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Link href={`/forums/post/${postId}`}>
              <Button type="button" variant="secondary" size="lg">
                Cancel
              </Button>
            </Link>
            <Button
              type="submit"
              loading={isSubmitting}
              disabled={isSubmitting}
              size="lg"
            >
              {isSubmitting ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
