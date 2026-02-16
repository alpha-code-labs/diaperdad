// =============================================================================
// Post Service
// CRUD for forum posts, voting, bookmarking, and comment retrieval.
// =============================================================================

import { Prisma, VoteType } from '@prisma/client';
type TransactionClient = Prisma.TransactionClient;
import prisma from '../config/database';
import { AppError } from '../middleware/errorHandler';
import { paginate } from '../utils/helpers';
import * as statsService from './statsService';
import { createNotification } from './notificationService';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface GetPostsFilters {
  categorySlug?: string;
  groupId?: string;
  sort?: 'recent' | 'popular' | 'most_commented';
  search?: string;
  page?: number;
  limit?: number;
}

interface CreatePostData {
  title: string;
  body: string;
  authorId: string;
  categoryId?: string;
  groupId?: string;
  isAnonymous?: boolean;
}

interface UpdatePostData {
  title?: string;
  body?: string;
}

// ---------------------------------------------------------------------------
// Common includes
// ---------------------------------------------------------------------------

const POST_AUTHOR_SELECT = {
  id: true,
  displayName: true,
  avatarUrl: true,
} as const;

// ---------------------------------------------------------------------------
// Service Functions
// ---------------------------------------------------------------------------

/**
 * Get a paginated, filterable, sortable list of posts.
 */
export async function getPosts(filters: GetPostsFilters) {
  const {
    categorySlug,
    groupId,
    sort = 'recent',
    search,
    page = 1,
    limit = 20,
  } = filters;

  const { skip, take } = paginate(page, limit);

  // Build where clause
  const where: Prisma.PostWhereInput = {};

  if (categorySlug) {
    where.category = { slug: categorySlug };
  }

  if (groupId) {
    where.groupId = groupId;
  }

  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { body: { contains: search, mode: 'insensitive' } },
    ];
  }

  // Build order-by clause
  let orderBy: Prisma.PostOrderByWithRelationInput;
  switch (sort) {
    case 'popular':
      orderBy = { upvoteCount: 'desc' };
      break;
    case 'most_commented':
      orderBy = { commentCount: 'desc' };
      break;
    case 'recent':
    default:
      orderBy = { createdAt: 'desc' };
      break;
  }

  const [posts, total] = await Promise.all([
    prisma.post.findMany({
      where,
      skip,
      take,
      orderBy: [{ isPinned: 'desc' }, { pinnedAt: 'desc' }, orderBy],
      include: {
        author: { select: POST_AUTHOR_SELECT },
        category: { select: { id: true, name: true, slug: true } },
        _count: { select: { comments: true } },
      },
    }),
    prisma.post.count({ where }),
  ]);

  return {
    data: posts,
    meta: {
      page,
      limit: take,
      total,
      totalPages: Math.ceil(total / take),
    },
  };
}

/**
 * Get a single post by ID with full details.
 */
export async function getPostById(id: string, userId?: string) {
  const post = await prisma.post.findUnique({
    where: { id },
    include: {
      author: { select: POST_AUTHOR_SELECT },
      category: { select: { id: true, name: true, slug: true } },
      group: { select: { id: true, name: true, slug: true } },
      _count: { select: { comments: true, votes: true, bookmarks: true } },
    },
  });

  if (!post) {
    throw new AppError('Post not found', 404);
  }

  // Look up the current user's vote and bookmark state
  let userVote: VoteType | null = null;
  let hasBookmarked = false;
  if (userId) {
    const vote = await prisma.vote.findUnique({
      where: { userId_postId: { userId, postId: id } },
      select: { type: true },
    });
    userVote = vote?.type ?? null;

    const bookmark = await prisma.bookmark.findUnique({
      where: { userId_postId: { userId, postId: id } },
    });
    hasBookmarked = !!bookmark;
  }

  return { ...post, userVote, hasBookmarked };
}

/**
 * Create a new forum post.
 */
