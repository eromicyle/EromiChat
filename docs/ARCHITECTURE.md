# EromiChat - Architecture & System Design

## 📐 System Architecture

EromiChat follows a **three-tier layered architecture** with clear separation of concerns:

```
┌─────────────────────────────────────────────────────┐
│            React Native Mobile App                  │
│         (Expo SDK 55, Zustand State)                │
└────────────────┬────────────────────────────────────┘
                 │ HTTP/WebSocket
┌────────────────▼────────────────────────────────────┐
│           Express.js Backend API                     │
│  (Controllers, Services, Middleware, Socket.IO)      │
├──────────────────────────────────────────────────────┤
│         Data Layer & Business Logic                  │
│  (Models, Validators, Sanitizers, JWT)              │
├──────────────────────────────────────────────────────┤
│          Infrastructure & Caching                    │
│  (PostgreSQL, Redis, S3, Firebase, Sentry)          │
└──────────────────────────────────────────────────────┘
```

### Layer Breakdown

#### 1. **Presentation Layer** (React Native Mobile)
- Components: Reusable UI components (Button, Input, Avatar, etc.)
- Screens: App pages (ChatScreen, PostScreen, ProfileScreen)
- Navigation: React Navigation (Tab, Stack, Drawer)
- State: Zustand stores for global state management

#### 2. **API Layer** (Express.js Backend)
- Routes: Grouped by feature (auth, posts, messages, events)
- Controllers: Handle HTTP requests and responses
- Middleware: Auth, validation, XSS sanitization, rate limiting
- Socket.IO: Real-time bidirectional communication

#### 3. **Business Logic Layer**
- Services: Background jobs (notifications, scheduler, cleanup)
- Models: Database abstraction layer
- Utils: Helpers (JWT, upload, validation, logger)
- Validators: Input validation and constraint checking

#### 4. **Data Access Layer**
- PostgreSQL: Relational database
- Redis: Session cache, rate limit tracking, token blacklist
- AWS S3: File storage (images, audio)
- Firebase: Push notifications

---

## 🔄 Data Flow

### Authentication Flow

```
1. User Registration
   └─ POST /api/auth/register
      ├─ Validate email (@comsats.edu.pk)
      ├─ Hash password (bcrypt cost 12)
      ├─ Store in DB
      └─ Send verification email

2. Email Verification
   └─ GET /api/auth/verify/:token
      ├─ Validate token
      ├─ Mark email as verified
      └─ Redirect to login

3. Login
   └─ POST /api/auth/login
      ├─ Verify email + password
      ├─ Generate JWT tokens:
      │  ├─ accessToken (15 minutes)
      │  └─ refreshToken (30 days)
      └─ Cache user in Redis

4. Token Refresh
   └─ POST /api/auth/refresh
      ├─ Verify refresh token
      ├─ Generate new tokens
      ├─ Rotate refresh token
      └─ Invalidate old refresh token

5. Logout
   └─ POST /api/auth/logout
      ├─ Blacklist both tokens (Redis)
      ├─ Clear refresh token (DB)
      └─ Invalidate user cache
```

### Message Flow (Real-Time)

```
1. User A sends message to User B
   ├─ POST /api/messages (REST)
   ├─ Store in PostgreSQL
   └─ Emit via Socket.IO to User B

2. Socket.IO Event Chain
   └─ 'message:send' event
      ├─ Validate sender/receiver
      ├─ Create message record
      ├─ Check if User B is online
      ├─ If online:
      │  ├─ Emit 'message:received' to User B's socket
      │  └─ Emit 'message:read' when User B opens chat
      └─ If offline:
         └─ Queue via Firebase FCM push notification

3. Message Expiry
   └─ Cron job (daily at 2 AM)
      ├─ Query messages older than 45 days
      ├─ Delete expired messages
      └─ Log via Winston
```

### Post Creation Flow

