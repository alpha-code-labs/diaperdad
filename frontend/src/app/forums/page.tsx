'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { FiPlus, FiMessageSquare } from 'react-icons/fi';
import api from '@/lib/api';
import { useAuthContext } from '@/context/AuthContext';
import CategoryCard, { ForumCategory } from '@/components/forums/CategoryCard';
import PostCard, { ForumPost } from '@/components/forums/PostCard';
import CreateForumForm from '@/components/forums/CreateForumForm';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import SearchBar from '@/components/ui/SearchBar';
import Pagination from '@/components/ui/Pagination';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';

/* ── Sort options ──────────────────────────────────────────────── */

type SortOption = 'recent' | 'popular' | 'most_commented';

const SORT_OPTIONS: { label: string; value: SortOption }[] = [
  { label: 'Recent', value: 'recent' },
  { label: 'Popular', value: 'popular' },
  { label: 'Most Commented', value: 'most_commented' },
];

/* ── Default categories (fallback) ─────────────────────────────── */

const DEFAULT_CATEGORIES: ForumCategory[] = [
  { id: '1', name: 'General Discussion', slug: 'general', description: 'Talk about anything dad-related', icon: '💬', _count: { posts: 0 } },
  { id: '2', name: 'Newborns & Infants', slug: 'newborns', description: 'Surviving the first year together', icon: '👶', _count: { posts: 0 } },
  { id: '3', name: 'Toddlers', slug: 'toddlers', description: 'Navigating the toddler years', icon: '🧒', _count: { posts: 0 } },
  { id: '4', name: 'Teens', slug: 'teens', description: 'Advice for dads of teenagers', icon: '🎓', _count: { posts: 0 } },
  { id: '5', name: 'Health & Wellness', slug: 'health', description: 'Physical and mental health for dads and kids', icon: '❤️', _count: { posts: 0 } },
  { id: '6', name: 'Activities & Fun', slug: 'activities', description: 'Fun things to do with your kids', icon: '⚽', _count: { posts: 0 } },
  { id: '7', name: 'Advice', slug: 'advice', description: 'Ask for or share fatherhood advice', icon: '💡', _count: { posts: 0 } },
  { id: '8', name: 'Dad Jokes & Humor', slug: 'humor', description: 'Because every dad needs a good laugh', icon: '😂', _count: { posts: 0 } },
];

const POSTS_PER_PAGE = 10;

/* ── Page component ────────────────────────────────────────────── */

export default function ForumsPage() {
  const { isAuthenticated, user } = useAuthContext();

  /* State */
  const [categories, setCategories] = useState<ForumCategory[]>([]);
  const [showCreateForum, setShowCreateForum] = useState(false);
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [isLoadingPosts, setIsLoadingPosts] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortOption>('recent');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  /* Fetch categories */
  const fetchCategories = useCallback(async () => {
    try {
      const response = await api.get('/categories');
      const data = response.data?.data || response.data || [];
      setCategories(Array.isArray(data) ? data : []);
    } catch {
      setCategories(DEFAULT_CATEGORIES);
    } finally {
      setIsLoadingCategories(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const handleForumCreated = () => {
    setShowCreateForum(false);
    fetchCategories();
  };

  const lastFetchRef = useRef(0);

  /* Fetch posts (silent = true skips the loading spinner for background refetches) */
  const fetchPosts = useCallback(async (silent = false) => {
    if (!silent) {
      setIsLoadingPosts(true);
      setError('');
    }

    try {
      const params: Record<string, string | number> = {
        page: currentPage,
        limit: POSTS_PER_PAGE,
        sort,
      };

      if (search.trim()) {
        params.search = search.trim();
      }

      const response = await api.get('/posts', { params });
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
      if (!silent) {
        setError('Failed to load discussions. Please try again.');
        setPosts([]);
      }
    } finally {
      setIsLoadingPosts(false);
      lastFetchRef.current = Date.now();
    }
  }, [currentPage, sort, search]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  /* Refetch when returning to the page (back-navigation, tab-switch) */
  useEffect(() => {
    const refetchIfStale = () => {
      if (Date.now() - lastFetchRef.current < 2000) return;
      fetchPosts(true);
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') refetchIfStale();
    };

    window.addEventListener('focus', refetchIfStale);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('focus', refetchIfStale);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [fetchPosts]);

  /* Handlers */
  const handleSearch = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const handleSortChange = (newSort: SortOption) => {
    setSort(newSort);
    setCurrentPage(1);
  };

  const handleTogglePin = useCallback(async (postId: string, isPinned: boolean) => {
    await api.patch(`/posts/${postId}/pin`, { isPinned });
    await fetchPosts(true);
  }, [fetchPosts]);

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Page header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-heading font-bold text-gray-900 dark:text-gray-100 flex items-center gap-3">
            <FiMessageSquare className="h-7 w-7 text-dad-600 dark:text-violet-400" />
            Dad Forums
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Connect, share, and learn from fellow dads.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {user?.role === 'admin' && (
            <Button size="md" variant="secondary" onClick={() => setShowCreateForum(true)}>
              <FiPlus className="h-4 w-4 mr-1.5" />
              Create Forum
            </Button>
          )}
          {isAuthenticated && (
            <Link href="/forums/new">
              <Button size="md">
                <FiPlus className="h-4 w-4 mr-1.5" />
                New Post
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Create Forum Modal (admin only) */}
      <Modal isOpen={showCreateForum} onClose={() => setShowCreateForum(false)} title="Create Forum" size="lg">
        <CreateForumForm onSuccess={handleForumCreated} />
      </Modal>

      {/* ── Categories Grid ──────────────────────────────────────── */}
      <section className="mb-10">
        <h2 className="text-lg font-heading font-semibold text-gray-900 dark:text-gray-100 mb-4">
          Browse Categories
        </h2>

        {isLoadingCategories ? (
          <div className="py-8">
            <LoadingSpinner size="md" label="Loading categories..." />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {(categories.length > 0 ? categories : DEFAULT_CATEGORIES).map(
              (cat) => (
                <CategoryCard key={cat.id} category={cat} />
              ),
            )}
          </div>
        )}
      </section>

      {/* ── Recent Discussions ───────────────────────────────────── */}
      <section>
        <h2 className="text-lg font-heading font-semibold text-gray-900 dark:text-gray-100 mb-4">
          Recent Discussions
        </h2>

        {/* Search & sort bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-6">
          <div className="flex-1">
            <SearchBar
              value={search}
              onChange={setSearch}
              onSearch={handleSearch}
              placeholder="Search discussions..."
            />
          </div>

          <div className="flex items-center gap-1 bg-warm-100 dark:bg-night-850 rounded-lg p-1">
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
            <LoadingSpinner size="md" label="Loading discussions..." />
          </div>
        ) : posts.length === 0 ? (
          <div className="text-center py-12 bg-warm-50 dark:bg-night-900 rounded-xl border border-warm-200 dark:border-night-600">
            <FiMessageSquare className="h-10 w-10 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
            <p className="text-gray-500 dark:text-gray-400 font-medium">No discussions found</p>
            <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
              {search
                ? 'Try a different search term.'
                : 'Be the first to start a conversation!'}
            </p>
            {isAuthenticated && !search && (
              <Link href="/forums/new" className="inline-block mt-4">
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
              <PostCard key={post.id} post={post} showCategory onTogglePin={isAuthenticated ? handleTogglePin : undefined} />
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
      </section>
    </div>
  );
}
