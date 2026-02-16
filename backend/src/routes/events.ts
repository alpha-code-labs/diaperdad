// =============================================================================
// Event Routes
// =============================================================================

import { Router, Request, Response, NextFunction } from 'express';
import { body, param, query } from 'express-validator';
import { validate } from '../middleware/validate';
import { authenticate } from '../middleware/auth';
import { uploadEventImage } from '../middleware/upload';
import { EventType } from '@prisma/client';
import * as eventService from '../services/eventService';

const router = Router();

// ---------------------------------------------------------------------------
// GET /events
// List events with optional filters and pagination
// ---------------------------------------------------------------------------

router.get(
  '/',
  validate([
    query('type')
      .optional()
      .isIn(['IN_PERSON', 'ONLINE'])
      .withMessage('Type must be IN_PERSON or ONLINE'),
    query('upcoming')
      .optional()
      .isBoolean()
      .withMessage('Upcoming must be a boolean value')
      .toBoolean(),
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
      const { type, upcoming, page, limit } = req.query;

      const result = await eventService.getEvents({
        type: type as EventType | undefined,
        upcoming: upcoming === 'true' ? true : undefined,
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
// GET /events/:id
// Get a single event by ID
// ---------------------------------------------------------------------------

router.get(
  '/:id',
  validate([
    param('id')
      .notEmpty()
      .withMessage('Event ID is required')
      .isUUID()
      .withMessage('Event ID must be a valid UUID'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id as string;
      const event = await eventService.getEventById(id);

      res.status(200).json({
        success: true,
        data: { event },
      });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// POST /events
// Create a new event (any authenticated user)
// ---------------------------------------------------------------------------

router.post(
  '/',
  authenticate,
  uploadEventImage,
  validate([
    body('title')
      .notEmpty()
      .withMessage('Title is required')
      .isLength({ min: 3, max: 200 })
      .withMessage('Title must be between 3 and 200 characters')
      .trim(),
    body('description')
      .notEmpty()
      .withMessage('Description is required')
      .isLength({ min: 10, max: 5000 })
      .withMessage('Description must be between 10 and 5,000 characters'),
    body('type')
      .notEmpty()
      .withMessage('Event type is required')
      .isIn(['IN_PERSON', 'ONLINE'])
      .withMessage('Event type must be IN_PERSON or ONLINE'),
    body('startDate')
      .notEmpty()
      .withMessage('Start date is required')
      .isISO8601()
      .withMessage('Start date must be a valid ISO 8601 date'),
    body('endDate')
      .notEmpty()
      .withMessage('End date is required')
      .isISO8601()
      .withMessage('End date must be a valid ISO 8601 date')
      .custom((value, { req }) => {
        if (new Date(value) <= new Date(req.body.startDate)) {
          throw new Error('End date must be after start date');
        }
        return true;
      }),
    body('location')
      .optional()
      .isString()
      .withMessage('Location must be a string')
      .trim(),
    body('eventUrl')
      .optional()
      .isURL()
      .withMessage('Event URL must be a valid URL'),
    body('maxAttendees')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Max attendees must be a positive integer')
      .toInt(),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const {
        title,
        description,
        type,
        startDate,
        endDate,
        location,
        eventUrl,
        maxAttendees,
      } = req.body;

      let imageUrl: string | undefined;
      if (req.file) {
        imageUrl = `/uploads/events/${req.file.filename}`;
      }

      const event = await eventService.createEvent({
        title,
        description,
        type: type as EventType,
        startDate,
        endDate,
        location,
        eventUrl,
        imageUrl,
        maxAttendees,
        createdBy: req.user!.id,
      });

      res.status(201).json({
        success: true,
        data: { event },
      });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// POST /events/:id/register
// Register for an event (authenticated users)
// ---------------------------------------------------------------------------

router.post(
  '/:id/register',
  authenticate,
  validate([
    param('id')
      .notEmpty()
      .withMessage('Event ID is required')
      .isUUID()
      .withMessage('Event ID must be a valid UUID'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const eventId = req.params.id as string;

      const registration = await eventService.registerForEvent(
        eventId,
        req.user!.id,
      );

      res.status(201).json({
        success: true,
        data: { registration },
      });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// DELETE /events/:id/register
// Cancel event registration (authenticated users)
// ---------------------------------------------------------------------------

router.delete(
  '/:id/register',
  authenticate,
  validate([
    param('id')
      .notEmpty()
      .withMessage('Event ID is required')
      .isUUID()
      .withMessage('Event ID must be a valid UUID'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const eventId = req.params.id as string;

      await eventService.cancelRegistration(
        eventId,
        req.user!.id,
      );

      res.status(200).json({
        success: true,
        message: 'Event registration cancelled successfully',
      });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
