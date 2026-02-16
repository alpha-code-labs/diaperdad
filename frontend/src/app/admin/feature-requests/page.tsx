'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { FiArrowLeft, FiMessageSquare, FiSearch } from 'react-icons/fi';
import { format } from 'date-fns';
import api from '@/lib/api';
import { useAuthContext } from '@/context/AuthContext';
import Card from '@/components/ui/Card';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Button from '@/components/ui/Button';

/* ── Types ──────────────────────────────────────────────────────── */

interface FeatureRequestRow {
  id: string;
  userId: string;
  userDisplayName: string;
  content: string;
  createdAt: string;
}

/* ── Helpers ────────────────────────────────────────────────────── */

function truncate(text: string, wordLimit: number): string {
  const words = text.split(/\s+/);
  if (words.length <= wordLimit) return text;
  return words.slice(0, wordLimit).join(' ') + '...';
}

/* ── Page ───────────────────────────────────────────────────────── */

export default function FeatureRequestsAdminPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuthContext();

  const [rows, setRows] = useState<FeatureRequestRow[]>([]);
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
        const res = await api.get<{
          data: { featureRequests: FeatureRequestRow[] };
        }>('/admin/feature-requests');
        const data = res.data?.data?.featureRequests ?? [];
        setRows(Array.isArray(data) ? data : []);
      } catch {
        setError('Failed to load feature requests.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [isAuthenticated, user]);

  /* ── Auth / loading gate ─────────────────────────────────────── */

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!isAuthenticated || user?.role !== 'admin') return null;

  /* ── Client-side search filter ───────────────────────────────── */

  const q = search.toLowerCase().trim();
  const filtered = q
    ? rows.filter(
        (r) =>
          r.userDisplayName.toLowerCase().includes(q) ||
          r.content.toLowerCase().includes(q),
      )
    : rows;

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
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
          Product Feature Requests
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Unread feature submissions from users. Newest first.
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
          placeholder="Search by name or content..."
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
            <FiMessageSquare size={28} className="text-gray-400 dark:text-gray-500" />
          </div>
          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-1">
            {q ? 'No matches found' : 'No unread feature requests'}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {q
              ? 'Try a different search term.'
              : 'All feature requests have been read.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((row) => (
            <Link key={row.id} href={`/admin/feature-requests/${row.id}`}>
              <Card className="p-5 hover:border-dad-300 dark:hover:border-violet-500/40 transition-colors cursor-pointer">
                <div className="flex flex-col sm:flex-row sm:items-start gap-3">
                  {/* Left: User + preview */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {row.userDisplayName}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 line-clamp-2">
                      {truncate(row.content, 10)}
                    </p>
                  </div>

                  {/* Right: Date */}
                  <div className="flex-shrink-0 sm:text-right">
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {format(new Date(row.createdAt), 'MMM d, yyyy')}
                    </p>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
