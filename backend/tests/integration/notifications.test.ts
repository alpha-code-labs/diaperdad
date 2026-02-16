import request from 'supertest';
import { app } from '../../src/index';
import { prisma, cleanDb } from '../helpers/prisma';
import { createTestUser, TestUser } from '../helpers/auth';
import { createNotification } from '../helpers/fixtures';

describe('Notification Routes', () => {
  let user: TestUser;

  beforeEach(async () => {
    await cleanDb();
    user = await createTestUser();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  // =========================================================================
  // GET /api/notifications
  // =========================================================================

  describe('GET /api/notifications', () => {
    it('should return paginated notifications for authenticated user', async () => {
      await createNotification(user.id);
      await createNotification(user.id, { title: 'Second Notification' });

      const res = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${user.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();
    });

    it('should return 401 without auth token', async () => {
      const res = await request(app).get('/api/notifications');

      expect(res.status).toBe(401);
    });

    it('should support unreadOnly filter', async () => {
      await createNotification(user.id);

      const res = await request(app)
        .get('/api/notifications?unreadOnly=true')
        .set('Authorization', `Bearer ${user.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  // =========================================================================
  // GET /api/notifications/count
  // =========================================================================

  describe('GET /api/notifications/count', () => {
    it('should return unread notification count', async () => {
      await createNotification(user.id);
      await createNotification(user.id, { title: 'Another unread' });

      const res = await request(app)
        .get('/api/notifications/count')
        .set('Authorization', `Bearer ${user.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(typeof res.body.data.count).toBe('number');
    });

    it('should return 401 without auth token', async () => {
      const res = await request(app).get('/api/notifications/count');

      expect(res.status).toBe(401);
    });
  });

  // =========================================================================
  // PUT /api/notifications/:id/read
  // =========================================================================

  describe('PUT /api/notifications/:id/read', () => {
    it('should mark a notification as read', async () => {
      const notification = await createNotification(user.id);

      const res = await request(app)
        .put(`/api/notifications/${notification.id}/read`)
        .set('Authorization', `Bearer ${user.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.notification).toBeDefined();
    });

    it('should return 401 without auth token', async () => {
      const notification = await createNotification(user.id);

      const res = await request(app).put(`/api/notifications/${notification.id}/read`);

      expect(res.status).toBe(401);
    });

    it('should return 400 for invalid UUID', async () => {
      const res = await request(app)
        .put('/api/notifications/not-a-uuid/read')
        .set('Authorization', `Bearer ${user.accessToken}`);

      expect(res.status).toBe(400);
    });
  });

  // =========================================================================
  // PUT /api/notifications/read-all
  // =========================================================================

  describe('PUT /api/notifications/read-all', () => {
    it('should mark all notifications as read', async () => {
      await createNotification(user.id);
      await createNotification(user.id, { title: 'Notification 2' });

      const res = await request(app)
        .put('/api/notifications/read-all')
        .set('Authorization', `Bearer ${user.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should return 401 without auth token', async () => {
      const res = await request(app).put('/api/notifications/read-all');

      expect(res.status).toBe(401);
    });
  });
});
