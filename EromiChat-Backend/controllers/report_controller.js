/**
 * report_controller.js  (FIXED)
 *
 * FIX: banUser now calls invalidateUserCache(userId) immediately after banning.
 * Without this, the Redis-cached protect middleware would serve the user's
 * old (unbanned) record for up to 60 seconds after the ban.
 * Now the ban takes effect on the NEXT request, not after cache TTL.
 */

const { query }                    = require('../database/db');
const { AppError }                 = require('../utils/AppError');
const { invalidateUserCache }      = require('../middleware/auth.middleware');

// ─── Create Report ────────────────────────────────────────────────────────
const createReport = async (req, res, next) => {
  try {
    const { target_id, target_type, reason } = req.body;

    const validTypes = ['post', 'comment', 'user', 'message'];
    if (!validTypes.includes(target_type)) {
      return next(new AppError('Invalid target_type.', 400));
    }

    const existing = await query(
      `SELECT id FROM reports
       WHERE reporter_id = $1 AND target_id = $2 AND status = 'pending'`,
      [req.user.id, target_id]
    );
    if (existing.rows.length > 0) {
      return next(new AppError('You have already reported this content.', 409));
    }

    const result = await query(
      `INSERT INTO reports (reporter_id, target_id, target_type, reason)
       VALUES ($1, $2, $3, $4)
       RETURNING id, target_type, reason, status, created_at`,
      [req.user.id, target_id, target_type, reason.trim()]
    );

    res.status(201).json({
      success: true,
      message: 'Report submitted. Our moderation team will review it.',
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// ─── Admin: Get All Reports ───────────────────────────────────────────────
const getReports = async (req, res, next) => {
  try {
    const { status = 'pending', page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const result = await query(
      `SELECT
         r.id, r.target_id, r.target_type, r.reason, r.status, r.created_at,
         u.username AS reporter_username
       FROM reports r
       JOIN users u ON r.reporter_id = u.id
       WHERE r.status = $1
       ORDER BY r.created_at DESC
       LIMIT $2 OFFSET $3`,
      [status, limit, offset]
    );

    res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
};

// ─── Admin: Resolve Report ────────────────────────────────────────────────
const resolveReport = async (req, res, next) => {
  try {
    const { reportId } = req.params;
    const { status }   = req.body;

    if (!['reviewed', 'resolved'].includes(status)) {
      return next(new AppError("Status must be 'reviewed' or 'resolved'.", 400));
    }

    const result = await query(
      `UPDATE reports SET status = $1 WHERE id = $2 RETURNING id, status`,
      [status, reportId]
    );

    if (result.rows.length === 0) {
      return next(new AppError('Report not found.', 404));
    }

    res.status(200).json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

// ─── Admin: Ban User ──────────────────────────────────────────────────────
const banUser = async (req, res, next) => {
  try {
    const { userId } = req.params;

    if (userId === req.user.id) {
      return next(new AppError('You cannot ban yourself.', 400));
    }

    const result = await query(
      `UPDATE users SET is_banned = TRUE, updated_at = NOW()
       WHERE id = $1 AND is_admin = FALSE
       RETURNING id, username, is_banned`,
      [userId]
    );

    if (result.rows.length === 0) {
      return next(new AppError('User not found or cannot be banned.', 404));
    }

    // ✅ FIX: Immediately evict from Redis auth cache so ban takes effect NOW,
    // not after the 60s cache TTL expires.
    await invalidateUserCache(userId);

    res.status(200).json({
      success: true,
      message: `User ${result.rows[0].username} has been banned.`,
    });
  } catch (error) {
    next(error);
  }
};

// ─── Admin: Unban User ────────────────────────────────────────────────────
const unbanUser = async (req, res, next) => {
  try {
    const { userId } = req.params;

    const result = await query(
      `UPDATE users SET is_banned = FALSE, updated_at = NOW()
       WHERE id = $1
       RETURNING id, username, is_banned`,
      [userId]
    );

    if (result.rows.length === 0) {
      return next(new AppError('User not found.', 404));
    }

    // Evict cache so restored access works immediately
    await invalidateUserCache(userId);

    res.status(200).json({
      success: true,
      message: `User ${result.rows[0].username} has been unbanned.`,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { createReport, getReports, resolveReport, banUser, unbanUser };
