# EromiChat — Complete Project Guide

## COMSATS University Student Communication Hub

### Version: 1.0.0 (All Patches Applied)

---

## TABLE OF CONTENTS

1. Project Overview
2. Complete Folder Structure
3. Prerequisites
4. Environment Setup
5. Database Setup
6. Running the Backend
7. Running the Mobile App
8. Running the Admin Dashboard
9. Testing Guide
10. File-by-File Changelog
11. API Reference
12. Troubleshooting
13. Production Deployment Checklist

---

### 1. PROJECT OVERVIEW

EromiChat is a semi-anonymous student communication platform for COMSATS University.
Only `@comsats.edu.pk` emails can register. Users choose a pseudonymous username.
Real identities are never shown publicly.

**Tech Stack:**

- Mobile: React Native (Expo SDK 55)
- Backend: Node.js + Express.js
- Database: PostgreSQL 15+
- Cache: Redis 7+
- Real-time: Socket.IO 4
- Auth: JWT (access + refresh token rotation, bcrypt cost 12)
- Storage: AWS S3 (images, audio via multer)
- Push Notifications: Firebase Cloud Messaging (HTTP v1 API via firebase-admin)
- XSS Protection: xss npm package
- Scheduling: node-cron (event reminders)

---

### 2. COMPLETE FOLDER STRUCTURE

**128 files total across backend, mobile, and admin.**

