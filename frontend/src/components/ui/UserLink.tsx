'use client';

import React from 'react';
import Link from 'next/link';
import Avatar from './Avatar';

interface UserLinkProps {
  userId?: string;
  displayName: string;
  avatarUrl?: string | null;
  showAvatar?: boolean;
  avatarSize?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  nameClassName?: string;
}

/**
 * Clickable user identity — wraps avatar + display name in a link to the
 * user's public profile.  Falls back to plain text when no userId is provided
 * (e.g. anonymous posts).
 *
 * When placed inside a parent <Link> (ArticleCard, ReviewCard), the
 * stopPropagation handler prevents the outer navigation from firing.
 */
export default function UserLink({
  userId,
  displayName,
  avatarUrl,
  showAvatar = true,
  avatarSize = 'sm',
  className = '',
  nameClassName = '',
}: UserLinkProps) {
  if (!userId) {
    return (
      <span className={`inline-flex items-center gap-2 ${className}`}>
        {showAvatar && <Avatar src={avatarUrl} name={displayName} size={avatarSize} />}
        <span className={nameClassName || 'font-medium text-gray-600 dark:text-gray-400'}>
          {displayName}
        </span>
      </span>
    );
  }

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  return (
    <Link
      href={`/profile/${userId}`}
      onClick={handleClick}
      className={`inline-flex items-center gap-2 group/user ${className}`}
    >
      {showAvatar && <Avatar src={avatarUrl} name={displayName} size={avatarSize} />}
      <span
        className={
          nameClassName ||
          'font-medium text-gray-600 dark:text-gray-400 group-hover/user:text-dad-600 dark:group-hover/user:text-violet-400 group-hover/user:underline transition-colors'
        }
      >
        {displayName}
      </span>
    </Link>
  );
}
