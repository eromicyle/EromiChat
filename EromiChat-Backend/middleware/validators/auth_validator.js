/**
 * auth_validator.js (FIXED)
 *
 * ADDITIONS:
 *   forgotPasswordValidator — validates email field
 *   resetPasswordValidator  — validates token + newPassword strength
 */

const { body, validationResult } = require('express-validator');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed.',
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

// ── Register ─────────────────────────────────────────────────────────────────
const registerValidator = [
  body('email')
    .isEmail().withMessage('Invalid email format.')
    .normalizeEmail({ gmail_remove_dots: false }),

  body('username')
    .trim()
    .isLength({ min: 3, max: 30 }).withMessage('Username must be 3–30 characters.')
    .matches(/^[a-zA-Z0-9_]+$/).withMessage('Username can only contain letters, numbers, and underscores.'),

  body('password')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters.')
    .matches(/[A-Z]/).withMessage('Password must contain at least one uppercase letter.')
    .matches(/[0-9]/).withMessage('Password must contain at least one number.'),

  validate,
];

// ── Login ─────────────────────────────────────────────────────────────────────
const loginValidator = [
  body('email').isEmail().withMessage('Invalid email.').normalizeEmail({ gmail_remove_dots: false }),
  body('password').notEmpty().withMessage('Password is required.'),
  validate,
];

// ── Refresh Token ─────────────────────────────────────────────────────────────
const refreshTokenValidator = [
  body('refreshToken').notEmpty().withMessage('Refresh token is required.'),
  validate,
];

// ── Forgot Password ───────────────────────────────────────────────────────────
const forgotPasswordValidator = [
  body('email')
    .isEmail().withMessage('Please provide a valid email address.')
    .normalizeEmail({ gmail_remove_dots: false }),
  validate,
];

// ── Reset Password ────────────────────────────────────────────────────────────
const resetPasswordValidator = [
  body('token')
    .notEmpty().withMessage('Reset token is required.')
    .isUUID().withMessage('Invalid reset token format.'),

  body('newPassword')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters.')
    .matches(/[A-Z]/).withMessage('Password must contain at least one uppercase letter.')
    .matches(/[0-9]/).withMessage('Password must contain at least one number.'),

  validate,
];

module.exports = {
  registerValidator,
  loginValidator,
  refreshTokenValidator,
  forgotPasswordValidator,
  resetPasswordValidator,
};
