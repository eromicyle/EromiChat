const { query } = require('../database/db');
const { AppError } = require('../utils/AppError');
const { getIO } = require('../socket');

// Check if users have blocked each other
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

    // Verify receiver exists
    const receiver = await query(
      'SELECT id, username FROM users WHERE id = $1 AND is_banned = FALSE',
      [receiverId]
    );
    if (receiver.rows.length === 0) {
      return next(new AppError('Recipient not found.', 404));
    }

    // Check block status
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

    // Real-time delivery
    try {
      const io = getIO();
      io.to(`user:${receiverId}`).emit('new_message', {
        ...message,
        sender_username: req.user.username,
      });
    } catch (_) { /* socket not critical */ }

    res.status(201).json({ success: true, data: message });
  } catch (error) {
    next(error);
  }
};

// ─── Get Conversation History ─────────────────────────────────────────────
const getConversation = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    // Check block
    const blocked = await checkBlocked(req.user.id, userId);
    if (blocked) {
      return next(new AppError('You cannot view messages with this user.', 403));
    }

    const result = await query(
      `SELECT id, sender_id, receiver_id, content, is_read, created_at
       FROM messages
       WHERE expires_at > NOW()
         AND (
           (sender_id = $1 AND receiver_id = $2) OR
           (sender_id = $2 AND receiver_id = $1)
         )
       ORDER BY created_at DESC
       LIMIT $3 OFFSET $4`,
      [req.user.id, userId, limit, offset]
    );

    // Mark messages as read
    await query(
      `UPDATE messages SET is_read = TRUE
       WHERE sender_id = $1 AND receiver_id = $2 AND is_read = FALSE`,
      [userId, req.user.id]
    );

    res.status(200).json({
      success: true,
      data: result.rows.reverse(), // oldest first
    });
  } catch (error) {
    next(error);
  }
};

// ─── Get Inbox (recent conversations) ────────────────────────────────────
const getInbox = async (req, res, next) => {
  try {
    // Get latest message per conversation partner
    const result = await query(
      `SELECT DISTINCT ON (partner_id)
         partner_id,
         partner_username,
         content AS last_message,
         created_at,
         is_read
       FROM (
         SELECT
           CASE WHEN sender_id = $1 THEN receiver_id ELSE sender_id END AS partner_id,
           CASE WHEN sender_id = $1 THEN r.username ELSE s.username END AS partner_username,
           m.content,
           m.created_at,
           m.is_read
         FROM messages m
         JOIN users s ON m.sender_id = s.id
         JOIN users r ON m.receiver_id = r.id
         WHERE (m.sender_id = $1 OR m.receiver_id = $1)
           AND m.expires_at > NOW()
       ) sub
       ORDER BY partner_id, created_at DESC`,
      [req.user.id]
    );

    res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
};

module.exports = { sendMessage, getConversation, getInbox };
