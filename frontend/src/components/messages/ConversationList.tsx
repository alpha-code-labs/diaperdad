'use client';

import React from 'react';
import Avatar from '@/components/ui/Avatar';
import { formatDistanceToNow } from 'date-fns';

/* ── Types ───────────────────────────────────────────────────── */

export interface Participant {
  id: string;
  displayName: string;
  avatar?: string;
}

export interface Conversation {
  id: string;
  participants: Participant[];
  lastMessage?: {
    body: string;
    senderId: string;
    createdAt: string;
  };
  unreadCount?: number;
  updatedAt: string;
}

interface ConversationListProps {
  conversations: Conversation[];
  activeConversationId?: string;
  onSelect: (conversationId: string) => void;
  onNewConversation?: () => void;
  currentUserId?: string;
}

/* ── Helpers ─────────────────────────────────────────────────── */

function getOtherParticipants(
  participants: Participant[],
  currentUserId?: string
): Participant[] {
  if (!currentUserId) return participants;
  const others = participants.filter((p) => p.id !== currentUserId);
  return others.length > 0 ? others : participants;
}

function getConversationName(
  participants: Participant[],
  currentUserId?: string
): string {
  const others = getOtherParticipants(participants, currentUserId);
  if (others.length === 0) return 'Unknown';
  if (others.length === 1) return others[0].displayName;
  if (others.length === 2) {
    return `${others[0].displayName} & ${others[1].displayName}`;
  }
  return `${others[0].displayName} & ${others.length - 1} others`;
}

/* ── Component ───────────────────────────────────────────────── */

export default function ConversationList({
  conversations,
  activeConversationId,
  onSelect,
  onNewConversation,
  currentUserId,
}: ConversationListProps) {
  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-night-600">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Messages</h2>
        {onNewConversation && (
          <button
            onClick={onNewConversation}
            className="
              p-2 rounded-lg text-gray-500 hover:text-blue-600
              hover:bg-blue-50 transition-colors duration-150
            "
            aria-label="New conversation"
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
                d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"
              />
            </svg>
          </button>
        )}
      </div>

      {/* Conversation Items */}
      <div className="flex-1 overflow-y-auto">
        {conversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full px-6 text-center">
            <svg
              className="h-12 w-12 text-gray-300 dark:text-gray-600 mb-3"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 016 21c-1.052 0-2.062-.18-3-.512v-.088A6.022 6.022 0 013 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z"
              />
            </svg>
            <p className="text-sm text-gray-500 dark:text-gray-400">No conversations yet</p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
              Start a conversation to connect with other dads.
            </p>
          </div>
        ) : (
          conversations.map((conv) => {
            const isActive = conv.id === activeConversationId;
            const others = getOtherParticipants(conv.participants, currentUserId);
            const displayName = getConversationName(conv.participants, currentUserId);
            const hasUnread = (conv.unreadCount ?? 0) > 0;

            return (
              <button
                key={conv.id}
                onClick={() => onSelect(conv.id)}
                className={`
                  w-full flex items-center gap-3 px-4 py-3
                  text-left transition-colors duration-150
                  border-b border-gray-100 dark:border-night-600
                  ${
                    isActive
                      ? 'bg-blue-50 dark:bg-blue-900/20 border-l-2 border-l-blue-600'
                      : 'hover:bg-gray-50 dark:hover:bg-night-700 border-l-2 border-l-transparent'
                  }
                `}
              >
                {/* Avatar */}
                <div className="relative flex-shrink-0">
                  <Avatar
                    src={others[0]?.avatar}
                    name={others[0]?.displayName || '?'}
                    size="md"
                  />
                  {/* Unread dot */}
                  {hasUnread && (
                    <span className="absolute -top-0.5 -right-0.5 h-3 w-3 bg-blue-600 border-2 border-white dark:border-night-800 rounded-full" />
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p
                      className={`text-sm truncate ${
                        hasUnread ? 'font-semibold text-gray-900 dark:text-gray-100' : 'font-medium text-gray-800 dark:text-gray-200'
                      }`}
                    >
                      {displayName}
                    </p>
                    {conv.lastMessage && (
                      <span className="text-[11px] text-gray-400 dark:text-gray-500 flex-shrink-0 ml-2">
                        {formatDistanceToNow(new Date(conv.lastMessage.createdAt), {
                          addSuffix: false,
                        })}
                      </span>
                    )}
                  </div>
                  {conv.lastMessage ? (
                    <p
                      className={`text-xs truncate mt-0.5 ${
                        hasUnread ? 'text-gray-700 dark:text-gray-300 font-medium' : 'text-gray-500 dark:text-gray-400'
                      }`}
                    >
                      {conv.lastMessage.body}
                    </p>
                  ) : (
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 italic">
                      No messages yet
                    </p>
                  )}
                </div>

                {/* Unread badge */}
                {hasUnread && (
                  <span className="flex-shrink-0 bg-blue-600 text-white text-[10px] font-bold rounded-full h-5 min-w-[20px] flex items-center justify-center px-1.5">
                    {conv.unreadCount! > 99 ? '99+' : conv.unreadCount}
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
