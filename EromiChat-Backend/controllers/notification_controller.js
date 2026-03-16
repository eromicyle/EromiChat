const { query } = require('../database/db');
const { AppError } = require('../utils/AppError');

// ─── Get My Notifications ─────────────────────────────────────────────────
// GET /api/notifications?page=1&limit=20&unread=true
const getNotifications = async (req, res, next) => {
  try {
    const page    = Math.max(1, parseInt(req.query.page)  || 1);
    const limit   = Math.min(50, parseInt(req.query.limit) || 20);
    const offset  = (page - 1) * limit;
    const unreadOnly = req.query.unread === 'true';

    const whereClause = unreadOnly
      ? 'WHERE user_id = $1 AND is_read = FALSE'
      : 'WHERE user_id = $1';

    const result = await query(
      `SELECT id, type, title, body, data, is_read, created_at
       FROM notifications
       ${whereClause}
       ORDER BY created_at DESC
       LIMIT $2 OFFSET $3`,
      [req.user.id, limit, offset]
    );

    const countResult = await query(
      `SELECT COUNT(*) FROM notifications WHERE user_id = $1 AND is_read = FALSE`,
      [req.user.id]
    );

    res.status(200).json({
      success: true,
      data: {
        notifications: result.rows,
        unread_count: parseInt(countResult.rows[0].count),
        pagination: { page, limit },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─── Get Unread Count ─────────────────────────────────────────────────────
// GET /api/notifications/unread-count
const getUnreadCount = async (req, res, next) => {
  try {
    const result = await query(
      'SELECT COUNT(*)::INT AS count FROM notifications WHERE user_id = $1 AND is_read = FALSE',
      [req.user.id]
    );

    res.status(200).json({ success: true, data: { unread_count: result.rows[0].count } });
  } catch (error) {
    next(error);
  }
};

// ─── Mark Single Notification as Read ────────────────────────────────────
// PATCH /api/notifications/:notificationId/read
const markAsRead = async (req, res, next) => {
  try {
    const { notificationId } = req.params;

    const result = await query(
      `UPDATE notifications
       SET is_read = TRUE
       WHERE id = $1 AND user_id = $2
       RETURNING id, is_read`,
      [notificationId, req.user.id]
    );

    if (result.rows.length === 0) {
      return next(new AppError('Notification not found.', 404));
    }

    res.status(200).json({ success: true, message: 'Notification marked as read.' });
  } catch (error) {
    next(error);
  }
};

// ─── Mark All Notifications as Read ──────────────────────────────────────
// PATCH /api/notifications/read-all
const markAllAsRead = async (req, res, next) => {
  try {
    const result = await query(
      `UPDATE notifications
       SET is_read = TRUE
       WHERE user_id = $1 AND is_read = FALSE`,
      [req.user.id]
    );

    res.status(200).json({
      success: true,
      message: `${result.rowCount} notification(s) marked as read.`,
    });
  } catch (error) {
    next(error);
  }
};

// ─── Delete a Notification ────────────────────────────────────────────────
// DELETE /api/notifications/:notificationId
const deleteNotification = async (req, res, next) => {
  try {
    const { notificationId } = req.params;

    const result = await query(
      'DELETE FROM notifications WHERE id = $1 AND user_id = $2 RETURNING id',
      [notificationId, req.user.id]
    );

    if (result.rows.length === 0) {
      return next(new AppError('Notification not found.', 404));
    }

    res.status(200).json({ success: true, message: 'Notification deleted.' });
  } catch (error) {
    next(error);
  }
};

// ─── Clear All Notifications ──────────────────────────────────────────────
// DELETE /api/notifications/clear-all
const clearAllNotifications = async (req, res, next) => {
  try {
    await query('DELETE FROM notifications WHERE user_id = $1', [req.user.id]);
    res.status(200).json({ success: true, message: 'All notifications cleared.' });
  } catch (error) {
    next(error);
  }
};

// ─── Register FCM Token ───────────────────────────────────────────────────
// POST /api/notifications/fcm-token
const registerFcmToken = async (req, res, next) => {
  try {
    const { token, device } = req.body;

    if (!token) {
      return next(new AppError('FCM token is required.', 400));
    }

    await query(
      `INSERT INTO fcm_tokens (user_id, token, device)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, token) DO UPDATE SET device = EXCLUDED.device`,
      [req.user.id, token, device || 'unknown']
    );

    res.status(200).json({ success: true, message: 'FCM token registered.' });
  } catch (error) {
    next(error);
  }
};

// ─── Remove FCM Token (on logout) ────────────────────────────────────────
// DELETE /api/notifications/fcm-token
const removeFcmToken = async (req, res, next) => {
  try {
    const { token } = req.body;

    if (!token) {
      return next(new AppError('FCM token is required.', 400));
    }

    await query(
      'DELETE FROM fcm_tokens WHERE user_id = $1 AND token = $2',
      [req.user.id, token]
    );

    res.status(200).json({ success: true, message: 'FCM token removed.' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  clearAllNotifications,
  registerFcmToken,
  removeFcmToken,
};
