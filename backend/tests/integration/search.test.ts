import request from 'supertest';
import { app } from '../../src/index';
import { prisma, cleanDb } from '../helpers/prisma';
import { createTestUser, TestUser } from '../helpers/auth';
import { createPost, createArticle, createArticleCategory, createGroup } from '../helpers/fixtures';

describe('Search Routes', () => {
  let user: TestUser;

  beforeEach(async () => {
    await cleanDb();
    user = await createTestUser();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  // =========================================================================
  // GET /api/search
  // =========================================================================

  describe('GET /api/search', () => {
    it('should return search results for a valid query', async () => {
      // Seed some data to search through
      await createPost(user.id, { title: 'Diaper changing tips' });

      const res = await request(app).get('/api/search?q=diaper');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();
    });

    it('should return 400 when query parameter is missing', async () => {
      const res = await request(app).get('/api/search');

      expect(res.status).toBe(400);
    });

    it('should support type filter for posts', async () => {
      await createPost(user.id, { title: 'Baby sleep schedule' });

      const res = await request(app).get('/api/search?q=baby&type=posts');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should support type filter for articles', async () => {
      const category = await createArticleCategory();
      await createArticle(user.id, category.id, { title: 'Feeding guide for dads' });

      const res = await request(app).get('/api/search?q=feeding&type=articles');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should return 400 for invalid type filter', async () => {
      const res = await request(app).get('/api/search?q=test&type=invalid');

      expect(res.status).toBe(400);
    });

    it('should support pagination', async () => {
      const res = await request(app).get('/api/search?q=dad&page=1&limit=5');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });
});
