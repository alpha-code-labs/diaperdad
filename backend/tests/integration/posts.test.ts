import request from 'supertest';
import { app } from '../../src/index';
import { prisma, cleanDb } from '../helpers/prisma';
import { createTestUser, createAdminUser, createModeratorUser, TestUser } from '../helpers/auth';
import { createPost, createForumCategory } from '../helpers/fixtures';

describe('Posts API', () => {
  beforeEach(async () => {
    await cleanDb();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  // ===========================================================================
  // GET /api/posts
  // ===========================================================================
  describe('GET /api/posts', () => {
    it('should return an empty list when no posts exist (200)', async () => {
      const res = await request(app).get('/api/posts');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.data).toEqual([]);
      expect(res.body.data.meta).toMatchObject({
        page: 1,
        total: 0,
      });
    });

    it('should return a list of posts (200)', async () => {
      const user = await createTestUser();
      await createPost(user.id, { title: 'First Post' });
      await createPost(user.id, { title: 'Second Post' });

      const res = await request(app).get('/api/posts');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.data).toHaveLength(2);
      expect(res.body.data.meta.total).toBe(2);
    });

    it('should paginate results correctly', async () => {
      const user = await createTestUser();
      for (let i = 0; i < 5; i++) {
        await createPost(user.id, { title: `Post ${i}` });
      }

      const res = await request(app).get('/api/posts?page=1&limit=2');

      expect(res.status).toBe(200);
      expect(res.body.data.data).toHaveLength(2);
      expect(res.body.data.meta).toMatchObject({
        page: 1,
        limit: 2,
        total: 5,
        totalPages: 3,
      });

      const res2 = await request(app).get('/api/posts?page=3&limit=2');
      expect(res2.status).toBe(200);
      expect(res2.body.data.data).toHaveLength(1);
    });

    it('should filter posts by search query', async () => {
      const user = await createTestUser();
      await createPost(user.id, { title: 'Diaper tips for new dads' });
      await createPost(user.id, { title: 'Feeding schedule guide' });

      const res = await request(app).get('/api/posts?search=diaper');

      expect(res.status).toBe(200);
      expect(res.body.data.data).toHaveLength(1);
      expect(res.body.data.data[0].title).toBe('Diaper tips for new dads');
    });

    it('should sort posts by popular', async () => {
      const user = await createTestUser();
      const lowVotes = await createPost(user.id, { title: 'Low votes', upvoteCount: 1 });
      const highVotes = await createPost(user.id, { title: 'High votes', upvoteCount: 100 });

      const res = await request(app).get('/api/posts?sort=popular');

      expect(res.status).toBe(200);
      expect(res.body.data.data[0].title).toBe('High votes');
    });

    it('should sort posts by most_commented', async () => {
      const user = await createTestUser();
      await createPost(user.id, { title: 'Few comments', commentCount: 2 });
      await createPost(user.id, { title: 'Many comments', commentCount: 50 });

      const res = await request(app).get('/api/posts?sort=most_commented');

      expect(res.status).toBe(200);
      expect(res.body.data.data[0].title).toBe('Many comments');
    });

    it('should filter posts by category slug', async () => {
      const user = await createTestUser();
      const category = await createForumCategory('Newborn Tips');
      await createPost(user.id, { title: 'Categorised post', categoryId: category.id });
      await createPost(user.id, { title: 'Uncategorised post' });

      const res = await request(app).get(`/api/posts?category=${category.slug}`);

      expect(res.status).toBe(200);
      expect(res.body.data.data).toHaveLength(1);
      expect(res.body.data.data[0].title).toBe('Categorised post');
    });

    it('should return 400 for invalid sort value', async () => {
      const res = await request(app).get('/api/posts?sort=invalid');

      expect(res.status).toBe(400);
    });
  });

  // ===========================================================================
  // POST /api/posts
  // ===========================================================================
  describe('POST /api/posts', () => {
    it('should return 401 when not authenticated', async () => {
      const res = await request(app)
        .post('/api/posts')
        .send({
          title: 'Test Post',
          body: 'This is a test post body with enough characters.',
        });

      expect(res.status).toBe(401);
    });

    it('should create a new post (201)', async () => {
      const user = await createTestUser();

      const res = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({
          title: 'My First Post',
          body: 'This is a test post body with enough characters for validation.',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.post).toMatchObject({
        title: 'My First Post',
      });
      expect(res.body.data.post.id).toBeDefined();
    });

    it('should create a post with a category', async () => {
      const user = await createTestUser();
      const category = await createForumCategory();

      const res = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({
          title: 'Post With Category',
          body: 'This is a test post body with enough characters for validation.',
          categoryId: category.id,
        });

      expect(res.status).toBe(201);
      expect(res.body.data.post.category).toBeDefined();
      expect(res.body.data.post.category.id).toBe(category.id);
    });

    it('should return 400 when title is missing', async () => {
      const user = await createTestUser();

      const res = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({
          body: 'This is a test post body with enough characters for validation.',
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Validation failed');
    });

    it('should return 400 when body is missing', async () => {
      const user = await createTestUser();

      const res = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({
          title: 'Valid Title',
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Validation failed');
    });

    it('should return 400 when title is too short', async () => {
      const user = await createTestUser();

      const res = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({
          title: 'Ab',
          body: 'This is a test post body with enough characters for validation.',
        });

      expect(res.status).toBe(400);
    });

    it('should return 400 when body is too short', async () => {
      const user = await createTestUser();

      const res = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({
          title: 'Valid Title',
          body: 'Short',
        });

      expect(res.status).toBe(400);
    });

    it('should create an anonymous post', async () => {
      const user = await createTestUser();

      const res = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({
          title: 'Anonymous Post',
          body: 'This is an anonymous post body with enough characters.',
          isAnonymous: true,
        });

      expect(res.status).toBe(201);
    });
  });

  // ===========================================================================
  // GET /api/posts/:id
  // ===========================================================================
  describe('GET /api/posts/:id', () => {
    it('should return a single post (200)', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);

      const res = await request(app).get(`/api/posts/${post.id}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.post.id).toBe(post.id);
      expect(res.body.data.post.title).toBe(post.title);
      expect(res.body.data.post.author).toBeDefined();
    });

    it('should return 404 for a non-existent post', async () => {
      const fakeId = '00000000-0000-4000-8000-000000000000';

      const res = await request(app).get(`/api/posts/${fakeId}`);

      expect(res.status).toBe(404);
    });

    it('should return 400 for an invalid UUID', async () => {
      const res = await request(app).get('/api/posts/not-a-uuid');

      expect(res.status).toBe(400);
    });

    it('should include userVote and hasBookmarked for authenticated users', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);

      const res = await request(app)
        .get(`/api/posts/${post.id}`)
        .set('Authorization', `Bearer ${user.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.post).toHaveProperty('userVote');
      expect(res.body.data.post).toHaveProperty('hasBookmarked');
    });
  });

  // ===========================================================================
  // PUT /api/posts/:id
  // ===========================================================================
  describe('PUT /api/posts/:id', () => {
    it('should allow the author to update their post', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);

      const res = await request(app)
        .put(`/api/posts/${post.id}`)
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({
          title: 'Updated Title',
          body: 'Updated body content with enough characters for validation.',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.post.title).toBe('Updated Title');
    });

    it('should return 403 when a non-author tries to update', async () => {
      const author = await createTestUser();
      const otherUser = await createTestUser({ email: 'other@test.com' });
      const post = await createPost(author.id);

      const res = await request(app)
        .put(`/api/posts/${post.id}`)
        .set('Authorization', `Bearer ${otherUser.accessToken}`)
        .send({
          title: 'Hacked Title',
        });

      expect(res.status).toBe(403);
    });

    it('should return 401 when not authenticated', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);

      const res = await request(app)
        .put(`/api/posts/${post.id}`)
        .send({ title: 'No Auth' });

      expect(res.status).toBe(401);
    });

    it('should return 404 for a non-existent post', async () => {
      const user = await createTestUser();
      const fakeId = '00000000-0000-4000-8000-000000000000';

      const res = await request(app)
        .put(`/api/posts/${fakeId}`)
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({ title: 'Ghost Post' });

      expect(res.status).toBe(404);
    });

    it('should allow partial updates (title only)', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);

      const res = await request(app)
        .put(`/api/posts/${post.id}`)
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({ title: 'Only Title Changed' });

      expect(res.status).toBe(200);
      expect(res.body.data.post.title).toBe('Only Title Changed');
    });
  });

  // ===========================================================================
  // DELETE /api/posts/:id
  // ===========================================================================
  describe('DELETE /api/posts/:id', () => {
    it('should allow the author to delete their post', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);

      const res = await request(app)
        .delete(`/api/posts/${post.id}`)
        .set('Authorization', `Bearer ${user.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe('Post deleted successfully');

      // Verify post is gone
      const check = await request(app).get(`/api/posts/${post.id}`);
      expect(check.status).toBe(404);
    });

    it('should allow an admin to delete any post', async () => {
      const author = await createTestUser();
      const admin = await createAdminUser();
      const post = await createPost(author.id);

      const res = await request(app)
        .delete(`/api/posts/${post.id}`)
        .set('Authorization', `Bearer ${admin.accessToken}`);

      expect(res.status).toBe(200);
    });

    it('should allow a moderator to delete any post', async () => {
      const author = await createTestUser();
      const moderator = await createModeratorUser();
      const post = await createPost(author.id);

      const res = await request(app)
        .delete(`/api/posts/${post.id}`)
        .set('Authorization', `Bearer ${moderator.accessToken}`);

      expect(res.status).toBe(200);
    });

    it('should return 403 when a non-author member tries to delete', async () => {
      const author = await createTestUser();
      const otherUser = await createTestUser({ email: 'other@test.com' });
      const post = await createPost(author.id);

      const res = await request(app)
        .delete(`/api/posts/${post.id}`)
        .set('Authorization', `Bearer ${otherUser.accessToken}`);

      expect(res.status).toBe(403);
    });

    it('should return 401 when not authenticated', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);

      const res = await request(app).delete(`/api/posts/${post.id}`);

      expect(res.status).toBe(401);
    });

    it('should return 404 for a non-existent post', async () => {
      const user = await createTestUser();
      const fakeId = '00000000-0000-4000-8000-000000000000';

      const res = await request(app)
        .delete(`/api/posts/${fakeId}`)
        .set('Authorization', `Bearer ${user.accessToken}`);

      expect(res.status).toBe(404);
    });
  });

  // ===========================================================================
  // POST /api/posts/:id/vote
  // ===========================================================================
  describe('POST /api/posts/:id/vote', () => {
    it('should return 401 when not authenticated', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);

      const res = await request(app)
        .post(`/api/posts/${post.id}/vote`)
        .send({ type: 'UP' });

      expect(res.status).toBe(401);
    });

    it('should upvote a post', async () => {
      const author = await createTestUser();
      const voter = await createTestUser({ email: 'voter@test.com' });
      const post = await createPost(author.id);

      const res = await request(app)
        .post(`/api/posts/${post.id}/vote`)
        .set('Authorization', `Bearer ${voter.accessToken}`)
        .send({ type: 'UP' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.vote.upvoteCount).toBe(1);
      expect(res.body.data.vote.userVote).toBe('UP');
    });

    it('should downvote a post', async () => {
      const author = await createTestUser();
      const voter = await createTestUser({ email: 'voter@test.com' });
      const post = await createPost(author.id);

      const res = await request(app)
        .post(`/api/posts/${post.id}/vote`)
        .set('Authorization', `Bearer ${voter.accessToken}`)
        .send({ type: 'DOWN' });

      expect(res.status).toBe(200);
      expect(res.body.data.vote.downvoteCount).toBe(1);
      expect(res.body.data.vote.userVote).toBe('DOWN');
    });

    it('should toggle off an existing upvote', async () => {
      const author = await createTestUser();
      const voter = await createTestUser({ email: 'voter@test.com' });
      const post = await createPost(author.id);

      // First upvote
      await request(app)
        .post(`/api/posts/${post.id}/vote`)
        .set('Authorization', `Bearer ${voter.accessToken}`)
        .send({ type: 'UP' });

      // Toggle off
      const res = await request(app)
        .post(`/api/posts/${post.id}/vote`)
        .set('Authorization', `Bearer ${voter.accessToken}`)
        .send({ type: 'UP' });

      expect(res.status).toBe(200);
      expect(res.body.data.vote.upvoteCount).toBe(0);
      expect(res.body.data.vote.userVote).toBeNull();
    });

    it('should switch from upvote to downvote', async () => {
      const author = await createTestUser();
      const voter = await createTestUser({ email: 'voter@test.com' });
      const post = await createPost(author.id);

      // Upvote first
      await request(app)
        .post(`/api/posts/${post.id}/vote`)
        .set('Authorization', `Bearer ${voter.accessToken}`)
        .send({ type: 'UP' });

      // Switch to downvote
      const res = await request(app)
        .post(`/api/posts/${post.id}/vote`)
        .set('Authorization', `Bearer ${voter.accessToken}`)
        .send({ type: 'DOWN' });

      expect(res.status).toBe(200);
      expect(res.body.data.vote.upvoteCount).toBe(0);
      expect(res.body.data.vote.downvoteCount).toBe(1);
      expect(res.body.data.vote.userVote).toBe('DOWN');
    });

    it('should return 400 for invalid vote type', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);

      const res = await request(app)
        .post(`/api/posts/${post.id}/vote`)
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({ type: 'SIDEWAYS' });

      expect(res.status).toBe(400);
    });

    it('should return 404 for non-existent post', async () => {
      const user = await createTestUser();
      const fakeId = '00000000-0000-4000-8000-000000000000';

      const res = await request(app)
        .post(`/api/posts/${fakeId}/vote`)
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({ type: 'UP' });

      expect(res.status).toBe(404);
    });
  });

  // ===========================================================================
  // POST /api/posts/:id/bookmark
  // ===========================================================================
  describe('POST /api/posts/:id/bookmark', () => {
    it('should return 401 when not authenticated', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);

      const res = await request(app).post(`/api/posts/${post.id}/bookmark`);

      expect(res.status).toBe(401);
    });

    it('should bookmark a post (toggle on)', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);

      const res = await request(app)
        .post(`/api/posts/${post.id}/bookmark`)
        .set('Authorization', `Bearer ${user.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.bookmarked).toBe(true);
    });

    it('should un-bookmark a post (toggle off)', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);

      // Bookmark
      await request(app)
        .post(`/api/posts/${post.id}/bookmark`)
        .set('Authorization', `Bearer ${user.accessToken}`);

      // Un-bookmark
      const res = await request(app)
        .post(`/api/posts/${post.id}/bookmark`)
        .set('Authorization', `Bearer ${user.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.bookmarked).toBe(false);
    });

    it('should return 404 for non-existent post', async () => {
      const user = await createTestUser();
      const fakeId = '00000000-0000-4000-8000-000000000000';

      const res = await request(app)
        .post(`/api/posts/${fakeId}/bookmark`)
        .set('Authorization', `Bearer ${user.accessToken}`);

      expect(res.status).toBe(404);
    });
  });

  // ===========================================================================
  // GET /api/posts/:id/comments
  // ===========================================================================
  describe('GET /api/posts/:id/comments', () => {
    it('should return comments for a post', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);

      // Create a comment directly via the API
      await request(app)
        .post(`/api/posts/${post.id}/comments`)
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({ body: 'This is a test comment on the post.' });

      const res = await request(app).get(`/api/posts/${post.id}/comments`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.data).toHaveLength(1);
      expect(res.body.data.meta).toBeDefined();
    });

    it('should return 404 for non-existent post', async () => {
      const fakeId = '00000000-0000-4000-8000-000000000000';

      const res = await request(app).get(`/api/posts/${fakeId}/comments`);

      expect(res.status).toBe(404);
    });

    it('should paginate comments', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);

      for (let i = 0; i < 5; i++) {
        await request(app)
          .post(`/api/posts/${post.id}/comments`)
          .set('Authorization', `Bearer ${user.accessToken}`)
          .send({ body: `Comment number ${i} for pagination testing.` });
      }

      const res = await request(app).get(`/api/posts/${post.id}/comments?page=1&limit=2`);

      expect(res.status).toBe(200);
      expect(res.body.data.data).toHaveLength(2);
      expect(res.body.data.meta.total).toBe(5);
      expect(res.body.data.meta.totalPages).toBe(3);
    });
  });

  // ===========================================================================
  // POST /api/posts/:id/comments (create comment on a post)
  // ===========================================================================
  describe('POST /api/posts/:id/comments', () => {
    it('should return 401 when not authenticated', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);

      const res = await request(app)
        .post(`/api/posts/${post.id}/comments`)
        .send({ body: 'Unauthenticated comment.' });

      expect(res.status).toBe(401);
    });

    it('should create a comment (201)', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);

      const res = await request(app)
        .post(`/api/posts/${post.id}/comments`)
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({ body: 'Great post, thanks for sharing!' });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.comment).toBeDefined();
      expect(res.body.data.comment.body).toBe('Great post, thanks for sharing!');
    });

    it('should return 400 when comment body is missing', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);

      const res = await request(app)
        .post(`/api/posts/${post.id}/comments`)
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({});

      expect(res.status).toBe(400);
    });
  });
});
