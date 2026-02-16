// =============================================================================
// User Service
// Profile management, settings, account deletion, and bookmarks.
// =============================================================================

import { Prisma } from '@prisma/client';
import prisma from '../config/database';
import { AppError } from '../middleware/errorHandler';
import { paginate } from '../utils/helpers';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface UpdateProfileData {
  displayName?: string;
  bio?: string;
  avatarUrl?: string;
  avatarType?: 'UPLOAD' | 'SVG' | 'GOOGLE' | 'INITIAL';
  avatarSvgKey?: string | null;
  dadType?: 'NEW_DAD' | 'EXPERIENCED_DAD' | 'SINGLE_DAD' | 'STAY_AT_HOME_DAD' | 'WORKING_DAD' | 'EXPECTING';
  city?: string;
  childAgeBracket?: string;
}

interface UpdateSettingsData {
  emailNotifications?: boolean;
  isAnonymous?: boolean;
  isProfilePublic?: boolean;
}

// ---------------------------------------------------------------------------
// User-safe select (excludes password & refresh token)
// ---------------------------------------------------------------------------

const USER_PUBLIC_SELECT = {
  id: true,
  email: true,
  phone: true,
  displayName: true,
  bio: true,
  avatarUrl: true,
  avatarType: true,
  avatarSvgKey: true,
  dadType: true,
  city: true,
  childAgeBracket: true,
  role: true,
  isAnonymous: true,
  isProfilePublic: true,
  emailNotifications: true,
  createdAt: true,
  updatedAt: true,
} as const;

// ---------------------------------------------------------------------------
// Service Functions
// ---------------------------------------------------------------------------

/**
 * Retrieve a user by ID (public fields only).
 * If the user's profile is private, return only minimal info.
 */
export async function getUserById(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: USER_PUBLIC_SELECT,
  });

  if (!user) {
    throw new AppError('User not found', 404);
  }

  if (!user.isProfilePublic) {
    return {
      id: user.id,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      avatarType: user.avatarType,
      avatarSvgKey: user.avatarSvgKey,
      isProfilePublic: false,
    };
  }

  return user;
}

/**
 * Update the user's profile fields.
 */
export async function updateProfile(userId: string, data: UpdateProfileData) {
  // Ensure user exists
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError('User not found', 404);
  }

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: {
      displayName: data.displayName,
      bio: data.bio,
      avatarUrl: data.avatarUrl,
      avatarType: data.avatarType,
      avatarSvgKey: data.avatarSvgKey,
      dadType: data.dadType,
      city: data.city,
      childAgeBracket: data.childAgeBracket,
    },
    select: USER_PUBLIC_SELECT,
  });

  return updatedUser;
}

/**
 * Update notification / anonymity settings.
 */
export async function updateSettings(userId: string, data: UpdateSettingsData) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError('User not found', 404);
  }

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: {
      emailNotifications: data.emailNotifications,
      isAnonymous: data.isAnonymous,
      isProfilePublic: data.isProfilePublic,
    },
    select: USER_PUBLIC_SELECT,
  });

  return updatedUser;
}

/**
 * Update profile visibility setting only.
 */
export async function updateProfileVisibility(userId: string, isProfilePublic: boolean) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError('User not found', 404);
  }

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: { isProfilePublic },
    select: USER_PUBLIC_SELECT,
  });

  return updatedUser;
}

/**
 * Permanently delete a user account and all cascaded data.
 */
