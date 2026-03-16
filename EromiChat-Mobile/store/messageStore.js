/**
 * messageStore.js (UPDATED)
 *
 * Tracks unread DM count so the Messages tab can show a badge.
 *
 * Integrates with Socket.IO: increments count on 'message:received',
 * resets for a specific conversation when user opens it.
 *
 * UPDATE: Now persists unread counts to AsyncStorage so they survive app restarts.
 *
 * Usage:
 *   const { unreadDmCount, incrementUnread, clearUnreadFor } = useMessageStore();
 */

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getSocket } from '../services/socketService';
import { SOCKET_EVENTS } from '../shared/socketEvents';

// Manual persistence helpers (simple implementation without zustand/middleware/persist)
const STORAGE_KEY = 'messageStore';

const loadPersistedState = async () => {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      return {
        unreadDmCount: parsed.unreadDmCount ?? 0,
        unreadBySender: parsed.unreadBySender ?? {},
      };
    }
  } catch (error) {
    console.error('Failed to load persisted message store:', error);
  }
  return { unreadDmCount: 0, unreadBySender: {} };
};

const persistState = async (state) => {
  try {
    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        unreadDmCount: state.unreadDmCount,
        unreadBySender: state.unreadBySender,
      })
    );
  } catch (error) {
    console.error('Failed to persist message store:', error);
  }
};

export const useMessageStore = create((set, get) => ({
  // Total unread DMs count (shown on tab badge)
  unreadDmCount: 0,

  // Per-conversation unread counts: { [userId]: count }
  unreadBySender: {},

  // Hydrate from AsyncStorage on app launch
  hydrate: async () => {
    const persisted = await loadPersistedState();
    set(persisted);
  },

  // Increment when a new message arrives from a user NOT currently viewing
  incrementUnread: (senderId) => {
    set((state) => {
      const newState = {
        unreadDmCount: state.unreadDmCount + 1,
        unreadBySender: {
          ...state.unreadBySender,
          [senderId]: (state.unreadBySender[senderId] ?? 0) + 1,
        },
      };
      persistState(newState); // Persist to AsyncStorage
      return newState;
    });
  },

  // Called when user opens a conversation — clears that sender's badge
  clearUnreadFor: (userId) => {
    const { unreadBySender, unreadDmCount } = get();
    const cleared = unreadBySender[userId] ?? 0;
    const newState = {
      unreadDmCount:  Math.max(0, unreadDmCount - cleared),
      unreadBySender: { ...unreadBySender, [userId]: 0 },
    };
    set(newState);
    persistState(newState); // Persist to AsyncStorage
  },

  // Reset everything (e.g., on logout)
  resetUnread: () => {
    const newState = { unreadDmCount: 0, unreadBySender: {} };
    set(newState);
    persistState(newState); // Persist to AsyncStorage
  },

  // Returns unread count for a specific sender
  getUnreadFor: (userId) => get().unreadBySender[userId] ?? 0,
}));

/**
 * Call this once after socket connects (e.g., in authStore.login after connectSocket).
 * Listens for incoming DMs and updates badge automatically.
 *
 * currentUserId — the logged-in user's ID, so we don't badge our own sent messages.
 * getActiveConversationId — function returning the userId whose conversation is open,
 *   or null if no conversation is open.
 */
export const bindMessageStoreToSocket = (currentUserId, getActiveConversationId = () => null) => {
  const socket = getSocket();
  if (!socket) return;

  socket.on(SOCKET_EVENTS.MESSAGE_RECEIVED, (msg) => {
    // Only track messages FROM others (not echoes of our own sends)
    if (msg.sender_id === currentUserId) return;

    const activeId = getActiveConversationId();

    // If the user is currently viewing this conversation, don't badge it
    if (activeId === msg.sender_id) return;

    useMessageStore.getState().incrementUnread(msg.sender_id);
  });
};
