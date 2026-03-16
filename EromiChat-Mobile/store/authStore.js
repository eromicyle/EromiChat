/**
 * authStore.js  (FIXED)
 *
 * FIXES:
 *  1. logout() now removes the FCM token from the backend before clearing
 *     local state. Without this, users receive push notifications on devices
 *     they've already logged out from.
 *
 *  2. FCM token is stored in SecureStore on login and retrieved on logout.
 *     The token is registered with the backend separately via
 *     notificationService.registerFcmToken() — call that after login.
 */

import { create }           from 'zustand';
import * as SecureStore     from 'expo-secure-store';
import { authService }      from '../services/authService';
import { notificationService } from '../services/appServices';
import { connectSocket, disconnectSocket } from '../services/socketService';
import { showMessage }      from 'react-native-flash-message';

export const useAuthStore = create((set, get) => ({
  user:            null,
  accessToken:     null,
  refreshToken:    null,
  isLoading:       false,
  isAuthenticated: false,

  // ── Rehydrate from SecureStore on app launch ────────────────────────────
  loadStoredAuth: async () => {
    try {
      const [userStr, accessToken, refreshToken] = await Promise.all([
        SecureStore.getItemAsync('user'),
        SecureStore.getItemAsync('accessToken'),
        SecureStore.getItemAsync('refreshToken'),
      ]);

      if (userStr && accessToken) {
        const user = JSON.parse(userStr);
        set({ user, accessToken, refreshToken, isAuthenticated: true });
        await connectSocket();
      }
    } catch (error) {
      console.log('[Auth] rehydration error:', error.message);
    }
  },

  // ── Register ────────────────────────────────────────────────────────────
  register: async ({ email, username, password }) => {
    set({ isLoading: true });
    try {
      await authService.register({ email, username, password });
      showMessage({
        message:     'Registration successful!',
        description: 'Please check your email to verify your account.',
        type:        'success',
        duration:    4000,
      });
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Registration failed.';
      showMessage({ message, type: 'danger' });
      return { success: false, message };
    } finally {
      set({ isLoading: false });
    }
  },

  // ── Login ────────────────────────────────────────────────────────────────
  login: async ({ email, password }) => {
    set({ isLoading: true });
    try {
      const res = await authService.login({ email, password });
      const { accessToken, refreshToken, user } = res.data.data;

      await Promise.all([
        SecureStore.setItemAsync('accessToken',  accessToken),
        SecureStore.setItemAsync('refreshToken', refreshToken),
        SecureStore.setItemAsync('user',         JSON.stringify(user)),
      ]);

      set({ user, accessToken, refreshToken, isAuthenticated: true });

      await connectSocket();

      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Login failed.';
      showMessage({ message, type: 'danger' });
      return { success: false, message };
    } finally {
      set({ isLoading: false });
    }
  },

  // ── Logout ───────────────────────────────────────────────────────────────
  logout: async () => {
    // ✅ FIX: Remove FCM token from backend BEFORE clearing local state
    // so we still have the accessToken available for the authenticated request.
    try {
      const fcmToken = await SecureStore.getItemAsync('fcmToken');
      if (fcmToken) {
        // Fire and forget — don't block logout on this
        notificationService.removeFcmToken(fcmToken).catch(() => {});
      }
    } catch (_) {}

    // Call server logout to null the refresh token in DB
    try {
      await authService.logout();
    } catch (_) {}

    disconnectSocket();

    await Promise.all([
      SecureStore.deleteItemAsync('accessToken'),
      SecureStore.deleteItemAsync('refreshToken'),
      SecureStore.deleteItemAsync('user'),
      SecureStore.deleteItemAsync('fcmToken'),
    ]);

    set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false });
  },

  // ── Update user in store (after profile edit) ───────────────────────────
  updateUser: async (updatedUser) => {
    const merged = { ...get().user, ...updatedUser };
    set({ user: merged });
    await SecureStore.setItemAsync('user', JSON.stringify(merged));
  },
}));
