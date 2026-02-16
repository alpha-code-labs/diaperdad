import prisma from '../config/database';
import { AppError } from '../middleware/errorHandler';
import { createNotification } from './notificationService';

/**
 * Create a new feature request.
 */
export async function createFeatureRequest(
  userId: string,
  userDisplayName: string,
  content: string,
) {
  if (!content || !content.trim()) {
    throw new AppError('Feature request content is required', 400);
  }

  const wordCount = content.trim().split(/\s+/).length;
  if (wordCount > 500) {
    throw new AppError('Feature request must not exceed 500 words', 400);
  }

  const featureRequest = await prisma.featureRequest.create({
    data: {
      userId,
      userDisplayName,
      content: content.trim(),
    },
  });

  // Notify all platform admins
  try {
    const admins = await prisma.user.findMany({
      where: { role: 'ADMIN' },
      select: { id: true },
    });
    const snippet = content.trim().substring(0, 100) + (content.trim().length > 100 ? '...' : '');
    await Promise.all(
      admins.map((admin) =>
        createNotification({
          userId: admin.id,
          type: 'SYSTEM',
          title: 'New feature request',
          body: `${userDisplayName} submitted: "${snippet}"`,
          linkUrl: '/admin/feature-requests',
        }),
      ),
    );
  } catch (e) {
    console.error('[Notification]', e);
  }

  return featureRequest;
}

/**
 * Get all unread feature requests (admin), sorted newest first.
 */
export async function getUnreadFeatureRequests() {
  return prisma.featureRequest.findMany({
    where: { isRead: false },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      userId: true,
      userDisplayName: true,
      content: true,
      createdAt: true,
    },
  });
}

/**
 * Get a single feature request by ID (admin).
 */
export async function getFeatureRequestById(id: string) {
  const fr = await prisma.featureRequest.findUnique({ where: { id } });
  if (!fr) {
    throw new AppError('Feature request not found', 404);
  }
  return fr;
}

/**
 * Mark a feature request as read (admin).
 */
export async function markFeatureRequestAsRead(id: string) {
  const fr = await prisma.featureRequest.findUnique({ where: { id } });
  if (!fr) {
    throw new AppError('Feature request not found', 404);
  }
  return prisma.featureRequest.update({
    where: { id },
    data: { isRead: true },
  });
}
