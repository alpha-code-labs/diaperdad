import { Router, Request, Response, NextFunction } from 'express';
import { body, param, query } from 'express-validator';
import { validate } from '../middleware/validate';
import { authenticate } from '../middleware/auth';
import { uploadAvatarImage } from '../middleware/upload';
import * as userService from '../services/userService';
import * as statsService from '../services/statsService';

const router = Router();

/**
 * GET /users/me/groups
 * Get the authenticated user's groups
 */
router.get(
  '/me/groups',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const groups = await userService.getUserGroups(req.user!.id);

      res.status(200).json({
        success: true,
        data: { groups },
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * GET /users/me/admin-groups
 * Get groups where the authenticated user is owner or admin.
 */
router.get(
  '/me/admin-groups',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const groups = await userService.getUserAdminGroups(req.user!.id);

      res.status(200).json({
        success: true,
        data: { groups },
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * GET /users/me/dashboard-feed
 * Dashboard-specific feed: 2 groups, 2 events, 2 articles with creator-preference fallback.
 */
router.get(
  '/me/dashboard-feed',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const feed = await userService.getDashboardFeed(req.user!.id);
      res.status(200).json({ success: true, data: feed });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * GET /users/me/stats
 * Get the authenticated user's profile stats (DadPoints, status, badges, streak, totals)
 */
router.get(
  '/me/stats',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const stats = await statsService.getUserStats(req.user!.id);

      res.status(200).json({
        success: true,
        data: stats,
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * PATCH /users/me/profile-visibility
 * Update the authenticated user's profile visibility setting.
 */
router.patch(
  '/me/profile-visibility',
  authenticate,
  validate([
    body('isProfilePublic')
      .isBoolean()
      .withMessage('isProfilePublic must be a boolean'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const updated = await userService.updateProfileVisibility(
        req.user!.id,
        req.body.isProfilePublic,
      );

      res.status(200).json({
        success: true,
        data: { user: updated },
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * GET /users/:id/stats
 * Get a user's public stats by userId (auth required, respects profile visibility)
 */
router.get(
  '/:id/stats',
  authenticate,
  validate([
    param('id')
      .notEmpty()
      .withMessage('User ID is required')
      .isUUID()
      .withMessage('User ID must be a valid UUID'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Check if user exists and has a public profile
      const user = await userService.getUserById(req.params.id as string);
      if (!user.isProfilePublic && user.isProfilePublic !== undefined) {
        return res.status(200).json({
          success: true,
          data: { isProfilePublic: false },
        });
      }

      const stats = await statsService.getUserStats(req.params.id as string);

      return res.status(200).json({
        success: true,
        data: stats,
      });
    } catch (error) {
      return next(error);
    }
  },
);

/**
 * GET /users/:id
 * Get a user's public profile by ID (auth required)
 */
router.get(
  '/:id',
  authenticate,
  validate([
    param('id')
      .notEmpty()
      .withMessage('User ID is required')
      .isUUID()
      .withMessage('User ID must be a valid UUID'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await userService.getUserById(req.params.id as string);

      res.status(200).json({
        success: true,
        data: { user },
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * PUT /users/me
 * Update the authenticated user's profile
 */
router.put(
  '/me',
  authenticate,
  uploadAvatarImage,
  validate([
    body('displayName')
      .optional()
      .isLength({ min: 2, max: 50 })
      .withMessage('Display name must be between 2 and 50 characters')
      .trim(),
    body('bio')
      .optional()
      .isLength({ max: 500 })
      .withMessage('Bio must not exceed 500 characters')
      .trim(),
    body('dadType')
      .optional()
      .isIn(['NEW_DAD', 'EXPERIENCED_DAD', 'SINGLE_DAD', 'STAY_AT_HOME_DAD', 'WORKING_DAD', 'EXPECTING'])
      .withMessage('Invalid dad type'),
    body('avatarUrl')
      .optional()
      .isString()
      .isLength({ max: 500 })
      .withMessage('Avatar must be a valid string'),
    body('avatarType')
      .optional()
      .isIn(['UPLOAD', 'SVG', 'GOOGLE', 'INITIAL'])
      .withMessage('Invalid avatar type'),
    body('avatarSvgKey')
      .optional()
      .isString()
      .withMessage('Avatar SVG key must be a string'),
    body('city')
      .optional()
      .isLength({ max: 100 })
      .withMessage('City must not exceed 100 characters')
      .trim(),
    body('childAgeBracket')
      .optional()
      .isString()
      .withMessage('Child age bracket must be a string')
      .trim(),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Handle avatar type logic
      if (req.file) {
        req.body.avatarUrl = '/uploads/avatars/' + req.file.filename;
        req.body.avatarType = 'UPLOAD';
        req.body.avatarSvgKey = null;
      } else if (req.body.avatarType === 'SVG') {
        req.body.avatarUrl = null;
      } else if (req.body.avatarType === 'INITIAL') {
        req.body.avatarUrl = null;
        req.body.avatarSvgKey = null;
      } else if (req.body.avatarType === 'GOOGLE') {
        // Keep existing avatarUrl — don't overwrite
        delete req.body.avatarUrl;
        req.body.avatarSvgKey = null;
      }

      const updatedUser = await userService.updateProfile(req.user!.id, req.body);

      res.status(200).json({
        success: true,
        data: { user: updatedUser },
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * PUT /users/me/settings
 * Update the authenticated user's settings (notifications, privacy, etc.)
 */
router.put(
  '/me/settings',
  authenticate,
  validate([
    body('emailNotifications')
      .optional()
      .isBoolean()
      .withMessage('emailNotifications must be a boolean'),
    body('isAnonymous')
      .optional()
      .isBoolean()
      .withMessage('isAnonymous must be a boolean'),
    body('isProfilePublic')
      .optional()
      .isBoolean()
      .withMessage('isProfilePublic must be a boolean'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const settings = await userService.updateSettings(req.user!.id, req.body);

      res.status(200).json({
        success: true,
        data: { settings },
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * DELETE /users/me
 * Delete the authenticated user's account
 */
router.delete(
  '/me',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await userService.deleteAccount(req.user!.id);

      res.status(200).json({
        success: true,
        message: 'Account has been deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * GET /users/me/bookmarks
 * Get the authenticated user's bookmarked posts (paginated)
 */
router.get(
  '/me/bookmarks',
  authenticate,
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
      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 20;

      const result = await userService.getUserBookmarks(req.user!.id, page, limit);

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
