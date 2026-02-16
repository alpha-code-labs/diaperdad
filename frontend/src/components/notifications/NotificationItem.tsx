'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import {
  FiMessageSquare,
  FiThumbsUp,
  FiUsers,
  FiCalendar,
  FiMail,
  FiShield,
  FiInfo,
} from 'react-icons/fi';
import { put } from '@/lib/api';
import { formatRelativeTime } from '@/lib/utils';

/* ── Types ──────────────────────────────────────────────────────── */

export type NotificationType =
  | 'COMMENT_REPLY'
  | 'POST_UPVOTE'
  | 'GROUP_INVITE'
  | 'EVENT_REMINDER'
  | 'MESSAGE'
  | 'MODERATION'
  | 'SYSTEM';

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  linkUrl?: string;
  isRead: boolean;
  createdAt: string;
}

interface NotificationItemProps {
  notification: Notification;
  onRead?: (id: string) => void;
  compact?: boolean;
}

/* ── Icon map ───────────────────────────────────────────────────── */

const iconMap: Record<NotificationType, React.ReactNode> = {
  COMMENT_REPLY: <FiMessageSquare size={18} />,
  POST_UPVOTE: <FiThumbsUp size={18} />,
  GROUP_INVITE: <FiUsers size={18} />,
  EVENT_REMINDER: <FiCalendar size={18} />,
  MESSAGE: <FiMail size={18} />,
  MODERATION: <FiShield size={18} />,
  SYSTEM: <FiInfo size={18} />,
};

const iconBgMap: Record<NotificationType, string> = {
  COMMENT_REPLY: 'bg-blue-100 text-blue-600',
  POST_UPVOTE: 'bg-emerald-100 text-emerald-600',
  GROUP_INVITE: 'bg-violet-100 text-violet-600',
  EVENT_REMINDER: 'bg-amber-100 text-amber-600',
  MESSAGE: 'bg-cyan-100 text-cyan-600',
  MODERATION: 'bg-red-100 text-red-600',
  SYSTEM: 'bg-gray-100 text-gray-600',
};

/* ── Component ──────────────────────────────────────────────────── */

export default function NotificationItem({
  notification,
  onRead,
  compact = false,
}: NotificationItemProps) {
  const router = useRouter();

  const handleClick = async () => {
    // Mark as read if unread
    if (!notification.isRead) {
      try {
        await put(`/notifications/${notification.id}/read`);
        onRead?.(notification.id);
      } catch {
        // Silently fail - still navigate
      }
    }

    if (notification.linkUrl) {
      router.push(notification.linkUrl);
    }
  };

  return (
    <button
      onClick={handleClick}
      className={`
        w-full text-left flex items-start gap-3 transition-colors duration-150
        ${compact ? 'px-4 py-3' : 'px-4 py-4 sm:px-6'}
        ${notification.isRead ? 'bg-white dark:bg-night-800 hover:bg-gray-50 dark:hover:bg-night-700' : 'bg-blue-50/50 dark:bg-blue-900/20 hover:bg-blue-50 dark:hover:bg-blue-900/30'}
        ${notification.linkUrl ? 'cursor-pointer' : 'cursor-default'}
      `.trim()}
    >
      {/* Icon */}
      <div
        className={`
          flex-shrink-0 flex items-center justify-center
          rounded-full
          ${compact ? 'h-8 w-8' : 'h-10 w-10'}
          ${iconBgMap[notification.type] || 'bg-gray-100 text-gray-600'}
        `.trim()}
      >
        {iconMap[notification.type] || <FiInfo size={18} />}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p
          className={`
            text-sm leading-snug
            ${notification.isRead ? 'text-gray-700 dark:text-gray-300 font-normal' : 'text-gray-900 dark:text-gray-100 font-semibold'}
          `.trim()}
        >
          {notification.title}
        </p>
        {notification.body && (
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2">
            {notification.body}
          </p>
        )}
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
          {formatRelativeTime(notification.createdAt)}
        </p>
      </div>

      {/* Unread dot */}
      {!notification.isRead && (
        <span className="flex-shrink-0 mt-1.5">
          <span className="block h-2 w-2 rounded-full bg-blue-500" />
        </span>
      )}
    </button>
  );
}
