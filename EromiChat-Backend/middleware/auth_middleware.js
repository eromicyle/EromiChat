/**
 * auth_middleware.js  (FIXED)
 *
 * CRITICAL FIX: protect() was hitting the database on EVERY protected API call.
 * With 10,000 active users this becomes the first performance bottleneck fast.
 *
 * FIX: User record is now cached in Redis for 60 seconds, keyed by user ID.
 * Cache is invalidated immediately when:
 *   - User is banned   (call invalidateUserCache(userId) from banUser)
 *   - User logs out    (call invalidateUserCache(userId) from logout)
 *   - Profile updated  (call invalidateUserCache(userId) from updateMyProfile)
 *
 * SECURITY NOTE: 60s TTL means a newly-banned user could still make requests
 * for up to 60 seconds. This is an acceptable trade-off for performance.
 * For instant bans, call invalidateUserCache(userId) from the ban endpoint.
 *
 * UPDATE: JWT blacklist added to prevent use of logged-out tokens.
 */

const { verifyAccessToken }        = require('../utils/jwt');
const { query }                    = require('../database/db');
const { AppError }                 = require('../utils/AppError');
const { getCache, setCache, deleteCache } = require('../config/redis');
const { isTokenBlacklisted }       = require('../utils/jwt_blacklist'); // ✅ NEW

const USER_CACHE_TTL = 60; // seconds

// ── Cache key helper ────────────────────────────────────────────────────────
const userCacheKey = (userId) => `auth:user:${userId}`;

// ── Exported so ban/logout/profile controllers can invalidate instantly ─────
const invalidateUserCache = (userId) => deleteCache(userCacheKey(userId));

// ── protect ─────────────────────────────────────────────────────────────────
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new AppError('Authentication required. Please log in.', 401));
    }

    const token   = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token);

    // ✅ NEW: Check if token is blacklisted (logged out)
    const isBlacklisted = await isTokenBlacklisted(token);
    if (isBlacklisted) {
      return next(new AppError('Token has been revoked. Please log in again.', 401));
    }

    // 1. Check Redis cache first
    const cacheKey = userCacheKey(decoded.id);
    let user       = await getCache(cacheKey);

    if (!user) {
      // 2. Cache miss — hit the DB and cache result
      const result = await query(
        'SELECT id, username, is_admin, is_banned FROM users WHERE id = $1',
        [decoded.id]
      );

      if (result.rows.length === 0) {
        return next(new AppError('User no longer exists.', 401));
      }

      user = result.rows[0];
      await setCache(cacheKey, user, USER_CACHE_TTL);
    }

    if (user.is_banned) {
      // Ensure banned users are not served from cache after ban
      await invalidateUserCache(decoded.id);
      return next(new AppError('Your account has been banned.', 403));
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

// ── adminOnly ────────────────────────────────────────────────────────────────
const adminOnly = (req, res, next) => {
  if (!req.user || !req.user.is_admin) {
    return next(new AppError('Access denied. Admins only.', 403));
  }
  next();
};

module.exports = { protect, adminOnly, invalidateUserCache };
