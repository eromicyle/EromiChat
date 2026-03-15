const { verifyAccessToken } = require('../utils/jwt');
const { query } = require('../database/db');
const { AppError } = require('../utils/AppError');

// Protect: must be logged in
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new AppError('Authentication required. Please log in.', 401));
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token);

    // Verify user still exists and is not banned
    const result = await query(
      'SELECT id, username, is_admin, is_banned FROM users WHERE id = $1',
      [decoded.id]
    );

    if (result.rows.length === 0) {
      return next(new AppError('User no longer exists.', 401));
    }

    const user = result.rows[0];

    if (user.is_banned) {
      return next(new AppError('Your account has been banned.', 403));
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

// Admin only
const adminOnly = (req, res, next) => {
  if (!req.user || !req.user.is_admin) {
    return next(new AppError('Access denied. Admins only.', 403));
  }
  next();
};

module.exports = { protect, adminOnly };