``` txt
eromichat/
│
├── README.md                                    ← this file
│
├── backend/                                     ← Node.js API server
│   ├── package.json                             ← npm install this first
│   ├── .env.example                             ← copy to .env and fill in values
│   ├── .env                                     ← YOUR secrets (never commit this)
│   ├── app.js                                   ← Express setup, middleware, all routes
│   ├── server.js                                ← HTTP server, Socket.IO init, cron start
│   │
│   ├── config/
│   │   └── redis.js                             ← Redis client + setCache / getCache / deleteCache
│   │
│   ├── controllers/
│   │   ├── auth_controller.js                   ← register, verify, login, refresh, logout,
│   │   │                                           forgotPassword, resetPassword
│   │   ├── channel_controller.js                ← getAllChannels, getChannel, createChannel, deleteChannel
│   │   ├── event_controller.js                  ← full CRUD + RSVP + getMyEvents
│   │   ├── marketplace_controller.js            ← full CRUD + markAsSold + getMyListings
│   │   ├── message_controller.js                ← sendMessage, getConversation, getInbox
│   │   ├── notification_controller.js           ← getNotifications, markAsRead, markAllAsRead,
│   │   │                                           registerFcmToken, removeFcmToken
│   │   ├── poll_controller.js                   ← createPoll, getPoll, votePoll,
│   │   │                                           getChannelPolls, deletePoll
│   │   ├── post_controller.js                   ← getChannelPosts, createPost, deletePost,
│   │   │                                           votePost, addComment, getPostComments
│   │   ├── report_controller.js                 ← createReport, getReports, resolveReport,
│   │   │                                           banUser, unbanUser
│   │   ├── user_controller.js                   ← getMyProfile, getPublicProfile, updateMyProfile,
│   │   │                                           blockUser, unblockUser
│   │   └── user_search.js                       ← searchUsers (GET /api/user/search)
│   │
│   ├── database/
│   │   ├── db.js                                ← PostgreSQL pool (pg)
│   │   ├── migrate.js                           ← run FIRST — creates all tables + seeds channels
│   │   ├── migrate_patch_001.js                 ← adds reset_password_token columns
│   │   └── migrate_patch_002.js                 ← adds avatar_url + 5 performance indexes
│   │
│   ├── middleware/
│   │   ├── auth_middleware.js                   ← protect() Redis-cached, adminOnly,
│   │   │                                           invalidateUserCache
│   │   ├── content_sanitizer.js                 ← XSS sanitization for all req.body
│   │   ├── errorHandler.js                      ← global Express error handler
│   │   ├── rateLimiter.js                       ← globalRateLimiter + authRateLimiter
│   │   └── validators/
│   │       ├── auth_validator.js                ← register, login, refresh,
│   │       │                                       forgotPassword, resetPassword
│   │       ├── event_validator.js               ← createEvent, updateEvent
│   │       ├── marketplace_validator.js         ← createItem, updateItem
│   │       ├── message_validator.js             ← sendMessage
│   │       ├── poll_validator.js                ← createPoll
│   │       ├── post_validator.js                ← createPost, addComment
│   │       └── user_validator.js                ← updateProfile
│   │
│   ├── models/
│   │   ├── channel_model.js
│   │   ├── event_model.js
│   │   ├── marketplace_model.js
│   │   ├── message_model.js                     ← send, getConversation, getInbox, purgeExpired
│   │   ├── poll_model.js
│   │   ├── post_model.js
│   │   ├── report_model.js
│   │   └── user_model.js                        ← findById, isBanned, create, updateProfile
│   │
│   ├── routes/
│   │   ├── auth_routes.js                       ← /api/auth/*
│   │   ├── channel_routes.js                    ← /api/channels/*
│   │   ├── event_routes.js                      ← /api/events/*
│   │   ├── marketplace_routes.js                ← /api/marketplace/*
│   │   ├── message_routes.js                    ← /api/messages/*
│   │   ├── notification_routes.js               ← /api/notifications/*
│   │   ├── poll_routes.js                       ← /api/polls/*
│   │   ├── post_routes.js                       ← /api/posts/*
│   │   ├── report_routes.js                     ← /api/reports/*
│   │   ├── upload_route.js                      ← /api/upload (image/audio → S3)
│   │   └── user_routes.js                       ← /api/user/*
│   │
│   ├── services/
│   │   ├── event_scheduler.js                   ← cron: event reminders every 15 min
│   │   └── notification_service.js              ← createNotification, processMentions,
│   │                                               FCM push (HTTP v1), handleNotificationAck
│   │
│   ├── socket/
│   │   ├── index.js                             ← Socket.IO server init + JWT auth middleware
│   │   ├── chat_handler.js                      ← DM send, typing indicators, read receipts,
│   │   │                                           channel join/leave (rate limited)
│   │   ├── notification_handler.js              ← notification:ack marks DB as read
│   │   ├── socket_rate_limiter.js               ← Redis sliding-window per-event rate limiter
│   │   └── socketEvents.js                      ← SOCKET_EVENTS constants (backend copy)
│   │
│   └── utils/
│       ├── AppError.js                          ← operational error class
│       ├── email.js                             ← sendVerificationEmail + sendPasswordResetEmail
│       ├── firebase.js                          ← Firebase Admin SDK init + sendPushNotification
│       ├── jwt.js                               ← generateTokens, verifyAccessToken,
│       │                                           verifyRefreshToken
│       └── upload.js                            ← multer memory storage + uploadToS3 (AWS SDK v3)
│
├── mobile/                                      ← React Native Expo app
│   ├── App.js                                   ← root component (auth load, socket connect, FCM)
│   ├── app.json                                 ← Expo config: scheme, deep links, permissions
│   ├── babel.config.js                          ← Expo + Reanimated preset
│   ├── package.json                             ← all mobile dependencies
│   │
│   ├── constants/
│   │   └── index.js                             ← COLORS, FONTS, SPACING, RADIUS,
│   │                                               APP_CONFIG, API_URL, SOCKET_URL
│   │
│   ├── navigation/
│   │   ├── RootNavigator.js                     ← NavigationContainer + deep link config
│   │   ├── AuthNavigator.js                     ← Login, Register, VerifyEmail,
│   │   │                                           ForgotPassword, ResetPassword
│   │   └── AppNavigator.js                      ← Bottom tabs + all nested stacks
│   │
│   ├── screens/
│   │   ├── SplashScreen.js                      ← shown while auth state loads
│   │   ├── LoadingScreen.js                     ← generic loading fallback
│   │   │
│   │   ├── auth/
│   │   │   ├── LoginScreen.js                   ← email/password + Forgot Password link
│   │   │   ├── RegisterScreen.js                ← COMSATS email + username + password
│   │   │   ├── VerifyEmailScreen.js             ← post-registration email notice
│   │   │   ├── ForgotPasswordScreen.js          ← request password reset email
│   │   │   └── ResetPasswordScreen.js           ← set new password via deep link token
│   │   │
│   │   ├── channels/
│   │   │   ├── ChannelsScreen.js                ← list all channels with icons + colours
│   │   │   ├── ChannelDetailScreen.js           ← posts feed + FAB + real-time socket
│   │   │   ├── PostDetailScreen.js              ← post + MentionInput comments + real-time
│   │   │   ├── CreatePostScreen.js              ← MentionInput + image upload + anon toggle
│   │   │   ├── PollsScreen.js                   ← polls list for a channel
│   │   │   ├── CreatePollScreen.js              ← create poll with 2–10 options
│   │   │   ├── LostFoundScreen.js               ← lost & found board with All/Lost/Found tabs
│   │   │   ├── CreateLostFoundScreen.js         ← report a lost or found item
│   │   │   ├── StudyPartnerScreen.js            ← study partner board with search
│   │   │   └── CreateStudyPartnerScreen.js      ← post a study partner request
│   │   │
│   │   ├── messages/
│   │   │   ├── InboxScreen.js                   ← conversations list + per-conversation unread badges
│   │   │   └── ConversationScreen.js            ← full DM chat + load-more pagination +
│   │   │                                           typing indicator + read receipts
│   │   │
│   │   ├── marketplace/
│   │   │   ├── MarketplaceScreen.js             ← 2-column grid + search + debounce
│   │   │   ├── ItemDetailScreen.js              ← listing detail + contact seller button
│   │   │   └── CreateItemScreen.js              ← real image picker + title/desc/price form
│   │   │
│   │   ├── events/
│   │   │   ├── EventsScreen.js                  ← upcoming events with date box cards
│   │   │   ├── EventDetailScreen.js             ← event detail + RSVP button + attendees
│   │   │   └── CreateEventScreen.js             ← create campus event form
│   │   │
│   │   ├── polls/
│   │   │   ├── PollsScreen.js                   ← polls for a channel
│   │   │   └── CreatePollScreen.js              ← create poll with options
│   │   │
│   │   ├── notifications/
│   │   │   └── NotificationsScreen.js           ← list + deep-link navigation on tap +
│   │   │                                           socket ack + long-press to delete
│   │   │
│   │   └── profile/
│   │       ├── ProfileScreen.js                 ← avatar (real photo) + bio + dept + menu
│   │       └── EditProfileScreen.js             ← avatar photo upload + bio + courses
│   │
│   ├── components/
│   │   ├── common/
│   │   │   ├── Avatar.js                        ← real photo + initials fallback + anon mode
│   │   │   ├── Button.js                        ← reusable button (primary/ghost/danger/success)
│   │   │   ├── EmptyState.js                    ← centered icon + title + subtitle
│   │   │   ├── Input.js                         ← reusable styled TextInput with error display
│   │   │   └── MentionInput.js                  ← TextInput with @mention autocomplete dropdown
│   │   │
│   │   ├── chat/
│   │   │   ├── MessageBubble.js                 ← bubble + image + read receipt ticks + smart time
│   │   │   └── TypingIndicator.js               ← animated 3-dot bouncing indicator
│   │   │
│   │   └── posts/
│   │       ├── PostCard.js                      ← post card + image + Avatar + report menu + voting
│   │       └── PollCard.js                      ← poll with animated progress bars + vote
│   │
│   ├── hooks/
│   │   ├── useDebounce.js                       ← debounce a value with configurable delay
│   │   ├── useImageUpload.js                    ← pick from gallery → compress → upload to S3
│   │   ├── usePagination.js                     ← generic pagination hook
│   │   └── useSocket.js                         ← subscribe to socket event with auto-cleanup
│   │
│   ├── services/
│   │   ├── api.js                               ← Axios instance + token interceptor + 401 auto-refresh
│   │   ├── appServices.js                       ← all API service modules (channel/post/message/etc.)
│   │   ├── authService.js                       ← auth-specific API calls
│   │   └── socketService.js                     ← Socket.IO client + connect/disconnect/emit helpers
│   │
│   ├── shared/
│   │   └── socketEvents.js                      ← SOCKET_EVENTS constants (mobile copy —
│   │                                               must stay in sync with backend copy)
│   │
│   ├── store/
│   │   ├── authStore.js                         ← Zustand: auth state + FCM token cleanup on logout
│   │   ├── channelStore.js                      ← Zustand: channel list
│   │   ├── messageStore.js                      ← Zustand: unread DM counts per conversation
│   │   ├── notificationStore.js                 ← Zustand: notifications + unread count + socket listener
│   │   └── postStore.js                         ← Zustand: posts by channel (supplements local state)
│   │
│   ├── theme/
│   │   ├── colors.js                            ← full dark palette (background, surface, primary, etc.)
│   │   ├── spacing.js                           ← spacing scale + border radius + shadows
│   │   └── typography.js                        ← font families, sizes, line heights
│   │
│   └── utils/
│       ├── formatters.js                        ← formatMessageTime, timeAgo, formatPrice, truncate
│       └── validation.js                        ← email, username, password, price, date validators
│
└── admin/
    └── dashboard.html                           ← standalone admin panel, open in any browser
```