```
1. User creates post in channel
   └─ POST /api/posts { channelId, content, isAnonymous }

2. Backend Processing
   ├─ Sanitize content (XSS protection)
   ├─ Validate channel access
   ├─ Rate limit check (user-based, 200 posts/15min)
   ├─ Insert into PostgreSQL
   └─ Emit Socket.IO event to all users in channel

3. Socket.IO Update
   └─ 'post:created' event
      ├─ Send to room: 'channel:{channelId}'
      └─ Mobile app receives and updates UI immediately
```

---

## 📦 Component Architecture

### Backend Structure

```
EromiChat-Backend/
│
├── app.js
│   ├─ Express app setup
│   ├─ Middleware registration (helmet, cors, CSRF)
│   ├─ XSS sanitization
│   └─ Route registration
│
├── server.js
│   ├─ Sentry initialization
│   ├─ Environment validation
│   ├─ Database connection
│   ├─ Redis connection
│   ├─ Socket.IO initialization
│   └─ HTTP server startup
│
├── controllers/ (Business Logic)
│   ├─ authController
│   ├─ userController
│   ├─ postController
│   ├─ messageController
│   ├─ eventController
│   ├─ pollController
│   ├─ marketplaceController
│   ├─ channelController
│   ├─ notificationController
│   └─ reportController
│
├── models/ (Data Access)
│   ├─ User
│   ├─ Post
│   ├─ Message
│   ├─ Event
│   ├─ Poll
│   ├─ Marketplace
│   ├─ Notification
│   └─ Report
│
├── middleware/
│   ├─ auth_middleware (JWT + Redis caching)
│   ├─ rateLimiter (user-based + IP-based)
│   ├─ content_sanitizer (XSS protection)
│   ├─ errorHandler (centralized error handling)
│   ├─ validators/ (input validation)
│   └─ socket_rate_limiter (WebSocket rate limiting)
│
├── socket/
│   ├─ index.js (Socket.IO initialization + Redis adapter)
│   ├─ chat_handler (DM events)
│   └─ notification_handler (notification events)
│
├── services/
│   ├─ event_scheduler (daily event reminders)
│   └─ message_cleanup (purge expired messages)
│
├── utils/
│   ├─ jwt (token generation, verification)
│   ├─ jwt_blacklist (logout token revocation)
│   ├─ upload (S3 file uploads with signed URLs)
│   ├─ logger (Winston structured logging)
│   ├─ env_validator (environment validation)
│   ├─ AppError (custom error class)
│   └─ email (SMTP sending)
│
├── routes/
│   ├─ auth_routes
│   ├─ user_routes
│   ├─ post_routes
│   ├─ message_routes
│   ├─ event_routes
│   ├─ poll_routes
│   ├─ marketplace_routes
│   ├─ channel_routes
│   ├─ notification_routes
│   └─ report_routes
│
├── database/
│   ├─ db.js (connection + migrations)
│   ├─ migrate.js (schema creation)
│   └─ migrate_patch_*.js (schema updates)
│
├── config/
│   ├─ redis.js (Redis client + helpers)
│   └─ email.js (SMTP configuration)
│
└── shared/
    └─ socketEvents.js (event name constants)
```

### Mobile App Structure

