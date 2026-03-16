# EromiChat — Complete Project Guide
## COMSATS University Student Communication Hub
### Version: 1.0.0 (Post All Patches Applied)

---

# TABLE OF CONTENTS

1. Project Overview
2. Complete Folder Structure
3. Prerequisites
4. Environment Setup
5. Database Setup
6. Running the Backend
7. Running the Mobile App
8. Running the Admin Dashboard
9. Testing Guide
10. File-by-File Changelog (What Changed From Original)
11. API Reference
12. Troubleshooting

---

# 1. PROJECT OVERVIEW

EromiChat is a semi-anonymous student communication platform for COMSATS University.
Only @comsats.edu.pk emails can register. Users choose a pseudonymous username.
Real identities are never shown publicly.

**Tech Stack:**
- Mobile: React Native (Expo SDK 55)
- Backend: Node.js + Express.js
- Database: PostgreSQL
- Cache: Redis
- Real-time: Socket.IO
- Auth: JWT (access + refresh token rotation)
- Storage: AWS S3 (images, audio)
- Push: Firebase Cloud Messaging (v1 API via firebase-admin)
- XSS Protection: xss npm package
- Scheduling: node-cron

---

# 2. COMPLETE FOLDER STRUCTURE

```
eromichat/
│
├── backend/                          ← Node.js API server
│   ├── .env                          ← YOUR environment variables (copy from .env.example)
│   ├── .env.example                  ← Template — all variables documented
│   ├── app.js                        ← Express app setup, middleware, routes
│   ├── server.js                     ← HTTP server, Socket.IO init, cron start
│   │
│   ├── config/
│   │   ├── redis.js                  ← Redis client + cache helpers
│   │   └── firebase.js               ← Firebase Admin SDK init
│   │
│   ├── controllers/
│   │   ├── auth.controller.js        ← register, verify, login, refresh, logout, forgotPassword, resetPassword
│   │   ├── channel.controller.js     ← getAllChannels, getChannel, createChannel, deleteChannel
│   │   ├── event.controller.js       ← CRUD events + RSVP
│   │   ├── marketplace.controller.js ← CRUD marketplace items
│   │   ├── message.controller.js     ← sendMessage, getConversation, getInbox
│   │   ├── notification.controller.js← getNotifications, markAsRead, FCM token management
│   │   ├── poll.controller.js        ← createPoll, getPoll, votePoll, getChannelPolls, deletePoll
│   │   ├── post.controller.js        ← getChannelPosts, createPost, deletePost, votePost, addComment, getPostComments
│   │   ├── report.controller.js      ← createReport, getReports, resolveReport, banUser, unbanUser
│   │   └── user.controller.js        ← getMyProfile, getPublicProfile, updateMyProfile, blockUser, unblockUser, searchUsers
│   │
│   ├── database/
│   │   ├── db.js                     ← PostgreSQL pool connection
│   │   ├── migrate.js                ← Full schema migration (run ONCE on fresh DB)
│   │   ├── migrate_patch_001.js      ← Adds reset_password_token columns
│   │   └── migrate_patch_002.js      ← Adds avatar_url + 5 performance indexes
│   │
│   ├── middleware/
│   │   ├── auth.middleware.js        ← protect (Redis-cached), adminOnly, invalidateUserCache
│   │   ├── content_sanitizer.js      ← XSS sanitization for all req.body fields
│   │   ├── errorHandler.js           ← Global Express error handler
│   │   ├── rateLimiter.js            ← globalRateLimiter + authRateLimiter
│   │   └── validators/
│   │       ├── auth.validator.js     ← register, login, refresh, forgotPassword, resetPassword
│   │       ├── event.validator.js    ← createEvent, updateEvent
│   │       ├── marketplace.validator.js ← createItem, updateItem
│   │       ├── message.validator.js  ← sendMessage
│   │       ├── poll.validator.js     ← createPoll
│   │       ├── post.validator.js     ← createPost, addComment
│   │       └── user.validator.js     ← updateProfile
│   │
│   ├── models/
│   │   ├── channel.model.js          ← Channel class (findById, etc.)
│   │   ├── event.model.js            ← Event class
│   │   ├── marketplace.model.js      ← MarketplaceItem class
│   │   ├── message.model.js          ← MessageModel (send, getConversation, getInbox, purgeExpired)
│   │   ├── poll.model.js             ← Poll class
│   │   ├── post.model.js             ← Post class
│   │   ├── report.model.js           ← Report class
│   │   └── user.model.js             ← UserModel (findById, isBanned, etc.)
│   │
│   ├── routes/
│   │   ├── auth.routes.js            ← /api/auth/*
│   │   ├── channel.routes.js         ← /api/channels/*
│   │   ├── event.routes.js           ← /api/events/*
│   │   ├── marketplace.routes.js     ← /api/marketplace/*
│   │   ├── message.routes.js         ← /api/messages/*
│   │   ├── notification.routes.js    ← /api/notifications/*
│   │   ├── poll.routes.js            ← /api/polls/*
│   │   ├── post.routes.js            ← /api/posts/*
│   │   ├── report.routes.js          ← /api/reports/*
│   │   ├── upload.route.js           ← /api/upload (image/audio to S3)
│   │   └── user.routes.js            ← /api/user/*
│   │
│   ├── services/
│   │   ├── event_scheduler.js        ← Cron: event reminders every 15 min
│   │   └── notification.service.js   ← createNotification, processMentions, FCM push (v1)
│   │
│   ├── socket/
│   │   ├── index.js                  ← Socket.IO server init + JWT auth middleware
│   │   ├── chat_handler.js           ← DM send, typing, read receipts (rate limited)
│   │   ├── notification_handler.js   ← notification:ack → marks DB as read
│   │   └── socket_rate_limiter.js    ← Redis sliding-window per-event rate limiter
│   │
│   └── utils/
│       ├── AppError.js               ← Operational error class
│       ├── email.js                  ← sendVerificationEmail, sendPasswordResetEmail (nodemailer)
│       ├── firebase.js               ← initializeFirebase, sendPushNotification (admin SDK)
│       ├── jwt.js                    ← generateTokens, verifyAccessToken, verifyRefreshToken
│       └── upload.js                 ← multer + uploadToS3 (AWS S3 SDK v3)
│
├── mobile/                           ← React Native Expo app
│   ├── app.json                      ← Expo config (scheme, deep links, permissions)
│   ├── babel.config.js               ← Expo + Reanimated preset
│   ├── package.json                  ← All dependencies
│   ├── App.js                        ← Root component (loads auth, connects socket, registers FCM)
│   ├── index.js                      ← Expo entry point
│   │
│   ├── constants/
│   │   └── index.js                  ← COLORS, FONTS, SPACING, RADIUS, APP_CONFIG, API_URL, SOCKET_URL
│   │
│   ├── navigation/
│   │   ├── RootNavigator.js          ← NavigationContainer + deep link config
│   │   ├── AuthNavigator.js          ← Login, Register, VerifyEmail, ForgotPassword, ResetPassword
│   │   └── AppNavigator.js           ← Bottom tabs + nested stacks (Channels, Messages, Market, Events, Profile)
│   │
│   ├── screens/
│   │   ├── auth/
│   │   │   ├── LoginScreen.js        ← Email/password + Forgot Password link
│   │   │   ├── RegisterScreen.js     ← COMSATS email + username + password
│   │   │   ├── VerifyEmailScreen.js  ← Post-registration email notice
│   │   │   ├── ForgotPasswordScreen.js ← Request reset email
│   │   │   └── ResetPasswordScreen.js  ← Accept token + new password (deep link)
│   │   │
│   │   ├── channels/
│   │   │   ├── ChannelsScreen.js     ← List all channels with icons
│   │   │   ├── ChannelDetailScreen.js← Posts feed + FAB + real-time socket
│   │   │   ├── PostDetailScreen.js   ← Post + comments + MentionInput + real-time
│   │   │   ├── CreatePostScreen.js   ← MentionInput + image upload + anon toggle
│   │   │   ├── LostFoundScreen.js    ← Lost & found board with tabs
│   │   │   ├── CreateLostFoundScreen.js ← Report lost/found item
│   │   │   ├── StudyPartnerScreen.js ← Study partner board with search
│   │   │   └── CreateStudyPartnerScreen.js ← Post a study partner request
│   │   │
│   │   ├── messages/
│   │   │   ├── InboxScreen.js        ← Conversations list + unread badges
│   │   │   └── ConversationScreen.js ← Full DM chat + pagination + typing + read receipts
│   │   │
│   │   ├── marketplace/
│   │   │   ├── MarketplaceScreen.js  ← Grid browse + search + debounce
│   │   │   ├── ItemDetailScreen.js   ← Single listing detail + contact seller
│   │   │   └── CreateItemScreen.js   ← Image picker (real upload) + form
│   │   │
│   │   ├── events/
│   │   │   ├── EventsScreen.js       ← Upcoming events list with date box
│   │   │   ├── EventDetailScreen.js  ← Event detail + RSVP button
│   │   │   └── CreateEventScreen.js  ← Create campus event form
│   │   │
│   │   ├── polls/
│   │   │   ├── PollsScreen.js        ← Polls in a channel
│   │   │   └── CreatePollScreen.js   ← Create poll with 2–10 options
│   │   │
│   │   ├── notifications/
│   │   │   └── NotificationsScreen.js← Notification list + deep-link nav on tap + ack
│   │   │
│   │   └── profile/
│   │       ├── ProfileScreen.js      ← Avatar (real photo) + bio + menu
│   │       └── EditProfileScreen.js  ← Photo upload + bio + department + courses
│   │
│   ├── components/
│   │   ├── common/
│   │   │   ├── Avatar.js             ← Real photo + initials fallback + anonymous mode
│   │   │   ├── EmptyState.js         ← Centered icon + title + subtitle
│   │   │   ├── MentionInput.js       ← TextInput with @mention autocomplete dropdown
│   │   │   ├── Input.js              ← Reusable styled TextInput
│   │   │   └── Button.js             ← Reusable styled TouchableOpacity
│   │   │
│   │   ├── chat/
│   │   │   ├── MessageBubble.js      ← Chat bubble + image + read receipt ticks + smart time
│   │   │   └── TypingIndicator.js    ← Animated 3-dot typing indicator
│   │   │
│   │   └── posts/
│   │       ├── PostCard.js           ← Post card + image + Avatar + report menu + voting
│   │       └── PollCard.js           ← Poll with progress bars + vote
│   │
│   ├── services/
│   │   ├── api.js                    ← Axios instance + token interceptor + 401 auto-refresh
│   │   ├── appServices.js            ← All API service modules (channel/post/message/etc.)
│   │   ├── authService.js            ← Auth-specific API calls
│   │   └── socketService.js          ← Socket.IO client + connect/disconnect/emit helpers
│   │
│   ├── store/
│   │   ├── authStore.js              ← Zustand: auth state + FCM token cleanup on logout
│   │   ├── notificationStore.js      ← Zustand: notifications + unread count + socket listener
│   │   ├── messageStore.js           ← Zustand: unread DM counts per conversation
│   │   └── postStore.js              ← Zustand: posts by channel (optional, supplements local state)
│   │
│   ├── hooks/
│   │   ├── useSocket.js              ← Subscribe to socket event with auto-cleanup
│   │   ├── useDebounce.js            ← Debounce a value with configurable delay
│   │   ├── usePagination.js          ← Generic pagination hook
│   │   └── useImageUpload.js         ← Pick from gallery → compress → upload to S3
│   │
│   ├── shared/
│   │   └── socketEvents.js           ← SOCKET_EVENTS constants (shared by frontend + backend)
│   │
│   ├── utils/
│   │   └── formatters.js             ← formatMessageTime, timeAgo, formatPrice, truncate, getInitial
│   │
│   └── theme/
│       ├── colors.js                 ← Full dark palette (background, surface, primary, etc.)
│       ├── typography.js             ← Font families, sizes, line heights
│       └── spacing.js                ← Spacing scale + border radius + shadows
│
└── admin/
    └── dashboard.html                ← Standalone admin panel (open in browser)
```

