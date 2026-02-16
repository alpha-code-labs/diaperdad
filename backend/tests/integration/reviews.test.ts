import request from 'supertest';
import { app } from '../../src/index';
import { prisma, cleanDb } from '../helpers/prisma';
import { createTestUser, TestUser } from '../helpers/auth';
import { createReview, createReviewCategory } from '../helpers/fixtures';

describe('Review Routes', () => {
  let user: TestUser;

  beforeEach(async () => {
    await cleanDb();
    user = await createTestUser();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  // =========================================================================
  // GET /api/reviews
  // =========================================================================

  describe('GET /api/reviews', () => {
    it('should return a list of reviews (public)', async () => {
      await createReview(user.id);

      const res = await request(app).get('/api/reviews');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();
    });

    it('should support pagination and sorting', async () => {
      const res = await request(app).get('/api/reviews?page=1&limit=10&sort=recent');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should filter by category slug', async () => {
      const category = await createReviewCategory('Strollers');
      await createReview(user.id, { categoryId: category.id });

      const res = await request(app).get(`/api/reviews?category=${category.slug}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  // =========================================================================
  // GET /api/reviews/:id
  // =========================================================================

  describe('GET /api/reviews/:id', () => {
    it('should return a single review by ID', async () => {
      const review = await createReview(user.id);

      const res = await request(app).get(`/api/reviews/${review.id}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.review).toBeDefined();
    });

    it('should return 400 for invalid UUID', async () => {
      const res = await request(app).get('/api/reviews/not-a-valid-uuid');

      expect(res.status).toBe(400);
    });
  });

  // =========================================================================
  // POST /api/reviews
  // =========================================================================

  describe('POST /api/reviews', () => {
    it('should allow authenticated user to create a review', async () => {
      const res = await request(app)
        .post('/api/reviews')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({
          title: 'Best Stroller Ever',
          body: 'This stroller is amazing for everyday use and long walks in the park.',
          rating: 5,
          productName: 'SuperStroller 3000',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.review).toBeDefined();
    });

    it('should return 401 without auth token', async () => {
      const res = await request(app)
        .post('/api/reviews')
        .send({
          title: 'No Auth Review',
          body: 'Should not work without an authentication token at all.',
          rating: 3,
          productName: 'Some Product',
        });

      expect(res.status).toBe(401);
    });

    it('should return 400 when required fields are missing', async () => {
      const res = await request(app)
        .post('/api/reviews')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({ title: 'Incomplete' });

      expect(res.status).toBe(400);
    });

    it('should return 400 when rating is out of range', async () => {
      const res = await request(app)
        .post('/api/reviews')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({
          title: 'Bad Rating Review',
          body: 'This review has an invalid rating that should be rejected.',
          rating: 10,
          productName: 'Some Product',
        });

      expect(res.status).toBe(400);
    });
  });

  // =========================================================================
  // POST /api/reviews/:id/affiliate-click
  // =========================================================================

  describe('POST /api/reviews/:id/affiliate-click', () => {
    it('should track an affiliate click', async () => {
      const review = await createReview(user.id, {
        affiliateLink: 'https://example.com/buy',
      });

      const res = await request(app).post(`/api/reviews/${review.id}/affiliate-click`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should return 400 for invalid UUID', async () => {
      const res = await request(app).post('/api/reviews/not-a-uuid/affiliate-click');

      expect(res.status).toBe(400);
    });
  });
});