---

### 3. PREREQUISITES

Install these before anything else:

```bash
# Node.js 20+ (LTS recommended)
node --version   # should be 20.x or higher

# npm 10+
npm --version

# PostgreSQL 15+
psql --version

# Redis 7+
redis-cli --version

# Expo CLI (global)
npm install -g expo-cli eas-cli

# macOS only — iOS simulator requires Xcode from the App Store

# Android emulator requires Android Studio:
# https://developer.android.com/studio
```

---

### 4. ENVIRONMENT SETUP

## Backend

```bash
# 1. Enter backend folder
cd backend

# 2. Install all dependencies (xss and node-cron are already in package.json)
npm install

# 3. Copy env template
cp .env.example .env

# 4. Fill in your values
nano .env   # or open in VS Code
```

### Minimum required `.env` values to run locally

```env
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:3000

# PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_NAME=eromichat
DB_USER=postgres
DB_PASSWORD=yourpassword

# Redis
REDIS_URL=redis://localhost:6379

# JWT — generate secrets with:
# node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
JWT_SECRET=generate_a_long_random_string_here
JWT_REFRESH_SECRET=generate_a_different_long_random_string_here
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=30d

# Email — use Mailtrap for development: https://mailtrap.io
SMTP_HOST=smtp.mailtrap.io
SMTP_PORT=587
SMTP_USER=your_mailtrap_user
SMTP_PASS=your_mailtrap_pass
EMAIL_FROM=noreply@eromichat.app
APP_NAME=EromiChat

# University domain restriction
ALLOWED_EMAIL_DOMAIN=comsats.edu.pk

# AWS S3 — leave blank locally, image upload will fail gracefully
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_S3_BUCKET=eromichat-dev

# Firebase — leave blank locally, push notifications will be skipped
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
```

