// =============================================================================
// Search Routes
// =============================================================================

import { Router, Request, Response, NextFunction } from 'express';
import { query } from 'express-validator';
import { validate } from '../middleware/validate';
import * as searchService from '../services/searchService';

const router = Router();

// ---------------------------------------------------------------------------
// GET /search
// Global search across content types with optional type filter and pagination
// ---------------------------------------------------------------------------

router.get(
  '/',
  validate([
    query('q')
      .notEmpty()
      .withMessage('Search query (q) is required')
      .isLength({ min: 1, max: 200 })
      .withMessage('Search query must be between 1 and 200 characters')
      .trim(),
    query('type')
      .optional()
      .isIn(['posts', 'groups', 'articles', 'reviews'])
      .withMessage('Type must be one of: posts, groups, articles, reviews'),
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
      const { q, type, page, limit } = req.query;

      const result = await searchService.search(
        q as string,
        type as 'posts' | 'groups' | 'articles' | 'reviews' | undefined,
        page ? Number(page) : undefined,
        limit ? Number(limit) : undefined,
      );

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
