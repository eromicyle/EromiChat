/**
 * user_search.js  (NEW — add to user_controller.js)
 *
 * GET /api/user/search?q=ham&limit=5
 *
 * Used by MentionInput for @mention autocomplete.
 * Returns matching usernames (prefix search, case-insensitive).
 * Excludes banned users. Never returns emails.
 *
 * Add to user_routes.js:
 *   router.get('/search', protect, searchUsers);
 *
 * Add to user_controller.js exports:
 *   module.exports = { ..., searchUsers };
 */

const { query }   = require('../database/db');
const { getCache, setCache } = require('../config/redis');

const searchUsers = async (req, res, next) => {
  try {
    const q     = (req.query.q || '').trim().toLowerCase();
    const limit = Math.min(10, parseInt(req.query.limit) || 5);

    // Need at least 2 chars to search
    if (q.length < 2) {
      return res.status(200).json({ success: true, data: [] });
    }

    // Cache per query string — 60 second TTL (user list changes slowly)
    const cacheKey = `user:search:${q}:${limit}`;
    const cached   = await getCache(cacheKey);
    if (cached) return res.status(200).json({ success: true, data: cached });

    const result = await query(
      `SELECT id, username, department, avatar_url
       FROM users
       WHERE LOWER(username) LIKE $1
         AND is_banned  = FALSE
         AND is_verified = TRUE
       ORDER BY username ASC
       LIMIT $2`,
      [`${q}%`, limit]
    );

    await setCache(cacheKey, result.rows, 60);

    res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
};

module.exports = { searchUsers };
