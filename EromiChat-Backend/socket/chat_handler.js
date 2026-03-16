/**
 * chat_handler.js  (UPDATED)
 *
 * CHANGE: message:send is now wrapped with withRateLimit() so a user can
 * send at most 30 messages per minute via WebSocket.
 * All other fixes from Batch 001 (SOCKET_EVENTS constants, typing fix) preserved.
 */

const MessageModel                   = require('../../models/message.model');
const UserModel                      = require('../../models/user.model');
const { SOCKET_EVENTS }              = require('../../shared/socketEvents');
const { withRateLimit }              = require('./socket_rate_limiter');

const registerChatHandlers = (io, socket) => {
  const userId = socket.userId;

  socket.join(`user:${userId}`);

  // ── Send a direct message (rate limited: 30/min) ─────────────────────────
  socket.on(
    SOCKET_EVENTS.MESSAGE_SEND,
    withRateLimit(socket, SOCKET_EVENTS.MESSAGE_SEND, async ({ receiverId, content }, ack) => {
      try {
        if (!receiverId || !content?.trim()) {
          return ack?.({ error: 'receiverId and content are required' });
        }

        const isBanned = await UserModel.isBanned(userId);
        if (isBanned) return ack?.({ error: 'Your account is suspended' });

        const message = await MessageModel.send({
          sender_id:   userId,
          receiver_id: receiverId,
          content:     content.trim(),
        });

        io.to(`user:${receiverId}`).emit(SOCKET_EVENTS.MESSAGE_RECEIVED, message);
        socket.to(`user:${userId}`).emit(SOCKET_EVENTS.MESSAGE_RECEIVED, message);

        ack?.({ ok: true, message });
      } catch (err) {
        console.error('[Socket] message:send error', err);
        ack?.({ error: 'Failed to send message' });
      }
    })
  );

  // ── Typing indicators ────────────────────────────────────────────────────
  socket.on(SOCKET_EVENTS.MESSAGE_TYPING, ({ receiverId }) => {
    if (!receiverId) return;
    io.to(`user:${receiverId}`).emit(SOCKET_EVENTS.MESSAGE_TYPING, { senderId: userId });
  });

  socket.on(SOCKET_EVENTS.MESSAGE_STOP_TYPING, ({ receiverId }) => {
    if (!receiverId) return;
    io.to(`user:${receiverId}`).emit(SOCKET_EVENTS.MESSAGE_STOP_TYPING, { senderId: userId });
  });

  // ── Mark messages read ───────────────────────────────────────────────────
  socket.on(SOCKET_EVENTS.MESSAGE_READ, ({ senderId }) => {
    if (!senderId) return;
    io.to(`user:${senderId}`).emit(SOCKET_EVENTS.MESSAGE_READ, { readerId: userId });
  });

  // ── Join / leave channel rooms ───────────────────────────────────────────
  socket.on(
    SOCKET_EVENTS.CHANNEL_JOIN,
    withRateLimit(socket, SOCKET_EVENTS.CHANNEL_JOIN, (channelId) => {
      if (channelId) socket.join(`channel:${channelId}`);
    })
  );

  socket.on(SOCKET_EVENTS.CHANNEL_LEAVE, (channelId) => {
    if (channelId) socket.leave(`channel:${channelId}`);
  });
};

module.exports = registerChatHandlers;
