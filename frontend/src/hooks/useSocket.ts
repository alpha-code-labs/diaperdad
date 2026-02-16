'use client';

import { useEffect, useRef, useState } from 'react';
import { Socket } from 'socket.io-client';
import { useAuthContext } from '@/context/AuthContext';
import {
  connectSocket,
  disconnectSocket,
  getSocket,
  ServerToClientEvents,
  ClientToServerEvents,
} from '@/lib/socket';

type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

/**
 * Custom hook that manages the Socket.IO connection lifecycle.
 *
 * - Connects when the user is authenticated (token available).
 * - Disconnects when the user logs out or the component unmounts.
 * - Returns the socket instance and connection status.
 */
export function useSocket() {
  const { isAuthenticated } = useAuthContext();
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<AppSocket | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      // If the user logs out while a connection is active, disconnect.
      if (socketRef.current) {
        disconnectSocket();
        socketRef.current = null;
        setIsConnected(false);
      }
      return;
    }

    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem('accessToken')
        : null;

    if (!token) return;

    // Connect (or reconnect with the current token)
    const sock = connectSocket(token);
    socketRef.current = sock;

    const handleConnect = () => setIsConnected(true);
    const handleDisconnect = () => setIsConnected(false);

    sock.on('connect', handleConnect);
    sock.on('disconnect', handleDisconnect);

    // If already connected (e.g. reconnected instantly), sync state
    if (sock.connected) {
      setIsConnected(true);
    }

    return () => {
      sock.off('connect', handleConnect);
      sock.off('disconnect', handleDisconnect);
      disconnectSocket();
      socketRef.current = null;
      setIsConnected(false);
    };
  }, [isAuthenticated]);

  return {
    socket: socketRef.current ?? getSocket(),
    isConnected,
  };
}

export default useSocket;
