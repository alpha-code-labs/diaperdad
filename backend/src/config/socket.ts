// =============================================================================
// Socket.IO Server Setup
// =============================================================================

import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { verifyAccessToken } from './jwt';
import { setupChatHandler } from '../socket/chatHandler';
import { setupNotificationHandler } from '../socket/notificationHandler';

let io: Server | null = null;

// ---------------------------------------------------------------------------
// Extend Socket to carry authenticated user data
// ---------------------------------------------------------------------------

export interface AuthenticatedSocket extends Socket {
  userId?: string;
  userRole?: string;
}

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

export function setupSocket(httpServer: HttpServer): Server {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 60_000,
    pingInterval: 25_000,
  });

  // ── Authentication middleware ──────────────────────────────────────────
  io.use((socket: AuthenticatedSocket, next) => {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.replace('Bearer ', '');

    if (!token) {
      return next(new Error('Authentication required'));
    }

    try {
      const payload = verifyAccessToken(token);
      socket.userId = payload.userId;
      socket.userRole = payload.role;
      next();
    } catch {
      next(new Error('Invalid or expired token'));
    }
  });

  // ── Connection handler ────────────────────────────────────────────────
  io.on('connection', (socket: AuthenticatedSocket) => {
    const userId = socket.userId!;
    console.log(`[Socket] User connected: ${userId} (socket ${socket.id})`);

    // Join the user to their own room so we can target them for notifications
    socket.join(`user:${userId}`);

    // Register domain-specific handlers
    setupChatHandler(io!, socket);
    setupNotificationHandler(io!, socket);

    // ── Disconnect ────────────────────────────────────────────────────
    socket.on('disconnect', (reason) => {
      console.log(
        `[Socket] User disconnected: ${userId} (socket ${socket.id}) – ${reason}`,
      );
    });
  });

  console.log('[Socket] Socket.IO server initialised');
  return io;
}

// ---------------------------------------------------------------------------
// Helper – access the io instance from anywhere (controllers, services, etc.)
// ---------------------------------------------------------------------------

export function getIO(): Server {
  if (!io) {
    throw new Error('Socket.IO has not been initialised. Call setupSocket first.');
  }
  return io;
}