---

# 3. PREREQUISITES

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

# On macOS/Linux for iOS simulator:
# Install Xcode from App Store (macOS only)

# Android Studio for Android emulator:
# https://developer.android.com/studio
```

---

# 4. ENVIRONMENT SETUP

## Backend

```bash
# 1. Go into backend folder
cd backend

# 2. Install dependencies
npm install

# 3. Install the two new packages added in patches
npm install xss node-cron

# 4. Copy env template
cp .env.example .env

# 5. Edit .env with your real values
nano .env   # or open in VS Code
```

### Minimum required .env values to get started locally:

```env
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:3000

# PostgreSQL — change these to your local DB credentials
DB_HOST=localhost
DB_PORT=5432
DB_NAME=eromichat
DB_USER=postgres
DB_PASSWORD=yourpassword

# Redis
REDIS_URL=redis://localhost:6379

# JWT — generate with: node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
JWT_SECRET=generate_a_long_random_string_here
JWT_REFRESH_SECRET=generate_a_different_long_random_string_here
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=30d

# Email (use Mailtrap for dev: https://mailtrap.io)
SMTP_HOST=smtp.mailtrap.io
SMTP_PORT=587
SMTP_USER=your_mailtrap_user
SMTP_PASS=your_mailtrap_pass
EMAIL_FROM=noreply@eromichat.app
APP_NAME=EromiChat

