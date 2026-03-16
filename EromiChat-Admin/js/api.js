// ═══════════════════════════════════════════════════════════════════════════
// API layer with automatic token refresh
// ═══════════════════════════════════════════════════════════════════════════

import { API_BASE } from './config.js';
import { state } from './state.js';
import { logout } from './auth.js';

let isRefreshing = false;
let refreshQueue = [];

export async function api(method, path, body) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };

  if (state.token) {
    opts.headers['Authorization'] = 'Bearer ' + state.token;
  }

  if (body) {
    opts.body = JSON.stringify(body);
  }

  let res = await fetch(API_BASE + path, opts);

  // Auto-refresh on 401
  if (res.status === 401 && state.refresh) {
    if (!isRefreshing) {
      isRefreshing = true;
      try {
        const refreshRes = await fetch(API_BASE + '/auth/refresh', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: state.refresh }),
        });

        if (refreshRes.ok) {
          const data = await refreshRes.json();
          state.token = data.data.accessToken;
          state.refresh = data.data.refreshToken;
          localStorage.setItem('ec_admin_token', state.token);
          localStorage.setItem('ec_admin_refresh', state.refresh);
          refreshQueue.forEach(cb => cb(state.token));
        } else {
          logout();
          return null;
        }
      } catch (e) {
        logout();
        return null;
      } finally {
        isRefreshing = false;
        refreshQueue = [];
      }
    } else {
      await new Promise(resolve => refreshQueue.push(resolve));
    }

    opts.headers['Authorization'] = 'Bearer ' + state.token;
    res = await fetch(API_BASE + path, opts);
  }

  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}