## Mobile App

```bash
cd mobile

# Install all dependencies
npm install

# Install Expo-managed native packages
npx expo install expo-image-picker expo-image-manipulator
```

### Update `API_URL` in `mobile/constants/index.js`

```js
// Android Emulator → must use 10.0.2.2, not localhost
export const API_URL    = 'http://10.0.2.2:5000/api';
export const SOCKET_URL = 'http://10.0.2.2:5000';

// iOS Simulator
// export const API_URL    = 'http://localhost:5000/api';
// export const SOCKET_URL = 'http://localhost:5000';

// Physical device — replace with your machine's LAN IP
// export const API_URL    = 'http://192.168.1.x:5000/api';
// export const SOCKET_URL = 'http://192.168.1.x:5000';
```

---

### 5. DATABASE SETUP

```bash
# 1. Create the database
psql -U postgres
CREATE DATABASE eromichat;
\q

# 2. Run full migration — creates all tables, indexes, seeds 6 default channels
cd backend
node database/migrate.js
# ✅ Migrations complete. Default channels seeded.

# 3. Apply Patch 001 — password reset columns
node database/migrate_patch_001.js
# ✅ Patch 001 applied successfully.

# 4. Apply Patch 002 — avatar_url column + 5 performance indexes
node database/migrate_patch_002.js
# ✅ Patch 002 applied successfully.
```

Or run all three at once using the npm script:

```bash
npm run migrate:all
```

### Default channels seeded

- `general`
- `confessions`
- `events`
- `lost-and-found`
- `marketplace`
- `study-groups`

### Make yourself an admin (after registering once)

```sql
psql -U postgres -d eromichat
UPDATE users SET is_admin = TRUE WHERE email = 'youremail@comsats.edu.pk';
\q
```

---

