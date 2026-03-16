# EromiChat - Database Schema & Design

**Database:** PostgreSQL 12+
**ORM:** None (raw parameterized queries for performance)
**Migrations:** Versioned SQL files in `database/`

---

## 📊 Core Tables

### Users

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  username VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  avatar_url VARCHAR(500),
  bio TEXT,
  courses TEXT[],  -- ARRAY type for course list

  is_verified BOOLEAN DEFAULT FALSE,
  is_admin BOOLEAN DEFAULT FALSE,
  is_banned BOOLEAN DEFAULT FALSE,

  refresh_token VARCHAR(500),  -- Rotated on each refresh
  token_expires_at TIMESTAMP,  -- Email verification token expiry

  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for fast lookups
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
CREATE UNIQUE INDEX idx_users_email_verified ON users(email) WHERE is_verified = TRUE;
```

### Posts

```sql
CREATE TABLE posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id UUID NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  content TEXT NOT NULL,
  image_url VARCHAR(500),
  is_anonymous BOOLEAN DEFAULT FALSE,

  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_posts_channel ON posts(channel_id);
CREATE INDEX idx_posts_author ON posts(author_id);
CREATE INDEX idx_posts_created ON posts(created_at DESC);
```

### Messages

```sql
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  content TEXT,
  image_url VARCHAR(500),

  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMP,

  created_at TIMESTAMP DEFAULT NOW(),
  expires_at TIMESTAMP DEFAULT NOW() + INTERVAL '45 days'
);

-- Allow only viewing conversation with other party
CREATE INDEX idx_messages_sender_receiver ON messages(sender_id, receiver_id);
CREATE INDEX idx_messages_receiver_unread ON messages(receiver_id, is_read) WHERE is_read = FALSE;

-- Auto-purge old messages
CREATE TRIGGER purge_expired_messages
AFTER INSERT ON messages
FOR EACH ROW
EXECUTE FUNCTION cleanup_expired_messages();
```

### Channels

```sql
CREATE TABLE channels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) UNIQUE NOT NULL,  -- 'general', 'confessions', 'marketplace'
  description TEXT,
  icon_emoji VARCHAR(10),

  created_at TIMESTAMP DEFAULT NOW()
);

INSERT INTO channels (name, description, icon_emoji) VALUES
  ('general', 'General discussions', '💬'),
  ('confessions', 'Anonymous confessions', '🤐'),
  ('marketplace', 'Buy/sell items', '🛍️'),
  ('events', 'Campus events', '🎉'),
  ('lost-found', 'Lost and found items', '🔍');
```

### Comments

```sql
CREATE TABLE comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  content TEXT NOT NULL,
  is_anonymous BOOLEAN DEFAULT FALSE,

  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_comments_post ON comments(post_id);
CREATE INDEX idx_comments_author ON comments(author_id);
```

### Post Votes

```sql
CREATE TABLE post_votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  vote_type SMALLINT NOT NULL,  -- 1 = upvote, -1 = downvote

  created_at TIMESTAMP DEFAULT NOW(),

  UNIQUE(post_id, user_id)  -- One vote per user per post
);

CREATE INDEX idx_post_votes_post ON post_votes(post_id);
```

---

## 🏢 Business Logic Tables

### Events

```sql
CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  description TEXT,

  organizer_id UUID NOT NULL REFERENCES users(id),
  event_date TIMESTAMP NOT NULL,
  location VARCHAR(255),

  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_events_date ON events(event_date);
CREATE INDEX idx_events_organizer ON events(organizer_id);
```

### Event RSVPs

```sql
CREATE TABLE event_rsvps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  status VARCHAR(20) NOT NULL,  -- 'going', 'interested', 'not_going'
  created_at TIMESTAMP DEFAULT NOW(),

  UNIQUE(event_id, user_id)
);
```

### Marketplace Items

```sql
CREATE TABLE marketplace_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  title VARCHAR(255) NOT NULL,
  description TEXT,
  category VARCHAR(50) NOT NULL,  -- 'electronics', 'books', 'furniture'

  price DECIMAL(10, 2) NOT NULL,
  condition VARCHAR(50) NOT NULL,  -- 'new', 'like_new', 'good', 'fair'
  image_url VARCHAR(500),

  is_sold BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_marketplace_seller ON marketplace_items(seller_id);
CREATE INDEX idx_marketplace_category ON marketplace_items(category);
CREATE INDEX idx_marketplace_sold ON marketplace_items(is_sold);
```

### Polls

```sql
CREATE TABLE polls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL REFERENCES users(id),

  question VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE poll_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id UUID NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  text VARCHAR(255) NOT NULL,
  position SMALLINT NOT NULL  -- Display order
);

CREATE TABLE poll_votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  option_id UUID NOT NULL REFERENCES poll_options(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(option_id, user_id)  -- One vote per user
);
```

---

## 🔔 Notifications & Privacy

### Notifications

```sql
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  type VARCHAR(50),  -- 'message', 'post_comment', 'post_vote', 'event_reminder'
  title VARCHAR(255),
  message TEXT,

  related_id UUID,  -- ID of post/message/event that triggered notification

  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_unread ON notifications(user_id, is_read);
