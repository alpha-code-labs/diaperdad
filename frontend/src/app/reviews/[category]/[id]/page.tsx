'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { format } from 'date-fns';
import api from '@/lib/api';
import { Review } from '@/components/reviews/ReviewCard';
import StarRating from '@/components/reviews/StarRating';
import Avatar from '@/components/ui/Avatar';
import Badge from '@/components/ui/Badge';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import UserLink from '@/components/ui/UserLink';

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, '') || 'http://localhost:4000';

const placeholderGradients = [
  'from-emerald-500 to-teal-600',
  'from-blue-500 to-indigo-600',
  'from-amber-500 to-orange-600',
  'from-rose-500 to-pink-600',
  'from-violet-500 to-purple-600',
  'from-cyan-500 to-sky-600',
];

function getGradient(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return placeholderGradients[Math.abs(hash) % placeholderGradients.length];
}

export default function ReviewDetailPage() {
  const params = useParams();
  const id = params?.id as string;

  const [review, setReview] = useState<Review | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [affiliateClicked, setAffiliateClicked] = useState(false);
  const [imageError, setImageError] = useState(false);

  // Fetch review
  useEffect(() => {
    if (!id) return;

    const fetchReview = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get(`/reviews/${id}`);
        const data = res.data?.data || res.data;
        setReview(data.review || data);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Failed to load review.';
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    fetchReview();
  }, [id]);

  // Handle affiliate link click
  const handleAffiliateClick = async () => {
    if (!review?.affiliateLink || affiliateClicked) return;

    // Track the click
    try {
      await api.post(`/reviews/${review.id}/affiliate-click`);
    } catch {
      // Tracking failure should not block navigation
    }

    setAffiliateClicked(true);
    window.open(review.affiliateLink, '_blank', 'noopener,noreferrer');
  };

  // Loading State
  if (loading) {
    return (
      <div className="py-20">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  // Error State
  if (error || !review) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-100 mb-4">
          <svg
            className="w-8 h-8 text-red-500"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
            />
          </svg>
        </div>
        <p className="text-gray-700 dark:text-gray-300 font-medium">{error || 'Review not found.'}</p>
        <Link href="/product-reviews" className="inline-block mt-4 btn-primary">
          Back to Reviews
        </Link>
      </div>
    );
  }

  const formattedDate = review.createdAt
    ? format(new Date(review.createdAt), 'MMMM d, yyyy')
    : '';

  const bodyParagraphs = (review.body || '').split('\n\n').filter((p) => p.trim().length > 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Back link */}
      <nav className="mb-6" aria-label="Back navigation">
        <Link
          href="/product-reviews"
          className="inline-flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400 hover:text-blue-600 transition-colors"
        >
          &larr; Back to all reviews
        </Link>
      </nav>

      <div className="lg:flex lg:gap-10">
        {/* Main Content */}
        <div className="lg:flex-1 min-w-0">
          <div className="bg-white dark:bg-night-800 rounded-xl border border-gray-200 dark:border-night-600 shadow-sm overflow-hidden">
            {/* Product Image */}
            {(() => {
              const rawCover = review.imageUrl || review.productImageUrl || null;
              const coverSrc = rawCover?.startsWith('/uploads')
                ? `${API_BASE}${rawCover}`
                : rawCover;
              const hasCover = !!coverSrc && !imageError;
              const grad = getGradient(review.productName);
              return (
                <div className="relative h-64 md:h-96 overflow-hidden bg-gray-100 dark:bg-night-700">
                  {hasCover ? (
                    <img
                      src={coverSrc!}
                      alt={review.productName}
                      className="w-full h-full object-cover"
                      onError={() => setImageError(true)}
                    />
                  ) : (
                    <div className={`w-full h-full bg-gradient-to-br ${grad} flex items-center justify-center`}>
                      <span className="text-5xl font-bold text-white/80">
                        {review.productName.charAt(0).toUpperCase()}
                      </span>
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="p-6 md:p-8">
              {/* Product Name + Category */}
              <div className="flex items-center gap-3 mb-3">
                <p className="text-sm font-semibold text-emerald-600 uppercase tracking-wide">
                  {review.productName}
                </p>
                {review.category && (
                  <Badge variant="default" size="sm">
                    {review.category.name}
                  </Badge>
                )}
              </div>

              {/* Star Rating - Large */}
              <div className="mb-4">
                <StarRating rating={review.rating} size="lg" />
                <span className="ml-2 text-lg font-bold text-gray-700 dark:text-gray-300">
                  {review.rating}/5
                </span>
              </div>

              {/* Title */}
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-100 leading-tight">
                {review.title}
              </h1>

              {/* Author Info */}
              <div className="mt-6 flex items-center gap-3 pb-6 border-b border-gray-200 dark:border-night-600">
                <UserLink
                  userId={review.author?.id}
                  displayName={review.author?.displayName || 'Anonymous'}
                  avatarUrl={review.author?.avatar}
                  showAvatar={true}
                  avatarSize="md"
                  nameClassName="font-semibold text-gray-900 dark:text-gray-100 text-sm"
                />
                <div>
                  <time dateTime={review.createdAt} className="text-xs text-gray-500 dark:text-gray-400">
                    {formattedDate}
                  </time>
                </div>
              </div>

              {/* Review Body */}
              <div className="mt-6 space-y-4">
                {bodyParagraphs.map((paragraph, index) => (
                  <p key={index} className="text-gray-700 dark:text-gray-300 leading-relaxed">
                    {paragraph}
                  </p>
                ))}
              </div>

              {/* Affiliate Link / Buy Now */}
              {review.affiliateLink && (
                <div className="mt-8 pt-6 border-t border-gray-200 dark:border-night-600">
                  <button
                    onClick={handleAffiliateClick}
                    className="
                      inline-flex items-center gap-2 px-6 py-3
                      text-base font-semibold text-white
                      bg-gradient-to-r from-emerald-500 to-teal-600
                      rounded-lg shadow-md
                      hover:from-emerald-600 hover:to-teal-700
                      transition-all duration-200
                      focus:outline-none focus:ring-2 focus:ring-emerald-300 focus:ring-offset-2
                    "
                  >
                    <svg
                      className="w-5 h-5"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z"
                      />
                    </svg>
                    Buy Now
                    <svg
                      className="w-4 h-4"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25"
                      />
                    </svg>
                  </button>
                  <p className="mt-2 text-xs text-gray-400 dark:text-gray-500">
                    This link may contain an affiliate code. Purchases help support our community.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <aside className="mt-8 lg:mt-0 lg:w-72 lg:flex-shrink-0">
          {/* Rating Summary */}
          <div className="bg-white dark:bg-night-800 rounded-xl border border-gray-200 dark:border-night-600 shadow-sm p-6 mb-6">
            <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
              Rating
            </h3>
            <div className="flex items-center gap-3">
              <div className="text-4xl font-bold text-gray-900 dark:text-gray-100">{review.rating}</div>
              <div>
                <StarRating rating={review.rating} size="sm" />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">out of 5</p>
              </div>
            </div>
          </div>

          {/* Product Info */}
          <div className="bg-white dark:bg-night-800 rounded-xl border border-gray-200 dark:border-night-600 shadow-sm p-6">
            <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
              Product Details
            </h3>
            <dl className="space-y-3">
              <div>
                <dt className="text-xs text-gray-400 dark:text-gray-500">Product</dt>
                <dd className="text-sm font-medium text-gray-900 dark:text-gray-100">{review.productName}</dd>
              </div>
              {review.category && (
                <div>
                  <dt className="text-xs text-gray-400 dark:text-gray-500">Category</dt>
                  <dd className="text-sm font-medium text-gray-900 dark:text-gray-100">{review.category.name}</dd>
                </div>
              )}
              <div>
                <dt className="text-xs text-gray-400 dark:text-gray-500">Reviewed by</dt>
                <dd className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  <UserLink
                    userId={review.author?.id}
                    displayName={review.author?.displayName || 'Anonymous'}
                    showAvatar={false}
                    nameClassName="text-sm font-medium text-gray-900 dark:text-gray-100"
                  />
                </dd>
              </div>
              <div>
                <dt className="text-xs text-gray-400 dark:text-gray-500">Reviewed on</dt>
                <dd className="text-sm font-medium text-gray-900 dark:text-gray-100">{formattedDate}</dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}
