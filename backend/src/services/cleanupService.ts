// =============================================================================
// Cleanup Service
// Admin-only list & hard-delete for all entity types.
// =============================================================================

import { Prisma } from '@prisma/client';
type TransactionClient = Prisma.TransactionClient;
import prisma from '../config/database';
import { AppError } from '../middleware/errorHandler';
import { paginate, formatPaginationMeta } from '../utils/helpers';
import { deleteAccount } from './userService';

// ---------------------------------------------------------------------------
// Forums (ForumCategory)
// ---------------------------------------------------------------------------

export async function listForums(page = 1, limit = 20) {
  const { skip, take } = paginate(page, limit);

  const [items, total] = await Promise.all([
    prisma.forumCategory.findMany({
      skip,
      take,
      orderBy: { sortOrder: 'asc' },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        _count: { select: { posts: true } },
      },
    }),
    prisma.forumCategory.count(),
  ]);

  return { items, pagination: formatPaginationMeta(total, page, limit) };
}

export async function deleteForum(id: string) {
  const category = await prisma.forumCategory.findUnique({ where: { id } });
  if (!category) throw new AppError('Forum category not found', 404);

  await prisma.$transaction([
    // Detach posts from this category (keep the posts, just unlink)
    prisma.post.updateMany({ where: { categoryId: id }, data: { categoryId: null } }),
    prisma.forumCategory.delete({ where: { id } }),
  ]);
}

// ---------------------------------------------------------------------------
// Groups
// ---------------------------------------------------------------------------

export async function listGroups(page = 1, limit = 20) {
  const { skip, take } = paginate(page, limit);

  const [items, total] = await Promise.all([
    prisma.group.findMany({
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        createdAt: true,
        owner: { select: { displayName: true } },
      },
    }),
    prisma.group.count(),
  ]);

  return { items, pagination: formatPaginationMeta(total, page, limit) };
}

export async function deleteGroup(id: string) {
  const group = await prisma.group.findUnique({ where: { id } });
  if (!group) throw new AppError('Group not found', 404);

  await prisma.$transaction([
    prisma.groupInvite.deleteMany({ where: { groupId: id } }),
    prisma.groupAnnouncement.deleteMany({ where: { groupId: id } }),
    prisma.groupMembership.deleteMany({ where: { groupId: id } }),
    prisma.post.updateMany({ where: { groupId: id }, data: { groupId: null } }),
    prisma.event.updateMany({ where: { groupId: id }, data: { groupId: null } }),
    prisma.group.delete({ where: { id } }),
  ]);
}

// ---------------------------------------------------------------------------
// Articles
// ---------------------------------------------------------------------------

export async function listArticles(page = 1, limit = 20) {
  const { skip, take } = paginate(page, limit);

  const [items, total] = await Promise.all([
    prisma.article.findMany({
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        createdAt: true,
        author: { select: { displayName: true } },
      },
    }),
    prisma.article.count(),
  ]);

  return { items, pagination: formatPaginationMeta(total, page, limit) };
}

export async function deleteArticle(id: string) {
  const article = await prisma.article.findUnique({ where: { id } });
  if (!article) throw new AppError('Article not found', 404);

  await prisma.$transaction(async (tx: TransactionClient) => {
    const commentIds = (
      await tx.comment.findMany({ where: { articleId: id }, select: { id: true } })
    ).map((c: { id: string }) => c.id);

    if (commentIds.length > 0) {
      await tx.vote.deleteMany({ where: { commentId: { in: commentIds } } });
      await tx.report.deleteMany({ where: { commentId: { in: commentIds } } });
      await tx.comment.deleteMany({ where: { articleId: id, parentId: { not: null } } });
      await tx.comment.deleteMany({ where: { articleId: id } });
    }

    await tx.article.delete({ where: { id } });
  });
}

// ---------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------

export async function listEvents(page = 1, limit = 20) {
  const { skip, take } = paginate(page, limit);

  const [items, total] = await Promise.all([
    prisma.event.findMany({
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        startDate: true,
        createdAt: true,
        creator: { select: { displayName: true } },
      },
    }),
    prisma.event.count(),
  ]);

  return { items, pagination: formatPaginationMeta(total, page, limit) };
}

export async function deleteEvent(id: string) {
  const event = await prisma.event.findUnique({ where: { id } });
  if (!event) throw new AppError('Event not found', 404);

  await prisma.$transaction([
    prisma.eventRegistration.deleteMany({ where: { eventId: id } }),
    prisma.event.delete({ where: { id } }),
  ]);
}

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

export async function listUsers(page = 1, limit = 20) {
  const { skip, take } = paginate(page, limit);

  const [items, total] = await Promise.all([
    prisma.user.findMany({
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        displayName: true,
        email: true,
        role: true,
        createdAt: true,
      },
    }),
    prisma.user.count(),
  ]);

  return { items, pagination: formatPaginationMeta(total, page, limit) };
}

export async function checkUserOwnership(id: string) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new AppError('User not found', 404);

  const [groupCount, inviteCount] = await Promise.all([
    prisma.group.count({ where: { ownerId: id } }),
    prisma.groupInvite.count({ where: { createdBy: id } }),
  ]);

  return { ownsGroups: groupCount > 0, hasInvites: inviteCount > 0 };
}

export async function deleteUser(id: string) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new AppError('User not found', 404);

  await deleteAccount(id);
}

// ---------------------------------------------------------------------------
// Reviews
// ---------------------------------------------------------------------------

export async function listReviews(page = 1, limit = 20) {
  const { skip, take } = paginate(page, limit);

  const [items, total] = await Promise.all([
    prisma.review.findMany({
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        productName: true,
        createdAt: true,
        author: { select: { displayName: true } },
      },
    }),
    prisma.review.count(),
  ]);

  return { items, pagination: formatPaginationMeta(total, page, limit) };
}

export async function deleteReview(id: string) {
  const review = await prisma.review.findUnique({ where: { id } });
  if (!review) throw new AppError('Review not found', 404);

  await prisma.review.delete({ where: { id } });
}
