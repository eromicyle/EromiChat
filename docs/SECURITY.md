# EromiChat - Security Documentation

**Security Grade: A- (Production-Ready)**

---

## 🔒 Security Overview

EromiChat implements defense-in-depth security across all layers:

```
User Input
    ↓
XSS Sanitization (strip HTML)
    ↓
Input Validation (type + constraints)
    ↓
Authentication Check (JWT)
    ↓
Rate Limiting (per-user or per-IP)
    ↓
Authorization (resource ownership)
    ↓
Database Query (parameterized)
    ↓
Response Sanitization (no sensitive data)
```

---

## 🔐 Authentication

### Password Security

```javascript
Hash Algorithm:  bcrypt
Cost Factor:     12 (100ms per hash)
Minimum Length:  8 characters

Requirements:
✓ At least 1 uppercase letter
✓ At least 1 number
✓ No dictionary words
✓ Not username or email variations
```

**Example Flow:**
```
User enters: "SecurePass123!"
Validation: ✓ (8+ chars, uppercase, number)
Bcrypt Hash: $2b$12$abcdef... (100ms)
Store in DB: hash (NEVER plaintext)

Login:
Compare Input + Hash: bcrypt.compare() ✓ Match
```

### JWT Tokens

| Token | Expiry | Rotation | Storage |
|-------|--------|----------|---------|
| **Access Token** | 15 minutes | On refresh | Memory + SecureStore (mobile) |
| **Refresh Token** | 30 days | Every refresh | Secure database + SecureStore |

**Token Structure:**
```json
Access Token Payload:
{
  "id": "user-uuid",
  "username": "john_doe",
  "email": "john@comsats.edu.pk",
  "is_admin": false,
  "iat": 1710854400,
  "exp": 1710855300
}

Signing: HS256 with JWT_SECRET (64+ chars)
```

### Token Refresh Flow (Race Condition Safe)

```
Scenario: Multiple simultaneous 401s (bad network)

1. Request A gets 401
   ├─ set isRefreshing = true
   └─ Start refresh token request

2. Request B gets 401
   ├─ Check if isRefreshing = true
   ├─ Queue this request
   └─ Wait for refresh to complete

3. Request C gets 401
   ├─ Check if isRefreshing = true
   ├─ Queue this request
   └─ Wait for refresh to complete

4. Refresh completes
   ├─ get new accessToken
   ├─ Process queue with new token
   ├─ Retry A, B, C with new token
   └─ set isRefreshing = false
```

### Logout & Token Blacklisting

```
Timeline:

1. User clicks logout
   └─ POST /auth/logout

2. Backend:
   ├─ Add accessToken to Redis blacklist (15 min TTL)
   ├─ Add refreshToken to Redis blacklist (30 day TTL)
   ├─ Clear refreshToken from DB
   └─ Invalidate user cache

3. Client:
   ├─ Delete accessToken from SecureStore
   ├─ Delete refreshToken from SecureStore
   ├─ Clear user data from Zustand
   └─ Navigate to login screen

4. Future Requests:
   ├─ If accessToken specified:
   │  └─ Check Redis blacklist → 401 Unauthorized
   └─ If refreshToken used:
      └─ Check Redis blacklist → 401 Unauthorized
```

---

## 🛡️ Input Validation & Sanitation

### XSS Protection

**Attack Vector:**
```javascript
// User submits hostile content
POST /posts
{
  "content": "<script>alert('Hacked!')</script>"
}
```

**Defense:**
```javascript
// 1. Express middleware parses JSON
app.use(express.json());

// 2. XSS sanitizer runs (BEFORE routes)
app.use(sanitizeBody);  // Strips ALL HTML tags

// 3. Controller receives clean data
{
  "content": "alert('Hacked!')"  // HTML removed
}

// 4. Store in DB (safe)
// 5. Return to client (safe to render)
```

**What gets removed:**
- `<script>`, `<iframe>`, `<img onerror=...>`
- `onclick`, `onerror`, `onload` attributes
- HTML comments,
 `<!DOCTYPE>`
- SVG with event handlers

**What stays:**
- Text content
- URLs (as text, not href)
- Markdown-safe content

**Implementation:**
```javascript
// Library: xss v1.0.15
const cleanContent = xss(dirtyContent, {
  whiteList: {},  // No HTML tags allowed
  stripIgnoredTag: true,  // Remove unsafe tags
});
```

### SQL Injection Prevention

