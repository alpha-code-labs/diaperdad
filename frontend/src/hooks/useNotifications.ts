'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuthContext } from '@/context/AuthContext';
import { getSocket, NotificationPayload } from '@/lib/socket';
import { get, put } from '@/lib/api';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface Notification extends NotificationPayload {}

interface NotificationCountResponse {
  count: number;
}

interface UseNotificationsReturn {
  /** The list of notifications currently held in state. */
  notifications: Notification[];
  /** Number of unread notifications. */
  unreadCount: number;
  /** Mark a single notification as read by its ID. */
  markAsRead: (notificationId: string) => Promise<void>;
  /** Mark all notifications as read. */
  markAllAsRead: () => Promise<void>;
  /** Whether the initial fetch is still in progress. */
  loading: boolean;
  /** Manually refresh the notification list. */
  refresh: () => Promise<void>;
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

/**
 * Custom hook for managing real-time notifications.
 *
 * - Fetches the initial unread count on mount.
 * - Listens for new notifications via the Socket.IO `notification:new` event.
 * - Provides helpers to mark individual or all notifications as read.
 */
export function useNotifications(): UseNotificationsReturn {
  const { isAuthenticated } = useAuthContext();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);

  // Keep a ref to avoid stale closures when attaching socket listeners
  const notificationsRef = useRef<Notification[]>(notifications);
  notificationsRef.current = notifications;

  // ── Fetch initial data ──────────────────────────────────────────────────

  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      setLoading(true);
      const countData = await get<NotificationCountResponse>(
        '/notifications/count',
      );
      setUnreadCount(countData.count);
    } catch {
      // Silently fail -- notifications are not critical path
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // ── Listen for real-time notifications via socket ───────────────────────

  useEffect(() => {
    if (!isAuthenticated) return;

    const socket = getSocket();
    if (!socket) return;

    const handleNotification = (payload: NotificationPayload) => {
      setNotifications((prev) => [payload, ...prev]);
      setUnreadCount((prev) => prev + 1);
    };

    socket.on('notification:new', handleNotification);

    return () => {
      socket.off('notification:new', handleNotification);
    };
  }, [isAuthenticated]);

  // ── Mark a single notification as read ──────────────────────────────────

  const markAsRead = useCallback(
    async (notificationId: string) => {
      try {
        await put(`/notifications/${notificationId}/read`);

        setNotifications((prev) =>
          prev.map((n) =>
            n.id === notificationId ? { ...n, isRead: true } : n,
          ),
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch {
        // Silently fail
      }
    },
    [],
  );

  // ── Mark all notifications as read ──────────────────────────────────────

  const markAllAsRead = useCallback(async () => {
    try {
      await put('/notifications/read-all');

      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // Silently fail
    }
  }, []);

  // ── Refresh ─────────────────────────────────────────────────────────────

  const refresh = useCallback(async () => {
    await fetchNotifications();
  }, [fetchNotifications]);

  return {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    loading,
    refresh,
  };
}

export default useNotifications;
