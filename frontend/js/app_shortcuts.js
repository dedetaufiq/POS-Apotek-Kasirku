/**
 * =========================================================================
 * POS APOTEK KASIRKU — PINTASAN KEYBOARD CUSTOMIZABLE & SIKLUS DASHBOARD
 * v143: Mendukung kustomisasi tombol shortcut + menu tambahan
 * (Stock Opname, FEFO, Retur, Pelanggan) & simpan permanen ke SQLite.
 * =========================================================================
 */

const _CUSTOM_SHORTCUTS_LS_KEY = 'apotek_custom_shortcuts_v1';

const SHORTCUT_ACTIONS = [
  // Navigasi Menu Cepat
  { id: 'smart_search',     group: 'nav', label: 'Buka Pencarian Pintar Offline',          defaultKey: 'Alt+S' },
  { id: 'help',             group: 'nav', label: 'Tampilkan / tutup daftar pintasan ini',  defaultKey: 'F1' },
  { id: 'exit_app',         group: 'nav', label: 'Keluar / tutup aplikasi dengan aman',    defaultKey: 'Alt+Q' },
  { id: 'nav_pos',          group: 'nav', label: 'Buka Kasir (POS) & fokus cari obat',     defaultKey: 'F2', view: 'pos', focusPos: true },
  { id: 'focus_search',     group: 'nav', label: 'Fokus ke kolom pencarian halaman aktif', defaultKey: 'F3' },
  { id: 'nav_inventory',    group: 'nav', label: 'Buka Data Obat & Stok',                  defaultKey: 'F4', view: 'inventory' },
  { id: 'nav_orders',       group: 'nav', label: 'Buka Surat Pesanan (SP)',                defaultKey: 'F6', view: 'orders' },
  { id: 'nav_receiving',    group: 'nav', label: 'Buka Penerimaan Barang (PBF)',           defaultKey: 'F7', view: 'receiving' },
  { id: 'nav_stock_card',   group: 'nav', label: 'Buka Kartu Stok',                        defaultKey: 'F8', view: 'stock-card' },
  { id: 'nav_reports',      group: 'nav', label: 'Buka Rekap dan Laporan Apotek',          defaultKey: 'F9', view: 'reports' },
  { id: 'nav_stock_opname', group: 'nav', label: 'Buka Stock Opname',                      defaultKey: 'Alt+O', view: 'stock-opname' },
  { id: 'nav_fefo',         group: 'nav', label: 'Buka Batch & FEFO / ED',                 defaultKey: 'Alt+E', view: 'fefo' },
  { id: 'nav_returns',      group: 'nav', label: 'Buka Retur Penjualan / PBF',             defaultKey: 'Alt+R', view: 'returns' },
  { id: 'nav_customers',    group: 'nav', label: 'Buka Data Pelanggan',                    defaultKey: 'Alt+P', view: 'customers' },

  // Operasional Kasir (POS)
  { id: 'pos_exact_cash',   group: 'pos', label: 'Isi otomatis Uang Pas',                  defaultKey: 'Alt+U' },
  { id: 'pos_focus_cash',   group: 'pos', label: 'Fokus ke kolom Nominal Bayar',           defaultKey: 'F10' },
  { id: 'pos_checkout',     group: 'pos', label: 'Proses Checkout / Konfirmasi Pembayaran', defaultKey: 'F12' }
];

const SHORTCUT_ACTION_MAP = {};
const DEFAULT_SHORTCUT_MAP = {};
SHORTCUT_ACTIONS.forEach(a => {
  SHORTCUT_ACTION_MAP[a.id] = a;
  DEFAULT_SHORTCUT_MAP[a.id] = a.defaultKey;
});

const RESERVED_SHORTCUT_COMBOS = new Set([
  'Enter', 'Escape', 'Tab', 'Backspace', 'Space',
  'Ctrl+C', 'Ctrl+V', 'Ctrl+X', 'Ctrl+A', 'Ctrl+Z', 'Ctrl+Y', 'Ctrl+P'
]);

let _recordingShortcutActionId = null;

function _normalizeMainKeyFromEvent(e) {
  const code = String(e.code || '');
  const key = String(e.key || '');
  if (/^F([1-9]|1[0-2])$/i.test(key)) return key.toUpperCase();
  if (/^F([1-9]|1[0-2])$/i.test(code)) return code.toUpperCase();
  if (/^Key[A-Z]$/.test(code)) return code.slice(3).toUpperCase();
  if (/^Digit[0-9]$/.test(code)) return code.slice(5);
  if (/^Numpad[0-9]$/.test(code)) return 'Num' + code.slice(6);
  const special = {
    Insert: 'Insert', Delete: 'Delete', Home: 'Home', End: 'End',
    PageUp: 'PageUp', PageDown: 'PageDown',
    ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown', ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight',
    ' ': 'Space', Spacebar: 'Space', Enter: 'Enter', NumpadEnter: 'Enter', Escape: 'Escape', Tab: 'Tab', Backspace: 'Backspace'
  };
  if (special[key]) return special[key];
  if (special[code]) return special[code];
  if (key.length === 1 && /^[a-z0-9]$/i.test(key)) return key.toUpperCase();
  return '';
}

