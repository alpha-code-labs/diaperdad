// =============================================================================
// Article Service
// Handles CRUD for articles, slug generation, comments, and authorization.
// =============================================================================

import prisma from '../config/database';
import { AppError } from '../middleware/errorHandler';
import { slugify, paginate, formatPaginationMeta } from '../utils/helpers';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface GetArticlesFilters {
  categorySlug?: string;
  search?: string;
  page?: number;
  limit?: number;
}

interface CreateArticleData {
  title: string;
  body: string;
  excerpt?: string;
  coverImageUrl?: string;
  authorId: string;
  categoryId: string;
  tags?: string[];
}

interface UpdateArticleData {
  title?: string;
  body?: string;
  excerpt?: string;
  coverImageUrl?: string;
  categoryId?: string;
  tags?: string[];
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Generate a unique slug from a title.
 * If the slug already exists, append a short random suffix.
 */
async function generateUniqueSlug(title: string): Promise<string> {
  let slug = slugify(title);

  const existing = await prisma.article.findUnique({ where: { slug } });
  if (existing) {
    const suffix = Math.random().toString(36).substring(2, 8);
    slug = `${slug}-${suffix}`;
  }

  return slug;
}

// ---------------------------------------------------------------------------
// Service Functions
// ---------------------------------------------------------------------------

/**
 * Get published articles with optional category and search filters.
 * Ordered by publishedAt descending.
 */
export async function getArticles(filters: GetArticlesFilters) {
  const { categorySlug, search, page = 1, limit = 20 } = filters;
  const { skip, take } = paginate(page, limit);

  // Build the where clause dynamically
  const where: Record<string, unknown> = {
    publishedAt: { not: null },
  };

  if (categorySlug) {
    where.category = { slug: categorySlug };
  }

  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { body: { contains: search, mode: 'insensitive' } },
      { excerpt: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [articles, total] = await Promise.all([
    prisma.article.findMany({
      where,
      orderBy: { publishedAt: 'desc' },
      skip,
      take,
      include: {
        author: {
          select: {
            id: true,
            displayName: true,
            avatarUrl: true,
          },
        },
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        _count: {
          select: { comments: true },
        },
      },
    }),
    prisma.article.count({ where }),
  ]);

  return {
    data: articles,
    pagination: formatPaginationMeta(total, page, limit),
  };
}

/**
 * Get a single article by ID or slug.
 * Includes author info, category, and comments count.
 */
export async function getArticleById(idOrSlug: string) {
  // Determine whether we're looking up by UUID or slug
  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      idOrSlug,
    );

  const article = await prisma.article.findFirst({
    where: isUuid ? { id: idOrSlug } : { slug: idOrSlug },
    include: {
      author: {
        select: {
          id: true,
          displayName: true,
          avatarUrl: true,
          bio: true,
        },
      },
      category: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      _count: {
        select: { comments: true },
      },
    },
  });

  if (!article) {
    throw new AppError('Article not found', 404);
  }

  return article;
}

/**
 * Create a new article with an auto-generated slug from the title.
 * Sets publishedAt to the current timestamp.
 */
export async function createArticle(data: CreateArticleData) {
  const { title, body, excerpt, coverImageUrl, authorId, categoryId, tags } =
    data;

  // Verify the category exists
  const category = await prisma.articleCategory.findUnique({
    where: { id: categoryId },
  });
  if (!category) {
    throw new AppError('Article category not found', 404);
  }

  // Generate a unique slug
  const slug = await generateUniqueSlug(title);

  const article = await prisma.article.create({
    data: {
      title,
      slug,
      body,
      excerpt: excerpt ?? null,
      coverImageUrl: coverImageUrl ?? null,
      authorId,
      categoryId,
      tags: tags ?? [],
      publishedAt: new Date(),
    },
    include: {
      author: {
        select: {
          id: true,
          displayName: true,
          avatarUrl: true,
        },
      },
      category: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
    },
  });

  return article;
}

/**
 * Update an existing article.
 * Verifies that the requesting user is the author or an ADMIN.
 */
export async function updateArticle(
  id: string,
  authorId: string,
  userRole: string,
  data: UpdateArticleData,
) {
  // Find the existing article
  const existing = await prisma.article.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Article not found', 404);
  }

  // Authorization: must be the author or an admin
  if (existing.authorId !== authorId && userRole !== 'ADMIN') {
    throw new AppError('You do not have permission to update this article', 403);
  }

  // If title is being updated, regenerate the slug
  const updateData: Record<string, unknown> = { ...data };
  if (data.title && data.title !== existing.title) {
    updateData.slug = await generateUniqueSlug(data.title);
  }

  const article = await prisma.article.update({
    where: { id },
    data: updateData,
    include: {
      author: {
        select: {
          id: true,
          displayName: true,
          avatarUrl: true,
        },
      },
      category: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
    },
  });

  return article;
}

/**
 * Get comments on an article with author info, paginated.
 */
export async function getArticleComments(
  idOrSlug: string,
  page: number = 1,
  limit: number = 20,
) {
  // Resolve by UUID or slug, same as getArticleById
  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      idOrSlug,
    );

  const article = await prisma.article.findFirst({
    where: isUuid ? { id: idOrSlug } : { slug: idOrSlug },
    select: { id: true },
  });
  if (!article) {
    throw new AppError('Article not found', 404);
  }

  const { skip, take } = paginate(page, limit);

  const [comments, total] = await Promise.all([
    prisma.comment.findMany({
      where: { articleId: article.id },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
      include: {
        author: {
          select: {
            id: true,
            displayName: true,
            avatarUrl: true,
          },
        },
        _count: {
          select: { replies: true },
        },
      },
    }),
    prisma.comment.count({ where: { articleId: article.id } }),
  ]);

  return {
    data: comments,
    pagination: formatPaginationMeta(total, page, limit),
  };
}