# Domain restriction
ALLOWED_EMAIL_DOMAIN=comsats.edu.pk

# AWS S3 (leave blank locally — upload will fail gracefully)
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_S3_BUCKET=eromichat-dev

# Firebase (leave blank locally — push notifications will be skipped)
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
```

## Mobile App

```bash
cd mobile

# Install dependencies
npm install

# Install Expo-specific packages
npx expo install expo-image-picker expo-image-manipulator
```

### Update API_URL in mobile/constants/index.js:

```js
// Android Emulator → connects to localhost via 10.0.2.2
export const API_URL    = 'http://10.0.2.2:5000/api';
export const SOCKET_URL = 'http://10.0.2.2:5000';

// iOS Simulator → use localhost
// export const API_URL    = 'http://localhost:5000/api';

// Physical device → use your machine's LAN IP
// export const API_URL    = 'http://192.168.1.x:5000/api';
```

---

# 5. DATABASE SETUP

```bash
# 1. Create the database
psql -U postgres
CREATE DATABASE eromichat;
\q

# 2. Run the full migration (creates all tables, indexes, seeds default channels)
cd backend
node database/migrate.js

# You should see:
# ✅ Migrations complete. Default channels seeded.

# 3. Apply Patch 001 (password reset columns)
node database/migrate_patch_001.js

