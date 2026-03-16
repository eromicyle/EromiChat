<p align="center">
  <h1 align="center">EromiChat</h1>
  <p align="center">
    <strong>Semi-Anonymous Student Communication Platform for COMSATS University</strong>
  </p>
  <p align="center">
    <img src="https://img.shields.io/badge/Node.js-20+-339933?logo=node.js&logoColor=white" alt="Node.js">
    <img src="https://img.shields.io/badge/React_Native-Expo_55-61DAFB?logo=react&logoColor=white" alt="React Native">
    <img src="https://img.shields.io/badge/PostgreSQL-15+-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL">
    <img src="https://img.shields.io/badge/Redis-7+-DC382D?logo=redis&logoColor=white" alt="Redis">
    <img src="https://img.shields.io/badge/Socket.IO-4-010101?logo=socket.io&logoColor=white" alt="Socket.IO">
    <img src="https://img.shields.io/badge/Version-1.1.0-green" alt="Version">
  </p>
  <p align="center">
    <a href="#quick-start">Quick Start</a> &bull;
    <a href="#features">Features</a> &bull;
    <a href="#tech-stack">Tech Stack</a> &bull;
    <a href="#api-reference">API Reference</a> &bull;
    <a href="docs/">Documentation</a>
  </p>
</p>

---

## Overview

EromiChat is a privacy-first communication platform built for COMSATS University students. Only `@comsats.edu.pk` emails can register. Users choose a pseudonymous username — real identities are never shown publicly.

**Key Highlights:**
- Real-time messaging with typing indicators and read receipts
- Channel-based posts with anonymous posting, @mentions, and voting
- Campus marketplace, events, polls, lost & found, and study groups
- JWT access + refresh token rotation with Redis-backed blacklisting
- Structured logging, crash reporting, and environment validation

**Version:** 1.1.0 (Production-Ready) &bull; **Last Updated:** March 2026

---

## Quick Start

### Prerequisites

| Tool | Version | Purpose |
|------|---------|---------|
| Node.js | 20+ | Runtime |
| PostgreSQL | 15+ | Database |
| Redis | 7+ | Cache, sessions, rate limiting |
| Expo CLI | Latest | Mobile development |

### 1. Clone & Install

```bash
git clone <repo-url> && cd EromiChat

# Backend
cd EromiChat-Backend && npm install

# Mobile
cd ../EromiChat-Mobile && npm install
```

### 2. Configure Environment

```bash
# Backend
cd EromiChat-Backend
cp .env.example .env
# Edit .env with your values (see .env.example for all options)
```

Generate JWT secrets:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 3. Setup Database

```bash
cd EromiChat-Backend

# Create database
psql -U postgres -c "CREATE DATABASE eromichat;"

# Run migrations (creates tables, indexes, seeds 6 default channels)
node database/migrate.js
node database/migrate_patch_001.js
node database/migrate_patch_002.js
```

### 4. Run

```bash
# Terminal 1 — Backend
cd EromiChat-Backend
npm run dev

# Terminal 2 — Mobile
cd EromiChat-Mobile
npx expo start
```

### 5. Connect Mobile to Backend

Edit `EromiChat-Mobile/constants/index.js`:

```javascript
// Android Emulator
export const API_URL    = 'http://10.0.2.2:5000/api';
export const SOCKET_URL = 'http://10.0.2.2:5000';

// Physical device — use your machine's LAN IP
// export const API_URL    = 'http://192.168.1.x:5000/api';
// export const SOCKET_URL = 'http://192.168.1.x:5000';
```

Verify backend is running:
```bash
curl http://localhost:5000/health
# {"status":"ok","app":"EromiChat","timestamp":"..."}
```

---

## Features

### Communication
- **Real-Time DMs** — Socket.IO messaging with typing indicators, read receipts, and load-more pagination
- **Channel Posts** — Topic-based feeds (general, confessions, events, marketplace, lost & found, study groups)
- **Anonymous Posting** — Toggle anonymity per post/comment — author identity is never revealed
- **@Mentions** — Live autocomplete dropdown with push notifications to mentioned users
- **Voting** — Upvote/downvote system on posts

### Campus Life
- **Marketplace** — Buy/sell listings with image upload, search, and price filtering
- **Events** — Create campus events with RSVP tracking and automated reminders (15-min cron)
- **Polls** — Create polls with 2-10 options and animated progress bars
- **Lost & Found** — Report and search for lost/found items
- **Study Partners** — Find study groups by course