export async function createPost(data: CreatePostData) {
  const { title, body, authorId, categoryId, groupId, isAnonymous } = data;

  // Verify category exists when provided
  if (categoryId) {
    const category = await prisma.forumCategory.findUnique({ where: { id: categoryId } });
    if (!category) {
      throw new AppError('Category not found', 404);
    }
  }

  // Verify group exists when provided
  if (groupId) {
    const group = await prisma.group.findUnique({ where: { id: groupId } });
    if (!group) {
      throw new AppError('Group not found', 404);
    }
  }

  const post = await prisma.post.create({
    data: {
      title,
      body,
      authorId,
      categoryId: categoryId ?? null,
      groupId: groupId ?? null,
      isAnonymous: isAnonymous ?? false,
    },
    include: {
      author: { select: POST_AUTHOR_SELECT },
      category: { select: { id: true, name: true, slug: true } },
    },
  });

  try { await statsService.awardCreatePost(authorId); } catch (e) { console.error('[Stats]', e); }

  return post;
}

/**
 * Toggle pin state on a post. Any authenticated user can pin/unpin.
 */
export async function togglePinPost(id: string, isPinned: boolean) {
  const post = await prisma.post.findUnique({ where: { id } });
  if (!post) {
    throw new AppError('Post not found', 404);
  }

  const updatedPost = await prisma.post.update({
    where: { id },
    data: {
      isPinned,
      pinnedAt: isPinned ? new Date() : null,
    },
    include: {
      author: { select: POST_AUTHOR_SELECT },
      category: { select: { id: true, name: true, slug: true } },
      _count: { select: { comments: true } },
    },
  });

  return updatedPost;
}

/**
 * Update a post (only by the original author).
 */
export async function updatePost(id: string, authorId: string, data: UpdatePostData) {
  const post = await prisma.post.findUnique({ where: { id } });
  if (!post) {
    throw new AppError('Post not found', 404);
  }

  if (post.authorId !== authorId) {
    throw new AppError('You are not authorised to edit this post', 403);
  }

  const updatedPost = await prisma.post.update({
    where: { id },
    data: {
      title: data.title,
      body: data.body,
    },
    include: {
      author: { select: POST_AUTHOR_SELECT },
      category: { select: { id: true, name: true, slug: true } },
    },
  });

  return updatedPost;
}

/**
 * Delete a post. Allowed for the author, admins, or moderators.
 */
export async function deletePost(id: string, authorId: string, userRole: string): Promise<void> {
  const post = await prisma.post.findUnique({ where: { id } });
  if (!post) {
    throw new AppError('Post not found', 404);
  }

  const isOwner = post.authorId === authorId;
  const isPrivileged = userRole === 'ADMIN' || userRole === 'MODERATOR';

  if (!isOwner && !isPrivileged) {
    throw new AppError('You are not authorised to delete this post', 403);
  }

  // Delete related records, then the post, inside a transaction
  await prisma.$transaction(async (tx: TransactionClient) => {
    // Delete child comments (replies first, then top-level)
    await tx.comment.deleteMany({ where: { postId: id, parentId: { not: null } } });
    await tx.comment.deleteMany({ where: { postId: id } });

    await tx.vote.deleteMany({ where: { postId: id } });
    await tx.bookmark.deleteMany({ where: { postId: id } });
    await tx.report.deleteMany({ where: { postId: id } });

    await tx.post.delete({ where: { id } });
  });
}

/**
 * Vote on a post (toggle / switch logic).
 *
 * - If the user has no existing vote, create one.
 * - If the user has a vote of the same type, remove it (toggle off).
 * - If the user has a vote of a different type, switch it.
 *
 * Returns the new upvoteCount for the post and the user's current vote state.
 */
