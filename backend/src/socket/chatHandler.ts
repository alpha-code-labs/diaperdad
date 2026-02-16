// =============================================================================
// Socket.IO Chat Handler
// =============================================================================

import { Server } from 'socket.io';
import prisma from '../config/database';
import { AuthenticatedSocket } from '../config/socket';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface SendMessagePayload {
  conversationId: string;
  content: string;
}

interface TypingPayload {
  conversationId: string;
}

interface MarkReadPayload {
  messageId: string;
}

interface JoinConversationPayload {
  conversationId: string;
}

// ---------------------------------------------------------------------------
// Handler Setup
// ---------------------------------------------------------------------------

export function setupChatHandler(io: Server, socket: AuthenticatedSocket): void {
  const userId = socket.userId!;

  // ── Join a conversation room ────────────────────────────────────────
  socket.on('join_conversation', (payload: JoinConversationPayload) => {
    const { conversationId } = payload;
    if (!conversationId) return;

    socket.join(`conversation:${conversationId}`);
    console.log(`[Chat] User ${userId} joined conversation ${conversationId}`);
  });

  // ── Leave a conversation room ───────────────────────────────────────
  socket.on('leave_conversation', (payload: JoinConversationPayload) => {
    const { conversationId } = payload;
    if (!conversationId) return;

    socket.leave(`conversation:${conversationId}`);
    console.log(`[Chat] User ${userId} left conversation ${conversationId}`);
  });

  // ── Send a message ─────────────────────────────────────────────────
  socket.on('send_message', async (payload: SendMessagePayload) => {
    const { conversationId, content } = payload;

    if (!conversationId || !content?.trim()) {
      socket.emit('error', { message: 'conversationId and content are required' });
      return;
    }

    try {
      // Persist to database
      const message = await prisma.message.create({
        data: {
          body: content.trim(),
          senderId: userId,
          conversationId,
        },
        include: {
          sender: {
            select: {
              id: true,
              displayName: true,
              avatarUrl: true,
            },
          },
        },
      });

      // Broadcast to everyone in the conversation room (including sender)
      io.to(`conversation:${conversationId}`).emit('new_message', message);
    } catch (error) {
      console.error('[Chat] Error sending message:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  // ── Typing indicator ───────────────────────────────────────────────
  socket.on('typing', (payload: TypingPayload) => {
    const { conversationId } = payload;
    if (!conversationId) return;

    // Broadcast to others in the room (not the sender)
    socket.to(`conversation:${conversationId}`).emit('user_typing', {
      conversationId,
      userId,
    });
  });

  socket.on('stop_typing', (payload: TypingPayload) => {
    const { conversationId } = payload;
    if (!conversationId) return;

    socket.to(`conversation:${conversationId}`).emit('user_stop_typing', {
      conversationId,
      userId,
    });
  });

  // ── Mark message as read ───────────────────────────────────────────
  socket.on('mark_read', async (payload: MarkReadPayload) => {
    const { messageId } = payload;
    if (!messageId) return;

    try {
      const message = await prisma.message.update({
        where: { id: messageId },
        data: { readAt: new Date() },
      });

      // Notify the sender that their message was read
      io.to(`user:${message.senderId}`).emit('message_read', {
        messageId,
        readBy: userId,
        readAt: message.readAt,
      });
    } catch (error) {
      console.error('[Chat] Error marking message as read:', error);
    }
  });
}
