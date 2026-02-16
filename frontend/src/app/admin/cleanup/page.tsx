'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { FiArrowLeft, FiTrash2 } from 'react-icons/fi';
import api from '@/lib/api';
import { useAuthContext } from '@/context/AuthContext';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Tabs from '@/components/ui/Tabs';
import Pagination from '@/components/ui/Pagination';
import Modal from '@/components/ui/Modal';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

/* ── Types ──────────────────────────────────────────────────────── */

interface CleanupItem {
  id: string;
  label: string;
  detail: string;
  createdAt?: string;
}

interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

/* ── Tab config ─────────────────────────────────────────────────── */

const TABS = [
  { label: 'Forums', value: 'forums' },
  { label: 'Groups', value: 'groups' },
  { label: 'Articles', value: 'articles' },
  { label: 'Events', value: 'events' },
  { label: 'Users', value: 'users' },
  { label: 'Reviews', value: 'reviews' },
];

const TAB_LABELS: Record<string, string> = {
  forums: 'forum category',
  groups: 'group',
  articles: 'article',
  events: 'event',
  users: 'user',
  reviews: 'review',
};

/* ── Normalise API items to CleanupItem ─────────────────────────── */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normaliseItems(tab: string, raw: any[]): CleanupItem[] {
  return raw.map((item) => {
    switch (tab) {
      case 'forums':
        return {
          id: item.id,
          label: item.name,
          detail: item.description || `${item._count?.posts ?? 0} posts`,
          createdAt: item.createdAt,
        };
      case 'groups':
        return {
          id: item.id,
          label: item.name,
          detail: `owned by ${item.owner?.displayName || 'Unknown'}`,
          createdAt: item.createdAt,
        };
      case 'articles':
        return {
          id: item.id,
          label: item.title,
          detail: `by ${item.author?.displayName || 'Unknown'}`,
          createdAt: item.createdAt,
        };
      case 'events':
        return {
          id: item.id,
          label: item.title,
          detail: `starts ${new Date(item.startDate).toLocaleDateString()} — by ${item.creator?.displayName || 'Unknown'}`,
          createdAt: item.createdAt,
        };
      case 'users':
        return {
          id: item.id,
          label: item.displayName,
          detail: `${item.email} — ${item.role}`,
          createdAt: item.createdAt,
        };
      case 'reviews':
        return {
          id: item.id,
          label: item.title,
          detail: `${item.productName} — by ${item.author?.displayName || 'Unknown'}`,
          createdAt: item.createdAt,
        };
      default:
        return { id: item.id, label: item.id, detail: '', createdAt: item.createdAt };
    }
  });
}

/* ── Page ────────────────────────────────────────────────────────── */

