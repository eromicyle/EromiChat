/**
 * auth_routes.js (FIXED)
 *
 * NEW ROUTES:
 *   POST /api/auth/forgot-password
 *   POST /api/auth/reset-password
 */

const express = require('express');
const router  = express.Router();

const {
  register,
  verifyEmail,
  login,
  refreshToken,
  logout,
  forgotPassword,  // NEW
  resetPassword,   // NEW
} = require('../controllers/auth_controller');

const {
  registerValidator,
  loginValidator,
  refreshTokenValidator,
  forgotPasswordValidator, // NEW
  resetPasswordValidator,  // NEW
} = require('../middleware/validators/auth_validator');

const { authRateLimiter }         = require('../middleware/rateLimiter');
const { protect }                 = require('../middleware/auth_middleware');

// ── Existing ────────────────────────────────────────────────────────────────
router.post('/register',        authRateLimiter, registerValidator,         register);
router.get ('/verify/:token',                                                verifyEmail);
router.post('/login',           authRateLimiter, loginValidator,            login);
router.post('/refresh',                          refreshTokenValidator,     refreshToken);
router.post('/logout',          protect,                                    logout);

// ── Password Reset ───────────────────────────────────────────────────────────
// Rate-limited to prevent abuse (same limiter as login/register)
router.post('/forgot-password', authRateLimiter, forgotPasswordValidator,  forgotPassword);
router.post('/reset-password',  authRateLimiter, resetPasswordValidator,   resetPassword);

module.exports = router;
