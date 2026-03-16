/**
 * message_controller.js  (FIXED)
 *
 * FIXES:
 *  1. Line 53 was emitting 'new_message' (old hardcoded string).
 *     Now uses SOCKET_EVENTS.MESSAGE_RECEIVED to match chat_handler.js.
 *
 *  2. getInbox ORDER BY bug: DISTINCT ON requires outer ORDER BY created_at DESC
 *     to show most-recent conversations first. Was showing random UUID order.
 *
 *  3. getInbox now returns unread_count per conversation partner so
 *     InboxScreen can render "3 unread" badges per row.
 *
 *  4. getConversation messages fetched ASC directly instead of DESC+reverse().
 */

const { query }             = require('../database/db');
const { AppError }          = require('../utils/AppError');
const { getIO }             = require('../socket/index');
const { notifyNewMessage }  = require('../services/notification.service');
const { SOCKET_EVENTS }     = require('../../shared/socketEvents');

// ── Block check helper ──────────────────────────────────────────────────────
const checkBlocked = async (userId, targetId) => {
  const result = await query(
    `SELECT id FROM blocked_users
     WHERE (blocker_id = $1 AND blocked_id = $2)
        OR (blocker_id = $2 AND blocked_id = $1)`,
    [userId, targetId]
  );
  return result.rows.length > 0;
};

// ─── Send Message ─────────────────────────────────────────────────────────
const sendMessage = async (req, res, next) => {
  try {
    const { receiverId, content } = req.body;

    if (receiverId === req.user.id) {
      return next(new AppError('You cannot message yourself.', 400));
    }

    const receiver = await query(
      'SELECT id, username FROM users WHERE id = $1 AND is_banned = FALSE',
      [receiverId]
    );
    if (receiver.rows.length === 0) {
      return next(new AppError('Recipient not found.', 404));
    }

    const blocked = await checkBlocked(req.user.id, receiverId);
    if (blocked) {
      return next(new AppError('You cannot message this user.', 403));
    }

    const result = await query(
      `INSERT INTO messages (sender_id, receiver_id, content)
       VALUES ($1, $2, $3)
       RETURNING id, sender_id, receiver_id, content, is_read, created_at, expires_at`,
      [req.user.id, receiverId, content.trim()]
    );

    const message = result.rows[0];

    // ✅ FIX 1: was 'new_message' — now uses canonical constant
    try {
      const io = getIO();
      io.to(`user:${receiverId}`).emit(SOCKET_EVENTS.MESSAGE_RECEIVED, {
        ...message,
        sender_username: req.user.username,
      });
    } catch (_) { /* socket not critical */ }

    await notifyNewMessage(receiverId, req.user.username);

    res.status(201).json({ success: true, data: message });
  } catch (error) {
    next(error);
  }
};

// ─── Get Conversation History ──────────────────────────────────────────────
const getConversation = async (req, res, next) => {
  try {
    const { userId }          = req.params;
    const { page = 1, limit = 50 } = req.query;
    const offset              = (page - 1) * limit;

    const blocked = await checkBlocked(req.user.id, userId);
    if (blocked) {
      return next(new AppError('You cannot view messages with this user.', 403));
    }

    // ✅ FIX 4: fetch ASC directly — no JS .reverse() needed
    const result = await query(
      `SELECT id, sender_id, receiver_id, content, is_read, created_at
       FROM messages
       WHERE expires_at > NOW()
         AND (
           (sender_id = $1 AND receiver_id = $2) OR
           (sender_id = $2 AND receiver_id = $1)
         )
       ORDER BY created_at ASC
       LIMIT $3 OFFSET $4`,
      [req.user.id, userId, limit, offset]
    );

    // Mark incoming messages as read
    await query(
      `UPDATE messages SET is_read = TRUE
       WHERE sender_id = $1 AND receiver_id = $2 AND is_read = FALSE`,
      [userId, req.user.id]
    );

    res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
};

// ─── Get Inbox (recent conversations, most-recent first) ──────────────────
const getInbox = async (req, res, next) => {
  try {
    // ✅ FIX 2: correct DISTINCT ON + ORDER BY to get most-recent conversations
    // ✅ FIX 3: unread_count per conversation partner added
    const result = await query(
      `SELECT
         partner_id,
         partner_username,
         last_message,
         last_message_at,
         is_read,
         unread_count
       FROM (
         SELECT DISTINCT ON (partner_id)
           partner_id,
           partner_username,
           content        AS last_message,
           created_at     AS last_message_at,
           is_read,
           -- Count unread messages FROM this partner TO current user
           COUNT(*) FILTER (
             WHERE sender_id = partner_id
               AND receiver_id = $1
               AND is_read = FALSE
           ) OVER (PARTITION BY partner_id) AS unread_count
         FROM (
           SELECT
             CASE WHEN m.sender_id = $1 THEN m.receiver_id ELSE m.sender_id END AS partner_id,
             CASE WHEN m.sender_id = $1 THEN ru.username   ELSE su.username END AS partner_username,
             m.sender_id,
             m.receiver_id,
             m.content,
             m.created_at,
             m.is_read
           FROM messages m
           JOIN users su ON m.sender_id   = su.id
           JOIN users ru ON m.receiver_id = ru.id
           WHERE (m.sender_id = $1 OR m.receiver_id = $1)
             AND m.expires_at > NOW()
         ) sub
         ORDER BY partner_id, created_at DESC
       ) ranked
       ORDER BY last_message_at DESC`,
      [req.user.id]
    );

    res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
};

module.exports = { sendMessage, getConversation, getInbox };
