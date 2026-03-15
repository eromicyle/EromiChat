const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { query } = require('../database/db');
const { generateTokens, verifyRefreshToken } = require('../utils/jwt');
const { sendVerificationEmail } = require('../utils/email');
const { AppError } = require('../utils/AppError');

const ALLOWED_DOMAIN = process.env.ALLOWED_EMAIL_DOMAIN || 'comsats.edu.pk';

// ─── Register ─────────────────────────────────────────────────────────────
const register = async (req, res, next) => {
  try {
    const { email, username, password } = req.body;

    // 1. Enforce COMSATS email domain
    const domain = email.split('@')[1];
    if (domain !== ALLOWED_DOMAIN) {
      return next(new AppError(`Only @${ALLOWED_DOMAIN} emails are allowed.`, 400));
    }

    // 2. Check duplicate email or username
    const existing = await query(
      'SELECT id FROM users WHERE email = $1 OR username = $2',
      [email.toLowerCase(), username.toLowerCase()]
    );
    if (existing.rows.length > 0) {
      return next(new AppError('Email or username already in use.', 409));
    }

    // 3. Hash password
    const password_hash = await bcrypt.hash(password, 12);

    // 4. Generate verification token
    const verification_token = uuidv4();
    const token_expires_at = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // 5. Create user
    const result = await query(
      `INSERT INTO users
        (email, username, password_hash, verification_token, token_expires_at)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, username, email, created_at`,
      [email.toLowerCase(), username.toLowerCase(), password_hash, verification_token, token_expires_at]
    );

    const user = result.rows[0];

    // 6. Send verification email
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

// ─── Verify Email ─────────────────────────────────────────────────────────
const verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.params;

    const result = await query(
      `SELECT id, is_verified, token_expires_at
       FROM users WHERE verification_token = $1`,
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

    res.status(200).json({
      success: true,
      message: 'Email verified successfully. You can now log in.',
    });
  } catch (error) {
    next(error);
  }
};

// ─── Login ────────────────────────────────────────────────────────────────
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // 1. Find user
    const result = await query(
      `SELECT id, email, username, password_hash, is_verified, is_banned, is_admin
       FROM users WHERE email = $1`,
      [email.toLowerCase()]
    );

    if (result.rows.length === 0) {
      return next(new AppError('Invalid email or password.', 401));
    }

    const user = result.rows[0];

    // 2. Check ban
    if (user.is_banned) {
      return next(new AppError('Your account has been banned. Contact support.', 403));
    }

    // 3. Check verification
    if (!user.is_verified) {
      return next(new AppError('Please verify your email before logging in.', 403));
    }

    // 4. Compare password
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return next(new AppError('Invalid email or password.', 401));
    }

    // 5. Generate tokens
    const { accessToken, refreshToken } = generateTokens({
      id: user.id,
      username: user.username,
      is_admin: user.is_admin,
    });

    // 6. Store refresh token in DB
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
        user: {
          id: user.id,
          username: user.username,
          is_admin: user.is_admin,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─── Refresh Token ────────────────────────────────────────────────────────
const refreshToken = async (req, res, next) => {
  try {
    const { refreshToken: token } = req.body;

    if (!token) {
      return next(new AppError('Refresh token required.', 400));
    }

    // 1. Verify token signature
    const decoded = verifyRefreshToken(token);

    // 2. Check token matches DB (rotation guard)
    const result = await query(
      'SELECT id, username, is_admin, is_banned FROM users WHERE id = $1 AND refresh_token = $2',
      [decoded.id, token]
    );

    if (result.rows.length === 0) {
      return next(new AppError('Invalid or expired refresh token.', 401));
    }

    const user = result.rows[0];

    if (user.is_banned) {
      return next(new AppError('Account banned.', 403));
    }

    // 3. Rotate tokens
    const { accessToken, refreshToken: newRefreshToken } = generateTokens({
      id: user.id,
      username: user.username,
      is_admin: user.is_admin,
    });

    await query(
      'UPDATE users SET refresh_token = $1, updated_at = NOW() WHERE id = $2',
      [newRefreshToken, user.id]
    );

    res.status(200).json({
      success: true,
      data: { accessToken, refreshToken: newRefreshToken },
    });
  } catch (error) {
    next(error);
  }
};

// ─── Logout ───────────────────────────────────────────────────────────────
const logout = async (req, res, next) => {
  try {
    await query(
      'UPDATE users SET refresh_token = NULL, updated_at = NOW() WHERE id = $1',
      [req.user.id]
    );

    res.status(200).json({ success: true, message: 'Logged out successfully.' });
  } catch (error) {
    next(error);
  }
};

module.exports = { register, verifyEmail, login, refreshToken, logout };
