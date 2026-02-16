import prisma from '../config/database';
import { createNotification } from './notificationService';

// ─────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────

const POINTS = {
  CREATE_POST: 5,
  CREATE_COMMENT: 2,
  RECEIVE_UPVOTE: 1,
  CREATE_GROUP: 10,
  JOIN_GROUP: 3,
  CREATE_EVENT: 8,
  RSVP_EVENT: 3,
  CREATE_REVIEW: 6,
  REVIEW_BOOKMARKED: 2,
  AFFILIATE_CLICK: 1,
} as const;

const DAILY_CAPS = {
  UPVOTE_POINTS: 20,
  AFFILIATE_CLICK_POINTS: 10,
} as const;

/** Lower priority = rarer = pinned first. */
const BADGE_DEFINITIONS = [
  { key: 'trusted', label: 'Trusted', priority: 1 },
  { key: 'community_builder', label: 'Community Builder', priority: 2 },
  { key: 'event_host', label: 'Event Host', priority: 3 },
  { key: 'contributor', label: 'Contributor', priority: 4 },
  { key: 'reviewer', label: 'Reviewer', priority: 5 },
  { key: 'helper', label: 'Helper', priority: 6 },
  { key: '7_day_streak', label: '7-Day Streak', priority: 7 },
] as const;

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

function todayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

function dateToString(d: Date | null | undefined): string | null {
  if (!d) return null;
  return d.toISOString().slice(0, 10);
}

function yesterdayDateString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

/**
 * Lazily create or return the UserStats row for a user.
 */
async function ensureStats(userId: string) {
  return prisma.userStats.upsert({
    where: { userId },
    create: { userId },
    update: {},
  });
}

/**
 * Reset daily cap counters if lastCapResetDate is not today.
 * Returns the (possibly updated) stats.
 */
async function resetDailyCapsIfNeeded(
  stats: { userId: string; lastCapResetDate: Date; upvotePointsToday: number; affiliateClickPointsToday: number },
) {
  const today = todayDateString();
  if (dateToString(stats.lastCapResetDate) === today) {
    return stats;
  }

  const updated = await prisma.userStats.update({
    where: { userId: stats.userId },
    data: {
      upvotePointsToday: 0,
      affiliateClickPointsToday: 0,
      lastCapResetDate: new Date(today),
    },
  });
  return updated;
}

/**
 * Update streak for a meaningful action. Called only for actions that count
 * toward the streak (post, comment, review, event RSVP).
 */
async function updateStreak(userId: string) {
  const stats = await prisma.userStats.findUnique({ where: { userId } });
  if (!stats) return;

  const today = todayDateString();
  const lastAction = dateToString(stats.lastMeaningfulActionDate);

  if (lastAction === today) {
    // Already recorded today
    return;
  }

  const yesterday = yesterdayDateString();

  if (lastAction === yesterday) {
    // Extend streak
    const newStreak = stats.currentStreakDays + 1;
    await prisma.userStats.update({
      where: { userId },
      data: {
        currentStreakDays: newStreak,
        bestStreakDays: Math.max(newStreak, stats.bestStreakDays),
        lastMeaningfulActionDate: new Date(today),
      },
    });
  } else {
    // Streak broken or first action ever — start at 1
    await prisma.userStats.update({
      where: { userId },
      data: {
        currentStreakDays: 1,
        bestStreakDays: Math.max(1, stats.bestStreakDays),
        lastMeaningfulActionDate: new Date(today),
      },
    });
  }
}

// ─────────────────────────────────────────────────────────────
// Award Functions
// ─────────────────────────────────────────────────────────────

export async function awardCreatePost(userId: string) {
  await ensureStats(userId);
  await prisma.userStats.update({
    where: { userId },
    data: { dadPoints: { increment: POINTS.CREATE_POST } },
  });
  await updateStreak(userId);
}

export async function awardCreateComment(userId: string) {
  await ensureStats(userId);
  await prisma.userStats.update({
    where: { userId },
    data: { dadPoints: { increment: POINTS.CREATE_COMMENT } },
  });
  await updateStreak(userId);
}

