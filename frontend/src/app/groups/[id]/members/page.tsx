'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { useAuthContext } from '@/context/AuthContext';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import UserLink from '@/components/ui/UserLink';
import Card from '@/components/ui/Card';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Modal from '@/components/ui/Modal';
import SearchBar from '@/components/ui/SearchBar';

/* ── Types ───────────────────────────────────────────────────── */

interface MemberUser {
  id: string;
  displayName: string;
  avatarUrl?: string | null;
  dadType?: string | null;
  city?: string | null;
}

interface Membership {
  id: string;
  userId: string;
  role: string;
  joinedAt: string;
  user: MemberUser;
}

/* ── Page Component ──────────────────────────────────────────── */

export default function GroupMembersPage() {
  const params = useParams();
  const router = useRouter();
  const { user, isAuthenticated } = useAuthContext();
  const groupId = params.id as string;

  const [members, setMembers] = useState<Membership[]>([]);
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  /* Remove confirmation state */
  const [removingMember, setRemovingMember] = useState<Membership | null>(null);
  const [removeLoading, setRemoveLoading] = useState(false);
  const [removeError, setRemoveError] = useState('');

  /* Admin toggle state */
  const [togglingAdminId, setTogglingAdminId] = useState<string | null>(null);
  const [adminError, setAdminError] = useState('');

  const isCurrentUserOwner = !!user && !!ownerId && user.id === ownerId;

  /* Fetch members */
  const fetchMembers = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get(`/groups/${groupId}/members`);
      const data = res.data?.data || res.data;
      setMembers(Array.isArray(data?.members) ? data.members : Array.isArray(data) ? data : []);
      setOwnerId(data?.ownerId || null);
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 403) {
        setError('You do not have permission to view this page.');
      } else if (status === 404) {
        setError('Group not found.');
      } else {
        setError('Failed to load members.');
      }
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchMembers();
    } else {
      setError('You must be logged in to view this page.');
      setLoading(false);
    }
  }, [fetchMembers, isAuthenticated]);

  /* Client-side search filter + owner-first + alphabetical sort */
  const filteredMembers = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    const filtered = term
      ? members.filter((m) => m.user.displayName.toLowerCase().includes(term))
      : members;

    return [...filtered].sort((a, b) => {
      const aIsOwner = a.user.id === ownerId;
      const bIsOwner = b.user.id === ownerId;
      if (aIsOwner && !bIsOwner) return -1;
      if (!aIsOwner && bIsOwner) return 1;
      return a.user.displayName.localeCompare(b.user.displayName, undefined, { sensitivity: 'base' });
    });
  }, [members, searchTerm, ownerId]);

  /* Handle search */
  const handleSearch = useCallback((value: string) => {
    setSearchTerm(value);
  }, []);

  /* Remove member */
  const handleRemoveConfirm = async () => {
    if (!removingMember) return;
    setRemoveError('');
    setRemoveLoading(true);
    try {
      await api.delete(`/groups/${groupId}/members/${removingMember.user.id}`);
      setMembers((prev) => prev.filter((m) => m.id !== removingMember.id));
      setRemovingMember(null);
    } catch (err: unknown) {
      let message = 'Failed to remove member.';
      const respData = (err as { response?: { data?: { message?: string } } })?.response?.data;
      if (respData?.message) message = respData.message;
      setRemoveError(message);
    } finally {
      setRemoveLoading(false);
    }
  };

  /* Toggle admin role (owner-only) */
  const handleToggleAdmin = async (member: Membership) => {
    const grant = member.role !== 'ADMIN';
    setTogglingAdminId(member.user.id);
    setAdminError('');
    try {
      if (grant) {
        await api.patch(`/groups/${groupId}/members/${member.user.id}/admin`);
      } else {
        await api.delete(`/groups/${groupId}/members/${member.user.id}/admin`);
      }
      setMembers((prev) =>
        prev.map((m) =>
          m.id === member.id ? { ...m, role: grant ? 'ADMIN' : 'MEMBER' } : m,
        ),
      );
    } catch (err: unknown) {
      let message = 'Failed to update admin role.';
      const respData = (err as { response?: { data?: { message?: string } } })?.response?.data;
      if (respData?.message) message = respData.message;
      setAdminError(message);
      setTimeout(() => setAdminError(''), 3000);
    } finally {
      setTogglingAdminId(null);
    }
  };

  /* ── Loading ──────────────────────────────────────────────── */
  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <LoadingSpinner size="lg" className="min-h-[300px]" />
      </div>
    );
  }

  /* ── Error ────────────────────────────────────────────────── */
  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 rounded-xl p-6 text-center">
          <p className="text-red-700 dark:text-red-400 font-medium">{error}</p>
          <Link
            href={`/groups/${groupId}`}
            className="mt-3 inline-block text-sm text-red-600 hover:text-red-800 underline"
          >
            Back to Group
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Back link */}
      <Link
        href={`/groups/${groupId}`}
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 mb-4 transition-colors"
      >
        <svg
          className="h-4 w-4"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
        </svg>
        Back to Group
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Manage Members</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {members.length} member{members.length !== 1 ? 's' : ''}
          </p>
        </div>
      </div>

      {/* Admin error toast */}
      {adminError && (
        <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 px-4 py-2 text-sm text-red-700 dark:text-red-400 mb-4">
          {adminError}
        </div>
      )}

      {/* Search */}
      <div className="mb-6 max-w-sm">
        <SearchBar
          value={search}
          onChange={setSearch}
          onSearch={handleSearch}
          placeholder="Search members..."
        />
      </div>

      {/* Members list */}
      {filteredMembers.length === 0 ? (
        <div className="bg-white dark:bg-night-800 border border-gray-200 dark:border-night-600 rounded-xl p-10 text-center">
          <p className="text-gray-500 dark:text-gray-400">
            {searchTerm ? 'No members match your search.' : 'No members found.'}
          </p>
        </div>
      ) : (
        <Card className="divide-y divide-gray-100 dark:divide-night-600">
          {filteredMembers.map((member) => {
            const isOwnerRow = member.user.id === ownerId;
            const isMemberAdmin = !isOwnerRow && member.role === 'ADMIN';
            return (
              <div
                key={member.id}
                className="flex items-center gap-3 px-5 py-4"
              >
                <UserLink
                  userId={member.user.id}
                  displayName={member.user.displayName}
                  avatarUrl={member.user.avatarUrl}
                  showAvatar={true}
                  avatarSize="md"
                  nameClassName="text-sm font-medium text-gray-900 dark:text-gray-100 truncate"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    {isOwnerRow && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                        Owner
                      </span>
                    )}
                    {isMemberAdmin && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 dark:bg-night-700 text-gray-600 dark:text-gray-400">
                        Admin
                      </span>
                    )}
                  </div>
                  {member.user.city && (
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 truncate">{member.user.city}</p>
                  )}
                </div>
                <div className="flex-shrink-0 flex items-center gap-2">
                  {isOwnerRow ? (
                    <span className="text-xs text-gray-400 dark:text-gray-500">Cannot remove</span>
                  ) : (
                    <>
                      {/* Admin toggle — owner only */}
                      {isCurrentUserOwner && (
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={togglingAdminId === member.user.id}
                          onClick={() => handleToggleAdmin(member)}
                        >
                          {togglingAdminId === member.user.id
                            ? 'Updating...'
                            : isMemberAdmin
                              ? 'Remove admin'
                              : 'Make admin'}
                        </Button>
                      )}
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => {
                          setRemoveError('');
                          setRemovingMember(member);
                        }}
                      >
                        Remove
                      </Button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </Card>
      )}

      {/* Remove Confirmation Modal */}
      <Modal
        isOpen={!!removingMember}
        onClose={() => !removeLoading && setRemovingMember(null)}
        title="Remove Member"
        size="sm"
      >
        <div>
          {removeError && (
            <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 px-4 py-2 text-sm text-red-700 dark:text-red-400 mb-4">
              {removeError}
            </div>
          )}
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Remove <span className="font-semibold text-gray-900 dark:text-gray-100">{removingMember?.user.displayName}</span> from
            this group?
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            They will lose access to group posts and discussions.
          </p>
          <div className="flex items-center justify-end gap-3 mt-6">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setRemovingMember(null)}
              disabled={removeLoading}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              loading={removeLoading}
              onClick={handleRemoveConfirm}
            >
              Remove
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
