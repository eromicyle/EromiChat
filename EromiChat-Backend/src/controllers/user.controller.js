const { query } = require('../database/db');
const { AppError } = require('../utils/AppError');
const { deleteCache, setCache, getCache } = require('../config/redis');

// ─── Get My Profile ───────────────────────────────────────────────────────
const getMyProfile = async (req, res, next) => {
  try {
    const cacheKey = `user:profile:${req.user.id}`;
    const cached = await getCache(cacheKey);
    if (cached) return res.status(200).json({ success: true, data: cached });

    const result = await query(
      `SELECT id, username, bio, courses, department, created_at
       FROM users WHERE id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return next(new AppError('User not found.', 404));
    }

    const profile = result.rows[0];
    await setCache(cacheKey, profile, 300); // cache 5 min

    res.status(200).json({ success: true, data: profile });
  } catch (error) {
    next(error);
  }
};

// ─── Get Public Profile by Username ──────────────────────────────────────
const getPublicProfile = async (req, res, next) => {
  try {
    const { username } = req.params;

    const result = await query(
      `SELECT id, username, bio, courses, department, created_at
       FROM users WHERE username = $1 AND is_banned = FALSE`,
      [username.toLowerCase()]
    );

    if (result.rows.length === 0) {
      return next(new AppError('User not found.', 404));
    }

    res.status(200).json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

// ─── Update My Profile ────────────────────────────────────────────────────
const updateMyProfile = async (req, res, next) => {
  try {
    const { bio, courses, department } = req.body;

    const result = await query(
      `UPDATE users
       SET bio = COALESCE($1, bio),
           courses = COALESCE($2, courses),
           department = COALESCE($3, department),
           updated_at = NOW()
       WHERE id = $4
       RETURNING id, username, bio, courses, department, created_at`,
      [bio, courses, department, req.user.id]
    );

    // Bust cache
    await deleteCache(`user:profile:${req.user.id}`);

    res.status(200).json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

// ─── Block a User ─────────────────────────────────────────────────────────
const blockUser = async (req, res, next) => {
  try {
    const { userId } = req.params;

    if (userId === req.user.id) {
      return next(new AppError('You cannot block yourself.', 400));
    }

    // Check target user exists
    const target = await query('SELECT id FROM users WHERE id = $1', [userId]);
    if (target.rows.length === 0) {
      return next(new AppError('User not found.', 404));
    }

    await query(
      `INSERT INTO blocked_users (blocker_id, blocked_id)
       VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [req.user.id, userId]
    );

    res.status(200).json({ success: true, message: 'User blocked successfully.' });
  } catch (error) {
    next(error);
  }
};

// ─── Unblock a User ───────────────────────────────────────────────────────
const unblockUser = async (req, res, next) => {
  try {
    const { userId } = req.params;

    await query(
      'DELETE FROM blocked_users WHERE blocker_id = $1 AND blocked_id = $2',
      [req.user.id, userId]
    );

    res.status(200).json({ success: true, message: 'User unblocked.' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getMyProfile, getPublicProfile, updateMyProfile, blockUser, unblockUser };
