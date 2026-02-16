import request from 'supertest';
import { app } from '../../src/index';
import { prisma, cleanDb } from '../helpers/prisma';
import { createTestUser, createAdminUser, createModeratorUser, TestUser } from '../helpers/auth';
import { createPost } from '../helpers/fixtures';

describe('Comments API', () => {
  beforeEach(async () => {
    await cleanDb();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  // ===========================================================================
  // Helper: create a comment via the API and return the response body
  // ===========================================================================
  async function apiCreateComment(
    postId: string,
    token: string,
    body: string,
    parentId?: string,
  ) {
    const payload: Record<string, string> = { body };
    if (parentId) payload.parentId = parentId;

    const res = await request(app)
      .post(`/api/posts/${postId}/comments`)
      .set('Authorization', `Bearer ${token}`)
      .send(payload);

    return res;
  }

  // ===========================================================================
  // POST /api/posts/:id/comments — create comment
  // ===========================================================================
  describe('POST /api/posts/:id/comments', () => {
    it('should create a top-level comment (201)', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);

      const res = await apiCreateComment(post.id, user.accessToken, 'Top-level comment here!');

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.comment.body).toBe('Top-level comment here!');
      expect(res.body.data.comment.author).toBeDefined();
      expect(res.body.data.comment.author.id).toBe(user.id);
    });

    it('should return 401 when not authenticated', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);

      const res = await request(app)
        .post(`/api/posts/${post.id}/comments`)
        .send({ body: 'No auth comment' });

      expect(res.status).toBe(401);
    });

    it('should return 400 when body is empty', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);

      const res = await request(app)
        .post(`/api/posts/${post.id}/comments`)
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({ body: '' });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Validation failed');
    });

    it('should return 400 when body field is missing', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);

      const res = await request(app)
        .post(`/api/posts/${post.id}/comments`)
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({});

      expect(res.status).toBe(400);
    });

    it('should return 404 for a non-existent post', async () => {
      const user = await createTestUser();
      const fakeId = '00000000-0000-4000-8000-000000000000';

      const res = await apiCreateComment(fakeId, user.accessToken, 'Comment on ghost post');

      expect(res.status).toBe(404);
    });

    it('should create a reply with parentId', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);

      // Create parent comment
      const parentRes = await apiCreateComment(post.id, user.accessToken, 'Parent comment for reply.');
      const parentId = parentRes.body.data.comment.id;

      // Create reply
      const replyUser = await createTestUser({ email: 'replier@test.com' });
      const replyRes = await apiCreateComment(
        post.id,
        replyUser.accessToken,
        'This is a reply to the parent comment.',
        parentId,
      );

      expect(replyRes.status).toBe(201);
      expect(replyRes.body.data.comment.body).toBe('This is a reply to the parent comment.');
    });

    it('should return 404 for a non-existent parentId', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);
      const fakeParentId = '00000000-0000-4000-8000-000000000000';

      const res = await apiCreateComment(
        post.id,
        user.accessToken,
        'Reply to non-existent parent.',
        fakeParentId,
      );

      expect(res.status).toBe(404);
    });

    it('should increment the post commentCount after creating a comment', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);

      await apiCreateComment(post.id, user.accessToken, 'First comment to bump the count.');
      await apiCreateComment(post.id, user.accessToken, 'Second comment to bump the count.');

      const postRes = await request(app).get(`/api/posts/${post.id}`);
      expect(postRes.status).toBe(200);
      // The post's commentCount field should reflect two comments
      const fetchedPost = postRes.body.data.post;
      // Check either the direct commentCount field or the _count relation
      const count = fetchedPost.commentCount ?? fetchedPost._count?.comments;
      expect(count).toBe(2);
    });
  });

  // ===========================================================================
  // PUT /api/comments/:id — update comment
  // ===========================================================================
  describe('PUT /api/comments/:id', () => {
    it('should allow the author to update their comment', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);
      const commentRes = await apiCreateComment(post.id, user.accessToken, 'Original comment body.');
      const commentId = commentRes.body.data.comment.id;

      const res = await request(app)
        .put(`/api/comments/${commentId}`)
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({ body: 'Updated comment body here.' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.comment.body).toBe('Updated comment body here.');
    });

    it('should return 403 when a non-author tries to update', async () => {
      const author = await createTestUser();
      const otherUser = await createTestUser({ email: 'other@test.com' });
      const post = await createPost(author.id);
      const commentRes = await apiCreateComment(post.id, author.accessToken, 'Original comment body.');
      const commentId = commentRes.body.data.comment.id;

      const res = await request(app)
        .put(`/api/comments/${commentId}`)
        .set('Authorization', `Bearer ${otherUser.accessToken}`)
        .send({ body: 'Attempted hijack of comment.' });

      expect(res.status).toBe(403);
    });

    it('should return 401 when not authenticated', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);
      const commentRes = await apiCreateComment(post.id, user.accessToken, 'A comment to update.');
      const commentId = commentRes.body.data.comment.id;

      const res = await request(app)
        .put(`/api/comments/${commentId}`)
        .send({ body: 'No auth update.' });

      expect(res.status).toBe(401);
    });

    it('should return 404 for a non-existent comment', async () => {
      const user = await createTestUser();
      const fakeId = '00000000-0000-4000-8000-000000000000';

      const res = await request(app)
        .put(`/api/comments/${fakeId}`)
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({ body: 'Update ghost comment body.' });

      expect(res.status).toBe(404);
    });

    it('should return 400 when body is empty', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);
      const commentRes = await apiCreateComment(post.id, user.accessToken, 'Comment to validate.');
      const commentId = commentRes.body.data.comment.id;

      const res = await request(app)
        .put(`/api/comments/${commentId}`)
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({ body: '' });

      expect(res.status).toBe(400);
    });

    it('should return 400 when body field is missing', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);
      const commentRes = await apiCreateComment(post.id, user.accessToken, 'Comment without body.');
      const commentId = commentRes.body.data.comment.id;

      const res = await request(app)
        .put(`/api/comments/${commentId}`)
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({});

      expect(res.status).toBe(400);
    });
  });

  // ===========================================================================
  // DELETE /api/comments/:id — delete comment
  // ===========================================================================
  describe('DELETE /api/comments/:id', () => {
    it('should allow the author to delete their comment', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);
      const commentRes = await apiCreateComment(post.id, user.accessToken, 'Comment to delete.');
      const commentId = commentRes.body.data.comment.id;

      const res = await request(app)
        .delete(`/api/comments/${commentId}`)
        .set('Authorization', `Bearer ${user.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe('Comment deleted successfully');
    });

    it('should allow an admin to delete any comment', async () => {
      const author = await createTestUser();
      const admin = await createAdminUser();
      const post = await createPost(author.id);
      const commentRes = await apiCreateComment(post.id, author.accessToken, 'Comment for admin deletion.');
      const commentId = commentRes.body.data.comment.id;

      const res = await request(app)
        .delete(`/api/comments/${commentId}`)
        .set('Authorization', `Bearer ${admin.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('Comment deleted successfully');
    });

    it('should allow a moderator to delete any comment', async () => {
      const author = await createTestUser();
      const moderator = await createModeratorUser();
      const post = await createPost(author.id);
      const commentRes = await apiCreateComment(post.id, author.accessToken, 'Comment for mod deletion.');
      const commentId = commentRes.body.data.comment.id;

      const res = await request(app)
        .delete(`/api/comments/${commentId}`)
        .set('Authorization', `Bearer ${moderator.accessToken}`);

      expect(res.status).toBe(200);
    });

    it('should return 403 when a non-author member tries to delete', async () => {
      const author = await createTestUser();
      const otherUser = await createTestUser({ email: 'other@test.com' });
      const post = await createPost(author.id);
      const commentRes = await apiCreateComment(post.id, author.accessToken, 'Protected comment body.');
      const commentId = commentRes.body.data.comment.id;

      // otherUser is not the author, not admin, not moderator, and not the post author
      const otherPost = await createPost(otherUser.id); // give otherUser their own post
      // The comment is on author's post, so otherUser has no special rights
      const res = await request(app)
        .delete(`/api/comments/${commentId}`)
        .set('Authorization', `Bearer ${otherUser.accessToken}`);

      expect(res.status).toBe(403);
    });

    it('should allow the post author to delete a comment on their post', async () => {
      const postAuthor = await createTestUser();
      const commenter = await createTestUser({ email: 'commenter@test.com' });
      const post = await createPost(postAuthor.id);
      const commentRes = await apiCreateComment(post.id, commenter.accessToken, 'Comment on someone else post.');
      const commentId = commentRes.body.data.comment.id;

      const res = await request(app)
        .delete(`/api/comments/${commentId}`)
        .set('Authorization', `Bearer ${postAuthor.accessToken}`);

      expect(res.status).toBe(200);
    });

    it('should return 401 when not authenticated', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);
      const commentRes = await apiCreateComment(post.id, user.accessToken, 'Comment needing auth.');
      const commentId = commentRes.body.data.comment.id;

      const res = await request(app).delete(`/api/comments/${commentId}`);

      expect(res.status).toBe(401);
    });

    it('should return 404 for a non-existent comment', async () => {
      const user = await createTestUser();
      const fakeId = '00000000-0000-4000-8000-000000000000';

      const res = await request(app)
        .delete(`/api/comments/${fakeId}`)
        .set('Authorization', `Bearer ${user.accessToken}`);

      expect(res.status).toBe(404);
    });

    it('should also delete child replies when deleting a parent comment', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);

      const parentRes = await apiCreateComment(post.id, user.accessToken, 'Parent with replies below.');
      const parentId = parentRes.body.data.comment.id;

      await apiCreateComment(post.id, user.accessToken, 'Reply one to parent.', parentId);
      await apiCreateComment(post.id, user.accessToken, 'Reply two to parent.', parentId);

      // Delete the parent comment
      const res = await request(app)
        .delete(`/api/comments/${parentId}`)
        .set('Authorization', `Bearer ${user.accessToken}`);

      expect(res.status).toBe(200);

      // Verify the comments are gone by checking the post's comments
      const commentsRes = await request(app).get(`/api/posts/${post.id}/comments`);
      expect(commentsRes.status).toBe(200);
      expect(commentsRes.body.data.data).toHaveLength(0);
    });
  });

  // ===========================================================================
  // POST /api/comments/:id/vote — vote on a comment
  // ===========================================================================
  describe('POST /api/comments/:id/vote', () => {
    it('should return 401 when not authenticated', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);
      const commentRes = await apiCreateComment(post.id, user.accessToken, 'Voteable comment body.');
      const commentId = commentRes.body.data.comment.id;

      const res = await request(app)
        .post(`/api/comments/${commentId}/vote`)
        .send({ type: 'UP' });

      expect(res.status).toBe(401);
    });

    it('should upvote a comment', async () => {
      const author = await createTestUser();
      const voter = await createTestUser({ email: 'voter@test.com' });
      const post = await createPost(author.id);
      const commentRes = await apiCreateComment(post.id, author.accessToken, 'Comment to upvote here.');
      const commentId = commentRes.body.data.comment.id;

      const res = await request(app)
        .post(`/api/comments/${commentId}/vote`)
        .set('Authorization', `Bearer ${voter.accessToken}`)
        .send({ type: 'UP' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.vote.upvoteCount).toBe(1);
      expect(res.body.data.vote.userVote).toBe('UP');
    });

    it('should toggle off an existing upvote on a comment', async () => {
      const author = await createTestUser();
      const voter = await createTestUser({ email: 'voter@test.com' });
      const post = await createPost(author.id);
      const commentRes = await apiCreateComment(post.id, author.accessToken, 'Toggle vote comment.');
      const commentId = commentRes.body.data.comment.id;

      // Upvote
      await request(app)
        .post(`/api/comments/${commentId}/vote`)
        .set('Authorization', `Bearer ${voter.accessToken}`)
        .send({ type: 'UP' });

      // Toggle off
      const res = await request(app)
        .post(`/api/comments/${commentId}/vote`)
        .set('Authorization', `Bearer ${voter.accessToken}`)
        .send({ type: 'UP' });

      expect(res.status).toBe(200);
      expect(res.body.data.vote.upvoteCount).toBe(0);
      expect(res.body.data.vote.userVote).toBeNull();
    });

    it('should return 400 for invalid vote type', async () => {
      const user = await createTestUser();
      const post = await createPost(user.id);
      const commentRes = await apiCreateComment(post.id, user.accessToken, 'Bad vote comment body.');
      const commentId = commentRes.body.data.comment.id;

      const res = await request(app)
        .post(`/api/comments/${commentId}/vote`)
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send({ type: 'INVALID' });

      expect(res.status).toBe(400);
    });
  });
});
