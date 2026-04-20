import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

// In production nginx proxies /socket.io/ to backend-service — same origin.
// In local dev set REACT_APP_SOCKET_URL=http://localhost:5000
const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || '';

export const useSocket = (token) => {
  const ref = useRef(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!token) return;

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    ref.current = socket;
    socket.on('connect',    () => setIsConnected(true));
    socket.on('disconnect', () => setIsConnected(false));
    socket.on('connect_error', (e) => console.error('Socket error:', e.message));

    return () => { socket.disconnect(); ref.current = null; };
  }, [token]);

  const emit = useCallback((event, data) => {
    ref.current?.connected && ref.current.emit(event, data);
  }, []);

  const on = useCallback((event, cb) => {
    ref.current?.on(event, cb);
    return () => ref.current?.off(event, cb);
  }, []);

  return { isConnected, emit, on };
};
