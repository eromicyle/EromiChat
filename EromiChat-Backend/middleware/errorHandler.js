const { AppError } = require('../utils/AppError');
const logger = require('../utils/logger');

const globalErrorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;

  // Log all errors with structured logging
  if (err.statusCode >= 500) {
    // Server errors - log as error level
    logger.error('Server error', {
      error: err.message,
      stack: err.stack,
      statusCode: err.statusCode,
      url: req.originalUrl,
      method: req.method,
      ip: req.ip,
      userId: req.user?.id,
    });

    // Send to Sentry for production monitoring (only server errors)
    if (process.env.NODE_ENV === 'production' && process.env.SENTRY_DSN) {
      const Sentry = require('@sentry/node');
      Sentry.withScope((scope) => {
        scope.setUser({
          id: req.user?.id,
          username: req.user?.username,
        });
        scope.setContext('request', {
          method: req.method,
          url: req.originalUrl,
          headers: req.headers,
        });
        scope.setLevel('error');
        Sentry.captureException(err);
      });
    }
  } else {
    // Client errors - log as warning level
    logger.warn('Client error', {
      error: err.message,
      statusCode: err.statusCode,
      url: req.originalUrl,
      method: req.method,
      ip: req.ip,
      userId: req.user?.id,
    });
  }

  // Operational (known) errors — send clean message
  if (err.isOperational) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
  }

  // PostgreSQL unique violation
  if (err.code === '23505') {
    return res.status(409).json({
      success: false,
      message: 'Duplicate entry. This value already exists.',
    });
  }

  // PostgreSQL foreign key violation
  if (err.code === '23503') {
    return res.status(400).json({
      success: false,
      message: 'Referenced resource does not exist.',
    });
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid token.',
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Token expired. Please log in again.',
    });
  }

  // Unknown error — don't leak details in production
  res.status(500).json({
    success: false,
    message: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error.',
  });
};

module.exports = { globalErrorHandler };
