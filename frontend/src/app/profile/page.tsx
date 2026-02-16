'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  FiEdit2,
  FiMapPin,
  FiCalendar,
  FiBookmark,
  FiFileText,
  FiShield,
  FiUsers,
  FiEdit,
  FiStar,
  FiThumbsUp,
  FiZap,
  FiLock,
  FiAward,
  FiTrendingUp,
  FiTarget,
} from 'react-icons/fi';
import api, { type BackendPaginated, normalizePaginated } from '@/lib/api';
import { useAuthContext, type DadType } from '@/context/AuthContext';
import { formatDate, truncateText } from '@/lib/utils';
import Tabs from '@/components/ui/Tabs';
import Avatar from '@/components/ui/Avatar';
import Badge from '@/components/ui/Badge';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Pagination from '@/components/ui/Pagination';

/* ── Types ──────────────────────────────────────────────────────── */

interface UserProfile {
  id: string;
  displayName: string;
  email: string;
  avatar?: string;
  bio?: string;
  city?: string;
  dadType?: DadType;
  role: string;
  createdAt: string;
}

interface Post {
  id: string;
  title: string;
  body: string;
  categoryId?: string;
  groupId?: string;
  group?: { id: string; name: string; slug?: string };
  upvoteCount: number;
  commentCount: number;
  createdAt: string;
}

interface Bookmark {
  id: string;
  postId: string;
  post: Post;
  createdAt: string;
}

interface ProfileStats {
  statusTitle: string;
  dadPoints: number;
  totals: {
    posts: number;
    comments: number;
    reviews: number;
    upvotesReceived: number;
    groupsJoined: number;
  };
  streak: {
    current: number;
    best: number;
  };
  unlockedBadges: Array<{ key: string; label: string }>;
  pinnedBadges: Array<{ key: string; label: string }>;
  allBadges: Array<{ key: string; label: string; unlocked: boolean }>;
}

/* ── Dad type labels ────────────────────────────────────────────── */

const dadTypeLabels: Record<string, string> = {
  new_dad: 'New Dad',
  experienced_dad: 'Experienced Dad',
  single_dad: 'Single Dad',
  stay_at_home_dad: 'Stay-at-Home Dad',
  working_dad: 'Working Dad',
  expecting: 'Expecting',
};

const dadTypeBadgeVariant: Record<string, 'default' | 'success' | 'info' | 'warning'> = {
  new_dad: 'info',
  experienced_dad: 'success',
  single_dad: 'warning',
  stay_at_home_dad: 'success',
  working_dad: 'default',
  expecting: 'info',
};

/* ── Status + Badge helpers ─────────────────────────────────────── */

const STATUS_TIERS = [
  {
    key: 'Rookie',
    icon: FiTarget,
    bg: 'bg-gray-50',    iconBg: 'bg-gray-200 text-gray-500',
    text: 'text-gray-700', ring: 'ring-gray-200',
    activeBg: 'bg-gray-100', activeRing: 'ring-gray-300',
    connector: 'bg-gray-300',
    requirements: 'Starting out',
  },
  {
    key: 'Regular',
    icon: FiTrendingUp,
    bg: 'bg-blue-50',    iconBg: 'bg-blue-100 text-blue-600',
    text: 'text-blue-700', ring: 'ring-blue-200',
    activeBg: 'bg-blue-50', activeRing: 'ring-blue-300',
    connector: 'bg-blue-300',
    requirements: '100+ pts, 5+ actions',
  },
  {
    key: 'Veteran',
    icon: FiAward,
    bg: 'bg-emerald-50',  iconBg: 'bg-emerald-100 text-emerald-600',
    text: 'text-emerald-700', ring: 'ring-emerald-200',
    activeBg: 'bg-emerald-50', activeRing: 'ring-emerald-300',
    connector: 'bg-emerald-300',
    requirements: '400+ pts, 10+ content, 14d streak',
  },
  {
    key: 'Legend',
    icon: FiStar,
    bg: 'bg-amber-50',   iconBg: 'bg-amber-100 text-amber-600',
    text: 'text-amber-700', ring: 'ring-amber-200',
    activeBg: 'bg-amber-50', activeRing: 'ring-amber-300',
    connector: 'bg-amber-300',
    requirements: '1200+ pts, 25+ content, 50+ upvotes, 60d',
  },
] as const;

const STATUS_ORDER: string[] = STATUS_TIERS.map((t) => t.key);