export async function votePost(
  postId: string,
  userId: string,
  type: VoteType,
): Promise<{ upvoteCount: number; downvoteCount: number; userVote: VoteType | null }> {
  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post) {
    throw new AppError('Post not found', 404);
  }

  const existingVote = await prisma.vote.findUnique({
    where: { userId_postId: { userId, postId } },
  });

  let upDelta = 0;
  let downDelta = 0;
  let userVote: VoteType | null = null;

  if (existingVote) {
    if (existingVote.type === type) {
      // Toggle off — remove existing vote
      await prisma.vote.delete({ where: { id: existingVote.id } });
      if (type === VoteType.UP) upDelta = -1;
      else downDelta = -1;
      userVote = null;
    } else {
      // Switch vote type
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
      data: { userId, postId, type },
    });
    if (type === VoteType.UP) upDelta = 1;
    else downDelta = 1;
    userVote = type;
  }

  const updatedPost = await prisma.post.update({
    where: { id: postId },
    data: {
      upvoteCount: { increment: upDelta },
      downvoteCount: { increment: downDelta },
    },
  });

  // Award DadPoints to content author on new upvote (not self-vote)
  if (upDelta === 1 && userId !== post.authorId) {
    try { await statsService.awardReceiveUpvote(post.authorId); } catch (e) { console.error('[Stats]', e); }
    // Notify post author about the upvote
    try {
      await createNotification({
        userId: post.authorId,
        type: 'POST_UPVOTE',
        title: 'Your post was upvoted',
        body: `Someone upvoted "${post.title}"`,
        linkUrl: `/forums/post/${post.id}`,
      });
    } catch (e) { console.error('[Notification]', e); }
  }

  return {
    upvoteCount: updatedPost.upvoteCount,
    downvoteCount: updatedPost.downvoteCount,
    userVote,
  };
}

/**
 * Toggle a bookmark on a post.
 */
export async function bookmarkPost(
  postId: string,
  userId: string,
): Promise<{ bookmarked: boolean }> {
  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post) {
    throw new AppError('Post not found', 404);
  }

  const existingBookmark = await prisma.bookmark.findUnique({
    where: { userId_postId: { userId, postId } },
  });

  if (existingBookmark) {
    await prisma.bookmark.delete({ where: { id: existingBookmark.id } });
    return { bookmarked: false };
  }

  await prisma.bookmark.create({
    data: { userId, postId },
  });

  return { bookmarked: true };
}

/**
 * Get paginated comments for a post, with one level of nested replies.
 */
export async function getPostComments(postId: string, page: number = 1, limit: number = 20, userId?: string) {
  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post) {
    throw new AppError('Post not found', 404);
  }

  const { skip, take } = paginate(page, limit);

  // Only fetch top-level comments (parentId is null).
  // Replies are eagerly loaded via the include.
  const where: Prisma.CommentWhereInput = {
    postId,
    parentId: null,
  };

  const [comments, total] = await Promise.all([
    prisma.comment.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'asc' },
      include: {
        author: { select: POST_AUTHOR_SELECT },
        replies: {
          orderBy: { createdAt: 'asc' },
          include: {
            author: { select: POST_AUTHOR_SELECT },
          },
        },
        _count: { select: { votes: true } },
      },
    }),
    prisma.comment.count({ where }),
  ]);

  // Enrich comments with the current user's vote state
  const allCommentIds: string[] = [];
  for (const c of comments) {
    allCommentIds.push(c.id);
    for (const r of c.replies) {
      allCommentIds.push(r.id);
    }
  }

  let userVoteMap = new Map<string, VoteType>();
  if (userId && allCommentIds.length > 0) {
    const userVotes = await prisma.vote.findMany({
      where: { userId, commentId: { in: allCommentIds } },
      select: { commentId: true, type: true },
    });
    for (const v of userVotes) {
      if (v.commentId) userVoteMap.set(v.commentId, v.type);
    }
  }

  const enrichedComments = comments.map((c) => ({
    ...c,
    userVote: userVoteMap.get(c.id) || null,
    replies: c.replies.map((r) => ({
      ...r,
      userVote: userVoteMap.get(r.id) || null,
    })),
  }));

  return {
    data: enrichedComments,
    meta: {
      page,
      limit: take,
      total,
      totalPages: Math.ceil(total / take),
    },
  };
}
