// =============================================================================
// Review Service
// Handles product/gear reviews, categories, sorting, and affiliate tracking.
// =============================================================================

import prisma from '../config/database';
import { AppError } from '../middleware/errorHandler';
import { paginate, formatPaginationMeta } from '../utils/helpers';
import * as statsService from './statsService';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface GetReviewsFilters {
  categorySlug?: string;
  search?: string;
  sort?: 'recent' | 'highest_rated' | 'most_helpful';
  page?: number;
  limit?: number;
}

interface CreateReviewData {
  title: string;
  body: string;
  rating: number;
  authorId: string;
  categoryId?: string;
  productName: string;
  productImageUrl?: string;
  imageUrl?: string;
  affiliateLink?: string;
}

// ---------------------------------------------------------------------------
// Service Functions
// ---------------------------------------------------------------------------

/**
 * Get reviews with optional category filter, search, and sorting.
 */
export async function getReviews(filters: GetReviewsFilters) {
  const {
    categorySlug,
    search,
    sort = 'recent',
    page = 1,
    limit = 20,
  } = filters;
  const { skip, take } = paginate(page, limit);

  // Build the where clause
  const where: Record<string, unknown> = {};

  if (categorySlug) {
    where.category = { slug: categorySlug };
  }

  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { body: { contains: search, mode: 'insensitive' } },
      { productName: { contains: search, mode: 'insensitive' } },
    ];
  }

  // Determine sort order
  let orderBy: Record<string, string>;
  switch (sort) {
    case 'highest_rated':
      orderBy = { rating: 'desc' };
      break;
    case 'most_helpful':
      // Use affiliate clicks as a proxy for helpfulness
      orderBy = { affiliateClicks: 'desc' };
      break;
    case 'recent':
    default:
      orderBy = { createdAt: 'desc' };
      break;
  }

  const [reviews, total] = await Promise.all([
    prisma.review.findMany({
      where,
      orderBy,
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
      },
    }),
    prisma.review.count({ where }),
  ]);

  return {
    data: reviews,
    pagination: formatPaginationMeta(total, page, limit),
  };
}

/**
 * Get all review categories.
 */
export async function getReviewCategories() {
  const categories = await prisma.reviewCategory.findMany({
    orderBy: { name: 'asc' },
    include: {
      _count: {
        select: { reviews: true },
      },
    },
  });

  return categories;
}

/**
 * Get a single review by ID with author and category info.
 */
export async function getReviewById(id: string) {
  const review = await prisma.review.findUnique({
    where: { id },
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
    },
  });

  if (!review) {
    throw new AppError('Review not found', 404);
  }

  return review;
}

/**
 * Create a new product review.
 * Validates the rating is within the 1-5 range and the category exists.
 */
export async function createReview(data: CreateReviewData) {
  const {
    title,
    body,
    rating,
    authorId,
    categoryId,
    productName,
    productImageUrl,
    imageUrl,
    affiliateLink,
  } = data;

  // Validate rating
  if (rating < 1 || rating > 5 || !Number.isInteger(rating)) {
    throw new AppError('Rating must be an integer between 1 and 5', 400);
  }

  // Verify category exists (when provided)
  if (categoryId) {
    const category = await prisma.reviewCategory.findUnique({
      where: { id: categoryId },
    });
    if (!category) {
      throw new AppError('Review category not found', 404);
    }
  }

  const review = await prisma.review.create({
    data: {
      title,
      body,
      rating,
      authorId,
      categoryId: categoryId ?? null,
      productName,
      productImageUrl: productImageUrl ?? null,
      imageUrl: imageUrl ?? null,
      affiliateLink: affiliateLink ?? null,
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

  try { await statsService.awardCreateReview(authorId); } catch (e) { console.error('[Stats]', e); }

  return review;
}

/**
 * Increment the affiliate click count for a review.
 * Used to track how many users clicked the affiliate/purchase link.
 */
export async function trackAffiliateClick(reviewId: string) {
  const review = await prisma.review.findUnique({
    where: { id: reviewId },
    select: { id: true, affiliateLink: true, authorId: true },
  });

  if (!review) {
    throw new AppError('Review not found', 404);
  }

  if (!review.affiliateLink) {
    throw new AppError('This review does not have an affiliate link', 400);
  }

  const updated = await prisma.review.update({
    where: { id: reviewId },
    data: {
      affiliateClicks: { increment: 1 },
    },
    select: {
      id: true,
      affiliateLink: true,
      affiliateClicks: true,
    },
  });

  try { await statsService.awardAffiliateClick(review.authorId); } catch (e) { console.error('[Stats]', e); }

  return updated;
}
