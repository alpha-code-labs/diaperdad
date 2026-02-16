'use client';

import React from 'react';
import { format } from 'date-fns';

export interface MessageData {
  id: string;
  body: string;
  sender: {
    id: string;
    displayName: string;
    avatar?: string;
  };
  createdAt: string;
  isMine: boolean;
}

interface MessageBubbleProps {
  message: MessageData;
  showSenderName?: boolean;
}

export default function MessageBubble({
  message,
  showSenderName = false,
}: MessageBubbleProps) {
  const { body, sender, createdAt, isMine } = message;
  const time = format(new Date(createdAt), 'h:mm a');

  return (
    <div
      className={`flex ${isMine ? 'justify-end' : 'justify-start'} mb-3`}
    >
      <div
        className={`
          max-w-[75%] sm:max-w-[65%]
          ${isMine ? 'order-1' : 'order-1'}
        `}
      >
        {/* Sender name (for group chats, non-own messages) */}
        {showSenderName && !isMine && (
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1 ml-1">
            {sender.displayName}
          </p>
        )}

        {/* Bubble */}
        <div
          className={`
            px-4 py-2.5 rounded-2xl text-sm leading-relaxed break-words
            ${
              isMine
                ? 'bg-blue-600 text-white rounded-br-md'
                : 'bg-gray-100 dark:bg-night-850 text-gray-900 dark:text-gray-100 rounded-bl-md'
            }
          `}
        >
          <p className="whitespace-pre-wrap">{body}</p>
        </div>

        {/* Timestamp */}
        <p
          className={`
            text-[11px] text-gray-400 dark:text-gray-500 mt-1
            ${isMine ? 'text-right mr-1' : 'ml-1'}
          `}
        >
          {time}
        </p>
      </div>
    </div>
  );
}
