'use client';

import React, { useState, useEffect, FormEvent } from 'react';
import api from '@/lib/api';
import { extractValidationErrors } from '@/lib/validationErrors';
import { useAuthContext } from '@/context/AuthContext';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';

/* ── Types ─────────────────────────────────────────────────────── */

interface Category {
  id: string;
  name: string;
  slug: string;
}

interface PostFormProps {
  categoryId?: string;
  groupId?: string;
  onSuccess: (post: { id: string }) => void;
}

/* ── Component ─────────────────────────────────────────────────── */

export default function PostForm({ categoryId, groupId, onSuccess }: PostFormProps) {
  const { isAuthenticated } = useAuthContext();

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState(categoryId || '');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  /* Fetch categories on mount */
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await api.get('/categories');
        const raw = response.data?.data || response.data || [];
        setCategories(Array.isArray(raw) ? raw : []);
      } catch {
        setCategories([]);
      } finally {
        setIsLoadingCategories(false);
      }
    };

    fetchCategories();
  }, []);

  /* Pre-select category if passed as prop */
  useEffect(() => {
    if (categoryId) {
      setSelectedCategoryId(categoryId);
    }
  }, [categoryId]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});

    if (!title.trim()) {
      setError('Please enter a title for your post.');
      return;
    }

    if (!body.trim()) {
      setError('Please enter some content for your post.');
      return;
    }

    if (!selectedCategoryId) {
      setError('Please select a category.');
      return;
    }

    if (!isAuthenticated) {
      setError('You must be logged in to create a post.');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload: Record<string, unknown> = {
        title: title.trim(),
        body: body.trim(),
        categoryId: selectedCategoryId,
        isAnonymous,
      };

      if (groupId) {
        payload.groupId = groupId;
      }

      const response = await api.post('/posts', payload);
      const raw = response.data?.data || response.data;
      const newPost = raw?.post || raw;
      onSuccess({ id: newPost.id || newPost._id });
    } catch (err: unknown) {
      const result = extractValidationErrors(err, 'Failed to create post. Please try again.');
      if (Object.keys(result.fieldErrors).length > 0) {
        setFieldErrors(result.fieldErrors);
      }
      if (result.message) {
        setError(result.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Error message */}
      {error && (
        <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 px-4 py-3 text-sm text-red-700 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Title */}
      <Input
        label="Title"
        placeholder="What's on your mind?"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
        maxLength={200}
        error={fieldErrors.title}
      />

      {/* Category selector */}
      <div className="w-full">
        <label
          htmlFor="category-select"
          className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
        >
          Category
        </label>
        <select
          id="category-select"
          value={selectedCategoryId}
          onChange={(e) => setSelectedCategoryId(e.target.value)}
          disabled={!!categoryId || isLoadingCategories}
          className={`
            block w-full rounded-lg border px-3.5 py-2.5
            text-gray-900 dark:text-gray-100 text-sm bg-white dark:bg-night-800
            transition-colors duration-150
            focus:outline-none
            disabled:bg-gray-50 dark:disabled:bg-night-900 disabled:text-gray-500 dark:disabled:text-gray-400 disabled:cursor-not-allowed
            ${
              fieldErrors.categoryId
                ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-200'
                : 'border-gray-300 dark:border-night-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-200'
            }
          `.trim()}
        >
          <option value="">
            {isLoadingCategories ? 'Loading categories...' : 'Select a category'}
          </option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
        {fieldErrors.categoryId && (
          <p className="mt-1.5 text-sm text-red-500 dark:text-red-400">{fieldErrors.categoryId}</p>
        )}
      </div>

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
          placeholder="Share your thoughts, ask a question, or start a discussion..."
          rows={8}
          required
          className={`
            block w-full rounded-lg border px-3.5 py-2.5
            text-gray-900 dark:text-gray-100 text-sm bg-white dark:bg-night-800 placeholder:text-gray-400 dark:placeholder:text-gray-500
            transition-colors duration-150
            focus:outline-none
            resize-y min-h-[160px]
            ${
              fieldErrors.body
                ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-200'
                : 'border-gray-300 dark:border-night-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-200'
            }
          `.trim()}
        />
        {fieldErrors.body && (
          <p className="mt-1.5 text-sm text-red-500 dark:text-red-400">{fieldErrors.body}</p>
        )}
      </div>

      {/* Anonymous checkbox */}
      <label className="flex items-center gap-3 cursor-pointer group">
        <input
          type="checkbox"
          checked={isAnonymous}
          onChange={(e) => setIsAnonymous(e.target.checked)}
          className="
            h-4 w-4 rounded border-gray-300 text-blue-600
            focus:ring-blue-500 cursor-pointer
          "
        />
        <div>
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300 group-hover:text-gray-900 dark:group-hover:text-gray-100 transition-colors">
            Post anonymously
          </span>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
            Your name will be shown as &quot;Anonymous Dad&quot;
          </p>
        </div>
      </label>

      {/* Submit */}
      <div className="flex justify-end pt-2">
        <Button
          type="submit"
          loading={isSubmitting}
          disabled={isSubmitting}
          size="lg"
        >
          {isSubmitting ? 'Posting...' : 'Create Post'}
        </Button>
      </div>
    </form>
  );
}