function normalizeShortcutCombo(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  const parts = s.split('+').map(p => p.trim()).filter(Boolean);
  let ctrl = false, alt = false, shift = false;
  let mainKey = '';
  for (const p of parts) {
    const low = p.toLowerCase();
    if (low === 'ctrl' || low === 'control' || low === 'cmd' || low === 'meta') ctrl = true;
    else if (low === 'alt' || low === 'option') alt = true;
    else if (low === 'shift') shift = true;
    else if (/^f([1-9]|1[0-2])$/i.test(p)) mainKey = p.toUpperCase();
    else if (p.length === 1) mainKey = p.toUpperCase();
    else mainKey = p.charAt(0).toUpperCase() + p.slice(1);
  }
  if (!mainKey) return '';
  const out = [];
  if (ctrl) out.push('Ctrl');
  if (alt) out.push('Alt');
  if (shift) out.push('Shift');
  out.push(mainKey);
  return out.join('+');
}

function eventToShortcutCombo(e) {
  const key = String(e.key || '');
  if (['Control', 'Shift', 'Alt', 'Meta', 'AltGraph'].includes(key)) return null;
  const mainKey = _normalizeMainKeyFromEvent(e);
  if (!mainKey) return null;
  const out = [];
  if (e.ctrlKey || e.metaKey) out.push('Ctrl');
  if (e.altKey) out.push('Alt');
  if (e.shiftKey) out.push('Shift');
  out.push(mainKey);
  return out.join('+');
}

function formatShortcutDisplay(combo) {
  if (!combo) return 'Nonaktif';
  return String(combo).split('+').join(' + ');
}

function _isStandaloneAllowedKey(mainKey) {
  return /^F([1-9]|1[0-2])$/.test(mainKey) ||
    ['Insert', 'Home', 'End', 'PageUp', 'PageDown'].includes(mainKey);
}

function _validateCustomShortcutCombo(combo) {
  const norm = normalizeShortcutCombo(combo);
  if (!norm) return { ok: false, msg: 'Tombol tidak dikenali. Gunakan tombol F1–F12 atau kombinasi Ctrl/Alt + tombol.' };
  if (RESERVED_SHORTCUT_COMBOS.has(norm)) {
    return { ok: false, msg: `Tombol ${formatShortcutDisplay(norm)} dikunci sistem agar operasional tidak terganggu.` };
  }
  const parts = norm.split('+');
  const mainKey = parts[parts.length - 1];
  const hasCtrlOrAlt = parts.includes('Ctrl') || parts.includes('Alt');
  if (!hasCtrlOrAlt && !_isStandaloneAllowedKey(mainKey)) {
    return { ok: false, msg: 'Untuk tombol huruf/angka, gunakan kombinasi dengan Ctrl atau Alt (mis. Alt + O atau Ctrl + K), atau pakai F1–F12.' };
  }
  if (mainKey === 'Enter' || mainKey === 'Escape' || mainKey === 'Tab' || mainKey === 'Backspace' || mainKey === 'Space') {
    if (!hasCtrlOrAlt) {
      return { ok: false, msg: `Tombol ${mainKey} tanpa Ctrl/Alt dikunci sistem.` };
    }
  }
  return { ok: true, combo: norm };
}

function getEffectiveShortcuts() {
  const result = { ...DEFAULT_SHORTCUT_MAP };
  let lsObj = null;
  try {
    const raw = localStorage.getItem(_CUSTOM_SHORTCUTS_LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) lsObj = parsed;
    }
  } catch (_) {}

  const stObj = (typeof state === 'object' && state && state.settings &&
    state.settings.customShortcuts && typeof state.settings.customShortcuts === 'object' && !Array.isArray(state.settings.customShortcuts))
    ? state.settings.customShortcuts
    : null;

  const source = stObj || lsObj;
  if (source) {
    Object.keys(DEFAULT_SHORTCUT_MAP).forEach(id => {
      if (Object.prototype.hasOwnProperty.call(source, id)) {
        const val = String(source[id] ?? '').trim();
        result[id] = val ? normalizeShortcutCombo(val) : '';
      }
    });
  }
  return result;
}

function _persistCustomShortcuts(newMap) {
  const clean = {};
  Object.keys(DEFAULT_SHORTCUT_MAP).forEach(id => {
    const val = String(newMap[id] ?? '').trim();
    clean[id] = val ? normalizeShortcutCombo(val) : '';
  });
  try {
    localStorage.setItem(_CUSTOM_SHORTCUTS_LS_KEY, JSON.stringify(clean));
  } catch (_) {}
  if (typeof state === 'object' && state && state.settings) {
    state.settings.customShortcuts = clean;
    if (typeof saveState === 'function') {
      try { saveState(); } catch (_) {}
    }
  }
  syncShortcutHintsInUI();
}

