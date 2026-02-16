// =============================================================================
// Search Service
// Provides unified full-text search across posts, groups, articles, and reviews.
// =============================================================================

import prisma from '../config/database';
import { paginate } from '../utils/helpers';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type SearchableType = 'posts' | 'groups' | 'articles' | 'reviews';

interface SearchResult {
  id: string;
  title: string;
  excerpt: string;
  type: SearchableType;
}

interface SearchResponse {
  posts: { data: SearchResult[]; total: number };
  groups: { data: SearchResult[]; total: number };
  articles: { data: SearchResult[]; total: number };
  reviews: { data: SearchResult[]; total: number };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Create a short snippet from a body of text.
 */
function createSnippet(text: string, maxLength: number = 150): string {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength).trimEnd() + '...';
}

// ---------------------------------------------------------------------------
// Individual search functions
// ---------------------------------------------------------------------------

async function searchPosts(query: string, skip: number, take: number) {
  const where = {
    OR: [
      { title: { contains: query, mode: 'insensitive' as const } },
      { body: { contains: query, mode: 'insensitive' as const } },
    ],
  };

  const [posts, total] = await Promise.all([
    prisma.post.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        body: true,
        createdAt: true,
        author: {
          select: {
            id: true,
            displayName: true,
          },
        },
        category: {
          select: {
            name: true,
            slug: true,
          },
        },
      },
    }),
    prisma.post.count({ where }),
  ]);

  const data: SearchResult[] = posts.map((post: { id: string; title: string; body: string }) => ({
    id: post.id,
    title: post.title,
    excerpt: createSnippet(post.body),
    type: 'posts' as const,
  }));

  return { data, total };
}

async function searchGroups(query: string, skip: number, take: number) {
  const where = {
    OR: [
      { name: { contains: query, mode: 'insensitive' as const } },
      { description: { contains: query, mode: 'insensitive' as const } },
    ],
  };

  const [groups, total] = await Promise.all([
    prisma.group.findMany({
      where,
      skip,
      take,
      orderBy: { memberCount: 'desc' },
      select: {
        id: true,
        name: true,
        description: true,
        slug: true,
        memberCount: true,
        imageUrl: true,
      },
    }),
    prisma.group.count({ where }),
  ]);

  const data: SearchResult[] = groups.map((group: { id: string; name: string; description: string }) => ({
    id: group.id,
    title: group.name,
    excerpt: createSnippet(group.description),
    type: 'groups' as const,
  }));

  return { data, total };
}

async function searchArticles(query: string, skip: number, take: number) {
  const where = {
    publishedAt: { not: null },
    OR: [
      { title: { contains: query, mode: 'insensitive' as const } },
      { body: { contains: query, mode: 'insensitive' as const } },
      { excerpt: { contains: query, mode: 'insensitive' as const } },
    ],
  };

  const [articles, total] = await Promise.all([
    prisma.article.findMany({
      where,
      skip,
      take,
      orderBy: { publishedAt: 'desc' },
      select: {
        id: true,
        title: true,
        excerpt: true,
        slug: true,
        author: {
          select: {
            id: true,
            displayName: true,
          },
        },
        category: {
          select: {
            name: true,
            slug: true,
          },
        },
      },
    }),
    prisma.article.count({ where }),
  ]);

  const data: SearchResult[] = articles.map((article: { id: string; title: string; excerpt: string | null }) => ({
    id: article.id,
    title: article.title,
    excerpt: article.excerpt ? createSnippet(article.excerpt) : '',
    type: 'articles' as const,
  }));

  return { data, total };
}

async function searchReviews(query: string, skip: number, take: number) {
  const where = {
    OR: [
      { title: { contains: query, mode: 'insensitive' as const } },
      { body: { contains: query, mode: 'insensitive' as const } },
      { productName: { contains: query, mode: 'insensitive' as const } },
    ],
  };

  const [reviews, total] = await Promise.all([
    prisma.review.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        body: true,
        productName: true,
        rating: true,
        author: {
          select: {
            id: true,
            displayName: true,
          },
        },
        category: {
          select: {
            name: true,
            slug: true,
          },
        },
      },
    }),
    prisma.review.count({ where }),
  ]);

  const data: SearchResult[] = reviews.map((review: { id: string; title: string; body: string }) => ({
    id: review.id,
    title: review.title,
    excerpt: createSnippet(review.body),
    type: 'reviews' as const,
  }));

  return { data, total };
}

// ---------------------------------------------------------------------------
// Main Search Function
// ---------------------------------------------------------------------------

/**
 * Unified search across all content types.
 * If a specific type is provided, only searches that type.
 * Otherwise, searches all types in parallel.
 */
export async function search(
  query: string,
  type?: SearchableType,
  page: number = 1,
  limit: number = 10,
) {
  if (!query || query.trim().length === 0) {
    return {
      posts: { data: [], total: 0 },
      groups: { data: [], total: 0 },
      articles: { data: [], total: 0 },
      reviews: { data: [], total: 0 },
    } as SearchResponse;
  }

  const trimmedQuery = query.trim();
  const { skip, take } = paginate(page, limit);

  // Empty result set template
  const emptyResult = { data: [] as SearchResult[], total: 0 };

  // If a specific type is requested, only search that type
  if (type) {
    const searchFn = {
      posts: searchPosts,
      groups: searchGroups,
      articles: searchArticles,
      reviews: searchReviews,
    }[type];

    const result = await searchFn(trimmedQuery, skip, take);

    return {
      posts: type === 'posts' ? result : emptyResult,
      groups: type === 'groups' ? result : emptyResult,
      articles: type === 'articles' ? result : emptyResult,
      reviews: type === 'reviews' ? result : emptyResult,
    } as SearchResponse;
  }

  // Search all types in parallel
  const [posts, groups, articles, reviews] = await Promise.all([
    searchPosts(trimmedQuery, skip, take),
    searchGroups(trimmedQuery, skip, take),
    searchArticles(trimmedQuery, skip, take),
    searchReviews(trimmedQuery, skip, take),
  ]);

  return {
    posts,
    groups,
    articles,
    reviews,
  } as SearchResponse;
}
