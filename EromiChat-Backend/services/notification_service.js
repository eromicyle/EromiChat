/**
 * notification_service.js  (FIXED)
 *
 * CRITICAL FIXES:
 *
 *  1. FCM LEGACY API REMOVED.
 *     The old code called https://fcm.googleapis.com/fcm/send with a server key.
 *     Google deprecated this in June 2024 — it will stop working.
 *     Now uses firebase-admin SDK (already configured in firebase.js) which calls
 *     the FCM HTTP v1 API via admin.messaging().sendEachForMulticast().
 *
 *  2. @MENTION DETECTION added.
 *     parseMentions(content) extracts @usernames from post/comment text.
 *     Called from createPost and addComment — fires notifyMention for each
 *     valid @username found (with deduplication + self-mention guard).
 *     notifyMention was previously defined but never called anywhere.
 *
 *  3. notification:ack socket handler now actually marks notification as read.
 *     Previously it was a TODO that logged to console and did nothing.
 */

const { query }    = require('../database/db');
const { getIO }    = require('../socket/index');

// Use firebase-admin SDK — NOT the legacy REST endpoint
let _messagingApp = null;
const getMessaging = () => {
  if (_messagingApp) return _messagingApp;
  try {
    const admin = require('firebase-admin');
    // initializeFirebase() is idempotent — safe to call multiple times
    require('../utils/firebase').initializeFirebase();
    _messagingApp = admin.messaging();
    return _messagingApp;
  } catch {
    return null;
  }
};

// ─── Create & Deliver a Notification ──────────────────────────────────────
const createNotification = async ({ userId, type, title, body, data = {} }) => {
  try {
    // 1. Persist to DB
    const result = await query(
      `INSERT INTO notifications (user_id, type, title, body, data)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, type, title, body, data, is_read, created_at`,
      [userId, type, title, body, JSON.stringify(data)]
    );

    const notification = result.rows[0];

    // 2. Real-time delivery via Socket.IO
    try {
      const io = getIO();
      io.to(`user:${userId}`).emit('notification', notification);
    } catch (_) { /* socket not critical */ }

    // 3. FCM Push via firebase-admin (v1 API)
    await sendPushViaAdmin(userId, title, body, data);

    return notification;
  } catch (error) {
    // Notifications must never crash the calling feature
    console.error('[Notification] createNotification error:', error.message);
  }
};

// ─── Send FCM Push via firebase-admin (HTTP v1 API) ──────────────────────
const sendPushViaAdmin = async (userId, title, body, data = {}) => {
  try {
    const messaging = getMessaging();
    if (!messaging) return; // Firebase not configured

    // Get all FCM tokens for this user (multi-device)
    const tokensResult = await query(
      'SELECT token FROM fcm_tokens WHERE user_id = $1',
      [userId]
    );

    if (tokensResult.rows.length === 0) return;

    const tokens = tokensResult.rows.map((r) => r.token);

    // Convert data values to strings (FCM requirement)
    const stringData = Object.fromEntries(
      Object.entries(data).map(([k, v]) => [k, String(v)])
    );

    // sendEachForMulticast is the modern multi-device method
    const response = await messaging.sendEachForMulticast({
      tokens,
      notification: { title, body },
      data: stringData,
      android: {
        priority: 'high',
        notification: { channelId: 'eromichat_default' },
      },
      apns: {
        payload: { aps: { sound: 'default', badge: 1 } },
      },
    });

    // Clean up invalid / expired tokens
    if (response.failureCount > 0) {
      const invalidTokens = [];
      response.responses.forEach((r, i) => {
        if (
          !r.success &&
          (r.error?.code === 'messaging/registration-token-not-registered' ||
           r.error?.code === 'messaging/invalid-registration-token')
        ) {
          invalidTokens.push(tokens[i]);
        }
      });

      if (invalidTokens.length > 0) {
        await query(
          'DELETE FROM fcm_tokens WHERE user_id = $1 AND token = ANY($2::text[])',
          [userId, invalidTokens]
        );
      }
    }
  } catch (error) {
    console.error('[FCM] Push notification error:', error.message);
  }
};

