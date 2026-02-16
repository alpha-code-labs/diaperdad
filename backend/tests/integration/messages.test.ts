import request from 'supertest';
import { app } from '../../src/index';
import { prisma, cleanDb } from '../helpers/prisma';
import { createTestUser, TestUser } from '../helpers/auth';

describe('Message Routes', () => {
  let user: TestUser;
  let otherUser: TestUser;

  beforeEach(async () => {
    await cleanDb();
    user = await createTestUser();
    otherUser = await createTestUser({ email: 'other@test.com', displayName: 'Other Dad' });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  // =========================================================================
  // GET /api/messages/conversations
  // =========================================================================

  describe('GET /api/messages/conversations', () => {
    it('should return conversations for authenticated user', async () => {
      const res = await request(app)
        .get('/api/messages/conversations')
        .set('Authorization', `Bearer ${user.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.conversations).toBeDefined();
      expect(Array.isArray(res.body.data.conversations)).toBe(true);
    });

    it('should return 401 without auth token', async () => {
      const res = await request(app).get('/api/messages/conversations');

      expect(res.status).toBe(401);
    });
  });

  // =========================================================================
  // POST /api/messages/conversations
  // =========================================================================

  describe('POST /api/messages/conversations', () => {
    it('should create a new conversation', async () => {
      const res = await request(app)
        .post('/api/messages/conversations')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({ participantIds: [otherUser.id] });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.conversation).toBeDefined();
    });

    it('should return 401 without auth token', async () => {
      const res = await request(app)
        .post('/api/messages/conversations')
        .send({ participantIds: [otherUser.id] });

      expect(res.status).toBe(401);
    });

    it('should return 400 when participantIds is missing', async () => {
      const res = await request(app)
        .post('/api/messages/conversations')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({});

      expect(res.status).toBe(400);
    });

    it('should return 400 when participantIds contains invalid UUIDs', async () => {
      const res = await request(app)
        .post('/api/messages/conversations')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({ participantIds: ['not-a-uuid'] });

      expect(res.status).toBe(400);
    });
  });

  // =========================================================================
  // GET /api/messages/conversations/:id
  // =========================================================================

  describe('GET /api/messages/conversations/:id', () => {
    it('should return messages for a conversation', async () => {
      // First create a conversation
      const createRes = await request(app)
        .post('/api/messages/conversations')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({ participantIds: [otherUser.id] });

      const conversationId = createRes.body.data.conversation.id;

      const res = await request(app)
        .get(`/api/messages/conversations/${conversationId}`)
        .set('Authorization', `Bearer ${user.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should return 401 without auth token', async () => {
      const res = await request(app).get(
        '/api/messages/conversations/00000000-0000-0000-0000-000000000000',
      );

      expect(res.status).toBe(401);
    });

    it('should return 400 for invalid conversation UUID', async () => {
      const res = await request(app)
        .get('/api/messages/conversations/invalid-id')
        .set('Authorization', `Bearer ${user.accessToken}`);

      expect(res.status).toBe(400);
    });
  });

  // =========================================================================
  // POST /api/messages/conversations/:id/messages
  // =========================================================================

  describe('POST /api/messages/conversations/:id/messages', () => {
    it('should send a message in a conversation', async () => {
      // Create a conversation first
      const createRes = await request(app)
        .post('/api/messages/conversations')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({ participantIds: [otherUser.id] });

      const conversationId = createRes.body.data.conversation.id;

      const res = await request(app)
        .post(`/api/messages/conversations/${conversationId}/messages`)
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({ body: 'Hello fellow dad!' });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.message).toBeDefined();
    });

    it('should return 401 without auth token', async () => {
      const res = await request(app)
        .post('/api/messages/conversations/00000000-0000-0000-0000-000000000000/messages')
        .send({ body: 'No auth message' });

      expect(res.status).toBe(401);
    });

    it('should return 400 when body is missing', async () => {
      const createRes = await request(app)
        .post('/api/messages/conversations')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({ participantIds: [otherUser.id] });

      const conversationId = createRes.body.data.conversation.id;

      const res = await request(app)
        .post(`/api/messages/conversations/${conversationId}/messages`)
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({});

      expect(res.status).toBe(400);
    });
  });
});
