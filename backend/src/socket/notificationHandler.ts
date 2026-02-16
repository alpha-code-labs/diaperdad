// =============================================================================
// Socket.IO Notification Handler
// =============================================================================

import { Server } from 'socket.io';
import { AuthenticatedSocket } from '../config/socket';
import { getIO } from '../config/socket';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface NotificationPayload {
  id?: string;
  type: string;
  title: string;
  message: string;
  link?: string;
  data?: Record<string, unknown>;
  createdAt?: string | Date;
}

// ---------------------------------------------------------------------------
// Handler Setup – register per-socket listeners for notification events
// ---------------------------------------------------------------------------

export function setupNotificationHandler(
  _io: Server,
  socket: AuthenticatedSocket,
): void {
  const userId = socket.userId!;

  // Client can explicitly mark a notification as read
  socket.on('notification_read', (payload: { notificationId: string }) => {
    // This is handled on the REST side (PATCH /api/notifications/:id/read)
    // but the socket event can be used for real-time UI updates
    socket.to(`user:${userId}`).emit('notification_marked_read', {
      notificationId: payload.notificationId,
    });
  });

  // Client can request to mark all notifications as read
  socket.on('notifications_read_all', () => {
    socket.to(`user:${userId}`).emit('all_notifications_read');
  });

  console.log(`[Notifications] Handler registered for user ${userId}`);
}

// ---------------------------------------------------------------------------
// sendNotification – callable from anywhere (controllers, services, etc.)
//
// Emits a real-time notification to a specific user's personal room.
// The caller is responsible for also persisting the notification to the
// database if needed.
// ---------------------------------------------------------------------------

export function sendNotification(
  targetUserId: string,
  notification: NotificationPayload,
): void {
  try {
    const io = getIO();
    io.to(`user:${targetUserId}`).emit('notification', {
      ...notification,
      createdAt: notification.createdAt ?? new Date().toISOString(),
    });
  } catch (error) {
    // Socket.IO may not be initialised during tests or batch jobs.
    // Silently skip rather than crashing the caller.
    console.warn(
      `[Notifications] Could not send real-time notification to user ${targetUserId}:`,
      (error as Error).message,
    );
  }
}

// ---------------------------------------------------------------------------
// sendNotificationToMany – broadcast to multiple users at once
// ---------------------------------------------------------------------------

export function sendNotificationToMany(
  targetUserIds: string[],
  notification: NotificationPayload,
): void {
  try {
    const io = getIO();
    for (const uid of targetUserIds) {
      io.to(`user:${uid}`).emit('notification', {
        ...notification,
        createdAt: notification.createdAt ?? new Date().toISOString(),
      });
    }
  } catch (error) {
    console.warn(
      '[Notifications] Could not broadcast notification:',
      (error as Error).message,
    );
  }
}
