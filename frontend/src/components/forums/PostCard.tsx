import React, { useState } from 'react';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { FiArrowUp, FiMessageSquare, FiClock, FiUser } from 'react-icons/fi';
import { BsPin, BsPinFill } from 'react-icons/bs';
import Card from '@/components/ui/Card';
import Avatar from '@/components/ui/Avatar';
import Badge from '@/components/ui/Badge';
import UserLink from '@/components/ui/UserLink';

/* ── Types ─────────────────────────────────────────────────────── */

export interface PostAuthor {
  id?: string;
  displayName: string;
  avatarUrl?: string;
}

export interface PostCategory {
  id: string;
  name: string;
  slug: string;
}

export interface ForumPost {
  id: string;
  title: string;
  body: string;
  author: PostAuthor;
  category?: PostCategory;
  isAnonymous: boolean;
  isPinned: boolean;
  upvoteCount: number;
  commentCount: number;
  createdAt: string;
}

interface PostCardProps {
  post: ForumPost;
  showCategory?: boolean;
  onTogglePin?: (postId: string, isPinned: boolean) => Promise<void>;
}

/* ── Helpers ───────────────────────────────────────────────────── */

function truncateBody(text: string, maxLength: number = 180): string {
  if (!text) return '';
  const stripped = text.replace(/\n+/g, ' ').trim();
  if (stripped.length <= maxLength) return stripped;
  return stripped.slice(0, maxLength).trimEnd() + '...';
}

function formatTimestamp(dateStr: string): string {
  try {
    return formatDistanceToNow(new Date(dateStr), { addSuffix: true });
  } catch {
    return '';
  }
}

/* ── Component ─────────────────────────────────────────────────── */

export default function PostCard({ post, showCategory = false, onTogglePin }: PostCardProps) {
  const authorName = post.isAnonymous ? 'Anonymous Dad' : post.author.displayName;
  const authorAvatar = post.isAnonymous ? undefined : post.author.avatarUrl;

  const [isPinning, setIsPinning] = useState(false);
  const [pinError, setPinError] = useState('');

  const handleTogglePin = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!onTogglePin || isPinning) return;

    setIsPinning(true);
    setPinError('');
    try {
      await onTogglePin(post.id, !post.isPinned);
    } catch {
      setPinError('Failed to update pin');
      setTimeout(() => setPinError(''), 3000);
    } finally {
      setIsPinning(false);
    }
  };

  return (
    <Card hover className="p-5">
      <div className="flex gap-4">
        {/* Upvote column */}
        <div className="flex-shrink-0 flex flex-col items-center gap-1 pt-0.5">
          <div className="flex flex-col items-center justify-center w-10 py-1.5 rounded-lg bg-gray-50 dark:bg-night-800 text-gray-500 dark:text-gray-400">
            <FiArrowUp className="h-4 w-4" />
            <span className="text-xs font-semibold mt-0.5">
              {post.upvoteCount}
            </span>
          </div>
        </div>

        {/* Main content */}
        <div className="flex-1 min-w-0">
          {/* Header row: badges + pin button */}
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center flex-wrap gap-2">
              {post.isPinned && (
                <Badge variant="warning" size="sm">
                  Pinned
                </Badge>
              )}
              {showCategory && post.category && (
                <Link href={`/forums/${post.category.slug}`}>
                  <Badge variant="info" size="sm">
                    {post.category.name}
                  </Badge>
                </Link>
              )}
            </div>

            {onTogglePin && (
              <button
                onClick={handleTogglePin}
                disabled={isPinning}
                title={post.isPinned ? 'Unpin post' : 'Pin post'}
                className={`
                  flex-shrink-0 p-1.5 rounded-md transition-colors duration-150
                  disabled:opacity-50 disabled:cursor-not-allowed
                  ${
                    post.isPinned
                      ? 'text-amber-600 bg-amber-50 dark:bg-amber-900/30 hover:bg-amber-100 dark:hover:bg-amber-900/50'
                      : 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-400 hover:bg-gray-100 dark:hover:bg-night-700'
                  }
                `}
              >
                {isPinning ? (
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                ) : post.isPinned ? (
                  <BsPinFill className="h-4 w-4" />
                ) : (
                  <BsPin className="h-4 w-4" />
                )}
              </button>
            )}
          </div>

          {/* Pin error */}
          {pinError && (
            <p className="text-xs text-red-500 dark:text-red-400 mb-1">{pinError}</p>
          )}

          {/* Title */}
          <Link
            href={`/forums/post/${post.id}`}
            className="block group"
          >
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 group-hover:text-dad-600 dark:group-hover:text-violet-400 transition-colors duration-200 line-clamp-2">
              {post.title}
            </h3>
          </Link>

          {/* Body preview */}
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 line-clamp-2">
            {truncateBody(post.body)}
          </p>

          {/* Footer */}
          <div className="mt-3 flex items-center flex-wrap gap-x-4 gap-y-2 text-xs text-gray-400 dark:text-gray-500">
            {/* Author */}
            <div className="flex items-center gap-2">
              {post.isAnonymous ? (
                <>
                  <div className="h-6 w-6 rounded-full bg-gray-200 dark:bg-night-600 flex items-center justify-center">
                    <FiUser className="h-3.5 w-3.5 text-gray-400 dark:text-gray-500" />
                  </div>
                  <span className="font-medium text-gray-600 dark:text-gray-400">{authorName}</span>
                </>
              ) : (
                <UserLink
                  userId={post.author.id}
                  displayName={authorName}
                  avatarUrl={authorAvatar}
                  avatarSize="sm"
                />
              )}
            </div>

            {/* Timestamp */}
            <div className="flex items-center gap-1">
              <FiClock className="h-3.5 w-3.5" />
              <span>{formatTimestamp(post.createdAt)}</span>
            </div>

            {/* Comments */}
            <div className="flex items-center gap-1">
              <FiMessageSquare className="h-3.5 w-3.5" />
              <span>
                {post.commentCount}{' '}
                {post.commentCount === 1 ? 'comment' : 'comments'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
