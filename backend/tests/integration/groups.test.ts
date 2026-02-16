import request from 'supertest';
import { app } from '../../src/index';
import { prisma, cleanDb } from '../helpers/prisma';
import { createTestUser, createAdminUser, TestUser } from '../helpers/auth';
import { createGroup, createPost } from '../helpers/fixtures';

describe('Groups API', () => {
  beforeEach(async () => {
    await cleanDb();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  // ===========================================================================
  // GET /api/groups
  // ===========================================================================
  describe('GET /api/groups', () => {
    it('should return an empty list when no groups exist (200)', async () => {
      const res = await request(app).get('/api/groups');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.data).toEqual([]);
      expect(res.body.data.meta.total).toBe(0);
    });

    it('should return a list of public groups (200)', async () => {
      const owner = await createTestUser();
      await createGroup(owner.id, { name: 'New Dad Tips' });
      await createGroup(owner.id, { name: 'Toddler Stories' });

      const res = await request(app).get('/api/groups');

      expect(res.status).toBe(200);
      expect(res.body.data.data).toHaveLength(2);
      expect(res.body.data.meta.total).toBe(2);
    });

    it('should paginate results', async () => {
      const owner = await createTestUser();
      for (let i = 0; i < 5; i++) {
        await createGroup(owner.id, { name: `Group ${i}` });
      }

      const res = await request(app).get('/api/groups?page=1&limit=2');

      expect(res.status).toBe(200);
      expect(res.body.data.data).toHaveLength(2);
      expect(res.body.data.meta).toMatchObject({
        page: 1,
        limit: 2,
        total: 5,
        totalPages: 3,
      });
    });

    it('should not show private groups to unauthenticated users', async () => {
      const owner = await createTestUser();
      await createGroup(owner.id, { name: 'Public Group', visibility: 'PUBLIC' });
      await createGroup(owner.id, { name: 'Secret Group', visibility: 'PRIVATE' });

      const res = await request(app).get('/api/groups');

      expect(res.status).toBe(200);
      expect(res.body.data.data).toHaveLength(1);
      expect(res.body.data.data[0].name).toBe('Public Group');
    });

    it('should show private groups to their members', async () => {
      const owner = await createTestUser();
      await createGroup(owner.id, { name: 'Public Group', visibility: 'PUBLIC' });
      await createGroup(owner.id, { name: 'Secret Group', visibility: 'PRIVATE' });

      // Owner is auto-added as member, so they should see both
      const res = await request(app)
        .get('/api/groups')
        .set('Authorization', `Bearer ${owner.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.data).toHaveLength(2);
    });
  });

  // ===========================================================================
  // POST /api/groups
  // ===========================================================================
  describe('POST /api/groups', () => {
    it('should return 401 when not authenticated', async () => {
      const res = await request(app)
        .post('/api/groups')
        .send({
          name: 'Unauthorized Group',
          description: 'This group should not be created without auth.',
        });

      expect(res.status).toBe(401);
    });

    it('should create a new group (201)', async () => {
      const user = await createTestUser();

      const res = await request(app)
        .post('/api/groups')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({
          name: 'Dad Jokes Club',
          description: 'A group for dads who love terrible jokes and puns.',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.group.name).toBe('Dad Jokes Club');
      expect(res.body.data.group.slug).toBeDefined();
      expect(res.body.data.group.memberCount).toBe(1);
    });

    it('should create a private group', async () => {
      const user = await createTestUser();

      const res = await request(app)
        .post('/api/groups')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({
          name: 'Private Dad Support',
          description: 'A private support group for dads going through tough times.',
          visibility: 'PRIVATE',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.group.visibility).toBe('PRIVATE');
    });

    it('should return 400 when name is missing', async () => {
      const user = await createTestUser();

      const res = await request(app)
        .post('/api/groups')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({
          description: 'Description without a name for the group.',
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Validation failed');
    });

    it('should return 400 when description is missing', async () => {
      const user = await createTestUser();

      const res = await request(app)
        .post('/api/groups')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({
          name: 'Name Without Description',
        });

      expect(res.status).toBe(400);
    });

    it('should return 400 when name is too short', async () => {
      const user = await createTestUser();

      const res = await request(app)
        .post('/api/groups')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({
          name: 'Ab',
          description: 'A valid description that is long enough for validation.',
        });

      expect(res.status).toBe(400);
    });

    it('should return 400 when description is too short', async () => {
      const user = await createTestUser();

      const res = await request(app)
        .post('/api/groups')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({
          name: 'Valid Name',
          description: 'Too short',
        });

      expect(res.status).toBe(400);
    });

    it('should return 400 for invalid visibility value', async () => {
      const user = await createTestUser();

      const res = await request(app)
        .post('/api/groups')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({
          name: 'Bad Visibility Group',
          description: 'A group with an invalid visibility setting in the payload.',
          visibility: 'SECRET',
        });

      expect(res.status).toBe(400);
    });
  });

  // ===========================================================================
  // GET /api/groups/:id
  // ===========================================================================
  describe('GET /api/groups/:id', () => {
    it('should return a single group (200)', async () => {
      const owner = await createTestUser();
      const group = await createGroup(owner.id);

      const res = await request(app).get(`/api/groups/${group.id}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.group.id).toBe(group.id);
      expect(res.body.data.group.name).toBe(group.name);
      expect(res.body.data.group.owner).toBeDefined();
    });

    it('should return 404 for a non-existent group', async () => {
      const fakeId = '00000000-0000-4000-8000-000000000000';

      const res = await request(app).get(`/api/groups/${fakeId}`);

      expect(res.status).toBe(404);
    });

    it('should return 400 for an invalid UUID', async () => {
      const res = await request(app).get('/api/groups/not-a-uuid');

      expect(res.status).toBe(400);
    });

    it('should include isMember and isOwner flags for authenticated users', async () => {
      const owner = await createTestUser();
      const group = await createGroup(owner.id);

      const res = await request(app)
        .get(`/api/groups/${group.id}`)
        .set('Authorization', `Bearer ${owner.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.isMember).toBe(true);
      expect(res.body.data.isOwner).toBe(true);
    });

    it('should return isMember=false for non-member authenticated users', async () => {
      const owner = await createTestUser();
      const otherUser = await createTestUser({ email: 'other@test.com' });
      const group = await createGroup(owner.id);

      const res = await request(app)
        .get(`/api/groups/${group.id}`)
        .set('Authorization', `Bearer ${otherUser.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.isMember).toBe(false);
      expect(res.body.data.isOwner).toBe(false);
    });

    it('should return 404 for a private group when user is not a member', async () => {
      const owner = await createTestUser();
      const otherUser = await createTestUser({ email: 'outsider@test.com' });
      const group = await createGroup(owner.id, { visibility: 'PRIVATE' });

      const res = await request(app)
        .get(`/api/groups/${group.id}`)
        .set('Authorization', `Bearer ${otherUser.accessToken}`);

      expect(res.status).toBe(404);
    });
  });

  // ===========================================================================
  // POST /api/groups/:id/join
  // ===========================================================================
  describe('POST /api/groups/:id/join', () => {
    it('should allow a user to join a public group', async () => {
      const owner = await createTestUser();
      const joiner = await createTestUser({ email: 'joiner@test.com' });
      const group = await createGroup(owner.id);

      const res = await request(app)
        .post(`/api/groups/${group.id}/join`)
        .set('Authorization', `Bearer ${joiner.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.membership).toBeDefined();
      expect(res.body.data.membership.user.id).toBe(joiner.id);
    });

    it('should return 401 when not authenticated', async () => {
      const owner = await createTestUser();
      const group = await createGroup(owner.id);

      const res = await request(app).post(`/api/groups/${group.id}/join`);

      expect(res.status).toBe(401);
    });

    it('should return 409 when already a member', async () => {
      const owner = await createTestUser();
      const group = await createGroup(owner.id);

      // Owner is already a member
      const res = await request(app)
        .post(`/api/groups/${group.id}/join`)
        .set('Authorization', `Bearer ${owner.accessToken}`);

      expect(res.status).toBe(409);
    });

    it('should return 403 when trying to join a private group without invite', async () => {
      const owner = await createTestUser();
      const joiner = await createTestUser({ email: 'joiner@test.com' });
      const group = await createGroup(owner.id, { visibility: 'PRIVATE' });

      const res = await request(app)
        .post(`/api/groups/${group.id}/join`)
        .set('Authorization', `Bearer ${joiner.accessToken}`);

      expect(res.status).toBe(403);
    });

    it('should return 404 for a non-existent group', async () => {
      const user = await createTestUser();
      const fakeId = '00000000-0000-4000-8000-000000000000';

      const res = await request(app)
        .post(`/api/groups/${fakeId}/join`)
        .set('Authorization', `Bearer ${user.accessToken}`);

      expect(res.status).toBe(404);
    });

    it('should increment memberCount after joining', async () => {
      const owner = await createTestUser();
      const joiner = await createTestUser({ email: 'joiner@test.com' });
      const group = await createGroup(owner.id);

      await request(app)
        .post(`/api/groups/${group.id}/join`)
        .set('Authorization', `Bearer ${joiner.accessToken}`);

      const res = await request(app).get(`/api/groups/${group.id}`);
      expect(res.status).toBe(200);
      expect(res.body.data.group.memberCount).toBe(2);
    });
  });

  // ===========================================================================
  // POST /api/groups/:id/leave
  // ===========================================================================
  describe('POST /api/groups/:id/leave', () => {
    it('should allow a member to leave a group', async () => {
      const owner = await createTestUser();
      const member = await createTestUser({ email: 'member@test.com' });
      const group = await createGroup(owner.id);

      // Join first
      await request(app)
        .post(`/api/groups/${group.id}/join`)
        .set('Authorization', `Bearer ${member.accessToken}`);

      // Now leave
      const res = await request(app)
        .post(`/api/groups/${group.id}/leave`)
        .set('Authorization', `Bearer ${member.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe('Successfully left the group');
    });

    it('should return 401 when not authenticated', async () => {
      const owner = await createTestUser();
      const group = await createGroup(owner.id);

      const res = await request(app).post(`/api/groups/${group.id}/leave`);

      expect(res.status).toBe(401);
    });

    it('should return 400 when not a member of the group', async () => {
      const owner = await createTestUser();
      const nonMember = await createTestUser({ email: 'outsider@test.com' });
      const group = await createGroup(owner.id);

      const res = await request(app)
        .post(`/api/groups/${group.id}/leave`)
        .set('Authorization', `Bearer ${nonMember.accessToken}`);

      expect(res.status).toBe(400);
    });

    it('should decrement memberCount after leaving', async () => {
      const owner = await createTestUser();
      const member = await createTestUser({ email: 'member@test.com' });
      const group = await createGroup(owner.id);

      // Join
      await request(app)
        .post(`/api/groups/${group.id}/join`)
        .set('Authorization', `Bearer ${member.accessToken}`);

      // Leave
      await request(app)
        .post(`/api/groups/${group.id}/leave`)
        .set('Authorization', `Bearer ${member.accessToken}`);

      const res = await request(app).get(`/api/groups/${group.id}`);
      expect(res.status).toBe(200);
      expect(res.body.data.group.memberCount).toBe(1);
    });

    it('should return 404 for a non-existent group', async () => {
      const user = await createTestUser();
      const fakeId = '00000000-0000-4000-8000-000000000000';

      const res = await request(app)
        .post(`/api/groups/${fakeId}/leave`)
        .set('Authorization', `Bearer ${user.accessToken}`);

      expect(res.status).toBe(404);
    });
  });

  // ===========================================================================
  // GET /api/groups/:id/members — owner-only
  // ===========================================================================
  describe('GET /api/groups/:id/members', () => {
    it('should allow the owner to view group members', async () => {
      const owner = await createTestUser();
      const group = await createGroup(owner.id);

      const res = await request(app)
        .get(`/api/groups/${group.id}/members`)
        .set('Authorization', `Bearer ${owner.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.members).toBeDefined();
      expect(Array.isArray(res.body.data.members)).toBe(true);
      expect(res.body.data.members.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data.ownerId).toBe(owner.id);
    });

    it('should return 403 when a regular member tries to view members', async () => {
      const owner = await createTestUser();
      const member = await createTestUser({ email: 'member@test.com' });
      const group = await createGroup(owner.id);

      // Join as regular member
      await request(app)
        .post(`/api/groups/${group.id}/join`)
        .set('Authorization', `Bearer ${member.accessToken}`);

      const res = await request(app)
        .get(`/api/groups/${group.id}/members`)
        .set('Authorization', `Bearer ${member.accessToken}`);

      expect(res.status).toBe(403);
    });

    it('should return 401 when not authenticated', async () => {
      const owner = await createTestUser();
      const group = await createGroup(owner.id);

      const res = await request(app).get(`/api/groups/${group.id}/members`);

      expect(res.status).toBe(401);
    });
  });

  // ===========================================================================
  // PATCH /api/groups/:id — update group (owner only)
  // ===========================================================================
  describe('PATCH /api/groups/:id', () => {
    it('should allow the owner to update the group', async () => {
      const owner = await createTestUser();
      const group = await createGroup(owner.id);

      const res = await request(app)
        .patch(`/api/groups/${group.id}`)
        .set('Authorization', `Bearer ${owner.accessToken}`)
        .send({
          name: 'Updated Group Name',
          description: 'An updated description that is long enough for validation.',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.group.name).toBe('Updated Group Name');
    });

    it('should return 403 when a non-owner tries to update', async () => {
      const owner = await createTestUser();
      const otherUser = await createTestUser({ email: 'other@test.com' });
      const group = await createGroup(owner.id);

      const res = await request(app)
        .patch(`/api/groups/${group.id}`)
        .set('Authorization', `Bearer ${otherUser.accessToken}`)
        .send({ name: 'Hijacked Name' });

      expect(res.status).toBe(403);
    });

    it('should return 401 when not authenticated', async () => {
      const owner = await createTestUser();
      const group = await createGroup(owner.id);

      const res = await request(app)
        .patch(`/api/groups/${group.id}`)
        .send({ name: 'No Auth Update' });

      expect(res.status).toBe(401);
    });

    it('should return 404 for a non-existent group', async () => {
      const user = await createTestUser();
      const fakeId = '00000000-0000-4000-8000-000000000000';

      const res = await request(app)
        .patch(`/api/groups/${fakeId}`)
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({ name: 'Ghost Group Update' });

      expect(res.status).toBe(404);
    });

    it('should allow partial updates (description only)', async () => {
      const owner = await createTestUser();
      const group = await createGroup(owner.id);
      const originalName = group.name;

      const res = await request(app)
        .patch(`/api/groups/${group.id}`)
        .set('Authorization', `Bearer ${owner.accessToken}`)
        .send({
          description: 'Only the description is being updated here in this test.',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.group.name).toBe(originalName);
    });

    it('should allow changing visibility', async () => {
      const owner = await createTestUser();
      const group = await createGroup(owner.id, { visibility: 'PUBLIC' });

      const res = await request(app)
        .patch(`/api/groups/${group.id}`)
        .set('Authorization', `Bearer ${owner.accessToken}`)
        .send({ visibility: 'PRIVATE' });

      expect(res.status).toBe(200);
      expect(res.body.data.group.visibility).toBe('PRIVATE');
    });
  });

  // ===========================================================================
  // DELETE /api/groups/:id — delete group (owner only)
  // ===========================================================================
  describe('DELETE /api/groups/:id', () => {
    it('should allow the owner to delete the group', async () => {
      const owner = await createTestUser();
      const group = await createGroup(owner.id);

      const res = await request(app)
        .delete(`/api/groups/${group.id}`)
        .set('Authorization', `Bearer ${owner.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe('Group deleted successfully');

      // Verify group is gone
      const check = await request(app).get(`/api/groups/${group.id}`);
      expect(check.status).toBe(404);
    });

    it('should return 403 when a non-owner tries to delete', async () => {
      const owner = await createTestUser();
      const otherUser = await createTestUser({ email: 'other@test.com' });
      const group = await createGroup(owner.id);

      const res = await request(app)
        .delete(`/api/groups/${group.id}`)
        .set('Authorization', `Bearer ${otherUser.accessToken}`);

      expect(res.status).toBe(403);
    });

    it('should return 401 when not authenticated', async () => {
      const owner = await createTestUser();
      const group = await createGroup(owner.id);

      const res = await request(app).delete(`/api/groups/${group.id}`);

      expect(res.status).toBe(401);
    });

    it('should return 404 for a non-existent group', async () => {
      const user = await createTestUser();
      const fakeId = '00000000-0000-4000-8000-000000000000';

      const res = await request(app)
        .delete(`/api/groups/${fakeId}`)
        .set('Authorization', `Bearer ${user.accessToken}`);

      expect(res.status).toBe(404);
    });
  });

  // ===========================================================================
  // DELETE /api/groups/:id/members/:userId — remove member (owner only)
  // ===========================================================================
  describe('DELETE /api/groups/:id/members/:userId', () => {
    it('should allow the owner to remove a member', async () => {
      const owner = await createTestUser();
      const member = await createTestUser({ email: 'member@test.com' });
      const group = await createGroup(owner.id);

      // Member joins
      await request(app)
        .post(`/api/groups/${group.id}/join`)
        .set('Authorization', `Bearer ${member.accessToken}`);

      const res = await request(app)
        .delete(`/api/groups/${group.id}/members/${member.id}`)
        .set('Authorization', `Bearer ${owner.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('Member removed successfully');
    });

    it('should return 403 when a regular member tries to remove another member', async () => {
      const owner = await createTestUser();
      const member1 = await createTestUser({ email: 'member1@test.com' });
      const member2 = await createTestUser({ email: 'member2@test.com' });
      const group = await createGroup(owner.id);

      await request(app)
        .post(`/api/groups/${group.id}/join`)
        .set('Authorization', `Bearer ${member1.accessToken}`);
      await request(app)
        .post(`/api/groups/${group.id}/join`)
        .set('Authorization', `Bearer ${member2.accessToken}`);

      const res = await request(app)
        .delete(`/api/groups/${group.id}/members/${member2.id}`)
        .set('Authorization', `Bearer ${member1.accessToken}`);

      expect(res.status).toBe(403);
    });

    it('should return 400 when trying to remove the owner', async () => {
      const owner = await createTestUser();
      const group = await createGroup(owner.id);

      const res = await request(app)
        .delete(`/api/groups/${group.id}/members/${owner.id}`)
        .set('Authorization', `Bearer ${owner.accessToken}`);

      expect(res.status).toBe(400);
    });
  });

  // ===========================================================================
  // GET /api/groups/:id/posts — group posts
  // ===========================================================================
  describe('GET /api/groups/:id/posts', () => {
    it('should return posts belonging to the group', async () => {
      const owner = await createTestUser();
      const group = await createGroup(owner.id);
      await createPost(owner.id, { title: 'Group post one', groupId: group.id });
      await createPost(owner.id, { title: 'Group post two', groupId: group.id });

      const res = await request(app).get(`/api/groups/${group.id}/posts`);

      expect(res.status).toBe(200);
      expect(res.body.data.data).toHaveLength(2);
      expect(res.body.data.meta.total).toBe(2);
    });

    it('should return 404 for a non-existent group', async () => {
      const fakeId = '00000000-0000-4000-8000-000000000000';

      const res = await request(app).get(`/api/groups/${fakeId}/posts`);

      expect(res.status).toBe(404);
    });

    it('should paginate group posts', async () => {
      const owner = await createTestUser();
      const group = await createGroup(owner.id);
      for (let i = 0; i < 5; i++) {
        await createPost(owner.id, { title: `Group post ${i}`, groupId: group.id });
      }

      const res = await request(app).get(`/api/groups/${group.id}/posts?page=1&limit=2`);

      expect(res.status).toBe(200);
      expect(res.body.data.data).toHaveLength(2);
      expect(res.body.data.meta.total).toBe(5);
    });
  });

  // ===========================================================================
  // POST /api/groups/:id/posts — create group post
  // ===========================================================================
  describe('POST /api/groups/:id/posts', () => {
    it('should allow a group member to create a post (201)', async () => {
      const owner = await createTestUser();
      const group = await createGroup(owner.id);

      const res = await request(app)
        .post(`/api/groups/${group.id}/posts`)
        .set('Authorization', `Bearer ${owner.accessToken}`)
        .send({
          title: 'My Group Post',
          body: 'This is a post inside the group with enough characters.',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.post.title).toBe('My Group Post');
    });

    it('should return 403 when a non-member tries to post', async () => {
      const owner = await createTestUser();
      const nonMember = await createTestUser({ email: 'nonmember@test.com' });
      const group = await createGroup(owner.id);

      const res = await request(app)
        .post(`/api/groups/${group.id}/posts`)
        .set('Authorization', `Bearer ${nonMember.accessToken}`)
        .send({
          title: 'Outsider Post',
          body: 'This post should be rejected because the user is not a member.',
        });

      expect(res.status).toBe(403);
    });

    it('should return 401 when not authenticated', async () => {
      const owner = await createTestUser();
      const group = await createGroup(owner.id);

      const res = await request(app)
        .post(`/api/groups/${group.id}/posts`)
        .send({
          title: 'No Auth Post',
          body: 'This should require authentication to create a post.',
        });

      expect(res.status).toBe(401);
    });
  });

  // ===========================================================================
  // POST /api/groups/:id/announcements — create announcement (admin/owner)
  // ===========================================================================
  describe('POST /api/groups/:id/announcements', () => {
    it('should allow the owner to create an announcement (201)', async () => {
      const owner = await createTestUser();
      const group = await createGroup(owner.id);

      const res = await request(app)
        .post(`/api/groups/${group.id}/announcements`)
        .set('Authorization', `Bearer ${owner.accessToken}`)
        .send({
          title: 'Important Announcement',
          body: 'This is an important announcement for all group members.',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.announcement.title).toBe('Important Announcement');
    });

    it('should return 403 when a regular member tries to create an announcement', async () => {
      const owner = await createTestUser();
      const member = await createTestUser({ email: 'member@test.com' });
      const group = await createGroup(owner.id);

      await request(app)
        .post(`/api/groups/${group.id}/join`)
        .set('Authorization', `Bearer ${member.accessToken}`);

      const res = await request(app)
        .post(`/api/groups/${group.id}/announcements`)
        .set('Authorization', `Bearer ${member.accessToken}`)
        .send({
          title: 'Unauthorized Announcement',
          body: 'This announcement should be rejected for regular members.',
        });

      expect(res.status).toBe(403);
    });

    it('should return 401 when not authenticated', async () => {
      const owner = await createTestUser();
      const group = await createGroup(owner.id);

      const res = await request(app)
        .post(`/api/groups/${group.id}/announcements`)
        .send({
          title: 'No Auth Announcement',
          body: 'An announcement attempted without authentication tokens.',
        });

      expect(res.status).toBe(401);
    });
  });
});
