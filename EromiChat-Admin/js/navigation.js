import { PAGE_TITLES } from './config.js';
import { state } from './state.js';
import { loadDashboard } from './pages/dashboard.js';
import { loadReports } from './pages/reports.js';
import { loadUsers } from './pages/users.js';
import { loadPosts } from './pages/posts.js';
import { loadChannels } from './pages/channels.js';
import { loadEvents } from './pages/events.js';
import { loadMarketplace } from './pages/marketplace.js';
import { loadSystem } from './pages/system.js';

const PAGE_LOADERS = {
  dashboard: loadDashboard,
  reports: loadReports,
  users: loadUsers,
  posts: loadPosts,
  channels: loadChannels,
  events: loadEvents,
  marketplace: loadMarketplace,
  system: loadSystem,
};

export function showPage(page) {
  if (!PAGE_TITLES[page] || !PAGE_LOADERS[page]) return;
  
  state.currentPage = page;
  
  document.querySelectorAll('.page').forEach(el => el.classList.remove('active'));
  const pageEl = document.getElementById(`page-${page}`);
  if (pageEl) pageEl.classList.add('active');
  
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  const navItem = document.querySelector(`[data-page="${page}"]`);
  if (navItem) navItem.classList.add('active');
  
  const title = document.querySelector('.topbar-title');
  if (title) title.textContent = PAGE_TITLES[page];
  
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebar-overlay').classList.remove('open');
  
  const loader = PAGE_LOADERS[page];
  loader().catch(err => console.error(`Failed to load ${page}:`, err));
}

export function initNavigation() {
  document.querySelectorAll('.nav-item[data-page]').forEach(item => {
    item.addEventListener('click', () => showPage(item.dataset.page));
  });
}