const BADGE_CONFIG: Record<string, {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  bg: string;
  iconBg: string;
  text: string;
  ring: string;
  description: string;
}> = {
  trusted:           { icon: FiShield,    bg: 'bg-amber-50',   iconBg: 'bg-amber-100 text-amber-600',   text: 'text-amber-700',   ring: 'ring-amber-200',   description: '30+ days, 0 reports' },
  community_builder: { icon: FiUsers,     bg: 'bg-purple-50',  iconBg: 'bg-purple-100 text-purple-600', text: 'text-purple-700',  ring: 'ring-purple-200',  description: '1 group, 20+ members' },
  event_host:        { icon: FiCalendar,  bg: 'bg-blue-50',    iconBg: 'bg-blue-100 text-blue-600',     text: 'text-blue-700',    ring: 'ring-blue-200',    description: '3+ events created' },
  contributor:       { icon: FiEdit,      bg: 'bg-indigo-50',  iconBg: 'bg-indigo-100 text-indigo-600', text: 'text-indigo-700',  ring: 'ring-indigo-200',  description: '50+ posts & comments' },
  reviewer:          { icon: FiStar,      bg: 'bg-yellow-50',  iconBg: 'bg-yellow-100 text-yellow-600', text: 'text-yellow-700',  ring: 'ring-yellow-200',  description: '5+ reviews written' },
  helper:            { icon: FiThumbsUp,  bg: 'bg-emerald-50', iconBg: 'bg-emerald-100 text-emerald-600', text: 'text-emerald-700', ring: 'ring-emerald-200', description: '25+ upvotes received' },
  '7_day_streak':    { icon: FiZap,       bg: 'bg-orange-50',  iconBg: 'bg-orange-100 text-orange-600', text: 'text-orange-700',  ring: 'ring-orange-200',  description: '7-day streak' },
};

/* ── Constants ──────────────────────────────────────────────────── */

const TABS = [
  { label: 'Posts', value: 'posts' },
  { label: 'Bookmarks', value: 'bookmarks' },
];

const PAGE_SIZE = 10;

/* ── Page ───────────────────────────────────────────────────────── */

