'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { FiArrowLeft, FiCheck } from 'react-icons/fi';
import { format } from 'date-fns';
import api from '@/lib/api';
import { useAuthContext } from '@/context/AuthContext';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

/* ── Types ──────────────────────────────────────────────────────── */

interface FeatureRequest {
  id: string;
  userId: string;
  userDisplayName: string;
  content: string;
  isRead: boolean;
  createdAt: string;
}

/* ── Page ───────────────────────────────────────────────────────── */

export default function FeatureRequestDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const { user, isAuthenticated, isLoading: authLoading } = useAuthContext();

  const [fr, setFr] = useState<FeatureRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [marking, setMarking] = useState(false);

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
    if (!isAuthenticated || user?.role !== 'admin' || !id) return;

    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get<{
          data: { featureRequest: FeatureRequest };
        }>(`/admin/feature-requests/${id}`);
        setFr(res.data?.data?.featureRequest ?? null);
      } catch {
        setError('Failed to load feature request.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [isAuthenticated, user, id]);

  /* ── Mark as read ───────────────────────────────────────────────── */

  const handleMarkAsRead = async () => {
    if (!fr) return;
    setMarking(true);
    try {
      await api.patch(`/admin/feature-requests/${fr.id}/mark-read`);
      router.push('/admin/feature-requests');
    } catch {
      setError('Failed to mark as read. Please try again.');
      setMarking(false);
    }
  };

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
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="mb-6">
        <Link
          href="/admin/feature-requests"
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition-colors mb-4"
        >
          <FiArrowLeft size={14} />
          Back to Feature Requests
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
          Feature Request
        </h1>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <LoadingSpinner size="lg" />
        </div>
      ) : error && !fr ? (
        <div className="text-center py-16">
          <p className="text-sm text-red-500 dark:text-red-400 mb-4">{error}</p>
          <Button variant="secondary" size="sm" onClick={() => window.location.reload()}>
            Retry
          </Button>
        </div>
      ) : fr ? (
        <>
          {error && (
            <div className="mb-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 px-4 py-3">
              <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
            </div>
          )}

          <Card className="p-6">
            {/* Meta */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6 pb-4 border-b border-gray-100 dark:border-night-600">
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Submitted by</p>
                <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {fr.userDisplayName}
                </p>
              </div>
              <div className="sm:text-right">
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Submitted on</p>
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  {format(new Date(fr.createdAt), 'MMM d, yyyy h:mm a')}
                </p>
              </div>
            </div>

            {/* Full text */}
            <div className="whitespace-pre-wrap text-sm text-gray-800 dark:text-gray-200 leading-relaxed">
              {fr.content}
            </div>
          </Card>

          {/* Mark as Read button */}
          <div className="mt-6 flex justify-end">
            {fr.isRead ? (
              <span className="inline-flex items-center gap-1.5 text-sm text-gray-400 dark:text-gray-500">
                <FiCheck size={16} />
                Already marked as read
              </span>
            ) : (
              <Button
                onClick={handleMarkAsRead}
                loading={marking}
                className="bg-sage-600 hover:bg-sage-700 focus:ring-sage-300"
              >
                <FiCheck size={16} className="mr-1.5" />
                Mark as Read
              </Button>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
