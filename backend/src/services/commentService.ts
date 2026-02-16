// =============================================================================
// Comment Service
// Create, update, delete, and vote on comments.
// =============================================================================

import { Prisma, VoteType } from '@prisma/client';
import prisma from '../config/database';
import { AppError } from '../middleware/errorHandler';
import * as statsService from './statsService';
import { createNotification } from './notificationService';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface CreateCommentData {
  body: string;
  authorId: string;
  postId?: string;
  articleId?: string;
  parentId?: string;
  isAnonymous?: boolean;
}

// ---------------------------------------------------------------------------
// Common selects
// ---------------------------------------------------------------------------

const COMMENT_AUTHOR_SELECT = {
  id: true,
  displayName: true,
  avatarUrl: true,
} as const;

// ---------------------------------------------------------------------------
// Service Functions
// ---------------------------------------------------------------------------

/**
 * Create a comment on a post, article, or as a reply to another comment.
 */
export async function createComment(data: CreateCommentData) {
  const { body, authorId, postId, articleId, parentId, isAnonymous } = data;

  // Must target at least one entity
  if (!postId && !articleId) {
    throw new AppError('A comment must be associated with a post or an article', 400);
  }

  // If replying, verify the parent comment exists
  if (parentId) {
    const parentComment = await prisma.comment.findUnique({ where: { id: parentId } });
    if (!parentComment) {
      throw new AppError('Parent comment not found', 404);
    }
  }

  // If targeting a post, verify it exists
  if (postId) {
    const post = await prisma.post.findUnique({ where: { id: postId } });
    if (!post) {
      throw new AppError('Post not found', 404);
    }
  }

  // If targeting an article, verify it exists
  if (articleId) {
    const article = await prisma.article.findUnique({ where: { id: articleId } });
    if (!article) {
      throw new AppError('Article not found', 404);
    }
  }

  // Create the comment and, when applicable, increment the post's commentCount
  // inside a transaction for consistency.
  const comment = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const newComment = await tx.comment.create({
      data: {
        body,
        authorId,
        postId: postId ?? null,
        articleId: articleId ?? null,
        parentId: parentId ?? null,
        isAnonymous: isAnonymous ?? false,
      },
      include: {
        author: { select: COMMENT_AUTHOR_SELECT },
      },
    });

    // Increment commentCount on the related post
    if (postId) {
      await tx.post.update({
        where: { id: postId },
        data: { commentCount: { increment: 1 } },
      });
    }

    return newComment;
  });

  try { await statsService.awardCreateComment(authorId); } catch (e) { console.error('[Stats]', e); }

  // Notify post/article author about the new comment (not self-comments)
  try {
    if (postId) {
      const post = await prisma.post.findUnique({
        where: { id: postId },
        select: { authorId: true, title: true },
      });
      if (post && post.authorId !== authorId) {
        await createNotification({
          userId: post.authorId,
          type: 'COMMENT_REPLY',
          title: 'New comment on your post',
          body: `${comment.author?.displayName ?? 'Someone'} commented on "${post.title}"`,
          linkUrl: `/forums/post/${postId}`,
        });
      }
    } else if (articleId) {
      const article = await prisma.article.findUnique({
        where: { id: articleId },
        select: { authorId: true, title: true },
      });
      if (article && article.authorId !== authorId) {
        await createNotification({
          userId: article.authorId,
          type: 'COMMENT_REPLY',
          title: 'New comment on your article',
          body: `${comment.author?.displayName ?? 'Someone'} commented on "${article.title}"`,
          linkUrl: `/articles/${articleId}`,
        });
      }
    }
  } catch (e) { console.error('[Notification]', e); }

  return comment;
}

/**
 * Update a comment's body (owner only).
 */
export async function updateComment(id: string, authorId: string, body: string) {
  const comment = await prisma.comment.findUnique({ where: { id } });
  if (!comment) {
    throw new AppError('Comment not found', 404);
  }

  if (comment.authorId !== authorId) {
    throw new AppError('You are not authorised to edit this comment', 403);
  }

  const updatedComment = await prisma.comment.update({
    where: { id },
    data: { body },
    include: {
      author: { select: COMMENT_AUTHOR_SELECT },
    },
  });

  return updatedComment;
}

