'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { format } from 'date-fns';
import api from '@/lib/api';
import { useAuthContext } from '@/context/AuthContext';
import ArticleContent from '@/components/articles/ArticleContent';
import { Article } from '@/components/articles/ArticleCard';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import UserLink from '@/components/ui/UserLink';

interface Comment {
  id: string;
  body: string;
  author?: {
    id: string;
    displayName: string;
    avatar?: string;
    avatarUrl?: string;
  };
  createdAt: string;
}

interface FullArticle extends Omit<Article, 'author'> {
  body: string;
  author?: {
    id?: string;
    displayName: string;
    avatar?: string;
    avatarUrl?: string;
    bio?: string;
  };
}

export default function ArticleDetailPage() {
  const params = useParams();
  const id = params?.id as string;
  const { user, isAuthenticated } = useAuthContext();

  const [article, setArticle] = useState<FullArticle | null>(null);
  const [relatedArticles, setRelatedArticles] = useState<Article[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Comment form state
  const [commentBody, setCommentBody] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);

  // Fetch article
  useEffect(() => {
    if (!id) return;

    const fetchArticle = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get(`/articles/${id}`);
        const data = res.data?.data || res.data;
        setArticle(data.article || data);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Failed to load article.';
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    fetchArticle();
  }, [id]);

  // Fetch comments
  const fetchComments = useCallback(async () => {
    if (!id) return;
    try {
      const res = await api.get(`/articles/${id}/comments`);
      const raw = res.data?.data || res.data;
      const list = Array.isArray(raw) ? raw : raw?.data || [];
      setComments(list);
    } catch {
      // Comments failing silently is acceptable
    }
  }, [id]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  // Fetch related articles
  useEffect(() => {
    if (!article) return;

    const fetchRelated = async () => {
      try {
        const res = await api.get<{ data: Article[] | { articles: Article[] } }>('/articles', {
          params: { limit: 4, category: article.category?.name },
        });
        const data = res.data.data;
        const list = Array.isArray(data) ? data : data.articles || [];
        // Filter out current article
        setRelatedArticles(list.filter((a) => a.id !== article.id).slice(0, 3));
      } catch {
        // Related articles failing silently is acceptable
      }
    };

    fetchRelated();
  }, [article]);

  // Submit comment
  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentBody.trim() || !isAuthenticated) return;

    setSubmittingComment(true);
    setCommentError(null);
    try {
      await api.post(`/articles/${id}/comments`, { body: commentBody.trim() });
      setCommentBody('');
      fetchComments();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to post comment.';
      setCommentError(message);
    } finally {
      setSubmittingComment(false);
    }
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
  if (error || !article) {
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
        <p className="text-gray-700 dark:text-gray-300 font-medium">{error || 'Article not found.'}</p>
        <Link href="/articles" className="inline-block mt-4 btn-primary">
          Back to Articles
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Breadcrumb */}
      <nav className="mb-6 text-sm text-gray-500 dark:text-gray-400" aria-label="Breadcrumb">
        <ol className="flex items-center gap-2">
          <li>
            <Link href="/articles" className="hover:text-blue-600 transition-colors">
              Articles
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-gray-900 dark:text-gray-100 font-medium truncate max-w-xs">
            {article.title}
          </li>
        </ol>
      </nav>

      <div className="lg:flex lg:gap-10">
        {/* Main Content */}
        <div className="lg:flex-1 min-w-0">
          <ArticleContent article={article} />

          {/* Comment Section */}
          <section className="mt-12" id="comments">
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-6">
              Comments ({comments.length})
            </h2>

            {/* Comment Form */}
            {isAuthenticated ? (
              <form onSubmit={handleSubmitComment} className="mb-8">
                <div className="flex gap-3">
                  <Avatar name={user?.displayName} size="md" />
                  <div className="flex-1">
                    <textarea
                      value={commentBody}
                      onChange={(e) => setCommentBody(e.target.value)}
                      placeholder="Share your thoughts..."
                      rows={3}
                      className="
                        block w-full rounded-lg border border-gray-300 dark:border-night-500
                        bg-white dark:bg-night-800 px-4 py-3 text-sm text-gray-900 dark:text-gray-100
                        placeholder:text-gray-400 dark:placeholder:text-gray-500
                        focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200
                        transition-colors duration-150 resize-none
                      "
                    />
                    {commentError && (
                      <p className="mt-2 text-sm text-red-500 dark:text-red-400">{commentError}</p>
                    )}
                    <div className="mt-3 flex justify-end">
                      <Button
                        type="submit"
                        loading={submittingComment}
                        disabled={!commentBody.trim()}
                        size="sm"
                      >
                        Post Comment
                      </Button>
                    </div>
                  </div>
                </div>
              </form>
            ) : (
              <div className="mb-8 p-4 bg-gray-50 dark:bg-night-700 rounded-lg border border-gray-200 dark:border-night-600 text-center">
                <p className="text-gray-600 dark:text-gray-400 text-sm">
                  <Link href="/login" className="text-blue-600 hover:underline font-medium">
                    Sign in
                  </Link>{' '}
                  to leave a comment.
                </p>
              </div>
            )}

            {/* Comment List */}
            {comments.length === 0 ? (
              <p className="text-gray-400 dark:text-gray-500 text-sm text-center py-8">
                No comments yet. Be the first to share your thoughts.
              </p>
            ) : (
              <div className="space-y-6">
                {comments.map((comment) => (
                  <div key={comment.id} className="flex gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <UserLink
                          userId={comment.author?.id}
                          displayName={comment.author?.displayName || 'Anonymous'}
                          avatarUrl={comment.author?.avatarUrl || comment.author?.avatar}
                          avatarSize="md"
                          nameClassName="font-semibold text-sm text-gray-900 dark:text-gray-100"
                        />
                        <span className="text-xs text-gray-400 dark:text-gray-500">
                          {format(new Date(comment.createdAt), 'MMM d, yyyy')}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-gray-700 dark:text-gray-300 leading-relaxed pl-10">
                        {comment.body}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Sidebar */}
        <aside className="mt-12 lg:mt-0 lg:w-80 lg:flex-shrink-0">
          {/* Author Bio Card */}
          <div className="bg-white dark:bg-night-800 rounded-xl border border-gray-200 dark:border-night-600 shadow-sm p-6 mb-6">
            <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-4">
              About the Author
            </h3>
            <div className="flex items-center gap-3 mb-3">
              <UserLink
                userId={article.author?.id}
                displayName={article.author?.displayName || 'Unknown Author'}
                avatarUrl={article.author?.avatarUrl || article.author?.avatar}
                avatarSize="lg"
                nameClassName="font-semibold text-gray-900 dark:text-gray-100"
              />
            </div>
            {article.author?.bio ? (
              <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{article.author.bio}</p>
            ) : (
              <p className="text-sm text-gray-400 dark:text-gray-500">
                A member of the DiaperDad community.
              </p>
            )}
          </div>

          {/* Related Articles */}
          {relatedArticles.length > 0 && (
            <div className="bg-white dark:bg-night-800 rounded-xl border border-gray-200 dark:border-night-600 shadow-sm p-6">
              <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-4">
                Related Articles
              </h3>
              <div className="space-y-4">
                {relatedArticles.map((related) => (
                  <Link
                    key={related.id}
                    href={`/articles/${related.id}`}
                    className="block group"
                  >
                    <div className="flex gap-3">
                      <div className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0">
                        {related.coverImageUrl ? (
                          <img
                            src={related.coverImageUrl}
                            alt={related.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-blue-400 to-indigo-500" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 group-hover:text-blue-600 transition-colors line-clamp-2">
                          {related.title}
                        </h4>
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          {format(new Date(related.publishedAt), 'MMM d, yyyy')}
                        </p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
