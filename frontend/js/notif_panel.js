// =========================================================================
// notif_panel.js — Modul Panel & Badge Notifikasi (v68)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function updateNotifBadge(force) {
  const badge = document.getElementById('notif-bell-badge');
  if (!badge) return;
  const now = Date.now();
  if (force || now - _notifLastBuildAt > 4000) {
    _notifBucketsCache = collectAppNotificationBuckets();
    _notifLastBuildAt = now;
  }
  const b = _notifBucketsCache;
  const total = b.stock.length + b.ed.length + b.due.length + (b.ar ? b.ar.length : 0) + b.price.length;
  if (total > 0) {
    badge.textContent = total > 99 ? '99+' : String(total);
    badge.classList.remove('hidden');
  } else {
    badge.textContent = '0';
    badge.classList.add('hidden');
  }
}

function clearAllNotifications() {
  const b = _notifBucketsCache || { stock: [], ed: [], due: [], ar: [], price: [] };
  const dismissed = _getDismissedNotifKeys();
  const list = b[_activeNotifTab] || [];
  let added = 0;
  list.forEach(it => {
    if (it && it.key && !dismissed.has(it.key)) {
      dismissed.add(it.key);
      added++;
    }
  });
  if (added === 0) {
    // If current tab already empty, clear remaining tabs
    ['stock', 'ed', 'due', 'ar', 'price'].forEach(k => {
      (b[k] || []).forEach(it => {
        if (it && it.key) dismissed.add(it.key);
      });
    });
  }
  _saveDismissedNotifKeys(dismissed);
  renderNotifPanel(true);
  if (typeof showToast === 'function') showToast('Notifikasi berhasil dibersihkan.', 'info');
}

function renderNotifPanel(force) {
  updateNotifBadge(Boolean(force));
  const b = _notifBucketsCache;
  const body = document.getElementById('notif-panel-body');
  if (!body) return;

  const counts = { stock: b.stock.length, ed: b.ed.length, due: b.due.length, ar: (b.ar ? b.ar.length : 0), price: b.price.length };
  Object.keys(counts).forEach(k => {
    const el = document.getElementById('notif-cnt-' + k);
    if (el) el.textContent = String(counts[k]);
  });

  document.querySelectorAll('.notif-tab-btn').forEach(btn => {
    const tab = btn.getAttribute('data-notif-tab');
    const act = tab === _activeNotifTab;
    btn.className = 'notif-tab-btn shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ' +
      (act ? 'bg-amber-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700');
    const cntSpan = btn.querySelector('span[id^="notif-cnt-"]');
    if (cntSpan) {
      cntSpan.className = 'px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none ' +
        (act ? 'bg-white/25 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200');
    }
  });

  const actionBtn = document.getElementById('notif-footer-action-btn');
  if (actionBtn) {
    const labels = { stock: 'Buka Data Obat', ed: 'Buka Batch & FEFO', due: 'Buka Jatuh Tempo', ar: 'Buka Piutang Pelanggan', price: 'Buka Harga Jual' };
    actionBtn.textContent = labels[_activeNotifTab] || 'Buka Data Obat';
  }

  const list = b[_activeNotifTab] || [];
  if (!list.length) {
    body.innerHTML = '<div class="py-12 text-center text-xs text-slate-400">Tidak ada notifikasi pada kategori ini.</div>';
    return;
  }
  const esc = (typeof escapeHtml === 'function') ? escapeHtml : (s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'));
  const slice = list.slice(0, 80);
  body.innerHTML = slice.map(it => (
    `<button type="button" onclick="_openNotifView('${it.target}')" class="w-full text-left flex items-center justify-between gap-3 rounded-xl border px-4 py-3 hover:brightness-95 transition ${it.cardCls}">` +
      `<div class="min-w-0">` +
        `<div class="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">${esc(it.title)}</div>` +
        `<div class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">${esc(it.desc)}</div>` +
      `</div>` +
      `<span class="shrink-0 px-3 py-1 rounded-full text-[11px] font-extrabold tracking-wide ${it.badgeCls}">${esc(it.badge)}</span>` +
    `</button>`
  )).join('') + (list.length > slice.length ? `<div class="py-2 text-center text-[11px] text-slate-400">Menampilkan ${slice.length} dari ${list.length} item</div>` : '');
}

function setNotifTab(tab) {
  _activeNotifTab = tab || 'stock';
  renderNotifPanel(false);
}

function openNotifTabTarget() {
  if (_activeNotifTab === 'stock') {
    _openNotifView('inventory');
  } else if (_activeNotifTab === 'ed') {
    _openNotifView('fefo');
  } else if (_activeNotifTab === 'due') {
    _openNotifView('receiving');
  } else if (_activeNotifTab === 'ar') {
    _openNotifView('ar_report');
  } else if (_activeNotifTab === 'price') {
    _openNotifView('categories');
  } else {
    _openNotifView('inventory');
  }
}

function toggleNotifPanel(forceOpen) {
  const modal = document.getElementById('notif-modal');
  if (!modal) return;
  const shouldOpen = (typeof forceOpen === 'boolean') ? forceOpen : modal.classList.contains('hidden');
  modal.classList.toggle('hidden', !shouldOpen);
  if (shouldOpen) renderNotifPanel(true);
}
