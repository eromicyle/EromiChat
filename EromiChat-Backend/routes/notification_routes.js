const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth_middleware');
const {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  clearAllNotifications,
  registerFcmToken,
  removeFcmToken,
} = require('../controllers/notification_controller');

// GET    /api/notifications                       — list (supports ?unread=true)
router.get('/', protect, getNotifications);

// GET    /api/notifications/unread-count          — badge count
router.get('/unread-count', protect, getUnreadCount);

// PATCH  /api/notifications/read-all             — mark all as read
router.patch('/read-all', protect, markAllAsRead);

// DELETE /api/notifications/clear-all            — delete all
router.delete('/clear-all', protect, clearAllNotifications);

// POST   /api/notifications/fcm-token            — register device token
router.post('/fcm-token', protect, registerFcmToken);

// DELETE /api/notifications/fcm-token            — remove device token
router.delete('/fcm-token', protect, removeFcmToken);

// PATCH  /api/notifications/:notificationId/read — mark one as read
router.patch('/:notificationId/read', protect, markAsRead);

// DELETE /api/notifications/:notificationId      — delete one
router.delete('/:notificationId', protect, deleteNotification);

module.exports = router;