export async function deleteAccount(userId: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError('User not found', 404);
  }

  // Delete in order to respect foreign-key constraints.
  // Every FK chain must be fully unwound before the parent row is removed.
  await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    // ── 1. Simple user-owned rows (no child FKs) ──────────────────
    await tx.vote.deleteMany({ where: { userId } });
    await tx.bookmark.deleteMany({ where: { userId } });
    await tx.notification.deleteMany({ where: { userId } });
    await tx.eventRegistration.deleteMany({ where: { userId } });
    await tx.auditLog.deleteMany({ where: { userId } });
    await tx.featureRequest.deleteMany({ where: { userId } });

    // ── 2. Messaging ──────────────────────────────────────────────
    await tx.message.deleteMany({ where: { senderId: userId } });
    await tx.conversationParticipant.deleteMany({ where: { userId } });

    // ── 3. Group memberships (user as member, not owner) ──────────
    await tx.groupMembership.deleteMany({ where: { userId } });

    // ── 4. Comments authored by user ──────────────────────────────
    // Before deleting, clean up everything that references these comments
    const userCommentIds = (
      await tx.comment.findMany({ where: { authorId: userId }, select: { id: true } })
    ).map((c: { id: string }) => c.id);

    if (userCommentIds.length > 0) {
      // Remove votes & reports ON these comments (by other users)
      await tx.vote.deleteMany({ where: { commentId: { in: userCommentIds } } });
      await tx.report.deleteMany({ where: { commentId: { in: userCommentIds } } });
      // Detach replies by other users that point to these comments
      await tx.comment.updateMany({
        where: { parentId: { in: userCommentIds }, authorId: { not: userId } },
        data: { parentId: null },
      });
    }
    // Now safe to delete (replies first, then top-level)
    await tx.comment.deleteMany({ where: { authorId: userId, parentId: { not: null } } });
    await tx.comment.deleteMany({ where: { authorId: userId } });

    // ── 5. Posts authored by user ─────────────────────────────────
    const userPostIds = (
      await tx.post.findMany({ where: { authorId: userId }, select: { id: true } })
    ).map((p: { id: string }) => p.id);

    if (userPostIds.length > 0) {
      // Clean up comments on these posts (and their votes/reports)
      const postCommentIds = (
        await tx.comment.findMany({ where: { postId: { in: userPostIds } }, select: { id: true } })
      ).map((c: { id: string }) => c.id);

      if (postCommentIds.length > 0) {
        await tx.vote.deleteMany({ where: { commentId: { in: postCommentIds } } });
        await tx.report.deleteMany({ where: { commentId: { in: postCommentIds } } });
      }
      await tx.comment.deleteMany({ where: { postId: { in: userPostIds } } });
      await tx.vote.deleteMany({ where: { postId: { in: userPostIds } } });
      await tx.bookmark.deleteMany({ where: { postId: { in: userPostIds } } });
      await tx.report.deleteMany({ where: { postId: { in: userPostIds } } });
    }
    await tx.post.deleteMany({ where: { authorId: userId } });

    // ── 6. Articles authored by user ──────────────────────────────
    const userArticleIds = (
      await tx.article.findMany({ where: { authorId: userId }, select: { id: true } })
    ).map((a: { id: string }) => a.id);

    if (userArticleIds.length > 0) {
      const articleCommentIds = (
        await tx.comment.findMany({ where: { articleId: { in: userArticleIds } }, select: { id: true } })
      ).map((c: { id: string }) => c.id);

      if (articleCommentIds.length > 0) {
        await tx.vote.deleteMany({ where: { commentId: { in: articleCommentIds } } });
        await tx.report.deleteMany({ where: { commentId: { in: articleCommentIds } } });
      }
      await tx.comment.deleteMany({ where: { articleId: { in: userArticleIds } } });
    }
    await tx.article.deleteMany({ where: { authorId: userId } });

    // ── 7. Reviews ────────────────────────────────────────────────
    await tx.review.deleteMany({ where: { authorId: userId } });

    // ── 8. Reports & moderation ───────────────────────────────────
    await tx.report.deleteMany({
      where: { OR: [{ reporterId: userId }, { targetUserId: userId }, { resolvedById: userId }] },
    });
    await tx.moderationAction.deleteMany({
      where: { OR: [{ moderatorId: userId }, { targetUserId: userId }] },
    });

    // ── 9. Events created by user ─────────────────────────────────
    const userEventIds = (
      await tx.event.findMany({ where: { createdBy: userId }, select: { id: true } })
    ).map((e: { id: string }) => e.id);

    if (userEventIds.length > 0) {
      await tx.eventRegistration.deleteMany({ where: { eventId: { in: userEventIds } } });
    }
    await tx.event.deleteMany({ where: { createdBy: userId } });

    // ── 10. Group invites created by user ─────────────────────────
    await tx.groupInvite.deleteMany({ where: { createdBy: userId } });

    // ── 11. Owned groups (full cascade) ───────────────────────────
    const ownedGroupIds = (
      await tx.group.findMany({ where: { ownerId: userId }, select: { id: true } })
    ).map((g: { id: string }) => g.id);

    if (ownedGroupIds.length > 0) {
      await tx.groupInvite.deleteMany({ where: { groupId: { in: ownedGroupIds } } });
      await tx.groupAnnouncement.deleteMany({ where: { groupId: { in: ownedGroupIds } } });
      await tx.groupMembership.deleteMany({ where: { groupId: { in: ownedGroupIds } } });
      await tx.post.updateMany({ where: { groupId: { in: ownedGroupIds } }, data: { groupId: null } });
      await tx.event.updateMany({ where: { groupId: { in: ownedGroupIds } }, data: { groupId: null } });
      await tx.group.deleteMany({ where: { id: { in: ownedGroupIds } } });
    }

    // ── 12. Delete the user (UserStats cascade-deletes via schema) ─
    await tx.user.delete({ where: { id: userId } });
  });
}

