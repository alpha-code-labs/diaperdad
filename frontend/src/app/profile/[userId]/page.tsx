'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  FiMapPin,
  FiCalendar,
  FiStar,
  FiLock,
  FiShield,
  FiUsers,
  FiEdit,
  FiThumbsUp,
  FiZap,
  FiAward,
  FiTrendingUp,
  FiTarget,
  FiFlag,
} from 'react-icons/fi';
import api from '@/lib/api';
import { type DadType, useAuthContext } from '@/context/AuthContext';
import Modal from '@/components/ui/Modal';
import { formatDate } from '@/lib/utils';
import Avatar from '@/components/ui/Avatar';
import Badge from '@/components/ui/Badge';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

/* ── Types ──────────────────────────────────────────────────────── */

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, '') || 'http://localhost:4000';

interface UserProfile {
  id: string;
  displayName: string;
  avatarUrl?: string;
  avatarType?: string;
  avatarSvgKey?: string;
  bio?: string;
  city?: string;
  dadType?: DadType;
  role?: string;
  createdAt?: string;
  isProfilePublic?: boolean;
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

/* ── Report reasons ────────────────────────────────────────────── */

const REPORT_REASONS = [
  { value: '', label: 'Select a reason...' },
  { value: 'Inappropriate or offensive content', label: 'Inappropriate or offensive content' },
  { value: 'Harassment or bullying', label: 'Harassment or bullying' },
  { value: 'Spam or self-promotion', label: 'Spam or self-promotion' },
  { value: 'Fake or misleading profile', label: 'Fake or misleading profile' },
  { value: 'Harmful parenting advice', label: 'Harmful parenting advice' },
  { value: 'Sharing private information', label: 'Sharing private information' },
  { value: 'Other', label: 'Other' },
] as const;

/* ── Avatar resolver ────────────────────────────────────────────── */

function resolveAvatar(profile: UserProfile): string | undefined {
  const { avatarType, avatarUrl, avatarSvgKey } = profile;
  switch (avatarType) {
    case 'UPLOAD':
      return avatarUrl ? `${API_BASE}${avatarUrl}` : undefined;
    case 'SVG':
      return avatarSvgKey ? `/avatars/${avatarSvgKey}.svg` : undefined;
    case 'GOOGLE':
      return avatarUrl || undefined;
    case 'INITIAL':
      return undefined;
    default:
      return avatarUrl || undefined;
  }
}

/* ── Page ───────────────────────────────────────────────────────── */

export default function PublicProfilePage() {
  const params = useParams();
  const userId = params.userId as string;

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Stats data
  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  // Auth (for report feature)
  const { user: currentUser, isAuthenticated } = useAuthContext();

  // Report modal state
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportSuccess, setReportSuccess] = useState(false);

