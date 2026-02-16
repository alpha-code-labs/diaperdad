'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { useAuthContext } from '@/context/AuthContext';
import ChatWindow from '@/components/messages/ChatWindow';
import Avatar from '@/components/ui/Avatar';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

/* ── Types ───────────────────────────────────────────────────── */

interface Participant {
  id: string;
  displayName: string;
  avatar?: string;
}

interface ConversationDetail {
  id: string;
  participants: Participant[];
}

/* ── Page Component ──────────────────────────────────────────── */

export default function ConversationPage() {
  const params = useParams();
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuthContext();
  const conversationId = params.conversationId as string;

  const [conversation, setConversation] = useState<ConversationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /* ── Redirect if not authenticated ─────────────────────────── */
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  /* ── Fetch conversation detail ─────────────────────────────── */
  const fetchConversation = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get(`/messages/conversations/${conversationId}/info`);
      const data = res.data?.data || res.data;
      setConversation(data);
    } catch (err) {
      console.error('Failed to fetch conversation:', err);
      // If info endpoint fails, construct minimal conversation detail
      setConversation({
        id: conversationId,
        participants: [],
      });
    } finally {
      setLoading(false);
    }
  }, [conversationId]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchConversation();
    }
  }, [isAuthenticated, fetchConversation]);

  /* ── Derive display info ───────────────────────────────────── */
  const otherParticipants = conversation?.participants.filter(
    (p) => p.id !== user?.id
  ) || [];

  const displayName =
    otherParticipants.length === 0
      ? 'Conversation'
      : otherParticipants.length === 1
      ? otherParticipants[0].displayName
      : otherParticipants.length === 2
      ? `${otherParticipants[0].displayName} & ${otherParticipants[1].displayName}`
      : `${otherParticipants[0].displayName} & ${otherParticipants.length - 1} others`;

  /* ── Auth loading ──────────────────────────────────────────── */
  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  /* ── Not authenticated ─────────────────────────────────────── */
  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-4rem)] flex flex-col">
      {/* Header Bar */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-200 dark:border-night-600 bg-white dark:bg-night-800 flex-shrink-0">
        {/* Back button */}
        <Link
          href="/messages"
          className="
            p-2 -ml-2 rounded-lg text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300
            hover:bg-gray-100 dark:hover:bg-night-700 transition-colors duration-150
          "
          aria-label="Back to messages"
        >
          <svg
            className="h-5 w-5"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15.75 19.5L8.25 12l7.5-7.5"
            />
          </svg>
        </Link>

        {/* Participant info */}
        {loading ? (
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-gray-200 dark:bg-night-600 animate-pulse" />
            <div className="h-4 w-32 rounded bg-gray-200 dark:bg-night-600 animate-pulse" />
          </div>
        ) : (
          <div className="flex items-center gap-3 min-w-0">
            {otherParticipants.length > 0 ? (
              <>
                {/* Stacked avatars for group, single for DM */}
                {otherParticipants.length === 1 ? (
                  <Avatar
                    src={otherParticipants[0].avatar}
                    name={otherParticipants[0].displayName}
                    size="md"
                  />
                ) : (
                  <div className="flex -space-x-2">
                    {otherParticipants.slice(0, 3).map((p) => (
                      <Avatar
                        key={p.id}
                        src={p.avatar}
                        name={p.displayName}
                        size="sm"
                      />
                    ))}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
                    {displayName}
                  </p>
                  <p className="text-xs text-gray-400 dark:text-gray-500">
                    {otherParticipants.length === 1
                      ? 'Direct message'
                      : `${conversation?.participants.length || 0} participants`}
                  </p>
                </div>
              </>
            ) : (
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  Conversation
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Chat Window */}
      <div className="flex-1 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <LoadingSpinner size="lg" />
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center h-full px-6 text-center">
            <p className="text-sm text-red-500 dark:text-red-400">{error}</p>
            <Link
              href="/messages"
              className="mt-2 text-sm text-blue-600 hover:underline"
            >
              Back to messages
            </Link>
          </div>
        ) : (
          <ChatWindow
            conversationId={conversationId}
            participants={conversation?.participants}
          />
        )}
      </div>
    </div>
  );
}