### 6. RUNNING THE BACKEND

```bash
cd backend

# Development — auto-restarts on file changes
npm run dev        # uses nodemon (already in devDependencies)

# Or plain Node
npm start

# Expected output:
# ✅ PostgreSQL connected — database: eromichat
# ✅ Redis connected
# ✅ EromiChat server running on port 5000
# 🌍 Environment: development
# [EventScheduler] ✅ Event reminder scheduler started (every 15 min)
```

### Verify the server is alive

```bash
curl http://localhost:5000/health
# → {"status":"ok","app":"EromiChat","timestamp":"...","env":"development"}
```

---

### 7. RUNNING THE MOBILE APP

```bash
cd mobile
npx expo start

# Then press:
#   a  → Open in Android Emulator
#   i  → Open in iOS Simulator (macOS only)
#   w  → Open in browser (limited functionality)
#   Scan QR code with Expo Go app on a physical device
```

### Physical device (Android)

1. Install **Expo Go** from Google Play Store
2. Ensure phone and laptop are on the same WiFi network
3. Update `API_URL` in `mobile/constants/index.js` to your laptop's LAN IP
4. Scan the QR code shown in the terminal

### Physical device (iOS)

1. Install **Expo Go** from the App Store
2. Same WiFi network requirement
3. Point camera at the QR code — tap the Expo Go prompt

---

### 8. RUNNING THE ADMIN DASHBOARD

No server required — it is a standalone HTML file.

```bash
# Option 1: open directly
open admin/dashboard.html          # macOS
start admin/dashboard.html         # Windows
xdg-open admin/dashboard.html      # Linux

# Option 2: serve locally for a shareable URL
cd admin
npx serve .
# → http://localhost:3000/dashboard.html
```

### Connect to your live backend

Open `dashboard.html` in a text editor and update line ~460:

```js
const API_BASE = 'http://localhost:5000/api';
// Production: const API_BASE = 'https://api.yourdomain.com/api';
```

The dashboard ships with mock data for the demo. To load real data, replace each mock array with a `fetch(API_BASE + '/...')` call using a stored admin JWT.

---

### 9. TESTING GUIDE

## Manual Testing Flows

### Auth flow

1. Open the app → `RegisterScreen`
2. Enter a `@comsats.edu.pk` email, choose a username, set a password
3. Check Mailtrap inbox → click the verification link
4. Log in → should land on `ChannelsScreen`
5. Forgot password: tap "Forgot Password?" on the login screen → check email → follow link → set new password

### Real-time chat

1. Log in as two different users on two devices or simulators
2. Open Messages → start a conversation from one side
3. Type a message → it should appear instantly on the other device with no refresh
4. The typing indicator should appear on the receiver's screen while the sender types
5. The double-tick read receipt should appear after the receiver opens the chat

### Posts and @mentions

1. Go to `#general` → tap the `+` FAB → compose a post
2. Type `@` followed by another registered username — the autocomplete dropdown should appear
3. Select the suggestion → post
4. The mentioned user should receive a notification immediately
5. Tapping the notification should deep-link directly to that post

### Anonymous posts

1. Create a post with the "Post anonymously" toggle on
2. Confirm the post shows "Anonymous" and not your username
3. Log in as a different user — the post must never reveal the author

### Image upload

1. Go to Marketplace → tap `+` → tap "Add Photo" → pick from gallery
2. The image should compress, upload, and show a preview thumbnail
3. Submit the listing → the photo should appear on the listing card in the grid

### Admin dashboard

1. Open `dashboard.html`
2. Dashboard tab → stat cards animate in
3. Reports tab → tap "✓ Resolve" on any report → confirm → pending badge count decreases
4. Users tab → tap "⊘ Ban" → confirm → that user's status changes to Banned

## API Testing with curl

```bash
# Register
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@comsats.edu.pk","username":"testuser","password":"Test1234"}'

# Login (after verifying email in Mailtrap)
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@comsats.edu.pk","password":"Test1234"}'
# → copy the accessToken from the response

# List channels
curl http://localhost:5000/api/channels \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"

# Create a post with @mention
curl -X POST http://localhost:5000/api/posts \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"channelId":"CHANNEL_UUID","content":"Hello @testuser!","is_anonymous":false}'

# Health check
curl http://localhost:5000/health
```

