'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import api from '@/lib/api';
import { extractValidationErrors } from '@/lib/validationErrors';
import { useAuthContext } from '@/context/AuthContext';
import GroupCard, { GroupCardData } from '@/components/groups/GroupCard';
import SearchBar from '@/components/ui/SearchBar';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { FiPlus, FiLock, FiGlobe } from 'react-icons/fi';

export default function GroupsPage() {
  const { isAuthenticated } = useAuthContext();
  const [groups, setGroups] = useState<GroupCardData[]>([]);
  const [filteredGroups, setFilteredGroups] = useState<GroupCardData[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /* ── Create Group modal state ─────────────────────────── */
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    description: '',
    guidelines: '',
    visibility: 'PUBLIC' as 'PUBLIC' | 'PRIVATE',
  });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fetchGroups = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await api.get('/groups');
        const raw = res.data?.data;
        const data: GroupCardData[] = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];
        setGroups(data);
        setFilteredGroups(data);
      } catch (err) {
        console.error('Failed to fetch groups:', err);
        setError('Failed to load groups. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchGroups();
  }, []);

  const handleSearch = useCallback(
    (value: string) => {
      const term = value.toLowerCase().trim();
      if (!term) {
        setFilteredGroups(groups);
        return;
      }
      const filtered = groups.filter(
        (g) =>
          g.name.toLowerCase().includes(term) ||
          g.description.toLowerCase().includes(term)
      );
      setFilteredGroups(filtered);
    },
    [groups]
  );

  /* ── Create Group handler ─────────────────────────────── */
  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');
    setFieldErrors({});

    if (createForm.name.trim().length < 3) {
      setCreateError('Group name must be at least 3 characters.');
      return;
    }
    if (createForm.description.trim().length < 10) {
      setCreateError('Description must be at least 10 characters.');
      return;
    }

    setCreating(true);
    try {
      const formData = new FormData();
      formData.append('name', createForm.name.trim());
      formData.append('description', createForm.description.trim());
      if (createForm.guidelines.trim()) {
        formData.append('guidelines', createForm.guidelines.trim());
      }
      formData.append('visibility', createForm.visibility);
      if (imageFile) {
        formData.append('image', imageFile);
      }

      const res = await api.post('/groups', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const raw = res.data?.data;
      const newGroup = raw?.group || raw;

      if (newGroup) {
        setGroups((prev) => [newGroup, ...prev]);
        setFilteredGroups((prev) => [newGroup, ...prev]);
      }

      // Reset form & close modal
      setCreateForm({ name: '', description: '', guidelines: '', visibility: 'PUBLIC' });
      setImageFile(null);
      setImagePreview(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setShowCreateModal(false);
    } catch (err: unknown) {
      const result = extractValidationErrors(err, 'Failed to create group. Please try again.');
      if (Object.keys(result.fieldErrors).length > 0) {
        setFieldErrors(result.fieldErrors);
      }
      if (result.message) {
        setCreateError(result.message);
      }
    } finally {
      setCreating(false);
    }
  };

  const openCreateModal = () => {
    setCreateError('');
    setFieldErrors({});
    setCreateForm({ name: '', description: '', guidelines: '', visibility: 'PUBLIC' });
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setShowCreateModal(true);
  };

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

  // Loading state
  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12">
        <LoadingSpinner size="lg" className="min-h-[300px]" />
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 rounded-xl p-6 text-center">
          <svg
            className="h-10 w-10 text-red-400 mx-auto mb-3"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
            />
          </svg>
          <p className="text-red-700 dark:text-red-400 font-medium">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-3 text-sm text-red-600 hover:text-red-800 underline"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Page Header */}
      <div className="flex items-start justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-heading font-bold text-gray-900 dark:text-gray-100">
            Discover Groups
          </h1>
          <p className="mt-2 text-gray-500 dark:text-gray-400">
            Find and join communities of dads who share your interests and experiences.
          </p>
        </div>
        {isAuthenticated && (
          <Button variant="primary" size="md" onClick={openCreateModal}>
            <FiPlus className="h-4 w-4 mr-1.5" />
            Create Group
          </Button>
        )}
      </div>

      {/* Search Bar */}
      <div className="mb-6 max-w-md">
        <SearchBar
          value={search}
          onChange={setSearch}
          onSearch={handleSearch}
          placeholder="Search groups..."
        />
      </div>

      {/* Groups Grid */}
      {filteredGroups.length === 0 ? (
        <div className="bg-white dark:bg-night-800 border border-warm-200 dark:border-night-600 rounded-xl p-12 text-center">
          <svg
            className="h-16 w-16 text-gray-300 dark:text-gray-600 mx-auto mb-4"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z"
            />
          </svg>
          {search ? (
            <>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                No groups found
              </h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                No groups match &quot;{search}&quot;. Try a different search term.
              </p>
            </>
          ) : (
            <>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                No groups yet
              </h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Be the first to create a group for the dad community!
              </p>
              {isAuthenticated && (
                <button
                  onClick={openCreateModal}
                  className="mt-3 text-sm text-dad-600 dark:text-violet-400 hover:text-dad-800 dark:hover:text-violet-300 font-medium"
                >
                  Create your first group
                </button>
              )}
            </>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredGroups.map((group) => (
            <GroupCard key={group.id} group={group} />
          ))}
        </div>
      )}

      {/* ── Create Group Modal ──────────────────────────── */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => !creating && setShowCreateModal(false)}
        title="Create a Group"
        size="md"
      >
        <form onSubmit={handleCreateGroup}>
          {/* Error */}
          {createError && (
            <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 px-4 py-2 text-sm text-red-700 dark:text-red-400 mb-4">
              {createError}
            </div>
          )}

          {/* Name */}
          <div className="mb-4">
            <Input
              label="Group Name"
              placeholder="e.g. New Dads Club"
              value={createForm.name}
              onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))}
              maxLength={100}
              required
              error={fieldErrors.name}
            />
          </div>

          {/* Description */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Description
            </label>
            <textarea
              className={`block w-full rounded-lg border px-3.5 py-2.5 text-gray-900 dark:text-gray-100 text-sm placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none transition-colors duration-150 resize-none dark:bg-night-800 ${
                fieldErrors.description
                  ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-200'
                  : 'border-warm-300 dark:border-night-600 focus:border-dad-500 dark:focus:border-violet-500 focus:ring-2 focus:ring-dad-200 dark:focus:ring-violet-500/30'
              }`}
              rows={3}
              placeholder="What is this group about?"
              value={createForm.description}
              onChange={(e) => setCreateForm((f) => ({ ...f, description: e.target.value }))}
              maxLength={2000}
              required
            />
            {fieldErrors.description && (
              <p className="mt-1.5 text-sm text-red-500 dark:text-red-400">{fieldErrors.description}</p>
            )}
          </div>

          {/* Guidelines (optional) */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Guidelines <span className="text-gray-400 dark:text-gray-500 font-normal">(optional)</span>
            </label>
            <textarea
              className="block w-full rounded-lg border border-warm-300 dark:border-night-600 px-3.5 py-2.5 text-gray-900 dark:text-gray-100 text-sm placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:border-dad-500 dark:focus:border-violet-500 focus:ring-2 focus:ring-dad-200 dark:focus:ring-violet-500/30 focus:outline-none transition-colors duration-150 resize-none dark:bg-night-800"
              rows={2}
              placeholder="Rules or guidelines for group members"
              value={createForm.guidelines}
              onChange={(e) => setCreateForm((f) => ({ ...f, guidelines: e.target.value }))}
              maxLength={5000}
            />
          </div>

          {/* Visibility */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Visibility
            </label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setCreateForm((f) => ({ ...f, visibility: 'PUBLIC' }))}
                className={`
                  flex-1 flex items-center gap-2 px-4 py-3 rounded-lg border text-sm font-medium transition-colors
                  ${createForm.visibility === 'PUBLIC'
                    ? 'border-dad-500 dark:border-violet-500 bg-dad-50 dark:bg-violet-900/30 text-dad-700 dark:text-violet-300'
                    : 'border-warm-200 dark:border-night-600 bg-white dark:bg-night-800 text-gray-600 dark:text-gray-400 hover:bg-warm-50 dark:hover:bg-night-700'}
                `}
              >
                <FiGlobe className="h-4 w-4" />
                <div className="text-left">
                  <div>Public</div>
                  <div className="text-xs font-normal text-gray-400 dark:text-gray-500">Anyone can find and join</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setCreateForm((f) => ({ ...f, visibility: 'PRIVATE' }))}
                className={`
                  flex-1 flex items-center gap-2 px-4 py-3 rounded-lg border text-sm font-medium transition-colors
                  ${createForm.visibility === 'PRIVATE'
                    ? 'border-dad-500 dark:border-violet-500 bg-dad-50 dark:bg-violet-900/30 text-dad-700 dark:text-violet-300'
                    : 'border-warm-200 dark:border-night-600 bg-white dark:bg-night-800 text-gray-600 dark:text-gray-400 hover:bg-warm-50 dark:hover:bg-night-700'}
                `}
              >
                <FiLock className="h-4 w-4" />
                <div className="text-left">
                  <div>Private</div>
                  <div className="text-xs font-normal text-gray-400 dark:text-gray-500">Invite only</div>
                </div>
              </button>
            </div>
          </div>

          {/* Cover Image (optional) */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Cover Image <span className="text-gray-400 dark:text-gray-500 font-normal">(optional)</span>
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
                <span className="text-xs">Click to upload cover image</span>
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
          <div className="flex items-center justify-end gap-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowCreateModal(false)}
              disabled={creating}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              loading={creating}
            >
              Create Group
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
