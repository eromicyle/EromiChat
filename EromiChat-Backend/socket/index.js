/**
 * socket/index.js (UPDATED)
 *
 * Initializes Socket.IO server and wires all handlers.
 * Performs JWT authentication on every socket connection.
 *
 * UPDATE: Added Redis adapter for horizontal scaling support.
 * Multiple server instances can now share the same socket.io state.
 */

const { Server }                       = require('socket.io');
const { createAdapter }                = require('@socket.io/redis-adapter');
const { createClient }                 = require('redis');
const { verifyAccessToken }            = require('../utils/jwt');
const logger                           = require('../utils/logger');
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

  // ── Redis Adapter for horizontal scaling ────────────────────────────────
  if (process.env.REDIS_URL) {
    try {
      // Create separate Redis clients for Socket.IO adapter
      const pubClient = createClient({ url: process.env.REDIS_URL });
      const subClient = pubClient.duplicate();

      Promise.all([
        pubClient.connect(),
        subClient.connect(),
      ]).then(() => {
        _io.adapter(createAdapter(pubClient, subClient));
        logger.info('Socket.IO Redis adapter initialized for horizontal scaling');
      }).catch((error) => {
        logger.error('Failed to initialize Socket.IO Redis adapter', {
          error: error.message,
          stack: error.stack,
        });
      });

      // Handle Redis adapter errors
      pubClient.on('error', (err) => {
        logger.error('Socket.IO Redis pub client error', { error: err.message });
      });

      subClient.on('error', (err) => {
        logger.error('Socket.IO Redis sub client error', { error: err.message });
      });
    } catch (error) {
      logger.error('Failed to create Socket.IO Redis clients', {
        error: error.message,
        stack: error.stack,
      });
    }
  } else {
    logger.warn('REDIS_URL not set - Socket.IO running without Redis adapter (single server only)');
  }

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
    logger.info('Socket.IO user connected', {
      userId: socket.userId,
      socketId: socket.id,
      username: socket.username,
    });

    registerChatHandlers(_io, socket);
    registerNotificationHandlers(_io, socket);

    // Auto-join admin room for real-time dashboard updates
    if (socket.isAdmin) {
      socket.join('admin:room');
    }

    socket.on('disconnect', (reason) => {
      logger.info('Socket.IO user disconnected', {
        userId: socket.userId,
        socketId: socket.id,
        reason,
      });
    });

    socket.on('error', (err) => {
      logger.error('Socket.IO client error', {
        userId: socket.userId,
        socketId: socket.id,
        error: err.message,
      });
    });
  });

  return _io;
};

const getIO = () => {
  if (!_io) throw new Error('Socket.IO not initialized. Call initSocket() first.');
  return _io;
};

module.exports = { initSocket, getIO };
