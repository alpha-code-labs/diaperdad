import { Router, Request, Response, NextFunction } from 'express';
import { body, param, query } from 'express-validator';
import { validate } from '../middleware/validate';
import { authenticate, optionalAuth } from '../middleware/auth';
import { VoteType } from '@prisma/client';
import * as postService from '../services/postService';
import * as commentService from '../services/commentService';

const router = Router();

/**
 * GET /posts
 * Get a paginated, filterable list of posts
 */
router.get(
  '/',
  optionalAuth,
  validate([
    query('category')
      .optional()
      .isString()
      .trim(),
    query('groupId')
      .optional()
      .isUUID()
      .withMessage('Invalid group ID format'),
    query('sort')
      .optional()
      .isIn(['recent', 'popular', 'most_commented'])
      .withMessage('Sort must be one of: recent, popular, most_commented'),
    query('search')
      .optional()
      .isString()
      .isLength({ max: 200 })
      .withMessage('Search query must not exceed 200 characters')
      .trim(),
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
      const result = await postService.getPosts({
        categorySlug: req.query.category as string | undefined,
        groupId: req.query.groupId as string | undefined,
        sort: (req.query.sort as 'recent' | 'popular' | 'most_commented') || undefined,
        search: req.query.search as string | undefined,
        page: req.query.page ? Number(req.query.page) : undefined,
        limit: req.query.limit ? Number(req.query.limit) : undefined,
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

/**
 * POST /posts
 * Create a new post
 */
router.post(
  '/',
  authenticate,
  validate([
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
    body('categoryId')
      .optional()
      .isUUID()
      .withMessage('Category ID must be a valid UUID'),
    body('groupId')
      .optional()
      .isUUID()
      .withMessage('Group ID must be a valid UUID'),
    body('isAnonymous')
      .optional()
      .isBoolean()
      .withMessage('isAnonymous must be a boolean'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { title, body: postBody, categoryId, groupId, isAnonymous } = req.body;
      const post = await postService.createPost({
        title,
        body: postBody,
        authorId: req.user!.id,
        categoryId,
        groupId,
        isAnonymous,
      });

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
 * GET /posts/:id
 * Get a single post by ID
 */
router.get(
  '/:id',
  optionalAuth,
  validate([
    param('id')
      .notEmpty()
      .withMessage('Post ID is required')
      .isUUID()
      .withMessage('Post ID must be a valid UUID'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const post = await postService.getPostById(req.params.id as string, req.user?.id);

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
 * PUT /posts/:id
 * Update an existing post (author only)
 */
router.put(
  '/:id',
  authenticate,
  validate([
    param('id')
      .notEmpty()
      .withMessage('Post ID is required')
      .isUUID()
      .withMessage('Post ID must be a valid UUID'),
    body('title')
      .optional()
      .isLength({ min: 3, max: 300 })
      .withMessage('Title must be between 3 and 300 characters')
      .trim(),
    body('body')
      .optional()
      .isLength({ min: 10, max: 50000 })
      .withMessage('Body must be between 10 and 50,000 characters')
      .trim(),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const post = await postService.updatePost(
        req.params.id as string,
        req.user!.id,
        { title: req.body.title, body: req.body.body },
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
 * DELETE /posts/:id
 * Delete a post (author, admin, or moderator)
 */
router.delete(
  '/:id',
  authenticate,
  validate([
    param('id')
      .notEmpty()
      .withMessage('Post ID is required')
      .isUUID()
      .withMessage('Post ID must be a valid UUID'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await postService.deletePost(req.params.id as string, req.user!.id, req.user!.role);

      res.status(200).json({
        success: true,
        message: 'Post deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * PATCH /posts/:id/pin
 * Toggle pin state on a post
 */
router.patch(
  '/:id/pin',
  authenticate,
  validate([
    param('id')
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
      const post = await postService.togglePinPost(
        req.params.id as string,
        req.body.isPinned as boolean,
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
 * POST /posts/:id/vote
 * Upvote or downvote a post
 */
router.post(
  '/:id/vote',
  authenticate,
  validate([
    param('id')
      .notEmpty()
      .withMessage('Post ID is required')
      .isUUID()
      .withMessage('Post ID must be a valid UUID'),
    body('type')
      .notEmpty()
      .withMessage('Vote type is required')
      .isIn(['UP', 'DOWN'])
      .withMessage('Vote type must be UP or DOWN'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await postService.votePost(
        req.params.id as string,
        req.user!.id,
        req.body.type as VoteType,
      );

      res.status(200).json({
        success: true,
        data: { vote: result },
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * POST /posts/:id/bookmark
 * Toggle bookmark on a post
 */
router.post(
  '/:id/bookmark',
  authenticate,
  validate([
    param('id')
      .notEmpty()
      .withMessage('Post ID is required')
      .isUUID()
      .withMessage('Post ID must be a valid UUID'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await postService.bookmarkPost(req.params.id as string, req.user!.id);

      res.status(200).json({
        success: true,
        data: { bookmarked: result.bookmarked },
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * GET /posts/:id/comments
 * Get paginated comments for a post
 */
router.get(
  '/:id/comments',
  optionalAuth,
  validate([
    param('id')
      .notEmpty()
      .withMessage('Post ID is required')
      .isUUID()
      .withMessage('Post ID must be a valid UUID'),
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

      const result = await postService.getPostComments(req.params.id as string, page, limit, req.user?.id);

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
 * POST /posts/:id/comments
 * Add a comment to a post
 */
router.post(
  '/:id/comments',
  authenticate,
  validate([
    param('id')
      .notEmpty()
      .withMessage('Post ID is required')
      .isUUID()
      .withMessage('Post ID must be a valid UUID'),
    body('body')
      .notEmpty()
      .withMessage('Comment body is required')
      .isLength({ min: 1, max: 10000 })
      .withMessage('Comment must be between 1 and 10,000 characters')
      .trim(),
    body('parentId')
      .optional()
      .isUUID()
      .withMessage('Invalid parent comment ID format'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const comment = await commentService.createComment({
        postId: req.params.id as string,
        authorId: req.user!.id,
        body: req.body.body,
        parentId: req.body.parentId,
      });

      res.status(201).json({
        success: true,
        data: { comment },
      });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