/**
 * Delete a comment. Allowed for the author, admins, or moderators.
 * Decrements the commentCount on the associated post when applicable.
 */
export async function deleteComment(
  id: string,
  requesterId: string,
  userRole: string,
): Promise<void> {
  const comment = await prisma.comment.findUnique({ where: { id } });
  if (!comment) {
    throw new AppError('Comment not found', 404);
  }

  const isOwner = comment.authorId === requesterId;
  const isPrivileged = userRole === 'ADMIN' || userRole === 'MODERATOR';

  // Check if requester is the author of the post this comment belongs to
  let isPostAuthor = false;
  if (!isOwner && !isPrivileged && comment.postId) {
    const post = await prisma.post.findUnique({
      where: { id: comment.postId },
      select: { authorId: true },
    });
    isPostAuthor = post?.authorId === requesterId;
  }

  if (!isOwner && !isPrivileged && !isPostAuthor) {
    throw new AppError('You are not authorised to delete this comment', 403);
  }

  await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    // Count this comment plus all its direct replies so we can decrement properly
    const replyCount = await tx.comment.count({ where: { parentId: id } });

    // Delete replies first (one level deep)
    await tx.vote.deleteMany({
      where: {
        comment: { parentId: id },
      },
    });
    await tx.comment.deleteMany({ where: { parentId: id } });

    // Delete votes on the comment itself
    await tx.vote.deleteMany({ where: { commentId: id } });

    // Delete reports referencing this comment
    await tx.report.deleteMany({ where: { commentId: id } });

    // Delete the comment
    await tx.comment.delete({ where: { id } });

    // Decrement commentCount on the associated post (this comment + its replies)
    if (comment.postId) {
      await tx.post.update({
        where: { id: comment.postId },
        data: { commentCount: { decrement: 1 + replyCount } },
      });
    }
  });
}

/**
 * Vote on a comment (toggle / switch logic, identical to post voting).
 *
 * - No existing vote  -> create vote
 * - Same vote type    -> remove vote (toggle off)
 * - Different type    -> switch vote
 */
export async function voteComment(
  commentId: string,
  userId: string,
  type: VoteType,
): Promise<{ upvoteCount: number; downvoteCount: number; userVote: VoteType | null }> {
  const comment = await prisma.comment.findUnique({ where: { id: commentId } });
  if (!comment) {
    throw new AppError('Comment not found', 404);
  }

  const existingVote = await prisma.vote.findUnique({
    where: { userId_commentId: { userId, commentId } },
  });

  let upDelta = 0;
  let downDelta = 0;
  let userVote: VoteType | null = null;

  if (existingVote) {
    if (existingVote.type === type) {
      // Toggle off
      await prisma.vote.delete({ where: { id: existingVote.id } });
      if (type === VoteType.UP) upDelta = -1;
      else downDelta = -1;
      userVote = null;
    } else {
      // Switch
      await prisma.vote.update({
        where: { id: existingVote.id },
        data: { type },
      });
      if (type === VoteType.UP) {
        upDelta = 1;
        downDelta = -1;
      } else {
        upDelta = -1;
        downDelta = 1;
      }
      userVote = type;
    }
  } else {
    // New vote
    await prisma.vote.create({
      data: { userId, commentId, type },
    });
    if (type === VoteType.UP) upDelta = 1;
    else downDelta = 1;
    userVote = type;
  }

  const updatedComment = await prisma.comment.update({
    where: { id: commentId },
    data: {
      upvoteCount: { increment: upDelta },
      downvoteCount: { increment: downDelta },
    },
  });

  // Award DadPoints to content author on new upvote (not self-vote)
  if (upDelta === 1 && userId !== comment.authorId) {
    try { await statsService.awardReceiveUpvote(comment.authorId); } catch (e) { console.error('[Stats]', e); }
  }

  return {
    upvoteCount: updatedComment.upvoteCount,
    downvoteCount: updatedComment.downvoteCount,
    userVote,
  };
}
