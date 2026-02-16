'use client';

import React, { useState, FormEvent } from 'react';
import { formatDistanceToNow } from 'date-fns';
import {
  FiArrowUp,
  FiArrowDown,
  FiMessageSquare,
  FiTrash2,
  FiEdit2,
  FiUser,
  FiClock,
} from 'react-icons/fi';
import api from '@/lib/api';
import { useAuthContext } from '@/context/AuthContext';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import UserLink from '@/components/ui/UserLink';

/* ── Types ─────────────────────────────────────────────────────── */

export interface CommentAuthor {
  id: string;
  displayName: string;
  avatarUrl?: string;
}

export interface Comment {
  id: string;
  body: string;
  author: CommentAuthor;
  isAnonymous?: boolean;
  upvoteCount: number;
  downvoteCount: number;
  userVote?: 'UP' | 'DOWN' | null;
  parentId?: string | null;
  replies?: Comment[];
  createdAt: string;
}

interface CommentSectionProps {
  postId?: string;
  articleId?: string;
  postAuthorId?: string;
  comments: Comment[];
  onCommentsChange?: (comments: Comment[]) => void;
}

/* ── Helpers ───────────────────────────────────────────────────── */

function formatTimestamp(dateStr: string): string {
  try {
    return formatDistanceToNow(new Date(dateStr), { addSuffix: true });
  } catch {
    return '';
  }
}

/**
 * Organise a flat list of comments into a nested tree based on parentId.
 */
function buildCommentTree(comments: Comment[]): Comment[] {
  const map = new Map<string, Comment>();
  const roots: Comment[] = [];

  // Index every comment
  comments.forEach((c) => {
    map.set(c.id, { ...c, replies: c.replies || [] });
  });

  // Build tree
  map.forEach((comment) => {
    if (comment.parentId && map.has(comment.parentId)) {
      const parent = map.get(comment.parentId)!;
      parent.replies = parent.replies || [];
      parent.replies.push(comment);
    } else {
      roots.push(comment);
    }
  });

  return roots;
}

/* ── Single comment component ──────────────────────────────────── */

interface SingleCommentProps {
  comment: Comment;
  postId?: string;
  articleId?: string;
  postAuthorId?: string;
  depth: number;
  onVote: (commentId: string, type: 'UP' | 'DOWN') => void;
  onDelete: (commentId: string) => void;
  onEdit: (commentId: string, newBody: string) => void;
  onReplySubmitted: (newComment: Comment) => void;
  currentUserId?: string;
}

