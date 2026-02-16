'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import api from '@/lib/api';
import { useAuthContext } from '@/context/AuthContext';
import MessageBubble, { MessageData } from '@/components/messages/MessageBubble';
import Avatar from '@/components/ui/Avatar';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

/* ── Types ───────────────────────────────────────────────────── */

interface Participant {
  id: string;
  displayName: string;
  avatar?: string;
}

interface ChatWindowProps {
  conversationId: string;
  participants?: Participant[];
}

/* ── Socket singleton ────────────────────────────────────────── */

let socket: Socket | null = null;

function getSocket(): Socket {
  if (!socket) {
    const url = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
    // Strip /api suffix if present for socket connection
    const socketUrl = url.replace(/\/api\/?$/, '');
    socket = io(socketUrl, {
      autoConnect: false,
      auth: {
        token:
          typeof window !== 'undefined'
            ? localStorage.getItem('dad_platform_token') || ''
            : '',
      },
    });
  }
  return socket;
}

/* ── Component ───────────────────────────────────────────────── */

export default function ChatWindow({
  conversationId,
  participants,
}: ChatWindowProps) {
  const { user } = useAuthContext();
  const [messages, setMessages] = useState<MessageData[]>([]);
  const [loading, setLoading] = useState(true);
  const [messageText, setMessageText] = useState('');
  const [sending, setSending] = useState(false);
  const [isTyping, setIsTyping] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  /* Determine if this is a group chat (more than 2 participants) */
  const isGroupChat = (participants?.length ?? 0) > 2;

  /* ── Scroll to bottom ─────────────────────────────────────── */
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  /* ── Fetch messages ────────────────────────────────────────── */
  const fetchMessages = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get(`/messages/conversations/${conversationId}`);
      const data = res.data?.data || res.data;
      const msgs: MessageData[] = (Array.isArray(data) ? data : data.messages || []).map(
        (m: MessageData & { senderId?: string }) => ({
          ...m,
          isMine: m.sender?.id === user?.id || m.isMine,
        })
      );
      setMessages(msgs);
    } catch (err) {
      console.error('Failed to fetch messages:', err);
    } finally {
      setLoading(false);
    }
  }, [conversationId, user?.id]);

  /* ── Mark as read ──────────────────────────────────────────── */
  const markAsRead = useCallback(async () => {
    try {
      await api.post(`/messages/conversations/${conversationId}/read`);
    } catch {
      // Silently fail - not critical
    }
  }, [conversationId]);

  /* ── Socket setup ──────────────────────────────────────────── */
  useEffect(() => {
    const s = getSocket();

    if (!s.connected) {
      s.connect();
    }

    // Join the conversation room
    s.emit('join_conversation', conversationId);

    // Listen for new messages
    const handleNewMessage = (msg: MessageData & { senderId?: string }) => {
      const enrichedMsg: MessageData = {
        ...msg,
        isMine: msg.sender?.id === user?.id,
      };
      setMessages((prev) => {
        // Avoid duplicates
        if (prev.some((m) => m.id === enrichedMsg.id)) return prev;
        return [...prev, enrichedMsg];
      });
      // Clear typing indicator when a message arrives
      setIsTyping(null);
    };

    // Listen for typing events
    const handleTyping = (data: { userId: string; displayName: string }) => {
      if (data.userId === user?.id) return;
      setIsTyping(data.displayName);
      // Clear typing indicator after 3 seconds
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      typingTimeoutRef.current = setTimeout(() => {
        setIsTyping(null);
      }, 3000);
    };

    s.on('new_message', handleNewMessage);
    s.on('typing', handleTyping);

    return () => {
      s.off('new_message', handleNewMessage);
      s.off('typing', handleTyping);
      s.emit('leave_conversation', conversationId);
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [conversationId, user?.id]);

  /* ── Initial load ──────────────────────────────────────────── */
  useEffect(() => {
    fetchMessages();
    markAsRead();
  }, [fetchMessages, markAsRead]);

  /* ── Auto-scroll on new messages ───────────────────────────── */
  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  /* ── Send message ──────────────────────────────────────────── */
  const handleSend = async () => {
    const text = messageText.trim();
    if (!text || sending) return;

    setSending(true);

    // Optimistic add
    const optimisticMsg: MessageData = {
      id: `temp-${Date.now()}`,
      body: text,
      sender: {
        id: user?.id || '',
        displayName: user?.displayName || '',
        avatar: user?.avatar,
      },
      createdAt: new Date().toISOString(),
      isMine: true,
    };
    setMessages((prev) => [...prev, optimisticMsg]);
    setMessageText('');

    try {
      // Emit via socket
      const s = getSocket();
      s.emit('send_message', {
        conversationId,
        body: text,
      });

      // Also send via REST for persistence
      await api.post(`/messages/conversations/${conversationId}`, {
        body: text,
      });
    } catch (err) {
      console.error('Failed to send message:', err);
      // Remove optimistic message on failure
      setMessages((prev) => prev.filter((m) => m.id !== optimisticMsg.id));
      setMessageText(text); // Restore text
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  /* ── Typing indicator emit ─────────────────────────────────── */
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMessageText(e.target.value);

    const s = getSocket();
    if (s.connected) {
      s.emit('typing', {
        conversationId,
        userId: user?.id,
        displayName: user?.displayName,
      });
    }
  };

  /* ── Keyboard handling ─────────────────────────────────────── */
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  /* ── Loading ──────────────────────────────────────────────── */
  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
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
            <p className="text-sm text-gray-500 dark:text-gray-400">No messages yet.</p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
              Send the first message to start the conversation!
            </p>
          </div>
        ) : (
          <>
            {messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                showSenderName={isGroupChat}
              />
            ))}
          </>
        )}

        {/* Typing indicator */}
        {isTyping && (
          <div className="flex items-center gap-2 px-1 py-2">
            <div className="flex gap-1">
              <span className="h-2 w-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="h-2 w-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="h-2 w-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
            <span className="text-xs text-gray-400 dark:text-gray-500">
              {isTyping} is typing...
            </span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="border-t border-gray-200 dark:border-night-600 bg-white dark:bg-night-800 px-4 py-3">
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={messageText}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            rows={1}
            className="
              flex-1 rounded-xl border border-gray-300 dark:border-night-500
              bg-gray-50 dark:bg-night-700 px-4 py-2.5 text-sm text-gray-900 dark:text-gray-100
              placeholder:text-gray-400 dark:placeholder:text-gray-500
              focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200
              focus:bg-white dark:focus:bg-night-600
              transition-colors duration-150 resize-none
              max-h-32
            "
            style={{
              minHeight: '42px',
              height: 'auto',
            }}
            onInput={(e) => {
              const target = e.target as HTMLTextAreaElement;
              target.style.height = 'auto';
              target.style.height = `${Math.min(target.scrollHeight, 128)}px`;
            }}
          />
          <button
            onClick={handleSend}
            disabled={!messageText.trim() || sending}
            className="
              flex-shrink-0 p-2.5 rounded-xl
              bg-blue-600 text-white
              hover:bg-blue-700 active:bg-blue-800
              disabled:opacity-50 disabled:cursor-not-allowed
              transition-colors duration-150
              focus:outline-none focus:ring-2 focus:ring-blue-300 focus:ring-offset-2
            "
            aria-label="Send message"
          >
            <svg
              className="h-5 w-5"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
            </svg>
          </button>
        </div>
        <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-1.5 ml-1">
          Press Enter to send, Shift+Enter for a new line
        </p>
      </div>
    </div>
  );
}
