import request from 'supertest';
import { app } from '../../src/index';
import { prisma, cleanDb } from '../helpers/prisma';
import { createTestUser, createAdminUser, TestUser } from '../helpers/auth';
import { createForumCategory } from '../helpers/fixtures';

describe('Category Routes', () => {
  beforeEach(async () => {
    await cleanDb();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  // =========================================================================
  // GET /api/categories
  // =========================================================================

  describe('GET /api/categories', () => {
    it('should return a list of forum categories (public)', async () => {
      await createForumCategory('Newborn Care');
      await createForumCategory('Toddler Tips');

      const res = await request(app).get('/api/categories');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBe(2);
    });

    it('should return an empty array when no categories exist', async () => {
      const res = await request(app).get('/api/categories');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBe(0);
    });

    it('should include category fields (id, name, slug, description)', async () => {
      await createForumCategory('Sleep Training');

      const res = await request(app).get('/api/categories');

      expect(res.status).toBe(200);
      const category = res.body.data[0];
      expect(category).toHaveProperty('id');
      expect(category).toHaveProperty('name');
      expect(category).toHaveProperty('slug');
      expect(category).toHaveProperty('description');
    });

    it('should not require authentication', async () => {
      // No Authorization header set — should still work
      const res = await request(app).get('/api/categories');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  // =========================================================================
  // GET /api/categories/:slug
  // =========================================================================

  describe('GET /api/categories/:slug', () => {
    it('should return a single category by slug', async () => {
      const category = await createForumCategory('Feeding Advice');

      const res = await request(app).get(`/api/categories/${category.slug}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Feeding Advice');
    });

    it('should return 404 for non-existent slug', async () => {
      const res = await request(app).get('/api/categories/non-existent-slug');

      expect(res.status).toBe(404);
    });
  });
});