export default function AdminCleanupPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuthContext();

  const [activeTab, setActiveTab] = useState('forums');
  const [items, setItems] = useState<CleanupItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<CleanupItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [ownershipWarning, setOwnershipWarning] = useState(false);
  const [checkingOwnership, setCheckingOwnership] = useState(false);

  // Admin guard
  useEffect(() => {
    if (!authLoading && isAuthenticated && user?.role !== 'admin') {
      router.push('/dashboard');
    }
  }, [authLoading, isAuthenticated, user, router]);

  // Fetch items
  const fetchItems = useCallback(async () => {
    if (!isAuthenticated || user?.role !== 'admin') return;
    setLoading(true);
    try {
      const res = await api.get(`/admin/cleanup/${activeTab}`, {
        params: { page, limit: 20 },
      });
      const data = res.data?.data || res.data;
      setItems(normaliseItems(activeTab, data.items || []));
      setPagination(data.pagination || null);
    } catch {
      setItems([]);
      setPagination(null);
    } finally {
      setLoading(false);
    }
  }, [activeTab, page, isAuthenticated, user]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  // Tab change resets page
  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setPage(1);
  };

  // Initiate delete — for users, check ownership first
  const handleDeleteClick = async (item: CleanupItem) => {
    if (activeTab === 'users') {
      setCheckingOwnership(true);
      try {
        const res = await api.get(`/admin/cleanup/users/${item.id}/check`);
        const data = res.data?.data || res.data;
        if (data.ownsGroups || data.hasInvites) {
          setOwnershipWarning(true);
        }
      } catch {
        // If check fails, still allow delete attempt
      } finally {
        setCheckingOwnership(false);
      }
    }
    setDeleteTarget(item);
  };

  // Delete
  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/admin/cleanup/${activeTab}/${deleteTarget.id}`);
      setDeleteTarget(null);
      setOwnershipWarning(false);
      fetchItems();
    } catch {
      // keep modal open on failure
    } finally {
      setDeleting(false);
    }
  };

  const closeDeleteModal = () => {
    if (!deleting) {
      setDeleteTarget(null);
      setOwnershipWarning(false);
    }
  };

  // Guards
  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!isAuthenticated || user?.role !== 'admin') return null;

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="mb-6">
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition-colors mb-4"
        >
          <FiArrowLeft size={14} />
          Back to Admin
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Perform Cleanup</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Browse and permanently delete platform content.
        </p>
      </div>

      {/* Tabs */}
      <Tabs tabs={TABS} activeTab={activeTab} onChange={handleTabChange} />

      {/* Content */}
      <div className="mt-6">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <LoadingSpinner size="lg" />
          </div>
        ) : items.length === 0 ? (
          <Card className="p-8 text-center">
            <p className="text-gray-500 dark:text-gray-400">No {TAB_LABELS[activeTab]}s found.</p>
          </Card>
        ) : (
          <>
            <Card className="overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-night-600 bg-gray-50 dark:bg-night-700">
                    <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Name</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-400 hidden sm:table-cell">Detail</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-400 hidden md:table-cell">Created</th>
                    <th className="px-4 py-3 w-24" />
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id} className="border-b border-gray-50 dark:border-night-700 hover:bg-gray-50 dark:hover:bg-night-700 transition-colors">
                      <td className="px-4 py-3 font-medium text-gray-900 dark:text-gray-100 truncate max-w-[200px]">
                        {item.label}
                      </td>
                      <td className="px-4 py-3 text-gray-500 dark:text-gray-400 truncate max-w-[200px] hidden sm:table-cell">
                        {item.detail}
                      </td>
                      <td className="px-4 py-3 text-gray-400 dark:text-gray-500 hidden md:table-cell whitespace-nowrap">
                        {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleDeleteClick(item)}
                          disabled={checkingOwnership}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors disabled:opacity-50"
                        >
                          <FiTrash2 size={13} />
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>

            {/* Pagination */}
            {pagination && pagination.totalPages > 1 && (
              <div className="mt-6">
                <Pagination
                  currentPage={pagination.page}
                  totalPages={pagination.totalPages}
                  onPageChange={setPage}
                />
              </div>
            )}
          </>
        )}
      </div>

      {/* Delete confirmation modal */}
      <Modal
        isOpen={!!deleteTarget}
        onClose={closeDeleteModal}
        title="Confirm Deletion"
        size="sm"
      >
        {ownershipWarning && (
          <div className="mb-4 rounded-lg bg-amber-50 border border-amber-200 px-4 py-3">
            <p className="text-sm font-medium text-amber-800">
              This user owns groups or invites. Deleting will also remove those groups and invites.
            </p>
          </div>
        )}
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
          Are you sure you want to permanently delete {TAB_LABELS[activeTab]}{' '}
          <span className="font-semibold text-gray-900 dark:text-gray-100">&ldquo;{deleteTarget?.label}&rdquo;</span>?
          This action cannot be undone.
        </p>
        <div className="flex justify-end gap-3">
          <Button
            variant="secondary"
            size="sm"
            onClick={closeDeleteModal}
            disabled={deleting}
          >
            No
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={handleDelete}
            loading={deleting}
          >
            Yes, delete
          </Button>
        </div>
      </Modal>
    </div>
  );
}
