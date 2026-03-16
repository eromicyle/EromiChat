import { create } from 'zustand';
import { notificationService } from '../services/appServices';
import { getSocket } from '../services/socketService';

export const useNotificationStore = create((set, get) => ({
  notifications: [],
  unreadCount:   0,
  isLoading:     false,

  fetchUnreadCount: async () => {
    try {
      const res = await notificationService.getUnreadCount();
      set({ unreadCount: res.data.data.unread_count });
    } catch (_) {}
  },

  fetchNotifications: async (unreadOnly = false) => {
    set({ isLoading: true });
    try {
      const res = await notificationService.getAll(unreadOnly);
      set({
        notifications: res.data.data.notifications,
        unreadCount:   res.data.data.unread_count,
      });
    } catch (_) {} finally {
      set({ isLoading: false });
    }
  },

  markAsRead: async (id) => {
    try {
      await notificationService.markAsRead(id);
      set((state) => ({
        notifications: state.notifications.map((n) =>
          n.id === id ? { ...n, is_read: true } : n
        ),
        unreadCount: Math.max(0, state.unreadCount - 1),
      }));
    } catch (_) {}
  },

  markAllAsRead: async () => {
    try {
      await notificationService.markAllAsRead();
      set((state) => ({
        notifications: state.notifications.map((n) => ({ ...n, is_read: true })),
        unreadCount: 0,
      }));
    } catch (_) {}
  },

  // Called from socket listener
  addNotification: (notification) => {
    set((state) => ({
      notifications:  [notification, ...state.notifications],
      unreadCount:    state.unreadCount + 1,
    }));
  },

  // Attach socket listener
  listenForNotifications: () => {
    const socket = getSocket();
    if (!socket) return;
    socket.on('notification', (notification) => {
      get().addNotification(notification);
    });
  },
}));