function syncShortcutHintsInUI() {
  const map = getEffectiveShortcuts();
  const smartTxt = map.smart_search ? formatShortcutDisplay(map.smart_search) : '';
  const helpTxt = map.help ? formatShortcutDisplay(map.help) : '';
  const posTxt = map.nav_pos ? formatShortcutDisplay(map.nav_pos) : '';
  const exitTxt = map.exit_app ? formatShortcutDisplay(map.exit_app) : '';

  const kbdSmart = document.getElementById('hint-kbd-smart-search');
  if (kbdSmart) {
    kbdSmart.textContent = smartTxt ? smartTxt.replace(/\s*\+\s*/g, '+') : '-';
    kbdSmart.classList.toggle('hidden', !smartTxt);
  }
  const btnSmart = document.getElementById('btn-topbar-smart-search');
  if (btnSmart) btnSmart.title = smartTxt ? `Pencarian Pintar Offline (${smartTxt})` : 'Pencarian Pintar Offline';

  const kbdHelp = document.getElementById('hint-kbd-help');
  if (kbdHelp) {
    kbdHelp.textContent = helpTxt || '-';
    kbdHelp.classList.toggle('hidden', !helpTxt);
  }
  const btnHelp = document.getElementById('btn-topbar-shortcut');
  if (btnHelp) btnHelp.title = helpTxt ? `Lihat & Atur Pintasan Keyboard (${helpTxt})` : 'Lihat & Atur Pintasan Keyboard';

  const kbdPos = document.getElementById('hint-kbd-pos');
  if (kbdPos) {
    kbdPos.textContent = posTxt || '-';
    kbdPos.classList.toggle('hidden', !posTxt);
  }
  const btnPos = document.getElementById('btn-topbar-pos');
  if (btnPos) btnPos.title = posTxt ? `Buka Kasir (${posTxt})` : 'Buka Kasir';

  const btnExit = document.getElementById('btn-topbar-exit');
  if (btnExit) btnExit.title = exitTxt ? `Tutup / Keluar Aplikasi (${exitTxt})` : 'Tutup / Keluar Aplikasi';

  const posHint = document.getElementById('pos-shortcut-search-hint');
  if (posHint) {
    const searchKey = map.nav_pos || map.focus_search || '';
    posHint.textContent = searchKey ? `${formatShortcutDisplay(searchKey)}: Fokus Cari/Scan` : 'Klik kolom untuk Cari/Scan';
  }
}

window.syncShortcutHintsInUI = syncShortcutHintsInUI;

window.startRecordShortcut = function startRecordShortcut(actionId) {
  if (!SHORTCUT_ACTION_MAP[actionId]) return;
  _recordingShortcutActionId = actionId;
  renderKeyboardShortcutModal();
  if (typeof showToast === 'function') {
    showToast(`Tekan tombol baru untuk "${SHORTCUT_ACTION_MAP[actionId].label}" (Esc untuk batal).`, 'info');
  }
};

window.cancelRecordShortcut = function cancelRecordShortcut() {
  if (!_recordingShortcutActionId) return;
  _recordingShortcutActionId = null;
  renderKeyboardShortcutModal();
};

window.clearCustomShortcut = function clearCustomShortcut(actionId) {
  if (!SHORTCUT_ACTION_MAP[actionId]) return;
  _recordingShortcutActionId = null;
  const map = getEffectiveShortcuts();
  map[actionId] = '';
  _persistCustomShortcuts(map);
  renderKeyboardShortcutModal();
  if (typeof showToast === 'function') {
    showToast(`Pintasan "${SHORTCUT_ACTION_MAP[actionId].label}" dinonaktifkan.`, 'info');
  }
};

window.resetCustomShortcutsToDefault = function resetCustomShortcutsToDefault() {
  _recordingShortcutActionId = null;
  const defCopy = { ...DEFAULT_SHORTCUT_MAP };
  try { localStorage.removeItem(_CUSTOM_SHORTCUTS_LS_KEY); } catch (_) {}
  if (typeof state === 'object' && state && state.settings) {
    state.settings.customShortcuts = null;
    if (typeof saveState === 'function') {
      try { saveState(); } catch (_) {}
    }
  }
  syncShortcutHintsInUI();
  renderKeyboardShortcutModal();
  if (typeof showToast === 'function') {
    showToast('Semua pintasan keyboard dikembalikan ke pengaturan default.', 'success');
  }
  return defCopy;
};

