'use client';

import React, { useState, useRef } from 'react';
import api from '@/lib/api';
import { extractValidationErrors } from '@/lib/validationErrors';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import StarRating from './StarRating';

interface ReviewCategory {
  id: string;
  name: string;
  slug: string;
}

interface ReviewFormProps {
  categories?: ReviewCategory[];
  onSuccess?: () => void;
}

export default function ReviewForm({ categories = [], onSuccess }: ReviewFormProps) {
  const [productName, setProductName] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [rating, setRating] = useState(0);
  const [categoryId, setCategoryId] = useState('');
  const [productImageUrl, setProductImageUrl] = useState('');
  const [affiliateLink, setAffiliateLink] = useState('');

  // Image upload state
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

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

  const validate = (): boolean => {
    const errors: Record<string, string> = {};

    if (!productName.trim()) errors.productName = 'Product name is required.';
    if (!title.trim()) errors.title = 'Title is required.';
    if (!body.trim()) errors.body = 'Review body is required.';
    if (rating === 0) errors.rating = 'Please select a rating.';
    if (categories.length > 0 && !categoryId) errors.categoryId = 'Please select a category.';

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    if (!validate()) return;

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('productName', productName.trim());
      formData.append('title', title.trim());
      formData.append('body', body.trim());
      formData.append('rating', String(rating));
      if (categoryId) formData.append('categoryId', categoryId);
      if (productImageUrl.trim()) formData.append('productImageUrl', productImageUrl.trim());
      if (affiliateLink.trim()) formData.append('affiliateLink', affiliateLink.trim());
      if (imageFile) formData.append('image', imageFile);

      await api.post('/reviews', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      // Reset form
      setProductName('');
      setTitle('');
      setBody('');
      setRating(0);
      setCategoryId('');
      setProductImageUrl('');
      setAffiliateLink('');
      setImageFile(null);
      setImagePreview(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setFieldErrors({});

      onSuccess?.();
    } catch (err: unknown) {
      const result = extractValidationErrors(err, 'Failed to submit review. Please try again.');
      if (Object.keys(result.fieldErrors).length > 0) {
        setFieldErrors(result.fieldErrors);
      }
      if (result.message) {
        setError(result.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 rounded-lg">
          <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
        </div>
      )}

      {/* Product Name */}
      <Input
        label="Product Name"
        value={productName}
        onChange={(e) => setProductName(e.target.value)}
        placeholder="e.g., Baby Carrier Pro 3000"
        error={fieldErrors.productName}
      />

      {/* Title */}
      <Input
        label="Review Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="e.g., Best carrier for active dads"
        error={fieldErrors.title}
      />

      {/* Body */}
      <div>
        <label htmlFor="review-body" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
          Your Review
        </label>
        <textarea
          id="review-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Share your experience with this product..."
          rows={5}
          className={`
            block w-full rounded-lg border px-3.5 py-2.5
            text-gray-900 dark:text-gray-100 text-sm placeholder:text-gray-400 dark:placeholder:text-gray-500
            transition-colors duration-150 resize-none
            bg-white dark:bg-night-800 focus:outline-none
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

      {/* Rating */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Rating
        </label>
        <StarRating rating={rating} editable onChange={setRating} size="lg" />
        {fieldErrors.rating && (
          <p className="mt-1.5 text-sm text-red-500 dark:text-red-400">{fieldErrors.rating}</p>
        )}
      </div>

      {/* Category */}
      {categories.length > 0 && (
        <div>
          <label htmlFor="review-category" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            Category
          </label>
          <select
            id="review-category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className={`
              block w-full rounded-lg border px-3.5 py-2.5
              text-gray-900 dark:text-gray-100 text-sm bg-white dark:bg-night-800
              transition-colors duration-150
              focus:outline-none
              ${
                fieldErrors.categoryId
                  ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-200'
                  : 'border-gray-300 dark:border-night-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-200'
              }
            `.trim()}
          >
            <option value="">Select a category</option>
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
      )}

      {/* Review Image Upload (optional) */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
          Review Image <span className="text-gray-400 dark:text-gray-500 font-normal">(optional)</span>
        </label>
        {imagePreview ? (
          <div className="relative rounded-lg overflow-hidden border border-gray-200 dark:border-night-600">
            <img src={imagePreview} alt="Preview" className="w-full h-36 object-cover" />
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
            className="w-full h-24 rounded-lg border-2 border-dashed border-gray-300 dark:border-night-500 flex flex-col items-center justify-center gap-1.5 text-gray-400 dark:text-gray-500 hover:text-gray-500 hover:border-gray-400 transition-colors duration-150 cursor-pointer"
          >
            <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0022.5 18.75V5.25A2.25 2.25 0 0020.25 3H3.75A2.25 2.25 0 001.5 5.25v13.5A2.25 2.25 0 003.75 21z" />
            </svg>
            <span className="text-xs">Click to upload review image</span>
          </button>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={handleImageChange}
          className="hidden"
        />
        <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">JPEG, PNG, WebP or GIF. Max 5 MB.</p>
      </div>

      {/* Product Image URL */}
      <Input
        label="Product Image URL (optional)"
        value={productImageUrl}
        onChange={(e) => setProductImageUrl(e.target.value)}
        placeholder="https://example.com/image.jpg"
      />

      {/* Affiliate Link */}
      <Input
        label="Affiliate Link (optional)"
        value={affiliateLink}
        onChange={(e) => setAffiliateLink(e.target.value)}
        placeholder="https://example.com/product-link"
      />

      {/* Submit */}
      <div className="pt-2">
        <Button type="submit" loading={submitting} size="lg" className="w-full">
          Submit Review
        </Button>
      </div>
    </form>
  );
}
