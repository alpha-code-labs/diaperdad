// =============================================================================
// Admin Routes
// =============================================================================

import { Router, Request, Response, NextFunction } from 'express';
import { body, param, query } from 'express-validator';
import { validate } from '../middleware/validate';
import { authenticate } from '../middleware/auth';
import { authorize } from '../middleware/roles';
import { Role } from '@prisma/client';
import * as moderationService from '../services/moderationService';
import * as cleanupService from '../services/cleanupService';
import * as featureRequestService from '../services/featureRequestService';

const router = Router();

// ---------------------------------------------------------------------------
// All admin routes require ADMIN role
// ---------------------------------------------------------------------------

router.use(authenticate);
router.use(authorize('ADMIN'));

// ---------------------------------------------------------------------------
// GET /admin/stats
// Get platform-wide admin statistics
// ---------------------------------------------------------------------------

router.get(
  '/stats',
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const stats = await moderationService.getAdminStats();

      res.status(200).json({
        success: true,
        data: { stats },
      });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// GET /admin/dashboard/metrics
// Dashboard metrics for the admin panel
// ---------------------------------------------------------------------------

router.get(
  '/dashboard/metrics',
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const metrics = await moderationService.getDashboardMetrics();

      res.status(200).json({
        success: true,
        data: { metrics },
      });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// GET /admin/users
// List users with optional search, role filter, and pagination
// ---------------------------------------------------------------------------

router.get(
  '/users',
  validate([
    query('search')
      .optional()
      .isString()
      .withMessage('Search must be a string')
      .trim(),
    query('role')
      .optional()
      .isIn(['MEMBER', 'MODERATOR', 'ADMIN', 'AUTHOR'])
      .withMessage('Role must be one of: MEMBER, MODERATOR, ADMIN, AUTHOR'),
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
      const { search, role, page, limit } = req.query;

      const result = await moderationService.getUsers({
        search: search as string | undefined,
        role: role as Role | undefined,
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
// PUT /admin/users/:id/role
// Update a user's role
// ---------------------------------------------------------------------------

router.put(
  '/users/:id/role',
  validate([
    param('id')
      .notEmpty()
      .withMessage('User ID is required')
      .isUUID()
      .withMessage('User ID must be a valid UUID'),
    body('role')
      .notEmpty()
      .withMessage('Role is required')
      .isIn(['MEMBER', 'MODERATOR', 'ADMIN', 'AUTHOR'])
      .withMessage('Role must be one of: MEMBER, MODERATOR, ADMIN, AUTHOR'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id as string;
      const { role } = req.body;

      const user = await moderationService.updateUserRole(
        id,
        role as Role,
        req.user!.id,
      );

      res.status(200).json({
        success: true,
        data: { user },
      });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// GET /admin/audit-log
// View audit log entries (paginated)
// ---------------------------------------------------------------------------

router.get(
  '/audit-log',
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
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page, limit } = req.query;

      const result = await moderationService.getAuditLog(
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

// ---------------------------------------------------------------------------
// Cleanup — shared validators
// ---------------------------------------------------------------------------

const cleanupPaginationValidators = [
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
];

const cleanupIdValidator = [
  param('id')
    .notEmpty()
    .withMessage('ID is required')
    .isUUID()
    .withMessage('ID must be a valid UUID'),
];

// ---------------------------------------------------------------------------
// GET /admin/cleanup/forums
// ---------------------------------------------------------------------------

router.get(
  '/cleanup/forums',
  validate(cleanupPaginationValidators),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page, limit } = req.query;
      const result = await cleanupService.listForums(
        page ? Number(page) : undefined,
        limit ? Number(limit) : undefined,
      );
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// DELETE /admin/cleanup/forums/:id
// ---------------------------------------------------------------------------

router.delete(
  '/cleanup/forums/:id',
  validate(cleanupIdValidator),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await cleanupService.deleteForum(req.params.id as string);
      res.status(200).json({ success: true });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// GET /admin/cleanup/groups
// ---------------------------------------------------------------------------

router.get(
  '/cleanup/groups',
  validate(cleanupPaginationValidators),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page, limit } = req.query;
      const result = await cleanupService.listGroups(
        page ? Number(page) : undefined,
        limit ? Number(limit) : undefined,
      );
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// DELETE /admin/cleanup/groups/:id
// ---------------------------------------------------------------------------

router.delete(
  '/cleanup/groups/:id',
  validate(cleanupIdValidator),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await cleanupService.deleteGroup(req.params.id as string);
      res.status(200).json({ success: true });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// GET /admin/cleanup/articles
// ---------------------------------------------------------------------------

router.get(
  '/cleanup/articles',
  validate(cleanupPaginationValidators),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page, limit } = req.query;
      const result = await cleanupService.listArticles(
        page ? Number(page) : undefined,
        limit ? Number(limit) : undefined,
      );
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// DELETE /admin/cleanup/articles/:id
// ---------------------------------------------------------------------------

router.delete(
  '/cleanup/articles/:id',
  validate(cleanupIdValidator),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await cleanupService.deleteArticle(req.params.id as string);
      res.status(200).json({ success: true });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// GET /admin/cleanup/events
// ---------------------------------------------------------------------------

router.get(
  '/cleanup/events',
  validate(cleanupPaginationValidators),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page, limit } = req.query;
      const result = await cleanupService.listEvents(
        page ? Number(page) : undefined,
        limit ? Number(limit) : undefined,
      );
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// DELETE /admin/cleanup/events/:id
// ---------------------------------------------------------------------------

router.delete(
  '/cleanup/events/:id',
  validate(cleanupIdValidator),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await cleanupService.deleteEvent(req.params.id as string);
      res.status(200).json({ success: true });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// GET /admin/cleanup/users
// ---------------------------------------------------------------------------

router.get(
  '/cleanup/users',
  validate(cleanupPaginationValidators),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page, limit } = req.query;
      const result = await cleanupService.listUsers(
        page ? Number(page) : undefined,
        limit ? Number(limit) : undefined,
      );
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// GET /admin/cleanup/users/:id/check
// Check if user owns groups or invites before deletion
// ---------------------------------------------------------------------------

router.get(
  '/cleanup/users/:id/check',
  validate(cleanupIdValidator),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await cleanupService.checkUserOwnership(req.params.id as string);
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// DELETE /admin/cleanup/users/:id
// ---------------------------------------------------------------------------

router.delete(
  '/cleanup/users/:id',
  validate(cleanupIdValidator),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await cleanupService.deleteUser(req.params.id as string);
      res.status(200).json({ success: true });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// GET /admin/cleanup/reviews
// ---------------------------------------------------------------------------

router.get(
  '/cleanup/reviews',
  validate(cleanupPaginationValidators),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page, limit } = req.query;
      const result = await cleanupService.listReviews(
        page ? Number(page) : undefined,
        limit ? Number(limit) : undefined,
      );
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// DELETE /admin/cleanup/reviews/:id
// ---------------------------------------------------------------------------

router.delete(
  '/cleanup/reviews/:id',
  validate(cleanupIdValidator),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await cleanupService.deleteReview(req.params.id as string);
      res.status(200).json({ success: true });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// GET /admin/reported-users
// Aggregated view of users who have been reported
// ---------------------------------------------------------------------------

router.get(
  '/reported-users',
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const reportedUsers = await moderationService.getReportedUsers();

      res.status(200).json({
        success: true,
        data: { reportedUsers },
      });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// GET /admin/feature-requests
// List unread feature requests (newest first)
// ---------------------------------------------------------------------------

router.get(
  '/feature-requests',
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const featureRequests =
        await featureRequestService.getUnreadFeatureRequests();
      res.status(200).json({
        success: true,
        data: { featureRequests },
      });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// GET /admin/feature-requests/:id
// Get a single feature request by ID
// ---------------------------------------------------------------------------

router.get(
  '/feature-requests/:id',
  validate([param('id').isUUID().withMessage('Invalid feature request ID')]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const featureRequest =
        await featureRequestService.getFeatureRequestById(req.params.id as string);
      res.status(200).json({
        success: true,
        data: { featureRequest },
      });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// PATCH /admin/feature-requests/:id/mark-read
// Mark a feature request as read
// ---------------------------------------------------------------------------

router.patch(
  '/feature-requests/:id/mark-read',
  validate([param('id').isUUID().withMessage('Invalid feature request ID')]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await featureRequestService.markFeatureRequestAsRead(req.params.id as string);
      res.status(200).json({ success: true });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