### Security & Reliability
- **JWT Token Rotation** — 15-minute access tokens with automatic refresh
- **Token Blacklisting** — Redis-backed blacklist on logout (prevents token reuse)
- **XSS Protection** — All request bodies sanitized via `content_sanitizer` middleware
- **User-Based Rate Limiting** — Per-user limits (not just IP) for authenticated routes
- **Environment Validation** — Missing env vars caught at startup, not runtime
- **Structured Logging** — Winston logger with file rotation and log levels
- **Crash Reporting** — Sentry integration on both backend and mobile
- **Signed S3 URLs** — Private file access via pre-signed URLs (no public-read)
- **Message Auto-Expiry** — DMs automatically purged after 45 days

---

## Tech Stack

### Backend

| Component | Technology |
|-----------|-----------|
| Runtime | Node.js + Express.js |
| Database | PostgreSQL 15+ (raw parameterized queries) |
| Cache | Redis 7+ (sessions, rate limiting, JWT blacklist) |
| Real-Time | Socket.IO 4 with Redis adapter |
| Auth | JWT (bcrypt cost 12, access + refresh rotation) |
| File Storage | AWS S3 (signed URLs via SDK v3) |
| Push Notifications | Firebase Cloud Messaging (HTTP v1 API) |
| Logging | Winston (structured, file rotation) |
| Monitoring | Sentry |
| Scheduling | node-cron (event reminders, message cleanup) |

### Mobile

| Component | Technology |
|-----------|-----------|
| Framework | React Native (Expo SDK 55) |
| State Management | Zustand (with AsyncStorage persistence) |
| HTTP Client | Axios (interceptors, race-condition-safe token refresh) |
| Real-Time | Socket.IO client |
| Navigation | React Navigation v6 (deep linking) |
| Push Notifications | Expo Notifications + FCM |
| Error Handling | React Error Boundary + Sentry |

---

## Project Structure

```
EromiChat/
├── EromiChat-Backend/           # Node.js API server
│   ├── controllers/             # Route handlers (auth, posts, messages, etc.)
│   ├── database/                # PostgreSQL pool + migration scripts
│   ├── middleware/               # Auth, rate limiting, XSS sanitizer, validators
│   ├── models/                  # Database query layer
│   ├── routes/                  # Express route definitions
│   ├── services/                # Business logic (notifications, cleanup, scheduler)
│   ├── socket/                  # Socket.IO handlers + rate limiter
│   ├── utils/                   # JWT, S3 upload, logger, env validation, email
│   ├── app.js                   # Express setup + middleware
│   └── server.js                # HTTP server + Socket.IO + cron init
│
├── EromiChat-Mobile/            # React Native Expo app
│   ├── screens/                 # All app screens (auth, channels, messages, etc.)
│   ├── components/              # Reusable UI (Avatar, MessageBubble, PostCard, etc.)
│   ├── store/                   # Zustand stores (auth, messages, notifications)
│   ├── services/                # API client, socket service, auth service
│   ├── hooks/                   # Custom hooks (debounce, image upload, pagination)
│   ├── navigation/              # React Navigation (root, auth, app stacks)
│   ├── theme/                   # Colors, spacing, typography
│   └── App.js                   # Entry point
│
├── EromiChat-Admin/             # Standalone HTML admin dashboard
└── docs/                        # Complete documentation suite
```

---

## Environment Variables

### Required (Backend)

```env
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:3000

# Database (use DATABASE_URL or individual vars)
DATABASE_URL=postgresql://user:pass@localhost:5432/eromichat
# OR
DB_HOST=localhost
DB_PORT=5432
DB_NAME=eromichat
DB_USER=postgres
DB_PASSWORD=yourpassword

# Redis
REDIS_URL=redis://localhost:6379

# JWT
JWT_SECRET=<64-char-random-hex>
JWT_REFRESH_SECRET=<64-char-random-hex>
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=30d

# Email (use Mailtrap for dev)
SMTP_HOST=smtp.mailtrap.io
SMTP_PORT=587
SMTP_USER=your_user
SMTP_PASS=your_pass
EMAIL_FROM=noreply@eromichat.app
APP_NAME=EromiChat

# University domain
ALLOWED_EMAIL_DOMAIN=comsats.edu.pk
```

### Optional

```env
# AWS S3 (leave blank — upload fails gracefully)
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_S3_BUCKET=eromichat-dev

# Firebase (leave blank — push notifications skipped)
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=

# Sentry (leave blank — crash reporting disabled)
SENTRY_DSN=

# Rate limiting
AUTH_RATE_LIMIT_MAX=10
RATE_LIMIT_MAX=100
```

