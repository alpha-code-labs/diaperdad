'use client';

import React, { useState, useEffect, useRef, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { extractValidationErrors } from '@/lib/validationErrors';
import { useAuthContext } from '@/context/AuthContext';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Card from '@/components/ui/Card';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

export default function CreateEventPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuthContext();

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<'IN_PERSON' | 'ONLINE'>('IN_PERSON');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [location, setLocation] = useState('');
  const [eventUrl, setEventUrl] = useState('');
  const [maxAttendees, setMaxAttendees] = useState('');

  // Image upload state
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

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

  // Form submission
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    if (!title.trim() || title.trim().length < 3) {
      setFormError('Title must be at least 3 characters.');
      return;
    }
    if (!description.trim() || description.trim().length < 10) {
      setFormError('Description must be at least 10 characters.');
      return;
    }
    if (!startDate) {
      setFormError('Please select a start date and time.');
      return;
    }
    if (!endDate) {
      setFormError('Please select an end date and time.');
      return;
    }
    if (new Date(endDate) <= new Date(startDate)) {
      setFormError('End date must be after start date.');
      return;
    }
    if (new Date(startDate) <= new Date()) {
      setFormError('Start date must be in the future.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      formData.append('type', type);
      formData.append('startDate', new Date(startDate).toISOString());
      formData.append('endDate', new Date(endDate).toISOString());
      if (location.trim()) formData.append('location', location.trim());
      if (eventUrl.trim()) formData.append('eventUrl', eventUrl.trim());
      if (maxAttendees && parseInt(maxAttendees, 10) > 0) {
        formData.append('maxAttendees', String(parseInt(maxAttendees, 10)));
      }
      if (imageFile) {
        formData.append('image', imageFile);
      }

      const res = await api.post('/events', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const createdEvent = res.data?.data?.event;
      router.push(`/events/${createdEvent?.id || ''}`);
    } catch (err: unknown) {
      const result = extractValidationErrors(err, 'Failed to create event. Please try again.');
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
      <div className="max-w-2xl mx-auto px-4 py-20">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!isAuthenticated) return null;

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Breadcrumb */}
      <nav className="mb-6 text-sm text-gray-500 dark:text-gray-400" aria-label="Breadcrumb">
        <ol className="flex items-center gap-2">
          <li>
            <Link href="/events" className="hover:text-blue-600 transition-colors">
              Events
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-gray-900 dark:text-gray-100 font-medium">Create Event</li>
        </ol>
      </nav>

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Create Event</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Organize a meetup, workshop, or online event for the dad community.
        </p>
      </div>

      {/* Form */}
      <Card className="p-6 md:p-8">
          <form onSubmit={handleSubmit}>
            {formError && (
              <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 px-4 py-2 text-sm text-red-700 dark:text-red-400 mb-6">
                {formError}
              </div>
            )}

            {/* Title */}
            <div className="mb-5">
              <Input
                label="Title"
                placeholder="Event title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={200}
                required
                error={fieldErrors.title}
              />
            </div>

            {/* Description */}
            <div className="mb-5">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                Description <span className="text-red-500">*</span>
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what the event is about..."
                rows={5}
                required
                className={`
                  block w-full rounded-lg border px-3.5 py-2.5
                  text-gray-900 dark:text-gray-100 text-sm placeholder:text-gray-400 dark:placeholder:text-gray-500
                  focus:outline-none transition-colors duration-150 resize-y dark:bg-night-800
                  ${
                    fieldErrors.description
                      ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-200'
                      : 'border-gray-300 dark:border-night-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-200'
                  }
                `.trim()}
              />
              {fieldErrors.description && (
                <p className="mt-1.5 text-sm text-red-500 dark:text-red-400">{fieldErrors.description}</p>
              )}
            </div>

            {/* Event Type */}
            <div className="mb-5">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                Event Type <span className="text-red-500">*</span>
              </label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="type"
                    value="IN_PERSON"
                    checked={type === 'IN_PERSON'}
                    onChange={() => setType('IN_PERSON')}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">In Person</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="type"
                    value="ONLINE"
                    checked={type === 'ONLINE'}
                    onChange={() => setType('ONLINE')}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">Online</span>
                </label>
              </div>
            </div>

            {/* Location (shown for IN_PERSON) */}
            {type === 'IN_PERSON' && (
              <div className="mb-5">
                <Input
                  label="Location"
                  placeholder="Venue name and address"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  error={fieldErrors.location}
                />
              </div>
            )}

            {/* Event URL (shown for ONLINE) */}
            {type === 'ONLINE' && (
              <div className="mb-5">
                <Input
                  label="Event URL"
                  placeholder="https://zoom.us/j/..."
                  type="url"
                  value={eventUrl}
                  onChange={(e) => setEventUrl(e.target.value)}
                  error={fieldErrors.eventUrl}
                />
              </div>
            )}

            {/* Start / End Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
              <div>
                <label htmlFor="startDate" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Start Date &amp; Time <span className="text-red-500">*</span>
                </label>
                <input
                  id="startDate"
                  type="datetime-local"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                  className={`
                    block w-full rounded-lg border px-3.5 py-2.5
                    text-gray-900 dark:text-gray-100 text-sm bg-white dark:bg-night-800
                    focus:outline-none transition-colors duration-150
                    ${
                      fieldErrors.startDate
                        ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-200'
                        : 'border-gray-300 dark:border-night-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-200'
                    }
                  `.trim()}
                />
                {fieldErrors.startDate && (
                  <p className="mt-1.5 text-sm text-red-500 dark:text-red-400">{fieldErrors.startDate}</p>
                )}
              </div>
              <div>
                <label htmlFor="endDate" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  End Date &amp; Time <span className="text-red-500">*</span>
                </label>
                <input
                  id="endDate"
                  type="datetime-local"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  required
                  className={`
                    block w-full rounded-lg border px-3.5 py-2.5
                    text-gray-900 dark:text-gray-100 text-sm bg-white dark:bg-night-800
                    focus:outline-none transition-colors duration-150
                    ${
                      fieldErrors.endDate
                        ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-200'
                        : 'border-gray-300 dark:border-night-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-200'
                    }
                  `.trim()}
                />
                {fieldErrors.endDate && (
                  <p className="mt-1.5 text-sm text-red-500 dark:text-red-400">{fieldErrors.endDate}</p>
                )}
              </div>
            </div>

            {/* Max Attendees */}
            <div className="mb-6">
              <Input
                label="Max Attendees (optional)"
                placeholder="Leave blank for unlimited"
                type="number"
                min={1}
                value={maxAttendees}
                onChange={(e) => setMaxAttendees(e.target.value)}
              />
            </div>

            {/* Event Image (optional) */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                Event Image <span className="text-gray-400 dark:text-gray-500 font-normal">(optional)</span>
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
                  <span className="text-xs">Click to upload event image</span>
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

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200 dark:border-night-600">
              <Link href="/events">
                <Button variant="secondary" size="sm" disabled={submitting}>
                  Cancel
                </Button>
              </Link>
              <Button
                variant="primary"
                size="sm"
                type="submit"
                loading={submitting}
              >
                Create Event
              </Button>
            </div>
          </form>
        </Card>
    </div>
  );
}