**Attack Vector:**
```javascript
// Vulnerable code (DO NOT USE)
const query = `SELECT * FROM users WHERE email = '${email}'`;
```

**Defense:**
```javascript
// All queries use parameterized statements
const result = await queryDB(
  'SELECT * FROM users WHERE email = $1',
  [email]  // Parameters separated from query
);

// Database driver escapes parameters automatically
// Immune to injection
```

**All Backend Queries:**
- ✅ Use `$1, $2, $3` placeholders
- ✅ Pass parameters array separately
- ✅ Never concatenate user input into SQL

### Email Validation

```javascript
// Verify format using validator
if (!email.match(/@comsats\.edu\.pk$/)) {
  throw new AppError('Must use @comsats.edu.pk email', 400);
}

// Check reserved emails (admin accounts)
const reserved = ['admin@', 'root@', 'system@'];
if (reserved.some(r => email.startsWith(r))) {
  throw new AppError('This email is reserved', 400);
}
```

### Password Reset Token Security

```
1. User requests forgot-password
   └─ POST /auth/forgot-password { email }

2. Backend:
   ├─ Generate random token (32 bytes)
   ├─ Hash token using bcrypt (NEVER store plain token)
   ├─ Store hash in DB with 1-hour expiry
   └─ Send reset link to email: /reset?token=...

3. Token in Email (plain):
   └─ One-time use only
   └─ Expires in 1 hour
   └─ Only works with correct password format

4. User clicks link & submits new password
   ├─ POST /auth/reset-password { token, newPassword }

5. Backend:
   ├─ Hash submitted token
   ├─ Compare with DB hash (bcrypt.compare)
   ├─ If match:
   │  ├─ Update password
   │  ├─ Clear reset token
   │  ├─ Blacklist all active sessions
   │  └─ User must login again
   └─ If no match:
      └─ 400 Invalid or expired token

6. Security:
   ✓ Tokens are hashed (can't extract from DB)
   ✓ Single-use (deleted after reset)
   ✓ Time-limited (1 hour)
   ✓ Cryptographically random
```

---

## 🚨 Rate Limiting

### Strategy

```
┌─ Public Endpoints (no auth)
│  └─ IP-based, 100 req/15min
│     (prevents brute force on login/register)
│
├─ Auth Endpoints
│  └─ IP-based, 10 req/15min
│     (super strict - prevents dictionary attacks)
│
└─ Authenticated Endpoints
   └─ User-based (req.user.id as key)
      └─ 200 req/15min per user
      └─ Admins bypass limit
         (prevents spam/DoS from logged-in users)
```

### Socket.IO Rate Limiting

```javascript
// Per-event limits (sliding window via Redis)
{
  'message:send':    30,  // 30/min
  'message:typing':  60,  // 60/min
  'channel:join':    20,  // 20/min
  'post:create':     10,  // 10/min
  default:           60   // 60/min
}

// Algorithm:
// 1. INCR key (Redis)
// 2. On first increment, EXPIRE key 60 seconds
// 3. If count > limit, reject event
// 4. TTL auto-expires old increments
```

### Headers Returned

```http
HTTP/1.1 200 OK
RateLimit-Limit: 200
RateLimit-Remaining: 195
RateLimit-Reset: 1710854700

HTTP/1.1 429 Too Many Requests
RateLimit-Limit: 200
RateLimit-Remaining: 0
RateLimit-Reset: 1710854700
Retry-After: 120
```

---

## 🔑 Authorization

### Ownership Checks

```javascript
// Before delete/update operations:

// 1. Delete own post
DELETE /posts/:postId
├─ Check: req.user.id === post.author_id
├─ If false: 403 Forbidden
└─ If true: proceed

// 2. Delete other user's post (admin override)
├─ Check: req.user.is_admin || req.user.id === post.author_id
├─ If false: 403 Forbidden
└─ If true: proceed

// 3. View private profile
├─ Check: req.user.id === userId || req.user.is_admin
├─ If false: return public profile only
└─ If true: return full profile
```

### Role-Based Access Control (RBAC)

```javascript
// Admin-only operations
app.delete('/users/:id/ban', protect, adminOnly, banUser);
app.get('/reports', protect, adminOnly, getReports);
app.post('/events', protect, adminOnly, createEvent);

// adminOnly middleware:
const adminOnly = (req, res, next) => {
  if (!req.user?.is_admin) {
    return next(new AppError('Admins only', 403));
  }
  next();
};
```

### Account Restrictions

