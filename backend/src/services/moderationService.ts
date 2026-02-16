// =============================================================================
// Moderation Service
// Handles reports, moderation actions, audit logs, admin stats, and user
// management for platform administrators and moderators.
// =============================================================================

import prisma from '../config/database';
import { AppError } from '../middleware/errorHandler';
import { paginate, formatPaginationMeta } from '../utils/helpers';
import { ReportStatus, ModerationActionType, Role } from '@prisma/client';
import { createNotification } from './notificationService';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface CreateReportData {
  reporterId: string;
  postId?: string;
  commentId?: string;
  targetUserId?: string;
  reason: string;
}

interface GetReportsFilters {
  status?: ReportStatus;
  page?: number;
  limit?: number;
}

interface CreateModerationActionData {
  moderatorId: string;
  targetUserId: string;
  action: ModerationActionType;
  reason: string;
}

interface GetUsersFilters {
  search?: string;
  role?: Role;
  page?: number;
  limit?: number;
}

// ---------------------------------------------------------------------------
// Reports
// ---------------------------------------------------------------------------

/**
 * Create a new report against a post, comment, or user.
 * At least one of postId, commentId, or targetUserId must be provided.
 */
export async function createReport(data: CreateReportData) {
  const { reporterId, postId, commentId, targetUserId, reason } = data;

  // Validate that at least one target is provided
  if (!postId && !commentId && !targetUserId) {
    throw new AppError(
      'A report must target at least one of: post, comment, or user',
      400,
    );
  }

  if (!reason || reason.trim().length === 0) {
    throw new AppError('Report reason is required', 400);
  }

  // Verify the reported content/user exists
  if (postId) {
    const post = await prisma.post.findUnique({ where: { id: postId }, select: { id: true } });
    if (!post) throw new AppError('Reported post not found', 404);
  }

  if (commentId) {
    const comment = await prisma.comment.findUnique({ where: { id: commentId }, select: { id: true } });
    if (!comment) throw new AppError('Reported comment not found', 404);
  }

  if (targetUserId) {
    const user = await prisma.user.findUnique({ where: { id: targetUserId }, select: { id: true } });
    if (!user) throw new AppError('Reported user not found', 404);
  }

  const report = await prisma.report.create({
    data: {
      reporterId,
      postId: postId ?? null,
      commentId: commentId ?? null,
      targetUserId: targetUserId ?? null,
      reason: reason.trim(),
    },
    include: {
      reporter: {
        select: {
          id: true,
          displayName: true,
        },
      },
    },
  });

  // Notify all admins about the new report
  try {
    const admins = await prisma.user.findMany({
      where: { role: 'ADMIN' },
      select: { id: true },
    });
    await Promise.all(
      admins.map((admin) =>
        createNotification({
          userId: admin.id,
          type: 'MODERATION',
          title: 'New user report',
          body: `A user has been reported for: ${reason.trim()}`,
          linkUrl: '/admin/reported-users',
        }),
      ),
    );
  } catch (e) { console.error('[Notification]', e); }

  return report;
}

/**
 * Get reports with optional status filter, paginated.
 * Ordered by createdAt descending (newest first).
 */
export async function getReports(filters: GetReportsFilters) {
  const { status, page = 1, limit = 20 } = filters;
  const { skip, take } = paginate(page, limit);

  const where: Record<string, unknown> = {};
  if (status) {
    where.status = status;
  }

  const [reports, total] = await Promise.all([
    prisma.report.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
      include: {
        reporter: {
          select: {
            id: true,
            displayName: true,
            avatarUrl: true,
          },
        },
        post: {
          select: {
            id: true,
            title: true,
            body: true,
            authorId: true,
          },
        },
        comment: {
          select: {
            id: true,
            body: true,
            authorId: true,
          },
        },
        targetUser: {
          select: {
            id: true,
            displayName: true,
            email: true,
          },
        },
        resolvedBy: {
          select: {
            id: true,
            displayName: true,
          },
        },
      },
    }),
    prisma.report.count({ where }),
  ]);

  return {
    data: reports,
    pagination: formatPaginationMeta(total, page, limit),
  };
}

/**
 * Resolve (or dismiss) a report.
 * Updates the status, resolvedBy, and resolvedAt fields.
 */
export async function resolveReport(
  reportId: string,
  resolvedById: string,
  status: ReportStatus,
  note?: string,
) {
  const report = await prisma.report.findUnique({ where: { id: reportId } });
  if (!report) {
    throw new AppError('Report not found', 404);
  }

  if (report.status !== 'PENDING' && report.status !== 'REVIEWED') {
    throw new AppError('This report has already been resolved or dismissed', 400);
  }

  // Validate the status transition
  const validStatuses: ReportStatus[] = ['REVIEWED', 'RESOLVED', 'DISMISSED'];
  if (!validStatuses.includes(status)) {
    throw new AppError(
      `Invalid status. Must be one of: ${validStatuses.join(', ')}`,
      400,
    );
  }

  const updatedReport = await prisma.report.update({
    where: { id: reportId },
    data: {
      status,
      resolvedById,
      resolvedAt: new Date(),
      // If a note is provided, append it to the reason
      ...(note ? { reason: `${report.reason}\n\n--- Moderator Note ---\n${note}` } : {}),
    },
    include: {
      reporter: {
        select: {
          id: true,
          displayName: true,
        },
      },
      resolvedBy: {
        select: {
          id: true,
          displayName: true,
        },
      },
    },
  });

  return updatedReport;
}

