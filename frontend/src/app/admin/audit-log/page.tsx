'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  FiArrowLeft,
  FiList,
  FiShield,
  FiAlertTriangle,
  FiSlash,
  FiUserX,
  FiEdit,
  FiTrash2,
  FiCheckCircle,
  FiXCircle,
} from 'react-icons/fi';
import api from '@/lib/api';
import { useAuthContext } from '@/context/AuthContext';
import { formatDate } from '@/lib/utils';
import Card from '@/components/ui/Card';
import Pagination from '@/components/ui/Pagination';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Button from '@/components/ui/Button';

/* ── Types ──────────────────────────────────────────────────────── */

interface AuditLogEntry {
  id: string;
  userId: string;
  userName: string;
  action: string;
  details: string;
  createdAt: string;
}

interface AuditLogResponse {
  entries: AuditLogEntry[];
  total: number;
  page: number;
  totalPages: number;
}

/* ── Constants ──────────────────────────────────────────────────── */

const PAGE_SIZE = 20;

/* ── Action icon map ────────────────────────────────────────────── */

function getActionIcon(action: string): React.ReactNode {
  const lower = action.toLowerCase();
  if (lower.includes('role') || lower.includes('promote') || lower.includes('demote')) {
    return <FiShield size={14} className="text-blue-500" />;
  }
  if (lower.includes('warn')) {
    return <FiAlertTriangle size={14} className="text-amber-500" />;
  }
  if (lower.includes('suspend')) {
    return <FiSlash size={14} className="text-orange-500" />;
  }
  if (lower.includes('ban')) {
    return <FiUserX size={14} className="text-red-500" />;
  }
  if (lower.includes('delete') || lower.includes('remove')) {
    return <FiTrash2 size={14} className="text-red-400" />;
  }
  if (lower.includes('edit') || lower.includes('update')) {
    return <FiEdit size={14} className="text-violet-500" />;
  }
  if (lower.includes('resolve') || lower.includes('approve')) {
    return <FiCheckCircle size={14} className="text-emerald-500" />;
  }
  if (lower.includes('dismiss') || lower.includes('reject')) {
    return <FiXCircle size={14} className="text-gray-500" />;
  }
  return <FiList size={14} className="text-gray-400" />;
}

/* ── Page ───────────────────────────────────────────────────────── */

export default function AuditLogPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuthContext();

  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  /* ── Auth guard (ADMIN only) ─────────────────────────────────── */

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
      return;
    }
    if (!authLoading && isAuthenticated && user?.role !== 'admin') {
      router.push('/dashboard');
    }
  }, [authLoading, isAuthenticated, user, router]);

  /* ── Fetch audit log ─────────────────────────────────────────── */

  const fetchAuditLog = useCallback(async () => {
    if (!isAuthenticated || user?.role !== 'admin') return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<{ data: AuditLogResponse }>(
        '/moderation/audit-log',
        { params: { page, limit: PAGE_SIZE } }
      );
      const data = res.data?.data ?? res.data;
      setEntries(
        data?.entries ?? (Array.isArray(data) ? data : [])
      );
      setTotalPages(data?.totalPages ?? 1);
    } catch {
      setError('Failed to load audit log.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user, page]);

  useEffect(() => {
    fetchAuditLog();
  }, [fetchAuditLog]);

  /* ── Auth / loading gate ─────────────────────────────────────── */

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!isAuthenticated || user?.role !== 'admin') return null;

  /* ── Render ──────────────────────────────────────────────────── */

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
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Audit Log</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Track all moderation and administrative actions.
        </p>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <LoadingSpinner size="lg" />
        </div>
      ) : error ? (
        <div className="text-center py-16">
          <p className="text-sm text-red-500 dark:text-red-400 mb-4">{error}</p>
          <Button variant="secondary" size="sm" onClick={fetchAuditLog}>
            Retry
          </Button>
        </div>
      ) : entries.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16">
          <div className="flex items-center justify-center h-16 w-16 rounded-full bg-gray-100 dark:bg-night-700 mb-4">
            <FiList size={28} className="text-gray-400 dark:text-gray-500" />
          </div>
          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-1">
            No audit log entries
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Admin and moderation actions will be recorded here.
          </p>
        </div>
      ) : (
        <>
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-night-600">
                <thead className="bg-gray-50 dark:bg-night-700">
                  <tr>
                    <th
                      scope="col"
                      className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider"
                    >
                      Timestamp
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider"
                    >
                      User
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider"
                    >
                      Action
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider"
                    >
                      Details
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-night-800 divide-y divide-gray-200 dark:divide-night-600">
                  {entries.map((entry) => (
                    <tr
                      key={entry.id}
                      className="hover:bg-gray-50 dark:hover:bg-night-700 transition-colors"
                    >
                      {/* Timestamp */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          {formatDate(entry.createdAt, 'MMM d, yyyy HH:mm')}
                        </span>
                      </td>

                      {/* User */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {entry.userName}
                        </span>
                      </td>

                      {/* Action */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          {getActionIcon(entry.action)}
                          <span className="text-sm text-gray-700 dark:text-gray-300">
                            {entry.action}
                          </span>
                        </div>
                      </td>

                      {/* Details */}
                      <td className="px-4 py-3">
                        <p className="text-sm text-gray-600 dark:text-gray-400 max-w-md truncate">
                          {entry.details}
                        </p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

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
  );
}