function renderKeyboardShortcutModal() {
  const container = document.getElementById('keyboard-shortcuts-dynamic-list');
  if (!container) return;
  const map = getEffectiveShortcuts();
  const esc = (typeof escapeHtml === 'function')
    ? escapeHtml
    : (s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'));

  const renderGroupRows = (groupId) => {
    return SHORTCUT_ACTIONS.filter(a => a.group === groupId).map(a => {
      const isRec = _recordingShortcutActionId === a.id;
      const cur = map[a.id] || '';
      const isModified = cur !== a.defaultKey;
      const keyBadge = isRec
        ? `<span class="px-2.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/50 border border-amber-400 text-amber-800 dark:text-amber-200 font-mono font-bold animate-pulse">Tekan tombol...</span>`
        : (cur
            ? `<kbd class="px-2 py-0.5 rounded ${isModified ? 'bg-emerald-50 dark:bg-emerald-900/40 border-emerald-400 text-emerald-800 dark:text-emerald-200' : 'bg-white dark:bg-slate-700 border-slate-300 dark:border-slate-600'} border font-mono font-bold">${esc(formatShortcutDisplay(cur))}</kbd>`
            : `<span class="px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700/70 text-slate-500 dark:text-slate-400 italic text-[11px]">Nonaktif</span>`);

      const editBtn = isRec
        ? `<button type="button" onclick="cancelRecordShortcut()" class="px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 transition">Batal</button>`
        : `<button type="button" onclick="startRecordShortcut('${a.id}')" class="px-2 py-0.5 rounded-lg text-[11px] font-semibold border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-brand-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition">Ubah</button>`;

      const clearBtn = (!isRec && cur)
        ? `<button type="button" onclick="clearCustomShortcut('${a.id}')" title="Nonaktifkan pintasan ini" class="px-1.5 py-0.5 rounded-lg text-[11px] font-bold text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition">&times;</button>`
        : '';

      return `<div class="flex items-center justify-between gap-2 py-1 border-b border-slate-200/50 dark:border-slate-700/40 last:border-b-0">` +
        `<span class="text-slate-700 dark:text-slate-200">${esc(a.label)}</span>` +
        `<div class="flex items-center gap-1.5 shrink-0">${keyBadge}${editBtn}${clearBtn}</div>` +
      `</div>`;
    }).join('');
  };

  container.innerHTML =
    `<div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 space-y-1.5">` +
      `<div class="flex items-center justify-between">` +
        `<div class="font-bold text-brand-700 dark:text-brand-400 uppercase tracking-wider text-[11px]">Konfirmasi &amp; Dialog (Bawaan Sistem)</div>` +
        `<span class="text-[10px] text-slate-400">Terkunci</span>` +
      `</div>` +
      `<div class="flex justify-between py-0.5"><span>Simpan / konfirmasi pada semua modal edit &amp; dialog</span><kbd class="px-2 py-0.5 rounded bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 font-mono font-bold">Enter</kbd></div>` +
      `<div class="flex justify-between py-0.5"><span>Batal / tutup modal atau dialog aktif</span><kbd class="px-2 py-0.5 rounded bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 font-mono font-bold">Esc</kbd></div>` +
      `<div class="flex justify-between py-0.5"><span>Tutup struk transaksi kasir (popup struk)</span><kbd class="px-2 py-0.5 rounded bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 font-mono font-bold">Enter / Esc</kbd></div>` +
      `<div class="flex justify-between py-0.5"><span>Cetak struk saat popup struk terbuka</span><kbd class="px-2 py-0.5 rounded bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 font-mono font-bold">Ctrl + P</kbd></div>` +
    `</div>` +

    `<div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 space-y-1">` +
      `<div class="flex items-center justify-between pb-1">` +
        `<div class="font-bold text-brand-700 dark:text-brand-400 uppercase tracking-wider text-[11px]">Navigasi Menu Cepat (Dapat Diubah)</div>` +
        `<span class="text-[10px] text-slate-400">Klik "Ubah" lalu tekan tombol</span>` +
      `</div>` +
      renderGroupRows('nav') +
    `</div>` +

    `<div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 space-y-1">` +
      `<div class="flex items-center justify-between pb-1">` +
        `<div class="font-bold text-brand-700 dark:text-brand-400 uppercase tracking-wider text-[11px]">Operasional Kasir (POS)</div>` +
        `<span class="text-[10px] text-slate-400">Dapat Diubah</span>` +
      `</div>` +
      `<div class="flex items-center justify-between gap-2 py-1 border-b border-slate-200/50 dark:border-slate-700/40">` +
        `<span class="text-slate-700 dark:text-slate-200">Tambah obat hasil pencarian teratas ke keranjang</span>` +
        `<kbd class="px-2 py-0.5 rounded bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 font-mono font-bold">Enter (kolom cari)</kbd>` +
      `</div>` +
      renderGroupRows('pos') +
    `</div>`;
}

/**
 * =========================================================================
 * GLOBAL KEYBOARD SHORTCUTS (ENTER CONFIRMATION, ESCAPE, CUSTOM SHORTCUTS)
 * =========================================================================
 */
let _appExitInFlight = false;
window.confirmExitApplication = function confirmExitApplication() {
  if (_appExitInFlight) return;
  requestConfirmAction(
    'Konfirmasi Tutup Aplikasi',
    'Apakah Anda yakin ingin menutup Aplikasi Apotek? Seluruh data otomatis tersimpan aman.',
    async () => {
      if (_appExitInFlight) return;
      _appExitInFlight = true;
      showToast('Menyimpan & menutup aplikasi...', 'info');
      try {
        if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
          await window.ApotekSQLite.syncNow();
        }
      } catch (_) {}
      try {
        await fetch('/api/exit-app', { method: 'POST' });
      } catch (_) {}
      try {
        window.close();
      } catch (_) {}
    },
    'danger'
  );
};

function toggleKeyboardHelpModal(forceOpen) {
  const el = document.getElementById('keyboard-help-modal');
  if (!el) return;
  const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : el.classList.contains('hidden');
  if (!shouldOpen) _recordingShortcutActionId = null;
  el.classList.toggle('hidden', !shouldOpen);
  if (shouldOpen) renderKeyboardShortcutModal();
}

function isElementVisible(el) {
  if (!el || el.classList.contains('hidden')) return false;
  const st = window.getComputedStyle(el);
  if (!st || st.display === 'none' || st.visibility === 'hidden') return false;
  return el.getClientRects().length > 0;
}

