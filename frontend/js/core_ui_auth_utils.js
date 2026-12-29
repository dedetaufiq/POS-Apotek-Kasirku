// =========================================================================
// core_ui_auth_utils.js — Modul Format Rupiah, Toast, SKU, Tema & Role Sesi (v78)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function formatRupiah(amount) {
  const n = Number(amount) || 0;
  const r = Math.round(n * 10) / 10;
  return 'Rp ' + r.toLocaleString('id-ID', { maximumFractionDigits: 1 });
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeJsAttr(str) {
  return escapeHtml(
    String(str ?? '')
      .replace(/\\/g, '\\\\')
      .replace(/'/g, "\\'")
      .replace(/\r/g, '\\r')
      .replace(/\n/g, '\\n')
      .replace(/\u2028/g, '\\u2028')
      .replace(/\u2029/g, '\\u2029')
  );
}
window.escapeJsAttr = escapeJsAttr;

function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const msgText = String(message ?? '').trim();
  if (!msgText) return;
  const normType = (type === 'error' || type === 'success' || type === 'info') ? type : 'info';
  const toastKey = `${normType}::${msgText}`;

  const scheduleToastDismiss = (el) => {
    if (el._hideTimer) clearTimeout(el._hideTimer);
    if (el._removeTimer) clearTimeout(el._removeTimer);
    el.style.opacity = '1';
    el.style.transform = 'translateY(0)';
    el._hideTimer = setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(-6px)';
      el._removeTimer = setTimeout(() => el.remove(), 220);
    }, 2600);
  };

  // [v181] Anti-notifikasi ganda: jika toast dengan pesan & tipe identik masih tampil, perpanjang waktunya
  const existing = Array.from(container.children).find(
    el => el && el.dataset && el.dataset.toastKey === toastKey
  );
  if (existing) {
    scheduleToastDismiss(existing);
    return;
  }

  // Batasi maksimal 4 toast aktif bersamaan agar layar tetap rapi
  while (container.children.length >= 4) {
    const oldest = container.firstElementChild;
    if (!oldest) break;
    if (oldest._hideTimer) clearTimeout(oldest._hideTimer);
    if (oldest._removeTimer) clearTimeout(oldest._removeTimer);
    oldest.remove();
  }

  const toast = document.createElement('div');
  const colorMap = {
    success: 'bg-emerald-700 text-white border-emerald-500',
    error: 'bg-rose-700 text-white border-rose-500',
    info: 'bg-slate-900 text-white border-slate-600'
  };
  toast.dataset.toastKey = toastKey;
  toast.className = `pointer-events-auto rounded-xl border px-4 py-2.5 text-xs font-semibold shadow-2xl transition-all duration-200 ${colorMap[normType] || colorMap.info}`;
  toast.style.filter = 'none';
  toast.style.backdropFilter = 'none';
  toast.textContent = msgText;
  container.appendChild(toast);
  scheduleToastDismiss(toast);
}

function generateNextSku(reservedSet = new Set()) {
  const existingUpper = new Set(
    (state.medicines || []).map(m => String(m.sku || '').trim().toUpperCase()).filter(Boolean)
  );
  let maxNum = 0;
  const scanSku = (raw) => {
    const match = String(raw || '').toUpperCase().match(/(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (!Number.isNaN(n) && n > maxNum) maxNum = n;
    }
  };
  existingUpper.forEach(scanSku);
  reservedSet.forEach(scanSku);

  let candidateNum = maxNum + 1;
  let candidateSku = `OBT-${String(candidateNum).padStart(4, '0')}`;
  while (existingUpper.has(candidateSku) || reservedSet.has(candidateSku)) {
    candidateNum += 1;
    candidateSku = `OBT-${String(candidateNum).padStart(4, '0')}`;
  }
  reservedSet.add(candidateSku);
  return candidateSku;
}

function fillNextAutoSkuIntoInput() {
  const editId = document.getElementById('med-edit-id').value;
  const reserved = new Set();
  if (editId) {
    state.medicines.filter(m => String(m.id) !== String(editId)).forEach(m => reserved.add(String(m.sku || '').toUpperCase()));
  }
  document.getElementById('med-sku').value = generateNextSku(reserved);
}

/**
 * =========================================================================
 * THEME, LOCK SCREEN, BRANDING & NAVIGATION
 * =========================================================================
 */
function applyTheme() {
  document.documentElement.classList.toggle('dark', state.theme === 'dark');
}

function toggleDarkMode() {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  applyTheme();
  saveState();
}

function syncMainContentLayout(isOpen) {
  const mainWrap = document.getElementById('main-content-wrapper');
  if (!mainWrap) return;
  const isDesktop = window.innerWidth >= 768;
  const pushed = Boolean(isOpen && isDesktop);
  mainWrap.classList.toggle('sidebar-open', pushed);
  mainWrap.style.marginLeft = pushed ? '18rem' : '0px';
}

function toggleMobileSidebar(show) {
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  if (!sidebar || !backdrop) return;
  const shouldOpen = typeof show === 'boolean'
    ? show
    : sidebar.classList.contains('-translate-x-full');
  sidebar.classList.toggle('-translate-x-full', !shouldOpen);
  const showBackdrop = shouldOpen && window.innerWidth < 768;
  backdrop.classList.toggle('hidden', !showBackdrop);
  syncMainContentLayout(shouldOpen);
}

window.addEventListener('resize', function () {
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  if (!sidebar) return;
  const isOpen = !sidebar.classList.contains('-translate-x-full');
  syncMainContentLayout(isOpen);
  if (backdrop) {
    backdrop.classList.toggle('hidden', !(isOpen && window.innerWidth < 768));
  }
});

document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') {
    toggleMobileSidebar(false);
  }
});

