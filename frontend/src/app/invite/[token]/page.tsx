'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { useAuthContext } from '@/context/AuthContext';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

interface InviteGroup {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl?: string | null;
  memberCount: number;
  visibility: string;
}

export default function InvitePage() {
  const params = useParams();
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuthContext();
  const token = params.token as string;

  const [group, setGroup] = useState<InviteGroup | null>(null);
  const [isMember, setIsMember] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState('');

  const resolveInvite = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get(`/groups/invite/${token}`);
      const data = res.data?.data || res.data;
      setGroup(data.group);
      setIsMember(data.isMember);

      // Already a member — redirect to the group
      if (data.isMember && data.group?.id) {
        router.replace(`/groups/${data.group.id}`);
      }
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 410) {
        setError('This invite link has expired.');
      } else if (status === 404) {
        setError('This invite link is invalid.');
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }, [token, router]);

  useEffect(() => {
    if (!authLoading) {
      resolveInvite();
    }
  }, [resolveInvite, authLoading]);

  const handleJoin = async () => {
    if (!group) return;
    setJoinError('');
    setJoining(true);
    try {
      await api.post(`/groups/${group.id}/join`, { inviteToken: token });
      router.push(`/groups/${group.id}`);
    } catch (err: unknown) {
      const respData = (err as { response?: { data?: { message?: string } } })?.response?.data;
      setJoinError(respData?.message || 'Failed to join group.');
    } finally {
      setJoining(false);
    }
  };

  /* Loading */
  if (loading || authLoading) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <LoadingSpinner size="lg" className="min-h-[200px]" />
      </div>
    );
  }

  /* Error */
  if (error) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white dark:bg-night-800 border border-gray-200 dark:border-night-600 rounded-xl p-8 text-center shadow-sm">
          <div className="flex justify-center mb-4">
            <div className="h-12 w-12 rounded-full bg-red-100 flex items-center justify-center">
              <svg className="h-6 w-6 text-red-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
              </svg>
            </div>
          </div>
          <h1 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-2">Invite Not Available</h1>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">{error}</p>
          <Link
            href="/groups"
            className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Browse Groups
          </Link>
        </div>
      </div>
    );
  }

  /* Not logged in */
  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white dark:bg-night-800 border border-gray-200 dark:border-night-600 rounded-xl p-8 text-center shadow-sm">
          <div className="flex justify-center mb-4">
            <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center">
              <svg className="h-6 w-6 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
              </svg>
            </div>
          </div>
          <h1 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-1">
            You&apos;re invited to join
          </h1>
          {group && (
            <p className="text-base font-semibold text-blue-600 mb-2">{group.name}</p>
          )}
          {group && (
            <p className="text-sm text-gray-500 mb-6 line-clamp-3">{group.description}</p>
          )}
          <Link
            href={`/login?redirect=/invite/${token}`}
            className="inline-flex items-center justify-center w-full px-4 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Sign in to Join
          </Link>
          <p className="mt-3 text-xs text-gray-400 dark:text-gray-500">
            Don&apos;t have an account?{' '}
            <Link href={`/signup?redirect=/invite/${token}`} className="text-blue-600 hover:text-blue-700">
              Sign up
            </Link>
          </p>
        </div>
      </div>
    );
  }

  /* Logged in, not yet a member — join button */
  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-white dark:bg-night-800 border border-gray-200 dark:border-night-600 rounded-xl p-8 text-center shadow-sm">
        <div className="flex justify-center mb-4">
          <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center">
            <svg className="h-6 w-6 text-green-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
            </svg>
          </div>
        </div>
        <h1 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-1">
          You&apos;re invited to join
        </h1>
        {group && (
          <>
            <p className="text-base font-semibold text-blue-600 mb-2">{group.name}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-2 line-clamp-3">{group.description}</p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mb-6">
              {group.memberCount.toLocaleString()} member{group.memberCount !== 1 ? 's' : ''}
            </p>
          </>
        )}

        {joinError && (
          <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 px-4 py-2 text-sm text-red-700 dark:text-red-400 mb-4">
            {joinError}
          </div>
        )}

        <Button
          variant="primary"
          size="lg"
          className="w-full"
          loading={joining}
          onClick={handleJoin}
        >
          Join Group
        </Button>
      </div>
    </div>
  );
}