```javascript
// Banned Users
├─ Cannot login
├─ Cannot post/comment
├─ Cannot send messages
└─ Check on every protected request

// Unverified Email
├─ Cannot login (until verified)
├─ Can register but must verify first
└─ 24-hour token expiry
```

---

## 🛡️ Transport Security

### HTTPS (Production Required)

```
Development:   HTTP://localhost:5000 ✓ (safe, local)
Staging:       HTTPS://staging.app    ✓ (required)
Production:    HTTPS://www.app        ✓ (required)

Enforcement:
- Certificate: Let's Encrypt (free, auto-renew)
- Redirect: HTTP → HTTPS
- HSTS Header: max-age=31536000 (1 year)
```

### Helmet.js Security Headers

```http
X-Frame-Options: DENY
  → Prevents clickjacking

X-Content-Type-Options: nosniff
  → Prevents MIME sniffing

X-XSS-Protection: 1; mode=block
  → Enables browser XSS filters

Strict-Transport-Security: max-age=31536000
  → Forces HTTPS

Content-Security-Policy: default-src 'self'
  → Restricts content sources
```

### CORS Configuration

```javascript
app.use(cors({
  origin: process.env.CLIENT_URL,  // NOT '*'
  credentials: true,  // Allow cookies
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
```

**Environment Variable:** `CLIENT_URL=https://mobile.app.com`

---

## 🔍 Data Protection

### Personally Identifiable Information (PII)

**Never expose:**
- Password hash (even with salt)
- Email verification tokens
- Password reset tokens
- FCM device tokens
- IP addresses (unless necessary)

**Safe to expose:**
- Username (pseudonymous)
- Profile bio (user-provided)
- Created date (account age only)
- Verified status (boolean only)

**Example API Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "username": "john_doe",      // ✓ OK - pseudonymous
      "bio": "CS student",         // ✓ OK - user provided
      "avatar_url": "https://",    // ✓ OK - user uploaded
      "is_verified": true,         // ✓ OK - boolean only
      "created_at": "2024-03-16"   // ✓ OK - date only
      // ✗ NOT INCLUDED:
      // - email (private)
      // - password_hash (never)
      // - refresh_token (secret)
      // - ip_address (tracking)
    }
  }
}
```

### Message Privacy

```
Direct Messages:
├─ Only sender + receiver can view
├─ Expire after 45 days (auto-delete)
├─ Deleted to preserve privacy
└─ S3 files accessed via signed URLs (temporary access)

Public Posts:
├─ Visible to all logged-in users
├─ Can be anonymous
├─ But content searchable/reportable
└─ Immutable (edit creates new version, original kept)
```

---

## 🔔 Email Security

### SMTP Configuration

```
Provider:    SendGrid / Postmark / SES
Port:        587 (TLS) or 465 (SSL)
Auth:        OAuth2 or API Key (NOT plaintext password)
Environment: Stored in .env (NOT committed to git)

Safe Practices:
✓ API keys rotated monthly
✓ Different keys for dev/staging/prod
✓ Keys audited in version control
✓ Alerts on failed SMTP delivery
```

### Email Verification

```
Flow:
1. User registers with email
2. Generate 32-byte random token
3. Hash token (bcrypt)
4. Store hash in DB with 24h expiry
5. Send plain token via email (one-time link)
6. User clicks link

Security:
✓ Token hashes stored (can't extract from DB leak)
✓ Single-use (deleted after verification)
✓ 24-hour expiry
✓ Timing checks prevent brute force
```

---

## 🔐 File Upload Security

### Validation

```javascript
// 1. MIME Type Check (browser level)
const allowed = ['image/jpeg', 'image/png', 'audio/mpeg', 'audio/mp4'];
if (!allowed.includes(file.type)) {
  throw new Error('Invalid file type');
}

// 2. File Size Limit
if (file.size > 10 * 1024 * 1024) {
  throw new Error('File too large (max 10MB)');
}

// 3. Server-Side MIME Verification
// Using: file-type library (checks magic bytes)
const type = await FileType.fromBuffer(file.buffer);
if (!allowed.includes(type.mime)) {
  throw new Error('File type mismatched');
}

// 4. Random Filename
const filename = `${crypto.randomUUID()}${ext}`;

// 5. S3 Storage
// - Private ACL (not public-read)
// - Encrypted at rest
// - Temporary signed URLs for access
```

### S3 Access Control

```javascript
// Upload to S3
s3.putObject({
  Bucket: 'eromichat-uploads',
  Key: `uploads/${randomUUID().jpg`,
  Body: fileBuffer,
  // NO ACL: 'public-read'  ← NOT THIS
  ContentType: 'image/jpeg',
  ServerSideEncryption: 'AES256',  // Encrypt at rest
});

// Access from App
const signedUrl = s3.getSignedUrl('getObject', {
  Bucket: 'eromichat-uploads',
  Key: 'uploads/uuid.jpg',
  Expires: 3600,  // 1 hour expiry
});

// Benefits:
✓ Files not publicly discoverable
✓ Temporary access (1 hour)
✓ Usage auditable
✓ Easy to revoke access
```

---

## 📊 Monitoring & Threat Detection

### Sentry Monitoring

```javascript
// Production Only
if (process.env.NODE_ENV === 'production' && process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    beforeSend(event) {
      // Filter out noise (JWT errors, network timeouts)
      if (shouldIgnore(event)) return null;
      return event;
    },
  });
}