See `.env.example` for the full template with descriptions.

---

## API Reference

All routes except public auth endpoints require `Authorization: Bearer <accessToken>`.

### Auth
```
POST   /api/auth/register          { email, username, password }
GET    /api/auth/verify/:token
POST   /api/auth/login             { email, password }
POST   /api/auth/refresh           { refreshToken }
POST   /api/auth/logout
POST   /api/auth/forgot-password   { email }
POST   /api/auth/reset-password    { token, newPassword }
```

### Channels
```
GET    /api/channels
GET    /api/channels/:channelId
POST   /api/channels               (admin) { name, description, type }
DELETE /api/channels/:channelId    (admin)
```

### Posts
```
GET    /api/posts/channel/:channelId?page=1&limit=20
POST   /api/posts                  { channelId, content, is_anonymous, image_url? }
DELETE /api/posts/:postId
POST   /api/posts/:postId/vote     { vote_type: 'up'|'down' }
GET    /api/posts/:postId/comments?page=1
POST   /api/posts/:postId/comments { content, is_anonymous }
```

### Messages
```
GET    /api/messages/inbox
GET    /api/messages/:userId?page=1&limit=50
POST   /api/messages               { receiverId, content }
```

### Marketplace
```
GET    /api/marketplace?page=1&search=book&min_price=100&max_price=500
GET    /api/marketplace/my-listings
GET    /api/marketplace/:id
POST   /api/marketplace            { title, description, price, image_url? }
PUT    /api/marketplace/:id
PATCH  /api/marketplace/:id/sold
DELETE /api/marketplace/:id
```

### Events
```
GET    /api/events?upcoming=true
GET    /api/events/my-events
GET    /api/events/:id
POST   /api/events                 { title, description, location, event_date }
PUT    /api/events/:id
DELETE /api/events/:id
POST   /api/events/:id/rsvp
DELETE /api/events/:id/rsvp
GET    /api/events/:id/rsvps
```

### Polls
```
GET    /api/polls/channel/:channelId
GET    /api/polls/:pollId
POST   /api/polls                  { channel_id, question, options: string[] }
POST   /api/polls/:pollId/vote     { option_id }
DELETE /api/polls/:pollId
```

### Notifications
```
GET    /api/notifications?unread=false
GET    /api/notifications/unread-count
PATCH  /api/notifications/read-all
PATCH  /api/notifications/:id/read
DELETE /api/notifications/clear-all
DELETE /api/notifications/:id
POST   /api/notifications/fcm-token  { token, device }
DELETE /api/notifications/fcm-token  { token }
```

### User
```
GET    /api/user/profile
GET    /api/user/search?q=ham&limit=5
GET    /api/user/:username
PUT    /api/user/profile           { bio?, courses?, department?, avatar_url? }
POST   /api/user/:userId/block
DELETE /api/user/:userId/block
```

### Reports (Admin)
```
POST   /api/reports                { target_id, target_type, reason }
GET    /api/reports?status=pending
PATCH  /api/reports/:id            { status: 'resolved'|'reviewed' }
PUT    /api/reports/:userId/ban
PUT    /api/reports/:userId/unban
```

### Upload & Health
```
POST   /api/upload                 multipart/form-data (file + folder)
GET    /health                     (no auth)
```

For detailed examples with request/response bodies, see [docs/API.md](docs/API.md).

---

## Admin Dashboard

The admin dashboard is a standalone HTML file — no build step required.

```bash
# Open directly in browser
open EromiChat-Admin/dashboard.html          # macOS
xdg-open EromiChat-Admin/dashboard.html     # Linux
```

Update `API_BASE` in the file (~line 460) to point to your backend:
```javascript
const API_BASE = 'http://localhost:5000/api';
```

### Make yourself an admin

```sql
psql -U postgres -d eromichat
UPDATE users SET is_admin = TRUE WHERE email = 'youremail@comsats.edu.pk';
```

---

## Database

PostgreSQL with raw parameterized queries (no ORM).

**16 tables:** users, posts, messages, channels, comments, post_votes, events, event_rsvps, marketplace_items, polls, poll_options, poll_votes, notifications, fcm_tokens, blocked_users, reports

| Design Decision | Details |
|----------------|---------|
| UUID primary keys | Prevents ID enumeration attacks |
| Message auto-expiry | DMs purged after 45 days via daily cron |
| Composite indexes | Optimized for inbox, channel feeds, and unread queries |
| Foreign key cascades | Deleting a user cascades to their posts, messages, etc. |
| Unique constraints | One vote per user per post, one block per user pair |

