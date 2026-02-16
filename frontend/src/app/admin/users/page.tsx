'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { FiUsers, FiArrowLeft } from 'react-icons/fi';
import api from '@/lib/api';
import { useAuthContext } from '@/context/AuthContext';
import Card from '@/components/ui/Card';
import SearchBar from '@/components/ui/SearchBar';
import Pagination from '@/components/ui/Pagination';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Button from '@/components/ui/Button';
import UserManagement, {
  type ManagedUser,
  type UserRole,
} from '@/components/admin/UserManagement';
import Link from 'next/link';

/* ── Types ──────────────────────────────────────────────────────── */

interface UsersResponse {
  users: ManagedUser[];
  total: number;
  page: number;
  totalPages: number;
}

/* ── Constants ──────────────────────────────────────────────────── */

const PAGE_SIZE = 20;

const ROLE_FILTER_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'All Roles' },
  { value: 'MEMBER', label: 'Member' },
  { value: 'AUTHOR', label: 'Author' },
  { value: 'MODERATOR', label: 'Moderator' },
  { value: 'ADMIN', label: 'Admin' },
];

/* ── Page ───────────────────────────────────────────────────────── */

export default function AdminUsersPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuthContext();

  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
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

  /* ── Fetch users ─────────────────────────────────────────────── */

  const fetchUsers = useCallback(async () => {
    if (!isAuthenticated || user?.role !== 'admin') return;
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number> = {
        page,
        limit: PAGE_SIZE,
      };
      if (searchQuery.trim()) {
        params.search = searchQuery.trim();
      }
      if (roleFilter) {
        params.role = roleFilter;
      }

      const res = await api.get<{ data: UsersResponse }>('/admin/users', {
        params,
      });
      const data = res.data?.data ?? res.data;
      setUsers(
        data?.users ?? (Array.isArray(data) ? data : [])
      );
      setTotalPages(data?.totalPages ?? 1);
    } catch {
      setError('Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user, page, searchQuery, roleFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  /* ── Search handler ──────────────────────────────────────────── */

  const handleSearch = (value: string) => {
    setSearchQuery(value);
    setPage(1);
  };

  /* ── Role filter change ──────────────────────────────────────── */

  const handleRoleFilterChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setRoleFilter(e.target.value);
    setPage(1);
  };

  /* ── User update handler ─────────────────────────────────────── */

  const handleUserUpdate = (userId: string, updates: Partial<ManagedUser>) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, ...updates } : u))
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

  if (!isAuthenticated || user?.role !== 'admin') return null;

  /* ── Render ──────────────────────────────────────────────────── */

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="mb-6">
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition-colors mb-4"
        >
          <FiArrowLeft size={14} />
          Back to Admin
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Manage Users</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Search, filter, and manage user accounts and roles.
        </p>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-6">
        <div className="flex-1 w-full sm:max-w-sm">
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            onSearch={handleSearch}
            placeholder="Search users by name or email..."
          />
        </div>
        <select
          value={roleFilter}
          onChange={handleRoleFilterChange}
          className="rounded-lg border border-gray-300 dark:border-night-500 bg-white dark:bg-night-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-gray-100 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none transition-colors"
          aria-label="Filter by role"
        >
          {ROLE_FILTER_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <LoadingSpinner size="lg" />
        </div>
      ) : error ? (
        <div className="text-center py-16">
          <p className="text-sm text-red-500 dark:text-red-400 mb-4">{error}</p>
          <Button variant="secondary" size="sm" onClick={fetchUsers}>
            Retry
          </Button>
        </div>
      ) : users.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16">
          <div className="flex items-center justify-center h-16 w-16 rounded-full bg-gray-100 dark:bg-night-700 mb-4">
            <FiUsers size={28} className="text-gray-400 dark:text-gray-500" />
          </div>
          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-1">
            No users found
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {searchQuery
              ? `No users match "${searchQuery}".`
              : 'No users in the system yet.'}
          </p>
        </div>
      ) : (
        <>
          <Card className="overflow-hidden">
            <UserManagement users={users} onUserUpdate={handleUserUpdate} />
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