export async function awardReceiveUpvote(contentAuthorId: string) {
  const stats = await ensureStats(contentAuthorId);
  const current = await resetDailyCapsIfNeeded(stats);

  if (current.upvotePointsToday >= DAILY_CAPS.UPVOTE_POINTS) {
    return; // Cap reached
  }

  await prisma.userStats.update({
    where: { userId: contentAuthorId },
    data: {
      dadPoints: { increment: POINTS.RECEIVE_UPVOTE },
      upvotePointsToday: { increment: 1 },
    },
  });
}

export async function awardCreateGroup(userId: string) {
  await ensureStats(userId);
  await prisma.userStats.update({
    where: { userId },
    data: { dadPoints: { increment: POINTS.CREATE_GROUP } },
  });
}

export async function awardJoinGroup(userId: string) {
  await ensureStats(userId);
  await prisma.userStats.update({
    where: { userId },
    data: { dadPoints: { increment: POINTS.JOIN_GROUP } },
  });
}

export async function awardCreateEvent(userId: string) {
  await ensureStats(userId);
  await prisma.userStats.update({
    where: { userId },
    data: { dadPoints: { increment: POINTS.CREATE_EVENT } },
  });
}

export async function awardRsvpEvent(userId: string) {
  await ensureStats(userId);
  await prisma.userStats.update({
    where: { userId },
    data: { dadPoints: { increment: POINTS.RSVP_EVENT } },
  });
  await updateStreak(userId);
}

export async function awardCreateReview(userId: string) {
  await ensureStats(userId);
  await prisma.userStats.update({
    where: { userId },
    data: { dadPoints: { increment: POINTS.CREATE_REVIEW } },
  });
  await updateStreak(userId);
}

/**
 * Award points when someone bookmarks a review.
 * Not called yet — no ReviewBookmark model exists. Ready for future use.
 */
export async function awardReviewBookmarked(reviewAuthorId: string) {
  await ensureStats(reviewAuthorId);
  await prisma.userStats.update({
    where: { userId: reviewAuthorId },
    data: { dadPoints: { increment: POINTS.REVIEW_BOOKMARKED } },
  });
}

export async function awardAffiliateClick(reviewAuthorId: string) {
  const stats = await ensureStats(reviewAuthorId);
  const current = await resetDailyCapsIfNeeded(stats);

  if (current.affiliateClickPointsToday >= DAILY_CAPS.AFFILIATE_CLICK_POINTS) {
    return; // Cap reached
  }

  await prisma.userStats.update({
    where: { userId: reviewAuthorId },
    data: {
      dadPoints: { increment: POINTS.AFFILIATE_CLICK },
      affiliateClickPointsToday: { increment: 1 },
    },
  });
}

// ─────────────────────────────────────────────────────────────
// Status Computation
// ─────────────────────────────────────────────────────────────

const STATUS_RANK: Record<string, number> = {
  Rookie: 0,
  Regular: 1,
  Veteran: 2,
  Legend: 3,
};

function computeStatus(
  dadPoints: number,
  posts: number,
  comments: number,
  reviews: number,
  upvotesReceived: number,
  accountAgeDays: number,
): string {
  const content = posts + comments;
  if (
    dadPoints >= 1200 &&
    content >= 25 &&
    upvotesReceived >= 50 &&
    accountAgeDays >= 60
  ) {
    return 'Legend';
  }
  if (dadPoints >= 400 && content >= 10 && accountAgeDays >= 14) {
    return 'Veteran';
  }
  if (dadPoints >= 100 && posts + comments + reviews >= 5) {
    return 'Regular';
  }
  return 'Rookie';
}

// ─────────────────────────────────────────────────────────────
// Badge Computation
// ─────────────────────────────────────────────────────────────

function computeBadges(opts: {
  bestStreakDays: number;
  upvotesReceived: number;
  posts: number;
  comments: number;
  reviews: number;
  groupsCreated: number;
  groupMembersTotalAcrossOwned: number;
  eventsCreated: number;
  accountAgeDays: number;
  reportsAgainst: number;
}): Array<{ key: string; label: string }> {
  const checks: Record<string, boolean> = {
    trusted:
      opts.accountAgeDays >= 30 && opts.reportsAgainst === 0,
    community_builder:
      opts.groupsCreated >= 1 && opts.groupMembersTotalAcrossOwned >= 20,
    event_host: opts.eventsCreated >= 3,
    contributor: opts.posts + opts.comments >= 50,
    reviewer: opts.reviews >= 5,
    helper: opts.upvotesReceived >= 25,
    '7_day_streak': opts.bestStreakDays >= 7,
  };

  return BADGE_DEFINITIONS
    .filter((b) => checks[b.key])
    .map((b) => ({ key: b.key, label: b.label }));
}