// ---------------------------------------------------------------------------
// Moderation Actions
// ---------------------------------------------------------------------------

/**
 * Create a moderation action (warn, suspend, ban, or content removal).
 * If the action is BAN or SUSPEND, the target user's role is updated
 * accordingly (we don't have a suspended/banned field, so we log it).
 */
export async function createModerationAction(data: CreateModerationActionData) {
  const { moderatorId, targetUserId, action, reason } = data;

  // Verify the target user exists
  const targetUser = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { id: true, role: true, displayName: true },
  });

  if (!targetUser) {
    throw new AppError('Target user not found', 404);
  }

  // Prevent moderating other admins
  if (targetUser.role === 'ADMIN') {
    throw new AppError('Cannot perform moderation actions on admin users', 403);
  }

  // Create the moderation action record
  const moderationAction = await prisma.moderationAction.create({
    data: {
      moderatorId,
      targetUserId,
      action,
      reason,
    },
    include: {
      moderator: {
        select: {
          id: true,
          displayName: true,
        },
      },
      targetUser: {
        select: {
          id: true,
          displayName: true,
          email: true,
        },
      },
    },
  });

  // Create an audit log entry for the action
  await createAuditLog(moderatorId, `MODERATION_${action}`, {
    targetUserId,
    targetUserName: targetUser.displayName,
    reason,
  });

  return moderationAction;
}

// ---------------------------------------------------------------------------
// Audit Log
// ---------------------------------------------------------------------------

/**
 * Get audit log entries, ordered by newest first, paginated.
 */
export async function getAuditLog(page: number = 1, limit: number = 50) {
  const { skip, take } = paginate(page, limit);

  const [entries, total] = await Promise.all([
    prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      skip,
      take,
      include: {
        user: {
          select: {
            id: true,
            displayName: true,
            role: true,
          },
        },
      },
    }),
    prisma.auditLog.count(),
  ]);

  return {
    data: entries,
    pagination: formatPaginationMeta(total, page, limit),
  };
}

/**
 * Create an audit log entry.
 */
export async function createAuditLog(
  userId: string,
  action: string,
  details?: Record<string, unknown>,
) {
  const entry = await prisma.auditLog.create({
    data: {
      userId,
      action,
      details: (details ?? undefined) as any,
    },
  });

  return entry;
}

// ---------------------------------------------------------------------------
// Admin Stats
// ---------------------------------------------------------------------------

/**
 * Return aggregate counts for the admin dashboard.
 */
export async function getAdminStats() {
  const [
    usersCount,
    postsCount,
    groupsCount,
    articlesCount,
    reviewsCount,
    pendingReportsCount,
    eventsCount,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.post.count(),
    prisma.group.count(),
    prisma.article.count(),
    prisma.review.count(),
    prisma.report.count({ where: { status: 'PENDING' } }),
    prisma.event.count(),
  ]);

  return {
    users: usersCount,
    posts: postsCount,
    groups: groupsCount,
    articles: articlesCount,
    reviews: reviewsCount,
    pendingReports: pendingReportsCount,
    events: eventsCount,
  };
}

// ---------------------------------------------------------------------------
// Dashboard Metrics
// ---------------------------------------------------------------------------

/**
 * Get dashboard metrics for the admin panel.
 *
 * "Active groups (30d)" signals used:
 *   1. Post created in a group         (Post.groupId + Post.createdAt)
 *   2. Member joined a group           (GroupMembership.joinedAt)
 *   3. Announcement posted in a group  (GroupAnnouncement.createdAt)
 *   4. Event created under a group     (Event.groupId + Event.createdAt)
 */
export async function getDashboardMetrics() {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [
    totalUsers,
    totalGroups,
    totalArticles,
    upcomingEvents,
    reviews30d,
    // Active-group signals (distinct groupIds from 4 sources)
    postGroups,
    membershipGroups,
    announcementGroups,
    eventGroups,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.group.count(),
    prisma.article.count(),
    prisma.event.count({ where: { startDate: { gt: new Date() } } }),
    prisma.review.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),

    // 1. Groups with new posts in last 30 days
    prisma.post.findMany({
      where: { groupId: { not: null }, createdAt: { gte: thirtyDaysAgo } },
      select: { groupId: true },
      distinct: ['groupId'],
    }),
    // 2. Groups with new members in last 30 days
    prisma.groupMembership.findMany({
      where: { joinedAt: { gte: thirtyDaysAgo } },
      select: { groupId: true },
      distinct: ['groupId'],
    }),
    // 3. Groups with new announcements in last 30 days
    prisma.groupAnnouncement.findMany({
      where: { createdAt: { gte: thirtyDaysAgo } },
      select: { groupId: true },
      distinct: ['groupId'],
    }),
    // 4. Groups with new events in last 30 days
    prisma.event.findMany({
      where: { groupId: { not: null }, createdAt: { gte: thirtyDaysAgo } },
      select: { groupId: true },
      distinct: ['groupId'],
    }),
  ]);

  // Union all distinct groupIds
  const activeGroupIds = new Set<string>();
  for (const r of postGroups) if (r.groupId) activeGroupIds.add(r.groupId);
  for (const r of membershipGroups) activeGroupIds.add(r.groupId);
  for (const r of announcementGroups) activeGroupIds.add(r.groupId);
  for (const r of eventGroups) if (r.groupId) activeGroupIds.add(r.groupId);

  return {
    totalUsers,
    totalGroups,
    activeGroups30d: activeGroupIds.size,
    totalArticles,
    upcomingEvents,
    reviews30d,
  };
}

