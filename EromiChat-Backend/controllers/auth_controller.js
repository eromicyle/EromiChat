/**
 * auth_controller.js (FIXED — password reset added)
 *
 * NEW ENDPOINTS ADDED:
 *   POST /api/auth/forgot-password  → send reset email
 *   POST /api/auth/reset-password   → apply new password with token
 *
 * SECURITY:
 *   - Reset token is a UUID stored as bcrypt hash in DB (plain token only
 *     in the email link — if DB is dumped, tokens can't be reused)
 *   - Token expires in 1 hour
 *   - Token is one-time-use (cleared after use)
 *   - Intentionally vague response ("if email exists...") to prevent
 *     email enumeration attacks
 */

const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { query } = require('../database/db');
const { generateTokens, verifyRefreshToken } = require('../utils/jwt');
const { sendVerificationEmail, sendPasswordResetEmail } = require('../utils/email');
const { AppError } = require('../utils/AppError');

const ALLOWED_DOMAIN = process.env.ALLOWED_EMAIL_DOMAIN || 'comsats.edu.pk';





// ─── Register ──────────────────────────────────────────────────────────────
const register = async (req, res, next) => {
  try {
    const { email, username, password } = req.body;

    // Enforce COMSATS domain
    const domain = email.split('@')[1];
    if (domain !== ALLOWED_DOMAIN) {
      return next(new AppError(`Only @${ALLOWED_DOMAIN} emails are allowed.`, 400));
    }

    // Block reserved admin emails
    const RESERVED_EMAILS = ['admin@comsats.edu.pk'];
    if (RESERVED_EMAILS.includes(email.toLowerCase())) {
      return next(new AppError('This email address is reserved.', 403));
    }

    const existing = await query(
      'SELECT id FROM users WHERE email = $1 OR username = $2',
      [email.toLowerCase(), username.toLowerCase()]
    );
    if (existing.rows.length > 0) {
      return next(new AppError('Email or username already in use.', 409));
    }

    const password_hash = await bcrypt.hash(password, 12);
    const verification_token = uuidv4();
    const token_expires_at = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const result = await query(
      `INSERT INTO users
        (email, username, password_hash, verification_token, token_expires_at)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, username, email, created_at`,
      [email.toLowerCase(), username.toLowerCase(), password_hash, verification_token, token_expires_at]
    );

    const user = result.rows[0];
    await sendVerificationEmail(user.email, user.username, verification_token);

    res.status(201).json({
      success: true,
      message: 'Registration successful. Please verify your email to continue.',
      data: { userId: user.id, username: user.username },
    });
  } catch (error) {
    next(error);
  }
};

// ─── Verify Email ──────────────────────────────────────────────────────────
const verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.params;

    const result = await query(
      `SELECT id, is_verified, token_expires_at FROM users WHERE verification_token = $1`,
      [token]
    );

    if (result.rows.length === 0) {
      return next(new AppError('Invalid verification token.', 400));
    }

    const user = result.rows[0];

    if (user.is_verified) {
      return next(new AppError('Email is already verified.', 400));
    }

    if (new Date() > new Date(user.token_expires_at)) {
      return next(new AppError('Verification token has expired. Please register again.', 400));
    }

    await query(
      `UPDATE users
       SET is_verified = TRUE, verification_token = NULL, token_expires_at = NULL, updated_at = NOW()
       WHERE id = $1`,
      [user.id]
    );

    res.status(200).json({ success: true, message: 'Email verified successfully. You can now log in.' });
  } catch (error) {
    next(error);
  }
};

