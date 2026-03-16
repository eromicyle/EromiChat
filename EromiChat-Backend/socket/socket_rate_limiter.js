/**
 * socket_rate_limiter.js  (NEW)
 *
 * PROBLEM: HTTP endpoints were rate-limited but Socket.IO events had zero
 * rate limiting. A malicious user could spam message:send in a loop and
 * flood the database with messages.
 *
 * FIX: Redis-backed per-socket rate limiter for WebSocket events.
 * Uses a sliding window counter in Redis, keyed by (userId, eventName).
 *
 * LIMITS (configurable):
 *   message:send     → max 30 per minute
 *   channel:join     → max 20 per minute
 *   default events   → max 60 per minute
 *
 * USAGE in chat_handler.js:
 *   const { socketRateLimit } = require('./socket_rate_limiter');
 *   socket.on('message:send', async (data, ack) => {
 *     if (await socketRateLimit(socket.userId, 'message:send')) {
 *       return ack?.({ error: 'Too many requests. Slow down.' });
 *     }
 *     // ... handle message
 *   });
 */

const { getRedis } = require('../config/redis');

// Event-specific limits (requests per 60 seconds)
const EVENT_LIMITS = {
  'message:send':      30,
  'message:typing':    60,
  'channel:join':      20,
  'channel:leave':     20,
  default:             60,
};

/**
 * Check if a socket event is rate limited.
 * Returns true if the limit has been exceeded (caller should reject the event).
 * Returns false if the request is allowed.
 *
 * @param {string} userId    - Authenticated user ID
 * @param {string} eventName - Socket event name (e.g. 'message:send')
 * @returns {Promise<boolean>} - true = blocked, false = allowed
 */
const socketRateLimit = async (userId, eventName) => {
  const redis = getRedis();
  if (!redis) return false; // If Redis is down, don't block (fail open)

  const limit     = EVENT_LIMITS[eventName] ?? EVENT_LIMITS.default;
  const key       = `ws:rl:${userId}:${eventName}`;
  const windowSec = 60;

  try {
    const current = await redis.incr(key);
    if (current === 1) {
      // First request — set expiry
      await redis.expire(key, windowSec);
    }
    return current > limit;
  } catch {
    return false; // Redis error — fail open
  }
};

/**
 * Middleware factory for Socket.IO.
 * Wraps an event handler with automatic rate limiting.
 *
 * Usage:
 *   socket.on('message:send', withRateLimit(socket, 'message:send', handler));
 */
const withRateLimit = (socket, eventName, handler) => {
  return async (...args) => {
    const ack = typeof args[args.length - 1] === 'function' ? args[args.length - 1] : null;

    const blocked = await socketRateLimit(socket.userId, eventName);
    if (blocked) {
      console.warn(`[WS RateLimit] User ${socket.userId} blocked on ${eventName}`);
      return ack?.({ error: 'Too many requests. Please slow down.' });
    }

    return handler(...args);
  };
};

module.exports = { socketRateLimit, withRateLimit };
