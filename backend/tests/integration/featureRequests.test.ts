import request from 'supertest';
import { app } from '../../src/index';
import { prisma, cleanDb } from '../helpers/prisma';
import { createTestUser, createAdminUser, TestUser } from '../helpers/auth';

describe('Feature Request Routes', () => {
  let user: TestUser;

  beforeEach(async () => {
    await cleanDb();
    user = await createTestUser();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  // =========================================================================
  // POST /api/feature-requests
  // =========================================================================

  describe('POST /api/feature-requests', () => {
    it('should allow authenticated user to submit a feature request', async () => {
      const res = await request(app)
        .post('/api/feature-requests')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({ content: 'It would be great to have a dark mode for late-night browsing.' });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.featureRequest).toBeDefined();
    });

    it('should return 401 without auth token', async () => {
      const res = await request(app)
        .post('/api/feature-requests')
        .send({ content: 'Feature without auth' });

      expect(res.status).toBe(401);
    });

    it('should return 400 when content is empty', async () => {
      const res = await request(app)
        .post('/api/feature-requests')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({ content: '' });

      expect(res.status).toBe(400);
    });

    it('should return 400 when content is missing', async () => {
      const res = await request(app)
        .post('/api/feature-requests')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({});

      expect(res.status).toBe(400);
    });

    it('should return 400 when content exceeds max length', async () => {
      const longContent = 'x'.repeat(5001);

      const res = await request(app)
        .post('/api/feature-requests')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({ content: longContent });

      expect(res.status).toBe(400);
    });
  });
});
