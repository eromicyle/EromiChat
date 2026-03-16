# EromiChat - Troubleshooting Guide

## 🐛 Backend Issues

### Port Conflicts

**Error:** `Error: listen EADDRINUSE :::5000`

**Solution:**
```bash
# Find process using port 5000
lsof -i :5000  # macOS/Linux
netstat -ano | findstr :5000  # Windows

# Kill process
kill -9 <PID>  # macOS/Linux
taskkill /PID <PID> /F  # Windows

# OR use different port
PORT=5001 npm start
```

### Database Connection Failed

**Error:** `Error: connect ECONNREFUSED 127.0.0.1:5432`

**Solution:**
```bash
# Verify PostgreSQL is running
psql -l

# Start PostgreSQL
brew services start postgresql  # macOS
sudo systemctl start postgresql  # Linux

# Create database if missing
createdb eromichat

# Test connection
psql eromichat -c "SELECT 1;"
```

### Redis Connection Refused

**Error:** `Error: connect ECONNREFUSED 127.0.0.1:6379`

**Solution:**
```bash
# Start Redis
redis-server  # macOS/Linux
redis-server.exe  # Windows

# Test connection
redis-cli ping  # Should return PONG

# Verify URL in .env
# REDIS_URL=redis://localhost:6379
```

### Environment Validation Failed

**Error:** `❌ ENVIRONMENT VALIDATION FAILED: Missing required environment variable: JWT_SECRET`

**Solution:**
```bash
# Generate strong secrets
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# Add all required variables to .env
# Use .env.example as template
cat .env.example
```

### SMTP Connection Failed

**Error:** `Error: Invalid login: 535 5.7.3 Authentication unsuccessful`

**Solution:**
```
1. Check SMTP credentials in .env
2. Test with Mailtrap:
   - Register at https://mailtrap.io
   - Copy SMTP credentials from dashboard
   - Update .env
   - Try again
3. For Gmail:
   - Enable "Less secure app access"
   - Use app-specific password
```

### JWT Token Expired Error

**Error:** `TokenExpiredError: jwt expired`

**Solution:**
- Mobile app automatically refreshes token
- Check if `JWT_EXPIRES_IN=15m` in .env
- Manual token refresh:
  ```bash
  POST /api/auth/refresh
  { "refreshToken": "..." }
  ```

---

## 📱 Mobile App Issues

### Import Path Errors

**Error:** `Error: Cannot find module './src/navigation/RootNavigator'`

**Solution:** ✅ Already Fixed!
```javascript
// Correct path (no src/ prefix)
import RootNavigator from './navigation/RootNavigator';
```

### API Connection Timeout

**Error:** `Network request failed` or `ECONNREFUSED`

**Solution:**
```
1. Check backend is running
   - curl http://localhost:5000/health
   - Should return { "status": "ok" }

2. Fix API URL in constants/index.js
   // Wrong:
   export const API_URL = 'http://localhost:5000/api';

   // Correct (use machine IP, not localhost):
   export const API_URL = 'http://192.168.1.x:5000/api';

3. Check network connectivity
   - Phone on same WiFi as computer
   - Firewall allows port 5000

4. Test with curl
   curl http://192.168.1.x:5000/health
```

### Socket.IO Connection Failed

**Error:** `socket.io connection timeout`

**Solution:**
```
1. Check SOCKET_URL matches API_URL
   // In constants/index.js
   export const API_URL = 'http://192.168.1.x:5000/api';
   export const SOCKET_URL = 'http://192.168.1.x:5000';

2. Test Socket connection
   - Connection status banner shows "Retrying..."
   - Check backend logs for socket errors

3. Ensure WebSocket is enabled
   - Heroku allows WebSocket ✓
   - Some proxies may block it
```

### App Crashes on Startup

**Error:** `React Native app crashes with blank screen`

**Solution:**
```bash
# 1. Check logs
npm start

# 2. Look for Error Boundary display
# If red screen shows, read error message

# 3. Common: Missing dependencies
npm install

# 4. Clear cache and rebuild
npm start --clear
# Ctrl+M (Android) or Cmd+M (iOS)
# Tap "Clear Cache"

# 5. Reinstall to device
expo install
expo start
# Scan QR code again
```

### Authentication Issues

**Error:** `403 Forbidden` or `401 Unauthorized`

**Causes & Solutions:**

1. **Token Expired**
   - App auto-refreshes ✓
   - Check logs for refresh errors

2. **User Banned**
   - Check backend: `SELECT is_banned FROM users WHERE id = ...`
   - Contact admin to unban

3. **Email Not Verified**
   - Check: `SELECT is_verified FROM users ...`
   - Verify email first
   - Check spam folder for verification link

4. **Blacklisted Token** (after logout)
   - This is expected ✓
   - User must login again

