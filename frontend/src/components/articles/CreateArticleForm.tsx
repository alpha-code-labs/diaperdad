'use client';

import React, { useState, useEffect, useRef, FormEvent } from 'react';
import api from '@/lib/api';
import { extractValidationErrors } from '@/lib/validationErrors';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';

interface Category {
  id: string;
  name: string;
  slug: string;
}

interface CreateArticleFormProps {
  onSuccess: () => void;
}

export default function CreateArticleForm({ onSuccess }: CreateArticleFormProps) {
  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [body, setBody] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [tags, setTags] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await api.get('/articles/categories');
        const data = res.data?.data || res.data || [];
        setCategories(Array.isArray(data) ? data : []);
      } catch {
        setCategories([]);
      } finally {
        setIsLoadingCategories(false);
      }
    };
    fetchCategories();
  }, []);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});

    if (!title.trim() || title.trim().length < 3) {
      setError('Title must be at least 3 characters.');
      return;
    }
    if (!excerpt.trim()) {
      setError('Excerpt is required.');
      return;
    }
    if (!body.trim() || body.trim().length < 10) {
      setError('Body must be at least 10 characters.');
      return;
    }
    if (!categoryId) {
      setError('Please select a category.');
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('excerpt', excerpt.trim());
      formData.append('body', body.trim());
      formData.append('categoryId', categoryId);

      if (tags.trim()) {
        formData.append('tags', tags.trim());
      }
      if (imageFile) {
        formData.append('coverImage', imageFile);
      }

      await api.post('/articles', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      onSuccess();
    } catch (err: unknown) {
      const result = extractValidationErrors(err, 'Failed to create article. Please try again.');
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
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 px-4 py-3 text-sm text-red-700 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Title */}
      <Input
        label="Title"
        placeholder="Article title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
        maxLength={200}
        error={fieldErrors.title}
      />

      {/* Excerpt */}
      <div className="w-full">
        <label htmlFor="article-excerpt" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
          Excerpt / Summary
        </label>
        <textarea
          id="article-excerpt"
          value={excerpt}
          onChange={(e) => setExcerpt(e.target.value)}
          placeholder="A brief summary of the article..."
          rows={2}
          maxLength={500}
          required
          className={`
            block w-full rounded-lg border px-3.5 py-2.5
            text-gray-900 dark:text-gray-100 text-sm placeholder:text-gray-400 dark:placeholder:text-gray-500
            transition-colors duration-150
            focus:outline-none resize-y dark:bg-night-800
            ${
              fieldErrors.excerpt
                ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-200'
                : 'border-gray-300 dark:border-night-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-200'
            }
          `.trim()}
        />
        {fieldErrors.excerpt && (
          <p className="mt-1.5 text-sm text-red-500 dark:text-red-400">{fieldErrors.excerpt}</p>
        )}
      </div>

      {/* Body */}
      <div className="w-full">
        <label htmlFor="article-body" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
          Content
        </label>
        <textarea
          id="article-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write your article content here... Use double line breaks for new paragraphs."
          rows={10}
          required
          className={`
            block w-full rounded-lg border px-3.5 py-2.5
            text-gray-900 dark:text-gray-100 text-sm placeholder:text-gray-400 dark:placeholder:text-gray-500
            transition-colors duration-150
            focus:outline-none resize-y min-h-[200px] dark:bg-night-800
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

      {/* Category */}
      <div className="w-full">
        <label htmlFor="article-category" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
          Category
        </label>
        <select
          id="article-category"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          disabled={isLoadingCategories}
          className={`
            block w-full rounded-lg border px-3.5 py-2.5
            text-gray-900 dark:text-gray-100 text-sm bg-white dark:bg-night-800
            transition-colors duration-150
            focus:outline-none
            disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed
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

      {/* Tags */}
      <Input
        label="Tags (comma-separated)"
        placeholder="e.g. parenting, health, tips"
        value={tags}
        onChange={(e) => setTags(e.target.value)}
      />

      {/* Cover Image */}
      <div className="w-full">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
          Cover Image (optional)
        </label>
        {imagePreview ? (
          <div className="relative rounded-lg overflow-hidden border border-gray-200 dark:border-night-600">
            <img src={imagePreview} alt="Preview" className="w-full h-40 object-cover" />
            <button
              type="button"
              onClick={removeImage}
              className="absolute top-2 right-2 p-1.5 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="
              w-full h-28 rounded-lg border-2 border-dashed border-gray-300
              flex flex-col items-center justify-center gap-2
              text-gray-400 hover:text-gray-500 hover:border-gray-400
              transition-colors duration-150 cursor-pointer
            "
          >
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0022.5 18.75V5.25A2.25 2.25 0 0020.25 3H3.75A2.25 2.25 0 001.5 5.25v13.5A2.25 2.25 0 003.75 21z" />
            </svg>
            <span className="text-sm">Click to upload cover image</span>
          </button>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={handleImageChange}
          className="hidden"
        />
        <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">
          JPEG, PNG, WebP or GIF. Max 5 MB.
        </p>
      </div>

      {/* Submit */}
      <div className="flex justify-end pt-2">
        <Button type="submit" loading={isSubmitting} disabled={isSubmitting} size="lg">
          {isSubmitting ? 'Publishing...' : 'Publish Article'}
        </Button>
      </div>
    </form>
  );
}
