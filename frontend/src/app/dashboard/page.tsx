'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthContext } from '@/context/AuthContext';
import api from '@/lib/api';
import Card from '@/components/ui/Card';
import FeedCard, { FeedItem } from '@/components/feed/FeedCard';

/* ────────────────────────────────────────────────────────────────────────────
   Types (sidebar data from /users/me/dashboard-feed)
   ──────────────────────────────────────────────────────────────────────────── */

interface Group {
  id: string;
  name: string;
  memberCount?: number;
  description?: string;
}

interface Event {
  id: string;
  title: string;
  date?: string;
  startDate?: string;
  location?: string;
  attendees?: number;
  _count?: { registrations?: number };
}

/* ────────────────────────────────────────────────────────────────────────────
   Helpers
   ──────────────────────────────────────────────────────────────────────────── */

function formatEventDate(dateStr: string): string {
  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

/* ────────────────────────────────────────────────────────────────────────────
   Skeleton Loaders
   ──────────────────────────────────────────────────────────────────────────── */

function SkeletonLine({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse bg-gray-100 dark:bg-night-700 rounded ${className}`} />;
}

function PostSkeleton() {
  return (
    <div className="flex items-start gap-3 py-3">
      <SkeletonLine className="h-8 w-8 rounded-full flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <SkeletonLine className="h-4 w-3/4" />
        <SkeletonLine className="h-3 w-1/2" />
      </div>
    </div>
  );
}

function CardSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: lines }).map((_, i) => (
        <PostSkeleton key={i} />
      ))}
    </div>
  );
}

function FeedSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="bg-white dark:bg-night-800 rounded-xl border border-warm-200 dark:border-night-600 shadow-card p-5 space-y-3"
        >
          <div className="flex items-center gap-2">
            <SkeletonLine className="h-5 w-20" />
            <div className="flex-1" />
            <SkeletonLine className="h-3 w-16" />
          </div>
          <div className="flex items-center gap-2">
            <SkeletonLine className="h-8 w-8 rounded-full" />
            <SkeletonLine className="h-3 w-24" />
          </div>
          <SkeletonLine className="h-5 w-4/5" />
          <SkeletonLine className="h-3 w-full" />
          <SkeletonLine className="h-3 w-2/3" />
        </div>
      ))}
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────────
   Dashboard Component
   ──────────────────────────────────────────────────────────────────────────── */

const FEED_LIMIT = 15;

export default function DashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuthContext();

  /* Feed state */
  const [feedItems, setFeedItems] = useState<FeedItem[]>([]);
  const [feedPage, setFeedPage] = useState(1);
  const [feedHasMore, setFeedHasMore] = useState(true);
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [errorFeed, setErrorFeed] = useState('');

  /* Sidebar state (from dashboard-feed endpoint) */
  const [groups, setGroups] = useState<Group[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [loadingGroups, setLoadingGroups] = useState(true);
  const [loadingEvents, setLoadingEvents] = useState(true);

  // Protected route guard
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  // Onboarding guard — new users (no dadType) must complete onboarding first
  useEffect(() => {
    if (!authLoading && isAuthenticated && user && !user.dadType) {
      router.replace('/onboarding');
    }
  }, [authLoading, isAuthenticated, user, router]);

  /* Fetch unified feed */
  const fetchFeed = useCallback(async () => {
    try {
      const res = await api.get('/feed', {
        params: { page: 1, limit: FEED_LIMIT },
      });
      const data = res.data?.data || res.data || {};
      const items = Array.isArray(data.items) ? data.items : [];
      setFeedItems(items);
      setFeedHasMore(data.meta?.hasNextPage ?? false);
      setFeedPage(1);
    } catch {
      setErrorFeed('Could not load activity feed.');
    } finally {
      setLoadingFeed(false);
    }
  }, []);

  /* Fetch sidebar data (groups + events) */
  const fetchDashboardFeed = useCallback(async () => {
    try {
      const res = await api.get('/users/me/dashboard-feed');
      const feed = res.data?.data || res.data || {};
      setGroups(Array.isArray(feed.groups) ? feed.groups : []);
      setEvents(Array.isArray(feed.events) ? feed.events : []);
    } catch {
      setGroups([]);
      setEvents([]);
    } finally {
      setLoadingGroups(false);
      setLoadingEvents(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      Promise.allSettled([fetchFeed(), fetchDashboardFeed()]);
    }
  }, [isAuthenticated, fetchFeed, fetchDashboardFeed]);

  /* Load more feed items */
  const loadMoreFeed = async () => {
    if (loadingMore || !feedHasMore) return;
    setLoadingMore(true);
    try {
      const nextPage = feedPage + 1;
      const res = await api.get('/feed', {
        params: { page: nextPage, limit: FEED_LIMIT },
      });
      const data = res.data?.data || res.data || {};
      const newItems = Array.isArray(data.items) ? data.items : [];
      setFeedItems((prev) => [...prev, ...newItems]);
      setFeedHasMore(data.meta?.hasNextPage ?? false);
      setFeedPage(nextPage);
    } catch {
      // Silently fail — user can retry
    } finally {
      setLoadingMore(false);
    }
  };

  // Auth loading state
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-warm-50 dark:bg-night-900">
        <div className="animate-spin h-8 w-8 border-4 border-dad-600 dark:border-violet-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="min-h-screen bg-warm-50 dark:bg-night-900">
      {/* Header */}
      <div className="bg-gradient-to-r from-dad-700 via-dad-800 to-dad-900 dark:from-violet-800 dark:via-violet-900 dark:to-night-950 text-white">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <h1 className="text-2xl md:text-3xl font-heading font-bold">
            {greeting()}, {user?.displayName || 'Dad'}!
          </h1>
          <p className="text-dad-200 dark:text-violet-200 mt-1">
            Here is what is happening in your community today.{' '}
            <Link href="/guidelines" className="text-white/80 underline underline-offset-2 hover:text-white transition-colors">
              Read guidelines
            </Link>
          </p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="max-w-7xl mx-auto px-6 -mt-4">
        <div className="flex flex-wrap gap-3">
          <Link
            href="/forums"
            className="inline-flex items-center gap-2 bg-white dark:bg-night-800 text-dad-700 dark:text-violet-300 font-medium text-sm px-5 py-2.5 rounded-lg shadow-card hover:shadow-card-hover transition-all duration-200 hover:-translate-y-0.5 border border-gray-100 dark:border-night-600"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 8.511c.884.284 1.5 1.128 1.5 2.097v4.286c0 1.136-.847 2.1-1.98 2.193-.34.027-.68.052-1.02.072v3.091l-3-3c-1.354 0-2.694-.055-4.02-.163a2.115 2.115 0 01-.825-.242m9.345-8.334a2.126 2.126 0 00-.476-.095 48.64 48.64 0 00-8.048 0c-1.131.094-1.976 1.057-1.976 2.192v4.286c0 .837.46 1.58 1.155 1.951m9.345-8.334V6.637c0-1.621-1.152-3.026-2.76-3.235A48.455 48.455 0 0011.25 3c-2.115 0-4.198.137-6.24.402-1.608.209-2.76 1.614-2.76 3.235v6.226c0 1.621 1.152 3.026 2.76 3.235.577.075 1.157.14 1.74.194V21l4.155-4.155" />
            </svg>
            Browse Forums
          </Link>
          <Link
            href="/groups"
            className="inline-flex items-center gap-2 bg-white dark:bg-night-800 text-dad-700 dark:text-violet-300 font-medium text-sm px-5 py-2.5 rounded-lg shadow-card hover:shadow-card-hover transition-all duration-200 hover:-translate-y-0.5 border border-gray-100 dark:border-night-600"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
            </svg>
            Browse Groups
          </Link>
          <Link
            href="/product-reviews"
            className="inline-flex items-center gap-2 bg-white dark:bg-night-800 text-dad-700 dark:text-violet-300 font-medium text-sm px-5 py-2.5 rounded-lg shadow-card hover:shadow-card-hover transition-all duration-200 hover:-translate-y-0.5 border border-gray-100 dark:border-night-600"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
            </svg>
            Review Products
          </Link>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* ── LEFT COLUMN: Unified Activity Feed ─────────────────── */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-lg font-heading font-semibold text-gray-900 dark:text-gray-100">
              Community Feed
            </h2>

            {loadingFeed ? (
              <FeedSkeleton />
            ) : errorFeed ? (
              <Card className="p-5">
                <p className="text-sm text-gray-400 py-2">{errorFeed}</p>
                <button
                  onClick={() => {
                    setLoadingFeed(true);
                    setErrorFeed('');
                    fetchFeed();
                  }}
                  className="mt-2 text-sm font-medium text-dad-600 dark:text-violet-400 hover:text-dad-800 dark:hover:text-violet-300 transition-colors"
                >
                  Try again
                </button>
              </Card>
            ) : feedItems.length === 0 ? (
              <Card className="p-8 text-center">
                <div className="h-12 w-12 mx-auto rounded-full bg-warm-100 dark:bg-night-700 flex items-center justify-center mb-3">
                  <svg className="h-6 w-6 text-gray-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
                  </svg>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">No activity yet</p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                  Be the first to post, review a product, or join an event!
                </p>
                <Link
                  href="/forums/new"
                  className="inline-block mt-4 px-4 py-2 text-sm font-medium text-white bg-dad-600 dark:bg-violet-600 rounded-lg hover:bg-dad-700 dark:hover:bg-violet-700 transition-colors"
                >
                  Start a Discussion
                </Link>
              </Card>
            ) : (
              <>
                <div className="space-y-4">
                  {feedItems.map((item) => (
                    <FeedCard
                      key={`${item.type}-${item.id}`}
                      item={item}
                    />
                  ))}
                </div>

                {/* Load More */}
                {feedHasMore && (
                  <div className="text-center pt-2">
                    <button
                      onClick={loadMoreFeed}
                      disabled={loadingMore}
                      className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium text-dad-700 dark:text-violet-300 bg-white dark:bg-night-800 border border-dad-200 dark:border-violet-500/30 rounded-lg shadow-card hover:shadow-card-hover hover:bg-dad-50 dark:hover:bg-night-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loadingMore ? (
                        <>
                          <div className="animate-spin h-4 w-4 border-2 border-dad-600 dark:border-violet-500 border-t-transparent rounded-full" />
                          Loading...
                        </>
                      ) : (
                        'Load more'
                      )}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* ── RIGHT COLUMN: Sidebar ──────────────────────────────── */}
          <div className="space-y-6">

            {/* Your Groups */}
            <Card className="p-5">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-warm-100 dark:border-night-600">
                <h2 className="text-lg font-heading font-semibold text-gray-900 dark:text-gray-100">
                  Your Groups
                </h2>
                <Link href="/groups" className="text-xs font-medium text-dad-600 dark:text-violet-400 hover:text-dad-800 dark:hover:text-violet-300 transition-colors">View all</Link>
              </div>

              {loadingGroups ? (
                <CardSkeleton lines={3} />
              ) : groups.length === 0 ? (
                <div className="py-3">
                  <div className="flex items-start gap-3 mb-3">
                    <div className="h-10 w-10 rounded-full bg-warm-100 dark:bg-night-700 flex items-center justify-center flex-shrink-0">
                      <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Join groups of dads who share your interests and experiences.</p>
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">From new-dad support to fitness challenges and working-dad life.</p>
                    </div>
                  </div>
                  <Link href="/groups" className="inline-flex items-center gap-1 text-sm font-medium text-dad-600 dark:text-violet-400 hover:text-dad-800 dark:hover:text-violet-300 transition-colors">
                    View all groups
                    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5l6 6m0 0l-6 6m6-6H3" /></svg>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {groups.map((group) => (
                    <Link
                      key={group.id}
                      href={`/groups/${group.id}`}
                      className="flex items-center gap-3 p-3 rounded-lg hover:bg-warm-50 dark:hover:bg-night-700 transition-colors -mx-1"
                    >
                      <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-dad-100 to-dad-200 dark:from-violet-900/30 dark:to-violet-800/30 flex items-center justify-center flex-shrink-0">
                        <svg className="h-5 w-5 text-dad-600 dark:text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
                        </svg>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                          {group.name}
                        </p>
                        {group.memberCount !== undefined && (
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {group.memberCount} members
                          </p>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </Card>

            {/* Upcoming Events */}
            <Card className="p-5">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-warm-100 dark:border-night-600">
                <h2 className="text-lg font-heading font-semibold text-gray-900 dark:text-gray-100">
                  Upcoming Events
                </h2>
                <Link href="/events" className="text-xs font-medium text-dad-600 dark:text-violet-400 hover:text-dad-800 dark:hover:text-violet-300 transition-colors">View all</Link>
              </div>

              {loadingEvents ? (
                <CardSkeleton lines={3} />
              ) : events.length === 0 ? (
                <div className="py-3">
                  <div className="flex items-start gap-3 mb-3">
                    <div className="h-10 w-10 rounded-full bg-warm-100 dark:bg-night-700 flex items-center justify-center flex-shrink-0">
                      <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Virtual meetups, support sessions, and local dad get-togethers.</p>
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">RSVP to events and connect with dads in your area.</p>
                    </div>
                  </div>
                  <Link href="/events" className="inline-flex items-center gap-1 text-sm font-medium text-dad-600 dark:text-violet-400 hover:text-dad-800 dark:hover:text-violet-300 transition-colors">
                    View all events
                    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5l6 6m0 0l-6 6m6-6H3" /></svg>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {events.map((event) => (
                    <Link
                      key={event.id}
                      href={`/events/${event.id}`}
                      className="block p-3 rounded-lg hover:bg-warm-50 dark:hover:bg-night-700 transition-colors -mx-1"
                    >
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {event.title}
                      </p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <svg className="h-3.5 w-3.5 text-gray-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {formatEventDate(event.startDate || event.date || '')}
                        </span>
                      </div>
                      {event.location && (
                        <div className="flex items-center gap-2 mt-1">
                          <svg className="h-3.5 w-3.5 text-gray-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
                          </svg>
                          <span className="text-xs text-gray-500 dark:text-gray-400">{event.location}</span>
                        </div>
                      )}
                      {(event.attendees !== undefined || event._count?.registrations !== undefined) && (
                        <div className="flex items-center gap-2 mt-1">
                          <svg className="h-3.5 w-3.5 text-gray-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                          </svg>
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            {event.attendees ?? event._count?.registrations ?? 0} attending
                          </span>
                        </div>
                      )}
                    </Link>
                  ))}
                </div>
              )}
            </Card>

          </div>

        </div>
      </div>
    </div>
  );
}