```
EromiChat-Mobile/
│
├── App.js
│   ├─ Sentry initialization
│   ├─ Error boundary wrapper
│   ├─ Auth state hydration
│   ├─ Message store hydration
│   └─ Root navigator
│
├── navigation/
│   ├─ RootNavigator (main navigation stack)
│   ├─ AuthNavigator (login/signup flow)
│   └─ AppNavigator (bottom tabs)
│
├── screens/
│   ├─ ChatScreen (DM list + messages)
│   ├─ PostScreen (channel posts)
│   ├─ ProfileScreen (user profile)
│   ├─ EventScreen (event list + details)
│   ├─ MarketplaceScreen
│   └─ etc.
│
├── components/
│   ├─ common/
│   │  ├─ Button
│   │  ├─ Input
│   │  ├─ Avatar
│   │  ├─ ErrorBoundary (catches JS errors)
│   │  ├─ ConnectionStatus (shows offline banner)
│   │  └─ MessageBubble
│   ├─ modals/
│   └─ loaders/
│
├── store/
│   ├─ authStore (user auth + login/logout)
│   ├─ messageStore (unread DM counts - persisted)
│   └─ postStore (cached posts)
│
├── services/
│   ├─ api.js (Axios client with token refresh)
│   ├─ socketService.js (Socket.IO client)
│   └─ authService.js (auth requests)
│
├── utils/
│   ├─ validators
│   ├─ formatters
│   └─ helpers
│
├── constants/
│   ├─ index.js (API_URL, colors, fonts)
│   └─ socketEvents.js (socket event names)
│
└── theme/
    └─ colors.js
```

---

## 🔐 Security Architecture

### Authentication & Authorization

```
Request Flow with Authentication:
1. Client sends request with Authorization header
   └─ Authorization: Bearer {accessToken}

2. Middleware (protect):
   a) Extract token from header
   b) Verify JWT signature (JWT_SECRET)
   c) If valid:
      ├─ Check Redis for token blacklist
      ├─ Check Redis user cache (60s TTL)
      ├─ If cache miss:
      │  └─ Query DB for user data
      │    └─ Cache result (60s)
      └─ Attach user to req.user
   d) If invalid/expired:
      └─ Return 401 Unauthorized

3. If 401 (access token expired):
   └─ Mobile app automatically:
      ├─ Call GET /api/auth/refresh
      ├─ Get new accessToken + refreshToken
      ├─ Retry original request
      └─ Queue pending requests while refreshing
```

### Rate Limiting Strategy

```
Global IP-based Limiter:
├─ 100 requests per 15 minutes (per IP)
└─ No authentication needed

Auth Endpoints (IP-based to prevent brute force):
├─ POST /api/auth/login: 10 attempts / 15 min per IP
├─ POST /api/auth/register: 10 attempts / 15 min per IP
└─ POST /api/auth/forgot-password: 5 attempts / 15 min per IP

User-based Limiter (authenticated requests):
├─ Key: "user:{userId}"
├─ Limit: 200 requests per 15 minutes per user
├─ Exception: Admins bypass rate limiting
└─ Examples:
   ├─ POST /api/posts: rate limited
   ├─ POST /api/posts/:postId/vote: rate limited
   └─ POST /api/posts/:postId/comments: rate limited

Socket.IO Rate Limiting (Redis):
├─ message:send - 30 per minute
├─ message:typing - 60 per minute
├─ channel:join - 20 per minute
└─ Sliding window algorithm (INCR + EXPIRE)
```

### XSS Protection

```
Content Sanitization Flow:
1. User submits form (POST/PUT/PATCH)
2. Express body-parser parses JSON/form data
3. XSS sanitizer middleware runs:
   ├─ Recursively walk request body
   ├─ For each string value:
   │  └─ Strip all HTML tags (library: xss)
   ├─ Keep non-string values unchanged
   └─ Return sanitized body
4. Controller receives clean data
5. Store in database
6. Return to client

Example:
Input:  { content: "<script>alert('XSS')</script>" }
Output: { content: "alert('XSS')" }
```

---

## 🗄️ Data Persistence Strategy

### PostgreSQL (Primary Store)
- Users, posts, comments, messages
- Events, marketplace listings, notifications
- Audit trail for deleted content (soft deletes available)

### Redis (Cache & Temporary)
- User session cache (60s TTL)
- Rate limiting counters (15min window)
- Token blacklist (until token expiry)
- Message queue (if offline)

### AWS S3 (File Storage)
- Profile images (private with signed URLs)
- Post images (private with signed URLs)
- Voice message audio files (private with signed URLs)

