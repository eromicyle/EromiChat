/**
 * notification_handler.js  (FIXED)
 *
 * FIX: notification:ack handler was a TODO that only logged to console.
 * Now calls handleNotificationAck() which UPDATE notifications SET is_read = TRUE.
 */

const { handleNotificationAck } = require('../services/notification.service');

let _io = null;

const registerNotificationHandlers = (io, socket) => {
  if (!_io) _io = io;

  const userId = socket.userId;

  // ✅ FIX: was TODO console.log — now actually marks notification as read
  socket.on('notification:ack', async ({ notificationId }) => {
    await handleNotificationAck(userId, notificationId);
  });

  // Bulk ack: mark multiple notifications as read at once
  // Useful when user opens the notifications screen (mark all visible as read)
  socket.on('notification:ack_all', async () => {
    await handleNotificationAck(userId, null, true); // true = all
  });
};

/**
 * Push a notification to a specific user by their ID.
 * Called from any service/controller in the backend.
 */
const pushNotification = (userId, payload) => {
  if (!_io) {
    console.warn('[Socket] pushNotification called before io was initialized');
    return;
  }
  _io.to(`user:${userId}`).emit('notification:new', payload);
};

module.exports = { registerNotificationHandlers, pushNotification };
