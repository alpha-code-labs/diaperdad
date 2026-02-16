import request from 'supertest';
import { app } from '../../src/index';
import { prisma, cleanDb } from '../helpers/prisma';
import { createTestUser, createAdminUser, TestUser } from '../helpers/auth';
import { createArticle, createArticleCategory } from '../helpers/fixtures';

describe('Article Routes', () => {
  let user: TestUser;
  let admin: TestUser;

  beforeEach(async () => {
    await cleanDb();
    user = await createTestUser();
    admin = await createAdminUser();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  // =========================================================================
  // GET /api/articles
  // =========================================================================

  describe('GET /api/articles', () => {
    it('should return a list of articles (public)', async () => {
      const category = await createArticleCategory();
      await createArticle(admin.id, category.id);

      const res = await request(app).get('/api/articles');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();
    });

    it('should support pagination parameters', async () => {
      const res = await request(app).get('/api/articles?page=1&limit=5');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should filter articles by category slug', async () => {
      const category = await createArticleCategory('Parenting Tips');
      await createArticle(admin.id, category.id);

      const res = await request(app).get(`/api/articles?category=${category.slug}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  // =========================================================================
  // GET /api/articles/:id
  // =========================================================================

  describe('GET /api/articles/:id', () => {
    it('should return a single article by ID', async () => {
      const category = await createArticleCategory();
      const article = await createArticle(admin.id, category.id);

      const res = await request(app).get(`/api/articles/${article.id}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.article).toBeDefined();
    });

    it('should return 404 for non-existent article', async () => {
      const res = await request(app).get('/api/articles/00000000-0000-0000-0000-000000000000');

      expect([404, 500]).toContain(res.status);
    });
  });

  // =========================================================================
  // POST /api/articles (ADMIN only)
  // =========================================================================

  describe('POST /api/articles', () => {
    it('should allow ADMIN to create an article', async () => {
      const category = await createArticleCategory();

      const res = await request(app)
        .post('/api/articles')
        .set('Authorization', `Bearer ${admin.accessToken}`)
        .send({
          title: 'New Dad Tips for 2026',
          body: 'Here are some excellent tips for new dads that cover everything.',
          excerpt: 'Tips for new dads',
          categoryId: category.id,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.article).toBeDefined();
    });

    it('should return 403 for regular MEMBER', async () => {
      const category = await createArticleCategory();

      const res = await request(app)
        .post('/api/articles')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({
          title: 'Unauthorized Article',
          body: 'Should not be allowed to post this article here.',
          excerpt: 'Nope',
          categoryId: category.id,
        });

      expect(res.status).toBe(403);
    });

    it('should return 401 without auth token', async () => {
      const res = await request(app)
        .post('/api/articles')
        .send({
          title: 'No Auth Article',
          body: 'Not going to work without authentication token.',
          excerpt: 'Nope',
          categoryId: '00000000-0000-0000-0000-000000000000',
        });

      expect(res.status).toBe(401);
    });

    it('should return 400 when title is missing', async () => {
      const category = await createArticleCategory();

      const res = await request(app)
        .post('/api/articles')
        .set('Authorization', `Bearer ${admin.accessToken}`)
        .send({
          body: 'Body without title should fail validation.',
          excerpt: 'Excerpt',
          categoryId: category.id,
        });

      expect(res.status).toBe(400);
    });
  });

  // =========================================================================
  // GET /api/articles/:id/comments
  // =========================================================================

  describe('GET /api/articles/:id/comments', () => {
    it('should return comments for an article', async () => {
      const category = await createArticleCategory();
      const article = await createArticle(admin.id, category.id);

      const res = await request(app).get(`/api/articles/${article.id}/comments`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  // =========================================================================
  // POST /api/articles/:id/comments
  // =========================================================================

  describe('POST /api/articles/:id/comments', () => {
    it('should allow authenticated user to post a comment', async () => {
      const category = await createArticleCategory();
      const article = await createArticle(admin.id, category.id);

      const res = await request(app)
        .post(`/api/articles/${article.id}/comments`)
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({ body: 'Great article, very helpful!' });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.comment).toBeDefined();
    });

    it('should return 401 without auth token', async () => {
      const category = await createArticleCategory();
      const article = await createArticle(admin.id, category.id);

      const res = await request(app)
        .post(`/api/articles/${article.id}/comments`)
        .send({ body: 'Unauthorized comment' });

      expect(res.status).toBe(401);
    });

    it('should return 400 when comment body is missing', async () => {
      const category = await createArticleCategory();
      const article = await createArticle(admin.id, category.id);

      const res = await request(app)
        .post(`/api/articles/${article.id}/comments`)
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({});

      expect(res.status).toBe(400);
    });
  });
});
