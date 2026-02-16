'use client';

import React, { useState } from 'react';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import { FiEdit2, FiTrash2, FiUsers } from 'react-icons/fi';

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, '') || 'http://localhost:4000';

export interface GroupDetail {
  id: string;
  name: string;
  slug: string;
  description: string;
  guidelines?: string | null;
  visibility?: string;
  imageUrl?: string | null;
  memberCount: number;
  category?: string;
  rules?: string[];
  createdAt?: string;
  owner?: {
    id: string;
    displayName: string;
    avatarUrl?: string | null;
  };
  createdBy?: {
    id: string;
    displayName: string;
  };
}

interface GroupHeaderProps {
  group: GroupDetail;
  isMember: boolean;
  isOwner: boolean;
  isAdmin?: boolean;
  onJoin: () => void;
  onLeave: () => void;
  onEdit?: (data: { name: string; description: string; guidelines: string; visibility: string }) => Promise<void>;
  onDelete?: () => Promise<void>;
  onManageMembers?: () => void;
}

const placeholderGradients = [
  'from-blue-500 to-indigo-600',
  'from-emerald-500 to-teal-600',
  'from-amber-500 to-orange-600',
  'from-rose-500 to-pink-600',
  'from-violet-500 to-purple-600',
  'from-cyan-500 to-sky-600',
];

function getGradient(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return placeholderGradients[Math.abs(hash) % placeholderGradients.length];
}

