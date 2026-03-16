/**
 * server.js  (UPDATED)
 *
 * CHANGE: initEventScheduler() called after DB + Redis connect.
 * This activates the event reminder cron job that was previously dead code.
 *
 * CHANGE: initMessageCleanup() added to automatically purge expired messages daily.
 *
 * CHANGE: validateEnv() added to validate environment variables on startup.
 *
 * CHANGE: Winston logger integrated for structured logging.
 *
 * CHANGE: Sentry crash reporting added for production error monitoring.
 */

require('dotenv').config();

// Initialize Sentry before everything else in production
if (process.env.NODE_ENV === 'production' && process.env.SENTRY_DSN) {
  const Sentry = require('@sentry/node');
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV,
    tracesSampleRate: 0.1, // 10% of transactions for performance monitoring
    beforeSend(event) {
      // Filter out expected errors
      if (event.exception) {
        const error = event.exception.values[0];
        if (error && (error.type === 'JWT Malformed' || error.value?.includes('Invalid or expired'))) {
          return null; // Don't send JWT errors to Sentry
        }
      }
      return event;
    },
  });
}

const { validateEnv }         = require('./utils/env_validator');

// Validate environment before doing anything else
validateEnv();

const http                    = require('http');
const app                     = require('./app');
const logger                  = require('./utils/logger'); // ✅ NEW
const { initSocket }          = require('./socket/index');
const { connectDB }           = require('./database/db');
const { connectRedis }        = require('./config/redis');
const { initEventScheduler }  = require('./services/event_scheduler');
const { initMessageCleanup }  = require('./services/message_cleanup');

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

initSocket(server);

const start = async () => {
  try {
    await connectDB();
    await connectRedis();

    // ✅ Start event reminder cron after infrastructure is ready
    initEventScheduler();

    // ✅ Start message cleanup cron (purges messages older than 45 days)
    initMessageCleanup();

    server.listen(PORT, () => {
      logger.info('EromiChat server started', {
        port: PORT,
        env: process.env.NODE_ENV,
      });
    });
  } catch (error) {
    logger.error('Failed to start server', {
      error: error.message,
      stack: error.stack,
    });
    process.exit(1);
  }
};

start();