# 4. Apply Patch 002 (avatar_url + performance indexes)
node database/migrate_patch_002.js
```

### Default channels seeded automatically:
- general
- confessions
- events
- lost-and-found
- marketplace
- study-groups

### Make yourself an admin (after you register once):
```sql
psql -U postgres -d eromichat
UPDATE users SET is_admin = TRUE WHERE email = 'youremail@comsats.edu.pk';
\q
```

---

# 6. RUNNING THE BACKEND

```bash
cd backend

# Development (with auto-restart on file changes)
npm install -g nodemon
nodemon server.js

# OR plain node
node server.js

# You should see:
# ✅ PostgreSQL connected — database: eromichat
# ✅ Redis connected
# ✅ EromiChat server running on port 5000
# [EventScheduler] ✅ Event reminder scheduler started (every 15 min)
```

### Verify the backend is alive:
```bash
curl http://localhost:5000/health
# → {"status":"ok","app":"EromiChat","timestamp":"...","env":"development"}
```

---

# 7. RUNNING THE MOBILE APP

```bash
cd mobile

# Start Expo development server
npx expo start

# Then press:
#   a  → Open in Android Emulator
#   i  → Open in iOS Simulator
#   w  → Open in Web (limited functionality)
#   Scan QR code → Open in Expo Go on physical device
```

### For physical device (Android):
1. Install **Expo Go** from Google Play Store
2. Make sure phone and laptop are on same WiFi
3. Update `API_URL` in `constants/index.js` to your laptop's LAN IP
4. Scan QR code with Expo Go

### For physical device (iOS):
1. Install **Expo Go** from App Store
2. Same network requirement
3. Scan QR code with Camera app

---

# 8. RUNNING THE ADMIN DASHBOARD

No server needed — it's a standalone HTML file.

```bash
# Option 1: Open directly in browser
open admin/dashboard.html

