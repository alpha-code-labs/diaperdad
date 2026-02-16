import { Router, Request, Response, NextFunction } from 'express';
import { body, param, query } from 'express-validator';
import { validate } from '../middleware/validate';
import { authenticate } from '../middleware/auth';
import * as messageService from '../services/messageService';

const router = Router();

/**
 * GET /messages/conversations
 * Get all conversations for the authenticated user
 */
router.get(
  '/conversations',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const conversations = await messageService.getConversations(req.user!.id);

      res.status(200).json({
        success: true,
        data: { conversations },
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * POST /messages/conversations
 * Create a new conversation (direct message or group chat)
 */
router.post(
  '/conversations',
  authenticate,
  validate([
    body('participantIds')
      .isArray({ min: 1 })
      .withMessage('participantIds must be an array with at least one participant'),
    body('participantIds.*')
      .isUUID()
      .withMessage('Each participant ID must be a valid UUID'),
    body('name')
      .optional()
      .isLength({ min: 1, max: 100 })
      .withMessage('Conversation name must be between 1 and 100 characters')
      .trim(),
    body('isGroup')
      .optional()
      .isBoolean()
      .withMessage('isGroup must be a boolean'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { participantIds, name, isGroup } = req.body;
      const conversation = await messageService.createConversation(
        req.user!.id,
        participantIds,
        name,
        isGroup,
      );

      res.status(201).json({
        success: true,
        data: { conversation },
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * GET /messages/conversations/:id
 * Get paginated messages in a conversation
 */
router.get(
  '/conversations/:id',
  authenticate,
  validate([
    param('id')
      .notEmpty()
      .withMessage('Conversation ID is required')
      .isUUID()
      .withMessage('Conversation ID must be a valid UUID'),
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
      const limit = parseInt(req.query.limit as string, 10) || 50;

      const result = await messageService.getMessages(
        req.params.id as string,
        req.user!.id,
        page,
        limit,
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

/**
 * POST /messages/conversations/:id/messages
 * Send a message in a conversation
 */
router.post(
  '/conversations/:id/messages',
  authenticate,
  validate([
    param('id')
      .notEmpty()
      .withMessage('Conversation ID is required')
      .isUUID()
      .withMessage('Conversation ID must be a valid UUID'),
    body('body')
      .notEmpty()
      .withMessage('Message body is required')
      .isLength({ min: 1, max: 5000 })
      .withMessage('Message must be between 1 and 5,000 characters')
      .trim(),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const message = await messageService.sendMessage(
        req.params.id as string,
        req.user!.id,
        req.body.body,
      );

      res.status(201).json({
        success: true,
        data: { message },
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * PUT /messages/conversations/:id/read
 * Mark all messages in a conversation as read
 */
router.put(
  '/conversations/:id/read',
  authenticate,
  validate([
    param('id')
      .notEmpty()
      .withMessage('Conversation ID is required')
      .isUUID()
      .withMessage('Conversation ID must be a valid UUID'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await messageService.markAsRead(req.params.id as string, req.user!.id);

      res.status(200).json({
        success: true,
        message: 'Conversation marked as read',
      });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
