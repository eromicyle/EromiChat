/**
 * event_scheduler.js  (NEW)
 *
 * PROBLEM: notifyEventReminder() existed but was never called.
 * Event reminder notifications were completely dead.
 *
 * FIX: A cron job that runs every 15 minutes, finds events starting
 * in the next hour, and sends push notifications to all RSVPed users.
 *
 * Deduplication: Uses Redis to track which (event_id, user_id) pairs
 * have already been notified, so a user never gets the same reminder twice.
 *
 * INTEGRATION: Call initEventScheduler() once in server.js after startup.
 *
 * DEPENDENCY: npm install node-cron
 */

const cron                    = require('node-cron');
const { query }               = require('../database/db');
const { getRedis }            = require('../config/redis');
const { notifyEventReminder } = require('../services/notification.service');

/**
 * Check for events starting in the next 60 minutes and notify attendees.
 * Runs every 15 minutes via cron.
 */
const checkUpcomingEvents = async () => {
  try {
    // Find events starting in 45–75 minutes from now
    // (window avoids double-firing if cron runs slightly early/late)
    const result = await query(
      `SELECT
         e.id       AS event_id,
         e.title    AS event_title,
         r.user_id
       FROM events e
       JOIN event_rsvps r ON r.event_id = e.id
       WHERE e.event_date > NOW() + INTERVAL '45 minutes'
         AND e.event_date < NOW() + INTERVAL '75 minutes'`,
    );

    if (result.rows.length === 0) return;

    const redis = getRedis();

    for (const row of result.rows) {
      const dedupeKey = `event:reminded:${row.event_id}:${row.user_id}`;

      if (redis) {
        // Skip if we already notified this user for this event
        const alreadyNotified = await redis.get(dedupeKey);
        if (alreadyNotified) continue;

        // Mark as notified — TTL of 2 hours so we don't notify again if cron fires twice
        await redis.setEx(dedupeKey, 2 * 60 * 60, '1');
      }

      // Fire notification (non-blocking — errors caught inside notifyEventReminder)
      notifyEventReminder(row.user_id, row.event_title, row.event_id)
        .catch((e) => console.error('[EventScheduler] notify error:', e.message));
    }

    if (result.rows.length > 0) {
      console.log(`[EventScheduler] Sent reminders for ${result.rows.length} RSVPs`);
    }
  } catch (error) {
    console.error('[EventScheduler] checkUpcomingEvents error:', error.message);
  }
};

/**
 * Initialize the event reminder scheduler.
 * Call once from server.js after DB and Redis are connected.
 */
const initEventScheduler = () => {
  // Run every 15 minutes
  cron.schedule('*/15 * * * *', checkUpcomingEvents, {
    timezone: 'Asia/Karachi', // COMSATS Pakistan timezone
  });

  console.log('[EventScheduler] ✅ Event reminder scheduler started (every 15 min)');
};

module.exports = { initEventScheduler, checkUpcomingEvents };
