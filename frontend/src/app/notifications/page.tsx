'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { FiBell, FiCheckCircle } from 'react-icons/fi';
import { get, put } from '@/lib/api';
import { useAuthContext } from '@/context/AuthContext';
import NotificationItem, {
  type Notification,
} from '@/components/notifications/NotificationItem';
import Tabs from '@/components/ui/Tabs';
import Pagination from '@/components/ui/Pagination';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

/* ── Types ──────────────────────────────────────────────────────── */

interface NotificationsResponse {
  data: Notification[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

/* ── Constants ──────────────────────────────────────────────────── */

const TABS = [
  { label: 'All', value: 'all' },
  { label: 'Unread', value: 'unread' },
];

const PAGE_SIZE = 15;

/* ── Page ───────────────────────────────────────────────────────── */

export default function NotificationsPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuthContext();

  const [activeTab, setActiveTab] = useState('all');
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [markingAll, setMarkingAll] = useState(false);

  /* ── Redirect if not authenticated ───────────────────────────── */

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  /* ── Fetch notifications ─────────────────────────────────────── */

  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number> = {
        page,
        limit: PAGE_SIZE,
      };
      if (activeTab === 'unread') {
        params.unreadOnly = 'true';
      }
      const result = await get<NotificationsResponse>(
        '/notifications',
        { params },
      );
      setNotifications(result?.data ?? []);
      setTotalPages(result?.pagination?.totalPages ?? 1);
    } catch {
      setError('Failed to load notifications. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, page, activeTab]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  /* ── Reset page when tab changes ─────────────────────────────── */

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setPage(1);
  };

  /* ── Mark all read ───────────────────────────────────────────── */

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await put('/notifications/read-all');
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, isRead: true }))
      );
    } catch {
      // Silently fail
    } finally {
      setMarkingAll(false);
    }
  };

  /* ── Mark single read ────────────────────────────────────────── */

  const handleRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
  };

  /* ── Auth loading gate ───────────────────────────────────────── */

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!isAuthenticated) return null;

  /* ── Render ──────────────────────────────────────────────────── */

  const hasUnread = notifications.some((n) => !n.isRead);

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Notifications</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Stay updated on activity that matters to you.
          </p>
        </div>
        {hasUnread && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleMarkAllRead}
            loading={markingAll}
          >
            <FiCheckCircle size={16} className="mr-1.5" />
            Mark All as Read
          </Button>
        )}
      </div>

      {/* Tabs */}
      <Tabs tabs={TABS} activeTab={activeTab} onChange={handleTabChange} />

      {/* Content */}
      <div className="mt-4">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <LoadingSpinner size="lg" />
          </div>
        ) : error ? (
          <div className="text-center py-16">
            <p className="text-sm text-red-500 dark:text-red-400 mb-4">{error}</p>
            <Button variant="secondary" size="sm" onClick={fetchNotifications}>
              Retry
            </Button>
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="flex items-center justify-center h-16 w-16 rounded-full bg-gray-100 dark:bg-night-700 mb-4">
              <FiBell size={28} className="text-gray-400 dark:text-gray-500" />
            </div>
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-1">
              {activeTab === 'unread'
                ? 'All caught up!'
                : 'No notifications yet'}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs text-center">
              {activeTab === 'unread'
                ? 'You have no unread notifications. Great job staying on top of things!'
                : 'When you get replies, upvotes, or other activity, they will appear here.'}
            </p>
          </div>
        ) : (
          <>
            <div className="bg-white dark:bg-night-800 rounded-xl border border-gray-200 dark:border-night-600 shadow-sm overflow-hidden divide-y divide-gray-100 dark:divide-night-600">
              {notifications.map((notification) => (
                <NotificationItem
                  key={notification.id}
                  notification={notification}
                  onRead={handleRead}
                />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-6">
                <Pagination
                  currentPage={page}
                  totalPages={totalPages}
                  onPageChange={setPage}
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
