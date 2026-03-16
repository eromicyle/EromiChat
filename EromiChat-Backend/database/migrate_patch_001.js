/**
 * migrate_patch_001.js — Password Reset Columns
 *
 * Run this ONCE on your existing database to add the two new columns
 * required by the forgotPassword / resetPassword flow.
 *
 * Safe to run multiple times (uses IF NOT EXISTS / DO NOTHING guards).
 *
 * Run with:
 *   node backend/database/migrate_patch_001.js
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const { query, connectDB } = require('./db');

const patch = async () => {
  console.log('🔄 Applying patch 001: password reset columns...');

  await query(`
    ALTER TABLE users
      ADD COLUMN IF NOT EXISTS reset_password_token   VARCHAR(255),
      ADD COLUMN IF NOT EXISTS reset_token_expires_at TIMESTAMPTZ;
  `);

  // Index so the reset flow doesn't do a full-table scan
  await query(`
    CREATE INDEX IF NOT EXISTS idx_users_reset_token
      ON users (reset_password_token)
      WHERE reset_password_token IS NOT NULL;
  `);

  console.log('✅ Patch 001 applied successfully.');
  process.exit(0);
};

connectDB().then(patch).catch((err) => {
  console.error('❌ Patch 001 failed:', err.message);
  process.exit(1);
});
