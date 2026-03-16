/**
 * app.js  (UPDATED)
 *
 * CHANGE: sanitizeBody middleware added before route registration.
 * All POST/PUT/PATCH request bodies are now XSS-sanitized before
 * any controller sees them.
 */

require('dotenv').config();
const express             = require('express');
const helmet              = require('helmet');
const cors                = require('cors');
const morgan              = require('morgan');
const { globalErrorHandler } = require('./middleware/errorHandler');
const { globalRateLimiter }  = require('./middleware/rateLimiter');
const { sanitizeBody }       = require('./middleware/content_sanitizer'); // ✅ NEW

// Route imports
const authRoutes         = require('./routes/auth.routes');
const userRoutes         = require('./routes/user.routes');
const postRoutes         = require('./routes/post.routes');
const messageRoutes      = require('./routes/message.routes');
const marketplaceRoutes  = require('./routes/marketplace.routes');
const eventRoutes        = require('./routes/event.routes');
const reportRoutes       = require('./routes/report.routes');
const channelRoutes      = require('./routes/channel.routes');
const pollRoutes         = require('./routes/poll.routes');
const notificationRoutes = require('./routes/notification.routes');

const app = express();

// ── Security Middleware ────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin:      process.env.CLIENT_URL || '*',
  credentials: true,
}));

// ── Body Parsing ───────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ── XSS Sanitization — runs on ALL incoming request bodies ────────────────
// ✅ Must be AFTER body parsing and BEFORE routes
app.use(sanitizeBody);

// ── Logging ────────────────────────────────────────────────────────────────
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// ── Global Rate Limiter ────────────────────────────────────────────────────
app.use('/api', globalRateLimiter);

// ── Health Check ───────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.status(200).json({
    status:    'ok',
    app:       'EromiChat',
    timestamp: new Date(),
    env:       process.env.NODE_ENV,
  });
});

// ── API Routes ─────────────────────────────────────────────────────────────
app.use('/api/auth',          authRoutes);
app.use('/api/user',          userRoutes);
app.use('/api/posts',         postRoutes);
app.use('/api/messages',      messageRoutes);
app.use('/api/marketplace',   marketplaceRoutes);
app.use('/api/events',        eventRoutes);
app.use('/api/reports',       reportRoutes);
app.use('/api/channels',      channelRoutes);
app.use('/api/polls',         pollRoutes);
app.use('/api/notifications', notificationRoutes);

// ── 404 Handler ────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// ── Global Error Handler ───────────────────────────────────────────────────
app.use(globalErrorHandler);

module.exports = app;
