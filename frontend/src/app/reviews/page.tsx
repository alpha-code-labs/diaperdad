'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { useAuthContext } from '@/context/AuthContext';
import ReviewCard, { Review, ReviewCategory } from '@/components/reviews/ReviewCard';
import Tabs from '@/components/ui/Tabs';
import Pagination from '@/components/ui/Pagination';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

interface ReviewsResponse {
  reviews: Review[];
  total: number;
  page: number;
  totalPages: number;
}

const ITEMS_PER_PAGE = 12;

type SortOption = 'recent' | 'highest';

export default function ReviewsPage() {
  const { isAuthenticated } = useAuthContext();

  const [reviews, setReviews] = useState<Review[]>([]);
  const [categories, setCategories] = useState<ReviewCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeCategory, setActiveCategory] = useState('all');
  const [sortBy, setSortBy] = useState<SortOption>('recent');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Fetch categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await api.get<{ data: ReviewCategory[] }>('/reviews/categories');
        setCategories(Array.isArray(res.data.data) ? res.data.data : []);
      } catch {
        // Categories are optional for page to function
      }
    };
    fetchCategories();
  }, []);

  // Fetch reviews
  const fetchReviews = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number> = {
        page: currentPage,
        limit: ITEMS_PER_PAGE,
        sort: sortBy === 'highest' ? 'highest_rated' : 'recent',
      };
      if (activeCategory !== 'all') {
        params.category = activeCategory;
      }

      const res = await api.get<{ data: ReviewsResponse | Review[] }>('/reviews', { params });
      const data = res.data.data;

      if (Array.isArray(data)) {
        setReviews(data);
        setTotalPages(1);
      } else {
        setReviews(data.reviews || []);
        setTotalPages(data.totalPages || 1);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load reviews.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [currentPage, activeCategory, sortBy]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  // Build category tabs
  const categoryTabs = [
    { label: 'All', value: 'all' },
    ...categories.map((cat) => ({ label: cat.name, value: cat.slug })),
  ];

  const handleCategoryChange = (value: string) => {
    setActiveCategory(value);
    setCurrentPage(1);
  };

  const handleSortChange = (option: SortOption) => {
    setSortBy(option);
    setCurrentPage(1);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-heading font-bold text-gray-900 dark:text-gray-100">Dad Reviews</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Honest product reviews from dads, for dads.
          </p>
        </div>
        {isAuthenticated && (
          <Link
            href="/reviews/new"
            className="
              inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium
              text-white bg-dad-600 dark:bg-violet-600 rounded-lg hover:bg-dad-700 dark:hover:bg-violet-700
              transition-colors shadow-sm
            "
          >
            <svg
              className="w-4 h-4"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Write a Review
          </Link>
        )}
      </div>

      {/* Category Tabs */}
      {categoryTabs.length > 1 && (
        <div className="mb-6">
          <Tabs
            tabs={categoryTabs}
            activeTab={activeCategory}
            onChange={handleCategoryChange}
          />
        </div>
      )}

      {/* Sort Controls */}
      <div className="flex items-center gap-2 mb-6">
        <span className="text-sm text-gray-500 dark:text-gray-400">Sort by:</span>
        <button
          onClick={() => handleSortChange('recent')}
          className={`
            px-3 py-1.5 text-sm font-medium rounded-lg transition-colors
            ${sortBy === 'recent'
              ? 'bg-dad-100 text-dad-700 dark:bg-violet-900/30 dark:text-violet-300'
              : 'bg-warm-100 dark:bg-night-850 text-gray-600 dark:text-gray-400 hover:bg-warm-200 dark:hover:bg-night-700'
            }
          `.trim()}
        >
          Recent
        </button>
        <button
          onClick={() => handleSortChange('highest')}
          className={`
            px-3 py-1.5 text-sm font-medium rounded-lg transition-colors
            ${sortBy === 'highest'
              ? 'bg-dad-100 text-dad-700 dark:bg-violet-900/30 dark:text-violet-300'
              : 'bg-warm-100 dark:bg-night-850 text-gray-600 dark:text-gray-400 hover:bg-warm-200 dark:hover:bg-night-700'
            }
          `.trim()}
        >
          Highest Rated
        </button>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="py-20">
          <LoadingSpinner size="lg" />
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div className="py-12 text-center">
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
          <p className="text-gray-700 dark:text-gray-300 font-medium">{error}</p>
          <button
            onClick={fetchReviews}
            className="mt-4 btn-primary"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && reviews.length === 0 && (
        <div className="py-16 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 dark:bg-night-700 mb-4">
            <svg
              className="w-8 h-8 text-gray-400"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
              />
            </svg>
          </div>
          <p className="text-gray-500 dark:text-gray-400 text-lg">No reviews found.</p>
          {isAuthenticated && (
            <Link
              href="/reviews/new"
              className="inline-block mt-4 btn-primary"
            >
              Write the first review
            </Link>
          )}
        </div>
      )}

      {/* Reviews Grid */}
      {!loading && !error && reviews.length > 0 && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {reviews.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-10">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
