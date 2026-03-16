/**
 * socketEvents.js — Single source of truth for ALL Socket.IO event names.
 *
 * PROBLEM FIXED:
 *   ConversationScreen was listening for 'new_message' but
 *   chat_handler.js was emitting 'message:received'. Silent mismatch —
 *   real-time DMs would never appear without a page reload.
 *
 * USAGE (Backend):
 *   const { SOCKET_EVENTS } = require('../../shared/socketEvents');
 *   io.to(`user:${id}`).emit(SOCKET_EVENTS.MESSAGE_RECEIVED, message);
 *
 * USAGE (Frontend):
 *   import { SOCKET_EVENTS } from '../../shared/socketEvents';
 *   useSocket(SOCKET_EVENTS.MESSAGE_RECEIVED, handler);
 */

const SOCKET_EVENTS = {
  // ── Direct Messages ──────────────────────────────────────────────────────
  MESSAGE_SEND:          'message:send',       // client → server
  MESSAGE_RECEIVED:      'message:received',   // server → client (new DM arrived)
  MESSAGE_TYPING:        'message:typing',     // client → server
  MESSAGE_STOP_TYPING:   'message:stopTyping', // client → server
  MESSAGE_READ:          'message:read',       // client → server + server → client

  // ── Channel / Posts ──────────────────────────────────────────────────────
  CHANNEL_JOIN:          'channel:join',
  CHANNEL_LEAVE:         'channel:leave',
  NEW_POST:              'channel:new_post',   // server → all in channel room
  NEW_COMMENT:           'post:new_comment',   // server → post author

  // ── Notifications ────────────────────────────────────────────────────────
  NOTIFICATION:          'notification',       // server → user room

  // ── Presence ─────────────────────────────────────────────────────────────
  USER_ONLINE:           'presence:online',
  USER_OFFLINE:          'presence:offline',
};

// Node (CommonJS) + React Native (ES module) dual export
if (typeof module !== 'undefined') {
  module.exports = { SOCKET_EVENTS };
}
