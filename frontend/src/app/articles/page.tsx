'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { FiPlus } from 'react-icons/fi';
import api from '@/lib/api';
import { useAuthContext } from '@/context/AuthContext';
import ArticleCard, { Article } from '@/components/articles/ArticleCard';
import CreateArticleForm from '@/components/articles/CreateArticleForm';
import Tabs from '@/components/ui/Tabs';
import SearchBar from '@/components/ui/SearchBar';
import Pagination from '@/components/ui/Pagination';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';

interface Category {
  id: string;
  name: string;
  slug: string;
}

const ITEMS_PER_PAGE = 9;

export default function ArticlesPage() {
  const { user } = useAuthContext();
  const [articles, setArticles] = useState<Article[]>([]);
  const [showCreateArticle, setShowCreateArticle] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Fetch categories on mount
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await api.get<{ data: Category[] }>('/articles/categories');
        setCategories(res.data.data || []);
      } catch {
        // Categories are optional for the page to function
      }
    };
    fetchCategories();
  }, []);

  // Fetch articles
  const fetchArticles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number> = {
        page: currentPage,
        limit: ITEMS_PER_PAGE,
      };
      if (activeCategory !== 'all') {
        params.category = activeCategory;
      }
      if (searchQuery.trim()) {
        params.search = searchQuery.trim();
      }

      const res = await api.get('/articles', { params });
      const raw = res.data?.data;
      const items = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];
      const pages = raw?.pagination?.totalPages || 1;

      setArticles(items);
      setTotalPages(pages);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load articles.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [currentPage, activeCategory, searchQuery]);

  useEffect(() => {
    fetchArticles();
  }, [fetchArticles]);

  // Build category tabs
  const categoryTabs = [
    { label: 'All', value: 'all' },
    ...categories.map((cat) => ({ label: cat.name, value: cat.slug })),
  ];

  const handleCategoryChange = (value: string) => {
    setActiveCategory(value);
    setCurrentPage(1);
  };

  const handleSearch = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  const handleArticleCreated = () => {
    setShowCreateArticle(false);
    fetchArticles();
  };

  const featuredArticle = articles.length > 0 ? articles[0] : null;
  const remainingArticles = articles.length > 1 ? articles.slice(1) : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Page Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-3xl font-heading font-bold text-gray-900 dark:text-gray-100">Articles</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Insights, tips, and stories from the dad community.
          </p>
        </div>
        {user?.role === 'admin' && (
          <Button size="md" onClick={() => setShowCreateArticle(true)}>
            <FiPlus className="h-4 w-4 mr-1.5" />
            Create Article
          </Button>
        )}
      </div>

      {/* Create Article Modal (admin only) */}
      <Modal isOpen={showCreateArticle} onClose={() => setShowCreateArticle(false)} title="Create Article" size="lg">
        <CreateArticleForm onSuccess={handleArticleCreated} />
      </Modal>

      {/* Search Bar */}
      <div className="mb-6 max-w-md">
        <SearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          onSearch={handleSearch}
          placeholder="Search articles..."
        />
      </div>

      {/* Category Filter Tabs */}
      {categoryTabs.length > 1 && (
        <div className="mb-8">
          <Tabs
            tabs={categoryTabs}
            activeTab={activeCategory}
            onChange={handleCategoryChange}
          />
        </div>
      )}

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
            onClick={fetchArticles}
            className="mt-4 btn-primary"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && articles.length === 0 && (
        <div className="py-16 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 mb-4">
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
                d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"
              />
            </svg>
          </div>
          <p className="text-gray-500 dark:text-gray-400 text-lg">No articles found.</p>
          {searchQuery && (
            <p className="mt-1 text-gray-400 dark:text-gray-500 text-sm">
              Try adjusting your search or filters.
            </p>
          )}
        </div>
      )}

      {/* Articles Content */}
      {!loading && !error && articles.length > 0 && (
        <>
          {/* Featured Article (first article, shown larger) */}
          {featuredArticle && currentPage === 1 && (
            <div className="mb-10">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-gold-600 mb-3">
                Featured
              </h2>
              <ArticleCard article={featuredArticle} featured />
            </div>
          )}

          {/* Articles Grid */}
          {remainingArticles.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {remainingArticles.map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))}
            </div>
          )}

          {/* Show all articles in grid on page 2+ */}
          {currentPage > 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {articles.map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))}
            </div>
          )}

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
