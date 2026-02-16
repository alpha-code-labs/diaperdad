'use client';

import React, { useState, useRef, FormEvent } from 'react';
import api from '@/lib/api';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';

interface CreateForumFormProps {
  onSuccess: () => void;
}

export default function CreateForumForm({ onSuccess }: CreateForumFormProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim() || name.trim().length < 2) {
      setError('Forum name must be at least 2 characters.');
      return;
    }

    if (name.trim().length > 100) {
      setError('Forum name must be 100 characters or less.');
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('name', name.trim());
      if (description.trim()) {
        formData.append('description', description.trim());
      }
      if (icon.trim()) {
        formData.append('icon', icon.trim());
      }
      if (imageFile) {
        formData.append('image', imageFile);
      }

      await api.post('/categories', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      onSuccess();
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosErr = err as {
          response?: { data?: { message?: string } };
        };
        setError(axiosErr.response?.data?.message || 'Failed to create forum. Please try again.');
      } else {
        setError('Failed to create forum. Please try again.');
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

      {/* Name */}
      <Input
        label="Forum Name"
        placeholder="e.g. Outdoor Adventures"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
        maxLength={100}
      />

      {/* Description */}
      <div className="w-full">
        <label
          htmlFor="forum-description"
          className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
        >
          Description
        </label>
        <textarea
          id="forum-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What is this forum about?"
          rows={3}
          className="
            block w-full rounded-lg border border-gray-300 dark:border-night-500 px-3.5 py-2.5
            text-gray-900 dark:text-gray-100 text-sm bg-white dark:bg-night-800 placeholder:text-gray-400 dark:placeholder:text-gray-500
            transition-colors duration-150
            focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none
            resize-y
          "
        />
      </div>

      {/* Icon */}
      <Input
        label="Icon (emoji)"
        placeholder="e.g. 🏕️"
        value={icon}
        onChange={(e) => setIcon(e.target.value)}
        maxLength={4}
      />

      {/* Cover Image */}
      <div className="w-full">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
          Cover Image (optional)
        </label>
        {imagePreview ? (
          <div className="relative rounded-lg overflow-hidden border border-gray-200 dark:border-night-600">
            <img
              src={imagePreview}
              alt="Preview"
              className="w-full h-36 object-cover"
            />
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
              w-full h-28 rounded-lg border-2 border-dashed border-gray-300 dark:border-night-500
              flex flex-col items-center justify-center gap-2
              text-gray-400 dark:text-gray-500 hover:text-gray-500 dark:hover:text-gray-400 hover:border-gray-400 dark:hover:border-night-400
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
        <Button
          type="submit"
          loading={isSubmitting}
          disabled={isSubmitting}
          size="lg"
        >
          {isSubmitting ? 'Creating...' : 'Create Forum'}
        </Button>
      </div>
    </form>
  );
}