/**
 * Get the groups the user is a member of.
 */
export async function getUserGroups(userId: string) {
  const memberships = await prisma.groupMembership.findMany({
    where: { userId },
    orderBy: { joinedAt: 'desc' },
    include: {
      group: {
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          imageUrl: true,
          memberCount: true,
        },
      },
    },
  });

  return memberships.map((m) => m.group);
}

/**
 * Dashboard feed: Groups (owned → member-of), Events (created → registered-for), Articles (latest).
 * Each section capped at 2 items. Groups and events only show user-relevant data.
 */
export async function getDashboardFeed(userId: string) {
  const LIMIT = 2;

  const groupSelect = {
    id: true,
    name: true,
    slug: true,
    description: true,
    imageUrl: true,
    memberCount: true,
  };

  // Groups: prefer owned by user, fallback to groups user is a member of
  let groups = await prisma.group.findMany({
    where: { ownerId: userId },
    orderBy: { createdAt: 'desc' },
    take: LIMIT,
    select: groupSelect,
  });
  if (groups.length === 0) {
    groups = await prisma.group.findMany({
      where: { memberships: { some: { userId } } },
      orderBy: { createdAt: 'desc' },
      take: LIMIT,
      select: groupSelect,
    });
  }

  const eventInclude = {
    creator: { select: { id: true, displayName: true, avatarUrl: true } },
    group: { select: { id: true, name: true, slug: true } },
    _count: { select: { registrations: true } },
  };

  // Events: prefer created by user, fallback to events user is registered for
  let events = await prisma.event.findMany({
    where: { createdBy: userId },
    orderBy: { createdAt: 'desc' },
    take: LIMIT,
    include: eventInclude,
  });
  if (events.length === 0) {
    events = await prisma.event.findMany({
      where: { registrations: { some: { userId } } },
      orderBy: { createdAt: 'desc' },
      take: LIMIT,
      include: eventInclude,
    });
  }

  // Articles: latest 2 published by anyone
  const articles = await prisma.article.findMany({
    where: { publishedAt: { not: null } },
    orderBy: { publishedAt: 'desc' },
    take: LIMIT,
    include: {
      author: { select: { id: true, displayName: true, avatarUrl: true } },
      category: { select: { id: true, name: true, slug: true } },
      _count: { select: { comments: true } },
    },
  });

  return { groups, events, articles };
}

/**
 * Get groups where the user is owner OR has membership role ADMIN.
 * Used for event creation eligibility and populating the group selector.
 */
export async function getUserAdminGroups(userId: string) {
  const memberships = await prisma.groupMembership.findMany({
    where: { userId, role: 'ADMIN' },
    include: {
      group: {
        select: { id: true, name: true },
      },
    },
  });

  const ownedGroups = await prisma.group.findMany({
    where: { ownerId: userId },
    select: { id: true, name: true },
  });

  // Deduplicate (owners are always ADMIN members)
  const groupMap = new Map<string, { id: string; name: string }>();
  for (const g of ownedGroups) groupMap.set(g.id, g);
  for (const m of memberships) groupMap.set(m.group.id, m.group);

  return Array.from(groupMap.values());
}

/**
 * Get a paginated list of the user's bookmarked posts.
 */
export async function getUserBookmarks(userId: string, page: number = 1, limit: number = 20) {
  const { skip, take } = paginate(page, limit);

  const [bookmarks, total] = await Promise.all([
    prisma.bookmark.findMany({
      where: { userId },
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        post: {
          include: {
            author: { select: { id: true, displayName: true, avatarUrl: true } },
            category: { select: { id: true, name: true, slug: true } },
            group: { select: { id: true, name: true, slug: true } },
            _count: { select: { comments: true } },
          },
        },
      },
    }),
    prisma.bookmark.count({ where: { userId } }),
  ]);

  return {
    data: bookmarks,
    meta: {
      page,
      limit: take,
      total,
      totalPages: Math.ceil(total / take),
    },
  };
}