function SingleComment({
  comment,
  postId,
  articleId,
  postAuthorId,
  depth,
  onVote,
  onDelete,
  onEdit,
  onReplySubmitted,
  currentUserId,
}: SingleCommentProps) {
  const [showReplyForm, setShowReplyForm] = useState(false);
  const [replyBody, setReplyBody] = useState('');
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);
  const [isDeletingComment, setIsDeletingComment] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editBody, setEditBody] = useState(comment.body);
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);

  const isOwner = currentUserId && comment.author?.id === currentUserId;
  const isPostAuthor = currentUserId && postAuthorId === currentUserId;
  const canDelete = isOwner || isPostAuthor;
  const authorName = comment.isAnonymous ? 'Anonymous Dad' : comment.author?.displayName || 'Member';
  const authorAvatar = comment.isAnonymous ? undefined : comment.author?.avatarUrl;
  const maxDepth = 1;

  const handleReplySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!replyBody.trim()) return;

    setIsSubmittingReply(true);
    try {
      const entityPath = postId ? `/posts/${postId}/comments` : `/articles/${articleId}/comments`;
      const response = await api.post(entityPath, {
        body: replyBody.trim(),
        parentId: comment.id,
      });
      const raw = response.data?.data;
      const newComment: Comment = raw?.comment || raw;
      onReplySubmitted(newComment);
      setReplyBody('');
      setShowReplyForm(false);
    } catch {
      // Silently handle; the user can retry
    } finally {
      setIsSubmittingReply(false);
    }
  };

  const handleDelete = async () => {
    setShowDeleteConfirm(false);
    setIsDeletingComment(true);
    try {
      await api.delete(`/comments/${comment.id}`);
      onDelete(comment.id);
    } catch {
      // Silently handle
    } finally {
      setIsDeletingComment(false);
    }
  };

  const handleEditSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editBody.trim() || editBody.trim() === comment.body) {
      setIsEditing(false);
      setEditBody(comment.body);
      return;
    }
    setIsSubmittingEdit(true);
    try {
      const response = await api.put(`/comments/${comment.id}`, {
        body: editBody.trim(),
      });
      const raw = response.data?.data;
      const updated = raw?.comment || raw;
      onEdit(comment.id, updated.body || editBody.trim());
      setIsEditing(false);
    } catch {
      // Silently handle
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  return (
    <div
      className={`${depth > 0 ? 'ml-6 pl-4 border-l-2 border-gray-100 dark:border-night-600' : ''}`}
    >
      <div className="py-4">
        {/* Author row */}
        <div className="flex items-center gap-2 mb-2">
          {comment.isAnonymous ? (
            <>
              <div className="h-7 w-7 rounded-full bg-gray-200 dark:bg-night-600 flex items-center justify-center flex-shrink-0">
                <FiUser className="h-3.5 w-3.5 text-gray-400 dark:text-gray-500" />
              </div>
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {authorName}
              </span>
            </>
          ) : (
            <UserLink
              userId={comment.author?.id}
              displayName={authorName}
              avatarUrl={authorAvatar}
              avatarSize="sm"
              nameClassName="text-sm font-medium text-gray-700 dark:text-gray-300"
            />
          )}
          <span className="text-xs text-gray-400 dark:text-gray-500 flex items-center gap-1">
            <FiClock className="h-3 w-3" />
            {formatTimestamp(comment.createdAt)}
          </span>
        </div>

        {/* Comment body (or inline edit form) */}
        {isEditing ? (
          <form onSubmit={handleEditSubmit} className="pl-9 mt-1">
            <textarea
              value={editBody}
              onChange={(e) => setEditBody(e.target.value)}
              rows={3}
              className="
                block w-full rounded-lg border border-gray-300 dark:border-night-500 px-3 py-2
                text-sm text-gray-900 dark:text-gray-100 bg-white dark:bg-night-800
                focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none
                resize-y
              "
            />
            <div className="flex items-center gap-2 mt-2">
              <Button
                type="submit"
                size="sm"
                loading={isSubmittingEdit}
                disabled={!editBody.trim() || isSubmittingEdit}
              >
                Save
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setIsEditing(false);
                  setEditBody(comment.body);
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <div className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap leading-relaxed pl-9">
            {comment.body}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-3 mt-2 pl-9">
          {/* Like (upvote) */}
          <button
            onClick={() => onVote(comment.id, 'UP')}
            className={`
              flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium
              transition-colors duration-150
              ${
                comment.userVote === 'UP'
                  ? 'text-blue-600 bg-blue-50 dark:bg-blue-900/30 hover:bg-blue-100 dark:hover:bg-blue-900/50'
                  : 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-400 hover:bg-gray-100 dark:hover:bg-night-700'
              }
            `}
            aria-label="Like comment"
          >
            <FiArrowUp className="h-3.5 w-3.5" />
            <span>Like{comment.upvoteCount > 0 ? ` (${comment.upvoteCount})` : ''}</span>
          </button>

          {/* Unlike (downvote) */}
          <button
            onClick={() => onVote(comment.id, 'DOWN')}
            className={`
              flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium
              transition-colors duration-150
              ${
                comment.userVote === 'DOWN'
                  ? 'text-red-500 dark:text-red-400 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40'
                  : 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-400 hover:bg-gray-100 dark:hover:bg-night-700'
              }
            `}
            aria-label="Unlike comment"
          >
            <FiArrowDown className="h-3.5 w-3.5" />
            <span>Unlike{comment.downvoteCount > 0 ? ` (${comment.downvoteCount})` : ''}</span>
          </button>

          {/* Reply (only if within depth limit) */}
          {depth < maxDepth && (
            <button
              onClick={() => setShowReplyForm(!showReplyForm)}
              className="flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-400 hover:bg-gray-100 dark:hover:bg-night-700 transition-colors duration-150"
              aria-label="Reply to comment"
            >
              <FiMessageSquare className="h-3.5 w-3.5" />
              <span>Reply</span>
            </button>
          )}

          {/* Edit (owner only) */}
          {isOwner && !isEditing && (
            <button
              onClick={() => setIsEditing(true)}
              className="flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-400 hover:bg-gray-100 dark:hover:bg-night-700 transition-colors duration-150"
              aria-label="Edit comment"
            >
              <FiEdit2 className="h-3.5 w-3.5" />
              <span>Edit</span>
            </button>
          )}

          {/* Delete (owner OR post author) */}
          {canDelete && (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              disabled={isDeletingComment}
              className="flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-gray-400 dark:text-gray-500 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors duration-150 disabled:opacity-50"
              aria-label="Delete comment"
            >
              <FiTrash2 className="h-3.5 w-3.5" />
              <span>{isDeletingComment ? 'Deleting...' : 'Delete'}</span>
            </button>
          )}
        </div>

        {/* Inline reply form */}
        {showReplyForm && (
          <form onSubmit={handleReplySubmit} className="mt-3 pl-9">
            <textarea
              value={replyBody}
              onChange={(e) => setReplyBody(e.target.value)}
              placeholder="Write a reply..."
              rows={3}
              className="
                block w-full rounded-lg border border-gray-300 dark:border-night-500 px-3 py-2
                text-sm text-gray-900 dark:text-gray-100 bg-white dark:bg-night-800 placeholder:text-gray-400 dark:placeholder:text-gray-500
                focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none
                resize-y
              "
            />
            <div className="flex items-center gap-2 mt-2">
              <Button
                type="submit"
                size="sm"
                loading={isSubmittingReply}
                disabled={!replyBody.trim() || isSubmittingReply}
              >
                Reply
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setShowReplyForm(false);
                  setReplyBody('');
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        )}

        {/* Delete Confirmation Modal */}
        <Modal
          isOpen={showDeleteConfirm}
          onClose={() => !isDeletingComment && setShowDeleteConfirm(false)}
          title="Delete Comment"
          size="sm"
        >
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
            Are you sure you want to delete this comment? This cannot be undone.
          </p>
          <div className="flex items-center justify-end gap-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowDeleteConfirm(false)}
              disabled={isDeletingComment}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={handleDelete}
              loading={isDeletingComment}
            >
              Delete
            </Button>
          </div>
        </Modal>
      </div>

      {/* Nested replies */}
      {comment.replies && comment.replies.length > 0 && (
        <div>
          {comment.replies.map((reply) => (
            <SingleComment
              key={reply.id}
              comment={reply}
              postId={postId}
              articleId={articleId}
              postAuthorId={postAuthorId}
              depth={depth + 1}
              onVote={onVote}
              onDelete={onDelete}
              onEdit={onEdit}
              onReplySubmitted={onReplySubmitted}
              currentUserId={currentUserId}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Main CommentSection Component ─────────────────────────────── */

export default function CommentSection({
  postId,
  articleId,
  postAuthorId,
  comments: initialComments,
  onCommentsChange,
}: CommentSectionProps) {
  const { user, isAuthenticated } = useAuthContext();
  const [comments, setComments] = useState<Comment[]>(initialComments);
  const [newCommentBody, setNewCommentBody] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Keep in sync if parent re-fetches
  React.useEffect(() => {
    setComments(initialComments);
  }, [initialComments]);

  const updateComments = (updated: Comment[]) => {
    setComments(updated);
    onCommentsChange?.(updated);
  };

  /* Submit a new top-level comment */
  const handleNewComment = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!newCommentBody.trim()) return;

    if (!isAuthenticated) {
      setError('You must be logged in to comment.');
      return;
    }

    setIsSubmitting(true);
    try {
      const entityPath = postId ? `/posts/${postId}/comments` : `/articles/${articleId}/comments`;
      const response = await api.post(entityPath, {
        body: newCommentBody.trim(),
      });
      const raw = response.data?.data;
      const newComment: Comment = raw?.comment || raw;
      updateComments([newComment, ...comments]);
      setNewCommentBody('');
    } catch {
      setError('Failed to post comment. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  /* Vote on a comment (like / unlike) */
  const handleVote = async (commentId: string, type: 'UP' | 'DOWN') => {
    if (!isAuthenticated) return;

    try {
      await api.post(`/comments/${commentId}/vote`, { type });

      // Optimistic update
      const updateVoteInTree = (list: Comment[]): Comment[] =>
        list.map((c) => {
          if (c.id === commentId) {
            const currentVote = c.userVote;
            let newUpvoteCount = c.upvoteCount;
            let newDownvoteCount = c.downvoteCount;
            let newUserVote: 'UP' | 'DOWN' | null;

            if (currentVote === type) {
              // Toggle off
              if (type === 'UP') newUpvoteCount -= 1;
              else newDownvoteCount -= 1;
              newUserVote = null;
            } else if (currentVote) {
              // Switch vote
              if (type === 'UP') {
                newUpvoteCount += 1;
                newDownvoteCount -= 1;
              } else {
                newUpvoteCount -= 1;
                newDownvoteCount += 1;
              }
              newUserVote = type;
            } else {
              // New vote
              if (type === 'UP') newUpvoteCount += 1;
              else newDownvoteCount += 1;
              newUserVote = type;
            }

            return {
              ...c,
              userVote: newUserVote,
              upvoteCount: newUpvoteCount,
              downvoteCount: newDownvoteCount,
            };
          }
          if (c.replies && c.replies.length > 0) {
            return { ...c, replies: updateVoteInTree(c.replies) };
          }
          return c;
        });

      updateComments(updateVoteInTree(comments));
    } catch {
      // Silently handle
    }
  };

  /* Delete a comment */
  const handleDelete = (commentId: string) => {
    const removeComment = (list: Comment[]): Comment[] =>
      list
        .filter((c) => c.id !== commentId)
        .map((c) => ({
          ...c,
          replies: c.replies ? removeComment(c.replies) : [],
        }));

    updateComments(removeComment(comments));
  };

  /* Edit a comment */
  const handleEdit = (commentId: string, newBody: string) => {
    const editInTree = (list: Comment[]): Comment[] =>
      list.map((c) => {
        if (c.id === commentId) {
          return { ...c, body: newBody };
        }
        if (c.replies && c.replies.length > 0) {
          return { ...c, replies: editInTree(c.replies) };
        }
        return c;
      });

    updateComments(editInTree(comments));
  };

  /* Handle a new reply being added */
  const handleReplySubmitted = (newReply: Comment) => {
    const addReply = (list: Comment[]): Comment[] =>
      list.map((c) => {
        if (c.id === newReply.parentId) {
          return {
            ...c,
            replies: [...(c.replies || []), newReply],
          };
        }
        if (c.replies && c.replies.length > 0) {
          return { ...c, replies: addReply(c.replies) };
        }
        return c;
      });

    updateComments(addReply(comments));
  };

  const commentTree = buildCommentTree(comments);

  return (
    <div className="space-y-6">
      {/* Header */}
      <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
        <FiMessageSquare className="h-5 w-5 text-gray-500 dark:text-gray-400" />
        Comments
        <span className="text-sm font-normal text-gray-400 dark:text-gray-500">
          ({comments.length})
        </span>
      </h3>

      {/* New comment form */}
      {isAuthenticated ? (
        <form onSubmit={handleNewComment} className="space-y-3">
          {error && (
            <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 px-4 py-3 text-sm text-red-700 dark:text-red-400">
              {error}
            </div>
          )}
          <textarea
            value={newCommentBody}
            onChange={(e) => setNewCommentBody(e.target.value)}
            placeholder="Share your thoughts..."
            rows={4}
            className="
              block w-full rounded-lg border border-gray-300 dark:border-night-500 px-3.5 py-2.5
              text-sm text-gray-900 dark:text-gray-100 bg-white dark:bg-night-800 placeholder:text-gray-400 dark:placeholder:text-gray-500
              focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none
              resize-y
            "
          />
          <div className="flex justify-end">
            <Button
              type="submit"
              size="md"
              loading={isSubmitting}
              disabled={!newCommentBody.trim() || isSubmitting}
            >
              Post Comment
            </Button>
          </div>
        </form>
      ) : (
        <div className="rounded-lg bg-gray-50 dark:bg-night-800 border border-gray-200 dark:border-night-600 px-4 py-3 text-sm text-gray-500 dark:text-gray-400 text-center">
          <a href="/login" className="text-blue-600 hover:text-blue-700 font-medium">
            Sign in
          </a>{' '}
          to join the conversation.
        </div>
      )}

      {/* Divider */}
      {comments.length > 0 && <hr className="border-gray-200 dark:border-night-600" />}

      {/* Comments list */}
      {commentTree.length === 0 ? (
        <p className="text-sm text-gray-400 dark:text-gray-500 text-center py-6">
          No comments yet. Be the first to share your thoughts!
        </p>
      ) : (
        <div className="divide-y divide-gray-100 dark:divide-night-600">
          {commentTree.map((comment) => (
            <SingleComment
              key={comment.id}
              comment={comment}
              postId={postId}
              articleId={articleId}
              postAuthorId={postAuthorId}
              depth={0}
              onVote={handleVote}
              onDelete={handleDelete}
              onEdit={handleEdit}
              onReplySubmitted={handleReplySubmitted}
              currentUserId={user?.id}
            />
          ))}
        </div>
      )}
    </div>
  );
}