## Socket.IO Testing

Save as `test-socket.js` and run with `node test-socket.js`:

```js
const { io } = require('socket.io-client');

const socket = io('http://localhost:5000', {
  auth: { token: 'YOUR_ACCESS_TOKEN' }
});

socket.on('connect', () => {
  console.log('Connected:', socket.id);

  socket.emit('message:send', {
    receiverId: 'RECEIVER_USER_UUID',
    content: 'Hello from socket test!'
  }, (ack) => {
    console.log('Ack:', ack);
  });
});

socket.on('message:received', (msg) => {
  console.log('Message received:', msg);
});

socket.on('connect_error', (err) => {
  console.error('Connection error:', err.message);
});
```

---

### 10. FILE-BY-FILE CHANGELOG

## Backend — Modified Files

| File | What changed |
|------|-------------|
| `app.js` | Added `sanitizeBody` XSS middleware + `/api/upload` route |
| `server.js` | Added `initEventScheduler()` call after startup |
| `middleware/auth_middleware.js` | `protect()` now Redis-cached — eliminates one DB query per request |
| `controllers/auth_controller.js` | Added `forgotPassword` + `resetPassword` endpoints |
| `controllers/message_controller.js` | Fixed socket event name + fixed inbox sort order + added unread count per conversation |
| `controllers/post_controller.js` | Integrated `processMentions()` into `createPost` and `addComment` |
| `controllers/report_controller.js` | `banUser` calls `invalidateUserCache` instantly + `unbanUser` added |
| `controllers/user_controller.js` | Added `avatar_url` support + `invalidateUserCache` on profile update |
| `services/notification_service.js` | Replaced deprecated FCM legacy API with `firebase-admin` HTTP v1 + added `processMentions` + added `handleNotificationAck` |
| `socket/chat_handler.js` | All events use `SOCKET_EVENTS` constants + WebSocket rate limiting on `message:send` |
| `socket/notification_handler.js` | `notification:ack` now actually marks notification as read in DB (was a TODO) |
| `routes/auth_routes.js` | Added `/forgot-password` and `/reset-password` routes |
| `middleware/validators/auth_validator.js` | Added `forgotPasswordValidator` + `resetPasswordValidator` |

## Backend — New Files

| File | Purpose |
|------|---------|
| `middleware/content_sanitizer.js` | XSS-strips all string fields from every request body |
| `services/event_scheduler.js` | Cron job — finds events starting in 45–75 min and notifies RSVPed users |
| `socket/socket_rate_limiter.js` | Redis sliding-window rate limiter for Socket.IO events |
| `socket/socketEvents.js` | Single source of truth for all socket event name constants |
| `controllers/user_search.js` | `GET /api/user/search?q=` for @mention autocomplete |
| `routes/upload_route.js` | `POST /api/upload` — accepts file, uploads to S3, returns URL |
| `database/migrate_patch_001.js` | Adds `reset_password_token` + `reset_token_expires_at` columns |
| `database/migrate_patch_002.js` | Adds `avatar_url` column + 5 query performance indexes |
| `.env.example` | All environment variables documented with descriptions |

## Mobile — Modified Files

| File | What changed |
|------|-------------|
| `app.json` | Added `scheme`, `associatedDomains` (iOS), `intentFilters` (Android) for deep links |
| `navigation/RootNavigator.js` | Deep link config wired into `NavigationContainer` |
| `navigation/AuthNavigator.js` | Added `ForgotPassword` and `ResetPassword` screens |
| `navigation/AppNavigator.js` | Added unread DM badge on Messages tab + LostFound + StudyPartner screens |
| `screens/auth/LoginScreen.js` | Added "Forgot Password?" link + inline error banner |
| `screens/profile/ProfileScreen.js` | Shows real avatar photo + bio + department under username |
| `screens/profile/EditProfileScreen.js` | Full avatar photo upload with camera badge overlay |
| `screens/messages/InboxScreen.js` | Per-conversation unread count badges + socket event name fix |
| `screens/messages/ConversationScreen.js` | Socket event name fix + load-more pagination + error state + read receipts |
| `screens/channels/ChannelDetailScreen.js` | Fixed socket event name (`SOCKET_EVENTS.NEW_POST`) |
| `screens/channels/PostDetailScreen.js` | `MentionInput` in comment box + `Avatar` on comments + real-time + optimistic |
| `screens/channels/CreatePostScreen.js` | `MentionInput` + image upload toolbar + anon banner |
| `screens/marketplace/CreateItemScreen.js` | Real image picker replaced the useless plain URL text field |
| `screens/notifications/NotificationsScreen.js` | Deep-link navigation on tap + socket ack + long-press to delete |
| `store/authStore.js` | FCM token removed from backend on logout |
| `store/postStore.js` | Complete rewrite — all 4 API routes were wrong |
| `services/appServices.js` | Added `notificationService.removeFcmToken()` |
| `services/socketService.js` | All emits use `SOCKET_EVENTS` constants + typing events send `receiverId` not `channelId` |
| `components/common/Avatar.js` | Accepts `uri` prop for real photos, falls back to initials on error |
| `components/posts/PostCard.js` | Post image rendering + `Avatar` component + report button |
| `components/chat/MessageBubble.js` | Image messages + read receipt ticks + smart time formatter |