export default function ProfilePage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuthContext();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState('posts');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Stats data
  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  // Tab data
  const [posts, setPosts] = useState<Post[]>([]);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [tabLoading, setTabLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  /* ── Redirect if not authenticated ───────────────────────────── */

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  /* ── Fetch profile ───────────────────────────────────────────── */

  useEffect(() => {
    if (!isAuthenticated) return;

    const fetchProfile = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get<{ data: { user: UserProfile } }>('/auth/me');
        setProfile(res.data?.data?.user ?? res.data?.data as unknown as UserProfile);
      } catch {
        // Fall back to auth context user
        if (user) {
          setProfile({
            id: user.id,
            displayName: user.displayName,
            email: user.email,
            avatar: user.avatar,
            role: user.role,
            dadType: user.dadType,
            createdAt: user.createdAt,
          });
        } else {
          setError('Failed to load profile.');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [isAuthenticated, user]);

  /* ── Fetch stats ────────────────────────────────────────────── */

  useEffect(() => {
    if (!isAuthenticated) return;

    const fetchStats = async () => {
      setStatsLoading(true);
      try {
        const res = await api.get<{ data: ProfileStats }>('/users/me/stats');
        setStats(res.data?.data ?? null);
      } catch {
        // Silently fail — stats are supplementary
      } finally {
        setStatsLoading(false);
      }
    };

    fetchStats();
  }, [isAuthenticated]);

  /* ── Fetch tab data ──────────────────────────────────────────── */

  const fetchTabData = useCallback(async () => {
    if (!isAuthenticated || !profile) return;
    setTabLoading(true);
    try {
      if (activeTab === 'posts') {
        const res = await api.get<{ data: BackendPaginated<Post> }>(
          '/posts',
          { params: { authorId: 'me', page, limit: PAGE_SIZE } }
        );
        const { items, totalPages: pages } = normalizePaginated(res.data.data);
        setPosts(items);
        setTotalPages(pages);
      } else if (activeTab === 'bookmarks') {
        const res = await api.get<{ data: BackendPaginated<Bookmark> }>(
          '/users/me/bookmarks',
          { params: { page, limit: PAGE_SIZE } }
        );
        const { items, totalPages: pages } = normalizePaginated(res.data.data);
        setBookmarks(items);
        setTotalPages(pages);
      }
    } catch {
      // Silently fail - show empty state
    } finally {
      setTabLoading(false);
    }
  }, [isAuthenticated, profile, activeTab, page]);

  useEffect(() => {
    fetchTabData();
  }, [fetchTabData]);

  /* ── Reset page on tab change ────────────────────────────────── */

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setPage(1);
  };

  /* ── Auth loading gate ───────────────────────────────────────── */

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!isAuthenticated) return null;

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-sm text-red-500 dark:text-red-400 mb-4">{error}</p>
        <Button variant="secondary" onClick={() => window.location.reload()}>
          Retry
        </Button>
      </div>
    );
  }

  if (!profile) return null;

  /* ── Render ──────────────────────────────────────────────────── */

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8">
      {/* Profile Header */}
      <Card className="p-6 sm:p-8 mb-6">
        <div className="flex flex-col sm:flex-row items-start gap-6">
          {/* Avatar */}
          <Avatar
            src={profile.avatar}
            name={profile.displayName}
            size="xl"
          />

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {profile.displayName}
                </h1>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  {profile.dadType && (
                    <Badge variant={dadTypeBadgeVariant[profile.dadType] || 'default'}>
                      {dadTypeLabels[profile.dadType] || profile.dadType}
                    </Badge>
                  )}
                  {profile.city && (
                    <span className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400">
                      <FiMapPin size={14} />
                      {profile.city}
                    </span>
                  )}
                  <span className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400">
                    <FiCalendar size={14} />
                    Member since {profile.createdAt ? formatDate(profile.createdAt, 'MMM yyyy') : '—'}
                  </span>
                </div>
              </div>

              <Link href="/profile/settings">
                <Button variant="secondary" size="sm">
                  <FiEdit2 size={14} className="mr-1.5" />
                  Edit Profile
                </Button>
              </Link>
            </div>

            {profile.bio && (
              <p className="mt-4 text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                {profile.bio}
              </p>
            )}
          </div>
        </div>
      </Card>

      {/* Profile Upgrades */}
      {statsLoading ? (
        <div className="flex items-center justify-center py-8">
          <LoadingSpinner size="sm" />
        </div>
      ) : stats && (
        <div className="space-y-4 mb-6">
          {/* Status Progression + DadPoints */}
          <Card className="p-5">
            <div className="flex items-center justify-between mb-4">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Status</p>
              <div className="text-right">
                <span className="text-xl font-bold text-blue-600">{stats.dadPoints.toLocaleString()}</span>
                <span className="text-xs text-gray-500 dark:text-gray-400 ml-1.5">DadPoints</span>
              </div>
            </div>
            <div className="flex items-start">
              {STATUS_TIERS.map((tier, idx) => {
                const currentIdx = STATUS_ORDER.indexOf(stats.statusTitle);
                const isCurrent = tier.key === stats.statusTitle;
                const isReached = idx <= currentIdx;
                const TierIcon = tier.icon;
                return (
                  <React.Fragment key={tier.key}>
                    {idx > 0 && (
                      <div className="flex-1 flex items-center pt-4">
                        <div className={`h-0.5 w-full rounded-full ${isReached ? tier.connector : 'bg-gray-200'}`} />
                      </div>
                    )}
                    <div className={`flex flex-col items-center ${isCurrent ? 'min-w-[80px]' : 'min-w-[64px]'}`}>
                      <div
                        className={`flex items-center justify-center rounded-full ring-2 ring-inset transition-all ${
                          isCurrent
                            ? `w-9 h-9 ${tier.iconBg} ${tier.activeRing} shadow-sm`
                            : isReached
                              ? `w-8 h-8 ${tier.iconBg} ${tier.ring}`
                              : 'w-8 h-8 bg-gray-100 text-gray-300 ring-gray-200'
                        }`}
                      >
                        <TierIcon size={isCurrent ? 18 : 16} />
                      </div>
                      <p className={`text-xs font-semibold mt-1.5 text-center ${
                        isCurrent ? tier.text : isReached ? tier.text : 'text-gray-400'
                      }`}>
                        {tier.key}
                      </p>
                      <p className={`text-[10px] text-center leading-tight mt-0.5 ${
                        isCurrent ? 'text-gray-500' : 'text-gray-400'
                      }`}>
                        {tier.requirements}
                      </p>
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          </Card>

          {/* Badge Progression */}
          <Card className="p-4">
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">Badges</p>
            <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              {(stats.allBadges ?? []).map((badge) => {
                const config = BADGE_CONFIG[badge.key];
                if (!config) return null;
                const IconComponent = config.icon;
                return (
                  <div
                    key={badge.key}
                    className={`relative flex flex-col items-center rounded-xl p-3 ring-1 ring-inset transition-all ${
                      badge.unlocked
                        ? `${config.bg} ${config.ring}`
                        : 'bg-gray-50 ring-gray-200 opacity-60'
                    }`}
                  >
                    <div
                      className={`relative flex items-center justify-center w-10 h-10 rounded-full mb-2 ${
                        badge.unlocked ? config.iconBg : 'bg-gray-200 text-gray-400'
                      }`}
                    >
                      <IconComponent size={20} />
                      {!badge.unlocked && (
                        <div className="absolute -bottom-0.5 -right-0.5 flex items-center justify-center w-4 h-4 rounded-full bg-gray-400 text-white">
                          <FiLock size={10} />
                        </div>
                      )}
                    </div>
                    <p className={`text-xs font-semibold text-center leading-tight ${
                      badge.unlocked ? config.text : 'text-gray-400'
                    }`}>
                      {badge.label}
                    </p>
                    <p className="text-[10px] text-gray-400 text-center mt-0.5 leading-tight">
                      {config.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Streak + Totals */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Card className="p-4 text-center">
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.streak.current}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Day Streak</p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">Best: {stats.streak.best}</p>
            </Card>
            <Card className="p-4 text-center">
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.totals.posts}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Posts</p>
            </Card>
            <Card className="p-4 text-center">
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.totals.comments}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Comments</p>
            </Card>
            <Card className="p-4 text-center">
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.totals.upvotesReceived}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Upvotes</p>
            </Card>
          </div>
        </div>
      )}

      {/* Tabs */}
      <Tabs tabs={TABS} activeTab={activeTab} onChange={handleTabChange} />

      {/* Tab Content */}
      <div className="mt-6">
        {tabLoading ? (
          <div className="flex items-center justify-center py-16">
            <LoadingSpinner size="md" />
          </div>
        ) : (
          <>
            {/* Posts Tab */}
            {activeTab === 'posts' && (
              <>
                {posts.length === 0 ? (
                  <div className="text-center py-16">
                    <FiFileText size={32} className="mx-auto text-gray-300 dark:text-gray-600 mb-3" />
                    <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-1">
                      No posts yet
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Your posts will appear here once you start sharing.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {posts.map((post) => (
                      <Card key={post.id} hover className="p-4">
                        <Link href={`/forums/posts/${post.id}`} className="block">
                          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 hover:text-blue-600 transition-colors">
                            {post.title}
                          </h3>
                          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                            {truncateText(post.body, 120)}
                          </p>
                          <div className="flex items-center gap-4 mt-3 text-xs text-gray-400 dark:text-gray-500">
                            <span>{post.upvoteCount} upvotes</span>
                            <span>{post.commentCount} comments</span>
                            <span>{formatDate(post.createdAt)}</span>
                          </div>
                        </Link>
                      </Card>
                    ))}
                  </div>
                )}
              </>
            )}

            {/* Bookmarks Tab */}
            {activeTab === 'bookmarks' && (
              <>
                {bookmarks.length === 0 ? (
                  <div className="text-center py-16">
                    <FiBookmark size={32} className="mx-auto text-gray-300 dark:text-gray-600 mb-3" />
                    <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-1">
                      No bookmarks yet
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Posts you bookmark will be saved here for easy access.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {bookmarks.map((bookmark) => (
                      <Card key={bookmark.id} hover className="p-4">
                        <Link
                          href={
                            bookmark.post?.group
                              ? `/groups/${bookmark.post.group.id}/post/${bookmark.postId}`
                              : `/forums/post/${bookmark.postId}`
                          }
                          className="block"
                        >
                          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 hover:text-blue-600 transition-colors">
                            {bookmark.post?.title ?? 'Untitled Post'}
                          </h3>
                          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                            {truncateText(bookmark.post?.body ?? '', 120)}
                          </p>
                          <p className="text-xs text-gray-400 dark:text-gray-500 mt-3">
                            Bookmarked {bookmark.createdAt ? formatDate(bookmark.createdAt) : 'recently'}
                          </p>
                        </Link>
                      </Card>
                    ))}
                  </div>
                )}
              </>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-6">
                <Pagination
                  currentPage={page}
                  totalPages={totalPages}
                  onPageChange={setPage}
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
