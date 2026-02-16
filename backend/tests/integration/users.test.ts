import request from 'supertest';
import { app } from '../../src/index';
import { prisma, cleanDb } from '../helpers/prisma';
import { createTestUser, TestUser } from '../helpers/auth';
import { createEvent, createArticle, createArticleCategory, createGroup } from '../helpers/fixtures';

describe('User Routes', () => {
  let user: TestUser;

  beforeEach(async () => {
    await cleanDb();
    user = await createTestUser();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  // =========================================================================
  // GET /api/users/me/dashboard-feed
  // =========================================================================

  describe('GET /api/users/me/dashboard-feed', () => {
    it('should return dashboard feed for authenticated user', async () => {
      const res = await request(app)
        .get('/api/users/me/dashboard-feed')
        .set('Authorization', `Bearer ${user.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();
    });

    it('should return 401 without auth token', async () => {
      const res = await request(app).get('/api/users/me/dashboard-feed');

      expect(res.status).toBe(401);
    });
  });

  // =========================================================================
  // GET /api/users/me/stats
  // =========================================================================

  describe('GET /api/users/me/stats', () => {
    it('should return stats for the authenticated user', async () => {
      const res = await request(app)
        .get('/api/users/me/stats')
        .set('Authorization', `Bearer ${user.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();
    });

    it('should return 401 without auth token', async () => {
      const res = await request(app).get('/api/users/me/stats');

      expect(res.status).toBe(401);
    });
  });

  // =========================================================================
  // GET /api/users/:id
  // =========================================================================

  describe('GET /api/users/:id', () => {
    it('should return a user by ID', async () => {
      const res = await request(app)
        .get(`/api/users/${user.id}`)
        .set('Authorization', `Bearer ${user.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user).toBeDefined();
    });

    it('should return 401 without auth token', async () => {
      const res = await request(app).get(`/api/users/${user.id}`);

      expect(res.status).toBe(401);
    });

    it('should return 400 for invalid UUID', async () => {
      const res = await request(app)
        .get('/api/users/not-a-uuid')
        .set('Authorization', `Bearer ${user.accessToken}`);

      expect(res.status).toBe(400);
    });
  });

  // =========================================================================
  // PUT /api/users/me
  // =========================================================================

  describe('PUT /api/users/me', () => {
    it('should update the authenticated user profile', async () => {
      const res = await request(app)
        .put('/api/users/me')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({ displayName: 'Updated Dad', bio: 'A great dad!' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user).toBeDefined();
    });

    it('should return 401 without auth token', async () => {
      const res = await request(app)
        .put('/api/users/me')
        .send({ displayName: 'No Auth' });

      expect(res.status).toBe(401);
    });

    it('should reject displayName shorter than 2 characters', async () => {
      const res = await request(app)
        .put('/api/users/me')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({ displayName: 'A' });

      expect(res.status).toBe(400);
    });

    it('should allow updating dadType with a valid value', async () => {
      const res = await request(app)
        .put('/api/users/me')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({ dadType: 'STAY_AT_HOME_DAD' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  // =========================================================================
  // PATCH /api/users/me/profile-visibility
  // =========================================================================

  describe('PATCH /api/users/me/profile-visibility', () => {
    it('should update profile visibility to false', async () => {
      const res = await request(app)
        .patch('/api/users/me/profile-visibility')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({ isProfilePublic: false });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user).toBeDefined();
    });

    it('should return 401 without auth token', async () => {
      const res = await request(app)
        .patch('/api/users/me/profile-visibility')
        .send({ isProfilePublic: true });

      expect(res.status).toBe(401);
    });

    it('should reject non-boolean value', async () => {
      const res = await request(app)
        .patch('/api/users/me/profile-visibility')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({ isProfilePublic: 'yes' });

      expect(res.status).toBe(400);
    });
  });
});
