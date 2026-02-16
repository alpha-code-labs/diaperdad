import { Router, Request, Response, NextFunction } from 'express';
import { body, param, query } from 'express-validator';
import { validate } from '../middleware/validate';
import { authenticate, optionalAuth } from '../middleware/auth';
import { uploadGroupImage } from '../middleware/upload';
import * as groupService from '../services/groupService';

const router = Router();

/**
 * GET /groups
 * Get a paginated list of groups (public + private the user belongs to)
 */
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
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1 and 100')
      .toInt(),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 20;

      const result = await groupService.getGroups(page, limit, req.user?.id);

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * POST /groups
 * Create a new group (authenticated users only)
 */
router.post(
  '/',
  authenticate,
  uploadGroupImage,
  validate([
    body('name')
      .notEmpty()
      .withMessage('Group name is required')
      .isLength({ min: 3, max: 100 })
      .withMessage('Name must be between 3 and 100 characters')
      .trim(),
    body('description')
      .notEmpty()
      .withMessage('Description is required')
      .isLength({ min: 10, max: 2000 })
      .withMessage('Description must be between 10 and 2,000 characters')
      .trim(),
    body('guidelines')
      .optional()
      .isLength({ max: 5000 })
      .withMessage('Guidelines must be under 5,000 characters')
      .trim(),
    body('visibility')
      .optional()
      .isIn(['PUBLIC', 'PRIVATE'])
      .withMessage('Visibility must be PUBLIC or PRIVATE'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      let imageUrl: string | undefined;
      if (req.file) {
        imageUrl = `/uploads/groups/${req.file.filename}`;
      }

      const group = await groupService.createGroup(req.user!.id, {
        name: req.body.name,
        description: req.body.description,
        guidelines: req.body.guidelines,
        visibility: req.body.visibility,
        imageUrl,
      });

      res.status(201).json({
        success: true,
        data: { group },
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * GET /groups/invite/:token
 * Resolve an invite token — returns group info and membership status.
 * Must be registered BEFORE /:id to avoid Express matching "invite" as a UUID.
 */
router.get(
  '/invite/:token',
  optionalAuth,
  validate([
    param('token')
      .notEmpty()
      .withMessage('Token is required')
      .isHexadecimal()
      .withMessage('Token must be a valid hex string')
      .isLength({ min: 64, max: 64 })
      .withMessage('Token must be 64 characters'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await groupService.resolveInviteToken(req.params.token as string, req.user?.id);

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * GET /groups/:id
 * Get a single group by ID
 */
router.get(
  '/:id',
  optionalAuth,
  validate([
    param('id')
      .notEmpty()
      .withMessage('Group ID is required')
      .isUUID()
      .withMessage('Group ID must be a valid UUID'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { isMember, isOwner, isAdmin, ...group } = await groupService.getGroupById(req.params.id as string, req.user?.id);

      res.status(200).json({
        success: true,
        data: { group, isMember, isOwner, isAdmin },
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * PATCH /groups/:id
 * Update a group (owner only)
 */
router.patch(
  '/:id',
  authenticate,
  validate([
    param('id')
      .notEmpty()
      .withMessage('Group ID is required')
      .isUUID()
      .withMessage('Group ID must be a valid UUID'),
    body('name')
      .optional()
      .isLength({ min: 3, max: 100 })
      .withMessage('Name must be between 3 and 100 characters')
      .trim(),
    body('description')
      .optional()
      .isLength({ min: 10, max: 2000 })
      .withMessage('Description must be between 10 and 2,000 characters')
      .trim(),
    body('guidelines')
      .optional()
      .isLength({ max: 5000 })
      .withMessage('Guidelines must be under 5,000 characters')
      .trim(),
    body('visibility')
      .optional()
      .isIn(['PUBLIC', 'PRIVATE'])
      .withMessage('Visibility must be PUBLIC or PRIVATE'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const group = await groupService.updateGroup(req.params.id as string, req.user!.id, {
        name: req.body.name,
        description: req.body.description,
        guidelines: req.body.guidelines,
        visibility: req.body.visibility,
      });

      res.status(200).json({
        success: true,
        data: { group },
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * DELETE /groups/:id
 * Delete a group (owner only)
 */
router.delete(
  '/:id',
  authenticate,
  validate([
    param('id')
      .notEmpty()
      .withMessage('Group ID is required')
      .isUUID()
      .withMessage('Group ID must be a valid UUID'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await groupService.deleteGroup(req.params.id as string, req.user!.id);

      res.status(200).json({
        success: true,
        message: 'Group deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * POST /groups/:id/join
 * Join a group
 */
router.post(
  '/:id/join',
  authenticate,
  validate([
    param('id')
      .notEmpty()
      .withMessage('Group ID is required')
      .isUUID()
      .withMessage('Group ID must be a valid UUID'),
    body('inviteToken')
      .optional()
      .isHexadecimal()
      .withMessage('Invite token must be a valid hex string')
      .isLength({ min: 64, max: 64 })
      .withMessage('Invite token must be 64 characters'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await groupService.joinGroup(req.params.id as string, req.user!.id, req.body.inviteToken);

      res.status(200).json({
        success: true,
        data: { membership: result },
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * POST /groups/:id/invite
 * Create (or reuse) an invite token for a private group (owner/admin only)
 */
router.post(
  '/:id/invite',
  authenticate,
  validate([
    param('id')
      .notEmpty()
      .withMessage('Group ID is required')
      .isUUID()
      .withMessage('Group ID must be a valid UUID'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const invite = await groupService.createOrReuseInvite(req.params.id as string, req.user!.id);

      res.status(200).json({
        success: true,
        data: { invite },
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * POST /groups/:id/leave
 * Leave a group
 */
router.post(
  '/:id/leave',
  authenticate,
  validate([
    param('id')
      .notEmpty()
      .withMessage('Group ID is required')
      .isUUID()
      .withMessage('Group ID must be a valid UUID'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await groupService.leaveGroup(req.params.id as string, req.user!.id);

      res.status(200).json({
        success: true,
        message: 'Successfully left the group',
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * GET /groups/:id/posts
 * Get paginated posts within a group
 */
router.get(
  '/:id/posts',
  validate([
    param('id')
      .notEmpty()
      .withMessage('Group ID is required')
      .isUUID()
      .withMessage('Group ID must be a valid UUID'),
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

      const result = await groupService.getGroupPosts(req.params.id as string, page, limit);

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * POST /groups/:id/posts
 * Create a new post within a group
 */
router.post(
  '/:id/posts',
  authenticate,
  validate([
    param('id')
      .notEmpty()
      .withMessage('Group ID is required')
      .isUUID()
      .withMessage('Group ID must be a valid UUID'),
    body('title')
      .notEmpty()
      .withMessage('Title is required')
      .isLength({ min: 3, max: 300 })
      .withMessage('Title must be between 3 and 300 characters')
      .trim(),
    body('body')
      .notEmpty()
      .withMessage('Body is required')
      .isLength({ min: 10, max: 50000 })
      .withMessage('Body must be between 10 and 50,000 characters')
      .trim(),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const post = await groupService.createGroupPost(
        req.params.id as string,
        req.user!.id,
        { title: req.body.title, body: req.body.body, isAnonymous: req.body.isAnonymous, isAnnouncement: req.body.isAnnouncement },
      );

      res.status(201).json({
        success: true,
        data: { post },
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * PATCH /groups/:id/posts/:postId/pin
 * Toggle pin state on a group post (owner only)
 */
router.patch(
  '/:id/posts/:postId/pin',
  authenticate,
  validate([
    param('id')
      .notEmpty()
      .withMessage('Group ID is required')
      .isUUID()
      .withMessage('Group ID must be a valid UUID'),
    param('postId')
      .notEmpty()
      .withMessage('Post ID is required')
      .isUUID()
      .withMessage('Post ID must be a valid UUID'),
    body('isPinned')
      .isBoolean()
      .withMessage('isPinned must be a boolean'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const post = await groupService.togglePinGroupPost(
        req.params.id as string,
        req.params.postId as string,
        req.body.isPinned as boolean,
        req.user!.id,
      );

      res.status(200).json({
        success: true,
        data: { post },
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * GET /groups/:id/members
 * Get all members of a group (owner only)
 */
router.get(
  '/:id/members',
  authenticate,
  validate([
    param('id')
      .notEmpty()
      .withMessage('Group ID is required')
      .isUUID()
      .withMessage('Group ID must be a valid UUID'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await groupService.getGroupMembers(req.params.id as string, req.user!.id);

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * DELETE /groups/:id/members/:userId
 * Remove a member from a group (owner only)
 */
router.delete(
  '/:id/members/:userId',
  authenticate,
  validate([
    param('id')
      .notEmpty()
      .withMessage('Group ID is required')
      .isUUID()
      .withMessage('Group ID must be a valid UUID'),
    param('userId')
      .notEmpty()
      .withMessage('User ID is required')
      .isUUID()
      .withMessage('User ID must be a valid UUID'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await groupService.removeMember(req.params.id as string, req.params.userId as string, req.user!.id);

      res.status(200).json({
        success: true,
        message: 'Member removed successfully',
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * PATCH /groups/:id/members/:userId/admin
 * Grant admin role to a group member (owner only)
 */
router.patch(
  '/:id/members/:userId/admin',
  authenticate,
  validate([
    param('id')
      .notEmpty()
      .withMessage('Group ID is required')
      .isUUID()
      .withMessage('Group ID must be a valid UUID'),
    param('userId')
      .notEmpty()
      .withMessage('User ID is required')
      .isUUID()
      .withMessage('User ID must be a valid UUID'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const membership = await groupService.toggleMemberAdmin(
        req.params.id as string,
        req.params.userId as string,
        true,
        req.user!.id,
      );

      res.status(200).json({
        success: true,
        data: { membership },
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * DELETE /groups/:id/members/:userId/admin
 * Revoke admin role from a group member (owner only)
 */
router.delete(
  '/:id/members/:userId/admin',
  authenticate,
  validate([
    param('id')
      .notEmpty()
      .withMessage('Group ID is required')
      .isUUID()
      .withMessage('Group ID must be a valid UUID'),
    param('userId')
      .notEmpty()
      .withMessage('User ID is required')
      .isUUID()
      .withMessage('User ID must be a valid UUID'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const membership = await groupService.toggleMemberAdmin(
        req.params.id as string,
        req.params.userId as string,
        false,
        req.user!.id,
      );

      res.status(200).json({
        success: true,
        data: { membership },
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * POST /groups/:id/announcements
 * Create an announcement in a group (group owner / group admin only)
 */
router.post(
  '/:id/announcements',
  authenticate,
  validate([
    param('id')
      .notEmpty()
      .withMessage('Group ID is required')
      .isUUID()
      .withMessage('Group ID must be a valid UUID'),
    body('title')
      .notEmpty()
      .withMessage('Title is required')
      .isLength({ min: 3, max: 300 })
      .withMessage('Title must be between 3 and 300 characters')
      .trim(),
    body('body')
      .notEmpty()
      .withMessage('Body is required')
      .isLength({ min: 10, max: 50000 })
      .withMessage('Body must be between 10 and 50,000 characters')
      .trim(),
    body('isPinned')
      .optional()
      .isBoolean()
      .withMessage('isPinned must be a boolean'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const announcement = await groupService.createAnnouncement(
        req.params.id as string,
        req.user!.id,
        { title: req.body.title, body: req.body.body, isPinned: req.body.isPinned },
      );

      res.status(201).json({
        success: true,
        data: { announcement },
      });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
