/**
 * jwt_blacklist.js
 *
 * JWT token blacklist using Redis for logout and token revocation.
 * When a user logs out or changes their password, their tokens are blacklisted
 * to prevent reuse until natural expiry.
 *
 * Uses Redis SET with TTL matching the token's remaining lifetime.
 */

const { setCache, getCache } = require('../config/redis');

/**
 * Add a token to the blacklist.
 * @param {string} token - The JWT token to blacklist
 * @param {number} expirySeconds - Seconds until token naturally expires
 */
const blacklistToken = async (token, expirySeconds) => {
  const key = `blacklist:${token}`;
  await setCache(key, 'revoked', expirySeconds);
};

/**
 * Check if a token is blacklisted.
 * @param {string} token - The JWT token to check
 * @returns {Promise<boolean>} True if blacklisted, false otherwise
 */
const isTokenBlacklisted = async (token) => {
  const key = `blacklist:${token}`;
  const value = await getCache(key);
  return value !== null;
};

/**
 * Blacklist both access and refresh tokens for a user (called on logout).
 * @param {string} accessToken - The access token
 * @param {string} refreshToken - The refresh token
 */
const blacklistUserTokens = async (accessToken, refreshToken) => {
  // Access tokens typically expire in 15 minutes = 900 seconds
  const accessTokenTTL = 900;

  // Refresh tokens typically expire in 30 days = 2592000 seconds
  const refreshTokenTTL = 2592000;

  await Promise.all([
    blacklistToken(accessToken, accessTokenTTL),
    blacklistToken(refreshToken, refreshTokenTTL),
  ]);
};

module.exports = {
  blacklistToken,
  isTokenBlacklisted,
  blacklistUserTokens,
};
