'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { useAuthContext } from '@/context/AuthContext';
import ConversationList, {
  Conversation,
} from '@/components/messages/ConversationList';
import ChatWindow from '@/components/messages/ChatWindow';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

export default function MessagesPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuthContext();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /* ── Redirect if not authenticated ─────────────────────────── */
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  /* ── Fetch conversations ───────────────────────────────────── */
  const fetchConversations = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get('/messages/conversations');
      const data = res.data?.data || res.data || [];
      setConversations(Array.isArray(data) ? data : data.conversations || []);
    } catch (err) {
      console.error('Failed to fetch conversations:', err);
      setError('Failed to load conversations.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      fetchConversations();
    }
  }, [isAuthenticated, fetchConversations]);

  /* ── Select conversation ───────────────────────────────────── */
  const handleSelectConversation = (conversationId: string) => {
    setActiveConversationId(conversationId);

    // On mobile, navigate to the dedicated conversation page
    if (window.innerWidth < 768) {
      router.push(`/messages/${conversationId}`);
      return;
    }

    // Mark as read locally
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId ? { ...c, unreadCount: 0 } : c
      )
    );
  };

  /* ── New conversation handler ──────────────────────────────── */
  const handleNewConversation = () => {
    // Future: open a modal to select a user and start a conversation
    // For now this is a placeholder
    console.log('New conversation requested');
  };

  /* ── Get active conversation participants ──────────────────── */
  const activeConversation = conversations.find(
    (c) => c.id === activeConversationId
  );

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
    <div className="max-w-6xl mx-auto px-4 py-6">
      <div
        className="
          bg-white dark:bg-night-800 border border-gray-200 dark:border-night-600 rounded-xl shadow-sm overflow-hidden
          flex
          h-[calc(100vh-8rem)]
        "
      >
        {/* Left Panel - Conversation List */}
        <div
          className="
            w-full md:w-80 lg:w-96
            border-r border-gray-200 dark:border-night-600
            flex-shrink-0
            md:block
          "
          /* On desktop, always show; on mobile, show only when no active conversation */
          style={{
            display:
              typeof window !== 'undefined' && window.innerWidth < 768 && activeConversationId
                ? 'none'
                : undefined,
          }}
        >
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <LoadingSpinner size="md" />
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center h-full px-6 text-center">
              <p className="text-sm text-red-500 dark:text-red-400">{error}</p>
              <button
                onClick={fetchConversations}
                className="mt-2 text-sm text-blue-600 hover:underline"
              >
                Try again
              </button>
            </div>
          ) : (
            <ConversationList
              conversations={conversations}
              activeConversationId={activeConversationId || undefined}
              onSelect={handleSelectConversation}
              onNewConversation={handleNewConversation}
              currentUserId={user?.id}
            />
          )}
        </div>

        {/* Right Panel - Chat Window */}
        <div className="flex-1 hidden md:flex flex-col">
          {activeConversationId ? (
            <ChatWindow
              conversationId={activeConversationId}
              participants={activeConversation?.participants}
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center px-6">
              <svg
                className="h-16 w-16 text-gray-200 dark:text-gray-600 mb-4"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M20.25 8.511c.884.284 1.5 1.128 1.5 2.097v4.286c0 1.136-.847 2.1-1.98 2.193-.34.027-.68.052-1.02.072v3.091l-3-3c-1.354 0-2.694-.055-4.02-.163a2.115 2.115 0 01-.825-.242m9.345-8.334a2.126 2.126 0 00-.476-.095 48.64 48.64 0 00-8.048 0c-1.131.094-1.976 1.057-1.976 2.192v4.286c0 .837.46 1.58 1.155 1.951m9.345-8.334V6.637c0-1.621-1.152-3.026-2.76-3.235A48.455 48.455 0 0011.25 3c-2.115 0-4.198.137-6.24.402-1.608.209-2.76 1.614-2.76 3.235v6.226c0 1.621 1.152 3.026 2.76 3.235.577.075 1.157.14 1.74.194V21l4.155-4.155"
                />
              </svg>
              <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300">
                Select a conversation
              </h3>
              <p className="text-sm text-gray-400 dark:text-gray-500 mt-1 max-w-xs">
                Choose a conversation from the list to start messaging, or create a new one.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
