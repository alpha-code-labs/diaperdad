'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import Badge from '@/components/ui/Badge';
import UserLink from '@/components/ui/UserLink';

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, '') || 'http://localhost:4000';

export interface ArticleAuthor {
  id?: string;
  displayName: string;
  avatarUrl?: string;
}

export interface ArticleCategory {
  name: string;
}

export interface Article {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  body?: string;
  coverImageUrl?: string | null;
  author: ArticleAuthor;
  category: ArticleCategory;
  publishedAt: string;
  tags: string[];
}

interface ArticleCardProps {
  article: Article;
  featured?: boolean;
}

export default function ArticleCard({ article, featured = false }: ArticleCardProps) {
  const [imageError, setImageError] = useState(false);
  const formattedDate = article.publishedAt
    ? format(new Date(article.publishedAt), 'MMM d, yyyy')
    : '';

  const hasImage = !!article.coverImageUrl && !imageError;
  const imgSrc = article.coverImageUrl?.startsWith('/uploads')
    ? `${API_BASE}${article.coverImageUrl}`
    : article.coverImageUrl;

  return (
    <Link href={`/articles/${article.id}`} className="block group">
      <div
        className={`
          bg-white dark:bg-night-800 rounded-xl border border-warm-200 dark:border-night-600 shadow-card overflow-hidden
          transition-all duration-200 hover:shadow-card-hover hover:-translate-y-0.5
          ${featured ? 'md:flex' : ''}
        `.trim()}
      >
        {/* Cover Image */}
        <div
          className={`
            relative overflow-hidden
            ${featured ? 'md:w-1/2 h-56 md:h-auto' : 'h-48'}
          `.trim()}
        >
          {hasImage ? (
            <img
              src={imgSrc!}
              alt={article.title}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              onError={() => setImageError(true)}
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-dad-700 to-dad-900 flex items-center justify-center px-6">
              <h4 className="text-white text-lg font-semibold text-center line-clamp-3">
                {article.title}
              </h4>
            </div>
          )}
          {/* Category Badge */}
          <div className="absolute top-3 left-3">
            <Badge variant="info" size="sm">
              {article.category.name}
            </Badge>
          </div>
        </div>

        {/* Content */}
        <div className={`p-5 ${featured ? 'md:w-1/2 md:flex md:flex-col md:justify-center md:p-8' : ''}`}>
          <h3
            className={`
              font-bold text-gray-900 dark:text-gray-100 group-hover:text-dad-600 dark:group-hover:text-violet-400 transition-colors duration-150
              ${featured ? 'text-xl md:text-2xl' : 'text-lg'}
              line-clamp-2
            `.trim()}
          >
            {article.title}
          </h3>

          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
            {article.excerpt}
          </p>

          {/* Tags */}
          {article.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {article.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="inline-block px-2 py-0.5 text-xs font-medium text-dad-600 dark:text-violet-400 bg-dad-50 dark:bg-violet-900/30 rounded-full"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Author + Date */}
          <div className="mt-4 flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
            <UserLink
              userId={article.author?.id}
              displayName={article.author?.displayName || 'Unknown'}
              avatarUrl={article.author?.avatarUrl}
              showAvatar={true}
              avatarSize="sm"
              nameClassName="font-medium text-gray-700 dark:text-gray-300"
            />
            <span aria-hidden="true">&middot;</span>
            <time dateTime={article.publishedAt}>{formattedDate}</time>
          </div>
        </div>
      </div>
    </Link>
  );
}
