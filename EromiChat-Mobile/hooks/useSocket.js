import { useEffect } from 'react';
import { getSocket } from '../services/socketService';

/**
 * Subscribe to a socket event with automatic cleanup on unmount.
 *
 * Usage:
 *   useSocket('new_message', (data) => { ... });
 *   useSocket('notification', (data) => { ... });
 */
export const useSocket = (event, handler) => {
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    socket.on(event, handler);
    return () => socket.off(event, handler);
  }, [event, handler]);
};
