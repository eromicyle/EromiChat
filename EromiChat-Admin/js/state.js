export const state = {
  token: localStorage.getItem('ec_admin_token'),
  refresh: localStorage.getItem('ec_admin_refresh'),
  user: JSON.parse(localStorage.getItem('ec_admin_user') || 'null'),
  currentPage: 'dashboard',
  reports: { filter: 'pending', page: 1 },
  users: { filter: 'all', page: 1, search: '' },
  posts: { filter: 'all', page: 1 },
  events: { page: 1 },
  marketplace: { page: 1 },
};

export let socket = null;
export let chart = null;
export let systemTimer = null;

export function setSocket(s) { socket = s; }
export function setChart(c) { chart = c; }
export function setSystemTimer(t) { systemTimer = t; }
