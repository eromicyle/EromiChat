// ═══════════════════════════════════════════════════════════════════════════
// Configuration constants
// ═══════════════════════════════════════════════════════════════════════════

export const API_BASE = (location.protocol === 'file:' ? 'http://localhost:5000' : location.origin) + '/api';
export const SOCKET_URL = location.protocol === 'file:' ? 'http://localhost:5000' : location.origin;
export const PAGE_SIZE = 20;

export const PAGE_TITLES = {
  dashboard: 'Dashboard',
  reports: 'Reports',
  users: 'User Management',
  posts: 'Post Moderation',
  channels: 'Channels',
  events: 'Events',
  marketplace: 'Marketplace',
  system: 'System Status',
};
