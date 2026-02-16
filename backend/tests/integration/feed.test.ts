import request from 'supertest';
import { app } from '../../src/index';
import { prisma, cleanDb } from '../helpers/prisma';
import { createTestUser, TestUser } from '../helpers/auth';
import { createPost, createEvent, createArticle, createArticleCategory } from '../helpers/fixtures';

describe('Feed Routes', () => {
  let user: TestUser;

  beforeEach(async () => {
    await cleanDb();
    user = await createTestUser();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  // =========================================================================
  // GET /api/feed
  // =========================================================================

  describe('GET /api/feed', () => {
    it('should return a feed without authentication (optionalAuth)', async () => {
      const res = await request(app).get('/api/feed');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();
    });

    it('should return a feed with authentication', async () => {
      const res = await request(app)
        .get('/api/feed')
        .set('Authorization', `Bearer ${user.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();
    });

    it('should return feed items when content exists', async () => {
      await createPost(user.id, { title: 'Feed post about diapers' });
      await createEvent(user.id);
      const category = await createArticleCategory();
      await createArticle(user.id, category.id);

      const res = await request(app).get('/api/feed');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should support pagination parameters', async () => {
      const res = await request(app).get('/api/feed?page=1&limit=5');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should reject invalid limit value', async () => {
      const res = await request(app).get('/api/feed?limit=999');

      expect(res.status).toBe(400);
    });

    it('should still work with an invalid token (optionalAuth silently ignores)', async () => {
      const res = await request(app)
        .get('/api/feed')
        .set('Authorization', 'Bearer invalid-token-here');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });
});
