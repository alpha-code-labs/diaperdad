import { Router, Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { validate } from '../middleware/validate';
import { authenticate } from '../middleware/auth';
import * as featureRequestService from '../services/featureRequestService';
import * as userService from '../services/userService';

const router = Router();

/**
 * POST /feature-requests
 * Submit a new feature request (authenticated users only).
 */
router.post(
  '/',
  authenticate,
  validate([
    body('content')
      .notEmpty()
      .withMessage('Feature request content is required')
      .isLength({ max: 5000 })
      .withMessage('Content is too long'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await userService.getUserById(req.user!.id);

      const featureRequest = await featureRequestService.createFeatureRequest(
        req.user!.id,
        user.displayName,
        req.body.content,
      );

      res.status(201).json({
        success: true,
        data: { featureRequest },
      });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
