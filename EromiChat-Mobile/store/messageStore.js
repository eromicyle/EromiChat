/**
 * messageStore.js (NEW)
 *
 * Tracks unread DM count so the Messages tab can show a badge.
 *
 * Integrates with Socket.IO: increments count on 'message:received',
 * resets for a specific conversation when user opens it.
 *
 * Usage:
 *   const { unreadDmCount, incrementUnread, clearUnreadFor } = useMessageStore();
 */

import { create } from 'zustand';
import { getSocket } from '../services/socketService';
import { SOCKET_EVENTS } from '../shared/socketEvents';

export const useMessageStore = create((set, get) => ({
  // Total unread DMs count (shown on tab badge)
  unreadDmCount: 0,

  // Per-conversation unread counts: { [userId]: count }
  unreadBySender: {},

  // Increment when a new message arrives from a user NOT currently viewing
  incrementUnread: (senderId) => {
    set((state) => ({
      unreadDmCount: state.unreadDmCount + 1,
      unreadBySender: {
        ...state.unreadBySender,
        [senderId]: (state.unreadBySender[senderId] ?? 0) + 1,
      },
    }));
  },

  // Called when user opens a conversation — clears that sender's badge
  clearUnreadFor: (userId) => {
    const { unreadBySender, unreadDmCount } = get();
    const cleared = unreadBySender[userId] ?? 0;
    set({
      unreadDmCount:  Math.max(0, unreadDmCount - cleared),
      unreadBySender: { ...unreadBySender, [userId]: 0 },
    });
  },

  // Reset everything (e.g., on logout)
  resetUnread: () => set({ unreadDmCount: 0, unreadBySender: {} }),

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
