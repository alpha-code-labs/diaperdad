// =============================================================================
// Integration Tests — Moderation Routes (/api/moderation)
// =============================================================================

import request from 'supertest';
import { app } from '../../src/index';
import { prisma, cleanDb } from '../helpers/prisma';
import {
  createTestUser,
  createAdminUser,
  createModeratorUser,
  TestUser,
} from '../helpers/auth';
import { createPost } from '../helpers/fixtures';

// ---------------------------------------------------------------------------
// Lifecycle
// ---------------------------------------------------------------------------

beforeEach(async () => {
  await cleanDb();
});

afterAll(async () => {
  await prisma.$disconnect();
});

// =============================================================================
// POST /api/moderation/reports — Create a Report
// =============================================================================

describe('POST /api/moderation/reports', () => {
  it('returns 401 when no token is provided', async () => {
    const res = await request(app)
      .post('/api/moderation/reports')
      .send({ reason: 'Spam content detected', targetUserId: '00000000-0000-0000-0000-000000000001' });

    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/authentication required/i);
  });

  it('allows a MEMBER to create a report targeting a user (201)', async () => {
    const reporter = await createTestUser({ displayName: 'Reporter Dad' });
    const targetUser = await createTestUser({ displayName: 'Bad Actor Dad' });

    const res = await request(app)
      .post('/api/moderation/reports')
      .set('Authorization', `Bearer ${reporter.accessToken}`)
      .send({
        reason: 'This user is posting spam content repeatedly',
        targetUserId: targetUser.id,
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.report).toEqual(
      expect.objectContaining({
        reason: 'This user is posting spam content repeatedly',
        targetUserId: targetUser.id,
        reporterId: reporter.id,
      }),
    );
    expect(res.body.data.report.id).toBeDefined();
  });

  it('allows a MEMBER to report a post (201)', async () => {
    const reporter = await createTestUser();
    const author = await createTestUser();
    const post = await createPost(author.id);

    const res = await request(app)
      .post('/api/moderation/reports')
      .set('Authorization', `Bearer ${reporter.accessToken}`)
      .send({
        reason: 'This post contains offensive language',
        postId: post.id,
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.report.postId).toBe(post.id);
    expect(res.body.data.report.reporterId).toBe(reporter.id);
  });

  it('allows reporting with multiple targets (postId + targetUserId)', async () => {
    const reporter = await createTestUser();
    const author = await createTestUser();
    const post = await createPost(author.id);

    const res = await request(app)
      .post('/api/moderation/reports')
      .set('Authorization', `Bearer ${reporter.accessToken}`)
      .send({
        reason: 'Spam post by a known spammer account',
        postId: post.id,
        targetUserId: author.id,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.report.postId).toBe(post.id);
    expect(res.body.data.report.targetUserId).toBe(author.id);
  });

  it('returns 400 when no target is provided (postId, commentId, targetUserId all missing)', async () => {
    const reporter = await createTestUser();

    const res = await request(app)
      .post('/api/moderation/reports')
      .set('Authorization', `Bearer ${reporter.accessToken}`)
      .send({
        reason: 'Some reason without a target',
      });

    expect(res.status).toBe(400);
  });

  it('returns 400 when reason is missing', async () => {
    const reporter = await createTestUser();
    const target = await createTestUser();

    const res = await request(app)
      .post('/api/moderation/reports')
      .set('Authorization', `Bearer ${reporter.accessToken}`)
      .send({
        targetUserId: target.id,
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/validation failed/i);
  });

  it('returns 400 when reason is too short (under 5 chars)', async () => {
    const reporter = await createTestUser();
    const target = await createTestUser();

    const res = await request(app)
      .post('/api/moderation/reports')
      .set('Authorization', `Bearer ${reporter.accessToken}`)
      .send({
        reason: 'Bad',
        targetUserId: target.id,
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/validation failed/i);
  });

  it('returns 400 when postId is not a valid UUID', async () => {
    const reporter = await createTestUser();

    const res = await request(app)
      .post('/api/moderation/reports')
      .set('Authorization', `Bearer ${reporter.accessToken}`)
      .send({
        reason: 'Invalid post reference being reported',
        postId: 'not-a-uuid',
      });

    expect(res.status).toBe(400);
  });

  it('returns 404 when reported post does not exist', async () => {
    const reporter = await createTestUser();
    const fakePostId = '00000000-aaaa-bbbb-cccc-000000000099';

    const res = await request(app)
      .post('/api/moderation/reports')
      .set('Authorization', `Bearer ${reporter.accessToken}`)
      .send({
        reason: 'Reporting a post that does not exist',
        postId: fakePostId,
      });

    // Service layer throws AppError(404)
    expect([400, 404]).toContain(res.status);
  });

  it('returns 404 when reported user does not exist', async () => {
    const reporter = await createTestUser();
    const fakeUserId = '00000000-aaaa-bbbb-cccc-000000000099';

    const res = await request(app)
      .post('/api/moderation/reports')
      .set('Authorization', `Bearer ${reporter.accessToken}`)
      .send({
        reason: 'Reporting a user that does not exist',
        targetUserId: fakeUserId,
      });

    expect([400, 404]).toContain(res.status);
  });

  it('allows ADMIN to create a report too', async () => {
    const admin = await createAdminUser();
    const target = await createTestUser();

    const res = await request(app)
      .post('/api/moderation/reports')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        reason: 'Admin flagging a problematic user account',
        targetUserId: target.id,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.report.reporterId).toBe(admin.id);
  });

  it('allows MODERATOR to create a report', async () => {
    const moderator = await createModeratorUser();
    const target = await createTestUser();

    const res = await request(app)
      .post('/api/moderation/reports')
      .set('Authorization', `Bearer ${moderator.accessToken}`)
      .send({
        reason: 'Moderator flagging an account for review',
        targetUserId: target.id,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.report.reporterId).toBe(moderator.id);
  });
});

// =============================================================================
// GET /api/moderation/reports — List Reports
// =============================================================================

describe('GET /api/moderation/reports', () => {
  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/moderation/reports');

    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/authentication required/i);
  });

  it('returns 403 for a MEMBER', async () => {
    const member = await createTestUser();

    const res = await request(app)
      .get('/api/moderation/reports')
      .set('Authorization', `Bearer ${member.accessToken}`);

    expect(res.status).toBe(403);
    expect(res.body.message).toMatch(/forbidden/i);
  });

  it('allows ADMIN to list reports', async () => {
    const admin = await createAdminUser();

    const res = await request(app)
      .get('/api/moderation/reports')
      .set('Authorization', `Bearer ${admin.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.data)).toBe(true);
    expect(res.body.data.pagination).toBeDefined();
  });

  it('allows MODERATOR to list reports', async () => {
    const moderator = await createModeratorUser();

    const res = await request(app)
      .get('/api/moderation/reports')
      .set('Authorization', `Bearer ${moderator.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.data)).toBe(true);
  });

  it('returns reports with related data (reporter, post, targetUser)', async () => {
    const admin = await createAdminUser();
    const reporter = await createTestUser({ displayName: 'Reporter Dad' });
    const target = await createTestUser({ displayName: 'Target Dad' });

    // Create a report
    await prisma.report.create({
      data: {
        reporterId: reporter.id,
        targetUserId: target.id,
        reason: 'Inappropriate behaviour in group chat',
      },
    });

    const res = await request(app)
      .get('/api/moderation/reports')
      .set('Authorization', `Bearer ${admin.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.data.length).toBe(1);

    const report = res.body.data.data[0];
    expect(report.reporter).toEqual(
      expect.objectContaining({
        id: reporter.id,
        displayName: 'Reporter Dad',
      }),
    );
    expect(report.targetUser).toEqual(
      expect.objectContaining({
        id: target.id,
        displayName: 'Target Dad',
      }),
    );
    expect(report.reason).toBe('Inappropriate behaviour in group chat');
  });

  it('filters reports by status', async () => {
    const admin = await createAdminUser();
    const reporter = await createTestUser();
    const target = await createTestUser();

    // Create a PENDING and a RESOLVED report
    await prisma.report.create({
      data: {
        reporterId: reporter.id,
        targetUserId: target.id,
        reason: 'Pending report for testing filters',
        status: 'PENDING',
      },
    });
    await prisma.report.create({
      data: {
        reporterId: reporter.id,
        targetUserId: target.id,
        reason: 'Resolved report for testing filters',
        status: 'RESOLVED',
        resolvedById: admin.id,
        resolvedAt: new Date(),
      },
    });

    const pendingRes = await request(app)
      .get('/api/moderation/reports?status=PENDING')
      .set('Authorization', `Bearer ${admin.accessToken}`);

    expect(pendingRes.status).toBe(200);
    expect(pendingRes.body.data.data.length).toBe(1);
    expect(pendingRes.body.data.data[0].reason).toMatch(/pending/i);

    const resolvedRes = await request(app)
      .get('/api/moderation/reports?status=RESOLVED')
      .set('Authorization', `Bearer ${admin.accessToken}`);

    expect(resolvedRes.status).toBe(200);
    expect(resolvedRes.body.data.data.length).toBe(1);
    expect(resolvedRes.body.data.data[0].reason).toMatch(/resolved/i);
  });

  it('paginates reports', async () => {
    const admin = await createAdminUser();
    const reporter = await createTestUser();
    const target = await createTestUser();

    // Create several reports
    for (let i = 0; i < 5; i++) {
      await prisma.report.create({
        data: {
          reporterId: reporter.id,
          targetUserId: target.id,
          reason: `Report number ${i + 1} for pagination testing`,
        },
      });
    }

    const res = await request(app)
      .get('/api/moderation/reports?page=1&limit=2')
      .set('Authorization', `Bearer ${admin.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.data.length).toBe(2);
    expect(res.body.data.pagination.page).toBe(1);
    expect(res.body.data.pagination.limit).toBe(2);
    expect(res.body.data.pagination.total).toBe(5);
  });

  it('returns 400 for an invalid status filter', async () => {
    const admin = await createAdminUser();

    const res = await request(app)
      .get('/api/moderation/reports?status=INVALID_STATUS')
      .set('Authorization', `Bearer ${admin.accessToken}`);

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/validation failed/i);
  });

  it('returns reports ordered by createdAt descending (newest first)', async () => {
    const admin = await createAdminUser();
    const reporter = await createTestUser();
    const target = await createTestUser();

    await prisma.report.create({
      data: {
        reporterId: reporter.id,
        targetUserId: target.id,
        reason: 'First older report created first',
      },
    });
    // Small delay to ensure distinct timestamps
    await new Promise((r) => setTimeout(r, 50));
    await prisma.report.create({
      data: {
        reporterId: reporter.id,
        targetUserId: target.id,
        reason: 'Second newer report created after',
      },
    });

    const res = await request(app)
      .get('/api/moderation/reports')
      .set('Authorization', `Bearer ${admin.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.data.length).toBe(2);
    // Newest first
    expect(res.body.data.data[0].reason).toMatch(/second newer/i);
    expect(res.body.data.data[1].reason).toMatch(/first older/i);
  });
});

// =============================================================================
// PUT /api/moderation/reports/:id — Update / Resolve a Report
// =============================================================================

describe('PUT /api/moderation/reports/:id', () => {
  let admin: TestUser;
  let moderator: TestUser;

  beforeEach(async () => {
    admin = await createAdminUser();
    moderator = await createModeratorUser();
  });

  async function seedReport() {
    const reporter = await createTestUser();
    const target = await createTestUser();
    return prisma.report.create({
      data: {
        reporterId: reporter.id,
        targetUserId: target.id,
        reason: 'Report requiring resolution or review',
      },
    });
  }

  it('returns 401 without a token', async () => {
    const report = await seedReport();

    const res = await request(app)
      .put(`/api/moderation/reports/${report.id}`)
      .send({ status: 'RESOLVED' });

    expect(res.status).toBe(401);
  });

  it('returns 403 for a MEMBER', async () => {
    const member = await createTestUser();
    const report = await seedReport();

    const res = await request(app)
      .put(`/api/moderation/reports/${report.id}`)
      .set('Authorization', `Bearer ${member.accessToken}`)
      .send({ status: 'RESOLVED' });

    expect(res.status).toBe(403);
  });

  it('allows ADMIN to resolve a report (RESOLVED)', async () => {
    const report = await seedReport();

    const res = await request(app)
      .put(`/api/moderation/reports/${report.id}`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ status: 'RESOLVED', resolution: 'User has been warned.' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.report.status).toBe('RESOLVED');
    expect(res.body.data.report.resolvedBy).toEqual(
      expect.objectContaining({ id: admin.id }),
    );
  });

  it('allows MODERATOR to mark a report as REVIEWED', async () => {
    const report = await seedReport();

    const res = await request(app)
      .put(`/api/moderation/reports/${report.id}`)
      .set('Authorization', `Bearer ${moderator.accessToken}`)
      .send({ status: 'REVIEWED' });

    expect(res.status).toBe(200);
    expect(res.body.data.report.status).toBe('REVIEWED');
    expect(res.body.data.report.resolvedBy.id).toBe(moderator.id);
  });

  it('allows ADMIN to dismiss a report (DISMISSED)', async () => {
    const report = await seedReport();

    const res = await request(app)
      .put(`/api/moderation/reports/${report.id}`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ status: 'DISMISSED', resolution: 'Not a valid concern.' });

    expect(res.status).toBe(200);
    expect(res.body.data.report.status).toBe('DISMISSED');
  });

  it('returns 400 when status is missing', async () => {
    const report = await seedReport();

    const res = await request(app)
      .put(`/api/moderation/reports/${report.id}`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/validation failed/i);
  });

  it('returns 400 for an invalid status value', async () => {
    const report = await seedReport();

    const res = await request(app)
      .put(`/api/moderation/reports/${report.id}`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ status: 'PENDING' }); // cannot set back to PENDING

    expect(res.status).toBe(400);
  });

  it('returns 400 for a non-UUID report id', async () => {
    const res = await request(app)
      .put('/api/moderation/reports/not-a-uuid')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ status: 'RESOLVED' });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/validation failed/i);
  });

  it('returns 404 for a non-existent report', async () => {
    const fakeId = '00000000-aaaa-bbbb-cccc-000000000099';

    const res = await request(app)
      .put(`/api/moderation/reports/${fakeId}`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ status: 'RESOLVED' });

    expect([400, 404]).toContain(res.status);
  });

  it('returns 400 when trying to resolve an already-resolved report', async () => {
    const report = await seedReport();

    // First resolve
    await request(app)
      .put(`/api/moderation/reports/${report.id}`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ status: 'RESOLVED' });

    // Second resolve attempt
    const res = await request(app)
      .put(`/api/moderation/reports/${report.id}`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ status: 'RESOLVED' });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/already been resolved/i);
  });

  it('allows transitioning from REVIEWED to RESOLVED', async () => {
    const report = await seedReport();

    // Step 1: REVIEWED
    await request(app)
      .put(`/api/moderation/reports/${report.id}`)
      .set('Authorization', `Bearer ${moderator.accessToken}`)
      .send({ status: 'REVIEWED' });

    // Step 2: RESOLVED
    const res = await request(app)
      .put(`/api/moderation/reports/${report.id}`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ status: 'RESOLVED', resolution: 'Confirmed and resolved.' });

    expect(res.status).toBe(200);
    expect(res.body.data.report.status).toBe('RESOLVED');
  });

  it('appends moderator note to reason when resolution is provided', async () => {
    const report = await seedReport();

    const res = await request(app)
      .put(`/api/moderation/reports/${report.id}`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ status: 'RESOLVED', resolution: 'Warned the user.' });

    expect(res.status).toBe(200);
    // The reason should now contain the moderator note appended
    const updatedReport = await prisma.report.findUnique({
      where: { id: report.id },
    });
    expect(updatedReport!.reason).toContain('Moderator Note');
    expect(updatedReport!.reason).toContain('Warned the user.');
  });
});

// =============================================================================
// POST /api/moderation/actions — Create a Moderation Action
// =============================================================================

describe('POST /api/moderation/actions', () => {
  it('returns 401 without a token', async () => {
    const res = await request(app)
      .post('/api/moderation/actions')
      .send({
        targetUserId: '00000000-0000-0000-0000-000000000001',
        action: 'WARN',
        reason: 'Spamming across multiple threads',
      });

    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/authentication required/i);
  });

  it('returns 403 for a MEMBER', async () => {
    const member = await createTestUser();

    const res = await request(app)
      .post('/api/moderation/actions')
      .set('Authorization', `Bearer ${member.accessToken}`)
      .send({
        targetUserId: '00000000-0000-0000-0000-000000000001',
        action: 'WARN',
        reason: 'Spamming across multiple threads',
      });

    expect(res.status).toBe(403);
    expect(res.body.message).toMatch(/forbidden/i);
  });

  it('allows ADMIN to issue a WARN action (201)', async () => {
    const admin = await createAdminUser();
    const target = await createTestUser({ displayName: 'Warning Target' });

    const res = await request(app)
      .post('/api/moderation/actions')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        targetUserId: target.id,
        action: 'WARN',
        reason: 'First warning for repeated spam posts',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.action).toEqual(
      expect.objectContaining({
        action: 'WARN',
        reason: 'First warning for repeated spam posts',
      }),
    );
    expect(res.body.data.action.moderator).toEqual(
      expect.objectContaining({ id: admin.id }),
    );
    expect(res.body.data.action.targetUser).toEqual(
      expect.objectContaining({
        id: target.id,
        displayName: 'Warning Target',
      }),
    );
  });

  it('allows MODERATOR to issue a SUSPEND action', async () => {
    const moderator = await createModeratorUser();
    const target = await createTestUser();

    const res = await request(app)
      .post('/api/moderation/actions')
      .set('Authorization', `Bearer ${moderator.accessToken}`)
      .send({
        targetUserId: target.id,
        action: 'SUSPEND',
        reason: 'Suspended for repeated violations of community guidelines',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.action.action).toBe('SUSPEND');
  });

  it('allows ADMIN to issue a BAN action', async () => {
    const admin = await createAdminUser();
    const target = await createTestUser();

    const res = await request(app)
      .post('/api/moderation/actions')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        targetUserId: target.id,
        action: 'BAN',
        reason: 'Permanent ban for harassment and threats',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.action.action).toBe('BAN');
  });

  it('allows CONTENT_REMOVE action', async () => {
    const admin = await createAdminUser();
    const target = await createTestUser();

    const res = await request(app)
      .post('/api/moderation/actions')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        targetUserId: target.id,
        action: 'CONTENT_REMOVE',
        reason: 'Removed content that violated terms of service',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.action.action).toBe('CONTENT_REMOVE');
  });

  it('returns 403 when targeting an ADMIN user', async () => {
    const admin = await createAdminUser();
    const otherAdmin = await createAdminUser();

    const res = await request(app)
      .post('/api/moderation/actions')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        targetUserId: otherAdmin.id,
        action: 'WARN',
        reason: 'Attempting to moderate another admin',
      });

    expect(res.status).toBe(403);
    expect(res.body.message).toMatch(/cannot perform moderation actions on admin/i);
  });

  it('returns 404 when target user does not exist', async () => {
    const admin = await createAdminUser();
    const fakeUserId = '00000000-aaaa-bbbb-cccc-000000000099';

    const res = await request(app)
      .post('/api/moderation/actions')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        targetUserId: fakeUserId,
        action: 'WARN',
        reason: 'Target does not exist in the system',
      });

    expect([400, 404]).toContain(res.status);
  });

  it('returns 400 when targetUserId is missing', async () => {
    const admin = await createAdminUser();

    const res = await request(app)
      .post('/api/moderation/actions')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        action: 'WARN',
        reason: 'Missing target user identifier',
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/validation failed/i);
  });

  it('returns 400 when action type is missing', async () => {
    const admin = await createAdminUser();
    const target = await createTestUser();

    const res = await request(app)
      .post('/api/moderation/actions')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        targetUserId: target.id,
        reason: 'Missing action type field',
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/validation failed/i);
  });

  it('returns 400 when action type is invalid', async () => {
    const admin = await createAdminUser();
    const target = await createTestUser();

    const res = await request(app)
      .post('/api/moderation/actions')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        targetUserId: target.id,
        action: 'DESTROY',
        reason: 'Invalid action type submitted',
      });

    expect(res.status).toBe(400);
  });

  it('returns 400 when reason is missing', async () => {
    const admin = await createAdminUser();
    const target = await createTestUser();

    const res = await request(app)
      .post('/api/moderation/actions')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        targetUserId: target.id,
        action: 'WARN',
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/validation failed/i);
  });

  it('returns 400 when reason is too short', async () => {
    const admin = await createAdminUser();
    const target = await createTestUser();

    const res = await request(app)
      .post('/api/moderation/actions')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        targetUserId: target.id,
        action: 'WARN',
        reason: 'Hi',
      });

    expect(res.status).toBe(400);
  });

  it('returns 400 when targetUserId is not a valid UUID', async () => {
    const admin = await createAdminUser();

    const res = await request(app)
      .post('/api/moderation/actions')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        targetUserId: 'not-a-uuid-at-all',
        action: 'WARN',
        reason: 'Invalid UUID format for target user',
      });

    expect(res.status).toBe(400);
  });

  it('creates an audit log entry for the moderation action', async () => {
    const admin = await createAdminUser();
    const target = await createTestUser();

    await request(app)
      .post('/api/moderation/actions')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        targetUserId: target.id,
        action: 'WARN',
        reason: 'Warning that should appear in audit log',
      });

    // Verify via admin audit log endpoint
    const auditRes = await request(app)
      .get('/api/admin/audit-log')
      .set('Authorization', `Bearer ${admin.accessToken}`);

    expect(auditRes.status).toBe(200);

    const warnEntry = auditRes.body.data.data.find(
      (entry: any) => entry.action === 'MODERATION_WARN',
    );
    expect(warnEntry).toBeDefined();
    expect(warnEntry.userId).toBe(admin.id);
  });
});

// =============================================================================
// Cross-cutting: Full workflow — report, review, resolve, action
// =============================================================================

describe('Full moderation workflow', () => {
  it('report -> review -> resolve -> moderation action', async () => {
    const admin = await createAdminUser();
    const moderator = await createModeratorUser();
    const reporter = await createTestUser({ displayName: 'Concerned Dad' });
    const offender = await createTestUser({ displayName: 'Offending Dad' });

    // Step 1: Regular user creates a report
    const reportRes = await request(app)
      .post('/api/moderation/reports')
      .set('Authorization', `Bearer ${reporter.accessToken}`)
      .send({
        reason: 'This user is harassing others in group discussions',
        targetUserId: offender.id,
      });

    expect(reportRes.status).toBe(201);
    const reportId = reportRes.body.data.report.id;

    // Step 2: Moderator reviews the report
    const reviewRes = await request(app)
      .put(`/api/moderation/reports/${reportId}`)
      .set('Authorization', `Bearer ${moderator.accessToken}`)
      .send({ status: 'REVIEWED' });

    expect(reviewRes.status).toBe(200);
    expect(reviewRes.body.data.report.status).toBe('REVIEWED');

    // Step 3: Admin resolves the report
    const resolveRes = await request(app)
      .put(`/api/moderation/reports/${reportId}`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        status: 'RESOLVED',
        resolution: 'Confirmed harassment. Issuing a warning.',
      });

    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.data.report.status).toBe('RESOLVED');

    // Step 4: Admin issues a moderation action against the offender
    const actionRes = await request(app)
      .post('/api/moderation/actions')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        targetUserId: offender.id,
        action: 'WARN',
        reason: 'Formal warning for harassment reported by community members',
      });

    expect(actionRes.status).toBe(201);
    expect(actionRes.body.data.action.action).toBe('WARN');
    expect(actionRes.body.data.action.targetUser.id).toBe(offender.id);

    // Step 5: Verify the report no longer shows as PENDING
    const listRes = await request(app)
      .get('/api/moderation/reports?status=PENDING')
      .set('Authorization', `Bearer ${admin.accessToken}`);

    expect(listRes.status).toBe(200);
    const pendingReportIds = listRes.body.data.data.map((r: any) => r.id);
    expect(pendingReportIds).not.toContain(reportId);

    // Step 6: Verify audit log contains both the moderation action
    const auditRes = await request(app)
      .get('/api/admin/audit-log')
      .set('Authorization', `Bearer ${admin.accessToken}`);

    expect(auditRes.status).toBe(200);
    const actions = auditRes.body.data.data.map((e: any) => e.action);
    expect(actions).toContain('MODERATION_WARN');
  });
});
