// =============================================================================
// Integration Tests — Admin Routes (/api/admin)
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
import {
  createPost,
  createGroup,
  createForumCategory,
  createEvent,
  createArticle,
  createArticleCategory,
  createReview,
  createReviewCategory,
} from '../helpers/fixtures';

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
// AUTH / AUTHORIZATION GUARD — shared across all admin routes
// =============================================================================

describe('Admin route authorization', () => {
  const protectedEndpoints: Array<{
    method: 'get' | 'put' | 'delete' | 'patch';
    path: string;
    body?: Record<string, unknown>;
  }> = [
    { method: 'get', path: '/api/admin/stats' },
    { method: 'get', path: '/api/admin/dashboard/metrics' },
    { method: 'get', path: '/api/admin/users' },
    {
      method: 'put',
      path: '/api/admin/users/00000000-0000-0000-0000-000000000001/role',
      body: { role: 'MODERATOR' },
    },
    { method: 'get', path: '/api/admin/audit-log' },
    { method: 'get', path: '/api/admin/reported-users' },
    { method: 'get', path: '/api/admin/cleanup/forums' },
    { method: 'get', path: '/api/admin/cleanup/groups' },
    { method: 'get', path: '/api/admin/cleanup/articles' },
    { method: 'get', path: '/api/admin/cleanup/events' },
    { method: 'get', path: '/api/admin/cleanup/users' },
    { method: 'get', path: '/api/admin/cleanup/reviews' },
    { method: 'get', path: '/api/admin/feature-requests' },
  ];

  it.each(protectedEndpoints)(
    '$method $path — returns 401 without a token',
    async ({ method, path, body }) => {
      const res = await (request(app) as any)[method](path).send(body ?? {});
      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/authentication required/i);
    },
  );

  it.each(protectedEndpoints)(
    '$method $path — returns 403 for a MEMBER',
    async ({ method, path, body }) => {
      const member = await createTestUser();
      const res = await (request(app) as any)
        [method](path)
        .set('Authorization', `Bearer ${member.accessToken}`)
        .send(body ?? {});
      expect(res.status).toBe(403);
      expect(res.body.message).toMatch(/forbidden/i);
    },
  );

  it.each(protectedEndpoints)(
    '$method $path — returns 403 for a MODERATOR',
    async ({ method, path, body }) => {
      const moderator = await createModeratorUser();
      const res = await (request(app) as any)
        [method](path)
        .set('Authorization', `Bearer ${moderator.accessToken}`)
        .send(body ?? {});
      expect(res.status).toBe(403);
      expect(res.body.message).toMatch(/forbidden/i);
    },
  );
});

// =============================================================================
// GET /api/admin/stats
// =============================================================================

describe('GET /api/admin/stats', () => {
  it('returns aggregate platform statistics for an ADMIN', async () => {
    const admin = await createAdminUser();

    // Seed some data so counts are non-zero
    const member = await createTestUser();
    await createPost(member.id);
    await createGroup(member.id);
    const artCat = await createArticleCategory();
    await createArticle(member.id, artCat.id);
    await createReview(member.id);
    await createEvent(member.id);

    const res = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${admin.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.stats).toEqual(
      expect.objectContaining({
        users: expect.any(Number),
        posts: expect.any(Number),
        groups: expect.any(Number),
        articles: expect.any(Number),
        reviews: expect.any(Number),
        pendingReports: expect.any(Number),
        events: expect.any(Number),
      }),
    );
    // At least 2 users (admin + member), 1 post, 1 group, etc.
    expect(res.body.data.stats.users).toBeGreaterThanOrEqual(2);
    expect(res.body.data.stats.posts).toBeGreaterThanOrEqual(1);
    expect(res.body.data.stats.groups).toBeGreaterThanOrEqual(1);
    expect(res.body.data.stats.articles).toBeGreaterThanOrEqual(1);
    expect(res.body.data.stats.reviews).toBeGreaterThanOrEqual(1);
    expect(res.body.data.stats.events).toBeGreaterThanOrEqual(1);
  });

  it('returns zero counts on an empty database (only admin user present)', async () => {
    const admin = await createAdminUser();

    const res = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${admin.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.stats.posts).toBe(0);
    expect(res.body.data.stats.groups).toBe(0);
    expect(res.body.data.stats.pendingReports).toBe(0);
  });
});