For full schema, relationships, and query patterns, see [docs/DATABASE.md](docs/DATABASE.md).

---

## Socket.IO Events

| Event | Direction | Description |
|-------|-----------|-------------|
| `message:send` | Client -> Server | Send a direct message |
| `message:received` | Server -> Client | New message notification |
| `message:typing` | Bidirectional | Typing indicator toggle |
| `message:read` | Client -> Server | Mark messages as read |
| `post:new` | Server -> Client | New post in joined channel |
| `notification:new` | Server -> Client | New notification |
| `notification:ack` | Client -> Server | Mark notification as read |

The Socket.IO server uses a Redis adapter for horizontal scaling across multiple instances.

---

## Testing

### Quick API Test

```bash
# Register
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@comsats.edu.pk","username":"testuser","password":"Test1234"}'

# Login (after email verification)
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@comsats.edu.pk","password":"Test1234"}'

# Health check
curl http://localhost:5000/health
```

### Manual Test Flows

1. **Auth** -- Register -> verify email (Mailtrap) -> login -> forgot/reset password
2. **Real-time Chat** -- Two users, send messages, verify typing indicators and read receipts
3. **Anonymous Posts** -- Create post with anon toggle, verify author hidden
4. **@Mentions** -- Type `@` in post/comment, select autocomplete, verify push notification
5. **Marketplace** -- Create listing with image, verify search and filtering

---

## Troubleshooting

| Issue | Solution |
|-------|---------|
| `EADDRINUSE :::5000` | Kill the process on port 5000: `lsof -i :5000` then `kill -9 <PID>` |
| `ECONNREFUSED 127.0.0.1:5432` | Start PostgreSQL: `sudo systemctl start postgresql` |
| `ECONNREFUSED 127.0.0.1:6379` | Start Redis: `redis-server` |
| `Network request failed` (Expo) | Use `10.0.2.2` for Android emulator, LAN IP for physical devices |
| Email not arriving | Check Mailtrap inbox (dev) or spam folder |
| Socket not connecting | Ensure `SOCKET_URL` matches backend host without `/api` path |
| `Too many requests` in dev | Raise `RATE_LIMIT_MAX` in `.env` |
| Missing env var at startup | Check `.env.example` for required variables |

For detailed troubleshooting, see [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md).

---

## Production Checklist

- [ ] `NODE_ENV=production`
- [ ] JWT secrets are 64+ random characters (regenerated from scratch)
- [ ] Real SMTP provider (SendGrid, Postmark, or AWS SES)
- [ ] AWS S3 bucket with correct IAM permissions
- [ ] Firebase project configured for push notifications
- [ ] PostgreSQL hosted (Supabase, Railway, or RDS)
- [ ] Redis hosted (Upstash or Railway)
- [ ] CORS origin set to actual domain (not wildcard)
- [ ] `API_URL` and `SOCKET_URL` point to production domain
- [ ] Sentry DSN configured for error monitoring
- [ ] All migrations run on production database
- [ ] At least one admin user set
- [ ] Deep links tested end-to-end on real device
- [ ] `eas build` completed and app submitted to stores

For full deployment guides (Heroku, AWS, Docker), see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

---

## Documentation

Complete documentation is available in the [`docs/`](docs/) directory:

| Document | Description |
|----------|-------------|
| [INDEX.md](docs/INDEX.md) | Documentation navigation and learning paths |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | System design, data flow, component structure |
| [API.md](docs/API.md) | Complete REST API reference with examples |
| [DATABASE.md](docs/DATABASE.md) | Schema design, relationships, indexes, queries |
| [SECURITY.md](docs/SECURITY.md) | Auth flows, XSS protection, rate limiting, OWASP compliance |
| [SETUP.md](docs/SETUP.md) | Step-by-step installation guide |
| [DEPLOYMENT.md](docs/DEPLOYMENT.md) | Deploy to Heroku, AWS, Docker |
| [MOBILE_APP.md](docs/MOBILE_APP.md) | React Native architecture and patterns |
| [TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md) | Common issues and solutions |

---

## License

This project is proprietary software developed for COMSATS University.

---

## Default Channels

Seeded automatically during database migration:

| Channel | Description |
|---------|-------------|
| `general` | General discussions |
| `confessions` | Anonymous confessions |
| `events` | Campus events |
| `lost-and-found` | Lost and found items |
| `marketplace` | Buy/sell items |
| `study-groups` | Study partner matching |

---

<p align="center">
  <strong>EromiChat v1.1.0</strong> &mdash; Built for COMSATS University students
</p>
