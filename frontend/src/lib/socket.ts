import { io, Socket } from 'socket.io-client';

// ---------------------------------------------------------------------------
// Types for socket events (extend as features grow)
// ---------------------------------------------------------------------------

export interface ServerToClientEvents {
  'notification:new': (payload: NotificationPayload) => void;
  'message:new': (payload: MessagePayload) => void;
  'message:typing': (payload: { userId: string; conversationId: string }) => void;
  'user:online': (payload: { userId: string }) => void;
  'user:offline': (payload: { userId: string }) => void;
  'forum:new-post': (payload: { forumId: string; postId: string }) => void;
  connect_error: (error: Error) => void;
}

export interface ClientToServerEvents {
  'message:send': (payload: { conversationId: string; content: string }) => void;
  'message:typing': (payload: { conversationId: string }) => void;
  'join:room': (payload: { room: string }) => void;
  'leave:room': (payload: { room: string }) => void;
}

export interface NotificationPayload {
  id: string;
  type: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
  linkUrl?: string | null;
  userId: string;
}

export interface MessagePayload {
  _id: string;
  conversationId: string;
  sender: {
    _id: string;
    displayName: string;
    avatar?: string;
  };
  content: string;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Socket URL
// ---------------------------------------------------------------------------

const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:4000';

// ---------------------------------------------------------------------------
// Singleton socket reference
// ---------------------------------------------------------------------------

let socket: Socket<ServerToClientEvents, ClientToServerEvents> | null = null;

/**
 * Connect to the Socket.IO server with the given auth token.
 * Returns the socket instance. If already connected, returns the
 * existing instance (reconnecting with the new token if needed).
 */
export function connectSocket(
  token: string,
): Socket<ServerToClientEvents, ClientToServerEvents> {
  // If there is already a connected socket, disconnect first so we can
  // re-authenticate with the (possibly refreshed) token.
  if (socket?.connected) {
    socket.disconnect();
  }

  socket = io(SOCKET_URL, {
    auth: {
      token,
    },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1_000,
    reconnectionDelayMax: 10_000,
    timeout: 20_000,
    autoConnect: true,
  }) as Socket<ServerToClientEvents, ClientToServerEvents>;

  socket.on('connect', () => {
    // eslint-disable-next-line no-console
    console.log('[Socket] Connected:', socket?.id);
  });

  socket.on('disconnect', (reason) => {
    // eslint-disable-next-line no-console
    console.log('[Socket] Disconnected:', reason);
  });

  socket.on('connect_error', (error) => {
    // eslint-disable-next-line no-console
    console.error('[Socket] Connection error:', error.message);
  });

  return socket;
}

/**
 * Disconnect the socket if it is currently connected and clean up
 * the singleton reference.
 */
export function disconnectSocket(): void {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
}

/**
 * Return the current socket instance (may be null if not connected).
 */
export function getSocket(): Socket<
  ServerToClientEvents,
  ClientToServerEvents
> | null {
  return socket;
}

export default socket;