function focusActiveViewSearchInput() {
  const candidates = [
    'pos-search-input',
    'inv-search',
    'sp-search-input',
    'rcv-search-input',
    'sc-medicine-search',
    'so-search-input',
    'rep-search-filter',
    'rx-recap-search',
    'minmax-search-input',
    'consumption-search-input',
    'deathstock-search-input',
    'pareto-search-input',
    'fefo-search',
    'ret-search-input',
    'cust-search-input'
  ];
  for (const id of candidates) {
    const inp = document.getElementById(id);
    if (isElementVisible(inp)) {
      inp.focus();
      if (typeof inp.select === 'function') inp.select();
      return true;
    }
  }
  const anyVisibleSearch = Array.from(document.querySelectorAll('main input[type="search"], main input[placeholder*="Cari"]'))
    .find(el => isElementVisible(el));
  if (anyVisibleSearch) {
    anyVisibleSearch.focus();
    if (typeof anyVisibleSearch.select === 'function') anyVisibleSearch.select();
    return true;
  }
  return false;
}

function _getModalZIndex(el) {
  if (!el) return 0;
  try {
    const z = parseInt(window.getComputedStyle(el).zIndex, 10);
    if (Number.isFinite(z)) return z;
  } catch (_) {}
  return 0;
}

function getTopmostOpenModal() {
  const candidates = Array.from(document.querySelectorAll('[id$="-modal"], [id^="modal-"]'));
  const visible = [];
  for (let i = 0; i < candidates.length; i++) {
    const el = candidates[i];
    if (!isElementVisible(el)) continue;
    if (el.closest('#lock-screen') || el.closest('#license-gate-screen')) continue;
    visible.push({ el, z: _getModalZIndex(el), idx: i });
  }
  if (!visible.length) return null;
  visible.sort((a, b) => (a.z - b.z) || (a.idx - b.idx));
  return visible[visible.length - 1].el;
}

function closeSpecificModal(modalEl) {
  if (!modalEl) return false;
  const id = modalEl.id || '';
  if (id === 'smart-search-modal') {
    if (typeof toggleSmartSearchModal === 'function') toggleSmartSearchModal(false);
    else modalEl.classList.add('hidden');
    return true;
  }
  if (id === 'keyboard-help-modal') {
    toggleKeyboardHelpModal(false);
    return true;
  }
  if (id === 'action-confirm-modal') {
    closeActionConfirmModal();
    return true;
  }
  if (id === 'payment-confirm-modal') {
    closePaymentConfirmModal();
    return true;
  }
  if (id === 'receipt-modal') {
    closeReceiptModal();
    return true;
  }
  if (id === 'modal-atur-menu') {
    if (typeof window.closeAturMenuModal === 'function') window.closeAturMenuModal();
    else { modalEl.classList.add('hidden'); modalEl.classList.remove('flex'); }
    return true;
  }
  if (id === 'notif-modal') {
    if (typeof toggleNotifPanel === 'function') toggleNotifPanel(false);
    else modalEl.classList.add('hidden');
    return true;
  }
  if (id === 'remote-hp-qr-modal') {
    const xBtn = modalEl.querySelector('#remote-hp-close-x');
    if (xBtn) xBtn.click();
    else modalEl.style.display = 'none';
    return true;
  }
  const btns = Array.from(modalEl.querySelectorAll('button:not([disabled])'));
  const cancelBtn = btns.find(b => {
    const oc = String(b.getAttribute('onclick') || '');
    const txt = String(b.textContent || '').replace(/\s+/g, ' ').trim();
    return /batal|cancel/i.test(txt) && (/close/i.test(oc) || !oc);
  }) || btns.find(b => {
    const oc = String(b.getAttribute('onclick') || '');
    return /close|toggleNotifPanel/i.test(oc);
  }) || btns.find(b => {
    const txt = String(b.textContent || '').replace(/\s+/g, ' ').trim();
    return /^(batal|tutup|cancel|close|×|✕)$/i.test(txt);
  });
  if (cancelBtn) {
    cancelBtn.click();
  } else {
    modalEl.classList.add('hidden');
    modalEl.classList.remove('flex');
  }
  return true;
}

function closeTopmostOpenModal() {
  const topModal = getTopmostOpenModal();
  if (!topModal) return false;
  return closeSpecificModal(topModal);
}

function findModalPrimaryAction(modalEl) {
  if (!modalEl) return null;
  const forms = Array.from(modalEl.querySelectorAll('form')).filter(f => isElementVisible(f));
  for (const form of forms) {
    const subBtn = form.querySelector('button[type="submit"]:not([disabled]), input[type="submit"]:not([disabled])');
    if (subBtn && isElementVisible(subBtn)) {
      return { form, btn: subBtn };
    }
  }
  const explicitIds = ['btn-mut-save', 'sh-edit-save-btn', 'cust-save-btn'];
  for (const eid of explicitIds) {
    const b = modalEl.querySelector(`#${eid}:not([disabled])`);
    if (b && isElementVisible(b)) return { form: b.closest('form'), btn: b };
  }
  const btns = Array.from(modalEl.querySelectorAll('button:not([disabled])')).filter(b => isElementVisible(b));
  const primBtn = btns.find(b => {
    if (b.dataset && b.dataset.modalPrimary === 'true') return true;
    const oc = String(b.getAttribute('onclick') || '');
    if (/close|cancel|reset|delete|hapus|clear|export|print/i.test(oc)) return false;
    const txt = String(b.textContent || '').replace(/\s+/g, ' ').trim();
    return /^(simpan|konfirmasi|buka shift|verifikasi|terapkan|lanjut|ok|ya)/i.test(txt);
  });
  if (primBtn) return { form: primBtn.closest('form'), btn: primBtn };
  return null;
}