### Firebase (Push Notifications)
- Device token registration
- Notification delivery
- Analytics (optional)

---

## 📊 Scalability Considerations

### Current Deployment
- **Single Server**: Express on Node.js
- **Database**: PostgreSQL connection pool (20 max connections)
- **Cache**: Redis single instance
- **WebSocket**: Socket.IO with Redis adapter (supports multi-server)

### For 10,000+ Concurrent Users

```
Load Balancer (Nginx)
├─ Server 1 (Node.js + Express + Socket.IO)
├─ Server 2 (Node.js + Express + Socket.IO)
└─ Server 3 (Node.js + Express + Socket.IO)
    └─ All connect to shared Redis & PostgreSQL

Database:
├─ Read Replicas for queries
├─ Connection pooling (PgBouncer)
└─ Query optimization + caching

Real-Time:
├─ Socket.IO Redis adapter (pub/sub)
│  └─ Messages broadcast across servers
└─ Horizontal scaling without session affinity
```

### Performance Optimizations

1. **Database Indexes** (14+ indexes on hot queries)
2. **Query Caching** (Redis 60s TTL for user data)
3. **Message Pagination** (25 per page, cursor-based)
4. **Lazy Loading** (images, comments loaded on demand)
5. **Connection Pooling** (DB: max 20, Redis: auto)
6. **Rate Limiting** (prevents resource exhaustion)

---

## 🛠️ Technology Justification

| Technology | Why? | Alternative | Trade-offs |
|-----------|------|-----------|-----------|
| **Express.js** | Lightweight, proven, large ecosystem | Fastify, Hapi | Less performance than Fastify, but more stable |
| **PostgreSQL** | ACID, relationships, JSON support | MongoDB, DynamoDB | RDBMS overhead vs flexibility of NoSQL |
| **Redis** | Fast cache, rate limiting, pub/sub | Memcached, RabbitMQ | Single-threaded, memory-only |
| **Socket.IO** | Reliable WebSocket fallback | ws, Pusher | Heavier than raw ws, but battle-tested |
| **JWT** | Stateless auth, distributed-friendly | Session cookies, OAuth2 | No revocation until expiry |
| **React Native** | Cross-platform (iOS/Android) | Flutter, native | Larger bundle size, slower than native |
| **Zustand** | Lightweight state, no boilerplate | Redux, MobX, Context | Less ecosystem than Redux |

---

## 📈 Monitoring & Observability

### Logging
- **Winston**: Structured JSON logs
- **Levels**: error, warn, info, http, debug
- **Transports**: Console (dev), files (prod)

### Error Tracking
- **Sentry**: Production error monitoring
- **Filters**: Ignores JWT/network errors
- **Sampling**: 10% of transactions (APM)

### Performance Metrics
- **Socket.IO**: Connected users, message latency
- **Database**: Query execution time, connection pool usage
- **API**: Response times by endpoint

---

## 🔄 CI/CD Pipeline (Recommended)

```
1. Code Push to main branch
   └─ Trigger CI/CD pipeline

2. Lint & Format Check
   ├─ ESLint
   ├─ Prettier
   └─ Fail if code style issues

3. Security Scan
   ├─ npm audit (dependency vulnerabilities)
   ├─ SAST (static analysis)
   └─ Snyk (comprehensive)

4. Test Suite
   ├─ Unit tests
   ├─ Integration tests
   └─ Coverage report (>80%)

5. Build & Deploy
   ├─ Build Docker image
   ├─ Run database migrations
   ├─ Deploy to staging
   ├─ Smoke tests
   └─ If all pass: Deploy to production

6. Post-Deploy
   └─ Health check
      └─ GET /health
```

---

## See Also

- [Security Architecture](SECURITY.md#security-architecture)
- [Database Design](DATABASE.md#schema-design)
- [API Architecture](API.md#rest-principles)
- [Deployment Architecture](DEPLOYMENT.md#infrastructure)
