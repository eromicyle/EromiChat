/**
 * message_cleanup.js
 *
 * Scheduled task to purge expired messages from the database.
 * Runs daily at 2:00 AM to delete messages older than MESSAGE_EXPIRY_DAYS (45 days).
 *
 * This prevents the messages table from growing unbounded and maintains user privacy
 * by ensuring old DMs are automatically deleted per the app's privacy policy.
 */

const cron = require('node-cron');
const logger = require('../utils/logger');
const MessageModel = require('../models/message_model');

/**
 * Initialize the message cleanup scheduler.
 * Runs daily at 2:00 AM server time.
 */
const initMessageCleanup = () => {
  // Cron format: '0 2 * * *' = At 2:00 AM every day
  cron.schedule('0 2 * * *', async () => {
    try {
      const deletedCount = await MessageModel.purgeExpired();
      logger.info('MessageCleanup: Purged expired messages', {
        deletedCount,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      logger.error('MessageCleanup: Failed to purge expired messages', {
        error: error.message,
        stack: error.stack,
      });
    }
  });

  logger.info('MessageCleanup scheduler started (runs daily at 2:00 AM)');
};

module.exports = { initMessageCleanup };