## Mobile — New Files

| File | Purpose |
|------|---------|
| `screens/auth/ForgotPasswordScreen.js` | Request password reset email |
| `screens/auth/ResetPasswordScreen.js` | Set new password using deep link token |
| `components/common/MentionInput.js` | TextInput with live @mention autocomplete dropdown |
| `hooks/useImageUpload.js` | Pick from gallery → compress to 800px JPEG → upload to S3 |
| `store/messageStore.js` | Zustand: unread DM counts per conversation, powers Messages tab badge |
| `shared/socketEvents.js` | `SOCKET_EVENTS` constants — must stay in sync with backend copy |

---

### 11. API REFERENCE

All routes except `/health` and `/api/auth/register`, `/api/auth/login`, `/api/auth/verify/:token`, `/api/auth/forgot-password`, `/api/auth/reset-password` require `Authorization: Bearer <accessToken>`.

## Auth

``` txt
POST   /api/auth/register            { email, username, password }
GET    /api/auth/verify/:token
POST   /api/auth/login               { email, password }
POST   /api/auth/refresh             { refreshToken }
POST   /api/auth/logout              (protected)
POST   /api/auth/forgot-password     { email }
POST   /api/auth/reset-password      { token, newPassword }
```

## Channels

``` txt
GET    /api/channels
GET    /api/channels/:channelId
POST   /api/channels                 (admin) { name, description, type }
DELETE /api/channels/:channelId      (admin)
```

## Posts

``` txt
GET    /api/posts/channel/:channelId?page=1&limit=20
POST   /api/posts                    { channelId, content, is_anonymous, image_url? }
DELETE /api/posts/:postId
POST   /api/posts/:postId/vote       { vote_type: 'up'|'down' }
GET    /api/posts/:postId/comments?page=1
POST   /api/posts/:postId/comments   { content, is_anonymous }
```

## Messages

``` txt
GET    /api/messages/inbox
GET    /api/messages/:userId?page=1&limit=50
POST   /api/messages                 { receiverId, content }
```

## Marketplace

``` txt
GET    /api/marketplace?page=1&search=book&min_price=100&max_price=500
GET    /api/marketplace/my-listings
GET    /api/marketplace/:id
POST   /api/marketplace              { title, description, price, image_url? }
PUT    /api/marketplace/:id          { title?, description?, price?, image_url? }
PATCH  /api/marketplace/:id/sold
DELETE /api/marketplace/:id
```

## Events

``` txt
GET    /api/events?upcoming=true
GET    /api/events/my-events
GET    /api/events/:id
POST   /api/events                   { title, description, location, event_date }
PUT    /api/events/:id
DELETE /api/events/:id
POST   /api/events/:id/rsvp
DELETE /api/events/:id/rsvp
GET    /api/events/:id/rsvps
```

## Polls

``` txt
GET    /api/polls/channel/:channelId
GET    /api/polls/:pollId
POST   /api/polls                    { channel_id, question, options: string[] }
POST   /api/polls/:pollId/vote       { option_id }
DELETE /api/polls/:pollId
```

## Notifications