  /* ── Fetch profile ───────────────────────────────────────────── */

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get<{ data: { user: UserProfile } | UserProfile }>(`/users/${userId}`);
        const data = res.data?.data;
        const user = (data && 'user' in data ? data.user : data) as UserProfile;
        setProfile(user);
      } catch {
        setError('User not found or failed to load profile.');
      } finally {
        setLoading(false);
      }
    };

    if (userId) fetchProfile();
  }, [userId]);

  /* ── Fetch stats ──────────────────────────────────────────────── */

  useEffect(() => {
    if (!profile || profile.isProfilePublic === false) {
      setStatsLoading(false);
      return;
    }

    const fetchStats = async () => {
      setStatsLoading(true);
      try {
        const res = await api.get<{ data: ProfileStats }>(`/users/${userId}/stats`);
        setStats(res.data?.data ?? null);
      } catch {
        // Stats are supplementary — silently fail
      } finally {
        setStatsLoading(false);
      }
    };

    fetchStats();
  }, [profile, userId]);

  /* ── Report handlers ────────────────────────────────────────── */

  const handleReportSubmit = async () => {
    if (!reportReason) {
      setReportError('Please select a reason.');
      return;
    }

    let fullReason = reportReason;
    if (reportDetails.trim()) {
      fullReason += ` — Additional details: ${reportDetails.trim()}`;
    }

    setReportSubmitting(true);
    setReportError(null);

    try {
      await api.post('/moderation/reports', {
        targetUserId: userId,
        reason: fullReason,
      });
      setReportSuccess(true);
      setReportModalOpen(false);
      setReportReason('');
      setReportDetails('');
    } catch (err: unknown) {
      let message = 'Failed to submit report. Please try again.';
      if (err && typeof err === 'object' && 'response' in err) {
        const resp = (err as { response?: { data?: { message?: string } } }).response;
        if (resp?.data?.message) message = resp.data.message;
      }
      setReportError(message);
    } finally {
      setReportSubmitting(false);
    }
  };

  const handleReportModalClose = () => {
    if (!reportSubmitting) {
      setReportModalOpen(false);
      setReportError(null);
    }
  };

  /* ── Loading / Error states ──────────────────────────────────── */

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-sm text-red-500 dark:text-red-400 mb-4">
          {error || 'User not found.'}
        </p>
        <Link href="/">
          <Button variant="secondary">Back to Home</Button>
        </Link>
      </div>
    );
  }

  const avatarSrc = resolveAvatar(profile);

  /* ── Private profile ─────────────────────────────────────────── */

  if (profile.isProfilePublic === false) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        {/* Report success banner */}
        {reportSuccess && (
          <div className="mb-6 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/30 px-4 py-3 text-left">
            <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
              Report submitted successfully. Our moderation team will review it.
            </p>
          </div>
        )}

        <Card className="p-8 sm:p-12">
          <div className="flex flex-col items-center gap-4">
            <Avatar src={avatarSrc} name={profile.displayName} size="xl" />
            <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">
              {profile.displayName}
            </h1>
            <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
              <FiLock size={18} />
              <p className="text-sm">
                This user has chosen to keep their profile private.
              </p>
            </div>

            {/* Report button */}
            {isAuthenticated && currentUser?.id !== userId && !reportSuccess && (
              <button
                onClick={() => setReportModalOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs text-gray-400 dark:text-gray-500 hover:text-red-500 dark:hover:text-red-400 transition-colors duration-150"
                title={`Report ${profile.displayName}`}
              >
                <FiFlag size={14} />
                Report
              </button>
            )}

            <Link href="/" className="mt-4">
              <Button variant="secondary" size="sm">Back to Home</Button>
            </Link>
          </div>
        </Card>

        {/* Report User Modal */}
        <Modal
          isOpen={reportModalOpen}
          onClose={handleReportModalClose}
          title={`Report ${profile.displayName}`}
          size="sm"
        >
          <div className="space-y-4 text-left">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Help us keep the community safe. Reports are confidential and reviewed by our moderation team.
            </p>

            {reportError && (
              <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 px-4 py-3">
                <p className="text-sm font-medium text-red-700 dark:text-red-400">{reportError}</p>
              </div>
            )}

            <div>
              <label htmlFor="report-reason-private" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                Reason <span className="text-red-500">*</span>
              </label>
              <select
                id="report-reason-private"
                value={reportReason}
                onChange={(e) => { setReportReason(e.target.value); setReportError(null); }}
                className="block w-full rounded-lg border border-gray-300 dark:border-night-500 px-3.5 py-2.5 text-gray-900 dark:text-gray-100 text-sm bg-white dark:bg-night-800 transition-colors duration-150 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none"
              >
                {REPORT_REASONS.map((opt) => (
                  <option key={opt.value} value={opt.value} disabled={opt.value === ''}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="report-details-private" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                Additional details <span className="text-gray-400 dark:text-gray-500 font-normal">(optional)</span>
              </label>
              <textarea
                id="report-details-private"
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value.slice(0, 500))}
                placeholder="Provide any additional context..."
                rows={3}
                maxLength={500}
                className="block w-full rounded-lg border border-gray-300 dark:border-night-500 px-3.5 py-2.5 text-gray-900 dark:text-gray-100 text-sm placeholder:text-gray-400 dark:placeholder:text-gray-500 transition-colors duration-150 resize-none bg-white dark:bg-night-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none"
              />
              <p className="mt-1 text-xs text-gray-400 dark:text-gray-500 text-right">
                {reportDetails.length}/500
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button variant="secondary" size="sm" onClick={handleReportModalClose} disabled={reportSubmitting}>
                Cancel
              </Button>
              <Button variant="danger" size="sm" onClick={handleReportSubmit} loading={reportSubmitting} disabled={!reportReason}>
                Submit Report
              </Button>
            </div>
          </div>
        </Modal>
      </div>
    );
  }

  /* ── Render ──────────────────────────────────────────────────── */

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8">
      {/* Report success banner */}
      {reportSuccess && (
        <div className="mb-6 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/30 px-4 py-3">
          <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
            Report submitted successfully. Our moderation team will review it.
          </p>
        </div>
      )}

      {/* Profile Header */}
      <Card className="p-6 sm:p-8 mb-6">
        <div className="flex flex-col sm:flex-row items-start gap-6">
          {/* Avatar */}
          <Avatar
            src={avatarSrc}
            name={profile.displayName}
            size="xl"
          />

          {/* Info */}
          <div className="flex-1 min-w-0">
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
                {profile.createdAt && (
                  <span className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400">
                    <FiCalendar size={14} />
                    Member since {formatDate(profile.createdAt)}
                  </span>
                )}
              </div>
            </div>

            {profile.bio && (
              <p className="mt-4 text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                {profile.bio}
              </p>
            )}

            {/* Report button */}
            {isAuthenticated && currentUser?.id !== userId && !reportSuccess && (
              <button
                onClick={() => setReportModalOpen(true)}
                className="mt-3 inline-flex items-center gap-1.5 text-xs text-gray-400 dark:text-gray-500 hover:text-red-500 dark:hover:text-red-400 transition-colors duration-150"
                title={`Report ${profile.displayName}`}
              >
                <FiFlag size={14} />
                Report
              </button>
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
        <div className="space-y-4">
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

      {/* Report User Modal */}
      <Modal
        isOpen={reportModalOpen}
        onClose={handleReportModalClose}
        title={`Report ${profile.displayName}`}
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Help us keep the community safe. Reports are confidential and reviewed by our moderation team.
          </p>

          {reportError && (
            <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 px-4 py-3">
              <p className="text-sm font-medium text-red-700 dark:text-red-400">{reportError}</p>
            </div>
          )}

          <div>
            <label htmlFor="report-reason" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Reason <span className="text-red-500">*</span>
            </label>
            <select
              id="report-reason"
              value={reportReason}
              onChange={(e) => { setReportReason(e.target.value); setReportError(null); }}
              className="block w-full rounded-lg border border-gray-300 dark:border-night-500 px-3.5 py-2.5 text-gray-900 dark:text-gray-100 text-sm bg-white dark:bg-night-800 transition-colors duration-150 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none"
            >
              {REPORT_REASONS.map((opt) => (
                <option key={opt.value} value={opt.value} disabled={opt.value === ''}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="report-details" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Additional details <span className="text-gray-400 dark:text-gray-500 font-normal">(optional)</span>
            </label>
            <textarea
              id="report-details"
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value.slice(0, 500))}
              placeholder="Provide any additional context..."
              rows={3}
              maxLength={500}
              className="block w-full rounded-lg border border-gray-300 dark:border-night-500 px-3.5 py-2.5 text-gray-900 dark:text-gray-100 text-sm placeholder:text-gray-400 dark:placeholder:text-gray-500 transition-colors duration-150 resize-none bg-white dark:bg-night-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none"
            />
            <p className="mt-1 text-xs text-gray-400 dark:text-gray-500 text-right">
              {reportDetails.length}/500
            </p>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="secondary" size="sm" onClick={handleReportModalClose} disabled={reportSubmitting}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={handleReportSubmit} loading={reportSubmitting} disabled={!reportReason}>
              Submit Report
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