function renderBranding() {
  const name = state.settings.storeName || 'POS Apotek Kasirku';
  document.title = name;
  document.getElementById('sidebar-store-name').textContent = name;
  document.getElementById('lock-store-name').textContent = name;

  const logoHtml = state.settings.customLogo
    ? `<img src="${escapeHtml(state.settings.customLogo)}" alt="Logo" class="w-full h-full object-cover" onerror="this.remove()" />`
    : `<span class="text-xs font-extrabold">${escapeHtml(name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase() || 'AM')}</span>`;

  document.getElementById('sidebar-logo-box').innerHTML = logoHtml;
  document.getElementById('lock-logo-box').innerHTML = logoHtml;

  try {
    if (state.settings.customLogo && String(state.settings.customLogo).startsWith('data:image/')) {
      localStorage.setItem('apotek_splash_logo', state.settings.customLogo);
    } else {
      localStorage.removeItem('apotek_splash_logo');
    }
    if (name) {
      localStorage.setItem('apotek_splash_store_name', name);
    }
  } catch (_) {}
}

function getEffectivePassword() {
  const pwd = (state.settings && typeof state.settings.lockPassword === 'string')
    ? state.settings.lockPassword.trim()
    : '';
  return pwd || 'admin';
}

function getEffectiveCashierPin() {
  const pin = (state.settings && typeof state.settings.cashierPin === 'string')
    ? state.settings.cashierPin.trim()
    : '';
  return pin || '1234';
}

function getActiveSessionRole() {
  const r = sessionStorage.getItem('apotek_session_role');
  return r === 'cashier' ? 'cashier' : 'admin';
}

function syncBackendSessionRole(role, pin = '') {
  try {
    const cleanRole = role === 'cashier' ? 'cashier' : 'admin';
    fetch('/api/session/role', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-User-Role': cleanRole },
      body: JSON.stringify({ role: cleanRole, pin: String(pin || '') })
    }).catch(() => {});
  } catch (_) {}
}
window.syncBackendSessionRole = syncBackendSessionRole;

// [v174] Otomatis sisipkan header X-User-Role pada semua POST /api/* lokal
(function installRoleFetchWrapper() {
  if (typeof window === 'undefined' || typeof window.fetch !== 'function' || window.__apotekRoleFetchWrapped) return;
  window.__apotekRoleFetchWrapped = true;
  const _origFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    try {
      const urlStr = typeof input === 'string' ? input : (input && input.url ? String(input.url) : '');
      const method = String((init && init.method) || (input && typeof input === 'object' && input.method) || 'GET').toUpperCase();
      if (method === 'POST' && (urlStr.startsWith('/api/') || urlStr.startsWith(window.location.origin + '/api/'))) {
        const nextInit = { ...(init || {}) };
        const hdrs = new Headers(nextInit.headers || (input && typeof input === 'object' && input.headers ? input.headers : undefined));
        if (!hdrs.has('X-User-Role')) {
          hdrs.set('X-User-Role', getActiveSessionRole());
        }
        nextInit.headers = hdrs;
        return _origFetch(input, nextInit);
      }
    } catch (_) {}
    return _origFetch(input, init);
  };
})();

const CASHIER_CUSTOMIZABLE_VIEWS = ['dashboard', 'inventory', 'stock-card', 'fefo', 'recaps', 'receiving'];
const CASHIER_RESTRICTED_VIEWS = new Set([
  'dashboard', 'inventory', 'stock-card', 'stock-opname', 'mutasi', 'customers', 'fefo',
  'categories', 'import', 'defekta', 'orders', 'receiving', 'suppliers',
  'recaps', 'expenses', 'reports', 'analysis', 'pareto', 'target-omset', 'settings'
]);

function getCashierAllowedViewSet() {
  const raw = (state && state.settings && Array.isArray(state.settings.cashierAllowedViews))
    ? state.settings.cashierAllowedViews
    : [];
  const allowed = new Set();
  raw.forEach(v => {
    if (CASHIER_CUSTOMIZABLE_VIEWS.includes(String(v || '').trim())) {
      allowed.add(String(v).trim());
    }
  });
  return allowed;
}
