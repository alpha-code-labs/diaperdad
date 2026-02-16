// =============================================================================
// Feed Routes – Unified Activity Feed
// =============================================================================

import { Router, Request, Response, NextFunction } from 'express';
import { query } from 'express-validator';
import { validate } from '../middleware/validate';
import { optionalAuth } from '../middleware/auth';
import * as feedService from '../services/feedService';

const router = Router();

// ---------------------------------------------------------------------------
// GET /feed
// Unified activity feed — public with optional auth enhancement
// ---------------------------------------------------------------------------

router.get(
  '/',
  optionalAuth,
  validate([
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Page must be a positive integer')
      .toInt(),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 50 })
      .withMessage('Limit must be between 1 and 50')
      .toInt(),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = req.query.page ? Number(req.query.page) : 1;
      const limit = req.query.limit ? Number(req.query.limit) : 15;

      const result = await feedService.getFeed(page, limit);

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