# Option 2: Serve locally
cd admin
npx serve .
# → http://localhost:3000/dashboard.html
```

### Connect to live backend:
Open `dashboard.html` in a text editor and change line ~460:
```js
const API_BASE = 'http://localhost:5000/api'; // ← already correct for local dev
// For production: const API_BASE = 'https://api.eromichat.app/api';
```

The dashboard currently uses mock data for the demo. To wire it to real data, replace each mock array with a `fetch(API_BASE + '/...')` call using a stored admin JWT.

---

# 9. TESTING GUIDE

## Manual Testing Flow

### Auth Flow
1. Open the app → RegisterScreen
2. Enter a `@comsats.edu.pk` email, choose username, set password
3. Check Mailtrap inbox → click verification link
4. Login → should land on ChannelsScreen
5. Test forgot password: tap "Forgot Password?" → check email → follow link → set new password

### Real-time Chat
1. Open app on two devices/simulators logged in as different users
2. Device A opens Messages → starts conversation with Device B's username
3. Type a message → Device B should receive it instantly without refresh
4. Typing indicator should appear on Device B while Device A is typing
5. Read receipt (double tick) should appear on Device A after Device B opens the chat

### Posts + Mentions
1. Go to #general channel → tap + FAB → create a post
2. Type `@` followed by another user's username → autocomplete dropdown should appear
3. Select the user → post → the mentioned user should receive a notification
4. Tap the notification → should deep-link to the post

### Anonymous Posts
1. Create post with "Post anonymously" toggle ON
2. Verify the post shows "Anonymous" not your username
3. Log in as a different user → the anonymous post should NEVER reveal the author

### Image Upload
1. Create marketplace listing → tap "Add Photo" → pick from gallery
2. Photo should upload and preview
3. Submit listing → photo should appear on the listing card

### Admin Dashboard
1. Open dashboard.html → Dashboard tab → stats should load
2. Reports tab → tap "✓ Resolve" on a report → confirm modal → badge count decreases
3. Users tab → tap "⊘ Ban" → confirm → user status changes to banned

## API Testing with curl

```bash
# Register
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@comsats.edu.pk","username":"testuser","password":"Test1234"}'

# Login (after verifying email)
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@comsats.edu.pk","password":"Test1234"}'
# → save the accessToken from response

# Get channels (authenticated)
curl http://localhost:5000/api/channels \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"

# Health check
curl http://localhost:5000/health

# Create a post
curl -X POST http://localhost:5000/api/posts \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"channelId":"CHANNEL_UUID","content":"Hello COMSATS! @testuser check this","is_anonymous":false}'
```

## Socket.IO Testing

```js
// Run in Node.js to test socket connection
const { io } = require('socket.io-client');

const socket = io('http://localhost:5000', {
  auth: { token: 'YOUR_ACCESS_TOKEN' }
});

socket.on('connect', () => {
  console.log('Connected:', socket.id);

  // Send a DM
  socket.emit('message:send', {
    receiverId: 'RECEIVER_USER_UUID',
    content: 'Hello from socket test!'
  }, (ack) => {
    console.log('Ack:', ack);
  });
});

