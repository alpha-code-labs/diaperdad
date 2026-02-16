// =============================================================================
// Notification Service
// Handles in-app notifications with real-time delivery via Socket.IO.
// =============================================================================

import prisma from '../config/database';
import { AppError } from '../middleware/errorHandler';
import { paginate, formatPaginationMeta } from '../utils/helpers';
import { getIO } from '../config/socket';
import { NotificationType } from '@prisma/client';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface CreateNotificationData {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  linkUrl?: string;
}

// ---------------------------------------------------------------------------
// Service Functions
// ---------------------------------------------------------------------------

/**
 * Create a notification in the database and emit it in real-time via
 * Socket.IO to the user's personal room (if they are connected).
 */
export async function createNotification(data: CreateNotificationData) {
  const { userId, type, title, body, linkUrl } = data;

  const notification = await prisma.notification.create({
    data: {
      userId,
      type,
      title,
      body,
      linkUrl: linkUrl ?? null,
    },
  });

  // Attempt real-time delivery via Socket.IO
  // Wrapped in try/catch so notification creation still succeeds even if
  // Socket.IO is not initialized (e.g., during tests or background jobs).
  try {
    const io = getIO();
    io.to(`user:${userId}`).emit('notification:new', notification);
  } catch {
    // Socket.IO not available; notification is still persisted in DB
  }

  return notification;
}

/**
 * Delete notifications older than 7 days for a user (retention policy).
 */
async function deleteOldNotifications(userId: string) {
  const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  await prisma.notification.deleteMany({
    where: { userId, createdAt: { lt: cutoff } },
  });
}

/**
 * Get a user's notifications, ordered by newest first, paginated.
 * Optionally filter to unread only.
 */
export async function getNotifications(
  userId: string,
  page: number = 1,
  limit: number = 20,
  unreadOnly: boolean = false,
) {
  // Enforce 7-day retention
  await deleteOldNotifications(userId);

  const { skip, take } = paginate(page, limit);

  const where = {
    userId,
    ...(unreadOnly ? { isRead: false } : {}),
  };

  const [notifications, total] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    }),
    prisma.notification.count({ where }),
  ]);

  return {
    data: notifications,
    pagination: formatPaginationMeta(total, page, limit),
  };
}

/**
 * Mark a single notification as read.
 * Verifies that the notification belongs to the requesting user.
 */
export async function markAsRead(notificationId: string, userId: string) {
  const notification = await prisma.notification.findUnique({
    where: { id: notificationId },
  });

  if (!notification) {
    throw new AppError('Notification not found', 404);
  }

  if (notification.userId !== userId) {
    throw new AppError('You do not have permission to modify this notification', 403);
  }

  const updated = await prisma.notification.update({
    where: { id: notificationId },
    data: { isRead: true },
  });

  return updated;
}

/**
 * Mark all of a user's notifications as read.
 */
export async function markAllAsRead(userId: string) {
  const result = await prisma.notification.updateMany({
    where: {
      userId,
      isRead: false,
    },
    data: { isRead: true },
  });

  return { markedAsRead: result.count };
}

/**
 * Get the count of unread notifications for a user.
 */
export async function getUnreadCount(userId: string) {
  // Enforce 7-day retention
  await deleteOldNotifications(userId);

  const count = await prisma.notification.count({
    where: {
      userId,
      isRead: false,
    },
  });

  return { count };
}
