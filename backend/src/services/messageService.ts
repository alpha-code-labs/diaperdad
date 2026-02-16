// =============================================================================
// Message Service
// Handles conversations, messaging between users, and read receipts.
// =============================================================================

import prisma from '../config/database';
import { AppError } from '../middleware/errorHandler';
import { paginate, formatPaginationMeta } from '../utils/helpers';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ConversationWithMessages {
  id: string;
  isGroup: boolean;
  name: string | null;
  createdAt: Date;
  participants: Array<{
    userId: string;
    user: { id: string; displayName: string; avatarUrl: string | null };
  }>;
  messages: Array<{
    createdAt: Date;
    sender: { id: string; displayName: string };
  }>;
}

// ---------------------------------------------------------------------------
// Service Functions
// ---------------------------------------------------------------------------

/**
 * Get all conversations where the user is a participant.
 * Includes last message and other participants' display info.
 * Ordered by the most recent message.
 */
export async function getConversations(userId: string) {
  // Fetch conversations where the user is a participant
  const conversations = await prisma.conversation.findMany({
    where: {
      participants: {
        some: { userId },
      },
    },
    include: {
      participants: {
        include: {
          user: {
            select: {
              id: true,
              displayName: true,
              avatarUrl: true,
            },
          },
        },
      },
      messages: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        include: {
          sender: {
            select: {
              id: true,
              displayName: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  // Sort by last message date (conversations with recent messages first)
  const sorted = (conversations as ConversationWithMessages[])
    .map((conv: ConversationWithMessages) => {
      const lastMessage = conv.messages[0] ?? null;
      const otherParticipants = conv.participants
        .filter((p: ConversationWithMessages['participants'][0]) => p.userId !== userId)
        .map((p: ConversationWithMessages['participants'][0]) => p.user);

      return {
        id: conv.id,
        isGroup: conv.isGroup,
        name: conv.name,
        createdAt: conv.createdAt,
        lastMessage,
        otherParticipants,
        _sortDate: lastMessage?.createdAt ?? conv.createdAt,
      };
    })
    .sort((a: { _sortDate: Date }, b: { _sortDate: Date }) => b._sortDate.getTime() - a._sortDate.getTime())
    .map(({ _sortDate: _, ...rest }: { _sortDate: Date; [key: string]: unknown }) => rest);

  return sorted;
}

/**
 * Create a new conversation.
 * For 1-on-1 (non-group) conversations, checks if one already exists between
 * the same two users and returns it instead of creating a duplicate.
 */
export async function createConversation(
  userId: string,
  participantIds: string[],
  name?: string,
  isGroup: boolean = false,
) {
  // Ensure the creator is included in the participant list
  const allParticipantIds = Array.from(new Set([userId, ...participantIds]));

  if (allParticipantIds.length < 2) {
    throw new AppError('A conversation requires at least 2 participants', 400);
  }

  // For 1-on-1 conversations, check if one already exists between these users
  if (!isGroup && allParticipantIds.length === 2) {
    const existingConversation = await prisma.conversation.findFirst({
      where: {
        isGroup: false,
        AND: allParticipantIds.map((id) => ({
          participants: {
            some: { userId: id },
          },
        })),
        // Make sure it has exactly 2 participants (not part of a larger group)
        participants: {
          every: {
            userId: { in: allParticipantIds },
          },
        },
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                displayName: true,
                avatarUrl: true,
              },
            },
          },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    if (existingConversation) {
      return existingConversation;
    }
  }

  // Validate that all participant users exist
  const users = await prisma.user.findMany({
    where: { id: { in: allParticipantIds } },
    select: { id: true },
  });

  if (users.length !== allParticipantIds.length) {
    throw new AppError('One or more participant users not found', 404);
  }

  // Create the conversation with participants
  const conversation = await prisma.conversation.create({
    data: {
      isGroup,
      name: isGroup ? name : undefined,
      participants: {
        create: allParticipantIds.map((id) => ({
          userId: id,
        })),
      },
    },
    include: {
      participants: {
        include: {
          user: {
            select: {
              id: true,
              displayName: true,
              avatarUrl: true,
            },
          },
        },
      },
    },
  });

  return conversation;
}

/**
 * Get messages in a conversation, paginated, ordered by newest first.
 * Verifies that the requesting user is a participant.
 */
export async function getMessages(
  conversationId: string,
  userId: string,
  page: number = 1,
  limit: number = 50,
) {
  // Verify user is a participant in this conversation
  const participant = await prisma.conversationParticipant.findUnique({
    where: {
      conversationId_userId: {
        conversationId,
        userId,
      },
    },
  });

  if (!participant) {
    throw new AppError('You are not a participant in this conversation', 403);
  }

  const { skip, take } = paginate(page, limit);

  const [messages, total] = await Promise.all([
    prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
      include: {
        sender: {
          select: {
            id: true,
            displayName: true,
            avatarUrl: true,
          },
        },
      },
    }),
    prisma.message.count({
      where: { conversationId },
    }),
  ]);

  return {
    data: messages,
    pagination: formatPaginationMeta(total, page, limit),
  };
}

/**
 * Send a message in a conversation.
 * Verifies that the sender is a participant.
 */
export async function sendMessage(
  conversationId: string,
  senderId: string,
  body: string,
) {
  if (!body || body.trim().length === 0) {
    throw new AppError('Message body cannot be empty', 400);
  }

  // Verify sender is a participant
  const participant = await prisma.conversationParticipant.findUnique({
    where: {
      conversationId_userId: {
        conversationId,
        userId: senderId,
      },
    },
  });

  if (!participant) {
    throw new AppError('You are not a participant in this conversation', 403);
  }

  const message = await prisma.message.create({
    data: {
      conversationId,
      senderId,
      body: body.trim(),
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

  return message;
}

/**
 * Mark all unread messages in a conversation as read for a user.
 * Only marks messages that were NOT sent by the user themselves.
 */
export async function markAsRead(conversationId: string, userId: string) {
  // Verify user is a participant
  const participant = await prisma.conversationParticipant.findUnique({
    where: {
      conversationId_userId: {
        conversationId,
        userId,
      },
    },
  });

  if (!participant) {
    throw new AppError('You are not a participant in this conversation', 403);
  }

  const result = await prisma.message.updateMany({
    where: {
      conversationId,
      senderId: { not: userId },
      readAt: null,
    },
    data: {
      readAt: new Date(),
    },
  });

  return { markedAsRead: result.count };
}