// ─────────────────────────────────────────────────────────────
// Read: getUserStats
// ─────────────────────────────────────────────────────────────

export async function getUserStats(userId: string) {
  const stats = await ensureStats(userId);

  const [
    user,
    postCount,
    commentCount,
    reviewCount,
    postUpvotesAgg,
    commentUpvotesAgg,
    groupsJoinedCount,
    groupsCreatedCount,
    groupMembersAgg,
    eventsCreatedCount,
    reportsAgainstCount,
  ] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { createdAt: true },
    }),
    prisma.post.count({ where: { authorId: userId } }),
    prisma.comment.count({ where: { authorId: userId } }),
    prisma.review.count({ where: { authorId: userId } }),
    prisma.post.aggregate({
      where: { authorId: userId },
      _sum: { upvoteCount: true },
    }),
    prisma.comment.aggregate({
      where: { authorId: userId },
      _sum: { upvoteCount: true },
    }),
    prisma.groupMembership.count({ where: { userId } }),
    prisma.group.count({ where: { ownerId: userId } }),
    prisma.group.aggregate({
      where: { ownerId: userId },
      _sum: { memberCount: true },
    }),
    prisma.event.count({ where: { createdBy: userId } }),
    prisma.report.count({ where: { targetUserId: userId } }),
  ]);

  const upvotesReceived =
    (postUpvotesAgg._sum.upvoteCount ?? 0) +
    (commentUpvotesAgg._sum.upvoteCount ?? 0);

  const groupMembersTotalAcrossOwned = groupMembersAgg._sum.memberCount ?? 0;

  const accountAgeDays = user
    ? Math.floor(
        (Date.now() - new Date(user.createdAt).getTime()) /
          (1000 * 60 * 60 * 24),
      )
    : 0;

  const statusTitle = computeStatus(
    stats.dadPoints,
    postCount,
    commentCount,
    reviewCount,
    upvotesReceived,
    accountAgeDays,
  );

  const unlockedBadges = computeBadges({
    bestStreakDays: stats.bestStreakDays,
    upvotesReceived,
    posts: postCount,
    comments: commentCount,
    reviews: reviewCount,
    groupsCreated: groupsCreatedCount,
    groupMembersTotalAcrossOwned,
    eventsCreated: eventsCreatedCount,
    accountAgeDays,
    reportsAgainst: reportsAgainstCount,
  });

  // Detect status upgrade and send notification
  if (stats.lastKnownStatus !== statusTitle) {
    try {
      await prisma.userStats.update({
        where: { userId },
        data: { lastKnownStatus: statusTitle },
      });
      if ((STATUS_RANK[statusTitle] ?? 0) > (STATUS_RANK[stats.lastKnownStatus] ?? 0)) {
        await createNotification({
          userId,
          type: 'SYSTEM',
          title: 'Status Upgrade!',
          body: `Congratulations! You've reached ${statusTitle} status!`,
          linkUrl: '/profile',
        });
      }
    } catch (e) { console.error('[Notification]', e); }
  }

  const pinnedBadges = unlockedBadges.slice(0, 5);

  const unlockedKeys = new Set(unlockedBadges.map((b) => b.key));
  const allBadges = BADGE_DEFINITIONS.map((b) => ({
    key: b.key,
    label: b.label,
    unlocked: unlockedKeys.has(b.key),
  }));

  return {
    statusTitle,
    dadPoints: stats.dadPoints,
    totals: {
      posts: postCount,
      comments: commentCount,
      reviews: reviewCount,
      upvotesReceived,
      groupsJoined: groupsJoinedCount,
    },
    streak: {
      current: stats.currentStreakDays,
      best: stats.bestStreakDays,
    },
    unlockedBadges,
    pinnedBadges,
    allBadges,
  };
}
