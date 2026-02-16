'use client';

import React, { useState, useEffect, useCallback, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  FiSearch,
  FiFileText,
  FiUsers,
  FiBookOpen,
  FiStar,
  FiHash,
} from 'react-icons/fi';
import api from '@/lib/api';
import { truncateText, formatDate } from '@/lib/utils';
import Tabs from '@/components/ui/Tabs';
import Card from '@/components/ui/Card';
import Avatar from '@/components/ui/Avatar';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

/* ── Types ──────────────────────────────────────────────────────── */

interface SearchResultPost {
  id: string;
  title: string;
  body: string;
  authorName?: string;
  upvoteCount?: number;
  commentCount?: number;
  createdAt: string;
}

interface SearchResultGroup {
  id: string;
  name: string;
  description: string;
  memberCount?: number;
  avatar?: string;
}

interface SearchResultArticle {
  id: string;
  title: string;
  summary: string;
  authorName?: string;
  createdAt: string;
}

interface SearchResultReview {
  id: string;
  title: string;
  body: string;
  rating: number;
  productName?: string;
  authorName?: string;
  createdAt: string;
}

interface SearchResults {
  posts?: SearchResultPost[];
  groups?: SearchResultGroup[];
  articles?: SearchResultArticle[];
  reviews?: SearchResultReview[];
}

/* ── Constants ──────────────────────────────────────────────────── */

const TABS = [
  { label: 'All', value: 'all' },
  { label: 'Posts', value: 'posts' },
  { label: 'Groups', value: 'groups' },
  { label: 'Articles', value: 'articles' },
  { label: 'Reviews', value: 'reviews' },
];

const SUGGESTIONS = [
  'Baby sleep tips',
  'First-time dad advice',
  'Dad jokes',
  'Toddler activities',
  'School readiness',
  'Work-life balance',
  'Parenting hacks',
  'Family recipes',
];

