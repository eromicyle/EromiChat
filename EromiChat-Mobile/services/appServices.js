/**
 * appServices.js  (FIXED)
 *
 * FIX: notificationService.removeFcmToken() added.
 * Called by authStore.logout() to deregister the device token from the backend
 * so the user stops receiving push notifications after logging out.
 */

import api from './api';

// ─── Channels ──────────────────────────────────────────────────────────────
export const channelService = {
  getAll: ()    => api.get('/channels'),
  getOne: (id)  => api.get(`/channels/${id}`),
};

// ─── Posts ─────────────────────────────────────────────────────────────────
export const postService = {
  getByChannel: (channelId, page = 1) =>
    api.get(`/posts/channel/${channelId}?page=${page}&limit=20`),
  create:      (data)         => api.post('/posts', data),
  delete:      (postId)       => api.delete(`/posts/${postId}`),
  vote:        (postId, vote_type) => api.post(`/posts/${postId}/vote`, { vote_type }),
  getComments: (postId, page = 1) =>
    api.get(`/posts/${postId}/comments?page=${page}&limit=30`),
  addComment:  (postId, data) => api.post(`/posts/${postId}/comments`, data),
};

// ─── Messages ──────────────────────────────────────────────────────────────
export const messageService = {
  getInbox:        ()                    => api.get('/messages/inbox'),
  getConversation: (userId, page = 1)    => api.get(`/messages/${userId}?page=${page}&limit=50`),
  send:            (data)                => api.post('/messages', data),
};

// ─── Marketplace ───────────────────────────────────────────────────────────
export const marketplaceService = {
  getAll: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return api.get(`/marketplace?${q}`);
  },
  getOne:        (id)        => api.get(`/marketplace/${id}`),
  getMyListings: ()          => api.get('/marketplace/my-listings'),
  create:        (data)      => api.post('/marketplace', data),
  update:        (id, data)  => api.put(`/marketplace/${id}`, data),
  markSold:      (id)        => api.patch(`/marketplace/${id}/sold`),
  delete:        (id)        => api.delete(`/marketplace/${id}`),
};

// ─── Events ────────────────────────────────────────────────────────────────
export const eventService = {
  getAll:      (upcoming = true) => api.get(`/events?upcoming=${upcoming}`),
  getOne:      (id)              => api.get(`/events/${id}`),
  getMyEvents: ()                => api.get('/events/my-events'),
  create:      (data)            => api.post('/events', data),
  update:      (id, data)        => api.put(`/events/${id}`, data),
  delete:      (id)              => api.delete(`/events/${id}`),
  rsvp:        (id)              => api.post(`/events/${id}/rsvp`),
  cancelRsvp:  (id)              => api.delete(`/events/${id}/rsvp`),
  getRsvps:    (id)              => api.get(`/events/${id}/rsvps`),
};

// ─── Polls ─────────────────────────────────────────────────────────────────
export const pollService = {
  getByChannel: (channelId)          => api.get(`/polls/channel/${channelId}`),
  getOne:       (pollId)             => api.get(`/polls/${pollId}`),
  create:       (data)               => api.post('/polls', data),
  vote:         (pollId, option_id)  => api.post(`/polls/${pollId}/vote`, { option_id }),
  delete:       (pollId)             => api.delete(`/polls/${pollId}`),
};

// ─── Notifications ─────────────────────────────────────────────────────────
export const notificationService = {
  getAll:           (unread = false) => api.get(`/notifications?unread=${unread}`),
  getUnreadCount:   ()               => api.get('/notifications/unread-count'),
  markAsRead:       (id)             => api.patch(`/notifications/${id}/read`),
  markAllAsRead:    ()               => api.patch('/notifications/read-all'),
  delete:           (id)             => api.delete(`/notifications/${id}`),
  clearAll:         ()               => api.delete('/notifications/clear-all'),
  registerFcmToken: (token, device)  => api.post('/notifications/fcm-token', { token, device }),
  // ✅ NEW: called by authStore.logout() to stop push notifications on logged-out devices
  removeFcmToken:   (token)          => api.delete('/notifications/fcm-token', { data: { token } }),
};

// ─── User ──────────────────────────────────────────────────────────────────
export const userService = {
  getMyProfile:     ()           => api.get('/user/profile'),
  getPublicProfile: (username)   => api.get(`/user/${username}`),
  updateProfile:    (data)       => api.put('/user/profile', data),
  blockUser:        (userId)     => api.post(`/user/${userId}/block`),
  unblockUser:      (userId)     => api.delete(`/user/${userId}/block`),
};

// ─── Reports ───────────────────────────────────────────────────────────────
export const reportService = {
  create: (data) => api.post('/reports', data),
};