// ─── @Mention Parser ──────────────────────────────────────────────────────
/**
 * Extracts @usernames from content, validates they exist in DB,
 * and fires mention notifications. Deduplicates and skips self-mentions.
 *
 * @param {string}   content       - Post or comment text
 * @param {string}   authorId      - ID of the person who wrote the content
 * @param {string}   authorUsername - Username of the writer
 * @param {string}   postId        - Post ID for deep-link in notification
 */
const processMentions = async (content, authorId, authorUsername, postId) => {
  try {
    // Match @username patterns (letters, numbers, underscores, 3-30 chars)
    const mentionPattern = /@([a-zA-Z0-9_]{3,30})/g;
    const rawMatches     = [...content.matchAll(mentionPattern)].map((m) => m[1].toLowerCase());

    if (rawMatches.length === 0) return;

    // Deduplicate
    const uniqueMentions = [...new Set(rawMatches)];

    // Batch lookup — find which mentioned usernames actually exist
    const result = await query(
      `SELECT id, username FROM users
       WHERE LOWER(username) = ANY($1::text[])
         AND is_banned = FALSE`,
      [uniqueMentions]
    );

    for (const mentionedUser of result.rows) {
      // Skip self-mentions
      if (mentionedUser.id === authorId) continue;

      await notifyMention(mentionedUser.id, authorUsername, postId);
    }
  } catch (error) {
    // Mention notifications are non-critical — never crash the caller
    console.error('[Notification] processMentions error:', error.message);
  }
};

// ─── notification:ack socket handler ─────────────────────────────────────
/**
 * ✅ FIX: was a TODO that did nothing.
 * Now actually marks the notification as read in the DB.
 * Call this from notification_handler.js socket registration.
 */
const handleNotificationAck = async (userId, notificationId) => {
  if (!notificationId) return;
  try {
    await query(
      'UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2',
      [notificationId, userId]
    );
  } catch (error) {
    console.error('[Notification] ack error:', error.message);
  }
};

// ─── Typed notification helpers ───────────────────────────────────────────
const notifyNewMessage = (receiverId, senderUsername) =>
  createNotification({
    userId: receiverId,
    type:   'new_message',
    title:  'New Message',
    body:   `${senderUsername} sent you a message.`,
    data:   { type: 'new_message', sender: senderUsername },
  });

const notifyNewComment = (postOwnerId, commenterUsername, postId) =>
  createNotification({
    userId: postOwnerId,
    type:   'new_comment',
    title:  'New Comment',
    body:   `${commenterUsername} commented on your post.`,
    data:   { type: 'new_comment', post_id: String(postId), commenter: commenterUsername },
  });

const notifyPostVote = (postOwnerId, voterUsername, voteType, postId) =>
  createNotification({
    userId: postOwnerId,
    type:   'post_vote',
    title:  voteType === 'up' ? '👍 Upvote' : '👎 Downvote',
    body:   `${voterUsername} ${voteType}voted your post.`,
    data:   { type: 'post_vote', post_id: String(postId), vote_type: voteType },
  });

// ✅ NOW ACTUALLY CALLED via processMentions()
const notifyMention = (mentionedUserId, mentionerUsername, postId) =>
  createNotification({
    userId: mentionedUserId,
    type:   'mention',
    title:  `@${mentionerUsername} mentioned you`,
    body:   `${mentionerUsername} mentioned you in a post.`,
    data:   { type: 'mention', post_id: String(postId), mentioner: mentionerUsername },
  });

const notifyEventReminder = (userId, eventTitle, eventId) =>
  createNotification({
    userId,
    type:   'event_reminder',
    title:  '📅 Event Reminder',
    body:   `"${eventTitle}" is starting soon.`,
    data:   { type: 'event_reminder', event_id: String(eventId) },
  });

const notifyPollVote = (pollOwnerId, voterUsername, pollId) =>
  createNotification({
    userId: pollOwnerId,
    type:   'poll_vote',
    title:  '📊 New Poll Vote',
    body:   `${voterUsername} voted on your poll.`,
    data:   { type: 'poll_vote', poll_id: String(pollId) },
  });

const notifySystem = (userId, title, body, data = {}) =>
  createNotification({ userId, type: 'system', title, body, data });

module.exports = {
  createNotification,
  processMentions,
  handleNotificationAck,
  notifyNewMessage,
  notifyNewComment,
  notifyPostVote,
  notifyMention,
  notifyEventReminder,
  notifyPollVote,
  notifySystem,
};
