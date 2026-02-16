'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { FiChevronRight, FiMessageSquare } from 'react-icons/fi';
import Card from '@/components/ui/Card';

/* ── Types ─────────────────────────────────────────────────────── */

export interface ForumCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon?: string;
  imageUrl?: string | null;
  _count?: {
    posts: number;
  };
}

interface CategoryCardProps {
  category: ForumCategory;
}

/* ── Helpers ───────────────────────────────────────────────────── */

/** Map icon name strings (from seed data) to emoji */
const ICON_NAME_TO_EMOJI: Record<string, string> = {
  baby: '👶',
  lightbulb: '💡',
  balance: '⚖️',
  smile: '😂',
  heart: '❤️',
  users: '🤝',
  star: '⭐',
  book: '📖',
  flag: '🚩',
  trophy: '🏆',
};

/** Map category slug to emoji (fallback) */
const SLUG_TO_EMOJI: Record<string, string> = {
  general: '💬',
  newborns: '👶',
  toddlers: '🧒',
  teens: '🎓',
  health: '❤️',
  'health-wellness': '❤️',
  activities: '⚽',
  advice: '💡',
  humor: '😂',
  'dad-jokes': '😂',
  relationships: '🤝',
  'work-life': '⚖️',
  'work-life-balance': '⚖️',
  'new-dads': '👶',
  'parenting-tips': '💡',
  milestones: '🏆',
  gear: '🎒',
};

function getCategoryIcon(icon?: string, slug?: string): string {
  // Map icon name to emoji (e.g. "baby" → "👶")
  if (icon && ICON_NAME_TO_EMOJI[icon]) return ICON_NAME_TO_EMOJI[icon];
  // If icon is already an emoji (short string, not a word), use it directly
  if (icon && icon.length <= 2) return icon;
  // Fall back to slug-based emoji
  if (slug && SLUG_TO_EMOJI[slug]) return SLUG_TO_EMOJI[slug];
  return '📋';
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, '') || 'http://localhost:4000';

/* ── Component ─────────────────────────────────────────────────── */

export default function CategoryCard({ category }: CategoryCardProps) {
  const icon = getCategoryIcon(category.icon, category.slug);
  const [imageError, setImageError] = useState(false);
  const hasImage = !!category.imageUrl && !imageError;
  const postCount = category._count?.posts ?? 0;

  // Cover-image variant
  if (hasImage) {
    return (
      <Link href={`/forums/${category.slug}`} className="block group">
        <Card hover className="overflow-hidden h-full">
          <div className="relative h-36">
            <img
              src={`${API_BASE}${category.imageUrl}`}
              alt={category.name}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              onError={() => setImageError(true)}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-white group-hover:text-dad-200 transition-colors duration-200 truncate">
                  {category.name}
                </h3>
                <FiChevronRight className="h-4 w-4 text-white/70 group-hover:text-dad-200 flex-shrink-0 transition-colors duration-200" />
              </div>
              {category.description && (
                <p className="mt-1 text-sm text-white/80 line-clamp-1">
                  {category.description}
                </p>
              )}
            </div>
          </div>
          <div className="px-4 py-2.5 flex items-center gap-1.5 text-xs text-gray-400 dark:text-gray-500">
            <FiMessageSquare className="h-3.5 w-3.5" />
            <span>
              {postCount} {postCount === 1 ? 'post' : 'posts'}
            </span>
          </div>
        </Card>
      </Link>
    );
  }

  // Icon/emoji variant (original design)
  return (
    <Link href={`/forums/${category.slug}`} className="block group">
      <Card hover className="p-5 h-full">
        <div className="flex items-start gap-4">
          {/* Icon */}
          <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-dad-50 dark:bg-violet-900/30 flex items-center justify-center text-2xl group-hover:bg-dad-100 dark:group-hover:bg-violet-900/50 transition-colors duration-200">
            {icon}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 group-hover:text-dad-600 dark:group-hover:text-violet-400 transition-colors duration-200 truncate">
                {category.name}
              </h3>
              <FiChevronRight className="h-4 w-4 text-gray-400 dark:text-gray-500 group-hover:text-dad-500 dark:group-hover:text-violet-400 flex-shrink-0 transition-colors duration-200" />
            </div>

            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 line-clamp-2">
              {category.description}
            </p>

            {/* Post count */}
            <div className="mt-3 flex items-center gap-1.5 text-xs text-gray-400 dark:text-gray-500">
              <FiMessageSquare className="h-3.5 w-3.5" />
              <span>
                {postCount} {postCount === 1 ? 'post' : 'posts'}
              </span>
            </div>
          </div>
        </div>
      </Card>
    </Link>
  );
}
