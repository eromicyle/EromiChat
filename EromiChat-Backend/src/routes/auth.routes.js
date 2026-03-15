const express = require('express');
const router = express.Router();
const { register, verifyEmail, login, refreshToken, logout } = require('../controllers/auth.controller');
const { registerValidator, loginValidator, refreshTokenValidator } = require('../middleware/validators/auth.validator');
const { authRateLimiter } = require('../middleware/rateLimiter');
const { protect } = require('../middleware/auth.middleware');

// POST /api/auth/register
router.post('/register', authRateLimiter, registerValidator, register);

// GET /api/auth/verify/:token
router.get('/verify/:token', verifyEmail);

// POST /api/auth/login
router.post('/login', authRateLimiter, loginValidator, login);

// POST /api/auth/refresh
router.post('/refresh', refreshTokenValidator, refreshToken);

// POST /api/auth/logout  (protected)
router.post('/logout', protect, logout);

module.exports = router;
