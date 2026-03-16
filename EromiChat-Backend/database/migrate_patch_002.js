/**
 * migrate_patch_002.js  — Avatar URL + Performance Indexes
 *
 * Adds:
 *   1. avatar_url column to users table
 *   2. Composite index on messages (sender_id, receiver_id) for inbox query
 *   3. Index on messages (receiver_id, is_read) for unread count queries
 *   4. Index on events (event_date) for the scheduler's time-window query
 *   5. Index on notifications (user_id, created_at) for sorted fetch
 *
 * Run ONCE on your existing DB:
 *   node backend/database/migrate_patch_002.js
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const { query, connectDB } = require('./db');

const patch = async () => {
  console.log('🔄 Applying patch 002: avatar_url + performance indexes...');

  // ── avatar_url column ──────────────────────────────────────────────────
  await query(`
    ALTER TABLE users
      ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(500);
  `);

  // ── Inbox query performance ────────────────────────────────────────────
  // Covers: WHERE (sender_id = $1 OR receiver_id = $1)
  await query(`
    CREATE INDEX IF NOT EXISTS idx_messages_sender_receiver
      ON messages (sender_id, receiver_id);
  `);

  // Covers: WHERE receiver_id = $1 AND is_read = FALSE (unread badge count)
  await query(`
    CREATE INDEX IF NOT EXISTS idx_messages_receiver_unread
      ON messages (receiver_id, is_read)
      WHERE is_read = FALSE;
  `);

  // ── Event scheduler query ──────────────────────────────────────────────
  // Covers: WHERE event_date BETWEEN ... AND ...
  await query(`
    CREATE INDEX IF NOT EXISTS idx_events_event_date
      ON events (event_date);
  `);

  // ── Notifications sorted fetch ─────────────────────────────────────────
  await query(`
    CREATE INDEX IF NOT EXISTS idx_notifications_user_created
      ON notifications (user_id, created_at DESC);
  `);

  // ── Blocked users lookup (both directions) ─────────────────────────────
  await query(`
    CREATE INDEX IF NOT EXISTS idx_blocked_users_blocked_id
      ON blocked_users (blocked_id);
  `);

  console.log('✅ Patch 002 applied successfully.');
  process.exit(0);
};

connectDB().then(patch).catch((err) => {
  console.error('❌ Patch 002 failed:', err.message);
  process.exit(1);
});