// =============================================================================
// GET /api/admin/dashboard/metrics
// =============================================================================

describe('GET /api/admin/dashboard/metrics', () => {
  it('returns dashboard metrics for an ADMIN', async () => {
    const admin = await createAdminUser();

    const res = await request(app)
      .get('/api/admin/dashboard/metrics')
      .set('Authorization', `Bearer ${admin.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.metrics).toEqual(
      expect.objectContaining({
        totalUsers: expect.any(Number),
        totalGroups: expect.any(Number),
        activeGroups30d: expect.any(Number),
        totalArticles: expect.any(Number),
        upcomingEvents: expect.any(Number),
        reviews30d: expect.any(Number),
      }),
    );
  });
});

// =============================================================================
// GET /api/admin/users
// =============================================================================

describe('GET /api/admin/users', () => {
  let admin: TestUser;

  beforeEach(async () => {
    admin = await createAdminUser();
  });

  it('returns a paginated list of users', async () => {
    // Create a few extra users
    await createTestUser({ displayName: 'Alpha Dad', email: 'alpha@test.com' });
    await createTestUser({ displayName: 'Beta Dad', email: 'beta@test.com' });

    const res = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${admin.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.data)).toBe(true);
    expect(res.body.data.data.length).toBeGreaterThanOrEqual(3); // admin + 2 members
    expect(res.body.data.pagination).toEqual(
      expect.objectContaining({
        total: expect.any(Number),
        page: expect.any(Number),
        limit: expect.any(Number),
      }),
    );
  });

  it('filters users by role', async () => {
    await createModeratorUser();
    await createTestUser();

    const res = await request(app)
      .get('/api/admin/users?role=MODERATOR')
      .set('Authorization', `Bearer ${admin.accessToken}`);

    expect(res.status).toBe(200);
    for (const user of res.body.data.data) {
      expect(user.role).toBe('MODERATOR');
    }
  });

  it('searches users by displayName', async () => {
    await createTestUser({ displayName: 'Unique Walrus Dad' });
    await createTestUser({ displayName: 'Normal Dad' });

    const res = await request(app)
      .get('/api/admin/users?search=Walrus')
      .set('Authorization', `Bearer ${admin.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.data.length).toBeGreaterThanOrEqual(1);
    expect(
      res.body.data.data.some((u: any) => u.displayName.includes('Walrus')),
    ).toBe(true);
  });

  it('paginates correctly with page and limit', async () => {
    // Create enough users so we can paginate
    for (let i = 0; i < 5; i++) {
      await createTestUser();
    }

    const res = await request(app)
      .get('/api/admin/users?page=1&limit=2')
      .set('Authorization', `Bearer ${admin.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.data.length).toBeLessThanOrEqual(2);
    expect(res.body.data.pagination.page).toBe(1);
    expect(res.body.data.pagination.limit).toBe(2);
  });

  it('returns 400 for invalid role filter', async () => {
    const res = await request(app)
      .get('/api/admin/users?role=SUPERADMIN')
      .set('Authorization', `Bearer ${admin.accessToken}`);

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/validation failed/i);
  });

  it('returns 400 for invalid page value', async () => {
    const res = await request(app)
      .get('/api/admin/users?page=0')
      .set('Authorization', `Bearer ${admin.accessToken}`);

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/validation failed/i);
  });
});

// =============================================================================
// PUT /api/admin/users/:id/role
// =============================================================================

describe('PUT /api/admin/users/:id/role', () => {
  let admin: TestUser;

  beforeEach(async () => {
    admin = await createAdminUser();
  });

  it('promotes a MEMBER to MODERATOR', async () => {
    const member = await createTestUser();

    const res = await request(app)
      .put(`/api/admin/users/${member.id}/role`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ role: 'MODERATOR' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.role).toBe('MODERATOR');
    expect(res.body.data.user.id).toBe(member.id);
  });

  it('demotes a MODERATOR to MEMBER', async () => {
    const moderator = await createModeratorUser();

    const res = await request(app)
      .put(`/api/admin/users/${moderator.id}/role`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ role: 'MEMBER' });

    expect(res.status).toBe(200);
    expect(res.body.data.user.role).toBe('MEMBER');
  });

  it('promotes a MEMBER to AUTHOR', async () => {
    const member = await createTestUser();

    const res = await request(app)
      .put(`/api/admin/users/${member.id}/role`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ role: 'AUTHOR' });

    expect(res.status).toBe(200);
    expect(res.body.data.user.role).toBe('AUTHOR');
  });

  it('prevents admin from changing their own role', async () => {
    const res = await request(app)
      .put(`/api/admin/users/${admin.id}/role`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ role: 'MEMBER' });

    // Service throws AppError 400
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/cannot change your own role/i);
  });

  it('returns error for a non-existent user', async () => {
    const fakeId = '00000000-aaaa-bbbb-cccc-000000000099';

    const res = await request(app)
      .put(`/api/admin/users/${fakeId}/role`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ role: 'MODERATOR' });

    expect([400, 404]).toContain(res.status);
  });

  it('returns 400 for an invalid role value', async () => {
    const member = await createTestUser();

    const res = await request(app)
      .put(`/api/admin/users/${member.id}/role`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ role: 'SUPERADMIN' });

    expect(res.status).toBe(400);
  });

  it('returns 400 when role is missing from body', async () => {
    const member = await createTestUser();

    const res = await request(app)
      .put(`/api/admin/users/${member.id}/role`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/validation failed/i);
  });

  it('returns 400 when id is not a valid UUID', async () => {
    const res = await request(app)
      .put('/api/admin/users/not-a-uuid/role')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ role: 'MODERATOR' });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/validation failed/i);
  });

  it('creates an audit log entry after role change', async () => {
    const member = await createTestUser();

    await request(app)
      .put(`/api/admin/users/${member.id}/role`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ role: 'MODERATOR' });

    // Verify audit log was created
    const auditRes = await request(app)
      .get('/api/admin/audit-log')
      .set('Authorization', `Bearer ${admin.accessToken}`);

    expect(auditRes.status).toBe(200);
    expect(auditRes.body.data.data.length).toBeGreaterThanOrEqual(1);

    const roleChangeEntry = auditRes.body.data.data.find(
      (entry: any) => entry.action === 'USER_ROLE_CHANGE',
    );
    expect(roleChangeEntry).toBeDefined();
    expect(roleChangeEntry.userId).toBe(admin.id);
  });
});

// =============================================================================
// GET /api/admin/audit-log
// =============================================================================

describe('GET /api/admin/audit-log', () => {
  let admin: TestUser;

  beforeEach(async () => {
    admin = await createAdminUser();
  });

  it('returns an empty audit log when no actions have occurred', async () => {
    const res = await request(app)
      .get('/api/admin/audit-log')
      .set('Authorization', `Bearer ${admin.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.data)).toBe(true);
    expect(res.body.data.pagination).toBeDefined();
  });

  it('returns audit entries after a role change', async () => {
    const member = await createTestUser();

    // Trigger a role change to generate an audit entry
    await request(app)
      .put(`/api/admin/users/${member.id}/role`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ role: 'MODERATOR' });

    const res = await request(app)
      .get('/api/admin/audit-log')
      .set('Authorization', `Bearer ${admin.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.data.length).toBeGreaterThanOrEqual(1);
    expect(res.body.data.data[0]).toEqual(
      expect.objectContaining({
        action: 'USER_ROLE_CHANGE',
        userId: admin.id,
      }),
    );
  });

  it('paginates audit log entries', async () => {
    // Create several role changes to generate audit entries
    for (let i = 0; i < 5; i++) {
      const u = await createTestUser();
      await request(app)
        .put(`/api/admin/users/${u.id}/role`)
        .set('Authorization', `Bearer ${admin.accessToken}`)
        .send({ role: 'MODERATOR' });
    }

    const res = await request(app)
      .get('/api/admin/audit-log?page=1&limit=2')
      .set('Authorization', `Bearer ${admin.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.data.length).toBeLessThanOrEqual(2);
    expect(res.body.data.pagination.page).toBe(1);
    expect(res.body.data.pagination.limit).toBe(2);
  });

  it('returns 400 for invalid pagination params', async () => {
    const res = await request(app)
      .get('/api/admin/audit-log?page=-1')
      .set('Authorization', `Bearer ${admin.accessToken}`);

    expect(res.status).toBe(400);
  });
});

// =============================================================================
// GET /api/admin/reported-users
// =============================================================================

describe('GET /api/admin/reported-users', () => {
  let admin: TestUser;

  beforeEach(async () => {
    admin = await createAdminUser();
  });

  it('returns an empty array when no reports exist', async () => {
    const res = await request(app)
      .get('/api/admin/reported-users')
      .set('Authorization', `Bearer ${admin.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.reportedUsers).toEqual([]);
  });

  it('returns reported users grouped by target', async () => {
    const reporter = await createTestUser({ displayName: 'Reporter Dad' });
    const badUser = await createTestUser({ displayName: 'Bad Actor Dad' });

    // Create reports targeting badUser
    await prisma.report.create({
      data: {
        reporterId: reporter.id,
        targetUserId: badUser.id,
        reason: 'Inappropriate content',
      },
    });

    const res = await request(app)
      .get('/api/admin/reported-users')
      .set('Authorization', `Bearer ${admin.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.reportedUsers.length).toBeGreaterThanOrEqual(1);
    expect(res.body.data.reportedUsers[0]).toEqual(
      expect.objectContaining({
        reportedUser: expect.objectContaining({
          id: badUser.id,
          displayName: 'Bad Actor Dad',
        }),
        reportCount: expect.any(Number),
        reporters: expect.any(Array),
        reasonCounts: expect.any(Object),
        lastReportedAt: expect.any(String),
      }),
    );
  });

  it('sorts by number of distinct reporters (most reported first)', async () => {
    const reporter1 = await createTestUser();
    const reporter2 = await createTestUser();
    const leastReported = await createTestUser({ displayName: 'Single Report Dad' });
    const mostReported = await createTestUser({ displayName: 'Multi Report Dad' });

    // leastReported gets 1 report
    await prisma.report.create({
      data: {
        reporterId: reporter1.id,
        targetUserId: leastReported.id,
        reason: 'Minor issue with content',
      },
    });

    // mostReported gets 2 reports from 2 different reporters
    await prisma.report.create({
      data: {
        reporterId: reporter1.id,
        targetUserId: mostReported.id,
        reason: 'Spam posting repeatedly',
      },
    });
    await prisma.report.create({
      data: {
        reporterId: reporter2.id,
        targetUserId: mostReported.id,
        reason: 'Harassment of other users',
      },
    });

    const res = await request(app)
      .get('/api/admin/reported-users')
      .set('Authorization', `Bearer ${admin.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.reportedUsers.length).toBe(2);
    // Most reported should appear first
    expect(res.body.data.reportedUsers[0].reportedUser.id).toBe(mostReported.id);
    expect(res.body.data.reportedUsers[0].reportCount).toBe(2);
    expect(res.body.data.reportedUsers[1].reportedUser.id).toBe(leastReported.id);
    expect(res.body.data.reportedUsers[1].reportCount).toBe(1);
  });
});

// =============================================================================
// Cleanup Endpoints — GET list + DELETE
// =============================================================================

describe('Admin Cleanup Endpoints', () => {
  let admin: TestUser;

  beforeEach(async () => {
    admin = await createAdminUser();
  });

  // ---- Forums ----

  describe('GET /api/admin/cleanup/forums', () => {
    it('lists forum categories', async () => {
      await createForumCategory('Dad Jokes');

      const res = await request(app)
        .get('/api/admin/cleanup/forums')
        .set('Authorization', `Bearer ${admin.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('DELETE /api/admin/cleanup/forums/:id', () => {
    it('deletes a forum category', async () => {
      const cat = await createForumCategory('Throwaway Cat');

      const res = await request(app)
        .delete(`/api/admin/cleanup/forums/${cat.id}`)
        .set('Authorization', `Bearer ${admin.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('returns 400 for an invalid UUID', async () => {
      const res = await request(app)
        .delete('/api/admin/cleanup/forums/not-a-uuid')
        .set('Authorization', `Bearer ${admin.accessToken}`);

      expect(res.status).toBe(400);
    });
  });

  // ---- Groups ----

  describe('GET /api/admin/cleanup/groups', () => {
    it('lists groups', async () => {
      const member = await createTestUser();
      await createGroup(member.id);

      const res = await request(app)
        .get('/api/admin/cleanup/groups')
        .set('Authorization', `Bearer ${admin.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('DELETE /api/admin/cleanup/groups/:id', () => {
    it('deletes a group', async () => {
      const member = await createTestUser();
      const group = await createGroup(member.id);

      const res = await request(app)
        .delete(`/api/admin/cleanup/groups/${group.id}`)
        .set('Authorization', `Bearer ${admin.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  // ---- Articles ----

  describe('GET /api/admin/cleanup/articles', () => {
    it('lists articles', async () => {
      const member = await createTestUser();
      const artCat = await createArticleCategory();
      await createArticle(member.id, artCat.id);

      const res = await request(app)
        .get('/api/admin/cleanup/articles')
        .set('Authorization', `Bearer ${admin.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('DELETE /api/admin/cleanup/articles/:id', () => {
    it('deletes an article', async () => {
      const member = await createTestUser();
      const artCat = await createArticleCategory();
      const article = await createArticle(member.id, artCat.id);

      const res = await request(app)
        .delete(`/api/admin/cleanup/articles/${article.id}`)
        .set('Authorization', `Bearer ${admin.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  // ---- Events ----

  describe('GET /api/admin/cleanup/events', () => {
    it('lists events', async () => {
      const member = await createTestUser();
      await createEvent(member.id);

      const res = await request(app)
        .get('/api/admin/cleanup/events')
        .set('Authorization', `Bearer ${admin.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('DELETE /api/admin/cleanup/events/:id', () => {
    it('deletes an event', async () => {
      const member = await createTestUser();
      const event = await createEvent(member.id);

      const res = await request(app)
        .delete(`/api/admin/cleanup/events/${event.id}`)
        .set('Authorization', `Bearer ${admin.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  // ---- Users cleanup ----

  describe('GET /api/admin/cleanup/users', () => {
    it('lists users for cleanup', async () => {
      await createTestUser();

      const res = await request(app)
        .get('/api/admin/cleanup/users')
        .set('Authorization', `Bearer ${admin.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('GET /api/admin/cleanup/users/:id/check', () => {
    it('checks user ownership before deletion', async () => {
      const member = await createTestUser();

      const res = await request(app)
        .get(`/api/admin/cleanup/users/${member.id}/check`)
        .set('Authorization', `Bearer ${admin.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('returns 400 for an invalid UUID', async () => {
      const res = await request(app)
        .get('/api/admin/cleanup/users/bad-id/check')
        .set('Authorization', `Bearer ${admin.accessToken}`);

      expect(res.status).toBe(400);
    });
  });

  describe('DELETE /api/admin/cleanup/users/:id', () => {
    it('deletes a user', async () => {
      const member = await createTestUser();

      const res = await request(app)
        .delete(`/api/admin/cleanup/users/${member.id}`)
        .set('Authorization', `Bearer ${admin.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  // ---- Reviews cleanup ----

  describe('GET /api/admin/cleanup/reviews', () => {
    it('lists reviews for cleanup', async () => {
      const member = await createTestUser();
      await createReview(member.id);

      const res = await request(app)
        .get('/api/admin/cleanup/reviews')
        .set('Authorization', `Bearer ${admin.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('DELETE /api/admin/cleanup/reviews/:id', () => {
    it('deletes a review', async () => {
      const member = await createTestUser();
      const review = await createReview(member.id);

      const res = await request(app)
        .delete(`/api/admin/cleanup/reviews/${review.id}`)
        .set('Authorization', `Bearer ${admin.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });
});

// =============================================================================
// Feature Requests (admin-side — light coverage; dedicated tests elsewhere)
// =============================================================================

describe('GET /api/admin/feature-requests', () => {
  it('returns feature requests list for an ADMIN', async () => {
    const admin = await createAdminUser();

    const res = await request(app)
      .get('/api/admin/feature-requests')
      .set('Authorization', `Bearer ${admin.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.featureRequests).toBeDefined();
  });
});
