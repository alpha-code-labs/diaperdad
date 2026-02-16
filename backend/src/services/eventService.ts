// =============================================================================
// Event Service
// Handles community events: creation, listing, registration, cancellation.
// =============================================================================

import prisma from '../config/database';
import { AppError } from '../middleware/errorHandler';
import { paginate, formatPaginationMeta } from '../utils/helpers';
import { EventType } from '@prisma/client';
import * as statsService from './statsService';
import { createNotification } from './notificationService';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface GetEventsFilters {
  type?: EventType;
  upcoming?: boolean;
  page?: number;
  limit?: number;
}

interface CreateEventData {
  title: string;
  description: string;
  type: EventType;
  location?: string;
  eventUrl?: string;
  imageUrl?: string;
  startDate: Date | string;
  endDate: Date | string;
  maxAttendees?: number;
  groupId?: string;
  createdBy: string;
}

// ---------------------------------------------------------------------------
// Service Functions
// ---------------------------------------------------------------------------

/**
 * Get events with optional filters.
 * Defaults to upcoming events (startDate > now).
 * Includes registration count and creator info.
 */
export async function getEvents(filters: GetEventsFilters) {
  const { type, upcoming = true, page = 1, limit = 20 } = filters;
  const { skip, take } = paginate(page, limit);

  // Build the where clause
  const where: Record<string, unknown> = {};

  if (type) {
    where.type = type;
  }

  if (upcoming) {
    where.startDate = { gt: new Date() };
  }

  const [events, total] = await Promise.all([
    prisma.event.findMany({
      where,
      orderBy: { startDate: 'asc' },
      skip,
      take,
      include: {
        creator: {
          select: {
            id: true,
            displayName: true,
            avatarUrl: true,
          },
        },
        group: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        _count: {
          select: { registrations: true },
        },
      },
    }),
    prisma.event.count({ where }),
  ]);

  return {
    data: events,
    pagination: formatPaginationMeta(total, page, limit),
  };
}

/**
 * Get a single event by ID.
 * Includes creator info, registration count, and list of registered users.
 */
export async function getEventById(id: string) {
  const event = await prisma.event.findUnique({
    where: { id },
    include: {
      creator: {
        select: {
          id: true,
          displayName: true,
          avatarUrl: true,
        },
      },
      group: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      registrations: {
        include: {
          user: {
            select: {
              id: true,
              displayName: true,
              avatarUrl: true,
            },
          },
        },
        orderBy: { registeredAt: 'asc' },
      },
      _count: {
        select: { registrations: true },
      },
    },
  });

  if (!event) {
    throw new AppError('Event not found', 404);
  }

  return event;
}

/**
 * Create a new event.
 * Validates that startDate is before endDate and both are in the future.
 */
export async function createEvent(data: CreateEventData) {
  const {
    title,
    description,
    type,
    location,
    eventUrl,
    imageUrl,
    startDate,
    endDate,
    maxAttendees,
    groupId,
    createdBy,
  } = data;

  const start = new Date(startDate);
  const end = new Date(endDate);

  // Validate dates
  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    throw new AppError('Invalid start or end date', 400);
  }

  if (start >= end) {
    throw new AppError('Start date must be before end date', 400);
  }

  if (start <= new Date()) {
    throw new AppError('Start date must be in the future', 400);
  }

  // Validate maxAttendees if provided
  if (maxAttendees !== undefined && maxAttendees !== null && maxAttendees < 1) {
    throw new AppError('Max attendees must be at least 1', 400);
  }

  const event = await prisma.event.create({
    data: {
      title,
      description,
      type,
      location: location ?? null,
      eventUrl: eventUrl ?? null,
      imageUrl: imageUrl ?? null,
      startDate: start,
      endDate: end,
      maxAttendees: maxAttendees ?? null,
      groupId: groupId ?? null,
      createdBy,
    },
    include: {
      creator: {
        select: {
          id: true,
          displayName: true,
          avatarUrl: true,
        },
      },
      group: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      _count: {
        select: { registrations: true },
      },
    },
  });

  try { await statsService.awardCreateEvent(createdBy); } catch (e) { console.error('[Stats]', e); }

  return event;
}

/**
 * Register a user for an event.
 * Checks for duplicate registration and max attendee capacity.
 */
export async function registerForEvent(eventId: string, userId: string) {
  // Find the event
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: {
      _count: {
        select: { registrations: true },
      },
    },
  });

  if (!event) {
    throw new AppError('Event not found', 404);
  }

  // Check if event has already started
  if (new Date() > event.startDate) {
    throw new AppError('Cannot register for an event that has already started', 400);
  }

  // Check for existing registration
  const existingRegistration = await prisma.eventRegistration.findUnique({
    where: {
      eventId_userId: {
        eventId,
        userId,
      },
    },
  });

  if (existingRegistration) {
    throw new AppError('You are already registered for this event', 409);
  }

  // Check if max attendees has been reached
  if (
    event.maxAttendees !== null &&
    event._count.registrations >= event.maxAttendees
  ) {
    throw new AppError('This event has reached its maximum capacity', 400);
  }

  const registration = await prisma.eventRegistration.create({
    data: {
      eventId,
      userId,
    },
    include: {
      event: {
        select: {
          id: true,
          title: true,
          startDate: true,
        },
      },
      user: {
        select: {
          id: true,
          displayName: true,
        },
      },
    },
  });

  try { await statsService.awardRsvpEvent(userId); } catch (e) { console.error('[Stats]', e); }

  // Notify event creator about the new registration
  if (event.createdBy !== userId) {
    try {
      await createNotification({
        userId: event.createdBy,
        type: 'EVENT_REMINDER',
        title: 'New event registration',
        body: `${registration.user.displayName} registered for "${registration.event.title}"`,
        linkUrl: `/events/${event.id}`,
      });
    } catch (e) { console.error('[Notification]', e); }
  }

  return registration;
}

/**
 * Cancel (remove) a user's registration for an event.
 */
export async function cancelRegistration(eventId: string, userId: string) {
  // Check that the registration exists
  const registration = await prisma.eventRegistration.findUnique({
    where: {
      eventId_userId: {
        eventId,
        userId,
      },
    },
  });

  if (!registration) {
    throw new AppError('You are not registered for this event', 404);
  }

  await prisma.eventRegistration.delete({
    where: {
      eventId_userId: {
        eventId,
        userId,
      },
    },
  });

  return { message: 'Registration cancelled successfully' };
}
