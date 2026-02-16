// =============================================================================
// Review Routes
// =============================================================================

import { Router, Request, Response, NextFunction } from 'express';
import { body, param, query } from 'express-validator';
import { validate } from '../middleware/validate';
import { authenticate } from '../middleware/auth';
import { uploadReviewImage } from '../middleware/upload';
import * as reviewService from '../services/reviewService';

const router = Router();

// ---------------------------------------------------------------------------
// GET /reviews
// List reviews with optional filters, sorting, and pagination
// ---------------------------------------------------------------------------

router.get(
  '/',
  validate([
    query('category')
      .optional()
      .isString()
      .withMessage('Category must be a string')
      .trim(),
    query('search')
      .optional()
      .isString()
      .withMessage('Search must be a string')
      .trim(),
    query('sort')
      .optional()
      .isIn(['recent', 'highest_rated', 'most_helpful'])
      .withMessage('Sort must be one of: recent, highest_rated, most_helpful'),
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Page must be a positive integer')
      .toInt(),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1 and 100')
      .toInt(),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { category, search, sort, page, limit } = req.query;

      const result = await reviewService.getReviews({
        categorySlug: category as string | undefined,
        search: search as string | undefined,
        sort: sort as 'recent' | 'highest_rated' | 'most_helpful' | undefined,
        page: page ? Number(page) : undefined,
        limit: limit ? Number(limit) : undefined,
      });

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// GET /reviews/categories
// List all review categories
// ---------------------------------------------------------------------------

router.get(
  '/categories',
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const categories = await reviewService.getReviewCategories();

      res.status(200).json({
        success: true,
        data: { categories },
      });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// GET /reviews/:id
// Get a single review by ID
// ---------------------------------------------------------------------------

router.get(
  '/:id',
  validate([
    param('id')
      .notEmpty()
      .withMessage('Review ID is required')
      .isUUID()
      .withMessage('Review ID must be a valid UUID'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id as string;
      const review = await reviewService.getReviewById(id);

      res.status(200).json({
        success: true,
        data: { review },
      });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// POST /reviews
// Create a new product review (authenticated users)
// ---------------------------------------------------------------------------

router.post(
  '/',
  authenticate,
  uploadReviewImage,
  validate([
    body('title')
      .notEmpty()
      .withMessage('Title is required')
      .isLength({ min: 3, max: 200 })
      .withMessage('Title must be between 3 and 200 characters')
      .trim(),
    body('body')
      .notEmpty()
      .withMessage('Review body is required')
      .isLength({ min: 10, max: 10000 })
      .withMessage('Review body must be between 10 and 10,000 characters'),
    body('rating')
      .notEmpty()
      .withMessage('Rating is required')
      .isInt({ min: 1, max: 5 })
      .withMessage('Rating must be an integer between 1 and 5')
      .toInt(),
    body('categoryId')
      .optional()
      .isUUID()
      .withMessage('Category ID must be a valid UUID'),
    body('productName')
      .notEmpty()
      .withMessage('Product name is required')
      .isLength({ min: 1, max: 200 })
      .withMessage('Product name must be between 1 and 200 characters')
      .trim(),
    body('productImageUrl')
      .optional()
      .isURL()
      .withMessage('Product image must be a valid URL'),
    body('affiliateLink')
      .optional()
      .isURL()
      .withMessage('Affiliate link must be a valid URL'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const {
        title,
        body: reviewBody,
        rating,
        categoryId,
        productName,
        productImageUrl,
        affiliateLink,
      } = req.body;

      let imageUrl: string | undefined;
      if (req.file) {
        imageUrl = `/uploads/reviews/${req.file.filename}`;
      }

      const review = await reviewService.createReview({
        title,
        body: reviewBody,
        rating,
        categoryId,
        productName,
        productImageUrl,
        imageUrl,
        affiliateLink,
        authorId: req.user!.id,
      });

      res.status(201).json({
        success: true,
        data: { review },
      });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// POST /reviews/:id/affiliate-click
// Track an affiliate link click
// ---------------------------------------------------------------------------

router.post(
  '/:id/affiliate-click',
  validate([
    param('id')
      .notEmpty()
      .withMessage('Review ID is required')
      .isUUID()
      .withMessage('Review ID must be a valid UUID'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id as string;

      const result = await reviewService.trackAffiliateClick(id);

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