---

## 🗄️ Database Issues

### Migration Failed

**Error:** `Error: relation "users" already exists`

**Solution:**
```bash
# Check current migrations
psql eromichat -c "SELECT * FROM pg_tables WHERE schemaname = 'public';"

# If tables exist but migrations didn't track them:
# Option 1: Backup and reset
pg_dump eromichat > backup.sql
dropdb eromichat
createdb eromichat
npm run db:migrate

# Option 2: Manually mark as migrated
# In database/migrate.js, update logic to check existing tables
```

### Out of Connections

**Error:** `Error: remaining connection slots are reserved`

**Solution:**
```javascript
// Increase connection pool size in db.js
const pool = new Pool({
  max: 30,  // Increase from 20
  idleTimeoutMillis: 30000,
});

// Or: Too many idle connections
// Decrease idleTimeoutMillis to close stale connections faster
```

### Slow Queries

**Error:** API responses taking >1 second

**Solution:**
```sql
-- Check slow queries
SELECT query, calls, mean_time
FROM pg_stat_statements
WHERE mean_time > 1000
ORDER BY mean_time DESC;

-- Create missing indexes
CREATE INDEX idx_messages_receiver ON messages(receiver_id);
CREATE INDEX idx_posts_channel ON posts(channel_id);

-- Check query plan
EXPLAIN ANALYZE
SELECT * FROM posts WHERE channel_id = '...';
```

---

## 🔍 Debugging Tips

### Enable Verbose Logging

**Backend:**
```bash
DEBUG=* npm start  # Show all logs

# Or specific module:
DEBUG=socket.io* npm start
DEBUG=pg* npm start  # PostgreSQL
```

**Mobile:**
```javascript
// In services/api.js
api.interceptors.request.use((config) => {
  console.log('📤 Request:', config.method.toUpperCase(), config.url);
  return config;
});

api.interceptors.response.use(
  (response) => {
    console.log('📥 Response:', response.config.url, response.status);
    return response;
  },
  (error) => {
    console.error('❌ Error:', error.config?.url, error.response?.status);
    return Promise.reject(error);
  }
);
```

### Browser DevTools

```javascript
// Backend with Chrome DevTools
node --inspect-brk server.js
# Open: chrome://inspect
# Click "inspect" link
# Set breakpoints, step through code

// Mobile (Expo Go)
// Shake device → "Debug remote JS"
// Opens Browser DevTools
```

### Check Logs

**Backend:**
```bash
# All error logs (production)
tail -f logs/error.log

# Recent logs
tail logs/error.log -n 20

# Search for errors
grep "ERROR" logs/error.log
```

**Mobile:**
```bash
# Filter Expo logs
npm start | grep "error"
npm start | grep "error\|warning"
```

---

## ⚠️ Common Mistakes

### ❌ Using localhost in Production

```javascript
// WRONG - won't work on phone
export const API_URL = 'http://localhost:5000/api';

// CORRECT - use machine IP
export const API_URL = 'http://192.168.1.100:5000/api';
```

### ❌ Running migrations in production

```bash
# NEVER in production without backup
npm run db:migrate

# ALWAYS backup first
pg_dump production_db > backup.sql
npm run db:migrate
```

### ❌ Hardcoding secrets

```javascript
// WRONG
const JWT_SECRET = 'abcd1234';

// CORRECT
const JWT_SECRET = process.env.JWT_SECRET;
```

### ❌ Committing .env file

```bash
# WRONG
git add .env

# CORRECT
git add .env.example  # Add template only
echo ".env" >> .gitignore
```

---

## 📞 Getting Help

### Useful Commands for Diagnosis

```bash
# Backend diagnosis
curl http://localhost:5000/health

# Mobile app info
expo --version
npm list react-native

# Database status
psql eromichat -c "SELECT 1;"

# Redis status
redis-cli ping

# Heroku logs
heroku logs --tail

# Sentry issues
# Check dashboard: sentry.io/issues
```

### Resources

- [Docs](../docs/) - Full documentation
- [Issues](../../issues) - GitHub Issues
- [Discussions](../../discussions) - Q&A
- [Stack Overflow](https://stackoverflow.com) - Tag: `react-native`, `nodejs`
- [Expo Docs](https://docs.expo.dev) - React Native
- [Express Docs](https://expressjs.com) - Backend

---

## 🆘 Still Stuck?

1. Check [Troubleshooting.md](TROUBLESHOOTING.md) (you are here)
2. Check [Setup.md](SETUP.md) for configuration
3. Search [GitHub Issues](../../issues)
4. Ask on [GitHub Discussions](../../discussions)
5. Include:
   - Error message (full text)
   - Steps to reproduce
   - Your environment (OS, Node version, etc.)
   - Relevant logs
   - Screenshots
