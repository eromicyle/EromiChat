const { query } = require('../database/db');

/**
 * Central notification service.
 * All features call these functions to trigger notifications.
 * Handles: DB persistence, real-time Socket.IO delivery, FCM push (when configured).
 */

// ─── Create & Deliver a Notification ─────────────────────────────────────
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
      const { getIO } = require('../socket/index');
      const io = getIO();
      io.to(`user:${userId}`).emit('notification', notification);
    } catch (_) {
      // Socket not critical — notification is still saved to DB
    }

    // 3. FCM Push Notification (if Firebase is configured)
    await sendPushNotification(userId, title, body, data);

    return notification;
  } catch (error) {
    // Notifications must never crash the calling feature
    console.error('Notification error:', error.message);
  }
};

// ─── Send FCM Push Notification ───────────────────────────────────────────
const sendPushNotification = async (userId, title, body, data = {}) => {
  try {
    // Get all FCM tokens for this user (multiple devices)
    const tokensResult = await query(
      'SELECT token FROM fcm_tokens WHERE user_id = $1',
      [userId]
    );

    if (tokensResult.rows.length === 0) return;

    const tokens = tokensResult.rows.map((r) => r.token);

    // FCM is only active when FIREBASE_SERVER_KEY is set
    if (!process.env.FIREBASE_SERVER_KEY) return;

    const fetch = require('node-fetch');

    const payload = {
      registration_ids: tokens,
      notification: { title, body },
      data: { ...data, click_action: 'FLUTTER_NOTIFICATION_CLICK' },
    };

    const response = await fetch('https://fcm.googleapis.com/fcm/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `key=${process.env.FIREBASE_SERVER_KEY}`,
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();

    // Clean up invalid/expired tokens
    if (result.results) {
      const invalidTokens = [];
      result.results.forEach((r, i) => {
        if (r.error === 'NotRegistered' || r.error === 'InvalidRegistration') {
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
    console.error('FCM push error:', error.message);
  }
};

// ─── Notification Type Helpers ────────────────────────────────────────────
// Called by other controllers so they don't need to know notification internals

const notifyNewMessage = (receiverId, senderUsername) =>
  createNotification({
    userId: receiverId,
    type: 'new_message',
    title: 'New Message',
    body: `${senderUsername} sent you a message.`,
    data: { type: 'new_message', sender: senderUsername },
  });

const notifyNewComment = (postOwnerId, commenterUsername, postId) =>
  createNotification({
    userId: postOwnerId,
    type: 'new_comment',
    title: 'New Comment',
    body: `${commenterUsername} commented on your post.`,
    data: { type: 'new_comment', post_id: postId, commenter: commenterUsername },
  });

const notifyPostVote = (postOwnerId, voterUsername, voteType, postId) =>
  createNotification({
    userId: postOwnerId,
    type: 'post_vote',
    title: voteType === 'up' ? '👍 Upvote' : '👎 Downvote',
    body: `${voterUsername} ${voteType}voted your post.`,
    data: { type: 'post_vote', post_id: postId, vote_type: voteType },
  });

const notifyMention = (mentionedUserId, mentionerUsername, postId) =>
  createNotification({
    userId: mentionedUserId,
    type: 'mention',
    title: 'You were mentioned',
    body: `${mentionerUsername} mentioned you in a post.`,
    data: { type: 'mention', post_id: postId, mentioner: mentionerUsername },
  });

const notifyEventReminder = (userId, eventTitle, eventId) =>
  createNotification({
    userId,
    type: 'event_reminder',
    title: '📅 Event Reminder',
    body: `"${eventTitle}" is starting soon.`,
    data: { type: 'event_reminder', event_id: eventId },
  });

const notifyPollVote = (pollOwnerId, voterUsername, pollId) =>
  createNotification({
    userId: pollOwnerId,
    type: 'poll_vote',
    title: '📊 New Poll Vote',
    body: `${voterUsername} voted on your poll.`,
    data: { type: 'poll_vote', poll_id: pollId },
  });

const notifySystem = (userId, title, body, data = {}) =>
  createNotification({ userId, type: 'system', title, body, data });

module.exports = {
  createNotification,
  notifyNewMessage,
  notifyNewComment,
  notifyPostVote,
  notifyMention,
  notifyEventReminder,
  notifyPollVote,
  notifySystem,
};
