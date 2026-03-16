# EromiChat - Complete Setup Guide

## 📋 Prerequisites

### System Requirements

- **macOS/Linux/Windows** with Bash terminal
- **Node.js** 18+ ([Download](https://nodejs.org/)) - Check: `node --version`
- **npm** 9+ (comes with Node.js) - Check: `npm --version`
- **Git** 2.3+ ([Download](https://git-scm.com/)) - Check: `git --version`
- **PostgreSQL** 12+ ([Download](https://www.postgresql.org/download/)) - Check: `psql --version`
- **Redis** 6+ ([Download](https://redis.io/download)) - Check: `redis-cli --version`

### Recommended Editors

- **Visual Studio Code** with extensions:
  - ES7+ React/Redux/React-Native snippets
  - Prettier - Code formatter
  - Thunder Client (API testing)
  - SQLTools (database explorer)

---

## 🖥️ Backend Setup

### Step 1: Clone Repository

```bash
cd ~/Development
git clone <repository-url> EromiChat
cd EromiChat/EromiChat-Backend
```

### Step 2: Install Dependencies

```bash
npm install
```

**Expected Output:**
```
added 165 packages in 45s
```

### Step 3: Create Environment File

```bash
cp .env.example .env
```

### Step 4: Configure Environment Variables

Edit `.env` with your values:

```env
# ─── Application ───────────────────────────────────────
NODE_ENV=development
PORT=5000
APP_NAME=EromiChat

# ─── Database (PostgreSQL) ─────────────────────────────
# Option 1: Use DATABASE_URL (recommended for production)
DATABASE_URL=postgresql://postgres:password@localhost:5432/eromichat

# Option 2: Individual parameters (for local development)
# DB_HOST=localhost
# DB_PORT=5432
# DB_NAME=eromichat
# DB_USER=postgres
# DB_PASSWORD=password

# ─── Cache (Redis) ─────────────────────────────────────
REDIS_URL=redis://localhost:6379

# ─── JWT Secrets (Generate cryptographically random) ───
# Run: node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
JWT_SECRET=your_64_char_random_string_here
JWT_REFRESH_SECRET=your_different_64_char_random_string
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=30d

# ─── Client URL (for CORS) ─────────────────────────────
CLIENT_URL=http://192.168.1.x:8081

# ─── Email (SMTP) ──────────────────────────────────────
SMTP_HOST=smtp.mailtrap.io
SMTP_PORT=587
SMTP_USER=your_mailtrap_username
SMTP_PASS=your_mailtrap_password
EMAIL_FROM=noreply@eromichat.app

# ─── AWS S3 (for file uploads) ─────────────────────────
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_aws_access_key
AWS_SECRET_ACCESS_KEY=your_aws_secret_key
AWS_S3_BUCKET=eromichat-uploads

# ─── Firebase (push notifications) ────────────────────
FIREBASE_PROJECT_ID=your-firebase-project
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxx@project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

# ─── Monitoring (Sentry) ──────────────────────────────
SENTRY_DSN=  # Leave empty for development
```

### Step 5: Setup PostgreSQL Database

**macOS/Linux:**
```bash
# Start PostgreSQL
brew services start postgresql@15  # macOS
# Or sudo systemctl start postgresql  # Linux

# Create database
createdb eromichat

# Verify
psql eromichat -c "SELECT version();"
```

**Windows:**
```bash
# PostgreSQL should be running as service
# Open pgAdmin to verify connection
```

**Check Connection:**
```bash
psql -U postgres -d eromichat -c "SELECT 1;"
```

**Expected Output:**
```
 ?column?
----------
        1
(1 row)
```

### Step 6: Setup Redis Cache

**macOS/Linux:**
```bash
# Start Redis
brew services start redis  # macOS
# Or redis-server  # Linux (runs in foreground)

# Verify (in another terminal)
redis-cli ping
```

**Expected Output:**
```
PONG
```

**Windows:**
```bash
# Redis should be running as service
# Or: redis-server.exe (in Redis directory)
```

### Step 7: Initialize Database

```bash
npm run db:migrate
```

**Expected Output:**
```
✅ Database migrations completed
✅ Created schema with all tables
✅ Created 14 indexes
```

**Verify Schema:**
```bash
psql eromichat -c "\dt"
```

**Expected Output:**
```
List of relations
Schema |         Name         | Type  | Owner
--------+----------------------+-------+----------
 public | users                | table | postgres
 public | posts                | table | postgres
 public | messages             | table | postgres
...
```

### Step 8: Start Backend Server

```bash
npm start
```

**Expected Output:**
```
✅ PostgreSQL connected — database: eromichat
✅ Redis connected
✅ Message cleanup scheduler started
✅ Socket.IO Redis adapter initialized
✅ EromiChat server started
   Port: 5000
   Environment: development
```

**Test Health Endpoint:**
```bash
curl http://localhost:5000/health
```

**Expected Output:**
```json
{
  "status": "ok",
  "app": "EromiChat",
  "timestamp": "2024-03-16T14:30:00.000Z",
  "env": "development"
}
```

---

## 📱 Mobile App Setup

### Step 1: Navigate to Mobile Directory

```bash
cd ../EromiChat-Mobile
```

### Step 2: Install Dependencies

```bash
npm install
```

**Expected Output:**
```
added 523 packages in 2m45s
```

### Step 3: Create Environment File

```bash
cp .env.example .env
```

### Step 4: Configure Environment Variables

Edit `.env`:

```env
# ─── Sentry (Error Monitoring) ──────────────────────
EXPO_PUBLIC_SENTRY_DSN=
# Leave empty for development, add DSN for production
```

### Step 5: Start Development Server

```bash
npm start
```

**Expected Output:**
```
› Using Expo Go
› Web UI available at http://localhost:19000

📱 Expo QR Code
[QR Code displays here]

› Press a │ open Android Emulator
› Press i │ open iOS Simulator
› Press w │ open web
› Press r │ reload app
› Press m │ toggle menu
```

### Step 6: Open App

#### Option A: Expo Go App (Recommended for Testing)

```bash
# 1. Install Expo Go on your phone from App Store/Play Store
# 2. Point camera at QR code (or enter manually)
# 3. App loads in Expo Go
```

#### Option B: Android Emulator

```bash
# Press a (from npm start output)
# Emulator opens and app installs
```

#### Option C: iOS Simulator (macOS only)

```bash
# Press i (from npm start output)
# Simulator opens and app installs
```

**Expected App Startup:**
- Splash screen appears
- Login/signup screen loads
- Connection status shows in top banner

### Step 7: Test Login

```
1. Click "Sign Up"
2. Email: test@comsats.edu.pk
3. Username: test_user
4. Password: SecurePass123!
5. Courses: CS101, SE201
6. Check email for verification link (Mailtrap)
7. Click verification link
8. Back to app, login with credentials
9. App loads home screen
```

---

## 🌐 Admin Dashboard

### Open in Browser

```bash
# Navigate to admin folder
cd ../EromiChat-Admin

# Start simple HTTP server
python3 -m http.server 8000
# Or: npx http-server

# Open browser
open http://localhost:8000
```

**Note:** Admin dashboard is for demo purposes (mock data only). Connect to backend API when implementing.

---

## ⚙️ Configuration Reference

### Environment Variables Checklist

Backend (`.env`):
- [ ] `DATABASE_URL` or individual `DB_*` vars
- [ ] `REDIS_URL`
- [ ] `JWT_SECRET` (64+ random characters)
- [ ] `JWT_REFRESH_SECRET` (64+ random characters)
- [ ] `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`
- [ ] `AWS_*` (if using S3)
- [ ] `FIREBASE_*` (if using push notifications)
- [ ] `CLIENT_URL` (frontend URL for CORS)

Mobile (`.env`):
- [ ] `EXPO_PUBLIC_SENTRY_DSN` (optional in dev)

---

## 🔧 Database Configuration

### PostgreSQL Connection String Formats

**Local Development:**
```
postgresql://postgres:password@localhost:5432/eromichat
```

**Remote (Heroku):**
```
postgres://user:password@host:port/dbname
```

**Remote (Railway):**
```
postgresql://user:password@container.railway.internal:5432/dbname
```

**Remote (AWS RDS):**
```
postgresql://admin:password@db-instance.region.rds.amazonaws.com:5432/dbname
```

### Verify Database Connection

```bash
# From backend directory
node -e "
const { connectDB } = require('./database/db');
connectDB().then(() => console.log('✅ Connection OK')).catch(e => console.error('❌', e.message));
"
```

---

## 🔐 Security Configuration

### Generate Strong Secrets

```bash
# Generate JWT Secret
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
# Output: abc123def456...

# Generate Refresh Secret (different!)
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
# Output: xyz789uvw456...
```

### .env Security

**DO NOT:**
- ❌ Commit `.env` to git
- ❌ Share `.env` on Slack/email
- ❌ Hardcode secrets in code
- ❌ Use same secrets for dev/prod

**DO:**
- ✅ Add `.env` to `.gitignore`
- ✅ Use `.env.example` as template
- ✅ Different secrets per environment
- ✅ Rotate secrets monthly
- ✅ Use secret management tools (AWS Secrets Manager, etc.)

---

## 🐛 Troubleshooting Setup

### Issue: "Cannot find module 'express'"

**Solution:**
```bash
npm install  # Run in correct directory
cd EromiChat-Backend && npm install   # Make sure you're in backend dir
```

### Issue: "PostgreSQL unknown database"

**Solution:**
```bash
# Create database
createdb eromichat

# Run migrations
npm run db:migrate
```

### Issue: "Redis connection refused"

**Solution:**
```bash
# Start Redis
redis-server  # Linux/macOS
redis-server.exe  # Windows

# Verify it's running
redis-cli ping  # Should return PONG
```

### Issue: "Port 5000 already in use"

**Solution:**
```bash
# Option 1: Use different port
PORT=5001 npm start

# Option 2: Kill process using port
# macOS/Linux
lsof -ti:5000 | xargs kill -9

# Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F
```

### Issue: "SMTP connection failed"

**Solution:**
```
1. Check SMTP credentials in .env
2. Register at: https://mailtrap.io
3. Copy credentials from Mailtrap dashboard
4. Enable "Less secure apps" if using Gmail
```

### Issue: "App crashes on startup"

**Solution:**
```bash
# Check logs for errors
npm start  # Look at console output

# Run validation
node -e "const { validateEnv } = require('./utils/env_validator'); validateEnv();"

# Debug
DEBUG=* npm start  # Verbose logging
```

---

## 📚 Next Steps

1. **Backend Development**: See [API.md](API.md) for endpoints
2. **Mobile Development**: See [MOBILE_APP.md](MOBILE_APP.md)
3. **Deployment**: See [DEPLOYMENT.md](DEPLOYMENT.md)
4. **Architecture**: See [ARCHITECTURE.md](ARCHITECTURE.md)

---

## 💡 Tips

### Development Workflow

```bash
# Terminal 1: Backend
cd EromiChat-Backend
npm start

# Terminal 2: Mobile
cd EromiChat-Mobile
npm start

# Terminal 3: Database CLI (optional)
psql eromichat

# Terminal 4: Redis CLI (optional)
redis-cli
```

### Useful Commands

```bash
# Backend
npm start           # Start server
npm run db:migrate  # Run migrations
npm test            # Run tests

# Mobile
npm start           # Start Expo dev server
npm run build       # Build APK/IPA
npm run eject       # Eject from Expo (one-way)

# Database
psql eromichat -c "SELECT * FROM users LIMIT 1;"
```

### Debugging

```bash
# Debug backend with Chrome DevTools
node --inspect-brk server.js
# Then open: chrome://inspect

# Debug mobile (in Expo Go)
# Shake phone → Debug remote JS
```

---

See Also:
- [Deployment Guide](DEPLOYMENT.md)
- [Troubleshooting](TROUBLESHOOTING.md)
- [Security Setup](SECURITY.md#production-security-checklist)