function triggerModalPrimaryAction(modalEl) {
  const act = findModalPrimaryAction(modalEl);
  if (!act) return false;
  if (act.form && act.btn && String(act.btn.type || '').toLowerCase() === 'submit') {
    if (typeof act.form.requestSubmit === 'function') {
      try {
        act.form.requestSubmit(act.btn);
        return true;
      } catch (_) {}
    }
  }
  if (act.btn) {
    act.btn.click();
    return true;
  }
  return false;
}

function _executeShortcutAction(actionId) {
  const meta = SHORTCUT_ACTION_MAP[actionId];
  if (!meta) return false;

  if (actionId === 'smart_search') {
    if (typeof toggleSmartSearchModal === 'function') toggleSmartSearchModal();
    return true;
  }
  if (actionId === 'help') {
    toggleKeyboardHelpModal();
    return true;
  }
  if (actionId === 'exit_app') {
    confirmExitApplication();
    return true;
  }
  if (actionId === 'focus_search') {
    focusActiveViewSearchInput();
    return true;
  }
  if (meta.view) {
    closeTopmostOpenModal();
    if (typeof switchView === 'function') switchView(meta.view);
    if (meta.focusPos) {
      setTimeout(() => {
        const s = document.getElementById('pos-search-input');
        if (s) { s.focus(); s.select(); }
      }, 50);
    }
    return true;
  }

  // Operasional Kasir (hanya aktif saat tampilan POS terbuka)
  const posView = document.getElementById('view-pos');
  if (!isElementVisible(posView)) return false;

  if (actionId === 'pos_focus_cash') {
    const cashInp = document.getElementById('pos-cash-input');
    if (cashInp) {
      cashInp.focus();
      cashInp.select();
    }
    return true;
  }
  if (actionId === 'pos_exact_cash') {
    if (typeof setQuickCash === 'function') {
      setQuickCash('exact');
      showToast('Nominal bayar diisi Uang Pas.', 'info');
    }
    return true;
  }
  if (actionId === 'pos_checkout') {
    if (typeof openPaymentConfirmationModal === 'function') {
      openPaymentConfirmationModal();
    }
    return true;
  }
  return false;
}

