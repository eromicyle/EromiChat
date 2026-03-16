// ═══════════════════════════════════════════════════════════════════════════
// Socket.IO connection and real-time updates
// ═══════════════════════════════════════════════════════════════════════════

import { SOCKET_URL } from './config.js';
import { state, setSocket } from './state.js';

export function initSocket() {
  const socket = io(SOCKET_URL, {
    auth: { token: state.token },
    transports: ['websocket', 'polling'],
  });

  const dot = document.getElementById('conn-dot');
  const txt = document.getElementById('conn-text');

  socket.on('connect', () => {
    dot.className = 'status-dot online';
    txt.textContent = 'connected';
  });

  socket.on('disconnect', () => {
    dot.className = 'status-dot offline';
    txt.textContent = 'disconnected';
  });

  socket.on('connect_error', () => {
    dot.className = 'status-dot offline';
    txt.textContent = 'error';
  });

  setSocket(socket);
}