// Automatic Capture:
- Unhandled exceptions
- API 500 errors
- Promise rejections
- Socket.IO errors

// Manual Capture:
Sentry.captureException(error);
```

### Winston Logging

```
Levels (default: development=debug, production=info):

ERROR:   Unrecoverable errors, system failures
         → Also sent to Sentry

WARN:    Suspicious activity, rate limits exceeded
         → Monitor for patterns

INFO:    Normal operations (login, logout, etc.)
         → Audit trail

HTTP:    HTTP request/response (Morgan)
         → Performance monitoring

DEBUG:   Development-only details
         → Local debugging only

Example:
logger.error('Database connection failed', {
  error: err.message,
  userId: req.user?.id,
  attempt: 1,
})
```

### Suspicious Activity Detection

```
Monitor for:
├─ Multiple failed login attempts (rate limited)
├─ Banned users trying to access
├─ Rapid post creation (rate limited)
├─ Mass message sending (rate limited)
├─ Unusual file upload patterns
└─ Admin actions (log all)
```

---

## ✅ Production Security Checklist

Before deploying to production, verify:

- [ ] Generate strong JWT secrets (64+ chars):
  ```bash
  node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
  ```

- [ ] Set environment variables:
  ```env
  NODE_ENV=production
  JWT_SECRET=xxx (64+ chars)
  JWT_REFRESH_SECRET=yyy (64+ chars, different)
  SENTRY_DSN=https://...@sentry.io/...
  ```

- [ ] Enable HTTPS with valid certificate

- [ ] Configure CORS to specific origin (NOT '*')

- [ ] Set up database backups (daily)

- [ ] Enable Redis persistence

- [ ] Configure Sentry alerting

- [ ] Enable audit logging for admin actions

- [ ] Test password reset flow

- [ ] Test logout + blacklist

- [ ] Verify XSS sanitization works

- [ ] Test rate limiting

- [ ] Check S3 permissions (private, not public)

- [ ] Enable monitoring/alerting

- [ ] Set up log aggregation

- [ ] Plan incident response

---

## 🚨 OWASP Top 10 Compliance

| OWASP | Vulnerability | EromiChat Status | Mitigation |
|-------|---|---|---|
| A1 | Broken Access Control | ✅ Mitigated | JWT + ownership checks + admin-only middleware |
| A2 | Cryptographic Failures | ✅ Mitigated | HTTPS enforced + passwords hashed (bcrypt cost 12) |
| A3 | Injection | ✅ Mitigated | Parameterized SQL queries, XSS sanitization |
| A4 | Insecure Design | ✅ Mitigated | JWT expiry (15min), token rotation, rate limiting |
| A5 | Security Misconfiguration | ✅ Mitigated | Environment validation, secure defaults |
| A6 | Vulnerable Dependencies | ✅ Monitored | npm audit, update cadence, Snyk scanning |
| A7 | Authentication Failures | ✅ Mitigated | Email verification, bcrypt, 2FA-ready |
| A8 | Data Integrity Failures | ✅ Mitigated | Content sanitization, input validation |
| A9 | Logging Failures | ✅ Mitigated | Sentry + Winston logging all significant events |
| A10 | SSRF | ✅ Mitigated | S3 preset bucket, no user-provided URLs |

---

See Also:
- [Architecture - Security](ARCHITECTURE.md#security-architecture)
- [Setup - Security Configuration](SETUP.md#security)
- [Deployment - SSL/TLS](DEPLOYMENT.md#ssltls)