document.addEventListener('keydown', function (e) {
  // Abaikan saat layar lisensi atau layar kunci PIN aktif
  const licenseGate = document.getElementById('license-gate-screen');
  const pinLock = document.getElementById('lock-screen');
  if ((licenseGate && !licenseGate.classList.contains('hidden')) ||
      (pinLock && !pinLock.classList.contains('hidden'))) {
    return;
  }

  // 0. MODE REKAM SHORTCUT CUSTOM DI MODAL PINTASAN
  if (_recordingShortcutActionId) {
    const helpModal = document.getElementById('keyboard-help-modal');
    if (!isElementVisible(helpModal)) {
      _recordingShortcutActionId = null;
    } else {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') {
        _recordingShortcutActionId = null;
        renderKeyboardShortcutModal();
        if (typeof showToast === 'function') showToast('Pengubahan pintasan dibatalkan.', 'info');
        return;
      }
      const combo = eventToShortcutCombo(e);
      if (!combo) return; // Hanya tombol modifier (Ctrl/Alt/Shift), tunggu tombol utama
      const v = _validateCustomShortcutCombo(combo);
      if (!v.ok) {
        if (typeof showToast === 'function') showToast(v.msg, 'warning');
        return;
      }
      const map = getEffectiveShortcuts();
      const conflictId = Object.keys(map).find(id => id !== _recordingShortcutActionId && map[id] === v.combo);
      if (conflictId) {
        const cLabel = SHORTCUT_ACTION_MAP[conflictId]?.label || conflictId;
        if (typeof showToast === 'function') {
          showToast(`Bentrok! ${formatShortcutDisplay(v.combo)} sudah dipakai untuk "${cLabel}".`, 'error');
        }
        return;
      }
      const targetId = _recordingShortcutActionId;
      map[targetId] = v.combo;
      _recordingShortcutActionId = null;
      _persistCustomShortcuts(map);
      renderKeyboardShortcutModal();
      if (typeof showToast === 'function') {
        showToast(`Pintasan "${SHORTCUT_ACTION_MAP[targetId].label}" diubah ke ${formatShortcutDisplay(v.combo)}.`, 'success');
      }
      return;
    }
  }

  const isCopyShortcut = (e.ctrlKey || e.metaKey) && ['c', 'a', 'x'].includes(String(e.key || '').toLowerCase());
  if (isCopyShortcut) {
    return;
  }

  const key = e.key;
  const isEnterKey = key === 'Enter' || e.code === 'NumpadEnter';
  const target = e.target;
  const tag = (target && target.tagName) ? target.tagName.toUpperCase() : '';
  const isTextarea = tag === 'TEXTAREA';
  const isInput = tag === 'INPUT' || tag === 'SELECT' || isTextarea;

  // 1. PRIORITAS TERTINGGI: SEMUA MODAL TERBUKA (BERDASARKAN Z-INDEX TERATAS)
  const topModal = getTopmostOpenModal();
  if (topModal) {
    const topId = topModal.id || '';

    // 1A. Modal Konfirmasi Universal (Hapus / Simpan / Konfirmasi)
    if (topId === 'action-confirm-modal') {
      if (isEnterKey) {
        e.preventDefault();
        e.stopPropagation();
        if (e.repeat) return;
        executeActionConfirmModal();
        return;
      }
      if (key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeActionConfirmModal();
        return;
      }
      return;
    }

    // 1B. Modal Konfirmasi Pembayaran Kasir
    if (topId === 'payment-confirm-modal') {
      if (isEnterKey) {
        e.preventDefault();
        e.stopPropagation();
        if (e.repeat) return;
        confirmAndProcessCheckout();
        return;
      }
      if (key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closePaymentConfirmModal();
        return;
      }
      return;
    }

    // 1C. Modal Struk Transaksi (Khusus Kasir: Enter & Esc untuk TUTUP, Ctrl+P untuk Cetak)
    if (topId === 'receipt-modal') {
      if ((e.ctrlKey || e.metaKey) && String(key || '').toLowerCase() === 'p') {
        e.preventDefault();
        e.stopPropagation();
        printReceiptModal();
        return;
      }
      if (isEnterKey) {
        if (tag === 'SELECT' && topModal.contains(target)) return;
        e.preventDefault();
        e.stopPropagation();
        if (e.repeat) return;
        closeReceiptModal();
        return;
      }
      if (key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeReceiptModal();
        return;
      }
      return;
    }

    // 1D. Modal Pencarian Pintar: Esc tutup, Enter ditangani oleh onSmartSearchKeydown
    if (topId === 'smart-search-modal') {
      if (key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (typeof toggleSmartSearchModal === 'function') toggleSmartSearchModal(false);
        return;
      }
      return;
    }

    // 1E. Semua Modal Lainnya (Edit Shift, Update AP/AR, Edit Obat, Edit SP/Penerimaan/Penjualan/Resep/Retur, Pelanggan, Mutasi, BAP, Atur Menu, dsb.)
    if (key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeSpecificModal(topModal);
      return;
    }

    if (isEnterKey && topId !== 'keyboard-help-modal') {
      // Shift+Enter pada textarea tetap membuat baris baru
      if (e.shiftKey && isTextarea && topModal.contains(target)) {
        return;
      }
      const insideTop = Boolean(target && topModal.contains(target));
      if (insideTop) {
        // Jangan submit modal saat tekan Enter di kolom pencarian/filter di dalam modal
        const isModalSearch = tag === 'INPUT' && (
          String(target.type || '').toLowerCase() === 'search' ||
          /search|cari/i.test(String(target.id || '')) ||
          target.getAttribute('role') === 'combobox'
        );
        if (isModalSearch) return;

        // Jika fokus sedang di tombol sekunder (mis. Batal, + Tambah Obat, +14h, Cetak Barcode), biarkan klik tombol tsb berjalan normal
        if (tag === 'BUTTON' || tag === 'A') {
          const prim = findModalPrimaryAction(topModal);
          const isPrimaryBtn = Boolean(prim && prim.btn === target) || String(target.type || '').toLowerCase() === 'submit';
          if (!isPrimaryBtn) return;
        }

        // Sinkronkan input tanggal dd/mm/yyyy sebelum submit
        if (tag === 'INPUT' && (target.hasAttribute('data-ddmm-target') || target.hasAttribute('data-ddmm-inline'))) {
          try { target.blur(); } catch (_) {}
        }
      }

      if (findModalPrimaryAction(topModal)) {
        e.preventDefault();
        e.stopPropagation();
        if (e.repeat) return;
        triggerModalPrimaryAction(topModal);
        return;
      }

      // Cegah Enter menembus tombol di belakang modal jika fokus tertinggal di luar modal
      if (!insideTop) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
    }
  }

  // 4. ESCAPE: TUTUP SIDEBAR MOBILE JIKA TIDAK ADA MODAL TERBUKA
  if (key === 'Escape') {
    toggleMobileSidebar(false);
    return;
  }

  // 5. CEK PINTASAN CUSTOM / DEFAULT YANG TERDAFTAR
  const pressedCombo = eventToShortcutCombo(e);
  const effectiveMap = getEffectiveShortcuts();
  if (pressedCombo) {
    // Prioritaskan aksi POS jika sedang di layar POS dan cocok
    const posViewNow = document.getElementById('view-pos');
    const isPosNow = isElementVisible(posViewNow);
    const matchedIds = Object.keys(effectiveMap).filter(id => effectiveMap[id] && effectiveMap[id] === pressedCombo);
    for (const mid of matchedIds) {
      const m = SHORTCUT_ACTION_MAP[mid];
      if (!m) continue;
      if (m.group === 'pos' && !isPosNow) continue;
      e.preventDefault();
      _executeShortcutAction(mid);
      return;
    }
  }

  // Fallback alternatif bawaan (hanya jika tombol tersebut tidak sedang dipakai aksi custom lain)
  const usedCombos = new Set(Object.values(effectiveMap).filter(Boolean));
  if (pressedCombo === 'Ctrl+Q' && !usedCombos.has('Ctrl+Q') && effectiveMap.exit_app) {
    e.preventDefault();
    confirmExitApplication();
    return;
  }
  if (pressedCombo === 'Ctrl+K' && !usedCombos.has('Ctrl+K') && effectiveMap.focus_search) {
    e.preventDefault();
    focusActiveViewSearchInput();
    return;
  }

  // 6. PINTASAN ENTER & ALTERNATIF KHUSUS KASIR (POS)
  const posView = document.getElementById('view-pos');
  const isPosActive = isElementVisible(posView);

  if (isPosActive) {
    // Enter di kolom cari obat kasir -> langsung tambah item pertama yang tersedia ke keranjang
    if (key === 'Enter' && target && target.id === 'pos-search-input') {
      e.preventDefault();
      const firstAddBtn = document.querySelector('#pos-catalog-grid button:not([disabled])');
      if (firstAddBtn) {
        firstAddBtn.click();
        target.select();
      }
      return;
    }

    // Enter di kolom diskon kasir -> pindah ke kolom nominal bayar (Tunai) atau buka konfirmasi bayar
    if (isEnterKey && target && target.id === 'pos-discount-input') {
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      const pmEl = document.getElementById('pos-payment-method');
      if (pmEl && pmEl.value !== 'Tunai') {
        openPaymentConfirmationModal();
      } else {
        const cashInp = document.getElementById('pos-cash-input');
        if (cashInp) {
          cashInp.focus();
          if (typeof cashInp.select === 'function') cashInp.select();
        }
      }
      return;
    }

    // Enter di kolom nominal bayar, tombol nominal cepat, atau tombol Bayar -> buka konfirmasi pembayaran
    const quickCashBtn = (target && target.closest) ? target.closest('button[onclick*="setQuickCash("]') : null;
    if (isEnterKey && target && (target.id === 'pos-cash-input' || target.id === 'pos-checkout-btn' || quickCashBtn)) {
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      if (quickCashBtn && typeof quickCashBtn.click === 'function') {
        quickCashBtn.click();
      }
      openPaymentConfirmationModal();
      return;
    }

    // Alternatif bawaan Alt+B -> fokus nominal bayar (jika tidak dipakai aksi lain)
    if (pressedCombo === 'Alt+B' && !usedCombos.has('Alt+B') && effectiveMap.pos_focus_cash) {
      e.preventDefault();
      _executeShortcutAction('pos_focus_cash');
      return;
    }

    // Alternatif bawaan Ctrl+Enter -> checkout kasir
    if ((e.ctrlKey || e.metaKey) && isEnterKey) {
      e.preventDefault();
      openPaymentConfirmationModal();
      return;
    }
  }

  // 6B. ENTER PADA FORM BUKA / TUTUP SHIFT PEGAWAI
  if (isEnterKey && target && (target.id === 'sh-open-cash' || target.id === 'sh-open-notes')) {
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat && typeof window.openEmployeeShift === 'function') window.openEmployeeShift();
    return;
  }
  if (isEnterKey && target && (target.id === 'sh-close-cash' || target.id === 'sh-close-notes')) {
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat && typeof window.closeEmployeeShift === 'function') window.closeEmployeeShift();
    return;
  }

  // 7. CTRL+ENTER DI DALAM FORM MODAL APA PUN -> SUBMIT FORM TERSEBUT
  if ((e.ctrlKey || e.metaKey) && key === 'Enter' && isInput && !isTextarea) {
    const parentForm = target.closest('form');
    if (parentForm) {
      e.preventDefault();
      if (typeof parentForm.requestSubmit === 'function') {
        parentForm.requestSubmit();
      } else {
        const subBtn = parentForm.querySelector('button[type="submit"]');
        if (subBtn) subBtn.click();
      }
    }
  }
}, true);

// Siklus hidup render otomatis Dashboard & sinkronisasi label shortcut
window.addEventListener('load', function () {
  try { syncShortcutHintsInUI(); } catch (_) {}
  try { if (typeof renderDashboard === 'function') renderDashboard(); } catch (_) {}
  setTimeout(() => {
    try { syncShortcutHintsInUI(); } catch (_) {}
    try { if (typeof renderDashboard === 'function') renderDashboard(); } catch (_) {}
  }, 400);
  setTimeout(() => {
    try { syncShortcutHintsInUI(); } catch (_) {}
    try { if (typeof renderDashboard === 'function') renderDashboard(); } catch (_) {}
  }, 1400);
});
window.addEventListener('pageshow', function () {
  try { syncShortcutHintsInUI(); } catch (_) {}
  try { if (typeof renderDashboard === 'function') renderDashboard(); } catch (_) {}
});
document.addEventListener('visibilitychange', function () {
  if (!document.hidden && typeof activeView !== 'undefined' && activeView === 'dashboard') {
    try { if (typeof renderDashboard === 'function') renderDashboard(); } catch (_) {}
  }
});
