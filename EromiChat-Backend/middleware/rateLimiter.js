const rateLimit = require('express-rate-limit');

// Key generator for authenticated endpoints - uses user ID instead of IP
const authenticatedKeyGenerator = (req) => {
  // If user is authenticated (from protect middleware), use user ID
  if (req.user && req.user.id) {
    return `user:${req.user.id}`;
  }
  // Fallback to IP for unauthenticated requests
  return req.ip || req.connection.remoteAddress;
};

// Global API rate limiter (IP-based for public endpoints)
const globalRateLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 min
  max: parseInt(process.env.RATE_LIMIT_MAX) || 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests. Please try again later.',
  },
});

// Strict limiter for auth endpoints (IP-based to prevent brute force)
const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: parseInt(process.env.AUTH_RATE_LIMIT_MAX) || 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many auth attempts. Please try again in 15 minutes.',
  },
});

// User-based rate limiter for authenticated endpoints
// Uses user ID instead of IP to prevent NAT issues
const userRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: parseInt(process.env.USER_RATE_LIMIT_MAX) || 200, // Higher limit for authenticated users
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: authenticatedKeyGenerator,
  message: {
    success: false,
    message: 'Too many requests from your account. Please try again later.',
  },
  // Skip rate limiting if user is admin
  skip: (req) => req.user && req.user.is_admin,
});

module.exports = { globalRateLimiter, authRateLimiter, userRateLimiter };