socket.on('message:received', (msg) => {
  console.log('Received:', msg);
});
```

---

# 10. FILE CHANGELOG (What Changed From the Original Project)

## Backend — Modified Files
| File | Change |
|------|--------|
| `app.js` | Added sanitizeBody middleware + upload route |
| `server.js` | Added initEventScheduler() |
| `middleware/auth.middleware.js` | Redis-cached protect() — eliminates DB query per request |
| `controllers/auth.controller.js` | Added forgotPassword + resetPassword |
| `controllers/message.controller.js` | Fixed socket event name + inbox sort + unread count per conversation |
| `controllers/post.controller.js` | Added @mention processing via processMentions() |
| `controllers/report.controller.js` | banUser calls invalidateUserCache + unbanUser added |
| `controllers/user.controller.js` | Added avatar_url + invalidateUserCache + searchUsers |
| `services/notification.service.js` | FCM v1 API (was legacy deprecated endpoint) + processMentions + ack handler |
| `socket/chat_handler.js` | SOCKET_EVENTS constants + WebSocket rate limiting |
| `socket/notification_handler.js` | notification:ack now actually marks DB as read (was TODO) |
| `routes/auth.routes.js` | forgotPassword + resetPassword routes added |

## Backend — New Files
| File | Purpose |
|------|---------|
| `middleware/content_sanitizer.js` | XSS sanitization for all req.body |
| `services/event_scheduler.js` | Cron job: event reminders every 15 min |
| `socket/socket_rate_limiter.js` | Redis per-socket event rate limiter |
| `routes/upload.route.js` | POST /api/upload — images to S3 |
| `database/migrate_patch_001.js` | Adds password reset columns |
| `database/migrate_patch_002.js` | Adds avatar_url + 5 performance indexes |
| `.env.example` | All environment variables documented |
| `shared/socketEvents.js` | SOCKET_EVENTS constants — single source of truth |

## Mobile — Modified Files
| File | Change |
|------|--------|
| `app.json` | scheme, associatedDomains, intentFilters for deep links |
| `navigation/RootNavigator.js` | Deep link config wired to NavigationContainer |
| `navigation/AuthNavigator.js` | ForgotPassword + ResetPassword screens added |
| `navigation/AppNavigator.js` | Unread DM badge + LostFound + StudyPartner screens |
| `screens/auth/LoginScreen.js` | Forgot Password link + inline error banner |
| `screens/profile/ProfileScreen.js` | Real avatar photo + bio/dept display + edit button |
| `screens/profile/EditProfileScreen.js` | Avatar photo upload + avatar_url in payload |
| `screens/messages/InboxScreen.js` | Per-conversation unread badge + SOCKET_EVENTS fix |
| `screens/messages/ConversationScreen.js` | Socket event fix + load-more pagination + error state |
| `screens/channels/ChannelDetailScreen.js` | SOCKET_EVENTS.NEW_POST fix |
| `screens/channels/PostDetailScreen.js` | MentionInput + Avatar + real-time + optimistic comments |
| `screens/channels/CreatePostScreen.js` | MentionInput + image upload + toolbar |
| `screens/marketplace/CreateItemScreen.js` | Real image picker (replaced URL text field) |
| `screens/notifications/NotificationsScreen.js` | Deep-link nav on tap + socket ack + long-press delete |
| `store/authStore.js` | FCM token cleared on logout |
| `store/postStore.js` | Complete rewrite — all 4 API routes were wrong |
| `services/appServices.js` | removeFcmToken added |
| `services/socketService.js` | SOCKET_EVENTS constants + typing fix |
| `components/common/Avatar.js` | Real photo support with fallback |
| `components/posts/PostCard.js` | Image + Avatar + report button |
| `components/chat/MessageBubble.js` | Image + read receipts + smart timestamps |

## Mobile — New Files
| File | Purpose |
|------|---------|
| `screens/auth/ForgotPasswordScreen.js` | Request password reset |
| `screens/auth/ResetPasswordScreen.js` | Set new password via deep link token |
| `components/common/MentionInput.js` | @mention autocomplete TextInput |
| `hooks/useImageUpload.js` | Pick + compress + upload to S3 |
| `store/messageStore.js` | Unread DM counts per conversation |
| `shared/socketEvents.js` | SOCKET_EVENTS constants |

---

# 11. API REFERENCE

## Auth
```
POST   /api/auth/register          { email, username, password }
GET    /api/auth/verify/:token
POST   /api/auth/login             { email, password }
POST   /api/auth/refresh           { refreshToken }
POST   /api/auth/logout            (protected)
POST   /api/auth/forgot-password   { email }
POST   /api/auth/reset-password    { token, newPassword }
```

## Channels
```
GET    /api/channels
GET    /api/channels/:channelId
POST   /api/channels               (admin) { name, description, type }
DELETE /api/channels/:channelId    (admin)
```

## Posts
```
GET    /api/posts/channel/:channelId?page=1&limit=20
POST   /api/posts                  { channelId, content, is_anonymous, image_url? }
DELETE /api/posts/:postId
POST   /api/posts/:postId/vote     { vote_type: 'up'|'down' }
GET    /api/posts/:postId/comments?page=1
POST   /api/posts/:postId/comments { content, is_anonymous }
```

## Messages
```
GET    /api/messages/inbox
GET    /api/messages/:userId?page=1&limit=50
POST   /api/messages               { receiverId, content }
```

## Marketplace
```
GET    /api/marketplace?page=1&search=book&min_price=100&max_price=500
GET    /api/marketplace/my-listings
GET    /api/marketplace/:id
POST   /api/marketplace            { title, description, price, image_url? }
PUT    /api/marketplace/:id
PATCH  /api/marketplace/:id/sold
DELETE /api/marketplace/:id
```

## Events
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

## Polls
```
GET    /api/polls/channel/:channelId
GET    /api/polls/:pollId
POST   /api/polls                  { channel_id, question, options: string[] }
POST   /api/polls/:pollId/vote     { option_id }
DELETE /api/polls/:pollId
```

## Notifications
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

## User
```
GET    /api/user/profile           (own profile)
GET    /api/user/search?q=ham&limit=5
GET    /api/user/:username         (public profile)
PUT    /api/user/profile           { bio, courses, department, avatar_url? }
POST   /api/user/:userId/block
DELETE /api/user/:userId/block
```

## Reports
```
POST   /api/reports                { target_id, target_type, reason }
GET    /api/reports?status=pending (admin)
PATCH  /api/reports/:id            (admin) { status: 'resolved'|'reviewed' }
PUT    /api/reports/:userId/ban    (admin)
PUT    /api/reports/:userId/unban  (admin)
```

## Upload
```
POST   /api/upload                 multipart/form-data: file + folder
```

---

# 12. TROUBLESHOOTING

### "Cannot connect to database"
```bash
# Check PostgreSQL is running
pg_ctl status
# or
brew services list   # macOS
sudo systemctl status postgresql  # Linux
```

### "Redis connection failed"
```bash
redis-cli ping   # should return PONG
redis-server     # start Redis if not running
```

### "Network request failed" in Expo
- Android Emulator: API_URL must be `http://10.0.2.2:5000/api` (NOT localhost)
- Physical device: must be same WiFi network, use LAN IP (e.g. `192.168.1.5`)
- Check backend is actually running: `curl http://localhost:5000/health`