/* ── Inner Search Content (uses useSearchParams) ────────────────── */

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const initialQuery = searchParams.get('q') || '';
  const initialType = searchParams.get('type') || 'all';

  const [query, setQuery] = useState(initialQuery);
  const [activeTab, setActiveTab] = useState(initialType);
  const [results, setResults] = useState<SearchResults>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(!!initialQuery);

  /* ── Auto-focus ──────────────────────────────────────────────── */

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  /* ── Perform search ──────────────────────────────────────────── */

  const performSearch = useCallback(
    async (q: string, type: string) => {
      if (!q.trim()) {
        setResults({});
        setSearched(false);
        return;
      }

      setLoading(true);
      setError(null);
      setSearched(true);

      try {
        const params: Record<string, string> = { q: q.trim() };
        if (type !== 'all') params.type = type;

        const res = await api.get<{ data: SearchResults }>('/search', {
          params,
        });
        const data = res.data?.data ?? res.data;
        setResults(data ?? {});
      } catch {
        setError('Search failed. Please try again.');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  /* ── Initial search from URL params ──────────────────────────── */

  useEffect(() => {
    if (initialQuery) {
      performSearch(initialQuery, initialType);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Handle form submit ──────────────────────────────────────── */

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    // Update URL params
    const params = new URLSearchParams();
    params.set('q', query.trim());
    if (activeTab !== 'all') params.set('type', activeTab);
    router.push(`/search?${params.toString()}`);

    performSearch(query, activeTab);
  };

  /* ── Handle tab change ───────────────────────────────────────── */

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    if (query.trim()) {
      const params = new URLSearchParams();
      params.set('q', query.trim());
      if (tab !== 'all') params.set('type', tab);
      router.push(`/search?${params.toString()}`);
      performSearch(query, tab);
    }
  };

  /* ── Handle suggestion click ─────────────────────────────────── */

  const handleSuggestionClick = (suggestion: string) => {
    setQuery(suggestion);
    const params = new URLSearchParams();
    params.set('q', suggestion);
    if (activeTab !== 'all') params.set('type', activeTab);
    router.push(`/search?${params.toString()}`);
    performSearch(suggestion, activeTab);
  };

  /* ── Count total results ─────────────────────────────────────── */

  const totalResults =
    (results.posts?.length ?? 0) +
    (results.groups?.length ?? 0) +
    (results.articles?.length ?? 0) +
    (results.reviews?.length ?? 0);

  /* ── Render stars ────────────────────────────────────────────── */

  const renderStars = (rating: number) => (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }, (_, i) => (
        <FiStar
          key={i}
          size={12}
          className={i < rating ? 'text-amber-400 fill-amber-400' : 'text-gray-300 dark:text-gray-600'}
        />
      ))}
    </div>
  );

  /* ── Should show a section ───────────────────────────────────── */

  const showPosts =
    (activeTab === 'all' || activeTab === 'posts') &&
    results.posts &&
    results.posts.length > 0;
  const showGroups =
    (activeTab === 'all' || activeTab === 'groups') &&
    results.groups &&
    results.groups.length > 0;
  const showArticles =
    (activeTab === 'all' || activeTab === 'articles') &&
    results.articles &&
    results.articles.length > 0;
  const showReviews =
    (activeTab === 'all' || activeTab === 'reviews') &&
    results.reviews &&
    results.reviews.length > 0;

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8">
      {/* Search Input */}
      <form onSubmit={handleSearch} className="mb-6">
        <div className="relative">
          <FiSearch
            size={20}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500"
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search posts, groups, articles, reviews..."
            className="block w-full rounded-xl border border-gray-300 dark:border-night-500 bg-white dark:bg-night-800 pl-12 pr-4 py-3.5 text-base text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none transition-colors shadow-sm"
          />
        </div>
      </form>

      {/* Tabs */}
      <Tabs tabs={TABS} activeTab={activeTab} onChange={handleTabChange} />

      {/* Content */}
      <div className="mt-6">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <LoadingSpinner size="lg" />
          </div>
        ) : error ? (
          <div className="text-center py-16">
            <p className="text-sm text-red-500 dark:text-red-400">{error}</p>
          </div>
        ) : !searched ? (
          /* Suggestions (before any search) */
          <div className="text-center py-12">
            <FiSearch size={36} className="mx-auto text-gray-300 dark:text-gray-600 mb-4" />
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-2">
              Search DiaperDad
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 max-w-sm mx-auto">
              Find posts, groups, articles, and reviews across the community.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => handleSuggestionClick(suggestion)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-night-700 hover:bg-blue-50 dark:hover:bg-night-600 hover:text-blue-600 rounded-full transition-colors"
                >
                  <FiHash size={12} />
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : totalResults === 0 ? (
          /* No results */
          <div className="text-center py-16">
            <FiSearch size={36} className="mx-auto text-gray-300 dark:text-gray-600 mb-4" />
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-1">
              No results found for &ldquo;{query}&rdquo;
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 max-w-sm mx-auto">
              Try different keywords, check the spelling, or browse a
              specific category.
            </p>
          </div>
        ) : (
          /* Results */
          <div className="space-y-8">
            {/* Posts */}
            {showPosts && (
              <section>
                {activeTab === 'all' && (
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
                    <FiFileText size={14} />
                    Posts ({results.posts!.length})
                  </h2>
                )}
                <div className="space-y-3">
                  {results.posts!.map((post) => (
                    <Card key={post.id} hover className="p-4">
                      <Link href={`/forums/posts/${post.id}`} className="block">
                        <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 hover:text-blue-600 transition-colors">
                          {post.title}
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                          {truncateText(post.body, 150)}
                        </p>
                        <div className="flex items-center gap-3 mt-2 text-xs text-gray-400 dark:text-gray-500">
                          {post.authorName && <span>by {post.authorName}</span>}
                          {typeof post.upvoteCount === 'number' && (
                            <span>{post.upvoteCount} upvotes</span>
                          )}
                          {typeof post.commentCount === 'number' && (
                            <span>{post.commentCount} comments</span>
                          )}
                          <span>{formatDate(post.createdAt)}</span>
                        </div>
                      </Link>
                    </Card>
                  ))}
                </div>
              </section>
            )}

            {/* Groups */}
            {showGroups && (
              <section>
                {activeTab === 'all' && (
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
                    <FiUsers size={14} />
                    Groups ({results.groups!.length})
                  </h2>
                )}
                <div className="space-y-3">
                  {results.groups!.map((group) => (
                    <Card key={group.id} hover className="p-4">
                      <Link
                        href={`/groups/${group.id}`}
                        className="flex items-center gap-4"
                      >
                        <Avatar
                          src={group.avatar}
                          name={group.name}
                          size="md"
                        />
                        <div className="flex-1 min-w-0">
                          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 hover:text-blue-600 transition-colors">
                            {group.name}
                          </h3>
                          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                            {truncateText(group.description, 100)}
                          </p>
                          {typeof group.memberCount === 'number' && (
                            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                              {group.memberCount} members
                            </p>
                          )}
                        </div>
                      </Link>
                    </Card>
                  ))}
                </div>
              </section>
            )}

            {/* Articles */}
            {showArticles && (
              <section>
                {activeTab === 'all' && (
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
                    <FiBookOpen size={14} />
                    Articles ({results.articles!.length})
                  </h2>
                )}
                <div className="space-y-3">
                  {results.articles!.map((article) => (
                    <Card key={article.id} hover className="p-4">
                      <Link
                        href={`/articles/${article.id}`}
                        className="block"
                      >
                        <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 hover:text-blue-600 transition-colors">
                          {article.title}
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                          {truncateText(article.summary, 150)}
                        </p>
                        <div className="flex items-center gap-3 mt-2 text-xs text-gray-400 dark:text-gray-500">
                          {article.authorName && (
                            <span>by {article.authorName}</span>
                          )}
                          <span>{formatDate(article.createdAt)}</span>
                        </div>
                      </Link>
                    </Card>
                  ))}
                </div>
              </section>
            )}

            {/* Reviews */}
            {showReviews && (
              <section>
                {activeTab === 'all' && (
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
                    <FiStar size={14} />
                    Reviews ({results.reviews!.length})
                  </h2>
                )}
                <div className="space-y-3">
                  {results.reviews!.map((review) => (
                    <Card key={review.id} hover className="p-4">
                      <Link
                        href={`/reviews/${review.id}`}
                        className="block"
                      >
                        <div className="flex items-center justify-between">
                          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 hover:text-blue-600 transition-colors">
                            {review.title}
                          </h3>
                          {renderStars(review.rating)}
                        </div>
                        {review.productName && (
                          <p className="text-xs text-blue-600 mt-1">
                            {review.productName}
                          </p>
                        )}
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                          {truncateText(review.body, 150)}
                        </p>
                        <div className="flex items-center gap-3 mt-2 text-xs text-gray-400 dark:text-gray-500">
                          {review.authorName && (
                            <span>by {review.authorName}</span>
                          )}
                          <span>{formatDate(review.createdAt)}</span>
                        </div>
                      </Link>
                    </Card>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Page (Suspense boundary for useSearchParams) ──────────────── */

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[60vh]">
          <LoadingSpinner size="lg" />
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}