// ---------------------------------------------------------------------------
// User Management
// ---------------------------------------------------------------------------

/**
 * Get users for admin management panel.
 * Supports search by name/email and filtering by role.
 */
export async function getUsers(filters: GetUsersFilters) {
  const { search, role, page = 1, limit = 20 } = filters;
  const { skip, take } = paginate(page, limit);

  const where: Record<string, unknown> = {};

  if (role) {
    where.role = role;
  }

  if (search) {
    where.OR = [
      { displayName: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
      select: {
        id: true,
        email: true,
        displayName: true,
        avatarUrl: true,
        role: true,
        dadType: true,
        city: true,
        createdAt: true,
        _count: {
          select: {
            posts: true,
            comments: true,
          },
        },
      },
    }),
    prisma.user.count({ where }),
  ]);

  return {
    data: users,
    pagination: formatPaginationMeta(total, page, limit),
  };
}

/**
 * Update a user's role.
 * Creates an audit log entry for the change.
 */
export async function updateUserRole(
  userId: string,
  role: Role,
  adminId: string,
) {
  // Verify the target user exists
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, displayName: true },
  });

  if (!user) {
    throw new AppError('User not found', 404);
  }

  // Prevent changing own role
  if (userId === adminId) {
    throw new AppError('You cannot change your own role', 400);
  }

  // Validate role value
  const validRoles: Role[] = ['ADMIN', 'MODERATOR', 'AUTHOR', 'MEMBER'];
  if (!validRoles.includes(role)) {
    throw new AppError(
      `Invalid role. Must be one of: ${validRoles.join(', ')}`,
      400,
    );
  }

  const previousRole = user.role;

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: { role },
    select: {
      id: true,
      email: true,
      displayName: true,
      role: true,
    },
  });

  // Audit log
  await createAuditLog(adminId, 'USER_ROLE_CHANGE', {
    targetUserId: userId,
    targetUserName: user.displayName,
    previousRole,
    newRole: role,
  });

  return updatedUser;
}

// ---------------------------------------------------------------------------
// Get aggregated reported-users data (admin only)
// ---------------------------------------------------------------------------

export async function getReportedUsers() {
  const reports = await prisma.report.findMany({
    where: { targetUserId: { not: null } },
    select: {
      reason: true,
      createdAt: true,
      reporterId: true,
      reporter: { select: { id: true, displayName: true } },
      targetUserId: true,
      targetUser: { select: { id: true, displayName: true, email: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  // Group by targetUserId
  const grouped = new Map<
    string,
    {
      targetUser: { id: string; displayName: string; email: string };
      reporterMap: Map<string, { id: string; displayName: string }>;
      reasonCounts: Map<string, number>;
      lastReportedAt: Date;
    }
  >();

  for (const r of reports) {
    if (!r.targetUserId || !r.targetUser) continue;

    let entry = grouped.get(r.targetUserId);
    if (!entry) {
      entry = {
        targetUser: r.targetUser,
        reporterMap: new Map(),
        reasonCounts: new Map(),
        lastReportedAt: r.createdAt,
      };
      grouped.set(r.targetUserId, entry);
    }

    // Distinct reporters
    entry.reporterMap.set(r.reporterId, r.reporter);

    // Reason counts — use the first segment before " — " to aggregate dropdown values
    const reasonKey = r.reason.split(' — ')[0] ?? r.reason;
    entry.reasonCounts.set(reasonKey, (entry.reasonCounts.get(reasonKey) ?? 0) + 1);

    // Track latest date
    if (r.createdAt > entry.lastReportedAt) {
      entry.lastReportedAt = r.createdAt;
    }
  }

  // Build result array, sorted by distinct reporter count DESC then date DESC
  const result = Array.from(grouped.values())
    .map((e) => ({
      reportedUser: e.targetUser,
      reportCount: e.reporterMap.size,
      reporters: Array.from(e.reporterMap.values()),
      reasonCounts: Object.fromEntries(e.reasonCounts),
      lastReportedAt: e.lastReportedAt,
    }))
    .sort((a, b) => {
      if (b.reportCount !== a.reportCount) return b.reportCount - a.reportCount;
      return b.lastReportedAt.getTime() - a.lastReportedAt.getTime();
    });

  return result;
}
