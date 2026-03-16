/**
 * socket/index.js
 *
 * Initializes Socket.IO server and wires all handlers.
 * Performs JWT authentication on every socket connection.
 */

const { Server }                       = require('socket.io');
const { verifyAccessToken }            = require('../utils/jwt');
const registerChatHandlers             = require('./chat_handler');
const { registerNotificationHandlers } = require('./notification_handler');

let _io = null;

const initSocket = (httpServer) => {
  _io = new Server(httpServer, {
    cors: {
      origin:      process.env.CLIENT_URL || '*',
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  // ── JWT Auth middleware (runs before any event handler) ─────────────────
  _io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Authentication token required'));

      const decoded  = verifyAccessToken(token);
      socket.userId  = decoded.id;
      socket.username = decoded.username;
      socket.isAdmin = decoded.is_admin;
      next();
    } catch (err) {
      next(new Error('Invalid or expired token'));
    }
  });

  // ── Register handlers on each connection ────────────────────────────────
  _io.on('connection', (socket) => {
    console.log(`[Socket] User ${socket.userId} connected (${socket.id})`);

    registerChatHandlers(_io, socket);
    registerNotificationHandlers(_io, socket);

    socket.on('disconnect', (reason) => {
      console.log(`[Socket] User ${socket.userId} disconnected — ${reason}`);
    });

    socket.on('error', (err) => {
      console.error(`[Socket] Error for user ${socket.userId}:`, err.message);
    });
  });

  return _io;
};

const getIO = () => {
  if (!_io) throw new Error('Socket.IO not initialized. Call initSocket() first.');
  return _io;
};

module.exports = { initSocket, getIO };
