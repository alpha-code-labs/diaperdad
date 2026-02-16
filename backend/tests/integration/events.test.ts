import request from 'supertest';
import { app } from '../../src/index';
import { prisma, cleanDb } from '../helpers/prisma';
import { createTestUser, TestUser } from '../helpers/auth';
import { createEvent } from '../helpers/fixtures';

describe('Event Routes', () => {
  let user: TestUser;

  beforeEach(async () => {
    await cleanDb();
    user = await createTestUser();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  // =========================================================================
  // GET /api/events
  // =========================================================================

  describe('GET /api/events', () => {
    it('should return a list of events (public)', async () => {
      await createEvent(user.id);

      const res = await request(app).get('/api/events');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();
    });

    it('should support type filter', async () => {
      const res = await request(app).get('/api/events?type=ONLINE');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should support pagination', async () => {
      const res = await request(app).get('/api/events?page=1&limit=5');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  // =========================================================================
  // GET /api/events/:id
  // =========================================================================

  describe('GET /api/events/:id', () => {
    it('should return a single event by ID', async () => {
      const event = await createEvent(user.id);

      const res = await request(app).get(`/api/events/${event.id}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.event).toBeDefined();
    });

    it('should return 400 for invalid UUID', async () => {
      const res = await request(app).get('/api/events/not-a-uuid');

      expect(res.status).toBe(400);
    });
  });

  // =========================================================================
  // POST /api/events (any authenticated user)
  // =========================================================================

  describe('POST /api/events', () => {
    it('should allow any authenticated user to create an event', async () => {
      const startDate = new Date(Date.now() + 86400000).toISOString();
      const endDate = new Date(Date.now() + 172800000).toISOString();

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({
          title: 'Dad Meetup in the Park',
          description: 'A casual meetup for dads in the park to share experiences and tips.',
          type: 'IN_PERSON',
          startDate,
          endDate,
          location: 'Central Park',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.event).toBeDefined();
    });

    it('should return 401 without auth token', async () => {
      const res = await request(app)
        .post('/api/events')
        .send({
          title: 'Unauthorized Event',
          description: 'This should not go through without authentication.',
          type: 'ONLINE',
          startDate: new Date(Date.now() + 86400000).toISOString(),
          endDate: new Date(Date.now() + 172800000).toISOString(),
        });

      expect(res.status).toBe(401);
    });

    it('should return 400 when required fields are missing', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({ title: 'Incomplete Event' });

      expect(res.status).toBe(400);
    });

    it('should return 400 when endDate is before startDate', async () => {
      const startDate = new Date(Date.now() + 172800000).toISOString();
      const endDate = new Date(Date.now() + 86400000).toISOString();

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({
          title: 'Bad Dates Event',
          description: 'This event has end date before start date which is invalid.',
          type: 'ONLINE',
          startDate,
          endDate,
        });

      expect(res.status).toBe(400);
    });
  });

  // =========================================================================
  // POST /api/events/:id/register
  // =========================================================================

  describe('POST /api/events/:id/register', () => {
    it('should register authenticated user for an event', async () => {
      const event = await createEvent(user.id);

      const otherUser = await createTestUser({ email: 'attendee@test.com' });

      const res = await request(app)
        .post(`/api/events/${event.id}/register`)
        .set('Authorization', `Bearer ${otherUser.accessToken}`);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.registration).toBeDefined();
    });

    it('should return 401 without auth token', async () => {
      const event = await createEvent(user.id);

      const res = await request(app).post(`/api/events/${event.id}/register`);

      expect(res.status).toBe(401);
    });
  });

  // =========================================================================
  // DELETE /api/events/:id/register
  // =========================================================================

  describe('DELETE /api/events/:id/register', () => {
    it('should cancel event registration', async () => {
      const event = await createEvent(user.id);
      const attendee = await createTestUser({ email: 'cancel@test.com' });

      // Register first
      await request(app)
        .post(`/api/events/${event.id}/register`)
        .set('Authorization', `Bearer ${attendee.accessToken}`);

      // Cancel registration
      const res = await request(app)
        .delete(`/api/events/${event.id}/register`)
        .set('Authorization', `Bearer ${attendee.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should return 401 without auth token', async () => {
      const event = await createEvent(user.id);

      const res = await request(app).delete(`/api/events/${event.id}/register`);

      expect(res.status).toBe(401);
    });
  });
});