// ─── Login ─────────────────────────────────────────────────────────────────
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const result = await query(
      `SELECT id, email, username, password_hash, is_verified, is_banned, is_admin
       FROM users WHERE email = $1`,
      [email.toLowerCase()]
    );

    if (result.rows.length === 0) {
      return next(new AppError('Invalid email or password.', 401));
    }

    const user = result.rows[0];

    if (user.is_banned) {
      return next(new AppError('Your account has been banned. Contact support.', 403));
    }

    if (!user.is_verified) {
      return next(new AppError('Please verify your email before logging in.', 403));
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return next(new AppError('Invalid email or password.', 401));
    }

    const { accessToken, refreshToken } = generateTokens({
      id: user.id,
      username: user.username,
      is_admin: user.is_admin,
    });

    await query(
      'UPDATE users SET refresh_token = $1, updated_at = NOW() WHERE id = $2',
      [refreshToken, user.id]
    );

    res.status(200).json({
      success: true,
      message: 'Login successful.',
      data: {
        accessToken,
        refreshToken,
        user: { id: user.id, username: user.username, is_admin: user.is_admin },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─── Refresh Token ─────────────────────────────────────────────────────────
const refreshToken = async (req, res, next) => {
  try {
    const { refreshToken: token } = req.body;
    if (!token) return next(new AppError('Refresh token required.', 400));

    const decoded = verifyRefreshToken(token);

    const result = await query(
      'SELECT id, username, is_admin, is_banned FROM users WHERE id = $1 AND refresh_token = $2',
      [decoded.id, token]
    );

    if (result.rows.length === 0) {
      return next(new AppError('Invalid or expired refresh token.', 401));
    }

    const user = result.rows[0];
    if (user.is_banned) return next(new AppError('Account banned.', 403));

    const { accessToken, refreshToken: newRefreshToken } = generateTokens({
      id: user.id,
      username: user.username,
      is_admin: user.is_admin,
    });

    await query(
      'UPDATE users SET refresh_token = $1, updated_at = NOW() WHERE id = $2',
      [newRefreshToken, user.id]
    );

    res.status(200).json({ success: true, data: { accessToken, refreshToken: newRefreshToken } });
  } catch (error) {
    next(error);
  }
};

// ─── Logout ────────────────────────────────────────────────────────────────
const logout = async (req, res, next) => {
  try {
    // Blacklist the current access token (from Authorization header)
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const { blacklistToken } = require('../utils/jwt_blacklist');
      // Blacklist for 15 minutes (typical access token lifetime)
      await blacklistToken(token, 900);
    }

    // Clear refresh token from database
    await query('UPDATE users SET refresh_token = NULL, updated_at = NOW() WHERE id = $1', [req.user.id]);

    res.status(200).json({ success: true, message: 'Logged out successfully.' });
  } catch (error) {
    next(error);
  }
};

// ─── Forgot Password ────────────────────────────────────────────────────────
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    // Always respond the same way — prevents email enumeration
    const SAFE_RESPONSE = {
      success: true,
      message: 'If that email is registered and verified, a reset link has been sent.',
    };

    const result = await query(
      'SELECT id, username, is_verified FROM users WHERE email = $1',
      [email.toLowerCase()]
    );

    // Silently do nothing if user doesn't exist or isn't verified
    if (result.rows.length === 0 || !result.rows[0].is_verified) {
      return res.status(200).json(SAFE_RESPONSE);
    }

    const user = result.rows[0];

    // Generate a plain token to send in email
    const plainToken = uuidv4();

    // Store a HASHED version in DB — if DB is compromised, tokens can't be used
    const tokenHash = await bcrypt.hash(plainToken, 10);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await query(
      `UPDATE users
       SET reset_password_token = $1, reset_token_expires_at = $2, updated_at = NOW()
       WHERE id = $3`,
      [tokenHash, expiresAt, user.id]
    );

    await sendPasswordResetEmail(email.toLowerCase(), user.username, plainToken);

    res.status(200).json(SAFE_RESPONSE);
  } catch (error) {
    next(error);
  }
};

// ─── Reset Password ─────────────────────────────────────────────────────────
const resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return next(new AppError('Token and new password are required.', 400));
    }

    if (newPassword.length < 8) {
      return next(new AppError('Password must be at least 8 characters.', 400));
    }

    // We can't do WHERE token = $1 because we store a hash.
    // Fetch recently-requested resets and bcrypt.compare each.
    // In practice there's only 1 active token per user so this is fine.
    const result = await query(
      `SELECT id, username, reset_password_token, reset_token_expires_at
       FROM users
       WHERE reset_password_token IS NOT NULL
         AND reset_token_expires_at > NOW()`,
    );

    let matchedUser = null;
    for (const row of result.rows) {
      const matches = await bcrypt.compare(token, row.reset_password_token);
      if (matches) {
        matchedUser = row;
        break;
      }
    }

    if (!matchedUser) {
      return next(new AppError('Reset token is invalid or has expired.', 400));
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 12);

    await query(
      `UPDATE users
       SET password_hash           = $1,
           reset_password_token    = NULL,
           reset_token_expires_at  = NULL,
           refresh_token           = NULL,
           updated_at              = NOW()
       WHERE id = $2`,
      [newPasswordHash, matchedUser.id]
    );

    // Invalidating refresh_token above logs out all existing sessions — intentional.

    res.status(200).json({
      success: true,
      message: 'Password reset successful. Please log in with your new password.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { register, verifyEmail, login, refreshToken, logout, forgotPassword, resetPassword };
