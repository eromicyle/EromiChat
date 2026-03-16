require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const { query, connectDB } = require('./db');

const migrate = async () => {
  console.log('🔄 Running EromiChat database migrations...');

  await query(`
    CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
  `);

  // ─── Users ───────────────────────────────────────────────────────────────
  await query(`
    CREATE TABLE IF NOT EXISTS users (
      id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      email           VARCHAR(255) UNIQUE NOT NULL,
      username        VARCHAR(50) UNIQUE NOT NULL,
      password_hash   VARCHAR(255) NOT NULL,
      bio             TEXT,
      courses         TEXT[],
      department      VARCHAR(100),
      is_verified     BOOLEAN DEFAULT FALSE,
      is_admin        BOOLEAN DEFAULT FALSE,
      is_banned       BOOLEAN DEFAULT FALSE,
      verification_token  VARCHAR(255),
      token_expires_at    TIMESTAMPTZ,
      refresh_token       VARCHAR(255),
      created_at      TIMESTAMPTZ DEFAULT NOW(),
      updated_at      TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  // ─── Channels ────────────────────────────────────────────────────────────
  await query(`
    CREATE TABLE IF NOT EXISTS channels (
      id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      name        VARCHAR(100) UNIQUE NOT NULL,
      description TEXT,
      type        VARCHAR(50) NOT NULL DEFAULT 'general',
      created_by  UUID REFERENCES users(id) ON DELETE SET NULL,
      created_at  TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  // ─── Posts ───────────────────────────────────────────────────────────────
  await query(`
    CREATE TABLE IF NOT EXISTS posts (
      id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      user_id      UUID REFERENCES users(id) ON DELETE CASCADE,
      channel_id   UUID REFERENCES channels(id) ON DELETE CASCADE,
      content      TEXT NOT NULL,
      is_anonymous BOOLEAN DEFAULT FALSE,
      upvotes      INT DEFAULT 0,
      downvotes    INT DEFAULT 0,
      created_at   TIMESTAMPTZ DEFAULT NOW(),
      updated_at   TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  // ─── Post Votes ───────────────────────────────────────────────────────────
  await query(`
    CREATE TABLE IF NOT EXISTS post_votes (
      id        UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      post_id   UUID REFERENCES posts(id) ON DELETE CASCADE,
      user_id   UUID REFERENCES users(id) ON DELETE CASCADE,
      vote_type VARCHAR(10) NOT NULL CHECK (vote_type IN ('up', 'down')),
      created_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(post_id, user_id)
    );
  `);

  // ─── Comments ────────────────────────────────────────────────────────────
  await query(`
    CREATE TABLE IF NOT EXISTS comments (
      id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      post_id      UUID REFERENCES posts(id) ON DELETE CASCADE,
      user_id      UUID REFERENCES users(id) ON DELETE CASCADE,
      content      TEXT NOT NULL,
      is_anonymous BOOLEAN DEFAULT FALSE,
      created_at   TIMESTAMPTZ DEFAULT NOW(),
      updated_at   TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  // ─── Direct Messages ─────────────────────────────────────────────────────
  await query(`
    CREATE TABLE IF NOT EXISTS messages (
      id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      sender_id   UUID REFERENCES users(id) ON DELETE CASCADE,
      receiver_id UUID REFERENCES users(id) ON DELETE CASCADE,
      content     TEXT,
      is_read     BOOLEAN DEFAULT FALSE,
      created_at  TIMESTAMPTZ DEFAULT NOW(),
      expires_at  TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '45 days')
    );
  `);

  // ─── Voice Messages ───────────────────────────────────────────────────────
  await query(`
    CREATE TABLE IF NOT EXISTS voice_messages (
      id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      sender_id   UUID REFERENCES users(id) ON DELETE CASCADE,
      receiver_id UUID REFERENCES users(id) ON DELETE CASCADE,
      audio_url   VARCHAR(500) NOT NULL,
      duration    INT,
      is_read     BOOLEAN DEFAULT FALSE,
      created_at  TIMESTAMPTZ DEFAULT NOW(),
      expires_at  TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '45 days')
    );
  `);

  // ─── Marketplace Items ────────────────────────────────────────────────────
  await query(`
    CREATE TABLE IF NOT EXISTS marketplace_items (
      id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      seller_id   UUID REFERENCES users(id) ON DELETE CASCADE,
      title       VARCHAR(200) NOT NULL,
      description TEXT,
      price       NUMERIC(10, 2) NOT NULL,
      image_url   VARCHAR(500),
      is_sold     BOOLEAN DEFAULT FALSE,
      created_at  TIMESTAMPTZ DEFAULT NOW(),
      updated_at  TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  // ─── Events ──────────────────────────────────────────────────────────────
  await query(`
    CREATE TABLE IF NOT EXISTS events (
      id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      creator_id  UUID REFERENCES users(id) ON DELETE CASCADE,
      title       VARCHAR(200) NOT NULL,
      description TEXT,
      location    VARCHAR(300),
      event_date  TIMESTAMPTZ NOT NULL,
      created_at  TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  // ─── Event RSVPs ─────────────────────────────────────────────────────────
  await query(`
    CREATE TABLE IF NOT EXISTS event_rsvps (
      id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      event_id   UUID REFERENCES events(id) ON DELETE CASCADE,
      user_id    UUID REFERENCES users(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(event_id, user_id)
    );
  `);

  // ─── Reports ─────────────────────────────────────────────────────────────
  await query(`
    CREATE TABLE IF NOT EXISTS reports (
      id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      reporter_id UUID REFERENCES users(id) ON DELETE CASCADE,
      target_id   UUID NOT NULL,
      target_type VARCHAR(50) NOT NULL CHECK (target_type IN ('post', 'comment', 'user', 'message')),
      reason      TEXT NOT NULL,
      status      VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'resolved')),
      created_at  TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  // ─── Blocked Users ────────────────────────────────────────────────────────
  await query(`
    CREATE TABLE IF NOT EXISTS blocked_users (
      id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      blocker_id UUID REFERENCES users(id) ON DELETE CASCADE,
      blocked_id UUID REFERENCES users(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(blocker_id, blocked_id)
    );
  `);

  // ─── Polls ────────────────────────────────────────────────────────────────
  await query(`
    CREATE TABLE IF NOT EXISTS polls (
      id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      post_id    UUID REFERENCES posts(id) ON DELETE CASCADE,
      question   TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS poll_options (
      id      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      poll_id UUID REFERENCES polls(id) ON DELETE CASCADE,
      text    VARCHAR(200) NOT NULL,
      votes   INT DEFAULT 0
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS poll_votes (
      id        UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      poll_id   UUID REFERENCES polls(id) ON DELETE CASCADE,
      option_id UUID REFERENCES poll_options(id) ON DELETE CASCADE,
      user_id   UUID REFERENCES users(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(poll_id, user_id)
    );
  `);

  // ─── Notifications ────────────────────────────────────────────────────────
  await query(`
    CREATE TABLE IF NOT EXISTS notifications (
      id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      user_id     UUID REFERENCES users(id) ON DELETE CASCADE,
      type        VARCHAR(50) NOT NULL CHECK (type IN (
                    'new_message',
                    'new_comment',
                    'post_vote',
                    'mention',
                    'event_reminder',
                    'poll_vote',
                    'system'
                  )),
      title       VARCHAR(200) NOT NULL,
      body        TEXT NOT NULL,
      data        JSONB DEFAULT '{}',
      is_read     BOOLEAN DEFAULT FALSE,
      created_at  TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  // ─── FCM Tokens (push notifications) ─────────────────────────────────────
  await query(`
    CREATE TABLE IF NOT EXISTS fcm_tokens (
      id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      user_id    UUID REFERENCES users(id) ON DELETE CASCADE,
      token      VARCHAR(500) NOT NULL,
      device     VARCHAR(100),
      created_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(user_id, token)
    );
  `);

  // ─── Indexes ──────────────────────────────────────────────────────────────
  await query(`CREATE INDEX IF NOT EXISTS idx_posts_channel ON posts(channel_id);`);
  await query(`CREATE INDEX IF NOT EXISTS idx_posts_user ON posts(user_id);`);
  await query(`CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(post_id);`);
  await query(`CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender_id);`);
  await query(`CREATE INDEX IF NOT EXISTS idx_messages_receiver ON messages(receiver_id);`);
  await query(`CREATE INDEX IF NOT EXISTS idx_messages_expires ON messages(expires_at);`);
  await query(`CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);`);
  await query(`CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(user_id, is_read);`);
  await query(`CREATE INDEX IF NOT EXISTS idx_fcm_tokens_user ON fcm_tokens(user_id);`);

  // ─── Seed Default Channels ────────────────────────────────────────────────
  const defaultChannels = [
    { name: 'general', description: 'General university discussions', type: 'general' },
    { name: 'confessions', description: 'Anonymous confessions', type: 'anonymous' },
    { name: 'events', description: 'Campus events and announcements', type: 'general' },
    { name: 'lost-and-found', description: 'Lost or found items on campus', type: 'general' },
    { name: 'marketplace', description: 'Buy and sell items', type: 'marketplace' },
    { name: 'study-groups', description: 'Find study partners', type: 'study' },
  ];

  for (const ch of defaultChannels) {
    await query(`
      INSERT INTO channels (name, description, type)
      VALUES ($1, $2, $3)
      ON CONFLICT (name) DO NOTHING;
    `, [ch.name, ch.description, ch.type]);
  }

  console.log('✅ Migrations complete. Default channels seeded.');
  process.exit(0);
};

connectDB().then(migrate).catch((err) => {
  console.error('❌ Migration failed:', err.message);
  process.exit(1);
});
