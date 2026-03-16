/**
 * socketService.js (FIXED)
 *
 * CHANGES:
 *  1. All emit calls use SOCKET_EVENTS constants (no more magic strings)
 *  2. emitTypingStart / emitTypingStop now send receiverId (not channelId)
 *     because chat_handler expects { receiverId } for DM typing events.
 *     Channel typing is separate (future: emitChannelTyping).
 */

import { io }            from 'socket.io-client';
import * as SecureStore  from 'expo-secure-store';
import { SOCKET_URL }    from '../constants';
import { SOCKET_EVENTS } from '../shared/socketEvents';

let socket = null;

export const connectSocket = async () => {
  if (socket?.connected) return socket;

  const token = await SecureStore.getItemAsync('accessToken');
  if (!token) return null;

  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket'],
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 2000,
  });

  socket.on('connect', () => {
    console.log('[Socket] Connected:', socket.id);
  });

  socket.on('disconnect', (reason) => {
    console.log('[Socket] Disconnected:', reason);
  });

  socket.on('connect_error', (err) => {
    console.error('[Socket] Connection error:', err.message);
  });

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export const getSocket = () => socket;

// ── Channel presence ────────────────────────────────────────────────────────
export const joinChannel = (channelId) => {
  socket?.emit(SOCKET_EVENTS.CHANNEL_JOIN, channelId);
};

export const leaveChannel = (channelId) => {
  socket?.emit(SOCKET_EVENTS.CHANNEL_LEAVE, channelId);
};

// ── DM typing indicators ────────────────────────────────────────────────────
// ✅ FIX: now sends { receiverId } to match what chat_handler.js expects
export const emitTypingStart = (receiverId) => {
  socket?.emit(SOCKET_EVENTS.MESSAGE_TYPING, { receiverId });
};

export const emitTypingStop = (receiverId) => {
  socket?.emit(SOCKET_EVENTS.MESSAGE_STOP_TYPING, { receiverId });
};

// ── Mark read ───────────────────────────────────────────────────────────────
export const emitMessageRead = (senderId) => {
  socket?.emit(SOCKET_EVENTS.MESSAGE_READ, { senderId });
};
