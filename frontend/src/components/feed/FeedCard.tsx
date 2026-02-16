'use client';

import React from 'react';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import {
  FiArrowUp,
  FiMessageSquare,
  FiStar,
  FiMapPin,
  FiUsers,
  FiCalendar,
  FiBookOpen,
  FiUserCheck,
} from 'react-icons/fi';
import Avatar from '@/components/ui/Avatar';
import Badge from '@/components/ui/Badge';
import UserLink from '@/components/ui/UserLink';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface FeedAuthor {
  id: string;
  displayName: string;
  avatarUrl: string | null;
}

interface FeedCategory {
  id: string;
  name: string;
  slug: string;
}

interface FeedPostItem {
  type: 'post';
  id: string;
  title: string;
  body: string;
  author: FeedAuthor;
  category: FeedCategory | null;
  group: FeedCategory | null;
  isAnonymous: boolean;
  isPinned: boolean;
  upvoteCount: number;
  commentCount: number;
  createdAt: string;
}

interface FeedReviewItem {
  type: 'review';
  id: string;
  title: string;
  body: string;
  rating: number;
  author: FeedAuthor;
  category: FeedCategory | null;
  productName: string;
  productImageUrl: string | null;
  imageUrl: string | null;
  createdAt: string;
}

interface FeedArticleItem {
  type: 'article';
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  coverImageUrl: string | null;
  author: FeedAuthor;
  category: FeedCategory | null;
  tags: string[];
  publishedAt: string;
}

interface FeedEventItem {
  type: 'event';
  id: string;
  title: string;
  description: string;
  eventType: string;
  location: string | null;
  eventUrl: string | null;
  imageUrl: string | null;
  startDate: string;
  endDate: string | null;
  maxAttendees: number | null;
  creator: FeedAuthor;
  group: { id: string; name: string; slug: string } | null;
  _count: { registrations: number };
  createdAt: string;
}

export type FeedItem =
  | FeedPostItem
  | FeedReviewItem
  | FeedArticleItem
  | FeedEventItem;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const TYPE_CONFIG = {
  post: { label: 'Forum Post', variant: 'info' as const, Icon: FiMessageSquare },
  review: { label: 'Product Review', variant: 'warning' as const, Icon: FiStar },
  article: { label: 'Article', variant: 'success' as const, Icon: FiBookOpen },
  event: { label: 'Event', variant: 'default' as const, Icon: FiCalendar },
};

function getItemUrl(item: FeedItem): string {
  switch (item.type) {
    case 'post':
      return item.group
        ? `/groups/${item.group.id}/post/${item.id}`
        : `/forums/post/${item.id}`;
    case 'review': {
      const catSlug = item.category?.slug || 'general';
      return `/reviews/${catSlug}/${item.id}`;
    }
    case 'article':
      return `/articles/${item.id}`;
    case 'event':
      return `/events/${item.id}`;
  }
}

function getAuthor(item: FeedItem): { id: string | null; name: string; avatar: string | null } {
  if (item.type === 'post' && item.isAnonymous) {
    return { id: null, name: 'Anonymous Dad', avatar: null };
  }
  if (item.type === 'event') {
    return { id: item.creator.id, name: item.creator.displayName, avatar: item.creator.avatarUrl };
  }
  return { id: item.author.id, name: item.author.displayName, avatar: item.author.avatarUrl };
}

function getTimestamp(item: FeedItem): string {
  const dateStr = item.type === 'article' ? item.publishedAt : item.createdAt;
  try {
    return formatDistanceToNow(new Date(dateStr), { addSuffix: true });
  } catch {
    return '';
  }
}

function truncate(text: string, max: number = 150): string {
  const clean = text.replace(/\n+/g, ' ').trim();
  return clean.length <= max ? clean : clean.slice(0, max).trimEnd() + '...';
}

// ---------------------------------------------------------------------------
// MiniStars – compact inline star rating
// ---------------------------------------------------------------------------

