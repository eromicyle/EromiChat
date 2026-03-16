// ═══════════════════════════════════════════════════════════════════════════
// UI helpers: toast, modal, pagination, utilities
// ═══════════════════════════════════════════════════════════════════════════

// ── Toast Notifications ──────────────────────────────────────────────────────
export function showToast(msg, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = 'toast ' + type;
  toast.textContent = msg;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// ── Modals ───────────────────────────────────────────────────────────────────
export function openModal(title, bodyHtml, actions) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = bodyHtml;

  const actionsContainer = document.getElementById('modal-actions');
  actionsContainer.innerHTML = '';

  actions.forEach(action => {
    const btn = document.createElement('button');
    btn.className = 'btn ' + (action.cls || 'btn-ghost');
    btn.textContent = action.label;
    btn.addEventListener('click', () => {
      closeModal();
      if (action.fn) action.fn();
    });
    actionsContainer.appendChild(btn);
  });

  document.getElementById('modal-overlay').classList.add('open');
}

export function openConfirm(title, msg, onConfirm, btnCls = 'btn-danger') {
  openModal(title, '<p>' + msg + '</p>', [
    { label: 'Cancel', cls: 'btn-ghost' },
    { label: 'Confirm', cls: btnCls, fn: onConfirm },
  ]);
}

export function openFormModal(title, fields, onSubmit) {
  let html = '<form id="modal-form">';

  fields.forEach(field => {
    html += '<div class="form-group">';
    html += '<label>' + field.label + '</label>';

    if (field.type === 'select') {
      html += '<select class="form-input" name="' + field.name + '">';
      field.options.forEach(opt => {
        html += '<option value="' + opt + '"' + (field.value === opt ? ' selected' : '') + '>' + opt + '</option>';
      });
      html += '</select>';
    } else if (field.type === 'textarea') {
      html += '<textarea class="form-input" name="' + field.name + '" rows="3">' + (field.value || '') + '</textarea>';
    } else {
      html += '<input class="form-input" type="' + (field.type || 'text') + '" name="' + field.name + '" value="' + (field.value || '') + '" ' + (field.required ? 'required' : '') + '>';
    }

    html += '</div>';
  });

  html += '</form>';

  openModal(title, html, [
    { label: 'Cancel', cls: 'btn-ghost' },
    { label: 'Save', cls: 'btn-primary', fn: () => {
      const form = document.getElementById('modal-form');
      const data = {};
      fields.forEach(field => {
        data[field.name] = form.querySelector('[name="' + field.name + '"]').value;
      });
      onSubmit(data);
    }},
  ]);
}

export function closeModal() {
  document.getElementById('modal-overlay').classList.remove('open');
}

// ── Pagination ───────────────────────────────────────────────────────────────
export function renderPagination(containerId, current, totalPages, onChange) {
  const container = document.getElementById(containerId);
  if (totalPages <= 1) {
    container.innerHTML = '';
    return;
  }

  let html = '<button class="page-btn"' + (current <= 1 ? ' disabled' : '') + ' data-p="' + (current - 1) + '">&laquo;</button>';

  const start = Math.max(1, current - 2);
  const end = Math.min(totalPages, current + 2);

  for (let i = start; i <= end; i++) {
    html += '<button class="page-btn' + (i === current ? ' active' : '') + '" data-p="' + i + '">' + i + '</button>';
  }

  html += '<span class="page-info">' + current + ' / ' + totalPages + '</span>';
  html += '<button class="page-btn"' + (current >= totalPages ? ' disabled' : '') + ' data-p="' + (current + 1) + '">&raquo;</button>';

  container.innerHTML = html;

  container.querySelectorAll('.page-btn:not(:disabled)').forEach(btn => {
    btn.addEventListener('click', () => onChange(parseInt(btn.dataset.p)));
  });
}

// ── Filter Tabs ──────────────────────────────────────────────────────────────
export function renderFilterTabs(containerId, tabs, activeTab, onChange) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';

  tabs.forEach(tab => {
    const btn = document.createElement('button');
    btn.className = 'filter-tab' + (tab.key === activeTab ? ' active' : '');
    btn.textContent = tab.label;
    btn.addEventListener('click', () => onChange(tab.key));
    container.appendChild(btn);
  });
}

// ── Utilities ────────────────────────────────────────────────────────────────
export function loading(element) {
  element.innerHTML = '<div class="loading-overlay"><div class="spinner"></div></div>';
}

export function animateNumber(element, target) {
  const duration = 800;
  const start = performance.now();
  const from = parseInt(element.textContent) || 0;

  function tick(now) {
    const progress = Math.min((now - start) / duration, 1);
    element.textContent = Math.round(from + (target - from) * progress);
    if (progress < 1) requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}

export function formatDate(iso) {
  if (!iso) return '-';

  const date = new Date(iso);
  const now = new Date();
  const diffSeconds = (now - date) / 1000;

  if (diffSeconds < 60) return 'just now';
  if (diffSeconds < 3600) return Math.floor(diffSeconds / 60) + 'm ago';
  if (diffSeconds < 86400) return Math.floor(diffSeconds / 3600) + 'h ago';
  if (diffSeconds < 604800) return Math.floor(diffSeconds / 86400) + 'd ago';

  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatDateTime(iso) {
  if (!iso) return '-';
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function statusBadge(user) {
  if (user.is_admin) return '<span class="badge-status badge-admin">Admin</span>';
  if (user.is_banned) return '<span class="badge-status badge-banned">Banned</span>';
  return '<span class="badge-status badge-active">Active</span>';
}

export function escapeHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
