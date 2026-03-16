/**
 * server.js  (UPDATED)
 *
 * CHANGE: initEventScheduler() called after DB + Redis connect.
 * This activates the event reminder cron job that was previously dead code.
 */

require('dotenv').config();
const http                   = require('http');
const app                    = require('./app');
const { initSocket }         = require('./socket/index');
const { connectDB }          = require('./database/db');
const { connectRedis }       = require('./config/redis');
const { initEventScheduler } = require('./services/event_scheduler'); // ✅ NEW

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

initSocket(server);

const start = async () => {
  try {
    await connectDB();
    await connectRedis();

    // ✅ Start event reminder cron after infrastructure is ready
    initEventScheduler();

    server.listen(PORT, () => {
      console.log(`✅ EromiChat server running on port ${PORT}`);
      console.log(`🌍 Environment: ${process.env.NODE_ENV}`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error.message);
    process.exit(1);
  }
};

start();