```

### FCM Tokens

```sql
CREATE TABLE fcm_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  token VARCHAR(500) NOT NULL UNIQUE,  -- Firebase Cloud Messaging token
  device_type VARCHAR(20),  -- 'ios', 'android'

  created_at TIMESTAMP DEFAULT NOW(),
  last_used TIMESTAMP DEFAULT NOW()
);
```

### Blocked Users

```sql
CREATE TABLE blocked_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blocker_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(blocker_id, blocked_id)
);
```

### Reports

```sql
CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES users(id),

  reported_type VARCHAR(50) NOT NULL,  -- 'post', 'comment', 'user', 'message'
  reported_id UUID NOT NULL,

  reason VARCHAR(100) NOT NULL,  -- 'inappropriate_content', 'harassment', 'spam'
  details TEXT,

  status VARCHAR(20) DEFAULT 'pending',  -- 'pending', 'reviewed', 'action_taken', 'dismissed'
  admin_notes TEXT,

  created_at TIMESTAMP DEFAULT NOW(),
  reviewed_at TIMESTAMP
);
```

---

## 📈 Relationships Diagram

```
┌─────────────┐
│   users     │
└──────┬──────┘
       │ 1-to-many
       ├──> posts.author_id
       ├──> messages.sender_id
       ├──> messages.receiver_id
       ├──> comments.author_id
       ├──> post_votes.user_id
       ├──> events.organizer_id
       ├──> event_rsvps.user_id
       ├──> marketplace_items.seller_id
       ├──> notifications.user_id
       ├──> blocked_users.blocker_id
       └──> reports.reporter_id

┌──────────────┐
│  posts       │
├──────────────┤
│ channel_id   │────> channels.id
│ author_id    │────> users.id
└──────┬───────┘
       │ 1-to-many
       ├──> comments.post_id
       ├──> post_votes.post_id
       └──> reports.reported_id (where type='post')
```

---

## 🔑 Key Design Decisions

### 1. UUID Primary Keys

```sql
id UUID PRIMARY KEY DEFAULT gen_random_uuid()
```

**Why?**
- Prevents ID enumeration attacks
- Database-independent (can shard/replicate safely)
- Globally unique across all databases

### 2. Soft Deletes (Optional)

```sql
-- Posts can be archived without losing data
ALTER TABLE posts ADD COLUMN deleted_at TIMESTAMP;

-- Query only non-deleted posts
SELECT * FROM posts WHERE deleted_at IS NULL;
```

### 3. Automatic Timestamps

```sql
created_at TIMESTAMP DEFAULT NOW(),
updated_at TIMESTAMP DEFAULT NOW()
```

**Trigger to update `updated_at`:**
```sql
CREATE TRIGGER update_posts_updated_at
BEFORE UPDATE ON posts
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

### 4. Message Auto-Expiry

```sql
expires_at TIMESTAMP DEFAULT NOW() + INTERVAL '45 days'
```

**Cleanup query:**
```sql
DELETE FROM messages WHERE expires_at < NOW();
```

---

## 📊 Query Patterns

### Get Inbox (DM List)

```sql
SELECT
  u.id, u.username, u.avatar_url,
  m.content as last_message,
  m.created_at as last_message_time,
  COUNT(CASE WHEN m.is_read = FALSE THEN 1 END) as unread_count
FROM messages m
JOIN users u ON m.sender_id = u.id
WHERE m.receiver_id = $1
GROUP BY u.id, m.id
ORDER BY m.created_at DESC
LIMIT 50;
```

### Get Channel Posts with Vote Count

```sql
SELECT
  p.id, p.content, p.author_id, u.username,
  COUNT(CASE WHEN pv.vote_type = 1 THEN 1 END) as upvotes,
  COUNT(CASE WHEN pv.vote_type = -1 THEN 1 END) as downvotes,
  COUNT(c.id) as comment_count
FROM posts p
LEFT JOIN users u ON p.author_id = u.id
LEFT JOIN post_votes pv ON p.id = pv.post_id
LEFT JOIN comments c ON p.id = c.post_id
WHERE p.channel_id = $1 AND p.deleted_at IS NULL
GROUP BY p.id, u.id
ORDER BY p.created_at DESC
LIMIT 25 OFFSET $2;
```

### Check User Vote on Post

```sql
SELECT vote_type FROM post_votes
WHERE post_id = $1 AND user_id = $2;
```

---

## 🔒 Security Constraints

### Foreign Key Cascade

```sql
-- Delete user → auto-delete their posts, messages
FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE
```

### Unique Constraints

```sql
-- One vote per user per post
UNIQUE(post_id, user_id)

-- One block relationship per user pair
UNIQUE(blocker_id, blocked_id)
```

### Check Constraints (Optional)

```sql
-- Only allow valid vote types
CHECK (vote_type IN (-1, 1))

-- Only allow valid statuses
CHECK (status IN ('pending', 'reviewed', 'action_taken', 'dismissed'))
```

---

## 📈 Performance Indexes

```sql
-- User lookups
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);

-- Message queries
CREATE INDEX idx_messages_receiver_unread ON messages(receiver_id, is_read);
CREATE INDEX idx_messages_sender_receiver ON messages(sender_id, receiver_id);

-- Post queries
CREATE INDEX idx_posts_channel ON posts(channel_id);
CREATE INDEX idx_posts_created ON posts(created_at DESC);

-- Comments
CREATE INDEX idx_comments_post ON comments(post_id);

-- Notifications
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_unread ON notifications(user_id, is_read);
```

---

## 📊 Database Size Estimation

For 10,000 active users:

| Table | Rows | Size |
|-------|------|------|
| users | 10K | ~2MB |
| posts | 100K | ~20MB |
| messages | 500K | ~50MB |
| comments | 50K | ~5MB |
| notifications | 100K | ~10MB |
| **Total** | **~760K** | **~90MB** |

---

See Also:
- [Architecture - Data Persistence](ARCHITECTURE.md#data-persistence-strategy)
- [Setup - Database Configuration](SETUP.md#database-configuration)
- [Troubleshooting - Database Issues](TROUBLESHOOTING.md#database-issues)