### Email verification not arriving
- Check Mailtrap dashboard — emails land there in development
- Check SMTP credentials in .env match Mailtrap exactly
- Check spam folder on real email in production

### Socket not connecting
- Ensure SOCKET_URL matches API_URL (same host, no `/api` path)
- Check that `connectSocket()` is called after successful login in authStore

### Image upload failing
- AWS credentials must be valid and S3 bucket must exist
- Bucket policy must allow `s3:PutObject` from your IAM user
- In development you can skip S3 — image upload will fail gracefully with an error toast

### Deep links not working (password reset)
```bash
# Rebuild native code after app.json changes
npx expo prebuild
npx expo run:android   # or run:ios
```

### "Too many requests" error
- authRateLimiter allows 10 requests per 15 min on auth routes
- globalRateLimiter allows 100 requests per 15 min overall
- In development you can raise these in .env:
  `AUTH_RATE_LIMIT_MAX=100`
  `RATE_LIMIT_MAX=1000`

---

# PRODUCTION DEPLOYMENT CHECKLIST

Before going live:

- [ ] Set `NODE_ENV=production` in backend .env
- [ ] Use real SMTP provider (SendGrid, Postmark, or SES) — not Mailtrap
- [ ] Real AWS S3 bucket with proper IAM permissions
- [ ] Real Firebase project with service account key
- [ ] Strong JWT_SECRET and JWT_REFRESH_SECRET (64+ chars, random)
- [ ] PostgreSQL hosted on Supabase, Railway, or RDS
- [ ] Redis hosted on Upstash or Railway
- [ ] Backend deployed on Railway, Render, or EC2
- [ ] CORS origin set to your actual domain (not `*`)
- [ ] Run `npx expo build` or `eas build` for production app binary
- [ ] Update `API_URL` in constants/index.js to production domain
- [ ] Test password reset deep link with production universal link domain
- [ ] Make at least one admin user in production DB