function MiniStars({ rating }: { rating: number }) {
  return (
    <div className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <svg
          key={star}
          className={`h-3.5 w-3.5 ${
            star <= rating ? 'text-gold-400' : 'text-gray-200'
          }`}
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// FeedCard Component
// ---------------------------------------------------------------------------

export default function FeedCard({ item }: { item: FeedItem }) {
  const config = TYPE_CONFIG[item.type];
  const author = getAuthor(item);
  const url = getItemUrl(item);

  // Override label and icon for group posts
  const isGroupPost = item.type === 'post' && !!item.group;
  const typeLabel = isGroupPost ? 'Group Post' : config.label;
  const TypeIcon = isGroupPost ? FiUserCheck : config.Icon;

  return (
    <Link href={url} className="block group">
      <div className="bg-white dark:bg-night-800 rounded-xl border border-warm-200 dark:border-night-600 shadow-card p-4 sm:p-5 transition-all duration-200 hover:shadow-card-hover hover:-translate-y-0.5">
        {/* Row 1: Type badge + timestamp */}
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-1.5">
            <TypeIcon className="h-3.5 w-3.5 text-gray-400 dark:text-gray-500" />
            <Badge variant={config.variant} size="sm">
              {typeLabel}
            </Badge>
          </div>
          <span className="text-xs text-gray-400 dark:text-gray-500">{getTimestamp(item)}</span>
        </div>

        {/* Row 2: Author line */}
        <div className="flex items-center gap-2 mb-2">
          <UserLink
            userId={author.id || undefined}
            displayName={author.name}
            avatarUrl={author.avatar}
            showAvatar={true}
            avatarSize="sm"
            nameClassName="text-sm font-medium text-gray-700 dark:text-gray-300"
          />
        </div>

        {/* Row 3: Title */}
        <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 group-hover:text-dad-600 dark:group-hover:text-violet-400 transition-colors line-clamp-2">
          {item.title}
        </h3>

        {/* Row 4: Type-specific content */}
        {item.type === 'post' && (
          <p className="mt-1.5 text-sm text-gray-500 dark:text-gray-400 line-clamp-2">
            {truncate(item.body)}
          </p>
        )}

        {item.type === 'review' && (
          <>
            <p className="mt-1.5 text-xs font-semibold text-sage-600 dark:text-sage-400 uppercase tracking-wide">
              {item.productName}
            </p>
            <div className="mt-1">
              <MiniStars rating={item.rating} />
            </div>
            <p className="mt-1.5 text-sm text-gray-500 dark:text-gray-400 line-clamp-2">
              {truncate(item.body)}
            </p>
          </>
        )}

        {item.type === 'article' && (
          <>
            {item.excerpt && (
              <p className="mt-1.5 text-sm text-gray-500 dark:text-gray-400 line-clamp-2">
                {truncate(item.excerpt)}
              </p>
            )}
            {item.tags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {item.tags.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    className="inline-block px-2 py-0.5 text-xs font-medium text-dad-600 dark:text-violet-300 bg-dad-50 dark:bg-violet-900/30 rounded-full"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </>
        )}

        {item.type === 'event' && (
          <>
            <p className="mt-1.5 text-sm text-gray-500 dark:text-gray-400 line-clamp-2">
              {truncate(item.description)}
            </p>
            <div className="mt-2 flex items-center flex-wrap gap-3 text-xs text-gray-500 dark:text-gray-400">
              <div className="flex items-center gap-1">
                <FiCalendar className="h-3.5 w-3.5" />
                <span>
                  {new Date(item.startDate).toLocaleDateString('en-IN', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                  })}
                </span>
              </div>
              {item.location && (
                <div className="flex items-center gap-1">
                  <FiMapPin className="h-3.5 w-3.5" />
                  <span className="truncate max-w-[140px]">
                    {item.location}
                  </span>
                </div>
              )}
              <Badge
                variant={item.eventType === 'ONLINE' ? 'info' : 'success'}
                size="sm"
              >
                {item.eventType === 'ONLINE' ? 'Online' : 'In Person'}
              </Badge>
            </div>
          </>
        )}

        {/* Row 5: Engagement indicators */}
        <div className="mt-3 pt-3 border-t border-warm-100 dark:border-night-600 flex items-center gap-4 text-xs text-gray-400 dark:text-gray-500">
          {item.type === 'post' && (
            <>
              <div className="flex items-center gap-1">
                <FiArrowUp className="h-3.5 w-3.5" />
                <span>{item.upvoteCount}</span>
              </div>
              <div className="flex items-center gap-1">
                <FiMessageSquare className="h-3.5 w-3.5" />
                <span>{item.commentCount}</span>
              </div>
              {item.category && (
                <Badge variant="info" size="sm">
                  {item.category.name}
                </Badge>
              )}
            </>
          )}

          {item.type === 'review' && item.category && (
            <Badge variant="warning" size="sm">
              {item.category.name}
            </Badge>
          )}

          {item.type === 'article' && item.category && (
            <Badge variant="success" size="sm">
              {item.category.name}
            </Badge>
          )}

          {item.type === 'event' && (
            <div className="flex items-center gap-1">
              <FiUsers className="h-3.5 w-3.5" />
              <span>{item._count.registrations} attending</span>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