``` txt
GET    /api/notifications?unread=false
GET    /api/notifications/unread-count
PATCH  /api/notifications/read-all
PATCH  /api/notifications/:id/read
DELETE /api/notifications/clear-all
DELETE /api/notifications/:id
POST   /api/notifications/fcm-token  { token, device }
DELETE /api/notifications/fcm-token  { token }
```

## User

``` txt
GET    /api/user/profile             (own profile)
GET    /api/user/search?q=ham&limit=5
GET    /api/user/:username           (public profile)
PUT    /api/user/profile             { bio?, courses?, department?, avatar_url? }
POST   /api/user/:userId/block
DELETE /api/user/:userId/block
```

## Reports

``` txt
POST   /api/reports                  { target_id, target_type, reason }
GET    /api/reports?status=pending   (admin)
PATCH  /api/reports/:id              (admin) { status: 'resolved'|'reviewed' }
PUT    /api/reports/:userId/ban      (admin)
PUT    /api/reports/:userId/unban    (admin)
```

## Upload

``` txt
POST   /api/upload                   multipart/form-data: file + folder
```

## Health

``` txt
GET    /health                       no auth required
```

---

### 12. TROUBLESHOOTING

### "Cannot connect to database"

``` bash
pg_ctl status
# macOS
brew services list | grep postgresql
# Linux
sudo systemctl status postgresql
```

### "Redis connection failed"

``` bash
redis-cli ping        # should return PONG
redis-server          # start manually if not running
```

### "Network request failed" in Expo

- **Android Emulator:** `API_URL` must be `http://10.0.2.2:5000/api` — `localhost` does not work inside the emulator
- **Physical device:** must be on the same WiFi network as your laptop; use your laptop's LAN IP (e.g. `192.168.1.x`)
- Confirm the backend is running: `curl http://localhost:5000/health`

### Email verification not arriving

- In development, emails go to Mailtrap — check the inbox at `https://mailtrap.io`
- Confirm SMTP credentials in `.env` match your Mailtrap inbox credentials exactly
- Check the spam folder for production email

### Socket not connecting

- `SOCKET_URL` must match the backend host without the `/api` path suffix
- `connectSocket()` must be called after a successful login in `authStore`
- Check the browser/Expo console for `connect_error` messages

### Image upload failing

- AWS credentials must be valid and the S3 bucket must already exist
- The IAM user needs `s3:PutObject` permission on the bucket
- In development you can leave AWS credentials blank — upload fails gracefully with an error toast and the rest of the form still works

### Deep links not working (password reset)

``` bash
# Rebuild native code after any app.json change
npx expo prebuild
npx expo run:android    # or run:ios
```

### "Too many requests" error in development

Raise the limits in `.env`:

``` env
AUTH_RATE_LIMIT_MAX=100
RATE_LIMIT_MAX=1000
```

### Admin dashboard shows only mock data

Open `dashboard.html` in a text editor and update `API_BASE` near line 460:

``` js
const API_BASE = 'http://localhost:5000/api';
```

Then add an admin JWT to the fetch calls to authenticate requests.

---

### 13. PRODUCTION DEPLOYMENT CHECKLIST

Before going live, confirm every item below:

- [ ] `NODE_ENV=production` set in backend `.env`
- [ ] Real SMTP provider configured (SendGrid, Postmark, or AWS SES) — not Mailtrap
- [ ] Real AWS S3 bucket created with correct IAM `s3:PutObject` permissions
- [ ] Firebase project created, service account JSON downloaded, keys in `.env`
- [ ] `JWT_SECRET` and `JWT_REFRESH_SECRET` are 64+ random characters — regenerate from scratch
- [ ] PostgreSQL hosted on Supabase, Railway, or RDS — not local
- [ ] Redis hosted on Upstash or Railway — not local
- [ ] Backend deployed on Railway, Render, Fly.io, or EC2
- [ ] `CLIENT_URL` in `.env` set to your actual frontend domain (not `*`)
- [ ] CORS `origin` in `app.js` set to your actual domain
- [ ] `API_URL` and `SOCKET_URL` in `mobile/constants/index.js` point to production domain
- [ ] `eas build` run and app submitted to Play Store / App Store
- [ ] `associatedDomains` in `app.json` updated to your actual production domain
- [ ] Password reset deep link tested end-to-end on a real device
- [ ] At least one admin user set in the production database
- [ ] `migrate.js` + both patches run on the production database