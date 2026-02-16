'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import StarRating from './StarRating';
import UserLink from '@/components/ui/UserLink';

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, '') || 'http://localhost:4000';

const placeholderGradients = [
  'from-sage-500 to-sage-700',
  'from-dad-500 to-dad-700',
  'from-gold-500 to-gold-700',
  'from-warm-400 to-warm-600',
  'from-dad-400 to-sage-600',
  'from-gold-400 to-dad-600',
];

function getGradient(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return placeholderGradients[Math.abs(hash) % placeholderGradients.length];
}

export interface ReviewAuthor {
  id?: string;
  displayName: string;
  avatar?: string;
}

export interface ReviewCategory {
  id: string;
  name: string;
  slug: string;
}

export interface Review {
  id: string;
  title: string;
  body: string;
  rating: number;
  author: ReviewAuthor;
  category?: ReviewCategory | null;
  productName: string;
  productImageUrl?: string | null;
  imageUrl?: string | null;
  affiliateLink?: string | null;
  createdAt: string;
}

interface ReviewCardProps {
  review: Review;
}

export default function ReviewCard({ review }: ReviewCardProps) {
  const [imageError, setImageError] = useState(false);
  const formattedDate = review.createdAt
    ? format(new Date(review.createdAt), 'MMM d, yyyy')
    : '';

  const categorySlug = review.category?.slug || 'general';

  // Cover priority: uploaded imageUrl → external productImageUrl → fallback
  const rawCoverUrl = review.imageUrl || review.productImageUrl || null;
  const coverUrl = rawCoverUrl?.startsWith('/uploads')
    ? `${API_BASE}${rawCoverUrl}`
    : rawCoverUrl;
  const hasImage = !!coverUrl && !imageError;
  const gradient = getGradient(review.productName);

  return (
    <Link href={`/reviews/${categorySlug}/${review.id}`} className="block group">
      <div className="bg-white dark:bg-night-800 rounded-xl border border-warm-200 dark:border-night-600 shadow-card overflow-hidden transition-all duration-200 hover:shadow-card-hover hover:-translate-y-0.5 h-full flex flex-col">
        {/* Product Image */}
        <div className="relative h-48 overflow-hidden bg-gray-100 dark:bg-night-700">
          {hasImage ? (
            <img
              src={coverUrl!}
              alt={review.productName}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              onError={() => setImageError(true)}
            />
          ) : (
            <div className={`w-full h-full bg-gradient-to-br ${gradient} flex items-center justify-center`}>
              <span className="text-3xl font-bold text-white/80">
                {review.productName.charAt(0).toUpperCase()}
              </span>
            </div>
          )}
          {/* Category Badge */}
          {review.category && (
            <div className="absolute top-3 left-3">
              <span className="inline-flex items-center px-2.5 py-1 text-xs font-medium bg-white/90 dark:bg-night-800/90 backdrop-blur-sm text-gray-700 dark:text-gray-300 rounded-full shadow-sm">
                {review.category.name}
              </span>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-5 flex flex-col flex-1">
          {/* Product Name */}
          <p className="text-xs font-semibold text-sage-600 dark:text-sage-400 uppercase tracking-wide">
            {review.productName}
          </p>

          {/* Star Rating */}
          <div className="mt-1.5">
            <StarRating rating={review.rating} size="sm" />
          </div>

          {/* Title */}
          <h3 className="mt-2 text-lg font-bold text-gray-900 dark:text-gray-100 group-hover:text-dad-600 dark:group-hover:text-violet-400 transition-colors line-clamp-2">
            {review.title}
          </h3>

          {/* Body Preview */}
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 line-clamp-2 flex-1">
            {review.body}
          </p>

          {/* Author + Date */}
          <div className="mt-4 flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
            <UserLink
              userId={review.author.id}
              displayName={review.author.displayName}
              avatarUrl={review.author.avatar}
              showAvatar={true}
              avatarSize="sm"
              nameClassName="font-medium text-gray-700 dark:text-gray-300 text-xs"
            />
            <time dateTime={review.createdAt} className="text-xs">
              {formattedDate}
            </time>
          </div>
        </div>
      </div>
    </Link>
  );
}
