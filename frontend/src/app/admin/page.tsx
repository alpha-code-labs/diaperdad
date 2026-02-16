'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  FiUsers,
  FiCalendar,
  FiUserCheck,
  FiArrowRight,
  FiTool,
  FiBarChart2,
  FiBookOpen,
  FiStar,
  FiActivity,
  FiShoppingBag,
  FiFlag,
} from 'react-icons/fi';
import api from '@/lib/api';
import { useAuthContext } from '@/context/AuthContext';
import Card from '@/components/ui/Card';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

/* ── Types ──────────────────────────────────────────────────────── */

interface DashboardMetrics {
  totalUsers: number;
  totalGroups: number;
  activeGroups30d: number;
  totalArticles: number;
  upcomingEvents: number;
  reviews30d: number;
}

/* ── Stat Card ──────────────────────────────────────────────────── */

interface StatCardProps {
  label: string;
  value: number;
  icon: React.ReactNode;
  color: string;
}

function StatCard({ label, value, icon, color }: StatCardProps) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{label}</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-1">
            {value.toLocaleString()}
          </p>
        </div>
        <div
          className={`flex items-center justify-center h-12 w-12 rounded-xl ${color}`}
        >
          {icon}
        </div>
      </div>
    </Card>
  );
}

/* ── Quick Link ─────────────────────────────────────────────────── */

interface QuickLinkProps {
  href?: string;
  label: string;
  description: string;
  icon: React.ReactNode;
  disabled?: boolean;
}

function QuickLink({ href, label, description, icon, disabled }: QuickLinkProps) {
  const content = (
    <Card hover={!disabled} className={`p-4 flex items-center gap-4 h-full ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}>
      <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-gray-100 dark:bg-night-700 text-gray-600 dark:text-gray-400 flex-shrink-0">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{label}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{description}</p>
      </div>
      <FiArrowRight size={16} className="text-gray-400 dark:text-gray-500 flex-shrink-0" />
    </Card>
  );

  if (disabled || !href) {
    return <div>{content}</div>;
  }

  return <Link href={href}>{content}</Link>;
}

/* ── Page ───────────────────────────────────────────────────────── */

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuthContext();

  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /* ── Auth guard ──────────────────────────────────────────────── */

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
      return;
    }
    if (!authLoading && isAuthenticated && user?.role !== 'admin') {
      router.push('/dashboard');
    }
  }, [authLoading, isAuthenticated, user, router]);

  /* ── Fetch data ──────────────────────────────────────────────── */

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'admin') return;

    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const metricsRes = await api.get<{ data: { metrics: DashboardMetrics } }>('/admin/dashboard/metrics');

        const metricsData = metricsRes.data?.data?.metrics ?? metricsRes.data?.data ?? metricsRes.data;
        setMetrics({
          totalUsers: metricsData?.totalUsers ?? 0,
          totalGroups: metricsData?.totalGroups ?? 0,
          activeGroups30d: metricsData?.activeGroups30d ?? 0,
          totalArticles: metricsData?.totalArticles ?? 0,
          upcomingEvents: metricsData?.upcomingEvents ?? 0,
          reviews30d: metricsData?.reviews30d ?? 0,
        });
      } catch {
        setError('Failed to load admin dashboard data.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [isAuthenticated, user]);

  /* ── Auth / loading gate ─────────────────────────────────────── */

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!isAuthenticated || user?.role !== 'admin') return null;

  if (error) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center">
        <p className="text-sm text-red-500 dark:text-red-400">{error}</p>
      </div>
    );
  }

  /* ── Render ──────────────────────────────────────────────────── */

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Admin Dashboard</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Overview of the DiaperDad community.
        </p>
      </div>

      {/* Metrics Grid */}
      {metrics && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          <StatCard
            label="Total Users"
            value={metrics.totalUsers}
            icon={<FiUsers size={22} className="text-blue-600" />}
            color="bg-blue-50 dark:bg-blue-900/20"
          />
          <StatCard
            label="Total Groups"
            value={metrics.totalGroups}
            icon={<FiUserCheck size={22} className="text-violet-600" />}
            color="bg-violet-50"
          />
          <StatCard
            label="Active Groups (30d)"
            value={metrics.activeGroups30d}
            icon={<FiActivity size={22} className="text-emerald-600" />}
            color="bg-emerald-50"
          />
          <StatCard
            label="Total Articles"
            value={metrics.totalArticles}
            icon={<FiBookOpen size={22} className="text-indigo-600" />}
            color="bg-indigo-50"
          />
          <StatCard
            label="Upcoming Events"
            value={metrics.upcomingEvents}
            icon={<FiCalendar size={22} className="text-amber-600" />}
            color="bg-amber-50"
          />
          <StatCard
            label="Reviews (30d)"
            value={metrics.reviews30d}
            icon={<FiStar size={22} className="text-orange-600" />}
            color="bg-orange-50"
          />
        </div>
      )}

      {/* Quick Links */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
          Quick Links
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <QuickLink
            href="/admin/cleanup"
            label="Perform Cleanup"
            description="Browse and delete platform content"
            icon={<FiTool size={20} />}
          />
          <QuickLink
            href="/admin/reported-users"
            label="Reported Users"
            description="View aggregated user reports"
            icon={<FiFlag size={20} />}
          />
          <QuickLink
            label="Affiliate Reports"
            description="Coming soon"
            icon={<FiBarChart2 size={20} />}
            disabled
          />
          <QuickLink
            href="/admin/feature-requests"
            label="Feature Requests"
            description="View user feature submissions"
            icon={<FiShoppingBag size={20} />}
          />
        </div>
      </div>
    </div>
  );
}
