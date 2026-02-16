// =============================================================================
// Moderation Routes
// =============================================================================

import { Router, Request, Response, NextFunction } from 'express';
import { body, param, query } from 'express-validator';
import { validate } from '../middleware/validate';
import { authenticate } from '../middleware/auth';
import { authorize } from '../middleware/roles';
import { ReportStatus, ModerationActionType } from '@prisma/client';
import * as moderationService from '../services/moderationService';

const router = Router();

// ---------------------------------------------------------------------------
// POST /moderation/reports
// Create a new content report (authenticated users)
// ---------------------------------------------------------------------------

router.post(
  '/reports',
  authenticate,
  validate([
    body('reason')
      .notEmpty()
      .withMessage('Reason is required')
      .isLength({ min: 5, max: 1000 })
      .withMessage('Reason must be between 5 and 1,000 characters')
      .trim(),
    body('postId')
      .optional()
      .isUUID()
      .withMessage('Post ID must be a valid UUID'),
    body('commentId')
      .optional()
      .isUUID()
      .withMessage('Comment ID must be a valid UUID'),
    body('targetUserId')
      .optional()
      .isUUID()
      .withMessage('Target user ID must be a valid UUID'),
    body()
      .custom((value) => {
        const { postId, commentId, targetUserId } = value;
        if (!postId && !commentId && !targetUserId) {
          throw new Error('At least one of postId, commentId, or targetUserId is required');
        }
        return true;
      }),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { reason, postId, commentId, targetUserId } = req.body;

      const report = await moderationService.createReport({
        reason,
        postId,
        commentId,
        targetUserId,
        reporterId: req.user!.id,
      });

      res.status(201).json({
        success: true,
        data: { report },
      });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// GET /moderation/reports
// List reports (ADMIN / MODERATOR only, paginated)
// ---------------------------------------------------------------------------

router.get(
  '/reports',
  authenticate,
  authorize('ADMIN', 'MODERATOR'),
  validate([
    query('status')
      .optional()
      .isIn(['PENDING', 'REVIEWED', 'RESOLVED', 'DISMISSED'])
      .withMessage('Status must be one of: PENDING, REVIEWED, RESOLVED, DISMISSED'),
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
      const { status, page, limit } = req.query;

      const result = await moderationService.getReports({
        status: status as ReportStatus | undefined,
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
// PUT /moderation/reports/:id
// Resolve / update a report (ADMIN / MODERATOR only)
// ---------------------------------------------------------------------------

router.put(
  '/reports/:id',
  authenticate,
  authorize('ADMIN', 'MODERATOR'),
  validate([
    param('id')
      .notEmpty()
      .withMessage('Report ID is required')
      .isUUID()
      .withMessage('Report ID must be a valid UUID'),
    body('status')
      .notEmpty()
      .withMessage('Status is required')
      .isIn(['REVIEWED', 'RESOLVED', 'DISMISSED'])
      .withMessage('Status must be one of: REVIEWED, RESOLVED, DISMISSED'),
    body('resolution')
      .optional()
      .isLength({ max: 2000 })
      .withMessage('Resolution must be at most 2,000 characters')
      .trim(),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id as string;
      const { status, resolution } = req.body;

      const report = await moderationService.resolveReport(
        id,
        req.user!.id,
        status as ReportStatus,
        resolution,
      );

      res.status(200).json({
        success: true,
        data: { report },
      });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// POST /moderation/actions
// Create a moderation action (ADMIN / MODERATOR only)
// ---------------------------------------------------------------------------

router.post(
  '/actions',
  authenticate,
  authorize('ADMIN', 'MODERATOR'),
  validate([
    body('targetUserId')
      .notEmpty()
      .withMessage('Target user ID is required')
      .isUUID()
      .withMessage('Target user ID must be a valid UUID'),
    body('action')
      .notEmpty()
      .withMessage('Action is required')
      .isIn(['WARN', 'SUSPEND', 'BAN', 'CONTENT_REMOVE'])
      .withMessage('Action must be one of: WARN, SUSPEND, BAN, CONTENT_REMOVE'),
    body('reason')
      .notEmpty()
      .withMessage('Reason is required')
      .isLength({ min: 5, max: 1000 })
      .withMessage('Reason must be between 5 and 1,000 characters')
      .trim(),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { targetUserId, action, reason } = req.body;

      const moderationAction = await moderationService.createModerationAction({
        targetUserId,
        action: action as ModerationActionType,
        reason,
        moderatorId: req.user!.id,
      });

      res.status(201).json({
        success: true,
        data: { action: moderationAction },
      });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
