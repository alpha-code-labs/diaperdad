'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { formatDistanceToNow, format } from 'date-fns';
import {
  FiArrowUp,
  FiArrowDown,
  FiBookmark,
  FiTrash2,
  FiChevronRight,
  FiClock,
  FiUser,
  FiMessageSquare,
} from 'react-icons/fi';
import api from '@/lib/api';
import { useAuthContext } from '@/context/AuthContext';
import CommentSection, { Comment } from '@/components/forums/CommentSection';
import Avatar from '@/components/ui/Avatar';
import Badge from '@/components/ui/Badge';
import UserLink from '@/components/ui/UserLink';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Modal from '@/components/ui/Modal';

/* ── Types ─────────────────────────────────────────────────────── */

interface PostAuthor {
  id: string;
  displayName: string;
  avatarUrl?: string;
}

interface GroupInfo {
  id: string;
  name: string;
  slug?: string;
}

interface FullPost {
  id: string;
  title: string;
  body: string;
  author: PostAuthor;
  group?: GroupInfo;
  isAnonymous: boolean;
  isAnnouncement?: boolean;
  isPinned: boolean;
  upvoteCount: number;
  downvoteCount: number;
  commentCount: number;
  userVote?: 'UP' | 'DOWN' | null;
  hasBookmarked?: boolean;
  createdAt: string;
  updatedAt?: string;
}

/* ── Helpers ───────────────────────────────────────────────────── */

function formatTimestamp(dateStr: string): string {
  try {
    return formatDistanceToNow(new Date(dateStr), { addSuffix: true });
  } catch {
    return '';
  }
}

function formatFullDate(dateStr: string): string {
  try {
    return format(new Date(dateStr), "MMMM d, yyyy 'at' h:mm a");
  } catch {
    return '';
  }
}

/* ── Page component ────────────────────────────────────────────── */

