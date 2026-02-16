// =============================================================================
// Feed Service – Unified Activity Feed
// =============================================================================

import prisma from '../config/database';
import { formatPaginationMeta } from '../utils/helpers';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface FeedAuthor {
  id: string;
  displayName: string;
  avatarUrl: string | null;
}

interface FeedCategory {
  id: string;
  name: string;
  slug: string;
}

interface FeedPostItem {
  type: 'post';
  id: string;
  title: string;
  body: string;
  author: FeedAuthor;
  category: FeedCategory | null;
  group: FeedCategory | null;
  isAnonymous: boolean;
  isPinned: boolean;
  upvoteCount: number;
  commentCount: number;
  createdAt: string;
}

interface FeedReviewItem {
  type: 'review';
  id: string;
  title: string;
  body: string;
  rating: number;
  author: FeedAuthor;
  category: FeedCategory | null;
  productName: string;
  productImageUrl: string | null;
  imageUrl: string | null;
  createdAt: string;
}

interface FeedArticleItem {
  type: 'article';
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  coverImageUrl: string | null;
  author: FeedAuthor;
  category: FeedCategory | null;
  tags: string[];
  publishedAt: string;
}

interface FeedEventItem {
  type: 'event';
  id: string;
  title: string;
  description: string;
  eventType: string;
  location: string | null;
  eventUrl: string | null;
  imageUrl: string | null;
  startDate: string;
  endDate: string | null;
  maxAttendees: number | null;
  creator: FeedAuthor;
  group: { id: string; name: string; slug: string } | null;
  _count: { registrations: number };
  createdAt: string;
}

type FeedItem = FeedPostItem | FeedReviewItem | FeedArticleItem | FeedEventItem;

// Internal type with sortDate for merge-sort
type TaggedItem = FeedItem & { sortDate: string };

// ---------------------------------------------------------------------------
// Shared select/include fragments
// ---------------------------------------------------------------------------

const authorSelect = { id: true, displayName: true, avatarUrl: true } as const;
const categorySelect = { id: true, name: true, slug: true } as const;

// ---------------------------------------------------------------------------
// getFeed – merge-sort pagination across all content types
// ---------------------------------------------------------------------------

export async function getFeed(page: number = 1, limit: number = 15) {
  const safeLimit = Math.min(Math.max(1, limit), 50);
  const safePage = Math.max(1, page);
  const skip = (safePage - 1) * safeLimit;
  const fetchLimit = skip + safeLimit;

  // Run all counts and fetches in parallel (8 promises)
  const [
    postCount,
    reviewCount,
    articleCount,
    eventCount,
    posts,
    reviews,
    articles,
    events,
  ] = await Promise.all([
    // Counts
    prisma.post.count(),
    prisma.review.count(),
    prisma.article.count({ where: { publishedAt: { not: null } } }),
    prisma.event.count(),

    // Fetches
    prisma.post.findMany({
      orderBy: { createdAt: 'desc' },
      take: fetchLimit,
      include: {
        author: { select: authorSelect },
        category: { select: categorySelect },
        group: { select: categorySelect },
      },
    }),
    prisma.review.findMany({
      orderBy: { createdAt: 'desc' },
      take: fetchLimit,
      include: {
        author: { select: authorSelect },
        category: { select: categorySelect },
      },
    }),
    prisma.article.findMany({
      where: { publishedAt: { not: null } },
      orderBy: { publishedAt: 'desc' },
      take: fetchLimit,
      include: {
        author: { select: authorSelect },
        category: { select: categorySelect },
      },
    }),
    prisma.event.findMany({
      orderBy: { createdAt: 'desc' },
      take: fetchLimit,
      include: {
        creator: { select: authorSelect },
        group: { select: categorySelect },
        _count: { select: { registrations: true } },
      },
    }),
  ]);

  // Map to tagged feed items
  const feedPosts: TaggedItem[] = posts.map((p) => ({
    type: 'post' as const,
    id: p.id,
    sortDate: p.createdAt.toISOString(),
    title: p.title,
    body: p.body,
    author: p.author,
    category: p.category,
    group: p.group,
    isAnonymous: p.isAnonymous,
    isPinned: p.isPinned,
    upvoteCount: p.upvoteCount,
    commentCount: p.commentCount,
    createdAt: p.createdAt.toISOString(),
  }));

  const feedReviews: TaggedItem[] = reviews.map((r) => ({
    type: 'review' as const,
    id: r.id,
    sortDate: r.createdAt.toISOString(),
    title: r.title,
    body: r.body,
    rating: r.rating,
    author: r.author,
    category: r.category,
    productName: r.productName,
    productImageUrl: r.productImageUrl,
    imageUrl: r.imageUrl,
    createdAt: r.createdAt.toISOString(),
  }));

  const feedArticles: TaggedItem[] = articles.map((a) => ({
    type: 'article' as const,
    id: a.id,
    sortDate: (a.publishedAt ?? a.createdAt).toISOString(),
    title: a.title,
    slug: a.slug,
    excerpt: a.excerpt,
    coverImageUrl: a.coverImageUrl,
    author: a.author,
    category: a.category,
    tags: a.tags,
    publishedAt: (a.publishedAt ?? a.createdAt).toISOString(),
  }));

  const feedEvents: TaggedItem[] = events.map((e) => ({
    type: 'event' as const,
    id: e.id,
    sortDate: e.createdAt.toISOString(),
    title: e.title,
    description: e.description,
    eventType: e.type,
    location: e.location,
    eventUrl: e.eventUrl,
    imageUrl: e.imageUrl,
    startDate: e.startDate.toISOString(),
    endDate: e.endDate ? e.endDate.toISOString() : null,
    maxAttendees: e.maxAttendees,
    creator: e.creator,
    group: e.group,
    _count: e._count,
    createdAt: e.createdAt.toISOString(),
  }));

  // Merge, sort by date descending, slice for requested page
  const merged = [
    ...feedPosts,
    ...feedReviews,
    ...feedArticles,
    ...feedEvents,
  ].sort(
    (a, b) =>
      new Date(b.sortDate).getTime() - new Date(a.sortDate).getTime(),
  );

  const pageItems = merged.slice(skip, skip + safeLimit);

  // Strip sortDate from response
  const items: FeedItem[] = pageItems.map(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    ({ sortDate, ...rest }) => rest as FeedItem,
  );

  const total = postCount + reviewCount + articleCount + eventCount;

  return {
    items,
    meta: formatPaginationMeta(total, safePage, safeLimit),
  };
}
