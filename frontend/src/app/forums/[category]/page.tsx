'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { FiPlus, FiMessageSquare, FiChevronRight } from 'react-icons/fi';
import api from '@/lib/api';
import { useAuthContext } from '@/context/AuthContext';
import PostCard, { ForumPost } from '@/components/forums/PostCard';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import SearchBar from '@/components/ui/SearchBar';
import Pagination from '@/components/ui/Pagination';
import Button from '@/components/ui/Button';

/* ── Sort options ──────────────────────────────────────────────── */

type SortOption = 'recent' | 'popular' | 'most_commented';

const SORT_OPTIONS: { label: string; value: SortOption }[] = [
  { label: 'Recent', value: 'recent' },
  { label: 'Popular', value: 'popular' },
  { label: 'Most Commented', value: 'most_commented' },
];

/* ── Types ─────────────────────────────────────────────────────── */

interface CategoryInfo {
  id: string;
  name: string;
  slug: string;
  description: string;
}

const POSTS_PER_PAGE = 10;

/* ── Page component ────────────────────────────────────────────── */

export default function CategoryPage() {
  const params = useParams();
  const categorySlug = params.category as string;
  const { isAuthenticated } = useAuthContext();

  /* State */
  const [categoryInfo, setCategoryInfo] = useState<CategoryInfo | null>(null);
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [isLoadingCategory, setIsLoadingCategory] = useState(true);
  const [isLoadingPosts, setIsLoadingPosts] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortOption>('recent');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  /* Fetch category info */
  useEffect(() => {
    const fetchCategory = async () => {
      try {
        const response = await api.get(`/categories/${categorySlug}`);
        const data = response.data?.data || response.data;
        setCategoryInfo(data);
      } catch {
        // Build from slug as fallback
        setCategoryInfo({
          id: categorySlug,
          name: categorySlug
            .split('-')
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(' '),
          slug: categorySlug,
          description: '',
        });
      } finally {
        setIsLoadingCategory(false);
      }
    };

    if (categorySlug) fetchCategory();
  }, [categorySlug]);

  /* Fetch posts for this category */
  const fetchPosts = useCallback(async () => {
    setIsLoadingPosts(true);
    setError('');

    try {
      const queryParams: Record<string, string | number> = {
        page: currentPage,
        limit: POSTS_PER_PAGE,
        sort,
        category: categorySlug,
      };

      if (search.trim()) {
        queryParams.search = search.trim();
      }

      const response = await api.get('/posts', { params: queryParams });
      const raw = response.data?.data || response.data;

      if (Array.isArray(raw)) {
        setPosts(raw);
        setTotalPages(raw.length < POSTS_PER_PAGE ? currentPage : currentPage + 1);
      } else if (raw && typeof raw === 'object') {
        const items = Array.isArray(raw.data) ? raw.data : (raw.posts || raw.items || []);
        setPosts(items);
        const pages = raw.meta?.totalPages || raw.totalPages || raw.pages || Math.ceil((raw.meta?.total || raw.total || 0) / POSTS_PER_PAGE);
        setTotalPages(pages || 1);
      } else {
        setPosts([]);
        setTotalPages(1);
      }
    } catch {
      setError('Failed to load posts. Please try again.');
      setPosts([]);
    } finally {
      setIsLoadingPosts(false);
    }
  }, [categorySlug, currentPage, sort, search]);

  useEffect(() => {
    if (categorySlug) fetchPosts();
  }, [fetchPosts, categorySlug]);

  /* Handlers */
  const handleSearch = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const handleSortChange = (newSort: SortOption) => {
    setSort(newSort);
    setCurrentPage(1);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-sm text-gray-400 dark:text-gray-500 mb-6">
        <Link href="/forums" className="hover:text-blue-600 transition-colors">
          Forums
        </Link>
        <FiChevronRight className="h-3.5 w-3.5" />
        <span className="text-gray-700 dark:text-gray-300 font-medium">
          {isLoadingCategory ? '...' : categoryInfo?.name}
        </span>
      </nav>

      {/* Category header */}
      {isLoadingCategory ? (
        <div className="py-8">
          <LoadingSpinner size="md" label="Loading category..." />
        </div>
      ) : (
        <div className="flex items-start justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              {categoryInfo?.name}
            </h1>
            {categoryInfo?.description && (
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {categoryInfo.description}
              </p>
            )}
          </div>

          {isAuthenticated && (
            <Link href={`/forums/new?category=${categorySlug}`}>
              <Button size="md">
                <FiPlus className="h-4 w-4 mr-1.5" />
                New Post
              </Button>
            </Link>
          )}
        </div>
      )}

      {/* Search & sort bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-6">
        <div className="flex-1">
          <SearchBar
            value={search}
            onChange={setSearch}
            onSearch={handleSearch}
            placeholder={`Search in ${categoryInfo?.name || 'this category'}...`}
          />
        </div>

        <div className="flex items-center gap-1 bg-gray-100 dark:bg-night-850 rounded-lg p-1">
          {SORT_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => handleSortChange(opt.value)}
              className={`
                px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-150
                ${
                  sort === opt.value
                    ? 'bg-white dark:bg-night-700 text-gray-900 dark:text-gray-100 shadow-sm'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                }
              `}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 px-4 py-3 text-sm text-red-700 dark:text-red-400 mb-4">
          {error}
        </div>
      )}

      {/* Post list */}
      {isLoadingPosts ? (
        <div className="py-12">
          <LoadingSpinner size="md" label="Loading posts..." />
        </div>
      ) : posts.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 dark:bg-night-800 rounded-xl border border-gray-200 dark:border-night-600">
          <FiMessageSquare className="h-10 w-10 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
          <p className="text-gray-500 dark:text-gray-400 font-medium">No posts in this category yet</p>
          <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
            {search
              ? 'Try a different search term.'
              : 'Be the first to start a discussion here!'}
          </p>
          {isAuthenticated && !search && (
            <Link
              href={`/forums/new?category=${categorySlug}`}
              className="inline-block mt-4"
            >
              <Button size="sm">
                <FiPlus className="h-4 w-4 mr-1" />
                Create Post
              </Button>
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {!isLoadingPosts && posts.length > 0 && totalPages > 1 && (
        <div className="mt-8">
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </div>
      )}
    </div>
  );
}