export default function GroupHeader({
  group,
  isMember,
  isOwner,
  isAdmin,
  onJoin,
  onLeave,
  onEdit,
  onDelete,
  onManageMembers,
}: GroupHeaderProps) {
  const [rulesExpanded, setRulesExpanded] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [imageError, setImageError] = useState(false);
  const gradient = getGradient(group.name);

  const hasImage = !!group.imageUrl && !imageError;
  const imgSrc = group.imageUrl?.startsWith('/uploads')
    ? `${API_BASE}${group.imageUrl}`
    : group.imageUrl;

  /* ── Edit modal state ─────────────────────────────────────── */
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    description: '',
    guidelines: '',
    visibility: 'PUBLIC',
  });
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState('');

  /* ── Delete modal state ───────────────────────────────────── */
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const handleJoin = async () => {
    setActionLoading(true);
    try {
      await onJoin();
    } finally {
      setActionLoading(false);
    }
  };

  const handleLeave = async () => {
    setActionLoading(true);
    try {
      await onLeave();
    } finally {
      setActionLoading(false);
    }
  };

  const openEditModal = () => {
    setEditForm({
      name: group.name,
      description: group.description,
      guidelines: group.guidelines || '',
      visibility: group.visibility || 'PUBLIC',
    });
    setEditError('');
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditError('');

    const trimmedName = editForm.name.trim();
    if (trimmedName.length < 3) {
      setEditError('Group name must be at least 3 characters.');
      return;
    }
    const trimmedDesc = editForm.description.trim();
    if (trimmedDesc.length < 10) {
      setEditError('Description must be at least 10 characters.');
      return;
    }

    setEditSaving(true);
    try {
      await onEdit?.({
        name: trimmedName,
        description: trimmedDesc,
        guidelines: editForm.guidelines.trim(),
        visibility: editForm.visibility,
      });
      setShowEditModal(false);
    } catch (err: unknown) {
      let message = 'Failed to update group.';
      if (
        err && typeof err === 'object' && 'message' in err &&
        typeof (err as { message: string }).message === 'string'
      ) {
        message = (err as { message: string }).message;
      }
      setEditError(message);
    } finally {
      setEditSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    setDeleteError('');
    setDeleting(true);
    try {
      await onDelete?.();
    } catch (err: unknown) {
      let message = 'Failed to delete group.';
      if (
        err && typeof err === 'object' && 'message' in err &&
        typeof (err as { message: string }).message === 'string'
      ) {
        message = (err as { message: string }).message;
      }
      setDeleteError(message);
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="bg-white dark:bg-night-800 rounded-xl border border-gray-200 dark:border-night-600 shadow-sm overflow-hidden">
        {/* Banner Image */}
        <div className="relative h-48 sm:h-56 w-full overflow-hidden">
          {hasImage ? (
            <img
              src={imgSrc!}
              alt={group.name}
              className="h-full w-full object-cover object-center"
              onError={() => setImageError(true)}
            />
          ) : (
            <div
              className={`h-full w-full bg-gradient-to-br ${gradient} flex items-center justify-center`}
            >
              <span className="text-7xl font-bold text-white/30">
                {group.name.charAt(0).toUpperCase()}
              </span>
            </div>
          )}

          {/* Gradient overlay for readability */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

          {/* Group name on banner */}
          <div className="absolute bottom-4 left-6 right-6">
            <h1 className="text-2xl sm:text-3xl font-bold text-white drop-shadow-lg">
              {group.name}
            </h1>
          </div>
        </div>

        {/* Info Section */}
        <div className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="flex-1 min-w-0">
              <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed">
                {group.description}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-3">
                {/* Member count */}
                <span className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400">
                  <svg
                    className="h-4 w-4"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z"
                    />
                  </svg>
                  {group.memberCount.toLocaleString()} member{group.memberCount !== 1 ? 's' : ''}
                </span>

                {/* Visibility badge */}
                <Badge variant={group.visibility === 'PRIVATE' ? 'warning' : 'default'} size="sm">
                  {group.visibility === 'PRIVATE' ? 'Private' : 'Public'}
                </Badge>

                {/* Category badge */}
                {group.category && (
                  <Badge variant="info" size="sm">
                    {group.category}
                  </Badge>
                )}

                {/* Membership badge */}
                {isOwner ? (
                  <Badge variant="info" size="sm">
                    Owner
                  </Badge>
                ) : isAdmin ? (
                  <Badge variant="info" size="sm">
                    Admin
                  </Badge>
                ) : isMember ? (
                  <Badge variant="success" size="sm">
                    Member
                  </Badge>
                ) : null}
              </div>
            </div>

            {/* Join / Leave Button — owners don't see either */}
            {!isOwner && (
              <div className="flex-shrink-0">
                {isMember ? (
                  <Button
                    variant="secondary"
                    size="md"
                    loading={actionLoading}
                    onClick={handleLeave}
                  >
                    Leave Group
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="md"
                    loading={actionLoading}
                    onClick={handleJoin}
                  >
                    Join Group
                  </Button>
                )}
              </div>
            )}
          </div>

          {/* Rules Section */}
          {group.rules && group.rules.length > 0 && (
            <div className="mt-6 border-t border-gray-100 dark:border-night-600 pt-4">
              <button
                onClick={() => setRulesExpanded(!rulesExpanded)}
                className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
              >
                <svg
                  className={`h-4 w-4 transition-transform duration-200 ${
                    rulesExpanded ? 'rotate-90' : ''
                  }`}
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M8.25 4.5l7.5 7.5-7.5 7.5"
                  />
                </svg>
                Group Rules
              </button>

              {rulesExpanded && (
                <div className="mt-3 bg-amber-50 border border-amber-200 rounded-lg p-4">
                  <ol className="space-y-2">
                    {group.rules.map((rule, index) => (
                      <li
                        key={index}
                        className="flex gap-3 text-sm text-gray-700 dark:text-gray-300"
                      >
                        <span className="flex-shrink-0 font-semibold text-amber-600">
                          {index + 1}.
                        </span>
                        <span>{rule}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          )}

          {/* Owner / Admin actions */}
          {(isOwner || isAdmin) && (
            <div className="mt-4 pt-4 border-t border-gray-100 dark:border-night-600 flex items-center justify-end gap-2">
              {onManageMembers && (
                <Button variant="ghost" size="sm" onClick={onManageMembers}>
                  <FiUsers className="h-3.5 w-3.5 mr-1.5" />
                  View/Edit Members
                </Button>
              )}
              {isOwner && (
                <>
                  <Button variant="ghost" size="sm" onClick={openEditModal}>
                    <FiEdit2 className="h-3.5 w-3.5 mr-1.5" />
                    Edit
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => { setDeleteError(''); setShowDeleteModal(true); }}>
                    <FiTrash2 className="h-3.5 w-3.5 mr-1.5 text-red-500 dark:text-red-400" />
                    <span className="text-red-600 dark:text-red-400">Delete</span>
                  </Button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Edit Modal ──────────────────────────────────────────── */}
      <Modal
        isOpen={showEditModal}
        onClose={() => !editSaving && setShowEditModal(false)}
        title="Edit Group"
        size="md"
      >
        <form onSubmit={handleEditSubmit}>
          {editError && (
            <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 px-4 py-2 text-sm text-red-700 dark:text-red-400 mb-4">
              {editError}
            </div>
          )}

          <div className="mb-4">
            <Input
              label="Group Name"
              value={editForm.name}
              onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
              maxLength={100}
              required
            />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Description
            </label>
            <textarea
              className="block w-full rounded-lg border border-gray-300 dark:border-night-500 px-3.5 py-2.5 text-gray-900 dark:text-gray-100 text-sm placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none transition-colors duration-150 resize-none dark:bg-night-800"
              rows={3}
              value={editForm.description}
              onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
              maxLength={2000}
              required
            />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Guidelines <span className="text-gray-400 dark:text-gray-500 font-normal">(optional)</span>
            </label>
            <textarea
              className="block w-full rounded-lg border border-gray-300 dark:border-night-500 px-3.5 py-2.5 text-gray-900 dark:text-gray-100 text-sm placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none transition-colors duration-150 resize-none dark:bg-night-800"
              rows={2}
              value={editForm.guidelines}
              onChange={(e) => setEditForm((f) => ({ ...f, guidelines: e.target.value }))}
              maxLength={5000}
            />
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Visibility</label>
            <div className="flex gap-3">
              {(['PUBLIC', 'PRIVATE'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setEditForm((f) => ({ ...f, visibility: v }))}
                  className={`flex-1 px-4 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                    editForm.visibility === v
                      ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:border-blue-500 dark:text-blue-300'
                      : 'border-gray-200 dark:border-night-600 bg-white dark:bg-night-800 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-night-700'
                  }`}
                >
                  {v === 'PUBLIC' ? 'Public' : 'Private'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3">
            <Button variant="secondary" size="sm" onClick={() => setShowEditModal(false)} disabled={editSaving}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" loading={editSaving}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* ── Delete Confirmation Modal ───────────────────────────── */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => !deleting && setShowDeleteModal(false)}
        title="Delete Group"
        size="sm"
      >
        <div>
          {deleteError && (
            <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 px-4 py-2 text-sm text-red-700 dark:text-red-400 mb-4">
              {deleteError}
            </div>
          )}
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Are you sure you want to delete <span className="font-semibold text-gray-900 dark:text-gray-100">{group.name}</span>?
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            This action cannot be undone. All memberships and announcements will be removed.
          </p>
          <div className="flex items-center justify-end gap-3 mt-6">
            <Button variant="secondary" size="sm" onClick={() => setShowDeleteModal(false)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" loading={deleting} onClick={handleDeleteConfirm}>
              Delete Group
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
