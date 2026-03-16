import { API_BASE } from './config.js';
import { state } from './state.js';
import { showPage } from './navigation.js';
import { initSocket } from './socket.js';

export async function handleLogin(email, password) {
  const btn = document.getElementById('login-btn');
  const errorDiv = document.getElementById('login-error');
  
  btn.disabled = true;
  btn.textContent = 'Signing in...';
  errorDiv.style.display = 'none';
  
  try {
    const res = await fetch(API_BASE + '/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Login failed');
    if (!data.data.user.is_admin) throw new Error('Admin access required');
    
    state.token = data.data.accessToken;
    state.refresh = data.data.refreshToken;
    state.user = data.data.user;
    
    localStorage.setItem('ec_admin_token', state.token);
    localStorage.setItem('ec_admin_refresh', state.refresh);
    localStorage.setItem('ec_admin_user', JSON.stringify(state.user));
    
    showApp();
  } catch (error) {
    errorDiv.textContent = error.message;
    errorDiv.style.display = 'block';
  } finally {
    btn.disabled = false;
    btn.textContent = 'Sign In';
  }
}

export function logout() {
  if (state.token) {
    fetch(API_BASE + '/auth/logout', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + state.token },
    }).catch(() => {});
  }
  
  state.token = null;
  state.refresh = null;
  state.user = null;
  
  localStorage.removeItem('ec_admin_token');
  localStorage.removeItem('ec_admin_refresh');
  localStorage.removeItem('ec_admin_user');
  
  document.getElementById('app').style.display = 'none';
  document.getElementById('login-screen').style.display = 'flex';
}

export function showApp() {
  document.getElementById('login-screen').style.display = 'none';
  document.getElementById('app').style.display = 'block';
  document.getElementById('sidebar-user').textContent = state.user?.username || 'Admin';
  
  initSocket();
  showPage('dashboard');
}
