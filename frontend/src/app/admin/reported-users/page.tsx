'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { FiArrowLeft, FiFlag, FiSearch } from 'react-icons/fi';
import { format } from 'date-fns';
import api from '@/lib/api';
import { useAuthContext } from '@/context/AuthContext';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import UserLink from '@/components/ui/UserLink';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

/* ── Types ──────────────────────────────────────────────────────── */

interface Reporter {
  id: string;
  displayName: string;
}

interface ReportedUserRow {
  reportedUser: {
    id: string;
    displayName: string;
    email: string;
  };
  reportCount: number;
  reporters: Reporter[];
  reasonCounts: Record<string, number>;
  lastReportedAt: string;
}

/* ── Page ───────────────────────────────────────────────────────── */

export default function ReportedUsersPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuthContext();

  const [rows, setRows] = useState<ReportedUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  /* ── Auth guard (ADMIN only) ──────────────────────────────────── */

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
      return;
    }
    if (!authLoading && isAuthenticated && user?.role !== 'admin') {
      router.push('/dashboard');
    }
  }, [authLoading, isAuthenticated, user, router]);

  /* ── Fetch data ────────────────────────────────────────────────── */

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'admin') return;

    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get<{ data: { reportedUsers: ReportedUserRow[] } }>(
          '/admin/reported-users',
        );
        const data = res.data?.data?.reportedUsers ?? res.data?.data ?? [];
        setRows(Array.isArray(data) ? data : []);
      } catch {
        setError('Failed to load reported users.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [isAuthenticated, user]);

  /* ── Auth / loading gate ───────────────────────────────────────── */

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!isAuthenticated || user?.role !== 'admin') return null;

  /* ── Client-side search filter ─────────────────────────────────── */

  const query = search.toLowerCase().trim();
  const filtered = query
    ? rows.filter(
        (r) =>
          r.reportedUser.displayName.toLowerCase().includes(query) ||
          r.reportedUser.email.toLowerCase().includes(query),
      )
    : rows;

  /* ── Render ────────────────────────────────────────────────────── */

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="mb-6">
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition-colors mb-4"
        >
          <FiArrowLeft size={14} />
          Back to Admin
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Reported Users</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Users grouped by number of distinct reporters. Most reported first.
        </p>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <FiSearch
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500"
        />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or email..."
          className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-gray-300 dark:border-night-500 bg-white dark:bg-night-800 text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none transition-colors"
        />
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <LoadingSpinner size="lg" />
        </div>
      ) : error ? (
        <div className="text-center py-16">
          <p className="text-sm text-red-500 dark:text-red-400 mb-4">{error}</p>
          <Button variant="secondary" size="sm" onClick={() => window.location.reload()}>
            Retry
          </Button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16">
          <div className="flex items-center justify-center h-16 w-16 rounded-full bg-gray-100 dark:bg-night-700 mb-4">
            <FiFlag size={28} className="text-gray-400 dark:text-gray-500" />
          </div>
          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-1">
            {query ? 'No matches found' : 'No reported users'}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {query
              ? 'Try a different search term.'
              : 'No users have been reported yet.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((row) => (
            <ReportedUserCard key={row.reportedUser.id} row={row} />
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Reported User Card ──────────────────────────────────────────── */

function ReportedUserCard({ row }: { row: ReportedUserRow }) {
  const [expanded, setExpanded] = useState(false);
  const maxVisible = 3;
  const hiddenCount = row.reporters.length - maxVisible;
  const visibleReporters = expanded ? row.reporters : row.reporters.slice(0, maxVisible);

  const dateStr = row.lastReportedAt
    ? format(new Date(row.lastReportedAt), 'MMM d, yyyy')
    : '—';

  return (
    <Card className="p-5">
      <div className="flex flex-col sm:flex-row sm:items-start gap-4">
        {/* Left: Reported user + email */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <UserLink
              userId={row.reportedUser.id}
              displayName={row.reportedUser.displayName}
              avatarSize="sm"
              nameClassName="text-sm font-semibold text-gray-900 dark:text-gray-100 group-hover/user:text-dad-600 dark:group-hover/user:text-violet-400 group-hover/user:underline transition-colors"
            />
            <Badge variant="warning" size="sm">
              {row.reportCount} {row.reportCount === 1 ? 'report' : 'reports'}
            </Badge>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 truncate">
            {row.reportedUser.email}
          </p>

          {/* Reasons */}
          <div className="flex flex-wrap gap-1.5 mt-3">
            {Object.entries(row.reasonCounts).map(([reason, count]) => (
              <span
                key={reason}
                className="inline-flex items-center gap-1 rounded-full bg-gray-100 dark:bg-night-700 px-2.5 py-0.5 text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {reason}
                {count > 1 && (
                  <span className="text-gray-400 dark:text-gray-500">({count})</span>
                )}
              </span>
            ))}
          </div>
        </div>

        {/* Right: Date + reporters */}
        <div className="sm:text-right flex-shrink-0 sm:min-w-[180px]">
          <p className="text-xs text-gray-500 dark:text-gray-400">Last reported</p>
          <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{dateStr}</p>

          <div className="mt-3">
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Reported by</p>
            <div className="flex flex-wrap gap-1 sm:justify-end">
              {visibleReporters.map((r) => (
                <span
                  key={r.id}
                  className="inline-block rounded-full bg-blue-50 dark:bg-blue-900/20 px-2 py-0.5 text-xs font-medium text-blue-700 dark:text-blue-400"
                >
                  {r.displayName}
                </span>
              ))}
              {!expanded && hiddenCount > 0 && (
                <button
                  onClick={() => setExpanded(true)}
                  className="inline-block rounded-full bg-gray-100 dark:bg-night-700 px-2 py-0.5 text-xs font-medium text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
                >
                  +{hiddenCount} more
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