export default function GroupPostDetailPage() {
  const params = useParams();
  const router = useRouter();
  const groupId = params.id as string;
  const postId = params.postId as string;
  const { user, isAuthenticated } = useAuthContext();

  /* State */
  const [post, setPost] = useState<FullPost | null>(null);
  const [groupName, setGroupName] = useState<string>('');
  const [comments, setComments] = useState<Comment[]>([]);
  const [isLoadingPost, setIsLoadingPost] = useState(true);
  const [isLoadingComments, setIsLoadingComments] = useState(true);
  const [error, setError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [voteError, setVoteError] = useState('');

  /* Fetch post */
  useEffect(() => {
    const fetchPost = async () => {
      setIsLoadingPost(true);
      setError('');
      try {
        const response = await api.get(`/posts/${postId}`);
        const raw = response.data?.data || response.data;
        const postData = raw?.post || raw;
        setPost(postData);

        if (postData.group) {
          setGroupName(postData.group.name || 'Group');
        } else {
          // Fallback: fetch group name separately
          try {
            const groupRes = await api.get(`/groups/${groupId}`);
            const gd = groupRes.data?.data || groupRes.data;
            setGroupName(gd.group?.name || gd.name || 'Group');
          } catch {
            setGroupName('Group');
          }
        }
      } catch {
        setError('Failed to load this post. It may have been deleted or does not exist.');
      } finally {
        setIsLoadingPost(false);
      }
    };

    if (postId) fetchPost();
  }, [postId, groupId]);

  /* Fetch comments */
  useEffect(() => {
    const fetchComments = async () => {
      setIsLoadingComments(true);
      try {
        const response = await api.get(`/posts/${postId}/comments`);
        const raw = response.data?.data || response.data;
        const items = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : (raw?.comments || raw?.items || []);
        setComments(items);
      } catch {
        setComments([]);
      } finally {
        setIsLoadingComments(false);
      }
    };

    if (postId) fetchComments();
  }, [postId]);

  /* Vote on post (like / unlike) */
  const handleVote = async (type: 'UP' | 'DOWN') => {
    if (!isAuthenticated || !post) return;
    setVoteError('');

    const prevPost = { ...post };

    setPost((prev) => {
      if (!prev) return prev;
      const currentVote = prev.userVote;
      let newUpvoteCount = prev.upvoteCount;
      let newDownvoteCount = prev.downvoteCount;
      let newUserVote: 'UP' | 'DOWN' | null;

      if (currentVote === type) {
        if (type === 'UP') newUpvoteCount -= 1;
        else newDownvoteCount -= 1;
        newUserVote = null;
      } else if (currentVote) {
        if (type === 'UP') { newUpvoteCount += 1; newDownvoteCount -= 1; }
        else { newUpvoteCount -= 1; newDownvoteCount += 1; }
        newUserVote = type;
      } else {
        if (type === 'UP') newUpvoteCount += 1;
        else newDownvoteCount += 1;
        newUserVote = type;
      }

      return { ...prev, userVote: newUserVote, upvoteCount: newUpvoteCount, downvoteCount: newDownvoteCount };
    });

    try {
      await api.post(`/posts/${postId}/vote`, { type });
    } catch {
      setPost(prevPost);
      setVoteError('Failed to register vote. Please try again.');
      setTimeout(() => setVoteError(''), 3000);
    }
  };

  /* Bookmark post */
  const handleBookmark = async () => {
    if (!isAuthenticated || !post) return;
    try {
      await api.post(`/posts/${postId}/bookmark`);
      setPost((prev) => {
        if (!prev) return prev;
        return { ...prev, hasBookmarked: !prev.hasBookmarked };
      });
    } catch {
      // Silently handle
    }
  };

  /* Delete post */
  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await api.delete(`/posts/${postId}`);
      router.push(`/groups/${groupId}`);
    } catch {
      setError('Failed to delete post. Please try again.');
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const isAuthor = user && post && post.author?.id === user.id;
  const authorName = post?.isAnonymous ? 'Anonymous Dad' : post?.author?.displayName || 'Unknown';
  const authorAvatar = post?.isAnonymous ? undefined : post?.author?.avatarUrl;

  /* ── Loading state ───────────────────────────────────────────── */

  if (isLoadingPost) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <LoadingSpinner size="lg" label="Loading post..." />
      </div>
    );
  }

  /* ── Error state ─────────────────────────────────────────────── */

  if (error && !post) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 px-6 py-8">
          <p className="text-red-700 dark:text-red-400 font-medium mb-2">Oops!</p>
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
          <Link href={`/groups/${groupId}`} className="inline-block mt-4">
            <Button variant="secondary" size="sm">
              Back to Group
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (!post) return null;

  /* ── Render ──────────────────────────────────────────────────── */

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-sm text-gray-400 dark:text-gray-500 mb-6 flex-wrap">
        <Link href="/groups" className="hover:text-blue-600 transition-colors">
          Groups
        </Link>
        <FiChevronRight className="h-3.5 w-3.5" />
        <Link
          href={`/groups/${groupId}`}
          className="hover:text-blue-600 transition-colors"
        >
          {groupName || 'Group'}
        </Link>
        <FiChevronRight className="h-3.5 w-3.5" />
        <span className="text-gray-700 dark:text-gray-300 font-medium truncate max-w-[200px]">
          {post.title}
        </span>
      </nav>

      {/* ── Post Card ──────────────────────────────────────────── */}
      <Card className="p-6 mb-8">
        {/* Badges */}
        <div className="flex items-center flex-wrap gap-2 mb-3">
          {post.isPinned && (
            <Badge variant="warning" size="sm">
              Pinned
            </Badge>
          )}
          {post.isAnnouncement && (
            <Badge variant="info" size="sm">
              Announcement
            </Badge>
          )}
        </div>

        {/* Title */}
        <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100 leading-tight mb-4">
          {post.title}
        </h1>

        {/* Author info */}
        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100 dark:border-night-600">
          {post.isAnonymous ? (
            <>
              <div className="h-10 w-10 rounded-full bg-gray-200 dark:bg-night-700 flex items-center justify-center">
                <FiUser className="h-5 w-5 text-gray-400 dark:text-gray-500" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{authorName}</p>
                <p
                  className="text-xs text-gray-400 dark:text-gray-500 flex items-center gap-1"
                  title={formatFullDate(post.createdAt)}
                >
                  <FiClock className="h-3 w-3" />
                  {formatTimestamp(post.createdAt)}
                </p>
              </div>
            </>
          ) : (
            <>
              <UserLink
                userId={post.author?.id}
                displayName={authorName}
                avatarUrl={authorAvatar}
                showAvatar={true}
                avatarSize="md"
                nameClassName="text-sm font-medium text-gray-900 dark:text-gray-100"
              />
              <div>
                <p
                  className="text-xs text-gray-400 dark:text-gray-500 flex items-center gap-1"
                  title={formatFullDate(post.createdAt)}
                >
                  <FiClock className="h-3 w-3" />
                  {formatTimestamp(post.createdAt)}
                </p>
              </div>
            </>
          )}
        </div>

        {/* Post body */}
        <div className="prose prose-sm max-w-none text-gray-700 dark:text-gray-300 whitespace-pre-wrap leading-relaxed mb-6">
          {post.body}
        </div>

        {/* Vote error */}
        {voteError && (
          <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 px-4 py-2 text-sm text-red-700 dark:text-red-400 mb-2">
            {voteError}
          </div>
        )}

        {/* Action bar */}
        <div className="flex items-center justify-between flex-wrap gap-3 pt-4 border-t border-gray-100 dark:border-night-600">
          <div className="flex items-center gap-2">
            {/* Like (upvote) */}
            <button
              onClick={() => handleVote('UP')}
              disabled={!isAuthenticated}
              className={`
                flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium
                transition-colors duration-150
                disabled:opacity-50 disabled:cursor-not-allowed
                ${
                  post.userVote === 'UP'
                    ? 'text-blue-600 bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/30 dark:hover:bg-blue-900/50'
                    : 'text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-night-700 hover:bg-gray-100 dark:hover:bg-night-600 hover:text-gray-700 dark:hover:text-gray-300'
                }
              `}
              title={isAuthenticated ? (post.userVote === 'UP' ? 'Remove like' : 'Like') : 'Sign in to vote'}
            >
              <FiArrowUp className="h-4 w-4" />
              <span>Like{post.upvoteCount > 0 ? ` (${post.upvoteCount})` : ''}</span>
            </button>

            {/* Unlike (downvote) */}
            <button
              onClick={() => handleVote('DOWN')}
              disabled={!isAuthenticated}
              className={`
                flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium
                transition-colors duration-150
                disabled:opacity-50 disabled:cursor-not-allowed
                ${
                  post.userVote === 'DOWN'
                    ? 'text-red-500 dark:text-red-400 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40'
                    : 'text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-night-700 hover:bg-gray-100 dark:hover:bg-night-600 hover:text-gray-700 dark:hover:text-gray-300'
                }
              `}
              title={isAuthenticated ? (post.userVote === 'DOWN' ? 'Remove unlike' : 'Unlike') : 'Sign in to vote'}
            >
              <FiArrowDown className="h-4 w-4" />
              <span>Unlike{post.downvoteCount > 0 ? ` (${post.downvoteCount})` : ''}</span>
            </button>

            {/* Comment count */}
            <div className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm text-gray-400 dark:text-gray-500 bg-gray-50 dark:bg-night-700">
              <FiMessageSquare className="h-4 w-4" />
              <span>{post.commentCount}</span>
            </div>

            {/* Bookmark */}
            <button
              onClick={handleBookmark}
              disabled={!isAuthenticated}
              className={`
                flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium
                transition-colors duration-150
                disabled:opacity-50 disabled:cursor-not-allowed
                ${
                  post.hasBookmarked
                    ? 'text-amber-600 bg-amber-50 hover:bg-amber-100 dark:bg-amber-900/30 dark:hover:bg-amber-900/50'
                    : 'text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-night-700 hover:bg-gray-100 dark:hover:bg-night-600 hover:text-gray-700 dark:hover:text-gray-300'
                }
              `}
              title={
                isAuthenticated
                  ? post.hasBookmarked
                    ? 'Remove bookmark'
                    : 'Bookmark'
                  : 'Sign in to bookmark'
              }
            >
              <FiBookmark className="h-4 w-4" />
              <span>{post.hasBookmarked ? 'Saved' : 'Save'}</span>
            </button>
          </div>

          {/* Author actions */}
          {isAuthor && (
            <div className="flex items-center gap-2">
              <Button
                variant="danger"
                size="sm"
                onClick={() => setShowDeleteConfirm(true)}
              >
                <FiTrash2 className="h-3.5 w-3.5 mr-1" />
                Delete
              </Button>
            </div>
          )}
        </div>
      </Card>

      {/* ── Comments Section ───────────────────────────────────── */}
      {isLoadingComments ? (
        <div className="py-8">
          <LoadingSpinner size="md" label="Loading comments..." />
        </div>
      ) : (
        <CommentSection
          postId={postId}
          postAuthorId={post?.author?.id}
          comments={comments}
          onCommentsChange={setComments}
        />
      )}

      {/* ── Delete Confirmation Modal ────────────────────────────── */}
      <Modal
        isOpen={showDeleteConfirm}
        onClose={() => !isDeleting && setShowDeleteConfirm(false)}
        title="Delete Post"
        size="sm"
      >
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
          Delete this post? This action cannot be undone.
        </p>
        <div className="flex items-center justify-end gap-3">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowDeleteConfirm(false)}
            disabled={isDeleting}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={handleDelete}
            loading={isDeleting}
          >
            Delete
          </Button>
        </div>
      </Modal>
    </div>
  );
}
