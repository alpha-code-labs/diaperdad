'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { FiFlag, FiArrowLeft } from 'react-icons/fi';
import api from '@/lib/api';
import { useAuthContext } from '@/context/AuthContext';
import Tabs from '@/components/ui/Tabs';
import Pagination from '@/components/ui/Pagination';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Button from '@/components/ui/Button';
import ReportItem, {
  type Report,
  type ReportStatus,
} from '@/components/admin/ReportItem';
import Link from 'next/link';

/* ── Types ──────────────────────────────────────────────────────── */

interface ReportsResponse {
  reports: Report[];
  total: number;
  page: number;
  totalPages: number;
}

/* ── Constants ──────────────────────────────────────────────────── */

const STATUS_TABS = [
  { label: 'All', value: 'ALL' },
  { label: 'Pending', value: 'PENDING' },
  { label: 'Reviewed', value: 'REVIEWED' },
  { label: 'Resolved', value: 'RESOLVED' },
  { label: 'Dismissed', value: 'DISMISSED' },
];

const PAGE_SIZE = 15;

/* ── Page ───────────────────────────────────────────────────────── */

export default function AdminReportsPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuthContext();

  const [activeTab, setActiveTab] = useState('ALL');
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  /* ── Auth guard (ADMIN or MODERATOR) ─────────────────────────── */

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
      return;
    }
    if (
      !authLoading &&
      isAuthenticated &&
      user?.role !== 'admin' &&
      user?.role !== 'moderator'
    ) {
      router.push('/dashboard');
    }
  }, [authLoading, isAuthenticated, user, router]);

  /* ── Fetch reports ───────────────────────────────────────────── */

  const fetchReports = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number> = {
        page,
        limit: PAGE_SIZE,
      };
      if (activeTab !== 'ALL') {
        params.status = activeTab;
      }

      const res = await api.get<{ data: ReportsResponse }>(
        '/moderation/reports',
        { params }
      );
      const data = res.data?.data ?? res.data;
      setReports(
        data?.reports ?? (Array.isArray(data) ? data : [])
      );
      setTotalPages(data?.totalPages ?? 1);
    } catch {
      setError('Failed to load reports.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, page, activeTab]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  /* ── Tab change resets page ──────────────────────────────────── */

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setPage(1);
  };

  /* ── Report status change ────────────────────────────────────── */

  const handleStatusChange = (id: string, newStatus: ReportStatus) => {
    setReports((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: newStatus } : r))
    );
  };

  /* ── Auth / loading gate ─────────────────────────────────────── */

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (
    !isAuthenticated ||
    (user?.role !== 'admin' && user?.role !== 'moderator')
  ) {
    return null;
  }

  /* ── Render ──────────────────────────────────────────────────── */

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="mb-6">
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition-colors mb-4"
        >
          <FiArrowLeft size={14} />
          Back to Admin
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Manage Reports</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Review and take action on user-submitted reports.
        </p>
      </div>

      {/* Status Filter Tabs */}
      <Tabs tabs={STATUS_TABS} activeTab={activeTab} onChange={handleTabChange} />

      {/* Content */}
      <div className="mt-6">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <LoadingSpinner size="lg" />
          </div>
        ) : error ? (
          <div className="text-center py-16">
            <p className="text-sm text-red-500 dark:text-red-400 mb-4">{error}</p>
            <Button variant="secondary" size="sm" onClick={fetchReports}>
              Retry
            </Button>
          </div>
        ) : reports.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="flex items-center justify-center h-16 w-16 rounded-full bg-gray-100 dark:bg-night-700 mb-4">
              <FiFlag size={28} className="text-gray-400 dark:text-gray-500" />
            </div>
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-1">
              No reports found
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {activeTab === 'ALL'
                ? 'There are currently no reports.'
                : `No reports with status "${activeTab.toLowerCase()}".`}
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {reports.map((report) => (
                <ReportItem
                  key={report.id}
                  report={report}
                  onStatusChange={handleStatusChange}
                />
              ))}
            </div>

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
