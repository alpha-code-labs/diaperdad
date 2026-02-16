// =============================================================================
// Notification Routes
// =============================================================================

import { Router, Request, Response, NextFunction } from 'express';
import { param, query } from 'express-validator';
import { validate } from '../middleware/validate';
import { authenticate } from '../middleware/auth';
import * as notificationService from '../services/notificationService';

const router = Router();

// ---------------------------------------------------------------------------
// All notification routes require authentication
// ---------------------------------------------------------------------------

router.use(authenticate);

// ---------------------------------------------------------------------------
// GET /notifications/count
// Get the count of unread notifications for the authenticated user
// NOTE: This route is defined before /:id routes to avoid param conflicts
// ---------------------------------------------------------------------------

router.get(
  '/count',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await notificationService.getUnreadCount(req.user!.id);

      res.status(200).json({
        success: true,
        data: { count: result.count },
      });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// PUT /notifications/read-all
// Mark all notifications as read for the authenticated user
// NOTE: This route is defined before /:id routes to avoid param conflicts
// ---------------------------------------------------------------------------

router.put(
  '/read-all',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await notificationService.markAllAsRead(req.user!.id);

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
// GET /notifications
// List notifications for the authenticated user (paginated)
// ---------------------------------------------------------------------------

router.get(
  '/',
  validate([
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
    query('unreadOnly')
      .optional()
      .isIn(['true', 'false'])
      .withMessage('unreadOnly must be true or false'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page, limit, unreadOnly } = req.query;

      const result = await notificationService.getNotifications(
        req.user!.id,
        page ? Number(page) : undefined,
        limit ? Number(limit) : undefined,
        unreadOnly === 'true',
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

// ---------------------------------------------------------------------------
// PUT /notifications/:id/read
// Mark a single notification as read
// ---------------------------------------------------------------------------

router.put(
  '/:id/read',
  validate([
    param('id')
      .notEmpty()
      .withMessage('Notification ID is required')
      .isUUID()
      .withMessage('Notification ID must be a valid UUID'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id as string;

      const notification = await notificationService.markAsRead(id, req.user!.id);

      res.status(200).json({
        success: true,
        data: { notification },
      });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
