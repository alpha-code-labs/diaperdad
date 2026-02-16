import { Router, Request, Response, NextFunction } from 'express';
import { body, param } from 'express-validator';
import { validate } from '../middleware/validate';
import { authenticate } from '../middleware/auth';
import { VoteType } from '@prisma/client';
import * as commentService from '../services/commentService';

const router = Router();

/**
 * PUT /comments/:id
 * Update an existing comment (author only)
 */
router.put(
  '/:id',
  authenticate,
  validate([
    param('id')
      .notEmpty()
      .withMessage('Comment ID is required')
      .isUUID()
      .withMessage('Comment ID must be a valid UUID'),
    body('body')
      .notEmpty()
      .withMessage('Comment body is required')
      .isLength({ min: 1, max: 10000 })
      .withMessage('Comment must be between 1 and 10,000 characters')
      .trim(),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const comment = await commentService.updateComment(
        req.params.id as string,
        req.user!.id,
        req.body.body,
      );

      res.status(200).json({
        success: true,
        data: { comment },
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * DELETE /comments/:id
 * Delete a comment (author, admin, or moderator)
 */
router.delete(
  '/:id',
  authenticate,
  validate([
    param('id')
      .notEmpty()
      .withMessage('Comment ID is required')
      .isUUID()
      .withMessage('Comment ID must be a valid UUID'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await commentService.deleteComment(
        req.params.id as string,
        req.user!.id,
        req.user!.role,
      );

      res.status(200).json({
        success: true,
        message: 'Comment deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * POST /comments/:id/vote
 * Upvote or downvote a comment
 */
router.post(
  '/:id/vote',
  authenticate,
  validate([
    param('id')
      .notEmpty()
      .withMessage('Comment ID is required')
      .isUUID()
      .withMessage('Comment ID must be a valid UUID'),
    body('type')
      .notEmpty()
      .withMessage('Vote type is required')
      .isIn(['UP', 'DOWN'])
      .withMessage('Vote type must be UP or DOWN'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await commentService.voteComment(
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

export default router;
