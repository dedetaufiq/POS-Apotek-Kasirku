/**
 * =========================================================================
 * POS APOTEK KASIRKU — MODUL LOGIKA INTI APLIKASI (app.js)
 * Diekstrak dari Index.html untuk mempercepat parsing awal & pemeliharaan
 * =========================================================================
 * DAFTAR BAGIAN UTAMA:
 *   - Baris    21: POS APOTEK KASIRKU — ICON HELPERS, STATE & STORAGE
 *   - Baris  1296: STOCK STATUS & HELPERS
 *   - Baris  1469: DASHBOARD RENDERER
 *   - Baris  3131: INVENTORY (OBAT & STOK)
 *   - Baris  6624: KARTU STOK
 *   - Baris  6630: BIAYA OPERASIONAL APOTEK
 *   - Baris  7391: STOCK OPNAME (SO)
 *   - Baris  9079: PARETO (ABC) & MIN / MAKS
 *   - Baris 13004: INITIALIZATION
 * =========================================================================
 */
/**
 * =========================================================================
 * POS APOTEK KASIRKU — ICON HELPERS, STATE & STORAGE
 * =========================================================================
 */
let pendingConfirmCallback = null;

function requestConfirmAction(title, message, onConfirm, variant = 'primary') {
  pendingConfirmCallback = typeof onConfirm === 'function' ? onConfirm : null;
  document.getElementById('action-confirm-title').textContent = title || 'Konfirmasi';
  document.getElementById('action-confirm-message').textContent = message || 'Apakah Anda yakin ingin melanjutkan tindakan ini?';
  const okBtn = document.getElementById('action-confirm-ok');
  if (variant === 'danger') {
    okBtn.className = 'flex-1 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white';
  } else if (variant === 'warning') {
    okBtn.className = 'flex-1 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white';
  } else {
    okBtn.className = 'flex-1 py-2 rounded-xl text-xs font-bold bg-brand-600 hover:bg-brand-700 text-white';
  }
  const _cm = document.getElementById('action-confirm-modal'); _cm.style.zIndex = '150'; _cm.classList.remove('hidden');
  setTimeout(() => {
    const okBtn = document.getElementById('action-confirm-ok');
    if (okBtn) okBtn.focus();
  }, 15);
}

function closeActionConfirmModal() {
  pendingConfirmCallback = null;
  document.getElementById('action-confirm-modal').classList.add('hidden');
}

function executeActionConfirmModal() {
  const fn = pendingConfirmCallback;
  closeActionConfirmModal();
  if (fn) fn();
}

function bindFormWithConfirmation(formId, title, getMessageFn, handlerFn, variant = 'primary') {
  const form = document.getElementById(formId);
  if (!form) return;
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (typeof form.reportValidity === 'function' && !form.reportValidity()) return;
    const msg = typeof getMessageFn === 'function' ? getMessageFn() : 'Simpan perubahan data ini?';
    requestConfirmAction(title, msg, () => handlerFn(e), variant);
  });
}

const STORAGE_KEY = 'pos_apotek_kasirku_v25';

const ICON_DETAIL = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>`;
const ICON_PDF = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>`;
const ICON_EDIT = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>`;
const ICON_DELETE = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>`;
const ICON_RECEIPT = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>`;
const ICON_DOCX = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"/><path stroke-linecap="round" stroke-linejoin="round" d="M12 11v6m0 0l-2-2m2 2l2-2"/></svg>`;
const ICON_RECEIVE = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"/></svg>`;

function iconActionBtn(title, colorClass, onClickExpr, iconSvg) {
  return `<button type="button" title="${escapeHtml(title)}" aria-label="${escapeHtml(title)}" onclick="${onClickExpr}" class="inline-flex items-center justify-center p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 ${colorClass} transition">${iconSvg}</button>`;
}

function getTodayISO() {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

const BULAN_ID_FULL = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

function formatDateDDMMYYYY(val) {
  const raw = String(val ?? '').trim();
  if (!raw || raw === '-') return raw || '-';
  const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}:\d{2}(?::\d{2})?))?/);
  if (isoMatch) {
    const [, y, m, d, tm] = isoMatch;
    return tm ? `${d}/${m}/${y} ${tm}` : `${d}/${m}/${y}`;
  }
  const ymMatch = raw.match(/^(\d{4})-(\d{2})$/);
  if (ymMatch) {
    return `${ymMatch[2]}/${ymMatch[1]}`;
  }
  const dt = new Date(raw);
  if (!Number.isNaN(dt.getTime())) {
    const d = String(dt.getDate()).padStart(2, '0');
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const y = dt.getFullYear();
    return `${d}/${m}/${y}`;
  }
  return raw;
}

function extractCityFromAddress(addr) {
  const raw = String(addr ?? '').trim();
  if (!raw) return '';
  const beforeBullet = raw.split('•')[0].trim();
  const parts = beforeBullet.split(',').map(p => p.trim()).filter(Boolean);
  let city = parts.length > 1 ? parts[parts.length - 1] : beforeBullet;
  city = city.replace(/^(Kabupaten|Kab\.|Kota)\s+/i, '').trim();
  return city;
}

function formatDateLongID(val) {
  const raw = String(val ?? '').trim() || getTodayISO();
  const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    const mIdx = parseInt(m, 10) - 1;
    const mName = (mIdx >= 0 && mIdx < 12) ? BULAN_ID_FULL[mIdx] : m;
    return `${d} ${mName} ${y}`;
  }
  const dmyMatch = raw.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (dmyMatch) {
    const [, d, m, y] = dmyMatch;
    const mIdx = parseInt(m, 10) - 1;
    const mName = (mIdx >= 0 && mIdx < 12) ? BULAN_ID_FULL[mIdx] : m;
    return `${d} ${mName} ${y}`;
  }
  const dt = new Date(raw);
  if (!Number.isNaN(dt.getTime())) {
    const d = String(dt.getDate()).padStart(2, '0');
    const mName = BULAN_ID_FULL[dt.getMonth()];
    return `${d} ${mName} ${dt.getFullYear()}`;
  }
  return raw;
}

function formatTitimangsa(dateVal) {
  const explicitCity = String(state?.settings?.storeCity ?? '').trim();
  const place = explicitCity || extractCityFromAddress(state?.settings?.storeAddress || '');
  const dateStr = formatDateLongID(dateVal || getTodayISO());
  return place ? `${place}, ${dateStr}` : dateStr;
}

function formatReceiptDateTime(trx) {
  const fallbackDate = formatDateDDMMYYYY(trx?.date || getTodayISO());
  const ts = trx?.timestamp;
  if (!ts) return fallbackDate;

  const parsed = new Date(ts);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    const hh = String(parsed.getHours()).padStart(2, '0');
    const mm = String(parsed.getMinutes()).padStart(2, '0');
    const ss = String(parsed.getSeconds()).padStart(2, '0');
    return `${d}/${m}/${y} ${hh}:${mm}:${ss}`;
  }

  const timeMatch = String(ts).match(/T(\d{2}:\d{2}(?::\d{2})?)/);
  return timeMatch ? `${fallbackDate} ${timeMatch[1]}` : fallbackDate;
}

function getDaysFromNowISO(days) {
  return new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
}

function getYearMonthOffset(monthsAgo) {
  const d = new Date();
  d.setMonth(d.getMonth() - monthsAgo);
  return d.toISOString().slice(0, 7);
}

function getYearOffset(yearsAgo) {
  const d = new Date();
  d.setFullYear(d.getFullYear() - yearsAgo);
  return String(d.getFullYear());
}

function createDefaultData() {
  const today = getTodayISO();
  const prevMonth = getYearMonthOffset(1);
  const lastYear = getYearOffset(1);

  return {
    theme: 'light',
    settings: {
      storeName: 'POS Apotek Kasirku',
      storeAddress: 'Jl. Kesehatan No. 24, Bandung • Telp. (022) 780-4412',
      apotekerName: 'apt. Budi Santoso, S.Farm',
      siaNumber: '442/012/SIA/2025',
      sipaNumber: '19950214/SIPA/2024',
      receiptFooter: 'Semoga lekas sembuh.',
      customLogo: '',
      lockEnabled: true,
      lockPassword: 'admin',
      pinHint: '',
      ppnPct: 0,
      pphFinalPct: 0,
      pnlIncludeSoVariance: false,
      cashierPin: '1234',
      cashierAllowedViews: [],
      ttkStaff: ['apt. Budi Santoso, S.Farm'],
      priceRoundingStep: '500',
      priceRoundingMode: 'ceil',
      minMaxLeadTimeDays: 3,
      minMaxSafetyDays: 2,
      minMaxCycleDays: 14,
      lastBackupAt: '',
      backupReminderDays: 7
    },
    liveSoSession: null,
    priceHistory: [],
    expenses: [],
    suppliers: [],
    categories: [],
    medicines: [],
    transactions: [],
    stockOpnames: [],
    purchaseOrders: [],
    receivings: [],
    stockMovements: [],
    returns: []
  };
}

let state = loadState();
window.state = state;
let cart = [];
let spDraftItems = [];
let soDraftMap = {};
let stagedImportRows = [];
let activeView = 'dashboard';
let activeReportTab = 'so';
let activeRecapTab = 'sales';
let activeAnalysisTab = 'pareto';

const ANALYSIS_TAB_META = {
  pareto: {
    title: 'Analisis Pareto',
    panelId: 'analysis-panel-pareto'
  },
  minmax: {
    title: 'Analisis Stok Minimal dan Maksimal',
    panelId: 'analysis-panel-minmax'
  },
  consumption: {
    title: 'Analisis Perencanaan Obat (Metode Konsumsi)',
    panelId: 'analysis-panel-consumption'
  },
  deathstock: {
    title: 'Analisis Death Stock',
    panelId: 'analysis-panel-deathstock'
  }
};

function syncAnalysisTabUI() {
  const key = ANALYSIS_TAB_META[activeAnalysisTab] ? activeAnalysisTab : 'pareto';
  activeAnalysisTab = key;
  const meta = ANALYSIS_TAB_META[key];

  const titleEl = document.getElementById('analysis-sub-title');
  if (titleEl) {
    titleEl.textContent = meta.title;
  }

  document.querySelectorAll('.analysis-tab-btn').forEach(btn => {
    const isActive = btn.getAttribute('data-analysis-tab') === key;
    btn.className = isActive
      ? 'analysis-tab-btn px-3 py-1.5 rounded-xl text-xs font-semibold transition bg-brand-600 text-white shadow-sm'
      : 'analysis-tab-btn px-3 py-1.5 rounded-xl text-xs font-semibold transition bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700';
  });

  Object.entries(ANALYSIS_TAB_META).forEach(([tabKey, cfg]) => {
    const panelEl = document.getElementById(cfg.panelId);
    if (!panelEl) return;
    if (tabKey === key) {
      panelEl.classList.remove('hidden');
    } else {
      panelEl.classList.add('hidden');
    }
  });
}

function setActiveAnalysisTab(tabName) {
  activeAnalysisTab = ANALYSIS_TAB_META[tabName] ? tabName : 'pareto';
  syncAnalysisTabUI();
  if (typeof renderParetoAndMinMax === 'function') {
    renderParetoAndMinMax();
  }
}

// =====================================================================
// LABA RUGI (P&L) — PPh Final (default 0%) & Toggle Selisih Stock Opname
// =====================================================================
function getPphFinalPct() {
  const raw = Number(state?.settings?.pphFinalPct);
  if (!Number.isFinite(raw) || raw < 0) return 0;
  return Math.min(100, raw);
}

function isPnlIncludeSoVariance() {
  return Boolean(state?.settings?.pnlIncludeSoVariance);
}

function setPphFinalPctSetting(val, rerender = true) {
  if (!state || typeof state !== 'object') return;
  if (!state.settings || typeof state.settings !== 'object') state.settings = {};
  const parsed = String(val ?? '0').replace(',', '.').trim();
  const num = Math.max(0, Math.min(100, Number(parsed) || 0));
  state.settings.pphFinalPct = num;
  if (typeof saveState === 'function') saveState();
  if (typeof syncPnlSettingsUI === 'function') syncPnlSettingsUI();
  if (rerender) {
    if (typeof renderPnlAnalysis === 'function') renderPnlAnalysis();
    if (typeof renderActiveReport === 'function') renderActiveReport();
    if (typeof renderDashboard === 'function') renderDashboard();
    if (typeof renderExpensesView === 'function') renderExpensesView();
  }
}

function togglePnlIncludeSoVariance(forceVal) {
  if (!state || typeof state !== 'object') return;
  if (!state.settings || typeof state.settings !== 'object') state.settings = {};
  const next = typeof forceVal === 'boolean' ? forceVal : !isPnlIncludeSoVariance();
  state.settings.pnlIncludeSoVariance = next;
  if (typeof saveState === 'function') saveState();
  if (typeof syncPnlSettingsUI === 'function') syncPnlSettingsUI();
  if (typeof renderPnlAnalysis === 'function') renderPnlAnalysis();
  if (typeof renderActiveReport === 'function') renderActiveReport();
  if (typeof renderDashboard === 'function') renderDashboard();
  if (typeof renderExpensesView === 'function') renderExpensesView();
  if (typeof showToast === 'function') {
    showToast(
      next
        ? 'Selisih Stock Opname DIAKTIFKAN (memotong/menambah laba bersih).'
        : 'Selisih Stock Opname diatur sebagai CATATAN saja (tidak memotong laba bersih).',
      'info'
    );
  }
}

function syncPnlSettingsUI() {
  const pct = getPphFinalPct();
  const incSo = isPnlIncludeSoVariance();
  const pctLabel = String(pct).replace('.', ',') + '%';
  ['pnl-pph-input', 'rep-pnl-pph-input'].forEach(id => {
    const el = document.getElementById(id);
    if (el && document.activeElement !== el) {
      el.value = String(pct);
    }
  });
  ['pnl-so-toggle-btn', 'rep-pnl-so-toggle-btn'].forEach(id => {
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.setAttribute('aria-pressed', incSo ? 'true' : 'false');
    btn.className = incSo
      ? 'px-3 py-1.5 rounded-xl text-xs font-bold border transition bg-rose-600 text-white border-rose-600 hover:bg-rose-700'
      : 'px-3 py-1.5 rounded-xl text-xs font-bold border transition bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700';
    btn.textContent = incSo ? 'Selisih SO: Aktif (Potong Laba)' : 'Selisih SO: Catatan Saja';
  });
  ['pnl-pph-badge', 'rep-pnl-pph-badge', 'rep-finance-pph-badge'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = pctLabel;
  });
}

function computeProfitLossData({ dateFrom = '', dateTo = '', yearFilter = '', query = '', groupMode = 'daily' } = {}) {
  const q = String(query || '').toLowerCase().trim();
  const pphPct = getPphFinalPct();
  const includeSo = isPnlIncludeSoVariance();
  const pkFn = (d) => {
    const s = String(d || '').trim().slice(0, 10);
    if (groupMode === 'monthly') return s.slice(0, 7);
    if (groupMode === 'yearly') return s.slice(0, 4);
    return s;
  };
  const inFilter = (d) => {
    const iso = String(d || '').trim().slice(0, 10);
    if (!iso) return false;
    if (typeof isDateInRange === 'function' && !isDateInRange(iso, dateFrom, dateTo)) return false;
    if (yearFilter && !iso.startsWith(yearFilter)) return false;
    return true;
  };

  const map = new Map();
  const ensure = (k) => {
    if (!map.has(k)) map.set(k, { period: k, grossSales: 0, retSales: 0, grossHpp: 0, retHpp: 0, expenses: 0, soVar: 0 });
    return map.get(k);
  };

  (state.transactions || []).forEach(t => {
    if (!inFilter(t?.date || t?.timestamp)) return;
    if (q && !String(t?.customer || '').toLowerCase().includes(q) && !String(t?.id || '').toLowerCase().includes(q)) return;
    const g = ensure(pkFn(t?.date || t?.timestamp));
    g.grossSales += (typeof resolveTxTotalAmount === 'function' ? resolveTxTotalAmount(t) : (Number(t?.total) || 0));
    g.grossHpp += (typeof resolveTxHppAmount === 'function' ? resolveTxHppAmount(t) : (Number(t?.hppTotal) || 0));
  });

  (state.returns || []).forEach(ret => {
    if (!ret || (ret.type || 'Retur Penjualan') !== 'Retur Penjualan') return;
    if (!inFilter(ret.date)) return;
    if (q && !String(ret.medicineName || '').toLowerCase().includes(q) && !String(ret.refNo || '').toLowerCase().includes(q) && !String(ret.id || '').toLowerCase().includes(q)) return;
    const g = ensure(pkFn(ret.date));
    g.retSales += Math.max(0, Number(ret.value) || 0);
    g.retHpp += Math.max(0, typeof getSalesReturnHpp === 'function' ? getSalesReturnHpp(ret) : 0);
  });

  const expList = [];
  (state.expenses || []).forEach(e => {
    if (!inFilter(e?.date)) return;
    if (q && !String(e?.title || '').toLowerCase().includes(q) && !String(e?.category || '').toLowerCase().includes(q)) return;
    const amt = Math.max(0, Number(e?.amount) || 0);
    ensure(pkFn(e.date)).expenses += amt;
    expList.push(e);
  });

  const soList = [];
  (state.stockOpnames || []).forEach(s => {
    if (!inFilter(s?.date)) return;
    if (q && !String(s?.medicineName || '').toLowerCase().includes(q) && !String(s?.sku || '').toLowerCase().includes(q)) return;
    const imp = Number(s?.valueImpact) || 0;
    ensure(pkFn(s.date)).soVar += imp;
    soList.push(s);
  });

  const rows = [...map.values()].sort((a, b) => b.period.localeCompare(a.period)).map(g => {
    const netSales = Math.max(0, g.grossSales - g.retSales);
    const netHpp = Math.max(0, g.grossHpp - g.retHpp);
    const grossProfit = netSales - netHpp;
    const pphFinal = netSales * (pphPct / 100);
    const soApplied = includeSo ? g.soVar : 0;
    const netProfit = grossProfit - g.expenses - pphFinal + soApplied;
    return { ...g, netSales, netHpp, grossProfit, pphFinal, soApplied, netProfit };
  });

  const totGrossSales = rows.reduce((s, r) => s + r.grossSales, 0);
  const totRetSales = rows.reduce((s, r) => s + r.retSales, 0);
  const totNetSales = rows.reduce((s, r) => s + r.netSales, 0);
  const totNetHpp = rows.reduce((s, r) => s + r.netHpp, 0);
  const totGrossProfit = totNetSales - totNetHpp;
  const totExpenses = rows.reduce((s, r) => s + r.expenses, 0);
  const totPphFinal = totNetSales * (pphPct / 100);
  const totSoVar = rows.reduce((s, r) => s + r.soVar, 0);
  const totSoApplied = includeSo ? totSoVar : 0;
  const totNetProfit = totGrossProfit - totExpenses - totPphFinal + totSoApplied;

  return {
    pphPct,
    includeSo,
    rows,
    expList,
    soList,
    totGrossSales,
    totRetSales,
    totNetSales,
    totNetHpp,
    totGrossProfit,
    totExpenses,
    totPphFinal,
    totSoVar,
    totSoApplied,
    totNetProfit
  };
}

function renderPnlAnalysis() {
  if (typeof syncPnlSettingsUI === 'function') syncPnlSettingsUI();
  const fromEl = document.getElementById('pnl-date-from');
  const toEl = document.getElementById('pnl-date-to');
  const grpEl = document.getElementById('pnl-group-select');
  if (fromEl && !fromEl.value) {
    const t = getTodayISO();
    fromEl.value = t.slice(0, 7) + '-01';
    const dEl = document.getElementById('pnl-date-from-display');
    if (dEl) dEl.value = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(fromEl.value) : fromEl.value;
  }
  if (toEl && !toEl.value) {
    toEl.value = getTodayISO();
    const dEl = document.getElementById('pnl-date-to-display');
    if (dEl) dEl.value = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(toEl.value) : toEl.value;
  }
  const data = computeProfitLossData({
    dateFrom: fromEl?.value || '',
    dateTo: toEl?.value || '',
    groupMode: grpEl?.value || 'daily'
  });
  const pphLbl = String(data.pphPct).replace('.', ',') + '%';
  const cardsEl = document.getElementById('pnl-kpi-cards');
  if (cardsEl) {
    cardsEl.innerHTML = `
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3">
        <span class="text-[11px] font-semibold text-slate-500">Omset Bersih</span>
        <p class="text-base font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">${formatRupiah(data.totNetSales)}</p>
        <p class="text-[10px] text-slate-400">Retur: -${formatRupiah(data.totRetSales)}</p>
      </div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3">
        <span class="text-[11px] font-semibold text-slate-500">Laba Kotor</span>
        <p class="text-base font-extrabold text-brand-700 dark:text-brand-400 tabular-nums mt-0.5">${formatRupiah(data.totGrossProfit)}</p>
        <p class="text-[10px] text-slate-400">HPP: ${formatRupiah(data.totNetHpp)}</p>
      </div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3">
        <span class="text-[11px] font-semibold text-slate-500">Beban Ops &amp; PPh (${escapeHtml(pphLbl)})</span>
        <p class="text-base font-extrabold text-rose-600 dark:text-rose-400 tabular-nums mt-0.5">${formatRupiah(data.totExpenses + data.totPphFinal)}</p>
        <p class="text-[10px] text-slate-400">Ops ${formatRupiah(data.totExpenses)} • PPh ${formatRupiah(data.totPphFinal)}</p>
      </div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3">
        <span class="text-[11px] font-semibold text-slate-500">Selisih SO (${data.includeSo ? 'Aktif' : 'Catatan'})</span>
        <p class="text-base font-extrabold ${data.totSoVar < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-200'} tabular-nums mt-0.5">${formatRupiah(data.totSoVar)}</p>
        <p class="text-[10px] text-slate-400">${data.includeSo ? 'Ikut memotong/menambah laba' : 'Tidak memotong laba bersih'}</p>
      </div>
      <div class="rounded-xl ${data.totNetProfit >= 0 ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800' : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800'} border p-3">
        <span class="text-[11px] font-bold ${data.totNetProfit >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}">Laba Bersih</span>
        <p class="text-base font-extrabold ${data.totNetProfit >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'} tabular-nums mt-0.5">${formatRupiah(data.totNetProfit)}</p>
        <p class="text-[10px] text-slate-500">Margin: ${data.totNetSales > 0 ? ((data.totNetProfit / data.totNetSales) * 100).toFixed(1) : '0.0'}%</p>
      </div>
    `;
  }
  const stBody = document.getElementById('pnl-statement-tbody');
  if (stBody) {
    const pct = (v) => data.totNetSales > 0 ? ((v / data.totNetSales) * 100).toFixed(1) + '%' : '0.0%';
    stBody.innerHTML = `
      <tr><td class="py-2 px-3">1. Penjualan Kotor (Omset Bruto)</td><td class="py-2 px-3 text-right tabular-nums">${formatRupiah(data.totGrossSales)}</td><td class="py-2 px-3 text-center text-xs text-slate-500">-</td></tr>
      <tr><td class="py-2 px-3">2. (-) Retur Penjualan</td><td class="py-2 px-3 text-right tabular-nums text-rose-600">-${formatRupiah(data.totRetSales)}</td><td class="py-2 px-3 text-center text-xs text-slate-500">-</td></tr>
      <tr class="bg-slate-50 dark:bg-slate-800/40 font-semibold"><td class="py-2 px-3">3. Penjualan Bersih (Net Sales)</td><td class="py-2 px-3 text-right tabular-nums">${formatRupiah(data.totNetSales)}</td><td class="py-2 px-3 text-center text-xs">100%</td></tr>
      <tr><td class="py-2 px-3">4. (-) Harga Pokok Penjualan (HPP Bersih)</td><td class="py-2 px-3 text-right tabular-nums text-rose-600">-${formatRupiah(data.totNetHpp)}</td><td class="py-2 px-3 text-center text-xs text-slate-500">${pct(data.totNetHpp)}</td></tr>
      <tr class="bg-brand-50/50 dark:bg-brand-950/20 font-bold"><td class="py-2 px-3">5. Laba Kotor (Gross Profit)</td><td class="py-2 px-3 text-right tabular-nums text-brand-700 dark:text-brand-400">${formatRupiah(data.totGrossProfit)}</td><td class="py-2 px-3 text-center text-xs">${pct(data.totGrossProfit)}</td></tr>
      <tr><td class="py-2 px-3">6. (-) Beban Operasional (${data.expList.length} catatan)</td><td class="py-2 px-3 text-right tabular-nums text-rose-600">-${formatRupiah(data.totExpenses)}</td><td class="py-2 px-3 text-center text-xs text-slate-500">${pct(data.totExpenses)}</td></tr>
      <tr><td class="py-2 px-3">7. (-) Estimasi PPh Final (${escapeHtml(pphLbl)})</td><td class="py-2 px-3 text-right tabular-nums text-rose-600">-${formatRupiah(data.totPphFinal)}</td><td class="py-2 px-3 text-center text-xs text-slate-500">${escapeHtml(pphLbl)}</td></tr>
      <tr><td class="py-2 px-3">8. Selisih Stock Opname (${data.soList.length} baris)</td><td class="py-2 px-3 text-right tabular-nums ${data.totSoVar < 0 ? 'text-rose-600' : 'text-slate-700 dark:text-slate-200'}">${formatRupiah(data.totSoVar)}</td><td class="py-2 px-3 text-center text-[11px] font-semibold ${data.includeSo ? 'text-rose-600' : 'text-slate-400'}">${data.includeSo ? 'Masuk Laba' : 'Catatan'}</td></tr>
      <tr class="bg-emerald-50/70 dark:bg-emerald-950/30 font-extrabold text-sm"><td class="py-2.5 px-3">9. LABA BERSIH (Net Profit)</td><td class="py-2.5 px-3 text-right tabular-nums ${data.totNetProfit >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-600'}">${formatRupiah(data.totNetProfit)}</td><td class="py-2.5 px-3 text-center text-xs">${pct(data.totNetProfit)}</td></tr>
    `;
  }
  const periodBody = document.getElementById('pnl-period-tbody');
  if (periodBody) {
    periodBody.innerHTML = data.rows.length
      ? data.rows.map(r => `
          <tr>
            <td class="py-2 px-3 text-center tabular-nums font-semibold">${escapeHtml(typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(r.period) : r.period)}</td>
            <td class="py-2 px-3 text-right tabular-nums">${formatRupiah(r.netSales)}</td>
            <td class="py-2 px-3 text-right tabular-nums">${formatRupiah(r.netHpp)}</td>
            <td class="py-2 px-3 text-right tabular-nums font-semibold text-brand-700 dark:text-brand-400">${formatRupiah(r.grossProfit)}</td>
            <td class="py-2 px-3 text-right tabular-nums text-rose-600">${formatRupiah(r.expenses)}</td>
            <td class="py-2 px-3 text-right tabular-nums text-amber-700 dark:text-amber-400">${formatRupiah(r.pphFinal)}</td>
            <td class="py-2 px-3 text-right tabular-nums ${r.soVar < 0 ? 'text-rose-600' : 'text-slate-600 dark:text-slate-300'}">${formatRupiah(r.soVar)}</td>
            <td class="py-2 px-3 text-right tabular-nums font-extrabold ${r.netProfit >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600'}">${formatRupiah(r.netProfit)}</td>
          </tr>
        `).join('')
      : `<tr><td colspan="8" class="py-5 text-center text-xs text-slate-400">Belum ada data pada periode ini.</td></tr>`;
  }
}

async function exportPnlToExcel() {
  const fromStr = document.getElementById('pnl-date-from')?.value || document.getElementById('rep-date-from')?.value || (getTodayISO().slice(0, 7) + '-01');
  const toStr = document.getElementById('pnl-date-to')?.value || document.getElementById('rep-date-to')?.value || getTodayISO();
  const groupMode = document.getElementById('rep-finance-group-select')?.value || document.getElementById('pnl-group-select')?.value || 'daily';
  if (typeof showToast === 'function') showToast('Menyiapkan file Excel Laba Rugi (.xlsx)...', 'info');
  try {
    const resp = await fetch('/api/export-pnl-excel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: fromStr,
        to: toStr,
        group: groupMode,
        pphFinalPct: getPphFinalPct(),
        includeSoVariance: isPnlIncludeSoVariance()
      })
    });
    const ct = String(resp.headers.get('Content-Type') || '').toLowerCase();
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}));
      if (typeof showToast === 'function') showToast(err.error || 'Gagal membuat Excel Laba Rugi.', 'error');
      return;
    }
    if (ct.includes('application/json')) {
      const d = await resp.json().catch(() => ({}));
      if (d.cancelled) {
        if (typeof showToast === 'function') showToast('Export Excel dibatalkan.', 'info');
      } else if (d.savedPath) {
        if (typeof showToast === 'function') showToast(`Excel Laba Rugi tersimpan di: ${d.savedPath}`, 'success');
      } else {
        if (typeof showToast === 'function') showToast(`Excel Laba Rugi tersimpan: ${d.filename || 'Laporan_Laba_Rugi.xlsx'}`, 'success');
      }
      return;
    }
    const blob = await resp.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Laporan_Laba_Rugi_${fromStr}_sd_${toStr}.xlsx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    if (typeof showToast === 'function') showToast('File Excel Laba Rugi berhasil diunduh.', 'success');
  } catch (err) {
    console.error('exportPnlToExcel error:', err);
    if (typeof showToast === 'function') showToast('Gagal export Excel Laba Rugi.', 'error');
  }
}

function exportPnlToPdf() {
  const fromStr = document.getElementById('rep-date-from')?.value || document.getElementById('pnl-date-from')?.value || (getTodayISO().slice(0, 7) + '-01');
  const toStr = document.getElementById('rep-date-to')?.value || document.getElementById('pnl-date-to')?.value || getTodayISO();
  const groupMode = document.getElementById('rep-finance-group-select')?.value || document.getElementById('pnl-group-select')?.value || 'daily';
  const data = computeProfitLossData({ dateFrom: fromStr, dateTo: toStr, groupMode });
  const pphLbl = String(data.pphPct).replace('.', ',') + '%';
  const periodText = `${formatDateDDMMYYYY(fromStr)} s/d ${formatDateDDMMYYYY(toStr)}`;
  const html = buildStyledPdfDocumentHtml({
    title: 'LAPORAN LABA RUGI (PROFIT & LOSS)',
    subtitle: `PPh Final: ${pphLbl} • Selisih Stock Opname: ${data.includeSo ? 'Aktif (Memotong/Menambah Laba)' : 'Catatan Saja'}`,
    periodText,
    summaryCards: [
      { label: 'Omset Bersih', value: formatRupiah(data.totNetSales), color: '#0f766e' },
      { label: 'Laba Kotor', value: formatRupiah(data.totGrossProfit), color: '#0284c7' },
      { label: `Ops + PPh (${pphLbl})`, value: formatRupiah(data.totExpenses + data.totPphFinal), color: '#dc2626' },
      { label: 'Laba Bersih', value: formatRupiah(data.totNetProfit), color: data.totNetProfit >= 0 ? '#059669' : '#dc2626' }
    ],
    headers: [
      { label: 'Periode', align: 'center', bold: true },
      { label: 'Omset Bersih', align: 'right' },
      { label: 'HPP Bersih', align: 'right' },
      { label: 'Laba Kotor', align: 'right' },
      { label: 'Beban Ops', align: 'right' },
      { label: `PPh (${pphLbl})`, align: 'right' },
      { label: 'Selisih SO', align: 'right' },
      { label: 'Laba Bersih', align: 'right', bold: true }
    ],
    rows: data.rows.map(r => [
      escapeHtml(formatDateDDMMYYYY(r.period)),
      formatRupiah(r.netSales),
      formatRupiah(r.netHpp),
      formatRupiah(r.grossProfit),
      formatRupiah(r.expenses),
      formatRupiah(r.pphFinal),
      formatRupiah(r.soVar),
      formatRupiah(r.netProfit)
    ])
  });
  openStyledPrintSheet(html, `Laporan_Laba_Rugi_${getTodayISO()}`, 'landscape');
}


// =====================================================================
// STARTUP SPLASH CONTROLLER & DB SYNC STATUS PILL
// =====================================================================
var _apotekSplashShownAt = (typeof Date !== 'undefined' && Date.now) ? Date.now() : 0;
var _apotekSplashHidden = false;
var _apotekSplashSafetyTimer = null;
var _dbSyncResetTimer = null;
var _sqliteHydratePromise = null;
var _sqliteHydratedDone = false;

window.__apotekLicenseCheckInFlight = false;
window.__apotekLicenseCheckDone = false;

function formatSyncTimeLabel(isoStr) {
  if (!isoStr) return '';
  try {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch (_) {
    return '';
  }
}

function updateStartupSplash(opts) {
  if (!opts || _apotekSplashHidden) return;
  const statusEl = document.getElementById('apotek-splash-status');
  const subEl = document.getElementById('apotek-splash-sub');
  const barEl = document.getElementById('apotek-splash-bar-fill');
  if (typeof opts.status === 'string' && statusEl) statusEl.textContent = opts.status;
  if (typeof opts.sub === 'string' && subEl) subEl.textContent = opts.sub;
  if (typeof opts.percent === 'number' && barEl) {
    const pct = Math.max(0, Math.min(100, opts.percent));
    barEl.style.width = pct + '%';
  }
  if (opts.steps && typeof opts.steps === 'object') {
    const map = {
      license: 'splash-step-license',
      db: 'splash-step-db',
      ready: 'splash-step-ready'
    };
    Object.keys(map).forEach(function (k) {
      const mode = opts.steps[k];
      if (!mode) return;
      const el = document.getElementById(map[k]);
      if (!el) return;
      el.classList.remove('is-active', 'is-done', 'is-error');
      if (mode === 'active') el.classList.add('is-active');
      else if (mode === 'done') el.classList.add('is-done');
      else if (mode === 'error') el.classList.add('is-error');
    });
  }
}

function hideStartupSplash(minVisibleMs) {
  if (_apotekSplashHidden) return;
  const splash = document.getElementById('apotek-startup-splash');
  if (!splash) {
    _apotekSplashHidden = true;
    return;
  }
  const waitBase = typeof minVisibleMs === 'number' ? minVisibleMs : 0;
  const elapsed = Math.max(0, Date.now() - _apotekSplashShownAt);
  const delay = Math.max(0, waitBase - elapsed);
  setTimeout(function () {
    if (_apotekSplashHidden) return;
    _apotekSplashHidden = true;
    if (_apotekSplashSafetyTimer) {
      clearTimeout(_apotekSplashSafetyTimer);
      _apotekSplashSafetyTimer = null;
    }
    splash.classList.add('is-hiding');
    setTimeout(function () {
      splash.classList.add('hidden');
      splash.style.display = 'none';
    }, 380);
  }, delay);
}

_apotekSplashSafetyTimer = setTimeout(function () {
  if (!_apotekSplashHidden) {
    if (!isAppLicenseVerified && !window.__apotekLicenseCheckDone) {
      window.__apotekLicenseCheckDone = true;
      window.__apotekLicenseCheckInFlight = false;
      try { if (typeof applyLicenseGateState === 'function') applyLicenseGateState(false); } catch (_) {}
    }
    hideStartupSplash(0);
  }
}, 15000);

function renderDbSyncStatusPill(info) {
  const pill = document.getElementById('db-sync-status-pill');
  const iconEl = document.getElementById('db-sync-status-icon');
  const labelEl = document.getElementById('db-sync-status-label');
  if (!pill) return;

  if (_dbSyncResetTimer) {
    clearTimeout(_dbSyncResetTimer);
    _dbSyncResetTimer = null;
  }

  const ICON_SPIN = '<svg class="w-3.5 h-3.5 db-sync-icon-spin" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 12a8 8 0 018-8v3m8 5a8 8 0 01-8 8v-3"/></svg>';
  const ICON_OK = '<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.3" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>';
  const ICON_WARN = '<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/></svg>';
  const ICON_CLOUD_OFF = '<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.1" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 00-9.78 2.096A4.001 4.001 0 003 15z"/></svg>';

  const timeTxt = formatSyncTimeLabel(info && info.lastSyncAt);
  pill.classList.remove('is-syncing', 'is-synced', 'is-just-synced', 'is-pending', 'is-error');

  if (info && (info.syncing || info.loading)) {
    pill.classList.add('is-syncing');
    if (iconEl) iconEl.innerHTML = ICON_SPIN;
    if (labelEl) labelEl.textContent = info.loading ? 'Memuat...' : 'Menyimpan...';
    pill.title = info.loading ? 'Sedang memuat database SQLite lokal...' : 'Sedang menyimpan perubahan ke SQLite lokal...';
    return;
  }

  if (info && info.error) {
    pill.classList.add('is-error');
    if (iconEl) iconEl.innerHTML = ICON_WARN;
    if (labelEl) labelEl.textContent = 'Gagal Sinkron';
    pill.title = 'Error SQLite: ' + info.error + ' — Klik untuk mencoba sinkron ulang.';
    return;
  }

  if (info && (!info.online || info.hasPending)) {
    pill.classList.add('is-pending');
    if (iconEl) iconEl.innerHTML = ICON_CLOUD_OFF;
    if (labelEl) labelEl.textContent = !info.online ? 'Offline / Pending' : 'Menunggu Sinkron';
    pill.title = (!info.online ? 'Koneksi SQLite lokal belum terhubung' : 'Ada perubahan menunggu disinkronkan') + ' — Klik untuk mencoba sinkron ulang.';
    return;
  }

  if (info && (info.saved || info.loaded)) {
    pill.classList.add('is-just-synced');
    if (iconEl) iconEl.innerHTML = ICON_OK;
    if (labelEl) labelEl.textContent = 'Sinkron selesai ✓';
    pill.title = 'Database SQLite tersinkron' + (timeTxt ? ' pada ' + timeTxt : '');
    _dbSyncResetTimer = setTimeout(function () {
      pill.classList.remove('is-just-synced');
      pill.classList.add('is-synced');
      if (labelEl) labelEl.textContent = 'Tersinkron';
      pill.title = 'Database SQLite tersinkron' + (timeTxt ? ' (terakhir ' + timeTxt + ')' : '');
      _dbSyncResetTimer = null;
    }, 2800);
    return;
  }

  pill.classList.add('is-synced');
  if (iconEl) iconEl.innerHTML = ICON_OK;
  if (labelEl) labelEl.textContent = 'Tersinkron';
  pill.title = 'Database SQLite tersinkron' + (timeTxt ? ' (terakhir ' + timeTxt + ')' : '');
}

window.handleDbSyncPillClick = async function () {
  const st = window.ApotekSQLite && typeof window.ApotekSQLite.getStatus === 'function'
    ? window.ApotekSQLite.getStatus()
    : null;
  if (!st) {
    showToast('Jembatan SQLite tidak tersedia.', 'error');
    return;
  }
  if (st.syncing) {
    showToast('Sedang menyinkronkan database SQLite...', 'info');
    return;
  }
  if (st.online && !st.hasPending && !st.lastError) {
    const t = formatSyncTimeLabel(st.lastSyncAt);
    showToast('Database SQLite sudah tersinkron' + (t ? ' (' + t + ')' : '') + '.', 'info');
    return;
  }
  await window.retrySqliteSync();
};

window.retrySqliteSync = async function () {
  try {
    renderDbSyncStatusPill({ syncing: true, online: true });
    if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
      await window.ApotekSQLite.syncNow();
    }
    const st = window.ApotekSQLite?.getStatus?.();
    if (st && st.online && !st.hasPending && !st.lastError) {
      const el = document.getElementById('sqlite-conn-alert');
      if (el) el.classList.add('hidden');
      renderDbSyncStatusPill({ online: true, syncing: false, saved: true, lastSyncAt: st.lastSyncAt });
      showToast('Sinkronisasi SQLite kembali normal.');
    } else {
      renderDbSyncStatusPill({
        online: Boolean(st?.online),
        syncing: false,
        hasPending: Boolean(st?.hasPending),
        error: st?.lastError || 'Server SQLite belum merespons',
        lastSyncAt: st?.lastSyncAt || null
      });
      showToast('Server SQLite belum merespons.', 'error');
    }
  } catch (err) {
    renderDbSyncStatusPill({
      online: false,
      syncing: false,
      hasPending: true,
      error: err?.message || 'Gagal menghubungkan ke SQLite'
    });
    showToast('Gagal menghubungkan ke SQLite.', 'error');
  }
};

window.onApotekDbStatusChange = function (info) {
  const el = document.getElementById('sqlite-conn-alert');
  const msgEl = document.getElementById('sqlite-conn-alert-msg');
  if (el) {
    if (info && info.error) {
      if (msgEl) {
        msgEl.textContent = 'Perubahan belum tersimpan ke SQLite (' + info.error + '). Pastikan aplikasi server / .exe aktif.';
      }
      el.classList.remove('hidden');
    } else {
      el.classList.add('hidden');
    }
  }
  renderDbSyncStatusPill(info || {});
};

if (window.__LAST_APOTEK_DB_STATUS__) {
  window.onApotekDbStatusChange(window.__LAST_APOTEK_DB_STATUS__);
}

function normalizeStateFromObject(parsed) {
  const fallback = createDefaultData();
  if (!parsed || typeof parsed !== 'object') return fallback;
  return {
    ...fallback,
    ...parsed,
    settings: {
      ...fallback.settings,
      ...(parsed.settings || {}),
      customLogo: (parsed.settings && parsed.settings.customLogo)
        ? parsed.settings.customLogo
        : ((typeof state !== 'undefined' && state && state.settings && state.settings.customLogo) ? state.settings.customLogo : '')
    },
    suppliers: Array.isArray(parsed.suppliers) ? parsed.suppliers : fallback.suppliers,
    priceHistory: Array.isArray(parsed.priceHistory) ? parsed.priceHistory : [],
    expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
    categories: Array.isArray(parsed.categories) && parsed.categories.length ? parsed.categories : fallback.categories,
    medicines: Array.isArray(parsed.medicines) ? parsed.medicines : fallback.medicines,
    transactions: Array.isArray(parsed.transactions) ? parsed.transactions : fallback.transactions,
    stockOpnames: Array.isArray(parsed.stockOpnames) ? parsed.stockOpnames : fallback.stockOpnames,
    purchaseOrders: Array.isArray(parsed.purchaseOrders) ? parsed.purchaseOrders : fallback.purchaseOrders,
    receivings: Array.isArray(parsed.receivings) ? parsed.receivings : fallback.receivings,
    stockMovements: Array.isArray(parsed.stockMovements) ? parsed.stockMovements : fallback.stockMovements,
    returns: Array.isArray(parsed.returns)
      ? parsed.returns.map(r => {
          if (!r || typeof r !== 'object') return r;
          const normType = String(r.type || r.returnType || r.jenisRetur || 'Retur Penjualan').trim() || 'Retur Penjualan';
          return { ...r, type: normType, returnType: normType };
        })
      : []
  };
}

function applyHydratedDbState(dbState) {
  const prevLogo = (state && state.settings && state.settings.customLogo) ? state.settings.customLogo : '';
  const fresh = normalizeStateFromObject(dbState);
  if (prevLogo && (!fresh.settings || !fresh.settings.customLogo)) {
    fresh.settings = { ...(fresh.settings || {}), customLogo: prevLogo };
  }
  state = fresh;
  window.state = state;
  invalidatePerfCaches();
  if (typeof window.ApotekSQLite.primeStateCache === 'function') {
    window.ApotekSQLite.primeStateCache(state);
  }
  if (state.liveSoSession && typeof state.liveSoSession === 'object') {
    soDraftMap = state.liveSoSession.items || {};
  }
  try { if (typeof applyTheme === 'function') applyTheme(); } catch (_) {}
  try { if (typeof renderBranding === 'function') renderBranding(); } catch (_) {}
  try { if (typeof renderDashboard === 'function') renderDashboard(); } catch (_) {}
  try { if (typeof refreshAllViews === 'function') refreshAllViews(false); } catch (_) {}
  try {
    if (window.__apotekLicenseCheckDone && typeof isAppLicenseVerified !== 'undefined' && isAppLicenseVerified && typeof checkLockScreenOnLoad === 'function') {
      checkLockScreenOnLoad();
    }
  } catch (_) {}
}

async function hydrateStateFromSqliteWithRetry(maxAttempts = 8, forceReload = false) {
  if (!window.ApotekSQLite || typeof window.ApotekSQLite.reloadFromDb !== 'function') return false;
  if (!forceReload && _sqliteHydratedDone) return true;
  if (!forceReload && _sqliteHydratePromise) return _sqliteHydratePromise;

  _sqliteHydratePromise = (async () => {
    try {
      if (window.__SQLITE_INIT_PROMISE__ && typeof window.__SQLITE_INIT_PROMISE__.then === 'function') {
        try { await window.__SQLITE_INIT_PROMISE__; } catch (_) {}
      }
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        try {
          let dbState = null;
          if (!forceReload && attempt === 0 && typeof window.ApotekSQLite.getCachedState === 'function') {
            dbState = window.ApotekSQLite.getCachedState();
          }
          if (!dbState && (forceReload || attempt > 0 || !(typeof window.ApotekSQLite.isOnline === 'function' && window.ApotekSQLite.isOnline()))) {
            dbState = await window.ApotekSQLite.reloadFromDb();
          }
          if (dbState && typeof dbState === 'object') {
            applyHydratedDbState(dbState);
            _sqliteHydratedDone = true;
            return true;
          }
          if (typeof window.ApotekSQLite.isOnline === 'function' && window.ApotekSQLite.isOnline()) {
            // Database SQLite aktif tetapi memang belum ada data sama sekali (instalasi baru)
            if (typeof window.ApotekSQLite.resetAllState === 'function') {
              await window.ApotekSQLite.resetAllState(state);
            } else if (typeof window.ApotekSQLite.primeStateCache === 'function') {
              window.ApotekSQLite.primeStateCache(state);
            }
            _sqliteHydratedDone = true;
            return true;
          }
        } catch (_) {}
        await new Promise(r => setTimeout(r, 350));
      }
      return false;
    } finally {
      _sqliteHydratePromise = null;
    }
  })();

  return _sqliteHydratePromise;
}

if (window.__SQLITE_INIT_PROMISE__ && typeof window.__SQLITE_INIT_PROMISE__.then === 'function') {
  window.__SQLITE_INIT_PROMISE__.then(async () => {
    await hydrateStateFromSqliteWithRetry(8);
  });
}

let rcvActiveContextKey = null;
let rcvActiveRows = [];

function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createDefaultData();
    }
    const parsed = JSON.parse(raw);
    return normalizeStateFromObject(parsed);
  } catch (_) {
    return createDefaultData();
  }
}

let _movIndexCache = null;
let _movIndexSourceArr = null;
let _movIndexSourceLen = -1;
let _effStockCache = new Map();
let _effStockCacheMovArr = null;
let _effStockCacheMovLen = -1;
let _paretoCache = null;
let _paretoCacheKey = '';

function invalidatePerfCaches(opts = {}) {
  _dashKpiCache = null;
  if (opts.movements !== false) {
    _movIndexCache = null;
    _movIndexSourceArr = null;
    _movIndexSourceLen = -1;
    _effStockCache.clear();
    _effStockCacheMovArr = null;
    _effStockCacheMovLen = -1;
  }
  if (opts.pareto !== false) {
    _paretoCache = null;
    _paretoCacheKey = '';
  }
}

function getMovementsByMedicineId(medId) {
  const list = Array.isArray(state?.stockMovements) ? state.stockMovements : [];
  if (_movIndexCache !== list || _movIndexSourceArr !== list || _movIndexSourceLen !== list.length) {
    const idxMap = new Map();
    for (let i = 0; i < list.length; i++) {
      const mv = list[i];
      if (!mv) continue;
      const mid = String(mv.medicineId || '');
      let bucket = idxMap.get(mid);
      if (!bucket) {
        bucket = [];
        idxMap.set(mid, bucket);
      }
      bucket.push(mv);
    }
    list._byMedId = idxMap;
    _movIndexCache = list;
    _movIndexSourceArr = list;
    _movIndexSourceLen = list.length;
  }
  return (list._byMedId && list._byMedId.get(String(medId || ''))) || [];
}

function saveState() {
  _dashKpiCache = null;
  try {
    invalidatePerfCaches();
    if (window.ApotekSQLite && typeof window.ApotekSQLite.isHydrated === 'function' && !window.ApotekSQLite.isHydrated()) {
      return Promise.resolve();
    }
    if (window.ApotekSQLite && typeof window.ApotekSQLite.saveStateDirect === 'function') {
      window.ApotekSQLite.saveStateDirect(state);
      if (typeof window.ApotekSQLite.syncNow === 'function') {
        return window.ApotekSQLite.syncNow();
      }
      return Promise.resolve();
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    showToast('Gagal menyimpan data lokal.', 'error');
  }
  return Promise.resolve();
}

function formatRupiah(amount) {
  return 'Rp ' + (Number(amount) || 0).toLocaleString('id-ID');
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  const colorMap = {
    success: 'bg-emerald-700 text-white border-emerald-500',
    error: 'bg-rose-700 text-white border-rose-500',
    info: 'bg-slate-900 text-white border-slate-600'
  };
  toast.className = `pointer-events-auto rounded-xl border px-4 py-2.5 text-xs font-semibold shadow-2xl transition-all duration-200 ${colorMap[type] || colorMap.info}`;
  toast.style.filter = 'none';
  toast.style.backdropFilter = 'none';
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(-6px)';
    setTimeout(() => toast.remove(), 220);
  }, 2600);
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
    state.medicines.filter(m => m.id !== editId).forEach(m => reserved.add(String(m.sku || '').toUpperCase()));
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
  if (isOpen && isDesktop) {
    mainWrap.style.marginLeft = '18rem';
  } else {
    mainWrap.style.marginLeft = '0px';
  }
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

const CASHIER_CUSTOMIZABLE_VIEWS = ['dashboard', 'inventory', 'stock-card', 'fefo', 'recaps', 'receiving'];
const CASHIER_RESTRICTED_VIEWS = new Set([
  'dashboard', 'inventory', 'stock-card', 'stock-opname', 'fefo',
  'categories', 'import', 'orders', 'receiving', 'suppliers',
  'recaps', 'prescription-recap', 'expenses', 'reports', 'pareto', 'settings'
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

function isViewRestrictedForCashier(viewName) {
  if (!CASHIER_RESTRICTED_VIEWS.has(viewName)) return false;
  const allowed = getCashierAllowedViewSet();
  return !allowed.has(viewName);
}

function checkLockScreenOnLoad() {
  const lockScreen = document.getElementById('lock-screen');
  const hintEl = document.getElementById('lock-default-hint');
  if (!lockScreen) return;

  const isLockEnabled = Boolean(state?.settings?.lockEnabled);
  if (!isLockEnabled) {
    sessionStorage.setItem('apotek_session_unlocked', '1');
    if (!sessionStorage.getItem('apotek_session_role')) {
      sessionStorage.setItem('apotek_session_role', 'admin');
    }
    lockScreen.classList.add('hidden');
    return;
  }

  const sessionUnlocked = sessionStorage.getItem('apotek_session_unlocked') === '1';
  const effectivePwd = getEffectivePassword();
  const mustLock = !sessionUnlocked;

  if (mustLock) {
    if (hintEl) {
      hintEl.classList.toggle('hidden', effectivePwd !== 'admin');
    }
    lockScreen.classList.remove('hidden');
    setTimeout(() => {
      const inp = document.getElementById('unlock-password-input');
      if (inp) inp.focus();
    }, 50);
  } else {
    lockScreen.classList.add('hidden');
  }
}

function maskPurchaseEmail(emailStr) {
  const e = String(emailStr || '').trim();
  const atIdx = e.indexOf('@');
  if (atIdx <= 1) return e;
  const local = e.slice(0, atIdx);
  const domain = e.slice(atIdx);
  const visible = local.slice(0, Math.min(3, local.length));
  return `${visible}***${domain}`;
}

async function openForgotPinModal() {
  const modal = document.getElementById('forgot-pin-modal');
  const emailEl = document.getElementById('forgot-pin-email');
  const hwidEl = document.getElementById('forgot-pin-hwid');
  const stEl = document.getElementById('forgot-pin-status');
  const hintBox = document.getElementById('forgot-pin-hint-box');
  const hintText = document.getElementById('forgot-pin-hint-text');
  const verifyInp = document.getElementById('forgot-pin-verify-input');
  if (!modal) return;
  modal.classList.remove('hidden');
  if (verifyInp) verifyInp.value = '';
  if (emailEl) emailEl.textContent = 'Memuat...';
  if (hwidEl) hwidEl.textContent = '-';
  if (stEl) stEl.innerHTML = 'Setelah terverifikasi, PIN Admin otomatis dikembalikan ke <b class="font-mono">admin</b> dan PIN Kasir ke <b class="font-mono">1234</b>.';

  let localHint = '';
  try {
    const hintRes = await fetch('/api/pin/hint', { cache: 'no-store' });
    const hintData = await hintRes.json();
    if (hintData && hintData.ok && hintData.pinHint) {
      localHint = String(hintData.pinHint).trim();
    }
  } catch (_) {}

  if (hintBox && hintText) {
    if (localHint) {
      hintText.textContent = localHint;
      hintBox.classList.remove('hidden');
    } else {
      hintBox.classList.add('hidden');
    }
  }

  try {
    const res = await fetch('/api/license/status', { cache: 'no-store' });
    const data = await res.json();
    const email = String(data?.email || data?.licensedTo || '').trim();
    const hwid = String(data?.hwid || '').trim();
    if (emailEl) emailEl.textContent = email ? maskPurchaseEmail(email) : '(Belum terdaftar)';
    if (hwidEl) hwidEl.textContent = hwid || '-';
    const actLink = document.getElementById('forgot-pin-activation-link');
    if (actLink && data?.activationUrl) actLink.href = String(data.activationUrl).trim();
    if (!email && stEl) {
      stEl.textContent = 'Email pembelian lisensi belum tercatat pada aplikasi ini.';
    }
  } catch (_) {
    if (stEl) stEl.textContent = 'Gagal membaca status lisensi perangkat.';
  }
  setTimeout(() => { if (verifyInp) verifyInp.focus(); }, 60);
}

async function requestPinOtpToPurchaseEmail() {
  const stEl = document.getElementById('forgot-pin-status');
  const btn = document.getElementById('btn-send-pin-otp');
  const otpInp = document.getElementById('forgot-pin-otp-input');
  if (btn) btn.disabled = true;
  if (stEl) stEl.textContent = 'Mengirim kode unik 6 digit ke email pembelian Anda...';

  try {
    const res = await fetch('/api/pin/request-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    const data = await res.json();
    if (!res.ok || !data || !data.ok) {
      const errMsg = data?.error || 'Gagal mengirim kode unik ke email pembelian.';
      if (stEl) stEl.textContent = errMsg;
      showToast(errMsg, 'error');
      return;
    }
    if (stEl) {
      stEl.innerHTML = `Kode unik 6 digit telah dikirim ke <b>${escapeHtml(data.maskedEmail || 'email pembelian')}</b> (berlaku ${data.expiresMinutes || 10} menit). Jika pesan tidak masuk ke kotak masuk, silakan cek folder <b>Spam</b> lalu masukkan kodenya di atas.`;
    }
    showToast('Kode unik terkirim ke email pembelian!');
    setTimeout(() => { if (otpInp) otpInp.focus(); }, 60);
  } catch (err) {
    if (stEl) stEl.textContent = err?.message || 'Gagal menghubungi server untuk mengirim kode unik.';
    showToast('Gagal mengirim kode unik.', 'error');
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function verifyPinOtpAndReset() {
  const otpInp = document.getElementById('forgot-pin-otp-input');
  const stEl = document.getElementById('forgot-pin-status');
  const otpVal = String(otpInp?.value || '').replace(/\D/g, '').trim();
  if (otpVal.length !== 6) {
    if (stEl) stEl.textContent = 'Masukkan 6 digit kode unik yang dikirim ke email pembelian Anda.';
    showToast('Masukkan 6 digit kode unik.', 'error');
    if (otpInp) otpInp.focus();
    return;
  }

  if (stEl) stEl.textContent = 'Memverifikasi kode unik...';
  try {
    const res = await fetch('/api/pin/verify-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ otp: otpVal })
    });
    const data = await res.json();
    if (!res.ok || !data || !data.ok) {
      const errMsg = data?.error || 'Kode unik salah atau sudah kedaluwarsa.';
      if (stEl) stEl.textContent = errMsg;
      showToast(errMsg, 'error');
      return;
    }

    const defAdmin = String(data.defaultAdminPin || 'admin');
    const defCashier = String(data.defaultCashierPin || '1234');
    applyRecoveredPinDefaults(defAdmin, defCashier);
    if (otpInp) otpInp.value = '';
    if (stEl) {
      stEl.innerHTML = `Berhasil! PIN Admin dikembalikan ke <b class="font-mono">${escapeHtml(defAdmin)}</b> dan PIN Kasir ke <b class="font-mono">${escapeHtml(defCashier)}</b>. Silakan tutup jendela ini dan masuk kembali.`;
    }
    showToast(`PIN berhasil direset (Admin: ${defAdmin}).`);
  } catch (err) {
    if (stEl) stEl.textContent = err?.message || 'Terjadi kesalahan saat memverifikasi kode unik.';
    showToast('Gagal memverifikasi kode unik.', 'error');
  }
}

function toggleUnlockPasswordVisibility() {
  const inp = document.getElementById('unlock-password-input');
  if (!inp) return;
  inp.type = inp.type === 'password' ? 'text' : 'password';
}

function applyRecoveredPinDefaults(defAdmin, defCashier) {
  if (state && state.settings) {
    state.settings.lockPassword = defAdmin;
    state.settings.cashierPin = defCashier;
    try { saveState(); } catch (_) {}
  }
  const setPwdInp = document.getElementById('set-lock-password');
  if (setPwdInp) setPwdInp.value = defAdmin;
  const unlockInp = document.getElementById('unlock-password-input');
  if (unlockInp) {
    unlockInp.value = '';
    unlockInp.focus();
  }
  const unlockErr = document.getElementById('unlock-error');
  if (unlockErr) unlockErr.classList.add('hidden');
  const hintEl = document.getElementById('lock-default-hint');
  if (hintEl) hintEl.classList.remove('hidden');
}

async function resetPinWithLicenseVerification() {
  const verifyInp = document.getElementById('forgot-pin-verify-input');
  const stEl = document.getElementById('forgot-pin-status');
  const rawKey = String(verifyInp?.value || '').trim();
  if (!rawKey) {
    if (stEl) stEl.textContent = 'Masukkan Kode Lisensi perangkat ini terlebih dahulu.';
    showToast('Isi Kode Lisensi terlebih dahulu.', 'error');
    if (verifyInp) verifyInp.focus();
    return;
  }

  if (stEl) stEl.textContent = 'Memverifikasi Kode Lisensi & mereset password/PIN...';

  try {
    const res = await fetch('/api/pin/reset-by-license', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ licenseKey: rawKey })
    });
    const data = await res.json();
    if (!res.ok || !data || !data.ok) {
      const errMsg = data?.error || 'Verifikasi gagal. Pastikan Kode Lisensi sesuai dengan perangkat ini.';
      if (stEl) stEl.textContent = errMsg;
      showToast(errMsg, 'error');
      return;
    }

    const defAdmin = String(data.defaultAdminPin || 'admin');
    const defCashier = String(data.defaultCashierPin || '1234');
    applyRecoveredPinDefaults(defAdmin, defCashier);

    if (stEl) {
      stEl.innerHTML = `Berhasil! Password / PIN Admin dikembalikan ke <b class="font-mono">${escapeHtml(defAdmin)}</b> dan PIN Kasir ke <b class="font-mono">${escapeHtml(defCashier)}</b>. Silakan tutup jendela ini dan masuk kembali.`;
    }
    showToast(`Password / PIN berhasil direset (Admin: ${defAdmin}).`);
  } catch (err) {
    if (stEl) stEl.textContent = err?.message || 'Terjadi kesalahan saat mereset password / PIN.';
    showToast('Gagal mereset password / PIN.', 'error');
  }
}

function closeForgotPinModal() {
  const modal = document.getElementById('forgot-pin-modal');
  if (modal) modal.classList.add('hidden');
  const unlockInp = document.getElementById('unlock-password-input');
  if (unlockInp && !document.getElementById('lock-screen')?.classList.contains('hidden')) {
    unlockInp.focus();
  }
}

async function sendForgotPinRequestToPurchaseEmail() {
  const stEl = document.getElementById('forgot-pin-status');
  if (stEl) stEl.textContent = 'Memproses pengiriman permintaan ke email pembelian...';
  try {
    const res = await fetch('/api/pin/recover-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    const data = await res.json();
    if (!res.ok || !data || !data.ok) {
      const errMsg = data?.error || 'Gagal mengirim permintaan pemulihan PIN.';
      if (stEl) stEl.textContent = errMsg;
      showToast(errMsg, 'error');
      return;
    }
    if (data.sentSmtp) {
      if (stEl) {
        stEl.innerHTML = `Pesan permintaan pemulihan PIN berhasil dikirim langsung ke <b>${escapeHtml(data.purchaseEmail)}</b>.`;
      }
      showToast(`Permintaan pemulihan PIN terkirim ke ${data.purchaseEmail}.`);
      return;
    }
    if (data.mailtoUrl) {
      window.location.href = data.mailtoUrl;
    }
    if (stEl) {
      stEl.innerHTML = `Aplikasi email Anda dibuka dengan tujuan <b>${escapeHtml(data.purchaseEmail)}</b>. Silakan kirim pesan tersebut untuk memulihkan PIN.`;
    }
    showToast(`Pesan pemulihan PIN disiapkan untuk ${data.purchaseEmail}.`);
  } catch (err) {
    if (stEl) stEl.textContent = err?.message || 'Terjadi kesalahan saat memproses permintaan.';
    showToast('Gagal memproses permintaan pemulihan PIN.', 'error');
  }
}

function lockApp() {
  sessionStorage.removeItem('apotek_session_unlocked');
  if (!state.settings.lockPassword) {
    state.settings.lockPassword = 'admin';
  }
  state.settings.lockEnabled = true;
  saveState();
  const hintEl = document.getElementById('lock-default-hint');
  if (hintEl) {
    hintEl.classList.toggle('hidden', getEffectivePassword() !== 'admin');
  }
  document.getElementById('unlock-error').classList.add('hidden');
  document.getElementById('unlock-password-input').value = '';
  document.getElementById('lock-screen').classList.remove('hidden');
  document.getElementById('unlock-password-input').focus();
}

function requestAppFullscreen(enable = true) {
  try {
    fetch('/api/fullscreen', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullscreen: Boolean(enable) })
    }).catch(() => {});
  } catch (_) {}
  try {
    if (enable && !document.fullscreenElement && document.documentElement?.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else if (!enable && document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  } catch (_) {}
}

document.getElementById('unlock-form').addEventListener('submit', async function (e) {
  e.preventDefault();
  const inpEl = document.getElementById('unlock-password-input');
  const errEl = document.getElementById('unlock-error');
  const submitBtn = e.currentTarget ? e.currentTarget.querySelector('button[type="submit"]') : null;
  const entered = String(inpEl?.value || '').trim();
  const adminPin = getEffectivePassword();
  const cashierPin = getEffectiveCashierPin();

  if (entered !== adminPin && !(cashierPin && entered === cashierPin)) {
    if (errEl) {
      errEl.textContent = 'Kata sandi tidak sesuai.';
      errEl.classList.remove('hidden');
    }
    return;
  }

  if (submitBtn) submitBtn.disabled = true;
  try {
    const licStatus = typeof verifyLicenseStatus === 'function'
      ? await verifyLicenseStatus(2500)
      : { ok: true, activated: Boolean(isAppLicenseVerified) };

    if (licStatus && licStatus.ok && licStatus.activated) {
      if (licStatus.hwid) currentMachineHwid = licStatus.hwid;
      updateSettingsLicenseInfo(licStatus);
      applyLicenseGateState(true);
    } else if (licStatus && licStatus.ok && !licStatus.activated) {
      applyLicenseGateState(false);
      showToast('Lisensi belum aktif pada perangkat ini.', 'error');
      return;
    } else if (!isAppLicenseVerified) {
      applyLicenseGateState(false);
      showToast('Tidak dapat memverifikasi status lisensi.', 'error');
      return;
    }
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }

  if (entered === adminPin) {
    sessionStorage.setItem('apotek_session_unlocked', '1');
    sessionStorage.setItem('apotek_session_role', 'admin');
    document.getElementById('lock-screen').classList.add('hidden');
    if (errEl) {
      errEl.textContent = 'Kata sandi tidak sesuai.';
      errEl.classList.add('hidden');
    }
    if (inpEl) inpEl.value = '';
    requestAppFullscreen(true);
    populateServiceStaffDropdown();
    checkBackupReminderBanner();
    showToast('Masuk sebagai Admin.');
  } else if (cashierPin && entered === cashierPin) {
    sessionStorage.setItem('apotek_session_unlocked', '1');
    sessionStorage.setItem('apotek_session_role', 'cashier');
    document.getElementById('lock-screen').classList.add('hidden');
    if (errEl) {
      errEl.textContent = 'Kata sandi tidak sesuai.';
      errEl.classList.add('hidden');
    }
    if (inpEl) inpEl.value = '';
    requestAppFullscreen(true);
    populateServiceStaffDropdown();
    checkBackupReminderBanner();
    switchView('pos');
    showToast('Masuk sebagai Kasir.');
  }
});

const VIEW_TITLES = {
  dashboard: 'Dashboard',
  pos: 'Kasir (POS)',
  inventory: 'Obat & Stok',
  orders: 'Pesanan (SP)',
  suppliers: 'Daftar PBF',
  receiving: 'Penerimaan',
  'stock-card': 'Kartu Stok',
  'stock-opname': 'Stock Opname',
  recaps: 'Rekap Transaksi',
  'prescription-recap': 'Rekap Resep',
  pareto: 'Analisis Data',
  import: 'Import Obat',
  reports: 'Laporan',
  prescription: 'Resep & Racikan',
  returns: 'Retur Obat',
  fefo: 'Batch & FEFO',
  categories: 'Harga Jual',
  expenses: 'Biaya Operasional',
  settings: 'Pengaturan'
};

let isAppLicenseVerified = false;

const NAV_VIEW_TO_GROUP = {
  prescription: 'pelayanan',
  returns: 'pelayanan',
  inventory: 'gudang',
  'stock-card': 'gudang',
  'stock-opname': 'gudang',
  fefo: 'gudang',
  categories: 'gudang',
  import: 'gudang',
  orders: 'pembelian',
  receiving: 'pembelian',
  suppliers: 'pembelian',
  recaps: 'laporan',
  'prescription-recap': 'laporan',
  reports: 'laporan',
  pareto: 'laporan',
  expenses: 'laporan'
};

function toggleNavGroup(groupKey, forceOpen) {
  const box = document.getElementById(`nav-group-${groupKey}`);
  const chev = document.getElementById(`nav-chevron-${groupKey}`);
  if (!box) return;
  const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : box.classList.contains('hidden');
  box.classList.toggle('hidden', !shouldOpen);
  if (chev) {
    chev.classList.toggle('-rotate-90', !shouldOpen);
  }
}

function switchView(viewName) {
  if (!isAppLicenseVerified) {
    if (window.__apotekLicenseCheckDone === true) {
      const gate = document.getElementById('license-gate-screen');
      if (gate) gate.classList.remove('hidden');
    }
    return;
  }
  if (getActiveSessionRole() === 'cashier' && isViewRestrictedForCashier(viewName)) {
    showToast('Menu ini khusus akses Admin.', 'error');
    return;
  }
  activeView = viewName;
  document.querySelectorAll('main > section').forEach(sec => sec.classList.add('hidden'));
  const target = document.getElementById(`view-${viewName}`);
  if (target) target.classList.remove('hidden');

  if (NAV_VIEW_TO_GROUP[viewName]) {
    toggleNavGroup(NAV_VIEW_TO_GROUP[viewName], true);
  }

  document.querySelectorAll('.nav-btn').forEach(btn => {
    const isActive = btn.getAttribute('data-nav') === viewName;
    btn.classList.toggle('bg-brand-50', isActive);
    btn.classList.toggle('dark:bg-brand-950/50', isActive);
    btn.classList.toggle('text-brand-700', isActive);
    btn.classList.toggle('dark:text-brand-300', isActive);
    btn.classList.toggle('font-semibold', isActive);
  });

  document.documentElement.classList.toggle('pos-hide-page-scrollbar', viewName === 'pos');
  if (viewName === 'pos') {
    try { if (typeof renderPosCatalog === 'function') renderPosCatalog(); } catch (_) {}
    try { if (typeof renderCart === 'function') renderCart(); } catch (_) {}
    try { if (typeof updatePosTodayTxBadge === 'function') updatePosTodayTxBadge(); } catch (_) {}
  } else if (viewName === 'inventory') {
    try { if (typeof renderInventoryTable === 'function') renderInventoryTable(); } catch (_) {}
  } else if (viewName === 'stock-card') {
    try { if (typeof renderStockCard === 'function') renderStockCard(); } catch (_) {}
  }
  document.getElementById('topbar-title').textContent = VIEW_TITLES[viewName] || 'Dashboard';
  toggleMobileSidebar(false);
  syncNavBadgesAndDropdowns();
  if (viewName === 'stock-card') {
    const scSearch = document.getElementById('sc-medicine-search');
    const scSel = document.getElementById('sc-medicine-select');
    if (scSearch) scSearch.value = '';
    if (scSel) scSel.value = '';
    renderSingleView('stock-card');
    if (target) target.dataset.renderedOnce = '1';
  } else if (viewName === 'dashboard' || _dirtyViews.has(viewName) || !target || target.dataset.renderedOnce !== '1') {
    renderSingleView(viewName);
    if (target) target.dataset.renderedOnce = '1';
  }
}

const _dirtyViews = new Set();
let _badgesAndDropdownsDirty = true;

const KNOWN_VIEW_KEYS = [
  'dashboard', 'pos', 'inventory', 'orders', 'suppliers', 'receiving',
  'stock-card', 'stock-opname', 'recaps', 'prescription-recap', 'pareto',
  'import', 'reports', 'prescription', 'returns', 'fefo', 'categories', 'settings'
];

function markAllViewsDirty(exceptView = null) {
  _badgesAndDropdownsDirty = true;
  const keys = (typeof VIEW_TITLES === 'object' && VIEW_TITLES) ? Object.keys(VIEW_TITLES) : KNOWN_VIEW_KEYS;
  for (const v of keys) {
    if (!exceptView || v !== exceptView) {
      _dirtyViews.add(v);
    }
  }
}

function syncNavBadgesAndDropdowns() {
  if (!_badgesAndDropdownsDirty || typeof state !== 'object' || !state) return;
  const pendingSpCount = (state.purchaseOrders || []).filter(sp => sp.status !== 'Selesai Diterima' && sp.status !== 'Dibatalkan').length;
  const pbfBadge = document.getElementById('nav-pbf-badge');
  if (pbfBadge) pbfBadge.textContent = String((state.suppliers || []).length);
  const spBadge = document.getElementById('nav-sp-badge');
  if (spBadge) spBadge.textContent = String(pendingSpCount);
  if (typeof populateCategoryDropdowns === 'function') populateCategoryDropdowns();
  _badgesAndDropdownsDirty = false;
}

function renderSingleView(viewName) {
  switch (viewName) {
    case 'dashboard':
      if (typeof renderDashboard === 'function') renderDashboard();
      break;
    case 'pos':
      if (typeof updatePosTodayTxBadge === 'function') updatePosTodayTxBadge();
      if (typeof populateServiceStaffDropdown === 'function') populateServiceStaffDropdown();
      if (typeof renderPosCatalog === 'function') renderPosCatalog();
      if (typeof renderCart === 'function') renderCart();
      break;
    case 'inventory':
      if (typeof renderInventoryTable === 'function') renderInventoryTable();
      break;
    case 'orders':
      if (typeof renderPurchaseOrdersView === 'function') renderPurchaseOrdersView();
      break;
    case 'suppliers':
      if (typeof renderSuppliersView === 'function') renderSuppliersView();
      break;
    case 'receiving':
      if (typeof renderReceivingView === 'function') renderReceivingView();
      break;
    case 'stock-card':
      if (typeof renderStockCard === 'function') renderStockCard();
      break;
    case 'stock-opname':
      if (typeof ensureSoSessionInitialized === 'function') ensureSoSessionInitialized();
      if (typeof renderStockOpnameTable === 'function') renderStockOpnameTable();
      break;
    case 'recaps':
      if (typeof renderRecapsView === 'function') renderRecapsView();
      break;
    case 'prescription-recap':
      if (typeof renderPrescriptionRecapView === 'function') renderPrescriptionRecapView();
      break;
    case 'pareto':
      if (typeof renderParetoAndMinMax === 'function') renderParetoAndMinMax();
      break;
    case 'reports':
      if (typeof renderActiveReport === 'function') renderActiveReport();
      break;
    case 'categories':
      if (typeof renderCategoriesTable === 'function') renderCategoriesTable();
      break;
    case 'prescription':
      if (typeof renderPrescriptionView === 'function') renderPrescriptionView();
      break;
    case 'returns':
      if (typeof renderReturnsView === 'function') renderReturnsView();
      break;
    case 'expenses':
      if (typeof renderExpensesView === 'function') renderExpensesView();
      break;
    case 'fefo':
      if (typeof renderFefoView === 'function') renderFefoView();
      break;
    case 'settings':
      if (typeof populateSettingsForm === 'function') populateSettingsForm();
      break;
    default:
      break;
  }
  _dirtyViews.delete(viewName);
}

function refreshAllViews(forceAll = false) {
  _badgesAndDropdownsDirty = true;
  syncNavBadgesAndDropdowns();

  if (!forceAll && activeView) {
    markAllViewsDirty(activeView);
    renderSingleView(activeView);
    return;
  }

  renderSuppliersView();
  renderDashboard();
  renderPosCatalog();
  renderCart();
  renderInventoryTable();
  renderPurchaseOrdersView();
  renderReceivingView();
  renderStockCard();
  ensureSoSessionInitialized();
  renderStockOpnameTable();
  renderRecapsView();
  renderPrescriptionRecapView();
  renderParetoAndMinMax();
  renderActiveReport();
  renderCategoriesTable();
  renderPrescriptionView();
  renderReturnsView();
  renderExpensesView();
  renderFefoView();
  populateSettingsForm();
  _dirtyViews.clear();
}

/**
 * =========================================================================
 * STOCK STATUS & HELPERS
 * =========================================================================
 */
function isExpiringSoon(expiryDateStr) {
  if (!expiryDateStr) return false;
  const diffDays = (new Date(expiryDateStr + 'T00:00:00') - new Date(getTodayISO() + 'T00:00:00')) / 86400000;
  return diffDays <= 90;
}

function getStockStatus(med) {
  const stock = Number(med.stock) || 0;
  const mm = getEffectiveMinMax(med);
  const minStock = mm.minStock;
  if (stock <= 0) return { label: 'Habis', badgeClass: 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300' };
  if (isExpiringSoon(med.expiryDate)) return { label: 'Mendekati ED', badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300' };
  if (minStock > 0 && stock <= minStock) return { label: 'Menipis', badgeClass: 'bg-orange-100 text-orange-800 dark:bg-orange-950/70 dark:text-orange-300' };
  if (!mm.isComplete && minStock === 0) return { label: 'Data Kurang', badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300' };
  return { label: 'Aman', badgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300' };
}

function applyPriceRoundingWithOptions(rawVal, stepOverride, modeOverride) {
  const num = Math.max(0, Number(rawVal) || 0);
  const step = Math.max(0, Number(stepOverride ?? state?.settings?.priceRoundingStep) || 0);
  const rMode = String(modeOverride ?? state?.settings?.priceRoundingMode ?? 'ceil');
  if (!step) return Math.round(num);
  if (rMode === 'round') {
    return Math.round(num / step) * step;
  }
  return Math.ceil(num / step) * step;
}

function applyPriceRounding(rawVal) {
  return applyPriceRoundingWithOptions(rawVal, state?.settings?.priceRoundingStep, state?.settings?.priceRoundingMode);
}

function getStaffOptionsList() {
  const list = [];
  const addName = (n) => {
    const clean = String(n || '').trim();
    if (clean && !list.some(x => x.toLowerCase() === clean.toLowerCase())) {
      list.push(clean);
    }
  };
  addName(state?.settings?.apotekerName);
  const ttkArr = Array.isArray(state?.settings?.ttkStaff) ? state.settings.ttkStaff : [];
  ttkArr.forEach(addName);
  if (!list.length) addName('Petugas Apotek');
  return list;
}

function populateServiceStaffDropdown() {
  const sel = document.getElementById('pos-service-staff');
  if (!sel) return;
  const prev = sel.value;
  const staffList = getStaffOptionsList();
  const activeRole = getActiveSessionRole();
  const defaultStaff = prev || (activeRole === 'cashier' && state?.settings?.ttkStaff?.[0] ? state.settings.ttkStaff[0] : staffList[0] || '');
  sel.innerHTML = staffList.map(st => `<option value="${escapeHtml(st)}">${escapeHtml(st)}</option>`).join('');
  if (defaultStaff && staffList.includes(defaultStaff)) {
    sel.value = defaultStaff;
  } else if (staffList.length) {
    sel.value = staffList[0];
  }
}

let backupReminderDismissed = false;
function dismissBackupReminder() {
  backupReminderDismissed = true;
  const el = document.getElementById('backup-reminder-alert');
  if (el) el.classList.add('hidden');
}

function checkBackupReminderBanner() {
  const el = document.getElementById('backup-reminder-alert');
  const msgEl = document.getElementById('backup-reminder-msg');
  if (!el || !msgEl) return;
  if (!isAppLicenseVerified || backupReminderDismissed) {
    el.classList.add('hidden');
    return;
  }
  const intervalDays = Number(state?.settings?.backupReminderDays ?? 7);
  if (!intervalDays || intervalDays <= 0) {
    el.classList.add('hidden');
    return;
  }
  const lastStr = String(state?.settings?.lastBackupAt || '').trim();
  let daysSince = intervalDays + 1;
  if (lastStr) {
    const lastMs = new Date(lastStr).getTime();
    if (!Number.isNaN(lastMs)) {
      daysSince = (Date.now() - lastMs) / 86400000;
    }
  }
  if (daysSince >= intervalDays) {
    msgEl.textContent = lastStr
      ? `Pengingat Backup Rutin: Terakhir backup ${lastStr.slice(0, 10)} (${Math.floor(daysSince)} hari lalu). Lakukan backup .db secara berkala.`
      : 'Pengingat Backup Rutin: Belum ada catatan backup database (.db). Lakukan backup .db secara berkala.';
    el.classList.remove('hidden');
  } else {
    el.classList.add('hidden');
  }
}

function getCategoryMarkup(catName) {
  const found = state.categories.find(c => c.name.toLowerCase() === String(catName || '').toLowerCase());
  return found ? Number(found.markup ?? found.markupPct) || 0 : 25;
}

function getActivePpnPct() {
  return Math.max(0, Number(state?.settings?.ppnPct) || 0);
}

// Rumus: (Harga Beli + PPN %) + Markup %
function computeStandardSellPrice(buyPrice, catName) {
  const baseBuy = Math.max(0, Number(buyPrice) || 0);
  const ppnPct = getActivePpnPct();
  const markupPct = getCategoryMarkup(catName);
  const afterPpn = baseBuy * (1 + ppnPct / 100);
  const rawSell = afterPpn * (1 + markupPct / 100);
  return applyPriceRounding(rawSell);
}

function recordSellPriceHistory(med, oldBuyPrice, newBuyPrice, oldSellPrice, newSellPrice, sourceLabel) {
  if (!med) return;
  const oSell = Math.round(Number(oldSellPrice) || 0);
  const nSell = Math.round(Number(newSellPrice) || 0);
  if (oSell === nSell) return;
  if (!Array.isArray(state.priceHistory)) state.priceHistory = [];
  const now = new Date();
  const pad = n => String(n).padStart(2, '0');
  const ts = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  const staffName = (typeof getActiveSessionStaffName === 'function' ? getActiveSessionStaffName() : '') || state?.settings?.apotekerName || 'Admin';
  state.priceHistory.unshift({
    id: 'ph-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    timestamp: ts,
    date: ts.slice(0, 10),
    medicineId: med.id || '',
    sku: med.sku || '-',
    medicineName: med.name || '-',
    category: med.category || '-',
    oldBuyPrice: Math.round(Number(oldBuyPrice) || 0),
    newBuyPrice: Math.round(Number(newBuyPrice) || 0),
    oldSellPrice: oSell,
    newSellPrice: nSell,
    diff: nSell - oSell,
    ppnPct: getActivePpnPct(),
    markupPct: getCategoryMarkup(med.category),
    source: sourceLabel || 'Perubahan Harga',
    staff: staffName
  });
  if (state.priceHistory.length > 5000) {
    state.priceHistory.length = 5000;
  }
}

function populateCategoryDropdowns() {
  const optionsHtml = state.categories.map(c => `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)}</option>`).join('');
  const medCat = document.getElementById('med-category');
  if (medCat) medCat.innerHTML = optionsHtml;

  const filterHtml = `<option value="">Semua Golongan</option>` + optionsHtml;
  ['pos-category-filter', 'inv-category-filter'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      const prev = el.value;
      el.innerHTML = filterHtml;
      el.value = prev;
    }
  });
}

/**
 * =========================================================================
 * DASHBOARD RENDERER
 * =========================================================================
 */
function getNormalizedReturnType(ret) {
  return String(ret?.type || ret?.returnType || ret?.jenisRetur || 'Retur Penjualan').trim() || 'Retur Penjualan';
}

function getReturnsByType(typeName, filterFn) {
  const target = String(typeName || 'Retur Penjualan').trim();
  const list = Array.isArray(state?.returns) ? state.returns : [];
  return list.filter(ret => {
    if (!ret || getNormalizedReturnType(ret) !== target) return false;
    if (typeof filterFn === 'function' && !filterFn(ret)) return false;
    return true;
  });
}

function getSalesReturnHpp(ret) {
  if (!ret || getNormalizedReturnType(ret) !== 'Retur Penjualan') return 0;
  const baseQty = Math.max(0, Number(ret.qty) || 0);
  if (baseQty <= 0) return 0;
  const med = (state.medicines || []).find(m =>
    (ret.medicineId && String(m.id) === String(ret.medicineId)) ||
    (ret.sku && String(m.sku || '').toLowerCase() === String(ret.sku || '').toLowerCase()) ||
    (ret.medicineName && String(m.name || '').trim().toLowerCase() === String(ret.medicineName || '').trim().toLowerCase())
  );
  const unitBuy = Number(ret.buyPrice) || Number(med?.buyPrice) || 0;
  return baseQty * unitBuy;
}

function getSalesReturnsSummary(filterFn) {
  const rows = getReturnsByType('Retur Penjualan', filterFn);
  let totalValue = 0;
  let totalHpp = 0;
  rows.forEach(ret => {
    totalValue += Math.max(0, Number(ret.totalValue ?? ret.value) || 0);
    totalHpp += getSalesReturnHpp(ret);
  });
  return { count: rows.length, totalValue, totalHpp, rows };
}

function getPurchaseReturnsSummary(filterFn) {
  const rows = getReturnsByType('Retur Pembelian', filterFn);
  let totalValue = 0;
  let totalQty = 0;
  rows.forEach(ret => {
    totalValue += Math.max(0, Number(ret.totalValue ?? ret.value) || 0);
    totalQty += Math.max(0, Number(ret.qty) || 0);
  });
  return { count: rows.length, totalValue, totalQty, rows };
}

function formatReturnQtyLabel(ret) {
  const rawQty = Number(ret?.sourceQty);
  const srcUnit = String(ret?.sourceUnit || '').trim();
  const baseQty = Number(ret?.qty) || 0;
  const sellUnit = String(ret?.sellUnit || '').trim();
  if (srcUnit && Number.isFinite(rawQty) && rawQty > 0 && sellUnit && srcUnit.toLowerCase() !== sellUnit.toLowerCase()) {
    return `${rawQty.toLocaleString('id-ID')} ${srcUnit} (${baseQty.toLocaleString('id-ID')} ${sellUnit})`;
  }
  const unit = srcUnit || sellUnit || 'unit';
  const qtyShow = (Number.isFinite(rawQty) && rawQty > 0 && srcUnit) ? rawQty : baseQty;
  return `${qtyShow.toLocaleString('id-ID')} ${unit}`;
}

function setRecapSummaryGridCols(cardsEl, cols) {
  if (!cardsEl) return;
  cardsEl.className = cols === 5
    ? 'grid grid-cols-2 lg:grid-cols-5 gap-2.5'
    : 'grid grid-cols-1 sm:grid-cols-3 gap-2.5';
}

function setReportSummaryGridCols(cardsEl, cols) {
  if (!cardsEl) return;
  cardsEl.className = cols === 5
    ? 'grid grid-cols-2 lg:grid-cols-5 gap-2.5'
    : 'grid grid-cols-2 lg:grid-cols-4 gap-2.5';
}

function buildRecapSummaryFootHtml(colSpan, rowsLabel, grossVal, retLabel, retCount, retVal, netLabel, netVal) {
  const retText = retVal > 0 ? `-${formatRupiah(retVal)}` : formatRupiah(0);
  const retSub = retCount > 0 ? ` (${retCount.toLocaleString('id-ID')} retur)` : '';
  return `
    <tr>
      <td colspan="${colSpan}" class="py-2.5 px-3">
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
          <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-slate-600 dark:text-slate-300">
            <span>${rowsLabel}: <strong class="text-slate-900 dark:text-white">${formatRupiah(grossVal)}</strong></span>
            <span class="text-slate-400">−</span>
            <span>${retLabel}${retSub}: <strong class="${retVal > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-200'}">${retText}</strong></span>
            <span class="text-slate-400">=</span>
            <span>${netLabel}: <strong class="text-emerald-600 dark:text-emerald-400">${formatRupiah(netVal)}</strong></span>
          </div>
          ${retVal > 0 ? `<span class="text-[11px] font-medium text-rose-600 dark:text-rose-400">Rincian retur tampil di bawah tabel</span>` : ''}
        </div>
      </td>
    </tr>
  `;
}

function renderRecapReturnsPanel(retType, rows, grossVal, retVal, netVal) {
  const panel = document.getElementById('recap-returns-panel');
  if (!panel) return;
  if (!Array.isArray(rows) || !rows.length) {
    panel.classList.add('hidden');
    panel.innerHTML = '';
    return;
  }
  const isSales = retType === 'Retur Penjualan';
  const label = isSales ? 'Retur Penjualan' : 'Retur Pembelian';
  const netLabel = isSales ? 'Omset Bersih' : 'Nilai Beli Bersih';
  const bodyHtml = rows.map(r => {
    const val = Math.max(0, Number(r.totalValue ?? r.value) || 0);
    const dt = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(r.date) : (r.date || '-');
    return `
      <tr>
        <td class="py-1.5 px-3 text-xs tabular-nums text-center">${escapeHtml(dt)}</td>
        <td class="py-1.5 px-3 font-mono text-xs font-semibold text-center">${escapeHtml(r.id || r.returnNo || '-')}</td>
        <td class="py-1.5 px-3 font-mono text-xs text-center">${escapeHtml(r.refNo || '-')}</td>
        <td class="py-1.5 px-3 font-semibold text-left">${escapeHtml(r.medicineName || '-')}</td>
        <td class="py-1.5 px-3 text-xs tabular-nums text-center">${escapeHtml(formatReturnQtyLabel(r))}</td>
        <td class="py-1.5 px-3 text-xs text-slate-500 dark:text-slate-400 text-left">${escapeHtml(r.reason || '-')}</td>
        <td class="py-1.5 px-3 font-bold tabular-nums text-rose-600 dark:text-rose-400 text-right">-${formatRupiah(val)}</td>
      </tr>
    `;
  }).join('');
  panel.innerHTML = `
    <div class="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20 overflow-hidden">
      <div class="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-rose-200/80 dark:border-rose-900/50 bg-rose-50/80 dark:bg-rose-950/40">
        <div class="flex items-center gap-2">
          <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300">${rows.length.toLocaleString('id-ID')} Retur</span>
          <h3 class="text-xs font-bold text-rose-800 dark:text-rose-200">Rincian ${label} pada Periode Ini</h3>
        </div>
        <div class="text-[11px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
          Kotor: <span class="font-bold text-slate-800 dark:text-slate-100">${formatRupiah(grossVal)}</span>
          − Retur: <span class="font-bold text-rose-600 dark:text-rose-400">${formatRupiah(retVal)}</span>
          = ${netLabel}: <span class="font-bold text-emerald-600 dark:text-emerald-400">${formatRupiah(netVal)}</span>
        </div>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead class="bg-white/70 dark:bg-slate-900/50 border-b border-rose-200/70 dark:border-rose-900/40 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            <tr>
              <th class="py-1.5 px-3 text-center">Tanggal</th>
              <th class="py-1.5 px-3 text-center">No. Retur</th>
              <th class="py-1.5 px-3 text-center">Referensi</th>
              <th class="py-1.5 px-3 text-left">Obat</th>
              <th class="py-1.5 px-3 text-center">Qty</th>
              <th class="py-1.5 px-3 text-left">Alasan</th>
              <th class="py-1.5 px-3 text-right">Nilai Retur</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-rose-100 dark:divide-rose-900/30 text-xs">${bodyHtml}</tbody>
        </table>
      </div>
    </div>
  `;
  panel.classList.remove('hidden');
}

function clearRecapExtraPanels() {
  const footEl = document.getElementById('recap-table-foot');
  if (footEl) footEl.innerHTML = '';
  const panel = document.getElementById('recap-returns-panel');
  if (panel) {
    panel.classList.add('hidden');
    panel.innerHTML = '';
  }
}

function normalizeIsoDateForDash(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const dmy = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
  return s.slice(0, 10);
}

function parseCurrencyNum(val) {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const s = String(val ?? '').trim();
  if (!s) return 0;
  const cleaned = s.replace(/[^0-9.-]+/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function resolveTxTotalAmount(t) {
  if (!t || typeof t !== 'object') return 0;
  const numDirect = Number(t.total ?? t.grandTotal ?? t.amount);
  if (Number.isFinite(numDirect) && numDirect > 0) return numDirect;
  const parsedDirect = parseCurrencyNum(t.total ?? t.grandTotal ?? t.amount ?? 0);
  if (parsedDirect > 0) return parsedDirect;
  if (Array.isArray(t.items) && t.items.length) {
    const itemsSum = t.items.reduce((acc, it) => {
      const numSub = Number(it?.subtotal);
      if (Number.isFinite(numSub) && numSub > 0) return acc + numSub;
      const lineSub = parseCurrencyNum(it?.subtotal);
      if (lineSub > 0) return acc + lineSub;
      const q = Number(it?.qty) || 0;
      const p = Number(it?.sellPrice ?? it?.price) || parseCurrencyNum(it?.sellPrice ?? it?.price ?? 0);
      return acc + (q * p);
    }, 0);
    const rxFee = Number(t.rxFee) || parseCurrencyNum(t.rxFee || 0);
    const disc = Number(t.discount) || parseCurrencyNum(t.discount || 0);
    return Math.max(0, itemsSum + rxFee - disc);
  }
  return 0;
}

function resolveTxHppAmount(t) {
  if (!t || typeof t !== 'object') return 0;
  const numDirect = Number(t.hppTotal ?? t.hpp);
  if (Number.isFinite(numDirect) && numDirect > 0) return numDirect;
  const parsedDirect = parseCurrencyNum(t.hppTotal ?? t.hpp ?? 0);
  if (parsedDirect > 0) return parsedDirect;
  if (Array.isArray(t.items) && t.items.length) {
    return t.items.reduce((acc, it) => {
      if (it?.isServiceFee) return acc;
      const q = Number(it?.qty) || 0;
      const bp = Number(it?.buyPrice) || parseCurrencyNum(it?.buyPrice ?? 0);
      return acc + (q * bp);
    }, 0);
  }
  return 0;
}

let _dashKpiCache = null;
function renderDashboard() {
  const today = getTodayISO();
  const thisMonth = today.slice(0, 7);
  const txArr = Array.isArray(state?.transactions) ? state.transactions : [];
  const medArr = Array.isArray(state?.medicines) ? state.medicines : [];
  const dateLbl = document.getElementById('dash-date-label');
  if (dateLbl) dateLbl.textContent = formatDateDDMMYYYY(today);

  const todayTx = txArr.filter(t => normalizeIsoDateForDash(t?.date || t?.timestamp) === today);
  const monthTx = txArr.filter(t => normalizeIsoDateForDash(t?.date || t?.timestamp).startsWith(thisMonth));

  // Hitung omset & HPP per hari/periode sama persis seperti Laporan Omset (Harian / Bulanan / Tahunan)
  const dailyMap = new Map();
  monthTx.forEach(t => {
    const d = normalizeIsoDateForDash(t?.date || t?.timestamp);
    if (!d) return;
    if (!dailyMap.has(d)) dailyMap.set(d, { omset: 0, hpp: 0 });
    const g = dailyMap.get(d);
    g.omset += resolveTxTotalAmount(t);
    g.hpp += resolveTxHppAmount(t);
  });

  const retList = Array.isArray(state?.returns) ? state.returns : [];
  retList.forEach(ret => {
    if (!ret || (ret.type || 'Retur Penjualan') !== 'Retur Penjualan') return;
    const d = normalizeIsoDateForDash(ret?.date);
    if (!d || !d.startsWith(thisMonth)) return;
    if (!dailyMap.has(d)) dailyMap.set(d, { omset: 0, hpp: 0 });
    const g = dailyMap.get(d);
    const rawRetVal = Number(ret?.value);
    const retVal = Number.isFinite(rawRetVal) ? rawRetVal : parseCurrencyNum(ret?.value);
    const rawRetHpp = Number(getSalesReturnHpp(ret));
    const retHpp = Number.isFinite(rawRetHpp) ? rawRetHpp : 0;
    const nextOmset = g.omset - (Number.isFinite(retVal) ? retVal : 0);
    const nextHpp = g.hpp - (Number.isFinite(retHpp) ? retHpp : 0);
    g.omset = Number.isFinite(nextOmset) ? Math.max(0, nextOmset) : g.omset;
    g.hpp = Number.isFinite(nextHpp) ? Math.max(0, nextHpp) : g.hpp;
  });

  const todayDayEntry = dailyMap.get(today) || { omset: 0, hpp: 0 };
  const omsetTodayRaw = Number(todayDayEntry.omset);
  const omsetToday = Number.isFinite(omsetTodayRaw) ? Math.max(0, omsetTodayRaw) : 0;
  let omsetMonth = 0;
  let hppMonth = 0;
  dailyMap.forEach(g => {
    const go = Number(g.omset);
    const gh = Number(g.hpp);
    if (Number.isFinite(go)) omsetMonth += Math.max(0, go);
    if (Number.isFinite(gh)) hppMonth += Math.max(0, gh);
  });
  const getMedEarliestExpiry = (m) => {
    if (!m) return '';
    if (Array.isArray(m.batches) && m.batches.length) {
      const activeDates = m.batches
        .filter(b => (Number(b?.qty) || 0) > 0 && b?.expiryDate)
        .map(b => String(b.expiryDate).trim())
        .filter(Boolean)
        .sort();
      if (activeDates.length) return activeDates[0];
    }
    return String(m.expiryDate || '').trim();
  };
  const stockValueHpp = medArr.reduce((sum, m) => sum + ((Number(m?.stock) || 0) * parseCurrencyNum(m?.buyPrice)), 0);
  const lowOrEmptyCount = medArr.filter(m => { const st = Number(m?.stock) || 0; const mm = getEffectiveMinMax(m); return st <= 0 || (mm.minStock > 0 && st <= mm.minStock); }).length;
  const expSoonCount = medArr.filter(m => (Number(m?.stock) || 0) > 0 && isExpiringSoon(getMedEarliestExpiry(m))).length;

  const rcvListDash = Array.isArray(state?.receivings) ? state.receivings : [];
  let apUnpaidTotal = 0;
  let apUrgentCount = 0;
  const dueThresholdIso = typeof getDaysFromNowISO === 'function' ? getDaysFromNowISO(7) : today;
  rcvListDash.forEach(r => {
    const pStatus = String(r?.paymentStatus || 'Lunas');
    if (pStatus !== 'Tempo') return;
    const amt = Math.max(0, Number(r?.totalPurchaseValue) || 0);
    apUnpaidTotal += amt;
    const dDate = String(r?.dueDate || '').trim().slice(0, 10);
    if (!dDate || dDate <= dueThresholdIso) {
      apUrgentCount += 1;
    }
  });
  const kpiApEl = document.getElementById('kpi-ap-unpaid');
  const kpiApInfoEl = document.getElementById('kpi-ap-due-info');
  if (kpiApEl) kpiApEl.textContent = formatRupiah(apUnpaidTotal);
  if (kpiApInfoEl) {
    kpiApInfoEl.textContent = apUrgentCount > 0
      ? `${apUrgentCount} faktur jatuh tempo / <=7 hari`
      : 'Tidak ada jatuh tempo mendesak';
  }

  _dashKpiCache = {
    key: `${today}|${txArr.length}|${medArr.length}`,
    omsetToday,
    todayTxCount: todayTx.length,
    omsetMonth,
    hppMonth,
    stockValueHpp,
    lowOrEmptyCount,
    expSoonCount
  };
  const elToday = document.getElementById('kpi-omset-today');
  const elTxToday = document.getElementById('kpi-tx-today');
  const elMonth = document.getElementById('kpi-omset-month');
  const elMargin = document.getElementById('kpi-margin-month');
  const elStock = document.getElementById('kpi-stock-value');
  const elSku = document.getElementById('kpi-total-sku');
  const elLow = document.getElementById('kpi-low-stock');
  const elExp = document.getElementById('kpi-exp-soon');
  if (elToday) elToday.textContent = formatRupiah(omsetToday);
  if (elTxToday) elTxToday.textContent = `${todayTx.length} transaksi`;
  if (elMonth) elMonth.textContent = formatRupiah(omsetMonth);
  if (elMargin) elMargin.textContent = `Laba: ${formatRupiah(omsetMonth - hppMonth)}`;
  if (elStock) elStock.textContent = formatRupiah(stockValueHpp);
  if (elSku) elSku.textContent = `${medArr.length} obat`;
  if (elLow) elLow.textContent = String(lowOrEmptyCount);
  if (elExp) elExp.textContent = `${expSoonCount} dekat ED`;

  // Sinkronkan langsung dari endpoint SQLite /api/dashboard/kpi sebagai sumber kebenaran server
  try {
    fetch('/api/dashboard/kpi?today=' + encodeURIComponent(today), { cache: 'no-store' })
      .then(r => (r && r.ok) ? r.json() : null)
      .then(kpi => {
        if (!kpi || !kpi.ok) return;
        if (window.ApotekSQLite && typeof window.ApotekSQLite.getStatus === 'function' && window.ApotekSQLite.getStatus().hasPending) return;
        const srvOmsetToday = Number(kpi.omsetToday);
        const srvTxToday = Number(kpi.todayTxCount);
        const srvOmsetMonth = Number(kpi.omsetMonth);
        const srvLabaMonth = Number(kpi.labaMonth);
        const curElToday = document.getElementById('kpi-omset-today');
        const curElTxToday = document.getElementById('kpi-tx-today');
        const curElMonth = document.getElementById('kpi-omset-month');
        const curElMargin = document.getElementById('kpi-margin-month');
        if (curElToday && Number.isFinite(srvOmsetToday) && (srvOmsetToday > 0 || omsetToday === 0)) {
          curElToday.textContent = formatRupiah(srvOmsetToday);
        }
        if (curElTxToday && Number.isFinite(srvTxToday) && (srvTxToday > 0 || todayTx.length === 0)) {
          curElTxToday.textContent = `${srvTxToday} transaksi`;
        }
        if (curElMonth && Number.isFinite(srvOmsetMonth) && (srvOmsetMonth > 0 || omsetMonth === 0)) {
          curElMonth.textContent = formatRupiah(srvOmsetMonth);
        }
        if (curElMargin && Number.isFinite(srvLabaMonth) && (srvOmsetMonth > 0 || omsetMonth === 0)) {
          curElMargin.textContent = `Laba: ${formatRupiah(srvLabaMonth)}`;
        }
      })
      .catch(() => {});
  } catch (_) {}

  const alerts = state.medicines.filter(m => {
    const lbl = getStockStatus(m).label;
    return lbl !== 'Aman' && lbl !== 'Data Kurang';
  });
  const alertsTbody = document.getElementById('dashboard-alerts-tbody');
  if (!alerts.length) {
    alertsTbody.innerHTML = `<tr><td colspan="4" class="py-5 text-center text-xs text-slate-400">Stok aman.</td></tr>`;
  } else {
    alertsTbody.innerHTML = alerts.slice(0, 5).map(m => {
      const st = getStockStatus(m);
      const dispEd = getMedEarliestExpiry(m) || m.expiryDate;
      return `
        <tr>
          <td class="py-2 pr-2 font-semibold text-left col-med-name">${escapeHtml(m.name)}</td>
          <td class="py-2 px-2 tabular-nums font-bold text-center">${Number(m.stock) || 0}</td>
          <td class="py-2 px-2 text-xs tabular-nums text-center">${escapeHtml(formatDateDDMMYYYY(dispEd))}</td>
          <td class="py-2 pl-2 text-center"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold ${st.badgeClass}">${st.label}</span></td>
        </tr>
      `;
    }).join('');
  }

  const sortedTx = [...state.transactions].sort((a, b) => String(b.timestamp || b.date).localeCompare(String(a.timestamp || a.date)));
  const txTbody = document.getElementById('dashboard-tx-tbody');
  if (!sortedTx.length) {
    txTbody.innerHTML = `<tr><td colspan="4" class="py-5 text-center text-xs text-slate-400">Belum ada transaksi.</td></tr>`;
  } else {
    txTbody.innerHTML = sortedTx.slice(0, 5).map(t => `
      <tr>
        <td class="py-2 pr-2 font-mono text-xs font-semibold text-center">${escapeHtml(t.id)}</td>
        <td class="py-2 px-2 font-medium text-center">${escapeHtml(t.customer || 'Umum')}</td>
        <td class="py-2 px-2 font-bold tabular-nums text-center">${formatRupiah(t.total)}</td>
        <td class="py-2 pl-2 text-center">${iconActionBtn('Struk', 'text-sky-600', `openReceiptModal('${escapeHtml(t.id)}')`, ICON_RECEIPT)}</td>
      </tr>
    `).join('');
  }
}

/**
 * =========================================================================
 * POS (KASIR), DIRECT CART QTY EDIT & RECEIPT MODAL
 * =========================================================================
 */

function focusPosSearchInput(selectAll = false) {
  if (activeView !== 'pos') return;
  const inp = document.getElementById('pos-search-input');
  if (!inp) return;
  try {
    inp.focus();
    if (selectAll && inp.value) inp.select();
  } catch (_) {}
}

function syncPosSearchClearButton() {
  const inp = document.getElementById('pos-search-input');
  const btn = document.getElementById('pos-search-clear-btn');
  if (!inp || !btn) return;
  btn.classList.toggle('hidden', !String(inp.value || '').trim());
}

function clearPosSearchAndFocus() {
  const inp = document.getElementById('pos-search-input');
  if (inp) inp.value = '';
  syncPosSearchClearButton();
  renderPosCatalog();
  focusPosSearchInput(false);
}

function onPosSearchInput() {
  syncPosSearchClearButton();
  renderPosCatalog();
}

function handlePosSearchKeydown(event) {
  if (!event) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    clearPosSearchAndFocus();
    return;
  }
  if (event.key !== 'Enter') return;

  const inp = document.getElementById('pos-search-input');
  const rawQuery = String(inp?.value || '').trim();
  if (!rawQuery) return;

  event.preventDefault();
  const qLower = rawQuery.toLowerCase();
  const cat = document.getElementById('pos-category-filter')?.value || '';

  const pool = (state.medicines || []).filter(m => !cat || m.category === cat);
  const exactMatches = pool.filter(m =>
    String(m.sku || '').trim().toLowerCase() === qLower ||
    String(m.name || '').trim().toLowerCase() === qLower
  );
  const partialMatches = pool.filter(m =>
    String(m.name || '').toLowerCase().includes(qLower) ||
    String(m.sku || '').toLowerCase().includes(qLower) ||
    String(m.category || '').toLowerCase().includes(qLower)
  );

  const candidate = exactMatches[0] || (partialMatches.length === 1 ? partialMatches[0] : null);
  if (candidate) {
    if ((Number(candidate.stock) || 0) <= 0) {
      showToast(`Stok ${candidate.name} habis.`, 'error');
      if (inp) inp.select();
      return;
    }
    addToCart(candidate.id);
    showToast(`Ditambahkan: ${candidate.name}`);
    if (inp) {
      inp.value = '';
      syncPosSearchClearButton();
      renderPosCatalog();
      inp.focus();
    }
  } else if (partialMatches.length > 1) {
    renderPosCatalog();
    showToast(`Ditemukan ${partialMatches.length} obat, pilih item atau ketik SKU lengkap.`);
  } else {
    renderPosCatalog();
    showToast(`Obat / SKU "${rawQuery}" tidak ditemukan.`, 'error');
    if (inp) inp.select();
  }
}

document.addEventListener('keydown', function (ev) {
  if (!ev || ev.defaultPrevented) return;
  if (ev.key === 'F2') {
    ev.preventDefault();
    if (activeView !== 'pos' && typeof switchView === 'function') {
      switchView('pos');
    }
    setTimeout(() => focusPosSearchInput(true), 20);
  }
});

function renderPosCatalog() {
  const q = (document.getElementById('pos-search-input').value || '').toLowerCase().trim();
  const cat = document.getElementById('pos-category-filter').value;
  const grid = document.getElementById('pos-catalog-grid');

  const filtered = state.medicines.filter(m => {
    const matchCat = !cat || m.category === cat;
    const matchQ = !q ||
      String(m.name).toLowerCase().includes(q) ||
      String(m.sku).toLowerCase().includes(q) ||
      String(m.batch || '').toLowerCase().includes(q) ||
      String(m.notes || '').toLowerCase().includes(q) ||
      String(m.category).toLowerCase().includes(q);
    return matchCat && matchQ;
  }).sort((a, b) => {
    const stA = (Number(a.stock) || 0) > 0 ? 0 : 1;
    const stB = (Number(b.stock) || 0) > 0 ? 0 : 1;
    if (stA !== stB) return stA - stB;
    const edA = String(a.expiryDate || '9999-12-31');
    const edB = String(b.expiryDate || '9999-12-31');
    if (edA !== edB) return edA.localeCompare(edB);
    return String(a.name || '').localeCompare(String(b.name || ''));
  });

  if (!filtered.length) {
    grid.innerHTML = `<div class="col-span-full py-8 text-center text-xs text-slate-400">Obat tidak ditemukan.</div>`;
    return;
  }

  grid.innerHTML = filtered.map(m => {
    const stock = typeof getEffectiveMedicineStock === 'function' ? getEffectiveMedicineStock(m) : (Number(m.stock) || 0);
    const disabled = stock <= 0;
    return `
      <div class="rounded-xl border border-slate-200 dark:border-slate-800 p-3 flex flex-col justify-between gap-2.5 bg-slate-50/50 dark:bg-slate-800/30">
        <div>
          <div class="flex items-center justify-between gap-1">
            <span class="font-mono text-[11px] text-slate-500">${escapeHtml(m.sku)}</span>
            <span class="text-[11px] font-semibold px-2 py-0.5 rounded-full ${stock > 0 ? 'bg-brand-100 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300' : 'bg-rose-100 text-rose-700'}">
              Stok: ${escapeHtml(formatDetailedStockText(m, stock))}
            </span>
          </div>
          <p class="text-sm font-bold text-slate-900 dark:text-white mt-1 line-clamp-1">${escapeHtml(m.name)}</p>
          ${String(m.notes || '').trim() ? `<p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">Catatan: ${escapeHtml(String(m.notes).trim())}</p>` : ''}
          ${getMedFefoBadgeHtml(m)}
        </div>
        <div class="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-slate-800">
          <span class="text-sm font-extrabold text-brand-700 dark:text-brand-400 tabular-nums">${formatRupiah(m.sellPrice)}</span>
          <button type="button" ${disabled ? 'disabled' : `onclick="addToCart('${escapeHtml(m.id)}')"`}
            class="px-3 py-1 rounded-lg text-xs font-semibold ${disabled ? 'bg-slate-200 dark:bg-slate-700 text-slate-400 cursor-not-allowed' : 'bg-brand-600 hover:bg-brand-700 text-white'}">
            ${disabled ? 'Habis' : '+ Pilih'}
          </button>
        </div>
      </div>
    `;
  }).join('');
  if (typeof updateReceivingPartialSummary === 'function') updateReceivingPartialSummary();
}



function normalizeBatchCode(batch) {
  const b = String(batch || '').trim();
  if (!b || b.toLowerCase() === 'obat lainnya') return '-';
  return b;
}

function normalizeExpiryIso(ed) {
  const s = String(ed || '').trim();
  if (!s || s === '-') return '';
  return s;
}

function ensureMedicineBatches(med) {
  if (!med) return [];
  if (!Array.isArray(med.batches)) {
    med.batches = [];
  }
  med.batches = med.batches
    .map(b => ({
      batch: normalizeBatchCode(b?.batch),
      expiryDate: normalizeExpiryIso(b?.expiryDate || b?.ed || ''),
      qty: Math.max(0, Number(b?.qty) || 0),
      buyPrice: Number(b?.buyPrice) || (Number(med.buyPrice) || 0)
    }))
    .filter(b => b.qty > 0);

  const totalStock = Math.max(0, Number(med.stock) || 0);
  if (totalStock <= 0) {
    med.batches = [];
    return med.batches;
  }

  let batchSum = med.batches.reduce((acc, b) => acc + (Number(b.qty) || 0), 0);
  if (!med.batches.length) {
    const txBatches = (typeof computeBatchEdBalancesFromMovements === 'function')
      ? computeBatchEdBalancesFromMovements(med)
      : [];
    const txSum = txBatches.reduce((acc, it) => acc + (Number(it?.qty) || 0), 0);
    if (txBatches.length > 0 && Math.abs(txSum - totalStock) <= 0.0001) {
      med.batches = txBatches.map(it => ({
        batch: normalizeBatchCode(it.batch),
        expiryDate: normalizeExpiryIso(it.expiryDate),
        qty: Number(it.qty) || 0,
        buyPrice: Number(med.buyPrice) || 0
      }));
      return med.batches;
    }
    med.batches.push({
      batch: normalizeBatchCode(med.batch),
      expiryDate: normalizeExpiryIso(med.expiryDate),
      qty: totalStock,
      buyPrice: Number(med.buyPrice) || 0
    });
  } else if (batchSum > totalStock) {
    // Pangkas kelebihan qty mulai dari batch terbelakang (ED terjauh / terakhir) agar total sama persis dengan med.stock
    let excess = batchSum - totalStock;
    for (let i = med.batches.length - 1; i >= 0 && excess > 0; i--) {
      const curQty = Math.max(0, Number(med.batches[i].qty) || 0);
      const cut = Math.min(curQty, excess);
      med.batches[i].qty = curQty - cut;
      excess -= cut;
    }
    med.batches = med.batches.filter(b => (Number(b.qty) || 0) > 0);
  } else if (totalStock > batchSum) {
    const diff = totalStock - batchSum;
    med.batches.push({
      batch: '-',
      expiryDate: '',
      qty: diff,
      buyPrice: Number(med.buyPrice) || 0
    });
  }
  return med.batches;
}

function reconcileMedicineBatchesToStock(med, targetStock) {
  if (!med) return [];
  const eff = Math.max(0, Number(targetStock) || 0);
  med.stock = eff;
  return ensureMedicineBatches(med);
}
window.reconcileMedicineBatchesToStock = reconcileMedicineBatchesToStock;

function syncMedicinePrimaryBatchFromList(med) {
  if (!med || !Array.isArray(med.batches)) return;
  med.batches = med.batches.filter(b => (Number(b.qty) || 0) > 0);
  med.batches.sort((a, b) => {
    const ea = normalizeExpiryIso(a.expiryDate) || '9999-12-31';
    const eb = normalizeExpiryIso(b.expiryDate) || '9999-12-31';
    const cmp = ea.localeCompare(eb);
    if (cmp !== 0) return cmp;
    const ba = normalizeBatchCode(a.batch).toLowerCase();
    const bb = normalizeBatchCode(b.batch).toLowerCase();
    if (ba === 'obat lainnya' && bb !== 'obat lainnya') return 1;
    if (bb === 'obat lainnya' && ba !== 'obat lainnya') return -1;
    return ba.localeCompare(bb);
  });
  if (med.batches.length) {
    const nearest = med.batches[0];
    med.batch = normalizeBatchCode(nearest.batch);
    med.expiryDate = normalizeExpiryIso(nearest.expiryDate);
  } else {
    med.batch = '-';
    med.expiryDate = '';
  }
}

function addMedicineBatchStock(med, qtyIn, batch, expiryDate, buyPrice = null) {
  if (!med || qtyIn <= 0) return;
  ensureMedicineBatches(med);
  const bClean = normalizeBatchCode(batch);
  const edClean = normalizeExpiryIso(expiryDate);
  const existing = med.batches.find(
    b => normalizeBatchCode(b.batch).toLowerCase() === bClean.toLowerCase() &&
         normalizeExpiryIso(b.expiryDate) === edClean
  );
  if (existing) {
    existing.qty = (Number(existing.qty) || 0) + qtyIn;
    if (buyPrice !== null && Number.isFinite(Number(buyPrice)) && Number(buyPrice) > 0) {
      existing.buyPrice = Number(buyPrice);
    }
  } else {
    med.batches.push({
      batch: bClean,
      expiryDate: edClean,
      qty: qtyIn,
      buyPrice: buyPrice !== null ? Number(buyPrice) : (Number(med.buyPrice) || 0)
    });
  }
  syncMedicinePrimaryBatchFromList(med);
}

function deductMedicineBatchStockFefo(med, qtyOut) {
  if (!med || qtyOut <= 0) return [];
  ensureMedicineBatches(med);
  syncMedicinePrimaryBatchFromList(med);
  let rem = qtyOut;
  const allocations = [];
  for (const b of med.batches) {
    if (rem <= 0) break;
    const avail = Math.max(0, Number(b.qty) || 0);
    if (avail <= 0) continue;
    const take = Math.min(avail, rem);
    b.qty = avail - take;
    rem -= take;
    allocations.push({
      batch: normalizeBatchCode(b.batch),
      expiryDate: normalizeExpiryIso(b.expiryDate),
      qty: take
    });
  }
  if (rem > 0) {
    allocations.push({
      batch: '-',
      expiryDate: '',
      qty: rem
    });
  }
  syncMedicinePrimaryBatchFromList(med);
  return allocations;
}

function getSoOrderedBatchesNoEdFirst(med) {
  const list = (Array.isArray(med?.batches) ? med.batches : []).filter(b => (Number(b.qty) || 0) > 0);
  return list.slice().sort((a, b) => {
    const ea = normalizeExpiryIso(a.expiryDate);
    const eb = normalizeExpiryIso(b.expiryDate);
    const aNoEd = !ea;
    const bNoEd = !eb;
    if (aNoEd && !bNoEd) return -1;
    if (!aNoEd && bNoEd) return 1;
    const cmp = (ea || '9999-12-31').localeCompare(eb || '9999-12-31');
    if (cmp !== 0) return cmp;
    const ba = normalizeBatchCode(a.batch).toLowerCase();
    const bb = normalizeBatchCode(b.batch).toLowerCase();
    if (ba === '-' && bb !== '-') return 1;
    if (bb === '-' && ba !== '-') return -1;
    return ba.localeCompare(bb);
  });
}

function applySoBatchAdjustment(med, targetPhysStock, soRefId, soNoteText, soDate) {
  const prevStock = Math.max(0, Number(med.stock) || 0);
  const physStock = Math.max(0, parseInt(targetPhysStock, 10) || 0);
  const variance = physStock - prevStock;

  ensureMedicineBatches(med);
  const ordered = getSoOrderedBatchesNoEdFirst(med);

  if (variance < 0) {
    let rem = Math.abs(variance);
    const allocs = [];
    for (const b of ordered) {
      if (rem <= 0) break;
      const avail = Math.max(0, Number(b.qty) || 0);
      if (avail <= 0) continue;
      const take = Math.min(avail, rem);
      b.qty = avail - take;
      rem -= take;
      allocs.push({
        batch: normalizeBatchCode(b.batch),
        expiryDate: normalizeExpiryIso(b.expiryDate),
        qty: take
      });
    }
    if (rem > 0) {
      allocs.push({
        batch: '-',
        expiryDate: '',
        qty: rem
      });
    }
    syncMedicinePrimaryBatchFromList(med);
    med.stock = physStock;
    let runningStock = prevStock;
    allocs.forEach(al => {
      const outQ = Math.max(0, Number(al.qty) || 0);
      if (outQ <= 0) return;
      runningStock = Math.max(0, runningStock - outQ);
      logStockMovement(
        med.id,
        soRefId,
        'Keluar',
        soNoteText,
        0,
        outQ,
        runningStock,
        normalizeBatchCode(al.batch),
        normalizeExpiryIso(al.expiryDate),
        { date: soDate }
      );
    });
  } else if (variance > 0) {
    const targetBatchEntry = ordered.length > 0 ? ordered[0] : null;
    const targetBatch = targetBatchEntry
      ? normalizeBatchCode(targetBatchEntry.batch)
      : normalizeBatchCode(med.batch);
    const targetEd = targetBatchEntry
      ? normalizeExpiryIso(targetBatchEntry.expiryDate)
      : '';

    if (targetBatchEntry) {
      targetBatchEntry.qty = (Number(targetBatchEntry.qty) || 0) + variance;
      syncMedicinePrimaryBatchFromList(med);
    } else {
      addMedicineBatchStock(med, variance, targetBatch, targetEd, Number(med.buyPrice) || 0);
    }
    med.stock = physStock;
    logStockMovement(
      med.id,
      soRefId,
      'Masuk',
      soNoteText,
      variance,
      0,
      physStock,
      targetBatch,
      targetEd,
      { date: soDate }
    );
  } else {
    med.stock = physStock;
    const firstEntry = ordered.length > 0 ? ordered[0] : null;
    const bLbl = firstEntry ? normalizeBatchCode(firstEntry.batch) : normalizeBatchCode(med.batch);
    const edLbl = firstEntry ? normalizeExpiryIso(firstEntry.expiryDate) : '';
    logStockMovement(
      med.id,
      soRefId,
      'Penyesuaian SO',
      soNoteText,
      0,
      0,
      physStock,
      bLbl,
      edLbl,
      { date: soDate }
    );
  }
}

function formatMedicineBatchesBadgeHtml(med, expectedStock = null) {
  if (med && expectedStock !== null && expectedStock !== undefined) {
    reconcileMedicineBatchesToStock(med, expectedStock);
  }
  const list = Array.isArray(med?.batches) ? med.batches.filter(b => (Number(b.qty) || 0) > 0) : [];
  if (list.length <= 1) return '';
  const chips = list.slice(0, 4).map(b => {
    const bLbl = escapeHtml(normalizeBatchCode(b.batch));
    const edClean = normalizeExpiryIso(b.expiryDate);
    const edLbl = edClean ? ` (ED ${escapeHtml(formatDateDDMMYYYY(edClean))})` : '';
    return `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-700/70 text-[10px] font-mono">Batch <strong>${bLbl}</strong>${edLbl}: <strong>${Number(b.qty).toLocaleString('id-ID')}</strong></span>`;
  }).join(' ');
  const extra = list.length > 4 ? ` <span class="text-[10px] text-slate-400">+${list.length - 4} batch</span>` : '';
  return `<div class="mt-1.5 flex flex-wrap gap-1">${chips}${extra}</div>`;
}

function getMedUnitFactor(med) {
  const c = parseInt(med?.unitConversion, 10);
  return Number.isFinite(c) && c > 1 ? c : 1;
}

function getMedPurchaseUnitName(med) {
  const p = String(med?.purchaseUnit || '').trim();
  return p || 'Box';
}

function getMedSellUnitName(med) {
  const u = String(med?.unit || '').trim();
  return u || 'Strip';
}

function formatDetailedStockText(med, rawStock = null) {
  const stock = Math.max(0, Number(rawStock !== null ? rawStock : med?.stock) || 0);
  const sellUnit = getMedSellUnitName(med);
  const factor = getMedUnitFactor(med);
  if (!med || factor <= 1) {
    return `${stock.toLocaleString('id-ID')} ${sellUnit}`;
  }
  const purchaseUnit = getMedPurchaseUnitName(med);
  const boxes = Math.floor(stock / factor);
  const rem = stock % factor;
  if (boxes <= 0) {
    return `${stock.toLocaleString('id-ID')} ${sellUnit}`;
  }
  if (rem === 0) {
    return `${stock.toLocaleString('id-ID')} ${sellUnit} (${boxes.toLocaleString('id-ID')} ${purchaseUnit})`;
  }
  return `${stock.toLocaleString('id-ID')} ${sellUnit} (${boxes.toLocaleString('id-ID')} ${purchaseUnit} + ${rem.toLocaleString('id-ID')} ${sellUnit})`;
}

function formatDetailedStockSubHtml(med, rawStock = null) {
  const resolvedStock = (rawStock !== null && rawStock !== undefined)
    ? rawStock
    : (typeof getEffectiveMedicineStock === 'function' ? getEffectiveMedicineStock(med) : med?.stock);
  const stock = Math.max(0, Number(resolvedStock) || 0);
  const sellUnit = getMedSellUnitName(med);
  const factor = getMedUnitFactor(med);
  if (!med || factor <= 1) return '';
  const purchaseUnit = getMedPurchaseUnitName(med);
  const boxes = Math.floor(stock / factor);
  const rem = stock % factor;
  const detail = rem === 0
    ? `${boxes.toLocaleString('id-ID')} ${escapeHtml(purchaseUnit)}`
    : `${boxes.toLocaleString('id-ID')} ${escapeHtml(purchaseUnit)} + ${rem.toLocaleString('id-ID')} ${escapeHtml(sellUnit)}`;
  return `<div class="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">${detail}</div>`;
}
window.formatDetailedStockText = formatDetailedStockText;
window.formatDetailedStockSubHtml = formatDetailedStockSubHtml;

function getMedFefoBadgeHtml(med) {
  if (!med) return '';
  const batch = String(med.batch || '').trim();
  const edRaw = String(med.expiryDate || '').trim();
  if (!batch && !edRaw) return '';
  const edText = edRaw ? formatDateDDMMYYYY(edRaw) : '-';
  let isNear = false;
  let isExpired = false;
  if (edRaw) {
    const expMs = new Date(edRaw + 'T23:59:59').getTime();
    const nowMs = Date.now();
    if (!Number.isNaN(expMs)) {
      const diffDays = (expMs - nowMs) / 86400000;
      if (diffDays < 0) isExpired = true;
      else if (diffDays <= 90) isNear = true;
    }
  }
  const toneClass = isExpired
    ? 'text-rose-600 dark:text-rose-400 font-semibold'
    : (isNear ? 'text-amber-600 dark:text-amber-400 font-semibold' : 'text-slate-500 dark:text-slate-400');
  const statusTag = isExpired ? ' (ED Lewat!)' : (isNear ? ' (FEFO Prioritas)' : '');
  return `<p class="text-[11px] ${toneClass} mt-0.5 truncate">Batch: <span class="font-mono">${escapeHtml(batch || '-')}</span> • ED: <span class="tabular-nums">${escapeHtml(edText)}</span>${statusTag}</p>`;
}
window.getMedFefoBadgeHtml = getMedFefoBadgeHtml;


function getCartItemBaseQty(item, med) {
  const qty = Math.max(0, parseInt(item?.qty, 10) || 0);
  const factor = getMedUnitFactor(med);
  return item?.unitMode === 'purchase' ? qty * factor : qty;
}

function setCartItemUnitMode(medId, mode) {
  const item = cart.find(i => i.id === medId && !i.isServiceFee);
  const med = state.medicines.find(m => m.id === medId);
  if (!item || !med) return;
  const factor = getMedUnitFactor(med);
  const baseSell = Number(med.sellPrice) || 0;
  const baseBuy = Number(med.buyPrice) || 0;
  const nextMode = (mode === 'purchase' && factor > 1) ? 'purchase' : 'sell';
  const maxStock = Number(med.stock) || 0;

  // Cek apakah qty saat ini muat dengan satuan baru
  const neededBase = nextMode === 'purchase' ? (Number(item.qty) || 1) * factor : (Number(item.qty) || 1);
  if (neededBase > maxStock) {
    const maxInMode = nextMode === 'purchase' ? Math.floor(maxStock / factor) : maxStock;
    if (maxInMode <= 0) {
      showToast(`Stok ${getMedSellUnitName(med)} tidak cukup untuk 1 ${getMedPurchaseUnitName(med)}.`, 'error');
      renderCart();
      return;
    }
    item.qty = maxInMode;
  }

  item.unitMode = nextMode;
  item.unitLabel = nextMode === 'purchase' ? getMedPurchaseUnitName(med) : getMedSellUnitName(med);
  item.sellPrice = nextMode === 'purchase' ? (baseSell * factor) : baseSell;
  item.buyPrice = nextMode === 'purchase' ? (baseBuy * factor) : baseBuy;
  renderCart();
}

function getCartReservedBaseQty(medId, excludeItem = null) {
  const med = (state.medicines || []).find(m => String(m.id) === String(medId));
  return (cart || []).reduce((sum, it) => {
    if (!it || it.isServiceFee || it === excludeItem) return sum;
    if (String(it.id) !== String(medId)) return sum;
    return sum + getCartItemBaseQty(it, med);
  }, 0);
}

function addToCart(medId) {
  const med = state.medicines.find(m => m.id === medId);
  if (!med) return;
  const maxStock = Math.max(0, Number(med.stock) || 0);
  if (maxStock <= 0) {
    showToast('Stok habis.', 'error');
    return;
  }

  const sellUnitName = getMedSellUnitName(med);
  const existing = cart.find(item => item.id === medId && !item.isServiceFee);
  if (existing) {
    const nextQty = (Number(existing.qty) || 0) + 1;
    const otherReserved = getCartReservedBaseQty(medId, existing);
    const nextBase = otherReserved + getCartItemBaseQty({ ...existing, qty: nextQty }, med);
    if (nextBase > maxStock) {
      showToast(`Maksimal stok ${maxStock} ${sellUnitName}.`, 'error');
      return;
    }
    existing.qty = nextQty;
  } else {
    const reserved = getCartReservedBaseQty(medId, null);
    if (reserved + 1 > maxStock) {
      showToast(`Maksimal stok ${maxStock} ${sellUnitName}.`, 'error');
      return;
    }
    cart.push({
      id: med.id,
      sku: med.sku,
      name: med.name,
      unitMode: 'sell',
      unitLabel: sellUnitName,
      buyPrice: Number(med.buyPrice) || 0,
      sellPrice: Number(med.sellPrice) || 0,
      qty: 1,
      isServiceFee: false
    });
  }
  renderCart();
}

function updateCartQtyDirect(medId, rawVal) {
  const item = cart.find(i => i.id === medId);
  if (!item) return;

  let nextQty = parseInt(rawVal, 10);
  if (Number.isNaN(nextQty) || nextQty < 1) nextQty = 1;

  if (!item.isServiceFee) {
    const med = state.medicines.find(m => m.id === medId);
    const maxStock = med ? Math.max(0, Number(med.stock) || 0) : nextQty;
    const otherReserved = getCartReservedBaseQty(medId, item);
    const availBase = Math.max(0, maxStock - otherReserved);
    const factor = med ? Math.max(1, getMedUnitFactor(med)) : 1;
    const maxAllowedInUnit = item.unitMode === 'purchase' ? Math.floor(availBase / factor) : availBase;
    if (nextQty > maxAllowedInUnit) {
      showToast(`Stok tersedia maksimal ${maxAllowedInUnit} ${item.unitLabel || getMedSellUnitName(med)}.`, 'error');
      nextQty = Math.max(1, maxAllowedInUnit);
    }
  }
  item.qty = nextQty;
  renderCart();
}

function removeCartItem(medId) {
  cart = cart.filter(i => i.id !== medId);
  renderCart();
}

function clearCart() {
  cart = [];
  document.getElementById('pos-discount-input').value = 0;
  document.getElementById('pos-cash-input').value = 0;
  renderCart();
}

function setQuickCash(preset) {
  const comp = getCartComputation();
  const cashInp = document.getElementById('pos-cash-input');
  if (preset === 'exact') {
    cashInp.value = String(comp.grandTotal);
  } else {
    cashInp.value = String(Number(preset) || 0);
  }
  renderCart();
}

function togglePosPrescriptionFields() {
  const enabled = Boolean(document.getElementById('pos-rx-toggle')?.checked);
  const box = document.getElementById('pos-rx-fields');
  if (box) box.classList.toggle('hidden', !enabled);
  if (!enabled) {
    const feeInp = document.getElementById('pos-rx-fee');
    if (feeInp) feeInp.value = '0';
  }
  renderCart();
}

function updateCartItemSigna(medId, val) {
  const item = cart.find(i => String(i.id) === String(medId));
  if (item) {
    item.signa = String(val || '');
  }
}

function getNextAutoRxNumber(dateStr, trxSeq) {
  const compactDate = String(dateStr || getTodayISO()).replace(/-/g, '');
  const rxCount = (state.transactions || []).filter(t => t.prescription && t.prescription.isPrescription).length + 1;
  const seqNum = Math.max(rxCount, Number(trxSeq) || 1);
  return `RX-${compactDate}-${String(seqNum).padStart(3, '0')}`;
}

function getCartComputation() {
  const subtotal = cart.reduce((s, i) => s + ((Number(i.qty) || 0) * (Number(i.sellPrice) || 0)), 0);
  const rxEnabled = Boolean(document.getElementById('pos-rx-toggle')?.checked);
  const rxDoctor = (document.getElementById('pos-rx-doctor')?.value || '').trim();
  const rxPatient = (document.getElementById('pos-rx-patient')?.value || '').trim();
  const rxAddress = (document.getElementById('pos-rx-address')?.value || '').trim();
  const rxFee = rxEnabled ? Math.max(0, Number(document.getElementById('pos-rx-fee')?.value) || 0) : 0;
  const discount = Math.max(0, Number(document.getElementById('pos-discount-input').value) || 0);
  const grandTotal = Math.max(0, subtotal + rxFee - discount);
  const paymentMethod = document.getElementById('pos-payment-method').value;
  let cashReceived = Math.max(0, Number(document.getElementById('pos-cash-input').value) || 0);
  if (paymentMethod !== 'Tunai' && cashReceived < grandTotal) cashReceived = grandTotal;
  const change = Math.max(0, cashReceived - grandTotal);
  const rawCustomer = (document.getElementById('pos-customer-name').value || '').trim();
  const customer = rawCustomer || (rxEnabled && rxPatient ? rxPatient : 'Umum');
  return {
    subtotal,
    rxEnabled,
    rxDoctor,
    rxPatient: rxPatient || customer,
    rxAddress,
    rxFee,
    discount,
    grandTotal,
    paymentMethod,
    cashReceived,
    change,
    customer
  };
}

window.syncCartPricesWithMedicines = syncCartPricesWithMedicines;
function syncCartPricesWithMedicines() {
  if (!Array.isArray(cart) || !cart.length || !Array.isArray(state?.medicines)) return;
  const medMap = new Map(state.medicines.map(m => [String(m.id), m]));
  cart.forEach(item => {
    if (!item || item.isServiceFee) return;
    const med = medMap.get(String(item.id));
    if (!med) return;
    const baseSell = Math.max(0, Number(med.sellPrice) || 0);
    const baseBuy = Math.max(0, Number(med.buyPrice) || 0);
    const factor = typeof getMedUnitFactor === 'function' ? Math.max(1, getMedUnitFactor(med)) : 1;
    const isPurch = item.unitMode === 'purchase' && factor > 1;
    item.sellPrice = isPurch ? (baseSell * factor) : baseSell;
    item.buyPrice = isPurch ? (baseBuy * factor) : baseBuy;
  });
}

function renderCart() {
  syncCartPricesWithMedicines();
  const totalQty = cart.reduce((s, i) => s + (Number(i.qty) || 0), 0);
  document.getElementById('nav-cart-badge').textContent = String(totalQty);

  const listEl = document.getElementById('pos-cart-list');
  if (!cart.length) {
    listEl.innerHTML = `<div class="py-6 text-center text-xs text-slate-400">Keranjang kosong.</div>`;
  } else {
    listEl.innerHTML = cart.map(item => {
      const lineTotal = (Number(item.qty) || 0) * (Number(item.sellPrice) || 0);
      const rxActive = Boolean(document.getElementById('pos-rx-toggle')?.checked);
      const signaInputHtml = rxActive ? `
        <div class="mt-2">
          <input type="text" value="${escapeHtml(item.signa || '')}" oninput="updateCartItemSigna('${escapeHtml(item.id)}', this.value)"
            placeholder="Signa / aturan pakai obat ini (mis. 3x1 tab sesudah makan)..."
            class="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 text-[11px] focus:outline-none focus:ring-2 focus:ring-brand-500" />
        </div>
      ` : (item.signa ? `<p class="text-[11px] text-brand-700 dark:text-brand-300 mt-0.5">Signa: ${escapeHtml(item.signa)}</p>` : '');
      return `
        <div class="rounded-xl border border-slate-200 dark:border-slate-800 p-2.5 space-y-1">
          <div class="flex items-center justify-between gap-2">
            <div class="min-w-0 flex-1">
              <p class="text-xs font-bold text-slate-900 dark:text-white truncate">${escapeHtml(item.name)}</p>
              <p class="text-[11px] text-slate-500 tabular-nums">${formatRupiah(item.sellPrice)} / ${escapeHtml(item.unitLabel || getMedSellUnitName(state.medicines.find(m => m.id === item.id)))} × ${item.qty} = <span class="font-semibold">${formatRupiah(lineTotal)}</span></p>
              ${(() => {
                const medObj = state.medicines.find(m => m.id === item.id);
                return medObj ? getMedFefoBadgeHtml(medObj) : '';
              })()}
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              ${(() => {
                const medObj = state.medicines.find(m => m.id === item.id);
                const fac = getMedUnitFactor(medObj);
                if (!medObj || fac <= 1) return `<span class="text-[11px] font-semibold text-slate-500 px-1">${escapeHtml(item.unitLabel || medObj?.unit || 'Strip')}</span>`;
                const pUnit = escapeHtml(getMedPurchaseUnitName(medObj));
                const sUnit = escapeHtml(getMedSellUnitName(medObj));
                const curMode = item.unitMode === 'purchase' ? 'purchase' : 'sell';
                return `<select onchange="setCartItemUnitMode('${escapeHtml(item.id)}', this.value)" class="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-1 text-[11px] font-semibold">
                  <option value="sell" ${curMode === 'sell' ? 'selected' : ''}>${sUnit} (1x)</option>
                  <option value="purchase" ${curMode === 'purchase' ? 'selected' : ''}>${pUnit} (${fac} ${sUnit})</option>
                </select>`;
              })()}
              <input type="number" min="1" value="${item.qty}" onchange="updateCartQtyDirect('${escapeHtml(item.id)}', this.value)"
                class="w-14 text-center rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1 py-1 text-xs font-bold tabular-nums" />
              ${iconActionBtn('Hapus', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus Item', 'Hapus ${escapeHtml(item.name)} dari keranjang?', () => removeCartItem('${escapeHtml(item.id)}'), 'danger')`, ICON_DELETE)}
            </div>
          </div>
          ${signaInputHtml}
        </div>
      `;
    }).join('');
  }

  const comp = getCartComputation();
  document.getElementById('pos-subtotal').textContent = formatRupiah(comp.subtotal);
  document.getElementById('pos-grand-total').textContent = formatRupiah(comp.grandTotal);
  document.getElementById('pos-change').textContent = formatRupiah(comp.change);
}

function openPaymentConfirmationModal() {
  if (!cart.length) {
    showToast('Keranjang kosong.', 'error');
    return;
  }
  const neededByMed = new Map();
  for (const item of cart) {
    if (item.isServiceFee) continue;
    const med = state.medicines.find(m => m.id === item.id);
    const neededBase = getCartItemBaseQty(item, med);
    const prevNeed = neededByMed.get(String(item.id)) || { med, name: item.name, needed: 0 };
    prevNeed.needed += neededBase;
    neededByMed.set(String(item.id), prevNeed);
  }
  for (const [, entry] of neededByMed.entries()) {
    const med = entry.med;
    const avail = med ? Math.max(0, Number(med.stock) || 0) : 0;
    if (!med || avail < entry.needed) {
      showToast(`Stok ${entry.name} kurang (butuh ${entry.needed} ${getMedSellUnitName(med)}, tersedia ${avail}).`, 'error');
      return;
    }
  }
  const comp = getCartComputation();
  if (comp.paymentMethod === 'Tunai' && comp.cashReceived < comp.grandTotal) {
    showToast('Uang diterima kurang.', 'error');
    return;
  }

  document.getElementById('payment-confirm-summary').innerHTML = `
    <div class="flex justify-between"><span>Pelanggan:</span><span class="font-bold">${escapeHtml(comp.customer)}</span></div>
    <div class="flex justify-between"><span>Metode:</span><span class="font-bold">${escapeHtml(comp.paymentMethod)}</span></div>
    <div class="flex justify-between font-extrabold text-sm border-t border-slate-200 dark:border-slate-700 pt-1.5"><span>Total:</span><span class="text-brand-600 tabular-nums">${formatRupiah(comp.grandTotal)}</span></div>
    <div class="flex justify-between text-xs"><span>Kembali:</span><span class="tabular-nums font-bold">${formatRupiah(comp.change)}</span></div>
  `;
  document.getElementById('payment-confirm-modal').classList.remove('hidden');
  setTimeout(() => {
    const okBtn = document.getElementById('payment-confirm-ok-btn');
    if (okBtn) okBtn.focus();
  }, 15);
}

function closePaymentConfirmModal() {
  document.getElementById('payment-confirm-modal').classList.add('hidden');
}

let _posCheckoutInFlight = false;
function confirmAndProcessCheckout() {
  closePaymentConfirmModal();
  if (_posCheckoutInFlight) return;
  _posCheckoutInFlight = true;
  try {
  const comp = getCartComputation();
  const hppTotal = cart.reduce((s, i) => s + ((Number(i.qty) || 0) * (Number(i.buyPrice) || 0)), 0);
  const now = new Date();
  const dateStr = getTodayISO();
  const trxId = 'TRX-' + dateStr.replace(/-/g, '') + '-' + String(state.transactions.length + 1).padStart(3, '0');

  const autoRxNo = comp.rxEnabled ? getNextAutoRxNumber(dateStr, state.transactions.length + 1) : '';
  const mappedItems = cart.map(i => {
    const medRef = (!i.isServiceFee && Array.isArray(state.medicines))
      ? state.medicines.find(m => String(m.id) === String(i.id))
      : null;
    const resolvedBatch = String(i.batch || medRef?.batch || '').trim();
    const resolvedEd = String(i.expiryDate || medRef?.expiryDate || '').trim();
    return {
      ...i,
      batch: resolvedBatch,
      expiryDate: resolvedEd,
      signa: comp.rxEnabled ? (String(i.signa || '').trim() || '-') : (String(i.signa || '').trim())
    };
  });
  const combinedSigna = mappedItems
    .map(it => it.signa && it.signa !== '-' ? `${it.name}: ${it.signa}` : '')
    .filter(Boolean)
    .join(' | ') || '-';

  const rxMeta = comp.rxEnabled ? {
    isPrescription: true,
    rxNo: autoRxNo,
    doctorName: comp.rxDoctor || '-',
    patientName: comp.rxPatient || comp.customer,
    patientAddress: comp.rxAddress || '-',
    signa: combinedSigna,
    rxFee: comp.rxFee || 0
  } : {
    isPrescription: false,
    rxNo: '',
    doctorName: '',
    patientName: '',
    patientAddress: '',
    signa: '',
    rxFee: 0
  };

  const serviceStaff = (document.getElementById('pos-service-staff')?.value || '').trim() || getStaffOptionsList()[0] || 'Petugas Apotek';
  const trx = {
    id: trxId,
    date: dateStr,
    timestamp: now.toISOString(),
    customer: comp.customer,
    staffName: serviceStaff,
    paymentMethod: comp.paymentMethod,
    discount: comp.discount,
    rxFee: comp.rxFee || 0,
    prescription: rxMeta,
    total: comp.grandTotal,
    hppTotal,
    cashReceived: comp.cashReceived,
    change: comp.change,
    items: mappedItems
  };

  cart.forEach(item => {
    if (item.isServiceFee) return;
    const med = state.medicines.find(m => m.id === item.id);
    if (med) {
      const deductedBase = getCartItemBaseQty(item, med);
      const startBal = Number(med.stock) || 0;
      const fefoAllocs = deductMedicineBatchStockFefo(med, deductedBase);
      med.stock = Math.max(0, startBal - deductedBase);
      const itemSigna = comp.rxEnabled && item.signa ? ` [${item.signa}]` : '';
      const noteSuffix = comp.rxEnabled ? ` (Resep ${rxMeta.rxNo}${itemSigna})` : '';
      if (fefoAllocs.length > 1) {
        let stepBal = startBal;
        fefoAllocs.forEach(al => {
          stepBal = Math.max(0, stepBal - al.qty);
          logStockMovement(med.id, trxId, 'Keluar', `Kasir ${trx.customer}${noteSuffix}`, 0, al.qty, stepBal, al.batch || '', al.expiryDate || '');
        });
      } else {
        const firstAl = fefoAllocs[0] || { batch: med.batch || '', expiryDate: med.expiryDate || '' };
        logStockMovement(med.id, trxId, 'Keluar', `Kasir ${trx.customer}${noteSuffix}`, 0, deductedBase, med.stock, firstAl.batch || '', firstAl.expiryDate || '');
      }
    }
  });

  state.transactions.unshift(trx);
  window.state = state;
  if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();
  saveState();
  try {
    if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
      window.ApotekSQLite.syncNow().then(() => {
        if (typeof renderDashboard === 'function') renderDashboard();
        if (typeof renderPosCatalog === 'function') renderPosCatalog();
        if (typeof renderCart === 'function') renderCart();
      }).catch(() => {});
    }
  } catch (_) {}
  clearCart();
  document.getElementById('pos-customer-name').value = '';
  const rxToggle = document.getElementById('pos-rx-toggle');
  if (rxToggle) {
    rxToggle.checked = false;
    const docEl = document.getElementById('pos-rx-doctor');
    const patEl = document.getElementById('pos-rx-patient');
    const addrEl = document.getElementById('pos-rx-address');
    const feeEl = document.getElementById('pos-rx-fee');
    if (docEl) docEl.value = '';
    if (patEl) patEl.value = '';
    if (addrEl) addrEl.value = '';
    if (feeEl) feeEl.value = '0';
    document.getElementById('pos-rx-fields')?.classList.add('hidden');
  }
  updatePosTodayTxBadge();
  refreshAllViews();
  openReceiptModal(trxId);
  showToast(comp.rxEnabled ? `Transaksi resep ${rxMeta.rxNo} (${trxId}) tersimpan.` : `Transaksi ${trxId} tersimpan.`);
  } finally {
    _posCheckoutInFlight = false;
  }
}

function openReceiptModal(trxId) {
  const trx = state.transactions.find(t => t.id === trxId);
  if (!trx) return;

  const itemsRows = (trx.items || []).map(i => `
    <div class="flex justify-between gap-2">
      <div>
        <p class="font-semibold">${escapeHtml(i.name)}</p>
        <p class="text-[11px] text-slate-500 tabular-nums">${i.qty} x ${formatRupiah(i.sellPrice)}</p>
        ${trx.prescription && trx.prescription.isPrescription && i.signa && i.signa !== '-' ? `<p class="text-[11px] text-brand-700 dark:text-brand-300 font-medium">Signa: ${escapeHtml(i.signa)}</p>` : ''}
      </div>
      <span class="font-semibold tabular-nums">${formatRupiah((Number(i.qty) || 0) * (Number(i.sellPrice) || 0))}</span>
    </div>
  `).join('');

  const rcptLogo = (state?.settings?.customLogo && String(state.settings.customLogo).startsWith('data:image/'))
    ? `<img src="${escapeHtml(state.settings.customLogo)}" alt="Logo" class="w-10 h-10 object-contain mx-auto mb-1.5 rounded-lg" />`
    : '';
  document.getElementById('receipt-content').innerHTML = `
    <div class="text-center border-b border-dashed border-slate-300 dark:border-slate-700 pb-2.5">
      ${rcptLogo}
      <p class="text-sm font-extrabold uppercase">${escapeHtml(state.settings.storeName)}</p>
      <p class="text-[11px] text-slate-500">${escapeHtml(state.settings.storeAddress || '')}</p>
    </div>
    <div class="space-y-1 text-[11px] border-b border-dashed border-slate-300 dark:border-slate-700 pb-2">
      <div class="flex justify-between"><span>No. Struk:</span><span class="font-mono font-semibold">${escapeHtml(trx.id)}</span></div>
      <div class="flex justify-between"><span>Tanggal & Jam:</span><span class="tabular-nums font-medium">${escapeHtml(formatReceiptDateTime(trx))}</span></div>
      <div class="flex justify-between"><span>Pelanggan:</span><span>${escapeHtml(trx.customer)}</span></div>
      <div class="flex justify-between"><span>Petugas:</span><span>${escapeHtml(trx.staffName || state?.settings?.apotekerName || '-')}</span></div>
      ${trx.prescription && trx.prescription.isPrescription ? `
        <div class="flex justify-between"><span>No. Resep:</span><span class="font-mono font-semibold">${escapeHtml(trx.prescription.rxNo)}</span></div>
        <div class="flex justify-between"><span>Dokter:</span><span>${escapeHtml(trx.prescription.doctorName)}</span></div>
        <div class="flex justify-between"><span>Pasien:</span><span>${escapeHtml(trx.prescription.patientName || trx.customer)}</span></div>
        ${trx.prescription.patientAddress && trx.prescription.patientAddress !== '-' ? `<div class="flex justify-between gap-2"><span>Alamat Pasien:</span><span class="text-right">${escapeHtml(trx.prescription.patientAddress)}</span></div>` : ''}
      ` : ''}
      <div class="flex justify-between"><span>Metode:</span><span>${escapeHtml(trx.paymentMethod)}</span></div>
    </div>
    <div class="space-y-2 border-b border-dashed border-slate-300 dark:border-slate-700 pb-2">${itemsRows}</div>
    <div class="space-y-1 text-xs">
      <div class="flex justify-between"><span>Diskon</span><span class="tabular-nums">${formatRupiah(trx.discount)}</span></div>
      <div class="flex justify-between font-bold text-sm"><span>Total</span><span class="tabular-nums">${formatRupiah(trx.total)}</span></div>
      <div class="flex justify-between"><span>Bayar</span><span class="tabular-nums">${formatRupiah(trx.cashReceived)}</span></div>
      <div class="flex justify-between"><span>Kembali</span><span class="tabular-nums">${formatRupiah(trx.change)}</span></div>
    </div>
    <p class="text-center text-[11px] text-slate-500 pt-2 border-t border-dashed border-slate-300 dark:border-slate-700">${escapeHtml(state.settings.receiptFooter || '')}</p>
  `;

  document.getElementById('receipt-modal').classList.remove('hidden');
}

function updatePosTodayTxBadge() {
  const el = document.getElementById('pos-today-tx-badge');
  if (!el) return;
  const today = getTodayISO();
  const count = (state?.transactions || []).filter(t => t.date === today).length;
  el.textContent = `${count} trx hari ini`;
}

function openPosSalesHistoryModal() {
  const modal = document.getElementById('pos-sales-history-modal');
  if (!modal) return;
  modal.classList.remove('hidden');
  renderPosSalesHistoryModal();
  setTimeout(() => {
    document.getElementById('pos-history-search')?.focus();
  }, 30);
}

function closePosSalesHistoryModal() {
  document.getElementById('pos-sales-history-modal')?.classList.add('hidden');
}

function renderPosSalesHistoryModal() {
  const tbody = document.getElementById('pos-history-tbody');
  if (!tbody) return;
  const q = String(document.getElementById('pos-history-search')?.value || '').trim().toLowerCase();
  const scope = String(document.getElementById('pos-history-scope')?.value || 'today');
  const today = getTodayISO();

  let list = [...(state?.transactions || [])];
  if (scope === 'today') {
    list = list.filter(t => t.date === today);
  }
  if (q) {
    list = list.filter(t => {
      const idMatch = String(t.id || '').toLowerCase().includes(q);
      const custMatch = String(t.customer || '').toLowerCase().includes(q);
      const itemMatch = Array.isArray(t.items) && t.items.some(it => String(it.name || '').toLowerCase().includes(q));
      return idMatch || custMatch || itemMatch;
    });
  }
  list = list.slice(0, 50);

  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="py-8 text-center text-xs text-slate-400">Belum ada transaksi yang sesuai.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map(t => {
    const datePart = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(t.date || '') : (t.date || '');
    let timePart = '';
    if (t.timestamp) {
      const parsed = new Date(t.timestamp);
      if (!Number.isNaN(parsed.getTime())) {
        const hh = String(parsed.getHours()).padStart(2, '0');
        const mm = String(parsed.getMinutes()).padStart(2, '0');
        timePart = `${hh}:${mm}`;
      } else {
        const m = String(t.timestamp).match(/T(\d{2}:\d{2})/) || String(t.timestamp).match(/\b(\d{2}:\d{2})\b/);
        if (m && m[1]) timePart = m[1];
      }
    }
    const timeStr = datePart ? (timePart ? `${datePart} ${timePart}` : datePart) : (timePart || '-');
    const safeId = escapeHtml(t.id);
    return `
      <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40">
        <td class="py-2.5 px-3 font-mono text-xs font-bold text-slate-800 dark:text-slate-100 text-center">${safeId}</td>
        <td class="py-2.5 px-3 text-xs text-slate-500 tabular-nums text-center">${escapeHtml(timeStr)}</td>
        <td class="py-2.5 px-3 font-medium text-center">${escapeHtml(t.customer || 'Umum')}</td>
        <td class="py-2.5 px-3 text-xs text-center"><span class="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-semibold">${escapeHtml(t.paymentMethod || 'Tunai')}</span></td>
        <td class="py-2.5 px-3 font-bold tabular-nums text-center">${formatRupiah(t.total)}</td>
        <td class="py-2.5 px-3 whitespace-nowrap text-center">
          <div class="inline-flex items-center gap-1.5">
            <button type="button" onclick="openPosTxDetailModal('${safeId}')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-sky-50 hover:bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/60">Lihat Rincian</button>
            <button type="button" onclick="openPosTxEditModal('${safeId}')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-50 hover:bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60">Edit</button>
            <button type="button" onclick="confirmDeletePosTransaction('${safeId}')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border border-rose-200/70 dark:border-rose-800/60">Hapus</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function openPosTxDetailModal(trxId) {
  const trx = (state?.transactions || []).find(t => t.id === trxId);
  if (!trx) return;
  const modal = document.getElementById('pos-tx-detail-modal');
  const subEl = document.getElementById('pos-detail-subtitle');
  const bodyEl = document.getElementById('pos-detail-body');
  if (!modal || !subEl || !bodyEl) return;

  subEl.textContent = `${trx.id} • ${formatReceiptDateTime(trx)}`;
  const itemsHtml = (trx.items || []).map(i => {
    const qty = Number(i.qty) || 0;
    const price = Number(i.sellPrice) || 0;
    return `
      <div class="flex items-center justify-between gap-2 py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-none">
        <div>
          <p class="font-bold text-slate-900 dark:text-white">${escapeHtml(i.name)}</p>
          <p class="text-[11px] text-slate-500 tabular-nums">${qty} x ${formatRupiah(price)}${i.signa && i.signa !== '-' ? ' • Signa: ' + escapeHtml(i.signa) : ''}</p>
        </div>
        <span class="font-bold tabular-nums">${formatRupiah(qty * price)}</span>
      </div>
    `;
  }).join('') || `<p class="text-slate-400">Tidak ada rincian item.</p>`;

  bodyEl.innerHTML = `
    <div class="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
      <div><span class="text-slate-500">Pelanggan:</span> <strong>${escapeHtml(trx.customer || 'Umum')}</strong></div>
      <div><span class="text-slate-500">Metode Bayar:</span> <strong>${escapeHtml(trx.paymentMethod || 'Tunai')}</strong></div>
      <div><span class="text-slate-500">Petugas:</span> <strong>${escapeHtml(trx.staffName || '-')}</strong></div>
      <div><span class="text-slate-500">Diskon:</span> <strong class="tabular-nums">${formatRupiah(trx.discount || 0)}</strong></div>
    </div>
    <div class="rounded-xl border border-slate-200 dark:border-slate-800 p-3">${itemsHtml}</div>
    <div class="rounded-xl bg-brand-50/70 dark:bg-brand-950/30 border border-brand-200/70 dark:border-brand-800/60 p-3 space-y-1">
      <div class="flex justify-between font-extrabold text-sm"><span>Total Transaksi</span><span class="text-brand-700 dark:text-brand-300 tabular-nums">${formatRupiah(trx.total)}</span></div>
      <div class="flex justify-between text-[11px] text-slate-600 dark:text-slate-300 tabular-nums"><span>Dibayar: ${formatRupiah(trx.cashReceived ?? trx.total)}</span><span>Kembali: ${formatRupiah(trx.change ?? 0)}</span></div>
    </div>
  `;

  const rcptBtn = document.getElementById('pos-detail-receipt-btn');
  const editBtn = document.getElementById('pos-detail-edit-btn');
  if (rcptBtn) rcptBtn.onclick = () => openReceiptModal(trx.id);
  if (editBtn) editBtn.onclick = () => {
    closePosTxDetailModal();
    openPosTxEditModal(trx.id);
  };

  modal.classList.remove('hidden');
}

function closePosTxDetailModal() {
  document.getElementById('pos-tx-detail-modal')?.classList.add('hidden');
}

let _posEditDraftItems = [];

function openPosTxEditModal(trxId) {
  const trx = (state?.transactions || []).find(t => t.id === trxId);
  if (!trx) return;
  document.getElementById('pos-edit-trx-id').value = trx.id;
  document.getElementById('pos-edit-trx-id-label').textContent = `No. Struk: ${trx.id}`;
  document.getElementById('pos-edit-customer').value = trx.customer || 'Umum';
  document.getElementById('pos-edit-payment').value = trx.paymentMethod || 'Tunai';
  document.getElementById('pos-edit-discount').value = String(Number(trx.discount) || 0);
  document.getElementById('pos-edit-cash').value = String(Number(trx.cashReceived ?? trx.total) || 0);

  _posEditDraftItems = (trx.items || []).map(i => ({ ...i, qty: Number(i.qty) || 0, sellPrice: Number(i.sellPrice) || 0, buyPrice: Number(i.buyPrice) || 0 }));
  renderPosEditItemsTable();
  recalcPosEditSummary();
  document.getElementById('pos-tx-edit-modal')?.classList.remove('hidden');
}

function closePosTxEditModal() {
  document.getElementById('pos-tx-edit-modal')?.classList.add('hidden');
  _posEditDraftItems = [];
}

function renderPosEditItemsTable() {
  const tbody = document.getElementById('pos-edit-items-tbody');
  if (!tbody) return;
  if (!_posEditDraftItems.length) {
    tbody.innerHTML = `<tr><td colspan="4" class="py-5 text-center text-slate-400">Tidak ada item.</td></tr>`;
    return;
  }
  tbody.innerHTML = _posEditDraftItems.map((it, idx) => {
    const sub = (Number(it.qty) || 0) * (Number(it.sellPrice) || 0);
    return `
      <tr>
        <td class="py-2 px-3 font-semibold text-left col-med-name">${escapeHtml(it.name)}</td>
        <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(it.sellPrice)}</td>
        <td class="py-2 px-3 text-center">
          <input type="number" min="0" step="any" value="${Number(it.qty) || 0}" onchange="updatePosEditItemQty(${idx}, this.value)"
            class="w-20 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-center text-xs tabular-nums" />
        </td>
        <td class="py-2 px-3 font-bold tabular-nums text-center">${formatRupiah(sub)}</td>
      </tr>
    `;
  }).join('');
}

function updatePosEditItemQty(idx, val) {
  if (!_posEditDraftItems[idx]) return;
  const n = Math.max(0, Number(val) || 0);
  _posEditDraftItems[idx].qty = n;
  renderPosEditItemsTable();
  recalcPosEditSummary();
}

function getPosEditNewTotal() {
  const subtotal = _posEditDraftItems.reduce((s, i) => s + ((Number(i.qty) || 0) * (Number(i.sellPrice) || 0)), 0);
  const discount = Math.max(0, Number(document.getElementById('pos-edit-discount')?.value) || 0);
  const rxFee = 0;
  return Math.max(0, subtotal - discount + rxFee);
}

function enforcePosEditCashMin() {
  const newTotal = getPosEditNewTotal();
  const cashInp = document.getElementById('pos-edit-cash');
  if (!cashInp) return;
  cashInp.min = String(newTotal);
  const raw = String(cashInp.value ?? '').trim();
  const cashVal = raw === '' ? 0 : Math.max(0, Number(raw) || 0);
  if (cashVal < newTotal) {
    cashInp.value = String(newTotal);
  }
  recalcPosEditSummary();
}

function recalcPosEditSummary() {
  const newTotal = getPosEditNewTotal();
  const cashInp = document.getElementById('pos-edit-cash');
  if (cashInp) cashInp.min = String(newTotal);
  const raw = String(cashInp?.value ?? '').trim();
  const cashVal = raw === '' ? 0 : Math.max(0, Number(raw) || 0);
  const isInsufficient = cashVal < newTotal;
  const changeVal = Math.max(0, cashVal - newTotal);

  if (cashInp) {
    cashInp.classList.toggle('border-rose-500', isInsufficient);
    cashInp.classList.toggle('ring-2', isInsufficient);
    cashInp.classList.toggle('ring-rose-500/30', isInsufficient);
  }

  const totEl = document.getElementById('pos-edit-new-total');
  const chgEl = document.getElementById('pos-edit-change');
  if (totEl) totEl.textContent = formatRupiah(newTotal);
  if (chgEl) {
    chgEl.textContent = isInsufficient ? `Kurang ${formatRupiah(newTotal - cashVal)}` : formatRupiah(changeVal);
    chgEl.classList.toggle('text-rose-600', isInsufficient);
  }
}

function saveEditedTransaction(event) {
  event.preventDefault();
  const trxId = document.getElementById('pos-edit-trx-id')?.value;
  const idx = (state?.transactions || []).findIndex(t => t.id === trxId);
  if (idx === -1) return;

  const trx = state.transactions[idx];
  const oldItems = Array.isArray(trx.items) ? trx.items : [];
  const newItems = _posEditDraftItems.filter(i => (Number(i.qty) || 0) > 0);
  const rxFee = Number(trx.rxFee) || 0;
  const discount = Math.max(0, Number(document.getElementById('pos-edit-discount')?.value) || 0);
  const subtotal = newItems.reduce((s, i) => s + ((Number(i.qty) || 0) * (Number(i.sellPrice) || 0)), 0);
  const newTotal = Math.max(0, subtotal - discount + rxFee);
  const rawCashInput = document.getElementById('pos-edit-cash')?.value;
  const cashVal = rawCashInput === '' || rawCashInput === null || rawCashInput === undefined
    ? newTotal
    : Math.max(0, Number(rawCashInput) || 0);

  if (cashVal < newTotal) {
    recalcPosEditSummary();
    if (typeof showToast === 'function') {
      showToast(`Jumlah Bayar (${formatRupiah(cashVal)}) tidak boleh lebih kecil dari Total Baru (${formatRupiah(newTotal)}).`, 'error');
    }
    return;
  }

  // Kembalikan stok dari item transaksi lama terlebih dahulu
  oldItems.forEach(oldIt => {
    if (oldIt.isServiceFee) return;
    const med = state.medicines.find(m => m.id === oldIt.id);
    if (med) {
      med.stock = (Number(med.stock) || 0) + (Number(oldIt.qty) || 0);
    }
  });

  // Kurangi stok sesuai item transaksi baru & catat mutasi koreksi jika ada perubahan qty
  const oldQtyMap = new Map();
  oldItems.forEach(o => {
    if (!o.isServiceFee) oldQtyMap.set(o.id, (oldQtyMap.get(o.id) || 0) + (Number(o.qty) || 0));
  });
  const newQtyMap = new Map();
  newItems.forEach(n => {
    if (!n.isServiceFee) newQtyMap.set(n.id, (newQtyMap.get(n.id) || 0) + (Number(n.qty) || 0));
  });

  const oldMetaMap = new Map();
  oldItems.forEach(o => {
    if (o.isServiceFee) return;
    const prev = oldMetaMap.get(o.id) || { batch: '', expiryDate: '' };
    oldMetaMap.set(o.id, {
      batch: prev.batch || String(o.batch || '').trim(),
      expiryDate: prev.expiryDate || String(o.expiryDate || o.ed || '').trim()
    });
  });
  const newMetaMap = new Map();
  newItems.forEach(n => {
    if (n.isServiceFee) return;
    const prev = newMetaMap.get(n.id) || { batch: '', expiryDate: '' };
    newMetaMap.set(n.id, {
      batch: prev.batch || String(n.batch || '').trim(),
      expiryDate: prev.expiryDate || String(n.expiryDate || n.ed || '').trim()
    });
  });

  const allMedIds = new Set([...oldQtyMap.keys(), ...newQtyMap.keys()]);
  allMedIds.forEach(medId => {
    const med = state.medicines.find(m => m.id === medId);
    const oldQ = oldQtyMap.get(medId) || 0;
    const newQ = newQtyMap.get(medId) || 0;
    if (med) {
      med.stock = Math.max(0, (Number(med.stock) || 0) - newQ);
      const diff = newQ - oldQ;
      const nMeta = newMetaMap.get(medId) || {};
      const oMeta = oldMetaMap.get(medId) || {};
      const corrBatch = nMeta.batch || oMeta.batch || String(med.batch || '').trim() || '';
      const corrEd = nMeta.expiryDate || oMeta.expiryDate || String(med.expiryDate || '').trim() || '';
      if (diff > 0) {
        logStockMovement(med.id, trxId, 'Keluar', `Koreksi edit transaksi ${trxId}`, 0, diff, med.stock, corrBatch, corrEd);
      } else if (diff < 0) {
        logStockMovement(med.id, trxId, 'Masuk', `Koreksi edit transaksi ${trxId}`, Math.abs(diff), 0, med.stock, corrBatch, corrEd);
      }
    }
  });

  const newHpp = newItems.reduce((s, i) => s + ((Number(i.qty) || 0) * (Number(i.buyPrice) || 0)), 0);
  const cashReceived = cashVal;
  const change = Math.max(0, cashReceived - newTotal);

  state.transactions[idx] = {
    ...trx,
    customer: String(document.getElementById('pos-edit-customer')?.value || '').trim() || 'Umum',
    paymentMethod: String(document.getElementById('pos-edit-payment')?.value || trx.paymentMethod || 'Tunai'),
    discount,
    total: newTotal,
    hppTotal: newHpp,
    cashReceived,
    change,
    items: newItems
  };

  saveState();
  closePosTxEditModal();
  refreshAllViews(false);
  renderPosSalesHistoryModal();
  updatePosTodayTxBadge();
  showToast(`Transaksi ${trxId} diperbarui & stok disesuaikan.`);
}

function confirmDeletePosTransaction(trxId) {
  requestConfirmAction(
    'Hapus Transaksi Penjualan',
    `Hapus transaksi ${trxId}? Stok obat terkait akan dikembalikan otomatis.`,
    () => deletePosTransaction(trxId),
    'danger'
  );
}

function deletePosTransaction(trxId) {
  const idx = (state?.transactions || []).findIndex(t => t.id === trxId);
  if (idx === -1) return;
  const trx = state.transactions[idx];

  (trx.items || []).forEach(it => {
    if (it.isServiceFee) return;
    const med = state.medicines.find(m => m.id === it.id);
    if (med) {
      med.stock = (Number(med.stock) || 0) + (Number(it.qty) || 0);
      logStockMovement(med.id, trxId, 'Masuk', `Batal/Hapus transaksi ${trxId}`, Number(it.qty) || 0, 0, med.stock, it.batch || med.batch || '', it.expiryDate || med.expiryDate || '');
    }
  });

  state.transactions.splice(idx, 1);
  saveState();
  refreshAllViews(false);
  renderPosSalesHistoryModal();
  updatePosTodayTxBadge();
  showToast(`Transaksi ${trxId} dihapus & stok dikembalikan.`);
}

function closeReceiptModal() {
  document.getElementById('receipt-modal').classList.add('hidden');
}

function printReceiptModal() {
  const sheet = document.getElementById('print-report-sheet');
  const prevTitle = document.title;
  document.title = ' ';
  sheet.innerHTML = `<div class="max-w-sm mx-auto">${document.getElementById('receipt-content').innerHTML}</div>`;
  sheet.classList.remove('hidden');
  window.print();
  sheet.classList.add('hidden');
  document.title = prevTitle;
}

/**
 * =========================================================================
 * INVENTORY (OBAT & STOK)
 * =========================================================================
 */
function openMedicineStockCard(medId, medObj) {
  if (!medId) return;
  if (medObj && typeof medObj === 'object' && Array.isArray(state.medicines)) {
    const exists = state.medicines.some(x => String(x.id) === String(medId));
    if (!exists) {
      state.medicines.push(medObj);
    }
  }
  const searchInp = document.getElementById('sc-medicine-search');
  if (searchInp) searchInp.value = '';
  switchView('stock-card');
  const sel = document.getElementById('sc-medicine-select');
  if (sel) {
    let opt = Array.from(sel.options).find(o => String(o.value) === String(medId));
    if (!opt) {
      const found = (state.medicines || []).find(x => String(x.id) === String(medId)) || medObj;
      if (found) {
        opt = document.createElement('option');
        opt.value = String(found.id);
        opt.textContent = `${found.name || '-'} (${found.sku || '-'})`;
        sel.appendChild(opt);
      }
    }
    sel.value = String(medId);
  }
  if (typeof renderStockCard === 'function') {
    renderStockCard();
  }
}

function renderInventoryTable() {
  const q = (document.getElementById('inv-search')?.value || '').toLowerCase().trim();
  const cat = document.getElementById('inv-category-filter')?.value || '';
  const statusFilter = document.getElementById('inv-status-filter')?.value || '';
  const priceModeFilter = document.getElementById('inv-pricemode-filter')?.value || '';

  const filtered = (state.medicines || []).filter(m => {
    const st = getStockStatus(m).label;
    const pMode = m.priceMode === 'manual' ? 'manual' : 'auto';
    const matchQ = !q
      || String(m.name || '').toLowerCase().includes(q)
      || String(m.sku || '').toLowerCase().includes(q)
      || String(m.activeIngredient || '').toLowerCase().includes(q)
      || String(m.notes || '').toLowerCase().includes(q);
    const matchCat = !cat || m.category === cat;
    const matchSt = !statusFilter || st === statusFilter;
    const matchPm = !priceModeFilter || pMode === priceModeFilter;
    return matchQ && matchCat && matchSt && matchPm;
  });

  const tbody = document.getElementById('inventory-tbody');
  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="10" class="py-6 text-center text-xs text-slate-400">Tidak ada obat.</td></tr>`;
    return;
  }

  const ICON_STOCK_CARD = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"/></svg>`;

  tbody.innerHTML = filtered.map(rawM => {
    const effStock = typeof getEffectiveMedicineStock === 'function' ? getEffectiveMedicineStock(rawM) : (Number(rawM.stock) || 0);
    if (typeof reconcileMedicineBatchesToStock === 'function') {
      reconcileMedicineBatchesToStock(rawM, effStock);
    }
    const m = { ...rawM, stock: effStock, batches: Array.isArray(rawM.batches) ? rawM.batches : rawM.batches };
    const st = getStockStatus(m);
    const isManual = String(m.priceMode || '').toLowerCase() === 'manual';
    const modeBadge = isManual
      ? `<span class="inline-block mt-0.5 px-1.5 py-0.2 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">Manual</span>`
      : `<span class="inline-block mt-0.5 px-1.5 py-0.2 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">Otomatis</span>`;
    return `
      <tr>
        <td class="py-2.5 pr-2 font-mono text-xs font-semibold text-center">${escapeHtml(m.sku)}</td>
        <td class="py-2.5 px-2 font-semibold text-slate-900 dark:text-white text-left col-med-name">
          <div>${escapeHtml(m.name)}</div>
          ${String(m.notes || '').trim() ? `<div class="text-[11px] font-normal text-slate-500 dark:text-slate-400 mt-0.5">${escapeHtml(String(m.notes).trim())}</div>` : ''}
        </td>
        <td class="py-2.5 px-2 text-xs text-center">${escapeHtml(m.category || '-')}</td>
        <td class="py-2.5 px-2 text-xs text-center">
          <div>${escapeHtml(m.unit || 'Strip')}</div>
          ${getMedUnitFactor(m) > 1 ? `<div class="text-[10px] text-slate-400">1 ${escapeHtml(getMedPurchaseUnitName(m))} = ${getMedUnitFactor(m)} ${escapeHtml(m.unit || 'Strip')}</div>` : ''}
        </td>
        <td class="py-2.5 px-2 font-bold tabular-nums text-center">
          <div>${effStock.toLocaleString('id-ID')} <span class="text-[11px] font-semibold text-slate-500 dark:text-slate-400">${escapeHtml(m.unit || 'Strip')}</span></div>
          ${formatDetailedStockSubHtml(m, effStock)}
        </td>
        <td class="py-2.5 px-2 tabular-nums text-xs text-center">${formatRupiah(m.buyPrice)}</td>
        <td class="py-2.5 px-2 tabular-nums text-center">
          <div class="font-bold text-brand-700 dark:text-brand-400">${formatRupiah(m.sellPrice)}</div>
          <div>${modeBadge}</div>
        </td>
        <td class="py-2.5 px-2 text-xs tabular-nums text-center">${escapeHtml(formatDateDDMMYYYY(m.expiryDate))}</td>
        <td class="py-2.5 px-2 text-center"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold ${st.badgeClass}">${st.label}</span></td>
        <td class="py-2.5 pl-2 whitespace-nowrap space-x-1 text-left col-med-name">
          ${iconActionBtn('Kartu Stok', 'text-emerald-600', `openMedicineStockCard('${escapeHtml(m.id)}')`, ICON_STOCK_CARD)}
          ${iconActionBtn('Edit', 'text-sky-600', `requestConfirmAction('Konfirmasi Ubah Obat', 'Buka form ubah/edit untuk ${escapeHtml(m.name)} (${escapeHtml(m.sku)})?', () => openMedicineModal('${escapeHtml(m.id)}'), 'warning')`, ICON_EDIT)}
          ${iconActionBtn('Hapus', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus Obat', 'Hapus obat ${escapeHtml(m.name)} (${escapeHtml(m.sku)})?', () => deleteMedicine('${escapeHtml(m.id)}'), 'danger')`, ICON_DELETE)}
        </td>
      </tr>
    `;
  }).join('');
}

function setMedicineEditLockState(isLocked) {
  const skuEl = document.getElementById('med-sku');
  const stockEl = document.getElementById('med-stock');
  const locked = Boolean(isLocked);

  if (skuEl) {
    skuEl.readOnly = true;
    skuEl.setAttribute('readonly', 'readonly');
    skuEl.classList.add('cursor-not-allowed');
  }
  if (stockEl) {
    stockEl.readOnly = locked;
    stockEl.disabled = locked;
    stockEl.classList.toggle('opacity-70', locked);
    stockEl.classList.toggle('cursor-not-allowed', locked);
  }
}

function openMedicineModal(medId = null) {
  populateCategoryDropdowns();
  document.getElementById('medicine-form').reset();
  const stagedIdxEl = document.getElementById('med-edit-staged-idx');
  if (stagedIdxEl) stagedIdxEl.value = '';

  if (medId) {
    const med = state.medicines.find(m => m.id === medId);
    if (!med) return;
    document.getElementById('med-modal-title').textContent = 'Edit Obat';
    document.getElementById('med-edit-id').value = med.id;
    document.getElementById('med-sku').value = med.sku || '';
    document.getElementById('med-name').value = med.name || '';
    document.getElementById('med-category').value = med.category || state.categories[0]?.name || '';
    document.getElementById('med-unit').value = med.unit || 'Strip';
    document.getElementById('med-purchase-unit').value = med.purchaseUnit || 'Box';
    document.getElementById('med-unit-conv').value = Math.max(1, parseInt(med.unitConversion, 10) || 1);
    document.getElementById('med-stock').value = Number(med.stock) || 0;
    updateMedicineModalMinMaxPreview(med);
    document.getElementById('med-expiry').value = med.expiryDate || '';
    if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('med-expiry');
    document.getElementById('med-buy-price').value = Number(med.buyPrice) || 0;
    document.getElementById('med-price-mode').value = med.priceMode || 'auto';
    document.getElementById('med-sell-price').value = Number(med.sellPrice) || 0;
    document.getElementById('med-batch').value = med.batch || '';
    document.getElementById('med-notes').value = med.notes || '';
    setMedicineEditLockState(true);
    onMedicinePricingInputChange(false);
  } else {
    setMedicineEditLockState(false);
    document.getElementById('med-modal-title').textContent = 'Tambah Obat';
    document.getElementById('med-edit-id').value = '';
    document.getElementById('med-sku').value = generateNextSku();
    document.getElementById('med-category').value = state.categories[0]?.name || 'Obat Bebas';
    document.getElementById('med-unit').value = 'Strip';
    document.getElementById('med-purchase-unit').value = 'Box';
    document.getElementById('med-unit-conv').value = 1;
    document.getElementById('med-price-mode').value = 'auto';
    updateMedicineModalMinMaxPreview(null);
    if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('med-expiry');
    onMedicinePricingInputChange(true);
  }

  if (typeof checkManualMedicineDuplicateName === 'function') {
    checkManualMedicineDuplicateName();
  }
  document.getElementById('medicine-modal').classList.remove('hidden');
}

function normalizeMedicineNameKey(rawName) {
  return String(rawName || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

function findDuplicateMedicineByName(rawName, excludeMedId = '') {
  const targetKey = normalizeMedicineNameKey(rawName);
  if (!targetKey) return null;
  return (state.medicines || []).find(m =>
    String(m.id || '') !== String(excludeMedId || '') &&
    normalizeMedicineNameKey(m.name) === targetKey
  ) || null;
}

function checkManualMedicineDuplicateName() {
  const nameInp = document.getElementById('med-name');
  const warnEl = document.getElementById('med-name-dup-warn');
  if (!nameInp || !warnEl) return null;

  const stagedRaw = document.getElementById('med-edit-staged-idx')?.value;
  const isStagedEdit = stagedRaw !== undefined && stagedRaw !== '';
  const editId = document.getElementById('med-edit-id')?.value || '';
  const val = (nameInp.value || '').trim();

  if (isStagedEdit || !val) {
    warnEl.textContent = '';
    warnEl.classList.add('hidden');
    nameInp.classList.remove('border-rose-500', 'dark:border-rose-500', 'focus:ring-rose-500');
    return null;
  }

  const dupMed = findDuplicateMedicineByName(val, editId);
  if (dupMed) {
    warnEl.textContent = `Nama obat "${dupMed.name}" (${dupMed.sku || '-'}) sudah ada di aplikasi dan tidak boleh sama.`;
    warnEl.classList.remove('hidden');
    nameInp.classList.add('border-rose-500', 'dark:border-rose-500', 'focus:ring-rose-500');
    return dupMed;
  } else {
    warnEl.textContent = '';
    warnEl.classList.add('hidden');
    nameInp.classList.remove('border-rose-500', 'dark:border-rose-500', 'focus:ring-rose-500');
    return null;
  }
}

function closeMedicineModal() {
  document.getElementById('medicine-modal').classList.add('hidden');
}

function onMedicinePricingInputChange(forceAutoCalc) {
  const mode = document.getElementById('med-price-mode').value;
  const buyPrice = Math.max(0, Number(document.getElementById('med-buy-price').value) || 0);
  const catVal = document.getElementById('med-category').value;
  const sellInput = document.getElementById('med-sell-price');
  const hintEl = document.getElementById('med-sell-formula-hint');
  const ppnPct = getActivePpnPct();
  const mkPct = getCategoryMarkup(catVal);

  if (mode === 'auto') {
    sellInput.readOnly = true;
    sellInput.classList.add('opacity-80');
    sellInput.value = computeStandardSellPrice(buyPrice, catVal);
    if (hintEl) hintEl.textContent = `PPN ${ppnPct}% + Markup ${mkPct}%`;
  } else {
    sellInput.readOnly = false;
    sellInput.classList.remove('opacity-80');
    if (forceAutoCalc && (!Number(sellInput.value) || Number(sellInput.value) === 0)) {
      sellInput.value = buyPrice;
    }
    if (hintEl) hintEl.textContent = 'Harga manual';
  }
}

(function attachMedicineFormSubmitWithDuplicateGuard() {
  const form = document.getElementById('medicine-form');
  if (!form) return;
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (typeof form.reportValidity === 'function' && !form.reportValidity()) return;

    const stagedRaw = document.getElementById('med-edit-staged-idx')?.value;
    const isStagedEdit = stagedRaw !== undefined && stagedRaw !== '';
    const editId = document.getElementById('med-edit-id')?.value || '';
    const nameVal = (document.getElementById('med-name')?.value || '').trim();

    if (!isStagedEdit && nameVal) {
      const dupMed = findDuplicateMedicineByName(nameVal, editId);
      if (dupMed) {
        checkManualMedicineDuplicateName();
        const nameInp = document.getElementById('med-name');
        if (nameInp) nameInp.focus();
        showToast(`Nama obat "${dupMed.name}" sudah ada di aplikasi, tidak boleh sama, dan tidak bisa disimpan.`, 'error');
        return;
      }
    }

    const msg = isStagedEdit
      ? 'Simpan perubahan item obat di pratinjau import?'
      : (editId ? 'Simpan perubahan data obat ini?' : 'Simpan obat baru ke daftar stok?');
    requestConfirmAction('Konfirmasi Simpan Obat', msg, () => handleSaveMedicineFormSubmit(e), 'primary');
  });
})();

function handleSaveMedicineFormSubmit(e) {
  if (e && typeof e.preventDefault === 'function') e.preventDefault();
  const stagedRaw = document.getElementById('med-edit-staged-idx')?.value;
  const isStagedEdit = stagedRaw !== undefined && stagedRaw !== '';
  const stagedIdx = isStagedEdit ? parseInt(stagedRaw, 10) : -1;
  const editId = document.getElementById('med-edit-id').value;
  const reserved = new Set();
  state.medicines.forEach(m => {
    if (m.id !== editId && m.sku) reserved.add(String(m.sku).trim().toUpperCase());
  });
  if (isStagedEdit && Array.isArray(stagedImportRows)) {
    stagedImportRows.forEach((r, idx) => {
      if (idx !== stagedIdx && r && r.sku) reserved.add(String(r.sku).trim().toUpperCase());
    });
  }

  if (Array.isArray(state.medicines)) {
    state.medicines.forEach(m => {
      if (m && m.sku) reserved.add(String(m.sku).trim().toUpperCase());
    });
  }
  const existingMedForLock = (!isStagedEdit && editId)
    ? (state.medicines || []).find(m => String(m.id) === String(editId))
    : null;
  const prevStagedRowForSku = (isStagedEdit && Array.isArray(stagedImportRows) && stagedIdx >= 0 && stagedIdx < stagedImportRows.length)
    ? stagedImportRows[stagedIdx]
    : null;
  const existingStagedSku = prevStagedRowForSku ? String(prevStagedRowForSku.sku || '').trim().toUpperCase() : '';
  let rawSku = existingMedForLock
    ? String(existingMedForLock.sku || '').trim().toUpperCase()
    : ((existingStagedSku && !reserved.has(existingStagedSku)) ? existingStagedSku : generateNextSku(reserved));
  if (!rawSku || (!existingMedForLock && reserved.has(rawSku))) {
    rawSku = generateNextSku(reserved);
  }

  const name = (document.getElementById('med-name').value || '').trim();
  if (!name) return;

  if (!isStagedEdit) {
    const dupMed = findDuplicateMedicineByName(name, editId);
    if (dupMed) {
      checkManualMedicineDuplicateName();
      showToast(`Nama obat "${dupMed.name}" sudah ada di aplikasi, tidak boleh sama, dan tidak bisa disimpan.`, 'error');
      return;
    }
  }

  const existingItem = editId ? (state.medicines || []).find(m => String(m.id) === String(editId)) : null;
  const buyPrice = Math.max(0, Number(document.getElementById('med-buy-price').value) || 0);
  const priceMode = document.getElementById('med-price-mode').value;
  const category = document.getElementById('med-category').value;
  let sellPrice = Math.max(0, Number(document.getElementById('med-sell-price').value) || 0);
  if (priceMode === 'auto') {
    sellPrice = computeStandardSellPrice(buyPrice, category);
  }

  const payload = {
    id: editId || ('med-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6)),
    sku: rawSku,
    name,
    category,
    unit: (document.getElementById('med-unit').value || '').trim() || 'Strip',
    purchaseUnit: (document.getElementById('med-purchase-unit')?.value || '').trim() || 'Box',
    unitConversion: Math.max(1, parseInt(document.getElementById('med-unit-conv')?.value, 10) || 1),
    stock: existingMedForLock
      ? Math.max(0, parseInt(existingMedForLock.stock, 10) || 0)
      : Math.max(0, parseInt(document.getElementById('med-stock').value, 10) || 0),
    minStock: isStagedEdit
      ? (Number(stagedImportRows?.[stagedIdx]?.minStock) || 0)
      : (Number(existingItem?.minStock) || 0),
    maxStock: isStagedEdit
      ? (Number(stagedImportRows?.[stagedIdx]?.maxStock) || 0)
      : (Number(existingItem?.maxStock) || 0),
    buyPrice,
    sellPrice,
    priceMode,
    batch: (document.getElementById('med-batch').value || '').trim(),
    expiryDate: document.getElementById('med-expiry').value || getDaysFromNowISO(365),
    notes: (document.getElementById('med-notes').value || '').trim()
  };

  if (isStagedEdit && Array.isArray(stagedImportRows) && stagedIdx >= 0 && stagedIdx < stagedImportRows.length) {
    const prevStaged = stagedImportRows[stagedIdx] || {};
    stagedImportRows[stagedIdx] = {
      ...prevStaged,
      ...payload,
      id: prevStaged.id || payload.id
    };
    const stagedIdxEl = document.getElementById('med-edit-staged-idx');
    if (stagedIdxEl) stagedIdxEl.value = '';
    closeMedicineModal();
    if (typeof renderImportPreviewTable === 'function') renderImportPreviewTable();
    showToast(`Data pratinjau "${payload.name}" diperbarui.`);
    return;
  } else if (editId) {
    const idx = state.medicines.findIndex(m => m.id === editId);
    if (idx !== -1) {
      const prevMed = state.medicines[idx];
      const prevStock = Number(prevMed.stock) || 0;
      const nextStock = Number(payload.stock) || 0;
      const stockDiff = nextStock - prevStock;
      if (!Array.isArray(payload.batches) && Array.isArray(prevMed.batches)) {
        payload.batches = prevMed.batches.map(b => ({ ...b, buyPrice: payload.buyPrice }));
      }
      recordSellPriceHistory(payload, prevMed.buyPrice, payload.buyPrice, prevMed.sellPrice, payload.sellPrice, 'Edit Obat');
      state.medicines[idx] = payload;
      if (stockDiff !== 0) {
        logStockMovement(
          payload.id,
          payload.sku || 'EDIT-OBAT',
          stockDiff > 0 ? 'Masuk' : 'Keluar',
          `Edit Data Obat (${prevStock} -> ${nextStock})`,
          stockDiff > 0 ? stockDiff : 0,
          stockDiff < 0 ? Math.abs(stockDiff) : 0,
          nextStock,
          payload.batch || '',
          payload.expiryDate || ''
        );
      }
    }
    showToast('Obat diperbarui.');
  } else {
    if ((Number(payload.stock) || 0) > 0 && typeof ensureMedicineBatches === 'function') {
      ensureMedicineBatches(payload);
    }
    state.medicines.unshift(payload);
    logStockMovement(
      payload.id,
      payload.sku,
      'Masuk',
      'Obat baru',
      payload.stock,
      0,
      payload.stock,
      payload.batch || '',
      payload.expiryDate || ''
    );
    showToast('Obat ditambahkan.');
  }

  closeMedicineModal();
  if (typeof refreshAllViews === 'function') {
    refreshAllViews(true);
  }
  if (typeof window.renderInventoryTable === 'function') {
    window.renderInventoryTable();
  }
  if (typeof window.renderPosCatalog === 'function') {
    window.renderPosCatalog();
  }
  (async () => {
    try {
      if (typeof saveState === 'function') {
        await saveState();
      }
      if (typeof refreshAllViews === 'function') {
        refreshAllViews(true);
      }
      if (typeof window.renderInventoryTable === 'function') {
        window.renderInventoryTable();
      }
    } catch (err) {
      console.error('Gagal menyimpan data obat:', err);
      if (typeof showToast === 'function') {
        showToast('Gagal menyimpan data obat ke SQLite.', 'error');
      }
    }
  })();
}

function deleteMedicine(medId) {
  const med = (state.medicines || []).find(m => m.id === medId);
  if (!med) return;
  state.medicines = (state.medicines || []).filter(m => m.id !== medId);
  if (typeof soDraftMap === 'object' && soDraftMap && medId in soDraftMap) {
    delete soDraftMap[medId];
  }
  if (state.liveSoSession && typeof state.liveSoSession.items === 'object' && state.liveSoSession.items && medId in state.liveSoSession.items) {
    delete state.liveSoSession.items[medId];
  }
  saveState();
  refreshAllViews();
  showToast(`${med.name} dihapus.`);
}

/**
 * =========================================================================
 * PEMESANAN OBAT (SP TANPA HARGA), .DOCX & PENERIMAAN OBAT
 * =========================================================================
 */
const SP_TYPE_CODES = {
  'SP Reguler': 'SPR',
  'SP Narkotika': 'SPN',
  'SP Psikotropika': 'SPP',
  'SP Prekursor': 'SPK',
  'SP OOT': 'SPO'
};

function getNextSpNumber(spType = null) {
  const chosenType = spType || document.getElementById('sp-type-select')?.value || 'SP Reguler';
  const code = SP_TYPE_CODES[chosenType] || 'SP';
  const rawDate = (document.getElementById('sp-date-input')?.value || '').trim() || getTodayISO();
  const dateCompact = rawDate.replace(/-/g, '');
  const prefix = `${code}-${dateCompact}-`;
  let maxSeq = 0;
  (Array.isArray(state?.purchaseOrders) ? state.purchaseOrders : []).forEach(sp => {
    const idStr = String(sp?.id || '').trim();
    if (idStr.startsWith(prefix)) {
      const tail = idStr.slice(prefix.length);
      const num = parseInt(tail, 10);
      if (Number.isFinite(num) && num > maxSeq) maxSeq = num;
    }
  });
  return `${prefix}${String(maxSeq + 1).padStart(2, '0')}`;
}

function isSpTypeRequiresActiveIngredient(spType) {
  const t = String(spType || 'SP Reguler').trim().toLowerCase();
  return t !== 'sp reguler';
}

function updateSpNumberPreview() {
  const spType = document.getElementById('sp-type-select')?.value || 'SP Reguler';
  const numEl = document.getElementById('sp-draft-number');
  if (numEl) numEl.textContent = getNextSpNumber(spType);
  const apoEl = document.getElementById('sp-apoteker-preview');
  const siaEl = document.getElementById('sp-sia-preview');
  const sipaEl = document.getElementById('sp-sipa-preview');
  if (apoEl) apoEl.textContent = state.settings.apotekerName || '-';
  if (siaEl) siaEl.textContent = state.settings.siaNumber || '-';
  if (sipaEl) sipaEl.textContent = state.settings.sipaNumber || '-';
  if (typeof renderSpDraftTableOnly === 'function') {
    renderSpDraftTableOnly();
  }
}

function renderSpMedicineOptions() {
  const sel = document.getElementById('sp-med-select');
  if (!sel) return;
  const prev = sel.value;
  const q = (document.getElementById('sp-med-search')?.value || '').toLowerCase().trim();
  const list = state.medicines.filter(m =>
    !q || String(m.name).toLowerCase().includes(q) || String(m.sku).toLowerCase().includes(q)
  );
  sel.innerHTML = list.map(m =>
    `<option value="${escapeHtml(m.id)}">${escapeHtml(m.sku)} — ${escapeHtml(m.name)} (${Number(m.stock) || 0})</option>`
  ).join('');
  if (prev && list.some(m => m.id === prev)) sel.value = prev;
}

function createSpFromReorderRecommendations() {
  if (typeof switchMainTab === 'function') {
    switchMainTab('procurement');
  }
  if (typeof setProcurementSubTab === 'function') {
    setProcurementSubTab('po');
  }
  quickFillLowStockToSpDraft();
}

function quickFillLowStockToSpDraft() {
  let added = 0;
  state.medicines.forEach(m => {
    const stock = Number(m.stock) || 0;
    const mm = getEffectiveMinMax(m);
    const minSt = mm.minStock;
    const maxSt = Math.max(minSt, mm.maxStock);
    if (stock <= minSt && !spDraftItems.some(i => i.medicineId === m.id)) {
      const factor = getMedUnitFactor(m);
      const spUnit = factor > 1 ? getMedPurchaseUnitName(m) : getMedSellUnitName(m);
      const neededBase = Math.max(1, maxSt - stock);
      const qtyInSpUnit = factor > 1 ? Math.max(1, Math.ceil(neededBase / factor)) : neededBase;
      spDraftItems.push({
        medicineId: m.id,
        sku: m.sku,
        name: m.name,
        unit: spUnit,
        sellUnit: getMedSellUnitName(m),
        unitConversion: factor,
        qtyOrdered: qtyInSpUnit,
        qtyReceived: 0,
        defaultBuyPrice: Number(m.buyPrice) || 0
      });
      added += 1;
    }
  });
  if (!added) {
    showToast('Tidak ada stok menipis.', 'info');
    return;
  }
  renderPurchaseOrdersView();
}

function getSelectedSpSupplier() {
  const sel = document.getElementById('sp-supplier-select');
  return (sel?.value || '').trim() || 'Umum';
}

function populatePbfDatalist() {
  const sel = document.getElementById('sp-supplier-select');
  const infoEl = document.getElementById('sp-pbf-detail-info');

  const registeredSuppliers = Array.isArray(state.suppliers) ? state.suppliers : [];
  const allNames = new Set(registeredSuppliers.map(s => String(s.name || '').trim()).filter(Boolean));
  (state.purchaseOrders || []).forEach(sp => {
    const n = String(sp.supplier || '').trim();
    if (n && n !== 'Umum') allNames.add(n);
  });
  (state.receivings || []).forEach(r => {
    const n = String(r.supplier || '').trim();
    if (n && n !== 'Umum') allNames.add(n);
  });

  const optionsList = [...allNames].map(name => {
    const found = registeredSuppliers.find(s => String(s.name || '').trim().toLowerCase() === name.toLowerCase());
    return { name, licenseNo: found?.licenseNo || '' };
  });

  const buildOptionsHtml = (placeholderLabel, extraValue = '') => {
    const list = [...optionsList];
    const extraClean = String(extraValue || '').trim();
    if (extraClean && !list.some(o => o.name.toLowerCase() === extraClean.toLowerCase())) {
      list.unshift({ name: extraClean, licenseNo: '' });
    }
    return `<option value="">${placeholderLabel} (${list.length}) --</option>` +
      list.map(o => `<option value="${escapeHtml(o.name)}">${escapeHtml(o.name)}${o.licenseNo ? ' (' + escapeHtml(o.licenseNo) + ')' : ''}</option>`).join('');
  };

  if (sel) {
    const currentVal = (sel.value || '').trim();
    sel.innerHTML = buildOptionsHtml('-- Pilih PBF', currentVal);
    const matched = optionsList.find(o => o.name.toLowerCase() === currentVal.toLowerCase());
    sel.value = matched ? matched.name : currentVal;
  }

  const editSpSel = document.getElementById('edit-sp-supplier');
  if (editSpSel) {
    const curEditVal = (editSpSel.value || '').trim();
    editSpSel.innerHTML = buildOptionsHtml('-- Pilih Distributor / PBF', curEditVal);
    if (curEditVal) editSpSel.value = curEditVal;
  }

  const rcvSupSel = document.getElementById('rcv-supplier-input');
  if (rcvSupSel && rcvSupSel.tagName === 'SELECT') {
    const curRcvVal = (rcvSupSel.value || '').trim();
    rcvSupSel.innerHTML = buildOptionsHtml('-- Pilih Distributor / PBF', curRcvVal);
    if (curRcvVal) rcvSupSel.value = curRcvVal;
  }

  if (infoEl) {
    const currentName = (sel?.value || '').trim();
    const found = registeredSuppliers.find(s => String(s.name || '').trim().toLowerCase() === currentName.toLowerCase());
    if (found) {
      const parts = [found.licenseNo ? `Izin: ${found.licenseNo}` : '', found.contactPerson ? `Kontak: ${found.contactPerson}` : '', found.phone ? `Telp: ${found.phone}` : ''].filter(Boolean);
      infoEl.textContent = parts.join(' • ') || found.address || '';
    } else {
      infoEl.textContent = '';
    }
  }
}

function onSpSupplierSelectChange() {
  populatePbfDatalist();
}

function selectSupplierForSp(pbfName) {
  switchView('orders');
  populatePbfDatalist();
  const sel = document.getElementById('sp-supplier-select');
  if (sel) sel.value = pbfName || '';
  populatePbfDatalist();
  showToast(`PBF "${pbfName}" dipilih untuk Surat Pesanan.`);
}

function renderSuppliersView() {
  const tbody = document.getElementById('suppliers-tbody');
  if (!tbody) return;
  const q = (document.getElementById('pbf-search-input')?.value || '').toLowerCase().trim();
  const list = (state.suppliers || []).filter(s =>
    !q ||
    String(s.name || '').toLowerCase().includes(q) ||
    String(s.licenseNo || '').toLowerCase().includes(q) ||
    String(s.contactPerson || '').toLowerCase().includes(q) ||
    String(s.phone || '').toLowerCase().includes(q) ||
    String(s.address || '').toLowerCase().includes(q)
  );

  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="py-6 text-center text-xs text-slate-400">Belum ada data Distributor / PBF.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map(s => {
    const spCount = (state.purchaseOrders || []).filter(sp => String(sp.supplier || '').trim().toLowerCase() === String(s.name || '').trim().toLowerCase()).length;
    return `
      <tr>
        <td class="py-2.5 pr-2 text-left col-med-name">
          <p class="font-bold text-slate-900 dark:text-white">${escapeHtml(s.name)}</p>
          ${s.notes ? `<p class="text-[11px] text-slate-500">${escapeHtml(s.notes)}</p>` : ''}
        </td>
        <td class="py-2.5 px-2 font-mono text-xs text-center">${escapeHtml(s.licenseNo || '-')}</td>
        <td class="py-2.5 px-2 text-xs text-center">
          <p class="font-semibold">${escapeHtml(s.contactPerson || '-')}</p>
          <p class="text-slate-500 tabular-nums">${escapeHtml(s.phone || '-')}</p>
        </td>
        <td class="py-2.5 px-2 text-xs text-slate-600 dark:text-slate-300 text-center">${escapeHtml(s.address || '-')}</td>
        <td class="py-2.5 px-2 tabular-nums font-bold text-center">${spCount}</td>
        <td class="py-2.5 pl-2 whitespace-nowrap space-x-1 text-left col-med-name">
          <button type="button" onclick="selectSupplierForSp('${escapeHtml(s.name)}')" class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800 hover:bg-brand-100">Buat SP</button>
          ${iconActionBtn('Edit PBF', 'text-amber-600', `openEditSupplierModal('${escapeHtml(s.id)}')`, ICON_EDIT)}
          ${iconActionBtn('Hapus PBF', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus PBF', 'Hapus distributor/PBF ${escapeHtml(s.name)}?', () => deleteSupplier('${escapeHtml(s.id)}'), 'danger')`, ICON_DELETE)}
        </td>
      </tr>
    `;
  }).join('');
}

function resetSupplierForm() {
  const form = document.getElementById('supplier-form');
  if (form) form.reset();
  document.getElementById('pbf-edit-id').value = '';
  document.getElementById('pbf-form-title').textContent = 'Tambah Distributor / PBF';
}

function openEditSupplierModal(pbfId) {
  const s = (state.suppliers || []).find(item => item.id === pbfId);
  if (!s) return;
  switchView('suppliers');
  document.getElementById('pbf-form-title').textContent = 'Edit Distributor / PBF';
  document.getElementById('pbf-edit-id').value = s.id;
  document.getElementById('pbf-name-input').value = s.name || '';
  document.getElementById('pbf-license-input').value = s.licenseNo || '';
  document.getElementById('pbf-phone-input').value = s.phone || '';
  document.getElementById('pbf-contact-input').value = s.contactPerson || '';
  document.getElementById('pbf-address-input').value = s.address || '';
  document.getElementById('pbf-notes-input').value = s.notes || '';
  document.getElementById('pbf-name-input').focus();
}

bindFormWithConfirmation(
  'supplier-form',
  'Konfirmasi Simpan Distributor / PBF',
  () => document.getElementById('pbf-edit-id').value ? 'Simpan perubahan data Distributor / PBF ini?' : 'Simpan Distributor / PBF baru ke daftar?',
  function (e) {
    e.preventDefault();
    const editId = document.getElementById('pbf-edit-id').value;
    const name = (document.getElementById('pbf-name-input').value || '').trim();
    if (!name) return;

    const payload = {
      id: editId || ('pbf-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5)),
      name,
      licenseNo: (document.getElementById('pbf-license-input').value || '').trim(),
      phone: (document.getElementById('pbf-phone-input').value || '').trim(),
      contactPerson: (document.getElementById('pbf-contact-input').value || '').trim(),
      address: (document.getElementById('pbf-address-input').value || '').trim(),
      notes: (document.getElementById('pbf-notes-input').value || '').trim()
    };

    if (!Array.isArray(state.suppliers)) state.suppliers = [];
    const duplicatePbf = state.suppliers.find(item =>
      String(item.name || '').trim().toLowerCase() === name.toLowerCase() &&
      (!editId || String(item.id) !== String(editId))
    );
    if (duplicatePbf) {
      showToast(`Distributor / PBF "${duplicatePbf.name}" sudah terdaftar.`, 'error');
      return;
    }
    if (editId) {
      const idx = state.suppliers.findIndex(item => item.id === editId);
      if (idx !== -1) {
        const oldName = String(state.suppliers[idx].name || '').trim();
        state.suppliers[idx] = payload;
        if (oldName && oldName.toLowerCase() !== name.toLowerCase()) {
          (state.purchaseOrders || []).forEach(sp => {
            if (String(sp.supplier || '').trim().toLowerCase() === oldName.toLowerCase()) {
              sp.supplier = name;
            }
          });
          (state.receivings || []).forEach(rcv => {
            if (String(rcv.supplier || '').trim().toLowerCase() === oldName.toLowerCase()) {
              rcv.supplier = name;
            }
          });
        }
      }
      showToast('Data PBF diperbarui.');
    } else {
      state.suppliers.unshift(payload);
      showToast('Distributor / PBF ditambahkan.');
    }

    saveState();
    resetSupplierForm();
    refreshAllViews();
  }
);

function deleteSupplier(pbfId) {
  const target = (state.suppliers || []).find(item => item.id === pbfId);
  if (!target) return;
  const targetName = String(target.name || '').trim().toLowerCase();
  const linkedSpCount = (state.purchaseOrders || []).filter(sp =>
    String(sp.supplier || '').trim().toLowerCase() === targetName
  ).length;
  const linkedRcvCount = (state.receivings || []).filter(rcv =>
    String(rcv.supplier || '').trim().toLowerCase() === targetName
  ).length;
  if (linkedSpCount > 0 || linkedRcvCount > 0) {
    showToast(
      `PBF "${target.name}" tidak dapat dihapus karena masih tercatat pada ${linkedSpCount} SP dan ${linkedRcvCount} penerimaan.`,
      'error'
    );
    return;
  }
  state.suppliers = (state.suppliers || []).filter(item => item.id !== pbfId);
  saveState();
  refreshAllViews();
  showToast('Distributor / PBF dihapus.');
}

function terbilangIndonesia(num) {
  const n = Math.floor(Number(num) || 0);
  if (n === 0) return 'Nol';
  const satuan = ['', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'];
  const spell = (x) => {
    x = Math.floor(x);
    if (x < 12) return satuan[x];
    if (x < 20) return spell(x - 10) + ' Belas';
    if (x < 100) return spell(x / 10) + ' Puluh' + (x % 10 ? ' ' + spell(x % 10) : '');
    if (x < 200) return 'Seratus' + (x - 100 ? ' ' + spell(x - 100) : '');
    if (x < 1000) return spell(x / 100) + ' Ratus' + (x % 100 ? ' ' + spell(x % 10) : '');
    if (x < 2000) return 'Seribu' + (x - 1000 ? ' ' + spell(x - 1000) : '');
    if (x < 1000000) return spell(x / 1000) + ' Ribu' + (x % 1000 ? ' ' + spell(x % 1000) : '');
    if (x < 1000000000) return spell(x / 1000000) + ' Juta' + (x % 1000000 ? ' ' + spell(x % 1000000) : '');
    return String(x);
  };
  return spell(n).replace(/\s+/g, ' ').trim();
}

function findMedicineMetaForSpItem(item) {
  const meds = Array.isArray(state?.medicines) ? state.medicines : [];
  const skuNorm = String(item?.sku || '').trim().toLowerCase();
  const nameNorm = String(item?.name || '').trim().toLowerCase();
  return (
    meds.find(m => item?.medicineId && m.id === item.medicineId) ||
    meds.find(m => skuNorm && String(m.sku || '').trim().toLowerCase() === skuNorm) ||
    meds.find(m => nameNorm && String(m.name || '').trim().toLowerCase() === nameNorm) ||
    null
  );
}

function getSpFormatSpec(spType) {
  const t = String(spType || 'SP Reguler').trim();
  const lower = t.toLowerCase();
  if (lower.includes('narkotika')) {
    return {
      code: 'NARKOTIKA',
      docTitle: 'SURAT PESANAN NARKOTIKA',
      subtitle: 'Pesanan Khusus Bahan Baku / Obat Mengandung Narkotika',
      legalNote: 'Ketentuan SP Narkotika: Digunakan khusus untuk pemesanan Narkotika kepada Pedagang Besar Farmasi (PBF) yang memiliki izin penyalur narkotika sesuai ketentuan peraturan perundang-undangan kefarmasian.',
      singleItemWarning: true,
      columns: [
        { label: 'No.', align: 'center', width: '5%' },
        { label: 'Nama Obat Narkotika', align: 'left', width: '28%' },
        { label: 'Zat Aktif & Kekuatan', align: 'center', width: '22%' },
        { label: 'Bentuk Sediaan', align: 'center', width: '15%' },
        { label: 'Satuan', align: 'center', width: '10%' },
        { label: 'Jumlah (Angka & Terbilang)', align: 'center', width: '20%' }
      ],
      signerTitle: 'Apoteker Penanggung Jawab (APA)'
    };
  }
  if (lower.includes('psikotropika')) {
    return {
      code: 'PSIKOTROPIKA',
      docTitle: 'SURAT PESANAN PSIKOTROPIKA',
      subtitle: 'Pesanan Khusus Obat Mengandung Psikotropika',
      legalNote: 'Ketentuan SP Psikotropika: Digunakan khusus untuk pemesanan obat golongan Psikotropika kepada Distributor / PBF resmi sesuai ketentuan yang berlaku.',
      singleItemWarning: false,
      columns: [
        { label: 'No.', align: 'center', width: '5%' },
        { label: 'Nama Obat Psikotropika', align: 'left', width: '27%' },
        { label: 'Zat Aktif & Kekuatan', align: 'center', width: '22%' },
        { label: 'Bentuk Sediaan', align: 'center', width: '15%' },
        { label: 'Satuan', align: 'center', width: '10%' },
        { label: 'Jumlah (Angka & Terbilang)', align: 'center', width: '21%' }
      ],
      signerTitle: 'Apoteker Penanggung Jawab (APA)'
    };
  }
  if (lower.includes('prekursor')) {
    return {
      code: 'PREKURSOR',
      docTitle: 'SURAT PESANAN OBAT MENGANDUNG PREKURSOR FARMASI',
      subtitle: 'Pesanan Obat Mengandung Prekursor Farmasi',
      legalNote: 'Ketentuan SP Prekursor: Digunakan khusus untuk pemesanan obat yang mengandung Prekursor Farmasi dengan pencatatan jumlah angka dan terbilang yang jelas.',
      singleItemWarning: false,
      columns: [
        { label: 'No.', align: 'center', width: '5%' },
        { label: 'Nama Obat Prekursor', align: 'left', width: '25%' },
        { label: 'Zat Aktif Prekursor', align: 'center', width: '20%' },
        { label: 'Bentuk & Kekuatan', align: 'center', width: '16%' },
        { label: 'Satuan', align: 'center', width: '9%' },
        { label: 'Jumlah (Angka & Terbilang)', align: 'center', width: '25%' }
      ],
      signerTitle: 'Apoteker Penanggung Jawab'
    };
  }
  if (lower.includes('oot')) {
    return {
      code: 'OOT',
      docTitle: 'SURAT PESANAN OBAT-OBAT TERTENTU (OOT)',
      subtitle: 'Pesanan Khusus Obat-Obat Tertentu',
      legalNote: 'Ketentuan SP OOT: Digunakan khusus untuk pemesanan golongan Obat-Obat Tertentu (OOT) dengan pengawasan administrasi dan mutasi stok yang tertib.',
      singleItemWarning: false,
      columns: [
        { label: 'No.', align: 'center', width: '5%' },
        { label: 'Nama Obat OOT', align: 'left', width: '25%' },
        { label: 'Zat Aktif & Kekuatan', align: 'center', width: '21%' },
        { label: 'Bentuk Sediaan', align: 'center', width: '15%' },
        { label: 'Satuan', align: 'center', width: '9%' },
        { label: 'Jumlah (Angka & Terbilang)', align: 'center', width: '25%' }
      ],
      signerTitle: 'Apoteker Penanggung Jawab'
    };
  }
  return {
    code: 'REGULER',
    docTitle: 'SURAT PESANAN OBAT REGULER',
    subtitle: 'Pesanan Obat Bebas, Obat Bebas Terbatas, Obat Keras & Alat Kesehatan/BMHP',
    legalNote: 'Mohon diproses sesuai daftar item pesanan tercantum dengan memperhatikan kelengkapan faktur, nomor batch, dan tanggal kedaluwarsa (ED) yang layak.',
    singleItemWarning: false,
    columns: [
      { label: 'No.', align: 'center', width: '5%' },
      { label: 'Kode / SKU', align: 'center', width: '13%' },
      { label: 'Nama Obat / Item Pesanan', align: 'left', width: '37%' },
      { label: 'Satuan', align: 'center', width: '11%' },
      { label: 'Qty Pesan', align: 'center', width: '11%' },
      { label: 'Keterangan', align: 'center', width: '23%' }
    ],
    signerTitle: 'Apoteker Penanggung Jawab'
  };
}

function renderSpPdfHtml(spObj) {
  const storeName = state.settings.storeName || 'POS Apotek Kasirku';
  const storeAddress = state.settings.storeAddress || '-';
  const apotekerName = spObj.apotekerName || state.settings.apotekerName || '-';
  const siaNumber = spObj.siaNumber || state.settings.siaNumber || '-';
  const sipaNumber = spObj.sipaNumber || state.settings.sipaNumber || '-';
  const spType = spObj.spType || 'SP Reguler';
  const spec = getSpFormatSpec(spType);
  const items = Array.isArray(spObj.items) ? spObj.items : [];

  const supplierName = spObj.supplier || 'Umum';
  const supplierObj = (state.suppliers || []).find(
    s => String(s.name || '').trim().toLowerCase() === String(supplierName).trim().toLowerCase()
  ) || {};

  const totalUnits = items.reduce((sum, it) => sum + (Number(it.qtyOrdered) || 0), 0);
  const itemCount = items.length;

  const thHtml = spec.columns.map(c => {
    const isMedName = /nama obat/i.test(c.label);
    const align = isMedName ? 'left' : (c.align || 'center');
    const cls = isMedName ? 'col-med-name' : '';
    return `<th class="${cls}" style="border:1px solid #1e293b;background:#f1f5f9;color:#0f172a;padding:6px 7px;font-size:10.5px;font-weight:700;text-align:${align};width:${c.width};">${escapeHtml(c.label)}</th>`;
  }).join('');

  const rowsHtml = items.map((it, idx) => {
    const qty = Number(it.qtyOrdered) || 0;
    const unit = it.unit || 'Strip';
    const med = findMedicineMetaForSpItem(it);
    const activeIngredient = String(it.activeIngredient || '').trim() || '-';
    const dosageForm = String(it.dosageForm || '').trim() || '-';
    const qtyTerbilang = `${qty} ${unit} (${terbilangIndonesia(qty)} ${unit})`;
    const noteText = '';

    if (spec.code === 'NARKOTIKA' || spec.code === 'PSIKOTROPIKA') {
      return `
        <tr>
          <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;text-align:center;vertical-align:middle;">${idx + 1}</td>
          <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;font-weight:700;text-align:left;vertical-align:middle;">${escapeHtml(it.name)}<div style="font-size:9px;font-weight:400;color:#475569;font-family:monospace;">SKU: ${escapeHtml(it.sku || '-')}</div></td>
          <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;text-align:center;vertical-align:middle;">${escapeHtml(activeIngredient)}</td>
          <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;text-align:center;vertical-align:middle;">${escapeHtml(dosageForm)}</td>
          <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;text-align:center;vertical-align:middle;">${escapeHtml(unit)}</td>
          <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;text-align:center;vertical-align:middle;"><strong>${escapeHtml(qtyTerbilang)}</strong></td>
        </tr>
      `;
    }
    if (spec.code === 'PREKURSOR' || spec.code === 'OOT') {
      return `
        <tr>
          <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;text-align:center;vertical-align:middle;">${idx + 1}</td>
          <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;font-weight:700;text-align:left;vertical-align:middle;">${escapeHtml(it.name)}<div style="font-size:9px;font-weight:400;color:#475569;font-family:monospace;">SKU: ${escapeHtml(it.sku || '-')}</div></td>
          <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;text-align:center;vertical-align:middle;">${escapeHtml(activeIngredient)}</td>
          <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;text-align:center;vertical-align:middle;">${escapeHtml(dosageForm)}</td>
          <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;text-align:center;vertical-align:middle;">${escapeHtml(unit)}</td>
          <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;text-align:center;vertical-align:middle;"><strong>${escapeHtml(qtyTerbilang)}</strong></td>
        </tr>
      `;
    }
    return `
      <tr>
        <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;text-align:center;vertical-align:middle;">${idx + 1}</td>
        <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;font-family:monospace;text-align:center;vertical-align:middle;">${escapeHtml(it.sku || '-')}</td>
        <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;font-weight:700;text-align:left;vertical-align:middle;">${escapeHtml(it.name)}</td>
        <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;text-align:center;vertical-align:middle;">${escapeHtml(unit)}</td>
        <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;text-align:center;font-weight:700;vertical-align:middle;">${qty}</td>
        <td style="border:1px solid #334155;padding:6px 7px;font-size:10px;color:#334155;text-align:center;vertical-align:middle;">${escapeHtml(noteText)}</td>
      </tr>
    `;
  }).join('');

  const narkotikaNotice = (spec.singleItemWarning && itemCount > 1)
    ? `<div style="margin-bottom:8px;padding:6px 10px;border:1px solid #b45309;background:#fffbeb;color:#92400e;font-size:10px;font-weight:700;">Catatan: SP Narkotika ini memuat ${itemCount} jenis item. Untuk kepatuhan administrasi, pastikan 1 lembar SP Narkotika digunakan sesuai ketentuan 1 jenis obat narkotika.</div>`
    : '';

  return `
    <div class="sp-pdf-page" style="font-family:Arial,Helvetica,sans-serif;color:#0f172a;background:#ffffff;max-width:100%;">
      <!-- KOP APOTEK -->
      <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #0f172a;padding-bottom:8px;margin-bottom:10px;">
        <div style="max-width:72%;display:flex;align-items:center;gap:10px;">
          ${(state?.settings?.customLogo && String(state.settings.customLogo).startsWith('data:image/'))
            ? `<img src="${escapeHtml(state.settings.customLogo)}" alt="Logo" style="width:44px;height:44px;object-fit:contain;border-radius:6px;border:1px solid #cbd5e1;background:#fff;padding:2px;flex-shrink:0;" />`
            : ''}
          <div>
            <div style="font-size:15px;font-weight:800;letter-spacing:0.3px;text-transform:uppercase;">${escapeHtml(storeName)}</div>
          <div style="font-size:10.5px;color:#334155;margin-top:2px;">${escapeHtml(storeAddress)}</div>
          <div style="font-size:10px;color:#1e293b;margin-top:3px;">
            <strong>No. SIA:</strong> ${escapeHtml(siaNumber)} &nbsp;|&nbsp;
            <strong>Apoteker:</strong> ${escapeHtml(apotekerName)} &nbsp;|&nbsp;
            <strong>No. SIPA:</strong> ${escapeHtml(sipaNumber)}
          </div>
          </div>
        </div>
        <div style="text-align:right;font-size:10px;color:#334155;">
          <div style="display:inline-block;padding:3px 8px;border:1px solid #0f172a;font-weight:700;font-size:9.5px;text-transform:uppercase;">${escapeHtml(spType)}</div>
          <div style="margin-top:4px;font-family:monospace;"><strong>No. SP:</strong> ${escapeHtml(spObj.id || '-')}</div>
          <div><strong>Tanggal:</strong> ${escapeHtml(formatDateDDMMYYYY(spObj.date || getTodayISO()))}</div>
        </div>
      </div>

      <!-- JUDUL SURAT PESANAN -->
      <div style="text-align:center;margin:8px 0 12px;">
        <div style="font-size:13.5px;font-weight:800;text-decoration:underline;letter-spacing:0.4px;">${escapeHtml(spec.docTitle)}</div>
        <div style="font-size:10px;color:#475569;margin-top:2px;">${escapeHtml(spec.subtitle)}</div>
      </div>

      ${narkotikaNotice}

      <!-- BLOK PEMESAN & TUJUAN PBF -->
      <table style="width:100%;border-collapse:collapse;margin-bottom:10px;font-size:10.5px;">
        <tr>
          <td style="width:50%;border:1px solid #cbd5e1;padding:7px 9px;vertical-align:top;">
            <div style="font-size:9.5px;font-weight:700;text-transform:uppercase;color:#475569;margin-bottom:3px;">Pihak Pemesan (Apotek)</div>
            <div><strong>Apoteker:</strong> ${escapeHtml(apotekerName)}</div>
            <div><strong>Jabatan:</strong> ${escapeHtml(spec.signerTitle)}</div>
            <div><strong>No. SIPA:</strong> ${escapeHtml(sipaNumber)} &nbsp;|&nbsp; <strong>No. SIA:</strong> ${escapeHtml(siaNumber)}</div>
            <div><strong>Alamat:</strong> ${escapeHtml(storeAddress)}</div>
          </td>
          <td style="width:50%;border:1px solid #cbd5e1;padding:7px 9px;vertical-align:top;">
            <div style="font-size:9.5px;font-weight:700;text-transform:uppercase;color:#475569;margin-bottom:3px;">Kepada Yth. Distributor / PBF</div>
            <div><strong>Nama PBF:</strong> ${escapeHtml(supplierName)}</div>
            <div><strong>No. Izin PBF:</strong> ${escapeHtml(supplierObj.licenseNo || '-')}</div>
            <div><strong>Kontak / Telp:</strong> ${escapeHtml(supplierObj.phone || supplierObj.contactPerson || '-')}</div>
            <div><strong>Alamat PBF:</strong> ${escapeHtml(supplierObj.address || '-')}</div>
          </td>
        </tr>
      </table>

      <!-- TABEL RINCIAN PESANAN OBAT -->
      <table class="sp-pdf-table" style="width:100%;border-collapse:collapse;margin-bottom:8px;">
        <thead>
          <tr>${thHtml}</tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>

      <!-- CATATAN & KLAUSUL -->
      <div style="font-size:10px;color:#334155;line-height:1.45;margin-bottom:14px;">
        <div><strong>Ketentuan:</strong> ${escapeHtml(spec.legalNote)}</div>
        ${spObj.notes ? `<div style="margin-top:3px;"><strong>Catatan Pesanan:</strong> ${escapeHtml(spObj.notes)}</div>` : ''}
      </div>

      <!-- BLOK TANDA TANGAN APOTEKER -->
      <div style="display:flex;justify-content:flex-end;margin-top:8px;">
        <div style="width:260px;text-align:center;font-size:10.5px;">
          <div>${escapeHtml(formatTitimangsa(spObj.date || getTodayISO()))}</div>
          <div style="font-weight:700;margin-top:2px;">${escapeHtml(spec.signerTitle)}</div>
          <div style="height:56px;border-bottom:1px dashed #94a3b8;margin:6px 14px 4px;display:flex;align-items:center;justify-content:center;font-size:9px;color:#64748b;">(TTD &amp; Stempel Apotek)</div>
          <div style="font-weight:700;text-decoration:underline;">${escapeHtml(apotekerName)}</div>
          <div style="font-size:9.5px;color:#334155;">No. SIPA: ${escapeHtml(sipaNumber)}</div>
        </div>
      </div>
    </div>
  `;
}

function executePrintSpPdf(spObj) {
  if (!spObj || !Array.isArray(spObj.items) || !spObj.items.length) {
    showToast('Daftar item SP kosong.', 'error');
    return;
  }
  const spCode = String(spObj.id || 'SP').replace(/[^a-zA-Z0-9_-]/g, '_');
  openStyledPrintSheet(renderSpPdfHtml(spObj), `Surat_Pesanan_${spCode}`, 'portrait');
}

function printDraftSpPdf() {
  if (!spDraftItems.length) {
    showToast('Daftar item SP kosong.', 'error');
    return;
  }
  const spType = document.getElementById('sp-type-select')?.value || 'SP Reguler';
  const needActive = isSpTypeRequiresActiveIngredient(spType);
  document.querySelectorAll('.sp-draft-active-input').forEach(inp => {
    const idx = parseInt(inp.getAttribute('data-draft-active-idx'), 10);
    if (!Number.isNaN(idx) && spDraftItems[idx]) {
      spDraftItems[idx].activeIngredient = String(inp.value || '').trim();
    }
  });
  document.querySelectorAll('.sp-draft-dosage-input').forEach(inp => {
    const idx = parseInt(inp.getAttribute('data-draft-dosage-idx'), 10);
    if (!Number.isNaN(idx) && spDraftItems[idx]) {
      spDraftItems[idx].dosageForm = String(inp.value || '').trim();
    }
  });
  if (needActive) {
    const missingActiveItem = spDraftItems.find(it => !String(it.activeIngredient || '').trim());
    if (missingActiveItem) {
      renderSpDraftTableOnly();
      showToast(`Untuk ${spType}, isi kolom Zat Aktif & Kekuatan terlebih dahulu pada "${missingActiveItem.name}".`, 'error');
      return;
    }
    const missingDosageItem = spDraftItems.find(it => !String(it.dosageForm || '').trim());
    if (missingDosageItem) {
      renderSpDraftTableOnly();
      showToast(`Untuk ${spType}, isi kolom Bentuk Sediaan terlebih dahulu pada "${missingDosageItem.name}".`, 'error');
      return;
    }
  }
  const spNumber = getNextSpNumber(spType);
  const supplier = getSelectedSpSupplier();
  const date = document.getElementById('sp-date-input')?.value || getTodayISO();
  const notes = (document.getElementById('sp-notes-input')?.value || '').trim();

  executePrintSpPdf({
    id: spNumber,
    spType,
    date,
    supplier,
    apotekerName: state.settings.apotekerName || '-',
    siaNumber: state.settings.siaNumber || '-',
    sipaNumber: state.settings.sipaNumber || '-',
    notes,
    items: spDraftItems
  });
}

function printSavedSpPdf(spId) {
  const sp = (state.purchaseOrders || []).find(o => o.id === spId);
  if (!sp) {
    showToast('Data Surat Pesanan tidak ditemukan.', 'error');
    return;
  }
  executePrintSpPdf(sp);
}

let importedRawSpreadsheetText = '';

function normalizeImportExpiryISO(rawVal) {
  const s = String(rawVal || '').trim();
  const fallback = (typeof getDaysFromNowISO === 'function') ? getDaysFromNowISO(365) : '2027-12-31';
  if (!s) return fallback;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const dmy = s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
  if (dmy) {
    const dd = String(dmy[1]).padStart(2, '0');
    const mm = String(dmy[2]).padStart(2, '0');
    return `${dmy[3]}-${mm}-${dd}`;
  }
  return fallback;
}

function resolveMatchedCategoryName(rawCat) {
  const cleaned = String(rawCat || '').trim();
  const cats = Array.isArray(state?.categories) ? state.categories : [];
  if (cleaned) {
    const matched = cats.find(c => String(c?.name || '').trim().toLowerCase() === cleaned.toLowerCase());
    if (matched) return String(matched.name).trim();
    return cleaned;
  }
  return String(cats[0]?.name || 'Obat Bebas').trim();
}

function getCategoryOptionChoices() {
  const names = [];
  const seen = new Set();
  (Array.isArray(state?.categories) ? state.categories : []).forEach(c => {
    const n = String(c?.name || '').trim();
    if (n && !seen.has(n.toLowerCase())) {
      seen.add(n.toLowerCase());
      names.push(n);
    }
  });
  ['Obat Bebas', 'Obat Bebas Terbatas', 'Obat Keras', 'Antibiotik', 'Alkes'].forEach(defCat => {
    if (!seen.has(defCat.toLowerCase())) {
      seen.add(defCat.toLowerCase());
      names.push(defCat);
    }
  });
  return names;
}

async function downloadImportTemplateXlsx() {
  const catChoices = getCategoryOptionChoices();
  try {
    if (typeof startBusy === 'function') startBusy('Menyiapkan Template Excel (.xlsx)...');
    const resp = await fetch('/api/import-template-xlsx', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ categories: catChoices })
    });
    const data = await resp.json().catch(function () { return null; });
    if (!resp.ok || !data || !data.ok) {
      throw new Error((data && data.error) || ('HTTP ' + resp.status));
    }
    if (typeof showToast === 'function') {
      if (data.cancelled) {
        showToast('Penyimpanan Template Excel dibatalkan.');
      } else if (data.savedPath) {
        showToast('Template Excel (.xlsx) tersimpan di: ' + data.savedPath);
      } else {
        showToast('Template Excel (template_import_obat.xlsx) berhasil disimpan.');
      }
    }
  } catch (err) {
    if (typeof showToast === 'function') {
      showToast('Gagal menyimpan Template Excel: ' + (err && err.message ? err.message : err), 'error');
    }
  } finally {
    if (typeof stopBusy === 'function') stopBusy();
  }
}

function getNextAutoSkuNumber() {
  let maxNum = 0;
  (Array.isArray(state?.medicines) ? state.medicines : []).forEach(m => {
    const match = String(m?.sku || '').match(/(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  });
  (Array.isArray(stagedImportRows) ? stagedImportRows : []).forEach(r => {
    const match = String(r?.sku || '').match(/(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  });
  return maxNum + 1;
}

function parseImportCsvLine(line, delimiter = ',') {
  const result = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur.trim());
  return result;
}

function computeAutoSellPrice(buyPrice, categoryName) {
  const buy = Math.max(0, Number(buyPrice) || 0);
  if (buy <= 0) return 0;
  if (typeof computeStandardSellPrice === 'function') {
    return Math.max(0, Number(computeStandardSellPrice(buy, categoryName)) || 0);
  }
  const catObj = (Array.isArray(state?.categories) ? state.categories : []).find(
    c => String(c?.name || '').trim().toLowerCase() === String(categoryName || '').trim().toLowerCase()
  );
  const markupPct = Number(catObj?.markupPct ?? catObj?.markup ?? 25) || 25;
  const ppnPct = typeof getActivePpnPct === 'function' ? (Number(getActivePpnPct()) || 0) : 0;
  const rawPrice = buy * (1 + ppnPct / 100) * (1 + markupPct / 100);
  return typeof applyPriceRounding === 'function' ? applyPriceRounding(rawPrice) : Math.round(rawPrice);
}

function fillSampleImportText() {
  const defaultCat = resolveMatchedCategoryName('');
  importedRawSpreadsheetText = [
    'nama_obat,golongan,satuan_jual_eceran,satuan_beli_besar,isi_per_satuan_beli,stok_awal,ed,batch,harga_beli_eceran,harga_jual_eceran,catatan',
    `Paracetamol 500mg Tablet,${defaultCat},Strip,Box,10,100,2027-12-31,PCM-001,4500,,Rak A1`,
    `Amoxicillin 500mg Kaplet,${defaultCat},Strip,Box,10,50,2027-10-15,AMX-002,9000,11700,Resep dokter`
  ].join('\n');
  previewImportRows();
}

function formatCsvCellForTextarea(val) {
  const s = String(val ?? '').replace(/\r?\n/g, ' ').trim();
  if (s.includes(',') || s.includes('"')) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const sub = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, sub);
  }
  return btoa(binary);
}

function handleImportCsvFile(event) {
  const file = event?.target?.files?.[0];
  if (!file) return;
  const fname = String(file.name || '').toLowerCase();

  if (fname.endsWith('.xlsx')) {
    const reader = new FileReader();
    reader.onload = async function (e) {
      try {
        if (typeof startBusy === 'function') startBusy('Membaca file Excel (.xlsx)...');
        const b64 = arrayBufferToBase64(e.target?.result);
        const resp = await fetch('/api/parse-import-xlsx', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contentBase64: b64 })
        });
        const data = await resp.json().catch(function () { return null; });
        if (!resp.ok || !data || !data.ok) {
          throw new Error((data && data.error) || ('HTTP ' + resp.status));
        }
        const rows2d = Array.isArray(data.rows) ? data.rows : [];
        importedRawSpreadsheetText = rows2d
          .map(r => (Array.isArray(r) ? r.map(formatCsvCellForTextarea).join(',') : ''))
          .filter(Boolean)
          .join('\n');
        previewImportRows();
      } catch (err) {
        if (typeof showToast === 'function') {
          showToast('Gagal membaca file Excel: ' + (err && err.message ? err.message : err), 'error');
        }
      } finally {
        if (typeof stopBusy === 'function') stopBusy();
      }
    };
    reader.readAsArrayBuffer(file);
    return;
  }

  if (fname.endsWith('.xls')) {
    if (typeof showToast === 'function') {
      showToast('Simpan file Excel sebagai .xlsx (Excel Workbook) terlebih dahulu agar dapat diimpor.', 'error');
    }
    return;
  }

  if (typeof showToast === 'function') {
    showToast('Format file tidak didukung. Gunakan file Excel (.xlsx).', 'error');
  }
}

function previewImportRows() {
  const tbody = document.getElementById('import-preview-tbody');
  const autoSell = Boolean(document.getElementById('import-auto-sell-price')?.checked);
  if (!tbody) return;

  const raw = String(importedRawSpreadsheetText || '').replace(/^\uFEFF/, '').trim();
  if (!raw) {
    stagedImportRows = [];
    tbody.innerHTML = `<tr><td colspan="10" class="py-5 text-center text-rose-500">Pilih file Excel (.xlsx) atau klik Contoh terlebih dahulu.</td></tr>`;
    return;
  }

  const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const firstLine = lines[0].toLowerCase();
  const delimiter = lines[0].includes(';') && !lines[0].includes(',') ? ';' : ',';
  const hasHeader = (
    firstLine.includes('nama') ||
    firstLine.includes('golongan') ||
    firstLine.includes('satuan') ||
    firstLine.includes('stok_awal') ||
    firstLine.includes('stok') ||
    firstLine.includes('harga_beli') ||
    firstLine.includes('harga_jual') ||
    firstLine.includes('catatan')
  );
  const dataLines = hasHeader ? lines.slice(1) : lines;

  let nextSkuSeq = getNextAutoSkuNumber();
  const parsedRows = [];

  for (let idx = 0; idx < dataLines.length; idx++) {
    const cols = parseImportCsvLine(dataLines[idx], delimiter);
    const name = String(cols[0] || '').trim();
    if (!name) continue;

    const category = resolveMatchedCategoryName(cols[1]);
    const unit = String(cols[2] || '').trim() || 'Strip';
    const purchaseUnit = String(cols[3] || '').trim() || 'Box';
    const unitConversion = Math.max(1, parseInt(String(cols[4] ?? 1).replace(/[^\d-]/g, ''), 10) || 1);
    const stock = Math.max(0, Number(String(cols[5] ?? 0).replace(/[^\d.-]/g, '')) || 0);
    const expiryDate = normalizeImportExpiryISO(cols[6]);
    const batch = String(cols[7] || '').trim() || `BTH-${String(nextSkuSeq).padStart(4, '0')}`;
    const buyPrice = Math.max(0, Number(String(cols[8] ?? 0).replace(/[^\d.-]/g, '')) || 0);

    const rawSellStr = String(cols[9] ?? '').trim();
    const parsedSellNum = rawSellStr !== '' ? (Number(rawSellStr.replace(/[^\d.-]/g, '')) || 0) : 0;
    let sellPrice = Math.max(0, parsedSellNum);
    let priceMode = 'manual';
    if (sellPrice <= 0) {
      sellPrice = autoSell ? computeAutoSellPrice(buyPrice, category) : 0;
      priceMode = 'auto';
    }
    const notes = String(cols[10] ?? '').trim();

    const sku = `OBT-${String(nextSkuSeq++).padStart(4, '0')}`;

    parsedRows.push({
      id: `med-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      sku,
      name,
      category,
      unit,
      purchaseUnit,
      unitConversion,
      stock,
      minStock: 10,
      maxStock: Math.max(50, stock * 2),
      buyPrice,
      sellPrice,
      priceMode,
      batch,
      expiryDate,
      notes
    });
  }

  stagedImportRows = parsedRows;
  renderImportPreviewTable();

  if (stagedImportRows.length) {
    showToast(`${stagedImportRows.length} baris obat siap dipratinjau.`);
  }
}

function changeStagedImportCategory(idx, newCat) {
  const row = Array.isArray(stagedImportRows) ? stagedImportRows[idx] : null;
  if (!row) return;
  row.category = resolveMatchedCategoryName(newCat);
  const autoSell = Boolean(document.getElementById('import-auto-sell-price')?.checked);
  if (row.priceMode !== 'manual' || autoSell) {
    row.sellPrice = computeAutoSellPrice(row.buyPrice, row.category);
    row.priceMode = 'auto';
  }
  renderImportPreviewTable();
}

function normalizeMedNameKey(name) {
  return String(name || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

function getStagedDuplicateNameAnalysis() {
  const rows = Array.isArray(stagedImportRows) ? stagedImportRows : [];
  const existingMedNames = new Set(
    (Array.isArray(state?.medicines) ? state.medicines : [])
      .map(m => normalizeMedNameKey(m?.name))
      .filter(Boolean)
  );
  const stagedCounts = new Map();
  rows.forEach(r => {
    const key = normalizeMedNameKey(r?.name);
    if (key) {
      stagedCounts.set(key, (stagedCounts.get(key) || 0) + 1);
    }
  });

  const duplicateIndices = new Set();
  const reasonsByIndex = new Map();
  const duplicateLabels = new Set();

  rows.forEach((r, idx) => {
    const rawName = String(r?.name || '').trim();
    const key = normalizeMedNameKey(rawName);
    if (!key) return;
    const reasons = [];
    if ((stagedCounts.get(key) || 0) > 1) {
      reasons.push('Duplikat di pratinjau');
    }
    if (existingMedNames.has(key)) {
      reasons.push('Sudah ada di stok');
    }
    if (reasons.length) {
      duplicateIndices.add(idx);
      reasonsByIndex.set(idx, reasons.join(' & '));
      duplicateLabels.add(rawName);
    }
  });

  return {
    hasDuplicates: duplicateIndices.size > 0,
    duplicateIndices,
    reasonsByIndex,
    duplicateLabels: Array.from(duplicateLabels)
  };
}

function syncImportDuplicateValidationUI(analysis) {
  const warnEl = document.getElementById('import-duplicate-warning');
  const saveBtn = document.getElementById('import-save-btn');
  const info = analysis || getStagedDuplicateNameAnalysis();

  if (warnEl) {
    if (info.hasDuplicates) {
      const sampleNames = info.duplicateLabels.slice(0, 4).map(n => `"${escapeHtml(n)}"`).join(', ');
      const extra = info.duplicateLabels.length > 4 ? ` (+${info.duplicateLabels.length - 4} lainnya)` : '';
      warnEl.innerHTML = `Ditemukan nama obat yang sama (${sampleNames}${extra}). Baris bertanda merah tidak bisa disimpan — edit atau hapus baris duplikat terlebih dahulu.`;
      warnEl.classList.remove('hidden');
    } else {
      warnEl.textContent = '';
      warnEl.classList.add('hidden');
    }
  }

  if (saveBtn) {
    if (info.hasDuplicates) {
      saveBtn.disabled = true;
      saveBtn.title = 'Tidak bisa disimpan karena ada nama obat yang sama';
      saveBtn.classList.add('opacity-50', 'cursor-not-allowed');
    } else {
      saveBtn.disabled = false;
      saveBtn.removeAttribute('title');
      saveBtn.classList.remove('opacity-50', 'cursor-not-allowed');
    }
  }
}

function renderImportPreviewTable() {
  const tbody = document.getElementById('import-preview-tbody');
  if (!tbody) return;

  if (!Array.isArray(stagedImportRows) || !stagedImportRows.length) {
    tbody.innerHTML = `<tr><td colspan="10" class="py-5 text-center text-slate-400">Tidak ada baris obat pada pratinjau.</td></tr>`;
    syncImportDuplicateValidationUI({ hasDuplicates: false, duplicateIndices: new Set(), reasonsByIndex: new Map(), duplicateLabels: [] });
    return;
  }

  const catChoices = getCategoryOptionChoices();
  const dupInfo = getStagedDuplicateNameAnalysis();

  tbody.innerHTML = stagedImportRows.map((r, idx) => {
    const currentCat = resolveMatchedCategoryName(r.category);
    const optionsList = catChoices.includes(currentCat) ? catChoices : [currentCat, ...catChoices];
    const selectHtml = `<select onchange="changeStagedImportCategory(${idx}, this.value)" class="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs text-slate-800 dark:text-slate-100">${
      optionsList.map(opt => `<option value="${escapeHtml(opt)}"${opt === currentCat ? ' selected' : ''}>${escapeHtml(opt)}</option>`).join('')
    }</select>`;

    const factor = Math.max(1, parseInt(r.unitConversion, 10) || 1);
    const pUnit = String(r.purchaseUnit || 'Box').trim() || 'Box';
    const sUnit = String(r.unit || 'Strip').trim() || 'Strip';
    const sellBadge = r.priceMode === 'auto'
      ? `<span class="ml-1 text-[10px] font-normal text-emerald-600 dark:text-emerald-400">(auto)</span>`
      : '';

    const isDup = dupInfo.duplicateIndices.has(idx);
    const dupReason = dupInfo.reasonsByIndex.get(idx) || 'Nama obat sama';
    const rowClass = isDup
      ? 'bg-rose-50/90 dark:bg-rose-950/35 text-rose-950 dark:text-rose-100'
      : '';
    const nameBadgeHtml = isDup
      ? `<div class="mt-1"><span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-900/70 text-rose-700 dark:text-rose-200 border border-rose-300 dark:border-rose-700">${escapeHtml(dupReason)}</span></div>`
      : '';

    const noteSubHtml = String(r.notes || '').trim()
      ? `<div class="text-[11px] font-normal text-slate-500 dark:text-slate-400 mt-0.5">${escapeHtml(String(r.notes).trim())}</div>`
      : '';
    return `
    <tr class="${rowClass}">
      <td class="py-2 px-3 font-mono text-xs font-semibold text-center">${escapeHtml(r.sku)}</td>
      <td class="py-2 px-3 font-semibold ${isDup ? 'text-rose-700 dark:text-rose-300' : ''} text-left col-med-name">${escapeHtml(r.name)}${noteSubHtml}${nameBadgeHtml}</td>
      <td class="py-2 px-3 text-center">${selectHtml}</td>
      <td class="py-2 px-3 text-center">${escapeHtml(sUnit)}</td>
      <td class="py-2 px-3 tabular-nums text-center">${escapeHtml(pUnit)} <span class="text-slate-400">(isi ${factor})</span></td>
      <td class="py-2 px-3 tabular-nums text-center">${Number(r.stock || 0).toLocaleString('id-ID')} ${escapeHtml(sUnit)}</td>
      <td class="py-2 px-3 tabular-nums text-center">
        <div>${escapeHtml(formatDateDDMMYYYY(r.expiryDate))}</div>
        <div class="text-[11px] text-slate-400">${escapeHtml(r.batch || '-')}</div>
      </td>
      <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(r.buyPrice)}</td>
      <td class="py-2 px-3 tabular-nums font-semibold text-center">${formatRupiah(r.sellPrice)}${sellBadge}</td>
      <td class="py-2 px-3 whitespace-nowrap text-center">
        <div class="inline-flex items-center gap-1.5">
          <button type="button" onclick="editStagedImportRow(${idx})" class="px-2 py-1 rounded-lg text-[11px] font-semibold border border-sky-300 dark:border-sky-700 text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/40">
            Edit
          </button>
          <button type="button" onclick="removeStagedImportRow(${idx})" class="px-2 py-1 rounded-lg text-[11px] font-semibold border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40">
            Hapus
          </button>
        </div>
      </td>
    </tr>
  `;
  }).join('');

  syncImportDuplicateValidationUI(dupInfo);
}

function editStagedImportRow(idx) {
  const row = Array.isArray(stagedImportRows) ? stagedImportRows[idx] : null;
  if (!row) return;

  const resolvedCat = resolveMatchedCategoryName(row.category);
  row.category = resolvedCat;
  if (Array.isArray(state.categories)) {
    const hasCat = state.categories.some(c => String(c?.name || '').trim().toLowerCase() === resolvedCat.toLowerCase());
    if (!hasCat && resolvedCat) {
      state.categories.push({
        id: `cat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: resolvedCat,
        markupPct: 25
      });
    }
  }

  if (typeof populateCategoryDropdowns === 'function') populateCategoryDropdowns();
  const formEl = document.getElementById('medicine-form');
  if (formEl) formEl.reset();

  if (typeof setMedicineEditLockState === 'function') setMedicineEditLockState(false);
  document.getElementById('med-modal-title').textContent = 'Edit Obat (Pratinjau Import)';
  document.getElementById('med-edit-id').value = row.id || '';
  const stagedIdxEl = document.getElementById('med-edit-staged-idx');
  if (stagedIdxEl) stagedIdxEl.value = String(idx);

  document.getElementById('med-sku').value = row.sku || '';
  document.getElementById('med-name').value = row.name || '';
  document.getElementById('med-category').value = resolvedCat;
  document.getElementById('med-unit').value = row.unit || 'Strip';
  document.getElementById('med-purchase-unit').value = row.purchaseUnit || 'Box';
  document.getElementById('med-unit-conv').value = Math.max(1, parseInt(row.unitConversion, 10) || 1);
  document.getElementById('med-stock').value = Math.max(0, Number(row.stock) || 0);
  const minStockEl = document.getElementById('med-min-stock');
  if (minStockEl) minStockEl.value = Math.max(0, Number(row.minStock) || 10);
  const maxStockEl = document.getElementById('med-max-stock');
  if (maxStockEl) maxStockEl.value = Math.max(0, Number(row.maxStock) || 100);
  if (typeof updateMedicineModalMinMaxPreview === 'function') {
    updateMedicineModalMinMaxPreview(row);
  }
  document.getElementById('med-expiry').value = normalizeImportExpiryISO(row.expiryDate);
  if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('med-expiry');
  document.getElementById('med-buy-price').value = Math.max(0, Number(row.buyPrice) || 0);
  document.getElementById('med-price-mode').value = row.priceMode === 'manual' ? 'manual' : 'auto';
  document.getElementById('med-sell-price').value = Math.max(0, Number(row.sellPrice) || 0);
  document.getElementById('med-batch').value = row.batch || '';
  document.getElementById('med-notes').value = row.notes || 'Import Excel';

  if (typeof onMedicinePricingInputChange === 'function') {
    onMedicinePricingInputChange(false);
  }

  document.getElementById('medicine-modal').classList.remove('hidden');
}

function removeStagedImportRow(idx) {
  if (!Array.isArray(stagedImportRows) || idx < 0 || idx >= stagedImportRows.length) return;
  const removed = stagedImportRows.splice(idx, 1)[0];
  renderImportPreviewTable();
  if (removed && typeof showToast === 'function') {
    showToast(`Item "${removed.name}" dihapus dari pratinjau.`);
  }
}

window.editStagedImportRow = editStagedImportRow;
window.removeStagedImportRow = removeStagedImportRow;

function handleImportSaveClick() {
  if (!Array.isArray(stagedImportRows) || !stagedImportRows.length) {
    previewImportRows();
  }
  if (!Array.isArray(stagedImportRows) || !stagedImportRows.length) {
    showToast('Tidak ada data pratinjau untuk disimpan.', 'error');
    return;
  }
  renderImportPreviewTable();
  const dupInfo = getStagedDuplicateNameAnalysis();
  if (dupInfo.hasDuplicates) {
    const sampleNames = dupInfo.duplicateLabels.slice(0, 3).join(', ');
    showToast(`Tidak bisa disimpan: ada nama obat yang sama (${sampleNames}).`, 'error');
    return;
  }
  if (typeof requestConfirmAction === 'function') {
    requestConfirmAction(
      'Konfirmasi Import Obat',
      'Simpan seluruh baris data obat hasil import ke daftar stok?',
      () => commitImportRows()
    );
  } else {
    commitImportRows();
  }
}

function commitImportRows() {
  if (!Array.isArray(stagedImportRows) || !stagedImportRows.length) {
    previewImportRows();
  }
  if (!Array.isArray(stagedImportRows) || !stagedImportRows.length) {
    showToast('Tidak ada data pratinjau untuk disimpan.', 'error');
    return;
  }
  renderImportPreviewTable();
  const dupInfo = getStagedDuplicateNameAnalysis();
  if (dupInfo.hasDuplicates) {
    const sampleNames = dupInfo.duplicateLabels.slice(0, 3).join(', ');
    showToast(`Tidak bisa disimpan: ada nama obat yang sama (${sampleNames}).`, 'error');
    return;
  }

  if (!Array.isArray(state.categories)) state.categories = [];
  if (!Array.isArray(state.medicines)) state.medicines = [];

  const existingCatMap = new Map(
    state.categories.map(c => [String(c?.name || '').trim().toLowerCase(), String(c?.name || '').trim()])
  );

  const autoSell = Boolean(document.getElementById('import-auto-sell-price')?.checked);
  const rowsToSave = stagedImportRows.map((r, i) => {
    const cleanName = String(r.name || '').trim();
    const catName = resolveMatchedCategoryName(r.category);
    const catKey = catName.toLowerCase();
    if (catName && !existingCatMap.has(catKey)) {
      existingCatMap.set(catKey, catName);
      state.categories.push({
        id: `cat-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        name: catName,
        markupPct: 25
      });
    }
    const finalCat = existingCatMap.get(catKey) || catName;
    const unit = String(r.unit || '').trim() || 'Strip';
    const purchaseUnit = String(r.purchaseUnit || '').trim() || 'Box';
    const unitConversion = Math.max(1, parseInt(r.unitConversion, 10) || 1);
    const stock = Math.max(0, Number(r.stock) || 0);
    const buyPrice = Math.max(0, Number(r.buyPrice) || 0);
    let sellPrice = Math.max(0, Number(r.sellPrice) || 0);
    let priceMode = r.priceMode === 'manual' && sellPrice > 0 ? 'manual' : 'auto';
    if (sellPrice <= 0) {
      sellPrice = autoSell ? computeAutoSellPrice(buyPrice, finalCat) : 0;
      priceMode = 'auto';
    }
    const expiryDate = normalizeImportExpiryISO(r.expiryDate);
    const batch = String(r.batch || '').trim();
    const sku = String(r.sku || '').trim() || `OBT-${String(getNextAutoSkuNumber()).padStart(4, '0')}`;

    return {
      id: r.id || `med-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      sku,
      name: cleanName,
      category: finalCat,
      unit,
      purchaseUnit,
      unitConversion,
      stock,
      minStock: Math.max(0, Number(r.minStock) || 10),
      maxStock: Math.max(50, stock * 2),
      buyPrice,
      sellPrice,
      priceMode,
      batch,
      expiryDate,
      notes: String(r.notes || 'Import Excel').trim() || 'Import Excel'
    };
  }).filter(item => item.name.length > 0);

  if (!rowsToSave.length) {
    showToast('Tidak ada baris obat valid untuk disimpan.', 'error');
    return;
  }

  for (let i = rowsToSave.length - 1; i >= 0; i--) {
    const medObj = rowsToSave[i];
    if (typeof ensureMedicineBatches === 'function') ensureMedicineBatches(medObj);
    if (typeof syncMedicinePrimaryBatchFromList === 'function') syncMedicinePrimaryBatchFromList(medObj);
    state.medicines.unshift(medObj);
    if ((Number(medObj.stock) || 0) > 0 && typeof logStockMovement === 'function') {
      logStockMovement(
        medObj.id,
        medObj.sku,
        'Masuk',
        'Import Obat Massal',
        Number(medObj.stock) || 0,
        0,
        Number(medObj.stock) || 0,
        medObj.batch || '',
        medObj.expiryDate || ''
      );
    }
  }

  const savedCount = rowsToSave.length;
  stagedImportRows = [];
  importedRawSpreadsheetText = '';
  const fileInp = document.getElementById('import-csv-file');
  const tbody = document.getElementById('import-preview-tbody');
  if (fileInp) fileInp.value = '';
  if (tbody) tbody.innerHTML = `<tr><td colspan="10" class="py-5 text-center text-slate-400">Pilih file Excel (.xlsx) untuk melihat pratinjau.</td></tr>`;

  saveState();
  refreshAllViews(false);
  showToast(`${savedCount} data obat berhasil diimport.`);
}

function renderPurchaseOrdersView() {
  const dateInp = document.getElementById('sp-date-input');
  if (dateInp && !dateInp.value) dateInp.value = getTodayISO();
  if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('sp-date-input');

  updateSpNumberPreview();
  populatePbfDatalist();
  renderSpMedicineOptions();

  renderSpDraftTableOnly();

  const totalUnits = spDraftItems.reduce((s, i) => s + (Number(i.qtyOrdered) || 0), 0);
  document.getElementById('sp-draft-total').textContent = `${spDraftItems.length} item • ${totalUnits} unit`;

  const typeFilter = document.getElementById('sp-list-type-filter')?.value || '';
  const rawFilteredOrders = (state.purchaseOrders || []).filter(sp => !typeFilter || (sp.spType || 'SP Reguler') === typeFilter);
  const sortedOrders = (typeof sortLatestFirst === 'function')
    ? sortLatestFirst(rawFilteredOrders)
    : [...rawFilteredOrders].reverse();
  const spPagerState = window.__spListPager || (window.__spListPager = { page: 1, pageSize: 20, lastFilter: '' });
  if (spPagerState.lastFilter !== typeFilter) {
    spPagerState.lastFilter = typeFilter;
    spPagerState.page = 1;
  }
  const totalSp = sortedOrders.length;
  const totalSpPages = Math.max(1, Math.ceil(totalSp / spPagerState.pageSize));
  if (spPagerState.page > totalSpPages) spPagerState.page = totalSpPages;
  if (spPagerState.page < 1) spPagerState.page = 1;
  const startSpIdx = (spPagerState.page - 1) * spPagerState.pageSize;
  const pageOrders = sortedOrders.slice(startSpIdx, startSpIdx + spPagerState.pageSize);

  const listTbody = document.getElementById('sp-list-tbody');
  if (!totalSp) {
    listTbody.innerHTML = `<tr><td colspan="7" class="py-6 text-center text-xs text-slate-400">Belum ada SP.</td></tr>`;
  } else {
    listTbody.innerHTML = pageOrders.map(sp => {
      const ordered = (sp.items || []).reduce((s, i) => s + (Number(i.qtyOrdered) || 0), 0);
      const received = (sp.items || []).reduce((s, i) => s + (Number(i.qtyReceived) || 0), 0);
      const statusClass = sp.status === 'Selesai Diterima'
        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
        : sp.status === 'Diterima Sebagian'
          ? 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
          : sp.status === 'Dibatalkan'
            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
            : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300';

      return `
        <tr>
          <td class="py-2 pr-2 font-mono text-xs font-bold text-center">${escapeHtml(sp.id)}</td>
          <td class="py-2 px-2 text-xs font-semibold text-center">${escapeHtml(sp.spType || 'SP Reguler')}</td>
          <td class="py-2 px-2 text-xs tabular-nums text-center">${escapeHtml(formatDateDDMMYYYY(sp.date))}</td>
          <td class="py-2 px-2 font-semibold text-center">${escapeHtml(sp.supplier)}</td>
          <td class="py-2 px-2 tabular-nums text-xs font-semibold text-center">${received}/${ordered}</td>
          <td class="py-2 px-2 text-center"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold ${statusClass}">${escapeHtml(sp.status)}</span></td>
          <td class="py-2 pl-2 whitespace-nowrap space-x-1 text-center">
            ${iconActionBtn('Rincian', 'text-sky-600', `openSpDetailModal('${escapeHtml(sp.id)}')`, ICON_DETAIL)}
            ${iconActionBtn('Edit', 'text-amber-600', `requestConfirmAction('Konfirmasi Edit SP', 'Ubah data Surat Pesanan ${escapeHtml(sp.id)}?', () => openEditSpModal('${escapeHtml(sp.id)}'), 'warning')`, ICON_EDIT)}
            ${iconActionBtn('Cetak / PDF SP', 'text-indigo-600', `printSavedSpPdf('${escapeHtml(sp.id)}')`, ICON_DOCX)}
            ${sp.status !== 'Selesai Diterima' && sp.status !== 'Dibatalkan' ? iconActionBtn('Terima', 'text-emerald-600', `jumpToReceivingSp('${escapeHtml(sp.id)}')`, ICON_RECEIVE) : ''}
            ${iconActionBtn('Hapus', 'text-rose-600', `confirmOrBlockDeletePurchaseOrder('${escapeHtml(sp.id)}')`, ICON_DELETE)}
          </td>
        </tr>
      `;
    }).join('');
  }

  if (listTbody) {
    const tbl = listTbody.closest('table');
    const anchor = (tbl && tbl.parentElement) ? tbl.parentElement : listTbody.parentElement;
    if (anchor) {
      let pagerEl = document.getElementById('sp-list-pager');
      if (!pagerEl) {
        pagerEl = document.createElement('div');
        pagerEl.id = 'sp-list-pager';
        pagerEl.className = 'w-full flex flex-wrap items-center justify-between gap-2 pt-3 mt-2 border-t border-slate-200/70 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300';
        anchor.insertAdjacentElement('afterend', pagerEl);
      }
      if (!totalSp) {
        pagerEl.innerHTML = '';
      } else {
        const fromNum = startSpIdx + 1;
        const toNum = Math.min(totalSp, startSpIdx + pageOrders.length);
        pagerEl.innerHTML = `
          <div class="flex items-center gap-2">
            <span>Menampilkan <b>${fromNum.toLocaleString('id-ID')}–${toNum.toLocaleString('id-ID')}</b> dari <b>${totalSp.toLocaleString('id-ID')}</b> SP</span>
            <select id="sp-list-page-size" class="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-semibold">
              ${[10, 20, 50, 100].map(sz => `<option value="${sz}" ${sz === spPagerState.pageSize ? 'selected' : ''}>${sz} / hal</option>`).join('')}
            </select>
          </div>
          <div class="flex items-center gap-1.5">
            <button type="button" data-sp-nav="first" ${spPagerState.page <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">« Awal</button>
            <button type="button" data-sp-nav="prev" ${spPagerState.page <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">‹ Sebelumnya</button>
            <span class="px-2 font-bold tabular-nums">Hal ${spPagerState.page.toLocaleString('id-ID')} / ${totalSpPages.toLocaleString('id-ID')}</span>
            <button type="button" data-sp-nav="next" ${spPagerState.page >= totalSpPages ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">Berikutnya ›</button>
            <button type="button" data-sp-nav="last" ${spPagerState.page >= totalSpPages ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">Akhir »</button>
          </div>
        `;
        const selSize = pagerEl.querySelector('#sp-list-page-size');
        if (selSize) {
          selSize.onchange = () => {
            spPagerState.pageSize = Number(selSize.value) || 20;
            spPagerState.page = 1;
            renderPurchaseOrdersView();
          };
        }
        pagerEl.querySelectorAll('[data-sp-nav]').forEach(btn => {
          btn.onclick = () => {
            const act = btn.getAttribute('data-sp-nav');
            if (act === 'first') spPagerState.page = 1;
            if (act === 'prev') spPagerState.page = Math.max(1, spPagerState.page - 1);
            if (act === 'next') spPagerState.page = Math.min(totalSpPages, spPagerState.page + 1);
            if (act === 'last') spPagerState.page = totalSpPages;
            renderPurchaseOrdersView();
          };
        });
      }
    }
  }

}

function openSpDetailModal(spId) {
  const sp = state.purchaseOrders.find(o => o.id === spId);
  if (!sp) return;

  const rowsHtml = (sp.items || []).map((it, idx) => `
    <tr>
      <td class="py-2 px-3 text-xs text-center">${idx + 1}</td>
      <td class="py-2 px-3 font-mono text-xs text-center">${escapeHtml(it.sku)}</td>
      <td class="py-2 px-3 font-semibold text-left col-med-name">${escapeHtml(it.name)}</td>
      <td class="py-2 px-3 text-xs text-center">${escapeHtml(it.unit || 'Strip')}</td>
      <td class="py-2 px-3 font-bold tabular-nums text-center">${Number(it.qtyOrdered) || 0}</td>
      <td class="py-2 px-3 tabular-nums text-center">${Number(it.qtyReceived) || 0}</td>
    </tr>
  `).join('');

  document.getElementById('recap-detail-title').textContent = `Rincian Surat Pesanan • ${sp.id}`;
  document.getElementById('recap-detail-subtitle').textContent = `${sp.spType || 'SP Reguler'} • PBF: ${sp.supplier} • Tanggal: ${formatDateDDMMYYYY(sp.date)}`;
  document.getElementById('recap-detail-body').innerHTML = `
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl">
      <div><span class="text-slate-500">Apoteker:</span> <strong>${escapeHtml(sp.apotekerName || state.settings.apotekerName || '-')}</strong></div>
      <div><span class="text-slate-500">SIA:</span> <strong class="font-mono">${escapeHtml(sp.siaNumber || state.settings.siaNumber || '-')}</strong></div>
      <div><span class="text-slate-500">SIPA:</span> <strong class="font-mono">${escapeHtml(sp.sipaNumber || state.settings.sipaNumber || '-')}</strong></div>
    </div>
    <div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
      <table class="w-full text-left border-collapse">
        <thead>
          <tr class="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500">
            <th class="py-2 px-3 text-center">No</th>
            <th class="py-2 px-3 text-center">SKU</th>
            <th class="py-2 px-3 text-left col-med-name">Obat</th>
            <th class="py-2 px-3 text-center">Satuan</th>
            <th class="py-2 px-3 text-center">Qty Pesan</th>
            <th class="py-2 px-3 text-center">Diterima</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 dark:divide-slate-800 text-xs">${rowsHtml}</tbody>
      </table>
    </div>
  `;
  const detailBodyEl = document.getElementById('recap-detail-body');
  if (detailBodyEl) {
    detailBodyEl.innerHTML += `
      <div class="flex justify-end pt-2">
        <button type="button" onclick="printSavedSpPdf('${escapeHtml(sp.id)}')" class="px-3.5 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white">
          Cetak / Simpan PDF SP
        </button>
      </div>
    `;
  }
  document.getElementById('recap-detail-modal').classList.remove('hidden');
}

let editSpDraftItems = [];

function renderEditSpMedicineOptions() {
  const sel = document.getElementById('edit-sp-med-select');
  if (!sel) return;
  const prev = sel.value;
  const q = (document.getElementById('edit-sp-med-search')?.value || '').toLowerCase().trim();
  const list = (state.medicines || []).filter(m =>
    !q || String(m.name || '').toLowerCase().includes(q) || String(m.sku || '').toLowerCase().includes(q)
  );
  sel.innerHTML = list.map(m =>
    `<option value="${escapeHtml(m.id)}">${escapeHtml(m.sku)} — ${escapeHtml(m.name)} (${Number(m.stock) || 0})</option>`
  ).join('');
  if (prev && list.some(m => m.id === prev)) sel.value = prev;
}

function isEditSpItemReceived(spId, item) {
  const itemRec = Number(item?.qtyReceived) || 0;
  if (itemRec > 0) return true;
  const linkedReceivings = (state.receivings || []).filter(r => String(r.spId || r.poId || '').trim() === String(spId || '').trim());
  return linkedReceivings.some(r => {
    if (Array.isArray(r.items) && r.items.length) {
      return r.items.some(rit => {
        const sameMed = (item.medicineId && rit.medicineId && rit.medicineId === item.medicineId) ||
                        (item.id && rit.id && rit.id === item.id) ||
                        (item.sku && rit.sku && String(rit.sku).trim() === String(item.sku).trim());
        return sameMed && (Number(rit.qtyReceived) || 0) > 0;
      });
    }
    return false;
  });
}

function syncEditSpDraftQuantitiesFromInputs() {
  document.querySelectorAll('.edit-sp-qty-input').forEach(inp => {
    const idx = parseInt(inp.getAttribute('data-sp-item-idx'), 10);
    if (!Number.isNaN(idx) && editSpDraftItems[idx]) {
      const minQty = Math.max(1, parseInt(editSpDraftItems[idx].qtyReceived, 10) || 1);
      editSpDraftItems[idx].qtyOrdered = Math.max(minQty, parseInt(inp.value, 10) || minQty);
    }
  });
  document.querySelectorAll('.edit-sp-active-input').forEach(inp => {
    const idx = parseInt(inp.getAttribute('data-sp-item-idx'), 10);
    if (!Number.isNaN(idx) && editSpDraftItems[idx]) {
      editSpDraftItems[idx].activeIngredient = String(inp.value || '').trim();
    }
  });
  document.querySelectorAll('.edit-sp-dosage-input').forEach(inp => {
    const idx = parseInt(inp.getAttribute('data-sp-item-idx'), 10);
    if (!Number.isNaN(idx) && editSpDraftItems[idx]) {
      editSpDraftItems[idx].dosageForm = String(inp.value || '').trim();
    }
  });
}

function removeItemFromEditSpModal(idx) {
  const spId = document.getElementById('edit-sp-id')?.value || '';
  const item = editSpDraftItems[idx];
  if (!item) return;
  if (isEditSpItemReceived(spId, item)) {
    showToast(`Obat "${item.name}" sudah ada yang diterima (${Number(item.qtyReceived) || 0}) sehingga tidak boleh dihapus.`, 'error');
    return;
  }
  syncEditSpDraftQuantitiesFromInputs();
  editSpDraftItems.splice(idx, 1);
  renderEditSpItemsTable();
  showToast(`${item.name} dihapus dari daftar item SP.`);
}

function renderEditSpItemsTable() {
  const thead = document.getElementById('edit-sp-items-thead');
  const tbody = document.getElementById('edit-sp-items-tbody');
  if (!tbody) return;
  const spId = document.getElementById('edit-sp-id')?.value || '';
  const spType = document.getElementById('edit-sp-type')?.value || 'SP Reguler';
  const needActive = isSpTypeRequiresActiveIngredient(spType);
  if (thead) {
    thead.innerHTML = needActive
      ? `<tr class="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500">
          <th class="py-2 px-3 text-center">SKU</th>
          <th class="py-2 px-3 text-left col-med-name">Obat</th>
          <th class="py-2 px-3 text-center">Zat Aktif &amp; Kekuatan <span class="text-rose-600">*</span></th>
          <th class="py-2 px-3 text-center">Bentuk Sediaan <span class="text-rose-600">*</span></th>
          <th class="py-2 px-3 text-center">Satuan</th>
          <th class="py-2 px-3 text-center">Qty Pesan</th>
          <th class="py-2 px-3 text-center">Diterima</th>
          <th class="py-2 px-3 text-center">Aksi</th>
        </tr>`
      : `<tr class="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500">
          <th class="py-2 px-3 text-center">SKU</th>
          <th class="py-2 px-3 text-left col-med-name">Obat</th>
          <th class="py-2 px-3 text-center">Satuan</th>
          <th class="py-2 px-3 text-center">Qty Pesan</th>
          <th class="py-2 px-3 text-center">Diterima</th>
          <th class="py-2 px-3 text-center">Aksi</th>
        </tr>`;
  }
  if (!editSpDraftItems.length) {
    tbody.innerHTML = `<tr><td colspan="${needActive ? 8 : 6}" class="py-4 text-center text-xs text-slate-400">Belum ada item obat di SP ini.</td></tr>`;
    return;
  }
  tbody.innerHTML = editSpDraftItems.map((it, idx) => {
    const recQty = Number(it.qtyReceived) || 0;
    const locked = isEditSpItemReceived(spId, it);
    const minOrd = Math.max(1, recQty);
    const curOrd = Math.max(minOrd, Number(it.qtyOrdered) || minOrd);
    const activeCells = needActive
      ? `<td class="py-2 px-3 text-center">
          <input type="text" data-sp-item-idx="${idx}" value="${escapeHtml(it.activeIngredient || '')}"
            placeholder="Zat aktif & kekuatan..."
            class="edit-sp-active-input w-40 max-w-full rounded-lg border ${String(it.activeIngredient || '').trim() ? 'border-slate-300 dark:border-slate-700' : 'border-rose-400 dark:border-rose-600'} bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs" />
        </td>
        <td class="py-2 px-3 text-center">
          <input type="text" data-sp-item-idx="${idx}" value="${escapeHtml(it.dosageForm || '')}"
            placeholder="Bentuk sediaan..."
            class="edit-sp-dosage-input w-36 max-w-full rounded-lg border ${String(it.dosageForm || '').trim() ? 'border-slate-300 dark:border-slate-700' : 'border-rose-400 dark:border-rose-600'} bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs" />
        </td>`
      : '';
    const actionBtn = locked
      ? `<button type="button" disabled title="Sudah ada yang diterima (${recQty}), tidak boleh dihapus"
           class="inline-flex items-center justify-center p-1.5 rounded-lg text-slate-300 dark:text-slate-600 bg-slate-100 dark:bg-slate-800/60 cursor-not-allowed">
           <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
         </button>`
      : `<button type="button" onclick="removeItemFromEditSpModal(${idx})" title="Hapus obat dari SP"
           class="inline-flex items-center justify-center p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40">
           <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
         </button>`;
    return `
    <tr>
      <td class="py-2 px-3 font-mono text-xs text-center">${escapeHtml(it.sku)}</td>
      <td class="py-2 px-3 font-semibold text-left col-med-name">${escapeHtml(it.name)}</td>
      ${activeCells}
      <td class="py-2 px-3 text-xs text-center">${escapeHtml(it.unit || 'Strip')}</td>
      <td class="py-2 px-3 text-center">
        <input type="number" min="${minOrd}" data-sp-item-idx="${idx}" value="${curOrd}"
          class="edit-sp-qty-input w-20 text-right rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-bold tabular-nums" />
      </td>
      <td class="py-2 px-3 tabular-nums text-xs text-center">${recQty}</td>
      <td class="py-2 px-3 text-center">${actionBtn}</td>
    </tr>
  `;
  }).join('');
}

function addItemToEditSpModal() {
  const spId = document.getElementById('edit-sp-id')?.value || '';
  const sp = (state.purchaseOrders || []).find(o => o.id === spId);
  const medId = document.getElementById('edit-sp-med-select')?.value;
  const qty = Math.max(1, parseInt(document.getElementById('edit-sp-med-qty')?.value, 10) || 1);
  const med = (state.medicines || []).find(m => String(m.id) === String(medId));
  if (!med) {
    showToast('Pilih obat terlebih dahulu.', 'error');
    return;
  }

  syncEditSpDraftQuantitiesFromInputs();
  if (sp) {
    const origItems = Array.isArray(sp.items) ? sp.items : [];
    for (const origIt of origItems) {
      if (isEditSpItemReceived(sp.id, origIt)) {
        const stillExists = editSpDraftItems.some(d =>
          (origIt.medicineId && d.medicineId === origIt.medicineId) ||
          (origIt.sku && d.sku && String(d.sku).trim() === String(origIt.sku).trim())
        );
        if (!stillExists) {
          showToast(`Item "${origIt.name}" sudah ada yang diterima dan tidak boleh dihapus.`, 'error');
          return;
        }
      }
    }
  }

  const factor = getMedUnitFactor(med);
  const spUnit = factor > 1 ? getMedPurchaseUnitName(med) : getMedSellUnitName(med);
  const existing = editSpDraftItems.find(i => i.medicineId === med.id);
  if (existing) {
    existing.qtyOrdered = (Number(existing.qtyOrdered) || 0) + qty;
  } else {
    editSpDraftItems.push({
      medicineId: med.id,
      sku: med.sku,
      name: med.name,
      unit: spUnit,
      sellUnit: getMedSellUnitName(med),
      unitConversion: factor,
      qtyOrdered: qty,
      qtyReceived: 0,
      defaultBuyPrice: Number(med.buyPrice) || 0
    });
  }
  renderEditSpItemsTable();
  showToast(`${med.name} ditambahkan ke daftar item SP.`);
}

function openEditSpModal(spId) {
  const sp = state.purchaseOrders.find(o => o.id === spId);
  if (!sp) return;
  document.getElementById('edit-sp-id').value = sp.id;
  document.getElementById('edit-sp-code-label').textContent = `No. SP: ${sp.id}`;
  const editSpTypeEl = document.getElementById('edit-sp-type');
  if (editSpTypeEl) {
    editSpTypeEl.value = sp.spType || 'SP Reguler';
    editSpTypeEl.disabled = true;
  }
  document.getElementById('edit-sp-date').value = sp.date || getTodayISO();
  if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('edit-sp-date');
  populatePbfDatalist();
  const editSpSupEl = document.getElementById('edit-sp-supplier');
  if (editSpSupEl) {
    const supVal = String(sp.supplier || '').trim();
    if (supVal && ![...editSpSupEl.options].some(o => o.value === supVal)) {
      const opt = document.createElement('option');
      opt.value = supVal;
      opt.textContent = supVal;
      editSpSupEl.appendChild(opt);
    }
    editSpSupEl.value = supVal;
  }
  document.getElementById('edit-sp-status').value = sp.status || 'Menunggu Kedatangan';
  document.getElementById('edit-sp-notes').value = sp.notes || '';

  const searchInp = document.getElementById('edit-sp-med-search');
  const qtyInp = document.getElementById('edit-sp-med-qty');
  if (searchInp) searchInp.value = '';
  if (qtyInp) qtyInp.value = '10';
  renderEditSpMedicineOptions();

  editSpDraftItems = (sp.items || []).map(it => ({ ...it }));
  renderEditSpItemsTable();

  document.getElementById('sp-edit-modal').classList.remove('hidden');
}

function closeEditSpModal() {
  document.getElementById('sp-edit-modal').classList.add('hidden');
}

bindFormWithConfirmation('edit-sp-form', 'Konfirmasi Simpan SP', () => 'Simpan perubahan data Surat Pesanan ini?', function (e) {
  e.preventDefault();
  const spId = document.getElementById('edit-sp-id').value;
  const sp = state.purchaseOrders.find(o => o.id === spId);
  if (!sp) return;

  syncEditSpDraftQuantitiesFromInputs();
  const targetSpType = sp.spType || document.getElementById('edit-sp-type').value || 'SP Reguler';
  if (isSpTypeRequiresActiveIngredient(targetSpType)) {
    const missingActive = editSpDraftItems.find(it => !String(it.activeIngredient || '').trim());
    if (missingActive) {
      renderEditSpItemsTable();
      showToast(`Untuk ${targetSpType}, kolom Zat Aktif & Kekuatan wajib diisi pada "${missingActive.name}".`, 'error');
      return;
    }
    const missingDosage = editSpDraftItems.find(it => !String(it.dosageForm || '').trim());
    if (missingDosage) {
      renderEditSpItemsTable();
      showToast(`Untuk ${targetSpType}, kolom Bentuk Sediaan wajib diisi pada "${missingDosage.name}".`, 'error');
      return;
    }
  }

  sp.spType = targetSpType;
  sp.date = document.getElementById('edit-sp-date').value || getTodayISO();
  sp.supplier = (document.getElementById('edit-sp-supplier').value || '').trim() || 'Umum';
  let nextStatus = document.getElementById('edit-sp-status').value || 'Menunggu Kedatangan';
  sp.notes = (document.getElementById('edit-sp-notes').value || '').trim();
  sp.items = editSpDraftItems.map(it => ({ ...it }));

  if (nextStatus !== 'Dibatalkan') {
    const totalOrdered = sp.items.reduce((s, it) => s + (Number(it.qtyOrdered) || 0), 0);
    const totalReceived = sp.items.reduce((s, it) => s + (Number(it.qtyReceived) || 0), 0);
    if (totalOrdered > 0 && totalReceived >= totalOrdered) {
      nextStatus = 'Selesai Diterima';
    } else if (totalReceived > 0) {
      nextStatus = 'Diterima Sebagian';
    } else if (nextStatus === 'Diterima Sebagian' || nextStatus === 'Selesai Diterima') {
      nextStatus = 'Menunggu Kedatangan';
    }
  }
  sp.status = nextStatus;

  if (rcvActiveContextKey === sp.id) {
    rcvActiveContextKey = null;
    rcvActiveRows = [];
  }

  saveState();
  closeEditSpModal();
  refreshAllViews();
  showToast(`SP ${spId} diperbarui.`);
});

function hasReceivedItemsForSp(spId) {
  const sp = (state.purchaseOrders || []).find(o => o.id === spId);
  const itemReceived = Array.isArray(sp?.items) && sp.items.some(it => (Number(it.qtyReceived) || 0) > 0);
  const linkedReceivings = (state.receivings || []).filter(r => r.spId === spId);
  const rcvQty = linkedReceivings.reduce((sum, r) => {
    if (Array.isArray(r.items) && r.items.length) {
      return sum + r.items.reduce((s, it) => s + (Number(it.qtyReceived) || 0), 0);
    }
    return sum + (Number(r.totalQtyReceived) || 0);
  }, 0);
  return itemReceived || linkedReceivings.length > 0 || rcvQty > 0;
}

function confirmOrBlockDeletePurchaseOrder(spId) {
  if (hasReceivedItemsForSp(spId)) {
    showToast(
      `SP ${spId} tidak bisa dihapus karena ada obat yang sudah diterima. Hapus data penerimaannya terlebih dahulu.`,
      'error'
    );
    return;
  }
  requestConfirmAction(
    'Konfirmasi Hapus SP',
    `Hapus Surat Pesanan ${spId}?`,
    () => deletePurchaseOrder(spId),
    'danger'
  );
}

function deletePurchaseOrder(spId) {
  if (hasReceivedItemsForSp(spId)) {
    showToast(
      `SP ${spId} tidak bisa dihapus karena ada obat yang sudah diterima. Hapus data penerimaannya terlebih dahulu.`,
      'error'
    );
    return;
  }
  state.purchaseOrders = state.purchaseOrders.filter(o => o.id !== spId);
  saveState();
  refreshAllViews();
  showToast(`SP ${spId} dihapus.`);
}

function renderSpDraftTableOnly() {
  const spType = document.getElementById('sp-type-select')?.value || 'SP Reguler';
  const needActive = isSpTypeRequiresActiveIngredient(spType);
  const draftThead = document.getElementById('sp-draft-thead');
  const draftTbody = document.getElementById('sp-draft-tbody');
  if (!draftTbody) return;

  if (draftThead) {
    draftThead.innerHTML = needActive
      ? `<tr class="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500">
          <th class="py-2 px-3 text-center">SKU</th>
          <th class="py-2 px-3 text-left col-med-name">Obat</th>
          <th class="py-2 px-3 text-center">Zat Aktif &amp; Kekuatan <span class="text-rose-600">*</span></th>
          <th class="py-2 px-3 text-center">Bentuk Sediaan <span class="text-rose-600">*</span></th>
          <th class="py-2 px-3 text-center">Satuan</th>
          <th class="py-2 px-3 text-center">Qty</th>
          <th class="py-2 px-3 text-center">Aksi</th>
        </tr>`
      : `<tr class="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500">
          <th class="py-2 px-3 text-center">SKU</th>
          <th class="py-2 px-3 text-left col-med-name">Obat</th>
          <th class="py-2 px-3 text-center">Satuan</th>
          <th class="py-2 px-3 text-center">Qty</th>
          <th class="py-2 px-3 text-center">Aksi</th>
        </tr>`;
  }

  if (!spDraftItems.length) {
    draftTbody.innerHTML = `<tr><td colspan="${needActive ? 7 : 5}" class="py-5 text-center text-xs text-slate-400">Belum ada item.</td></tr>`;
    return;
  }

  draftTbody.innerHTML = spDraftItems.map((it, idx) => {
    const activeCell = needActive
      ? `<td class="py-2 px-3 text-center">
          <input type="text" data-draft-active-idx="${idx}" value="${escapeHtml(it.activeIngredient || '')}"
            placeholder="Wajib isi zat aktif & kekuatan..."
            oninput="updateSpDraftActiveIngredient(${idx}, this.value)"
            onchange="updateSpDraftActiveIngredient(${idx}, this.value)"
            class="sp-draft-active-input w-48 max-w-full rounded-lg border ${String(it.activeIngredient || '').trim() ? 'border-slate-300 dark:border-slate-700' : 'border-rose-400 dark:border-rose-600'} bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs" />
        </td>
        <td class="py-2 px-3 text-center">
          <input type="text" data-draft-dosage-idx="${idx}" value="${escapeHtml(it.dosageForm || '')}"
            placeholder="Wajib isi bentuk sediaan..."
            oninput="updateSpDraftDosageForm(${idx}, this.value)"
            onchange="updateSpDraftDosageForm(${idx}, this.value)"
            class="sp-draft-dosage-input w-40 max-w-full rounded-lg border ${String(it.dosageForm || '').trim() ? 'border-slate-300 dark:border-slate-700' : 'border-rose-400 dark:border-rose-600'} bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs" />
        </td>`
      : '';
    return `
      <tr>
        <td class="py-2 px-3 font-mono text-xs text-center">${escapeHtml(it.sku)}</td>
        <td class="py-2 px-3 font-semibold text-left col-med-name">${escapeHtml(it.name)}</td>
        ${activeCell}
        <td class="py-2 px-3 text-xs text-center">${escapeHtml(it.unit || 'Strip')}</td>
        <td class="py-2 px-3 text-center">
          <input type="number" min="1" value="${it.qtyOrdered}" onchange="updateSpDraftQty(${idx}, this.value)"
            class="w-20 text-right rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-bold tabular-nums" />
        </td>
        <td class="py-2 px-3 text-left col-med-name">${iconActionBtn('Hapus', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus Item SP', 'Hapus ${escapeHtml(it.name)} dari draf SP?', () => removeSpDraftItem(${idx}), 'danger')`, ICON_DELETE)}</td>
      </tr>
    `;
  }).join('');
}

function addSpDraftItem() {
  const medId = document.getElementById('sp-med-select').value;
  const qty = Math.max(1, parseInt(document.getElementById('sp-qty-input').value, 10) || 1);
  const med = state.medicines.find(m => m.id === medId);
  if (!med) return;

  const factor = getMedUnitFactor(med);
  const spUnit = factor > 1 ? getMedPurchaseUnitName(med) : getMedSellUnitName(med);
  const existing = spDraftItems.find(i => i.medicineId === med.id);
  if (existing) {
    existing.qtyOrdered += qty;
  } else {
    spDraftItems.push({
      medicineId: med.id,
      sku: med.sku,
      name: med.name,
      unit: spUnit,
      sellUnit: getMedSellUnitName(med),
      unitConversion: factor,
      activeIngredient: '',
      dosageForm: '',
      qtyOrdered: qty,
      qtyReceived: 0,
      defaultBuyPrice: Number(med.buyPrice) || 0
    });
  }
  renderPurchaseOrdersView();
}

function updateSpDraftActiveIngredient(idx, val) {
  if (!spDraftItems[idx]) return;
  spDraftItems[idx].activeIngredient = String(val || '').trim();
  const inp = document.querySelector(`.sp-draft-active-input[data-draft-active-idx="${idx}"]`);
  if (inp) {
    if (spDraftItems[idx].activeIngredient) {
      inp.classList.remove('border-rose-400', 'dark:border-rose-600');
      inp.classList.add('border-slate-300', 'dark:border-slate-700');
    } else {
      inp.classList.remove('border-slate-300', 'dark:border-slate-700');
      inp.classList.add('border-rose-400', 'dark:border-rose-600');
    }
  }
}

function updateSpDraftDosageForm(idx, val) {
  if (!spDraftItems[idx]) return;
  spDraftItems[idx].dosageForm = String(val || '').trim();
  const inp = document.querySelector(`.sp-draft-dosage-input[data-draft-dosage-idx="${idx}"]`);
  if (inp) {
    if (spDraftItems[idx].dosageForm) {
      inp.classList.remove('border-rose-400', 'dark:border-rose-600');
      inp.classList.add('border-slate-300', 'dark:border-slate-700');
    } else {
      inp.classList.remove('border-slate-300', 'dark:border-slate-700');
      inp.classList.add('border-rose-400', 'dark:border-rose-600');
    }
  }
}

function updateSpDraftQty(idx, val) {
  if (!spDraftItems[idx]) return;
  spDraftItems[idx].qtyOrdered = Math.max(1, parseInt(val, 10) || 1);
  renderPurchaseOrdersView();
}

function removeSpDraftItem(idx) {
  spDraftItems.splice(idx, 1);
  renderPurchaseOrdersView();
}

function executeSavePurchaseOrder() {
  if (!spDraftItems.length) {
    showToast('Daftar item SP kosong.', 'error');
    return;
  }
  const spType = document.getElementById('sp-type-select').value || 'SP Reguler';
  const needActive = isSpTypeRequiresActiveIngredient(spType);
  document.querySelectorAll('.sp-draft-active-input').forEach(inp => {
    const idx = parseInt(inp.getAttribute('data-draft-active-idx'), 10);
    if (!Number.isNaN(idx) && spDraftItems[idx]) {
      spDraftItems[idx].activeIngredient = String(inp.value || '').trim();
    }
  });
  document.querySelectorAll('.sp-draft-dosage-input').forEach(inp => {
    const idx = parseInt(inp.getAttribute('data-draft-dosage-idx'), 10);
    if (!Number.isNaN(idx) && spDraftItems[idx]) {
      spDraftItems[idx].dosageForm = String(inp.value || '').trim();
    }
  });
  if (needActive) {
    const missingActiveItem = spDraftItems.find(it => !String(it.activeIngredient || '').trim());
    if (missingActiveItem) {
      renderSpDraftTableOnly();
      showToast(`Untuk ${spType}, kolom Zat Aktif & Kekuatan wajib diisi pada "${missingActiveItem.name}". SP tidak dapat diterbitkan.`, 'error');
      return;
    }
    const missingDosageItem = spDraftItems.find(it => !String(it.dosageForm || '').trim());
    if (missingDosageItem) {
      renderSpDraftTableOnly();
      showToast(`Untuk ${spType}, kolom Bentuk Sediaan wajib diisi pada "${missingDosageItem.name}". SP tidak dapat diterbitkan.`, 'error');
      return;
    }
  }
  const supplier = getSelectedSpSupplier();
  const date = document.getElementById('sp-date-input').value || getTodayISO();
  const notes = (document.getElementById('sp-notes-input').value || '').trim();
  const id = getNextSpNumber(spType);

  state.purchaseOrders.unshift({
    id,
    timestamp: new Date().toISOString(),
    spType,
    date,
    supplier,
    apotekerName: state.settings.apotekerName || '-',
    siaNumber: state.settings.siaNumber || '-',
    sipaNumber: state.settings.sipaNumber || '-',
    notes,
    status: 'Menunggu Kedatangan',
    items: spDraftItems.map(i => ({
      ...i,
      activeIngredient: needActive ? String(i.activeIngredient || '').trim() : '',
      dosageForm: needActive ? String(i.dosageForm || '').trim() : ''
    }))
  });

  spDraftItems = [];
  document.getElementById('sp-notes-input').value = '';
  saveState();
  refreshAllViews();
  showToast(`${id} diterbitkan.`);
}

function jumpToReceivingSp(spId) {
  switchView('receiving');
  if (typeof renderReceivingView === 'function') {
    renderReceivingView();
  }
  const sel = document.getElementById('rcv-sp-select');
  if (sel && spId) {
    if (![...sel.options].some(o => o.value === spId)) {
      const spObj = (state.purchaseOrders || []).find(o => o.id === spId);
      const opt = document.createElement('option');
      opt.value = spId;
      opt.textContent = spObj ? `${spObj.id} — ${spObj.supplier}` : spId;
      sel.appendChild(opt);
    }
    sel.value = spId;
    if (typeof onReceivingSpSelectionChange === 'function') {
      onReceivingSpSelectionChange();
    }
  }
}

function isSpItemOrderedInPurchaseUnit(it, med) {
  const factor = Math.max(1, parseInt(it?.unitConversion || med?.unitConversion, 10) || 1);
  if (factor <= 1) return false;
  const pUnit = getMedPurchaseUnitName(med).toLowerCase();
  const sUnit = getMedSellUnitName(med).toLowerCase();
  const spUnit = String(it?.unit || '').trim().toLowerCase();
  if (!spUnit) return true;
  return spUnit === pUnit && spUnit !== sUnit;
}

function buildReceivingRowsForContext(spId) {
  if (spId === '__MANUAL__') {
    return [];
  }
  const sp = state.purchaseOrders.find(o => o.id === spId);
  if (!sp) return [];
  return (sp.items || []).map(it => {
    const med = state.medicines.find(m => m.id === it.medicineId);
    const factor = typeof getEffectiveUnitFactorForSpItem === 'function' ? getEffectiveUnitFactorForSpItem(it, med) : getMedUnitFactor(med);
    const usePurchaseMode = factor > 1 ? true : (isSpItemOrderedInPurchaseUnit(it, med) && getMedUnitFactor(med) > 1);
    const rcvUnitMode = usePurchaseMode ? 'purchase' : 'sell';
    const tempRow = { rcvUnitMode };
    const orderedInUnit = getSpItemOrderedInReceivingUnit(it, med, tempRow);
    const remainingInUnit = Math.max(0, getSpItemRemainingInReceivingUnit(it, med, tempRow));
    const baseBuy = Number(it.defaultBuyPrice ?? med?.buyPrice) || 0;
    return {
      medicineId: it.medicineId,
      sku: it.sku || med?.sku || '',
      name: it.name || med?.name || 'Obat',
      qtyOrdered: orderedInUnit,
      remaining: remainingInUnit,
      qtyToReceive: remainingInUnit,
      rcvUnitMode,
      lockedToSpUnit: true,
      buyPrice: usePurchaseMode ? Math.round(baseBuy * factor) : baseBuy,
      batch: normalizeBatchCode(med?.batch || ''),
      expiryDate: med?.expiryDate || getDaysFromNowISO(365),
      isManualExtra: false
    };
  });
}

function renderReceivingManualOptions() {
  const sel = document.getElementById('rcv-manual-med-select');
  if (!sel) return;
  const prev = sel.value;
  const q = (document.getElementById('rcv-manual-search')?.value || '').toLowerCase().trim();
  const list = state.medicines.filter(m =>
    !q || String(m.name).toLowerCase().includes(q) || String(m.sku).toLowerCase().includes(q)
  );
  sel.innerHTML = list.map(m => {
    const bTxt = m.batch ? ` • Batch: ${m.batch}` : '';
    const eTxt = m.expiryDate ? ` • ED: ${formatDateDDMMYYYY(m.expiryDate)}` : '';
    return `<option value="${escapeHtml(m.id)}">${escapeHtml(m.sku)} — ${escapeHtml(m.name)} (Stok: ${Number(m.stock) || 0}${bTxt}${eTxt})</option>`;
  }).join('');
  if (prev && list.some(m => m.id === prev)) {
    sel.value = prev;
  } else if (list.length) {
    sel.value = list[0].id;
    onReceivingManualMedChange();
  }
}

function onReceivingManualMedChange() {
  const medId = document.getElementById('rcv-manual-med-select')?.value;
  const med = state.medicines.find(m => m.id === medId);
  if (!med) return;
  const buyInp = document.getElementById('rcv-manual-buy');
  const batchInp = document.getElementById('rcv-manual-batch');
  const edInp = document.getElementById('rcv-manual-ed');
  if (buyInp) buyInp.value = String(Number(med.buyPrice) || 0);
  if (batchInp) batchInp.value = med.batch || '';
  if (edInp) {
    edInp.value = med.expiryDate || getDaysFromNowISO(365);
    if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('rcv-manual-ed');
  }
  updateReceivingManualPreview();
}

function updateReceivingManualPreview() {
  const prevEl = document.getElementById('rcv-manual-subtotal-preview');
  if (!prevEl) return;
  const qty = parseReceivingNumericValue(document.getElementById('rcv-manual-qty')?.value, true);
  const buy = parseReceivingNumericValue(document.getElementById('rcv-manual-buy')?.value, false);
  prevEl.textContent = formatRupiah(qty * buy);
}

function addManualItemToReceiving() {
  syncReceivingNumericInputsToState();
  const medId = document.getElementById('rcv-manual-med-select')?.value;
  const med = state.medicines.find(m => m.id === medId);
  if (!med) {
    showToast('Pilih obat terlebih dahulu.', 'error');
    return;
  }
  const qty = Math.max(1, parseInt(document.getElementById('rcv-manual-qty')?.value, 10) || 1);
  const buyPrice = Math.max(0, Number(document.getElementById('rcv-manual-buy')?.value) || 0);
  const batch = (document.getElementById('rcv-manual-batch')?.value || '').trim() || med.batch || '';
  const expiryDate = document.getElementById('rcv-manual-ed')?.value || med.expiryDate || getDaysFromNowISO(365);

  const spId = document.getElementById('rcv-sp-select')?.value || '__MANUAL__';
  if (rcvActiveContextKey !== spId) {
    rcvActiveContextKey = spId;
    rcvActiveRows = buildReceivingRowsForContext(spId);
  }

  const existingIdx = rcvActiveRows.findIndex(r => r.medicineId === med.id && r.isManualExtra);
  if (existingIdx !== -1) {
    rcvActiveRows[existingIdx].qtyToReceive += qty;
    rcvActiveRows[existingIdx].buyPrice = buyPrice;
    rcvActiveRows[existingIdx].batch = batch;
    rcvActiveRows[existingIdx].expiryDate = expiryDate;
  } else {
    const baseUnitLabel = (typeof getMedSellUnitName === 'function') ? getMedSellUnitName(med) : (med.unit || 'Strip');
    const convFactor = (typeof getMedUnitFactor === 'function') ? getMedUnitFactor(med) : (Math.max(1, parseInt(med.unitConversion, 10) || 1));
    rcvActiveRows.push({
      medicineId: med.id,
      sku: med.sku,
      name: med.name,
      sourceUnit: baseUnitLabel,
      sourceQty: qty,
      unitConversion: convFactor,
      sellUnit: baseUnitLabel,
      rawBuyPrice: buyPrice,
      qtyOrdered: 0,
      remaining: 0,
      qtyToReceive: qty,
      buyPrice,
      batch,
      expiryDate,
      isManualExtra: true
    });
  }

  renderReceivingItemsTable();
  showToast(`${med.name} ditambahkan ke daftar penerimaan.`);
}

function getEffectiveUnitFactorForSpItem(spItem, med) {
  const medFac = getMedUnitFactor(med);
  if (medFac > 1) return medFac;
  const spFac = parseInt(spItem?.unitConversion, 10);
  return Number.isFinite(spFac) && spFac > 1 ? spFac : 1;
}

function roundConvertedQty(val) {
  const n = Number(val) || 0;
  return Math.round(n * 100) / 100;
}

function getSpItemOrderedInReceivingUnit(spItem, med, row) {
  const ordered = Number(spItem?.qtyOrdered) || 0;
  const factor = getEffectiveUnitFactorForSpItem(spItem, med);
  const spInPurchase = factor > 1 ? true : isSpItemOrderedInPurchaseUnit(spItem, med);
  const isPurchaseUnit = (row?.rcvUnitMode === 'purchase') && factor > 1;
  if (spInPurchase && !isPurchaseUnit) {
    return roundConvertedQty(ordered * factor);
  }
  if (!spInPurchase && isPurchaseUnit) {
    return factor > 1 ? roundConvertedQty(ordered / factor) : roundConvertedQty(ordered);
  }
  return roundConvertedQty(ordered);
}

function getSpItemRemainingInReceivingUnit(spItem, med, row) {
  const ordered = Number(spItem?.qtyOrdered) || 0;
  const received = Number(spItem?.qtyReceived) || 0;
  const remSpUnit = Math.max(0, ordered - received);
  const factor = getEffectiveUnitFactorForSpItem(spItem, med);
  const spInPurchase = factor > 1 ? true : isSpItemOrderedInPurchaseUnit(spItem, med);
  const isPurchaseUnit = (row?.rcvUnitMode === 'purchase') && factor > 1;
  if (spInPurchase && !isPurchaseUnit) {
    return roundConvertedQty(remSpUnit * factor);
  }
  if (!spInPurchase && isPurchaseUnit) {
    return factor > 1 ? roundConvertedQty(remSpUnit / factor) : roundConvertedQty(remSpUnit);
  }
  return roundConvertedQty(remSpUnit);
}

function findExceedingReceivingRows(spId, rows) {
  if (!spId || spId === '__MANUAL__') return [];
  const sp = (state.purchaseOrders || []).find(o => o.id === spId);
  if (!sp || !Array.isArray(sp.items)) return [];

  const issues = [];
  (rows || []).forEach(row => {
    const rawQty = Math.max(0, parseInt(row?.qtyToReceive, 10) || 0);
    if (rawQty <= 0) return;

    const spItem = sp.items.find(i => i.medicineId === row.medicineId);
    const med = (state.medicines || []).find(m => m.id === row.medicineId);

    if (!spItem || row.isManualExtra) {
      issues.push({
        name: row.name || med?.name || 'Obat',
        entered: rawQty,
        maxAllowed: 0,
        unit: row?.rcvUnitMode === 'purchase' ? getMedPurchaseUnitName(med) : (med?.unit || 'Strip'),
        notInSp: true
      });
      return;
    }

    const orderedInUnit = getSpItemOrderedInReceivingUnit(spItem, med, row);
    const remInUnit = getSpItemRemainingInReceivingUnit(spItem, med, row);
    const unitLabel = row?.rcvUnitMode === 'purchase'
      ? getMedPurchaseUnitName(med)
      : (spItem.unit || med?.unit || 'Strip');

    if (rawQty > remInUnit + 1e-6 || rawQty > orderedInUnit + 1e-6) {
      issues.push({
        name: row.name || spItem.name || med?.name || 'Obat',
        entered: rawQty,
        maxAllowed: Math.min(remInUnit, orderedInUnit),
        orderedQty: orderedInUnit,
        unit: unitLabel,
        notInSp: false
      });
    }
  });
  return issues;
}

function parseReceivingNumericValue(val, isInt = false) {
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return 0;
    return isInt ? Math.max(0, Math.floor(val)) : Math.max(0, val);
  }
  let raw = String(val ?? '').trim();
  if (!raw) return 0;
  // Normalize Indonesian formatted numbers if pasted/entered (e.g. "10.000" or "10,5")
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(raw)) {
    raw = raw.replace(/\./g, '').replace(',', '.');
  } else {
    raw = raw.replace(/,/g, '.');
  }
  const num = isInt ? parseInt(raw, 10) : parseFloat(raw);
  if (!Number.isFinite(num)) return 0;
  return isInt ? Math.max(0, Math.floor(num)) : Math.max(0, num);
}

function syncReceivingNumericInputsToState() {
  const tbody = document.getElementById('rcv-items-tbody');
  if (!tbody || !Array.isArray(rcvActiveRows)) return;
  tbody.querySelectorAll('input[data-rcv-idx][data-rcv-field]').forEach(inp => {
    const idx = parseInt(inp.getAttribute('data-rcv-idx'), 10);
    const field = inp.getAttribute('data-rcv-field');
    if (!Number.isInteger(idx) || !rcvActiveRows[idx]) return;
    if (field === 'qtyToReceive') {
      rcvActiveRows[idx].qtyToReceive = parseReceivingNumericValue(inp.value, true);
    } else if (field === 'buyPrice') {
      rcvActiveRows[idx].buyPrice = parseReceivingNumericValue(inp.value, false);
    }
  });
}

function refreshReceivingRowAndTotal(idx = -1) {
  syncReceivingNumericInputsToState();
  const rows = Array.isArray(rcvActiveRows) ? rcvActiveRows : [];
  let grandTotal = 0;
  rows.forEach((row, rIdx) => {
    const q = parseReceivingNumericValue(row.qtyToReceive, true);
    const b = parseReceivingNumericValue(row.buyPrice, false);
    const lineAmt = q * b;
    grandTotal += lineAmt;
    if (idx < 0 || rIdx === idx) {
      const subEl = document.getElementById(`rcv-row-subtotal-${rIdx}`);
      if (subEl) {
        subEl.textContent = formatRupiah(lineAmt);
      }
    }
  });
  const totalEl = document.getElementById('rcv-total-amount-display');
  if (totalEl) {
    totalEl.textContent = formatRupiah(grandTotal);
  }
  if (typeof updateReceivingPartialSummary === 'function') {
    updateReceivingPartialSummary();
  }
}

function onReceivingRowUnitModeChange(idx, nextMode) {
  syncReceivingNumericInputsToState();
  const row = Array.isArray(rcvActiveRows) ? rcvActiveRows[idx] : null;
  if (!row) return;
  const prevMode = row.rcvUnitMode === 'purchase' ? 'purchase' : 'sell';
  const normalizedNext = nextMode === 'purchase' ? 'purchase' : 'sell';
  const medRef = (state.medicines || []).find(m => m.id === row.medicineId);
  const fac = Math.max(1, Number(row.unitConversion) || (medRef ? getMedUnitFactor(medRef) : 1));
  if (prevMode !== normalizedNext && fac > 1) {
    const curBuy = parseReceivingNumericValue(row.buyPrice, false);
    if (normalizedNext === 'purchase') {
      row.buyPrice = Math.round(curBuy * fac);
    } else {
      row.buyPrice = Math.round(curBuy / fac);
    }
  }
  row.rcvUnitMode = normalizedNext;
  renderReceivingItemsTable();
}

function updateReceivingRowField(idx, field, val, shouldClamp = true) {
  if (!Array.isArray(rcvActiveRows) || !rcvActiveRows.length) {
    const fallbackSpId = document.getElementById('rcv-sp-select')?.value || '__MANUAL__';
    rcvActiveContextKey = fallbackSpId;
    rcvActiveRows = buildReceivingRowsForContext(fallbackSpId);
  }
  if (!Array.isArray(rcvActiveRows) || !rcvActiveRows[idx]) return;
  if (field === 'qtyToReceive') {
    const parsed = parseReceivingNumericValue(val, true);
    const spId = document.getElementById('rcv-sp-select')?.value || rcvActiveContextKey || '__MANUAL__';
    const row = rcvActiveRows[idx];
    if (spId && spId !== '__MANUAL__') {
      const sp = (state.purchaseOrders || []).find(o => o.id === spId);
      const spItem = sp && Array.isArray(sp.items) ? sp.items.find(i => i.medicineId === row.medicineId) : null;
      const med = (state.medicines || []).find(m => m.id === row.medicineId);
      if (!spItem || row.isManualExtra) {
        rcvActiveRows[idx].qtyToReceive = 0;
        renderReceivingItemsTable();
        showToast(`"${row.name}" tidak ada pada ${spId} dan tidak dapat diterima melebihi SP.`, 'error');
        return;
      }
      const maxAllowed = Math.floor(Math.min(
        getSpItemRemainingInReceivingUnit(spItem, med, row),
        getSpItemOrderedInReceivingUnit(spItem, med, row)
      ));
      if (parsed > maxAllowed && shouldClamp) {
        rcvActiveRows[idx].qtyToReceive = maxAllowed;
        renderReceivingItemsTable();
        showToast(`Jumlah terima "${row.name}" tidak boleh melebihi sisa/jumlah SP (maks. ${maxAllowed} ${row.rcvUnitMode === 'purchase' ? getMedPurchaseUnitName(med) : (spItem.unit || med?.unit || 'Strip')}).`, 'error');
        return;
      }
    }
    rcvActiveRows[idx].qtyToReceive = parsed;
  } else if (field === 'buyPrice') {
    rcvActiveRows[idx].buyPrice = parseReceivingNumericValue(val, false);
  } else if (field === 'batch') {
    rcvActiveRows[idx].batch = normalizeBatchCode(val);
  } else if (field === 'expiryDate') {
    rcvActiveRows[idx].expiryDate = val || getDaysFromNowISO(365);
  }
  refreshReceivingRowAndTotal(idx);
}

(function bindReceivingLiveCalcDelegation() {
  if (typeof document === 'undefined' || window.__rcvLiveCalcBound) return;
  window.__rcvLiveCalcBound = true;
  ['input', 'change', 'keyup'].forEach(evtName => {
    document.addEventListener(evtName, (e) => {
      const target = e.target;
      if (!target || !target.closest) return;
      if (target.closest('#rcv-items-tbody')) {
        const idxAttr = target.getAttribute('data-rcv-idx');
        const field = target.getAttribute('data-rcv-field');
        if (idxAttr !== null && (field === 'qtyToReceive' || field === 'buyPrice')) {
          updateReceivingRowField(parseInt(idxAttr, 10), field, target.value, evtName === 'change');
        }
        return;
      }
      if (target.id === 'rcv-manual-qty' || target.id === 'rcv-manual-buy') {
        if (typeof updateReceivingManualPreview === 'function') {
          updateReceivingManualPreview();
        }
      }
    }, true);
  });
})();

function removeReceivingRow(idx) {
  syncReceivingNumericInputsToState();
  if (idx < 0 || idx >= rcvActiveRows.length) return;
  rcvActiveRows.splice(idx, 1);
  renderReceivingItemsTable();
}

function syncReceivingManualPanelVisibility(spId) {
  const panel = document.getElementById('rcv-manual-panel');
  if (!panel) return;
  const isManual = (spId || document.getElementById('rcv-sp-select')?.value || '__MANUAL__') === '__MANUAL__';
  panel.classList.toggle('hidden', !isManual);
}

function updateReceivingPartialSummary() {
  const hintEl = document.getElementById('rcv-partial-hint');
  if (!hintEl) return;
  const spId = document.getElementById('rcv-sp-select')?.value || rcvActiveContextKey || '__MANUAL__';
  if (!spId || spId === '__MANUAL__') {
    hintEl.innerHTML = 'Mode <strong>Tanpa SP / Input Manual</strong>: tambahkan item obat lalu klik <strong>Simpan Penerimaan</strong>.';
    return;
  }
  const sp = (state.purchaseOrders || []).find(o => o.id === spId);
  if (!sp) return;
  const rows = Array.isArray(rcvActiveRows) ? rcvActiveRows : [];
  let totalRem = 0;
  let totalRcvNow = 0;
  let activeItemCount = 0;
  rows.forEach(r => {
    const rem = Math.max(0, Number(r.remaining) || 0);
    const qNow = parseReceivingNumericValue(r.qtyToReceive, true);
    totalRem += rem;
    totalRcvNow += qNow;
    if (qNow > 0) activeItemCount += 1;
  });
  const willBePartial = totalRcvNow > 0 && totalRcvNow < totalRem;
  const modeBadge = totalRcvNow <= 0
    ? '<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">Belum ada qty terima</span>'
    : (willBePartial
        ? '<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300">Status SP: Diterima Sebagian</span>'
        : '<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300">Status SP: Selesai Diterima</span>');
  hintEl.innerHTML = `${modeBadge} <span class="ml-1">Terima sekarang: <strong>${totalRcvNow.toLocaleString('id-ID')}</strong> (${activeItemCount} item) dari sisa SP <strong>${totalRem.toLocaleString('id-ID')}</strong>.</span>`;
}

function onReceivingSpSelectionChange() {
  const spId = document.getElementById('rcv-sp-select')?.value || '__MANUAL__';
  const supInp = document.getElementById('rcv-supplier-input');
  if (spId !== '__MANUAL__') {
    const sp = state.purchaseOrders.find(o => o.id === spId);
    if (sp && supInp) supInp.value = sp.supplier || '';
  }
  syncReceivingManualPanelVisibility(spId);
  rcvActiveContextKey = spId;
  rcvActiveRows = buildReceivingRowsForContext(spId);
  renderReceivingItemsTable();
}

function renderReceivingItemsTable() {
  syncReceivingManualPanelVisibility();
  const tbody = document.getElementById('rcv-items-tbody');
  if (!tbody) return;

  if (!Array.isArray(rcvActiveRows) || !rcvActiveRows.length) {
    tbody.innerHTML = `<tr><td colspan="9" class="py-5 text-center text-xs text-slate-400">Pilih SP atau gunakan "Tambah Item Obat Manual" di atas.</td></tr>`;
    refreshReceivingRowAndTotal(-1);
    return;
  }

  const activeSpId = document.getElementById('rcv-sp-select')?.value || rcvActiveContextKey || '__MANUAL__';
  const activeSpObj = (activeSpId && activeSpId !== '__MANUAL__')
    ? (state.purchaseOrders || []).find(o => o.id === activeSpId)
    : null;

  tbody.innerHTML = rcvActiveRows.map((it, idx) => {
    const medRef = (state.medicines || []).find(m => m.id === it.medicineId);
    if (activeSpObj && !it.isManualExtra) {
      const spItemRef = (activeSpObj.items || []).find(i => i.medicineId === it.medicineId);
      if (spItemRef) {
        it.qtyOrdered = getSpItemOrderedInReceivingUnit(spItemRef, medRef, it);
        it.remaining = Math.max(0, getSpItemRemainingInReceivingUnit(spItemRef, medRef, it));
      }
    }
    const isPriceManual = medRef && medRef.priceMode === 'manual';
    const curSell = medRef ? (Number(medRef.sellPrice) || 0) : 0;
    const projSell = medRef
      ? (isPriceManual ? curSell : computeStandardSellPrice(it.buyPrice, medRef.category))
      : 0;
    const sellDiff = projSell - curSell;
    const badgeHtml = isPriceManual
      ? '<span class="ml-1.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300">Harga Manual</span>'
      : (sellDiff !== 0
          ? `<span class="ml-1.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${sellDiff > 0 ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300' : 'bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-300'}">Jual ${sellDiff > 0 ? '+' : ''}${formatRupiah(sellDiff)}</span>`
          : '');
    const rowQty = parseReceivingNumericValue(it.qtyToReceive, true);
    const rowBuy = parseReceivingNumericValue(it.buyPrice, false);
    return `
    <tr>
      <td class="py-2 px-3 font-semibold text-left col-med-name">
        ${escapeHtml(it.name)}
        ${it.isManualExtra ? '<span class="ml-1.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">Manual</span>' : ''}
        ${badgeHtml}
      </td>
      <td class="py-2 px-3 tabular-nums text-center">${Number(it.qtyOrdered).toLocaleString('id-ID')}</td>
      <td class="py-2 px-3 tabular-nums font-semibold text-center">${Number(it.remaining).toLocaleString('id-ID')}</td>
      <td class="py-2 px-3 whitespace-nowrap text-center">
        ${(() => {
          const spItemForSel = activeSpObj && !it.isManualExtra ? (activeSpObj.items || []).find(i => i.medicineId === it.medicineId) : null;
          const fac = typeof getEffectiveUnitFactorForSpItem === 'function' ? getEffectiveUnitFactorForSpItem(spItemForSel, medRef) : getMedUnitFactor(medRef);
          const pUnit = escapeHtml(getMedPurchaseUnitName(medRef));
          const sUnit = escapeHtml(getMedSellUnitName(medRef));
          const mode = it.rcvUnitMode === 'purchase' ? 'purchase' : 'sell';
          if (spItemForSel || it.lockedToSpUnit) {
            const rawSpU = String(spItemForSel?.unit || '').trim();
            const isPurchaseMode = mode === 'purchase' && fac > 1;
            const spUnitText = isPurchaseMode
              ? ((rawSpU && rawSpU.toLowerCase() !== String(getMedSellUnitName(medRef)).toLowerCase())
                  ? escapeHtml(rawSpU)
                  : `${pUnit} (×${fac})`)
              : (rawSpU ? escapeHtml(rawSpU) : sUnit);
            return `<span class="inline-block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mr-1.5">${spUnitText}</span>`;
          }
          if (!medRef || fac <= 1) return `<span class="text-[11px] text-slate-500 mr-1">${sUnit}</span>`;
          return `<select onchange="onReceivingRowUnitModeChange(${idx}, this.value)" class="mr-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-1 text-[11px] font-semibold">
            <option value="sell" ${mode === 'sell' ? 'selected' : ''}>${sUnit}</option>
            <option value="purchase" ${mode === 'purchase' ? 'selected' : ''}>${pUnit} (×${fac})</option>
          </select>`;
        })()}
        <input type="number" min="0" data-rcv-idx="${idx}" data-rcv-field="qtyToReceive" value="${rowQty}" oninput="updateReceivingRowField(${idx}, 'qtyToReceive', this.value, false)" onkeyup="updateReceivingRowField(${idx}, 'qtyToReceive', this.value, false)" onchange="updateReceivingRowField(${idx}, 'qtyToReceive', this.value, true)"
          class="w-20 text-right rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-bold tabular-nums" />
      </td>
      <td class="py-2 px-3 text-center">
        <input type="number" min="0" data-rcv-idx="${idx}" data-rcv-field="buyPrice" value="${rowBuy}" oninput="updateReceivingRowField(${idx}, 'buyPrice', this.value, false)" onkeyup="updateReceivingRowField(${idx}, 'buyPrice', this.value, false)" onchange="updateReceivingRowField(${idx}, 'buyPrice', this.value, true)"
          class="w-24 text-right rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs tabular-nums" />
      </td>
      <td class="py-2 px-3 text-center">
        <input type="text" value="${escapeHtml(it.batch)}" onchange="updateReceivingRowField(${idx}, 'batch', this.value)" placeholder="Batch"
          class="w-24 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs" />
      </td>
      <td class="py-2 px-3">
        <span class="relative inline-flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1"><input type="text" inputmode="numeric" maxlength="10" placeholder="dd/mm/yyyy" data-ddmm-inline="1" value="${escapeHtml(formatDateDDMMYYYY(it.expiryDate || ''))}" data-init-iso="${escapeHtml(it.expiryDate || '')}" data-onchg="updateReceivingRowField(${idx}, &apos;expiryDate&apos;, this.value)" oninput="onInlineDdmmInput(this)" onblur="onInlineDdmmChange(this)" onchange="onInlineDdmmChange(this)" class="w-[5.6rem] bg-transparent text-xs tabular-nums focus:outline-none" /><button type="button" onclick="openAdjacentDatePicker(this)" title="Pilih tanggal (dd/mm/yyyy)" class="ml-1 text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 shrink-0"><svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg></button><input type="date" style="position:absolute;opacity:0;pointer-events:none;width:1px;height:1px;" tabindex="-1" aria-hidden="true" value="${escapeHtml(it.expiryDate || '')}" onchange="(function(el){const w=el.closest('span');const t=w?w.querySelector('input[data-ddmm-inline]'):null;if(t&&typeof isoToDDMMYYYY==='function')t.value=el.value?isoToDDMMYYYY(el.value):'';updateReceivingRowField(${idx}, 'expiryDate', el.value);})(this)" /></span>
      </td>
      <td id="rcv-row-subtotal-${idx}" class="py-2 px-3 text-right font-bold tabular-nums text-slate-800 dark:text-slate-100 whitespace-nowrap">
        ${formatRupiah(rowQty * rowBuy)}
      </td>
      <td class="py-2 px-3 text-center">
        ${iconActionBtn('Hapus Baris', 'text-rose-600', `removeReceivingRow(${idx})`, ICON_DELETE)}
      </td>
    </tr>
  `;
  }).join('');
  refreshReceivingRowAndTotal(-1);
}

function resolveReceivingItemDisplayInfo(it, medRef = null, spItemRef = null) {
  const baseQty = Math.max(0, Number(it?.qtyReceived) || 0);
  const buyBase = Math.max(0, Number(it?.buyPrice) || 0);
  const rawBuy = Math.max(0, Number(it?.rawBuyPrice) || 0);
  const sellUnit = String(it?.sellUnit || medRef?.unit || 'Strip').trim() || 'Strip';
  const pUnitCandidate = String(
    (spItemRef?.unit && String(spItemRef.unit).trim().toLowerCase() !== sellUnit.toLowerCase() ? spItemRef.unit : '') ||
    (medRef ? getMedPurchaseUnitName(medRef) : '') ||
    'Box'
  ).trim() || 'Box';
  const conv = Math.max(1, parseInt(it?.unitConversion || spItemRef?.unitConversion || medRef?.unitConversion, 10) || 1);
  let srcUnit = String(it?.sourceUnit || '').trim();
  let srcQty = Math.max(0, Number(it?.sourceQty) || 0);

  const hasDistinctPurchaseUnit = conv > 1 && pUnitCandidate && pUnitCandidate.toLowerCase() !== sellUnit.toLowerCase();
  const priceIndicatesPurchase = conv > 1 && rawBuy > 0 && buyBase > 0 && Math.abs(rawBuy - (buyBase * conv)) <= Math.max(1, buyBase * 0.05);
  const qtyIndicatesPurchase = conv > 1 && srcQty > 0 && baseQty > 0 && Math.abs(baseQty - (srcQty * conv)) < 1e-4;
  const explicitPurchaseUnit = conv > 1 && srcUnit && srcUnit.toLowerCase() !== sellUnit.toLowerCase();
  const exactBoxMultiple = hasDistinctPurchaseUnit && baseQty >= conv && baseQty % conv === 0;
  const inferredPurchaseFromEmpty = !srcUnit && hasDistinctPurchaseUnit && (
    (spItemRef && isSpItemOrderedInPurchaseUnit(spItemRef, medRef)) ||
    exactBoxMultiple
  );

  const isPurchaseUnit = hasDistinctPurchaseUnit && (explicitPurchaseUnit || priceIndicatesPurchase || qtyIndicatesPurchase || inferredPurchaseFromEmpty || exactBoxMultiple);
  if (isPurchaseUnit) {
    const finalUnit = explicitPurchaseUnit ? srcUnit : pUnitCandidate;
    const finalQty = (srcQty > 0 && Math.abs(baseQty - (srcQty * conv)) < 1e-4 && (explicitPurchaseUnit || priceIndicatesPurchase || inferredPurchaseFromEmpty))
      ? srcQty
      : +(baseQty / conv).toFixed(4);
    const finalUnitPrice = priceIndicatesPurchase
      ? rawBuy
      : (buyBase > 0 ? Math.round(buyBase * conv) : rawBuy);
    return {
      isPurchaseUnit: true,
      conv,
      sellUnit,
      displayUnit: finalUnit,
      displayQty: finalQty,
      baseQty,
      unitPrice: finalUnitPrice,
      subtotal: baseQty * buyBase
    };
  }

  const finalSellUnit = srcUnit || sellUnit;
  const finalSellQty = srcQty > 0 ? srcQty : baseQty;
  const finalSellPrice = rawBuy > 0 ? rawBuy : buyBase;
  return {
    isPurchaseUnit: false,
    conv,
    sellUnit,
    displayUnit: finalSellUnit,
    displayQty: finalSellQty,
    baseQty,
    unitPrice: finalSellPrice,
    subtotal: baseQty * buyBase
  };
}
window.resolveReceivingItemDisplayInfo = resolveReceivingItemDisplayInfo;

function formatReceivingItemUnitSummary(it, medRef = null, spItemRef = null) {
  if (typeof getReceivingItemUnitMeta === 'function') {
    const meta = getReceivingItemUnitMeta(it, medRef);
    if (meta.isPurchaseUnit && meta.displayUnit.toLowerCase() !== meta.sellUnit.toLowerCase() && meta.factor > 1) {
      return `${meta.qtyInDisplayUnit.toLocaleString('id-ID')} ${meta.displayUnit} (${meta.qtyBase.toLocaleString('id-ID')} ${meta.sellUnit})`;
    }
    return `${meta.qtyInDisplayUnit.toLocaleString('id-ID')} ${meta.displayUnit}`;
  }
  const info = resolveReceivingItemDisplayInfo(it, medRef, null);
  if (info.isPurchaseUnit && info.displayUnit.toLowerCase() !== info.sellUnit.toLowerCase() && info.conv > 1) {
    return `${info.displayQty.toLocaleString('id-ID')} ${info.displayUnit} (${info.baseQty.toLocaleString('id-ID')} ${info.sellUnit})`;
  }
  return `${info.displayQty.toLocaleString('id-ID')} ${info.displayUnit}`;
}

function addDaysToIsoDate(isoStr, days) {
  const base = String(isoStr || '').trim().slice(0, 10) || getTodayISO();
  const parts = base.split('-').map(Number);
  if (parts.length !== 3 || parts.some(n => Number.isNaN(n))) return base;
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + (Number(days) || 0)));
  return dt.toISOString().slice(0, 10);
}

function onReceivingDateOrPaymentChange() {
  const statusEl = document.getElementById('rcv-payment-status');
  const dueInp = document.getElementById('rcv-due-date-input');
  const dueDisp = document.getElementById('rcv-due-date-input-display');
  const dueBtn = document.querySelector('#rcv-due-date-wrap button');
  const dueWrap = document.getElementById('rcv-due-date-wrap');
  const rcvDate = document.getElementById('rcv-date-input')?.value || getTodayISO();
  const isTempo = (statusEl?.value || 'Lunas') === 'Tempo';

  if (dueWrap) {
    dueWrap.classList.toggle('opacity-60', !isTempo);
  }
  if (dueDisp) {
    dueDisp.disabled = !isTempo;
  }
  if (dueBtn) {
    dueBtn.disabled = !isTempo;
  }
  if (isTempo && dueInp && !dueInp.value) {
    dueInp.value = addDaysToIsoDate(rcvDate, 30);
    if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('rcv-due-date-input');
  } else if (!isTempo) {
    if (dueInp) dueInp.value = '';
    if (dueDisp) dueDisp.value = '';
  }
}

function applyRcvDueDays(days) {
  const statusEl = document.getElementById('rcv-payment-status');
  if (statusEl && statusEl.value !== 'Tempo') {
    statusEl.value = 'Tempo';
  }
  const rcvDate = document.getElementById('rcv-date-input')?.value || getTodayISO();
  const dueInp = document.getElementById('rcv-due-date-input');
  if (dueInp) {
    dueInp.value = addDaysToIsoDate(rcvDate, days);
    if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('rcv-due-date-input');
  }
  onReceivingDateOrPaymentChange();
}

function getReceivingDueBadge(r) {
  const status = String(r?.paymentStatus || 'Lunas');
  if (status !== 'Tempo') {
    return `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">Lunas</span>`;
  }
  const dueIso = String(r?.dueDate || '').trim().slice(0, 10);
  const todayIso = getTodayISO();
  const dueDisp = dueIso && typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(dueIso) : (dueIso || '-');
  if (dueIso && dueIso < todayIso) {
    return `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">Lewat Tempo</span><div class="mt-0.5 text-[10px] font-semibold text-rose-600 tabular-nums">${escapeHtml(dueDisp)}</div>`;
  }
  return `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">Tempo</span><div class="mt-0.5 text-[10px] text-slate-500 tabular-nums">JT: ${escapeHtml(dueDisp)}</div>`;
}

function markReceivingAsPaid(rcvId) {
  const rcv = (state.receivings || []).find(item => String(item.id) === String(rcvId));
  if (!rcv) return;
  requestConfirmAction(
    'Konfirmasi Pelunasan Faktur PBF',
    `Tandai faktur ${rcv.invoiceNo || rcv.id} (${rcv.supplier || 'PBF'}) senilai ${formatRupiah(rcv.totalPurchaseValue)} sebagai LUNAS hari ini?`,
    () => {
      rcv.paymentStatus = 'Lunas';
      rcv.paidDate = getTodayISO();
      saveState();
      renderReceivingView();
      if (typeof renderDashboard === 'function') renderDashboard();
      showToast(`Faktur ${rcv.invoiceNo || rcv.id} ditandai Lunas.`);
    }
  );
}

function openApDueFromDashboard() {
  if (typeof switchView === 'function') switchView('receiving');
  const filt = document.getElementById('rcv-pay-filter');
  if (filt) filt.value = 'Tempo';
  renderReceivingView();
}

function renderReceivingView() {
  const dateInp = document.getElementById('rcv-date-input');
  if (dateInp && !dateInp.value) dateInp.value = getTodayISO();
  if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('rcv-date-input');
  onReceivingDateOrPaymentChange();

  populatePbfDatalist();
  renderReceivingManualOptions();

  const sel = document.getElementById('rcv-sp-select');
  const prevSp = sel.value;
  const openSp = state.purchaseOrders.filter(sp => sp.status !== 'Selesai Diterima' && sp.status !== 'Dibatalkan');
  sel.innerHTML = `<option value="__MANUAL__">Tanpa SP / Input Manual</option>` +
    openSp.map(sp => `<option value="${escapeHtml(sp.id)}">${escapeHtml(sp.id)} — ${escapeHtml(sp.supplier)}</option>`).join('');

  if (prevSp && [...sel.options].some(o => o.value === prevSp)) {
    sel.value = prevSp;
  }

  const currentSpVal = sel.value || '__MANUAL__';
  if (rcvActiveContextKey !== currentSpVal) {
    rcvActiveContextKey = currentSpVal;
    rcvActiveRows = buildReceivingRowsForContext(currentSpVal);
  }

  const supInp = document.getElementById('rcv-supplier-input');
  if (supInp) {
    if (currentSpVal !== '__MANUAL__') {
      const spObj = state.purchaseOrders.find(o => o.id === currentSpVal);
      if (spObj) {
        const spSup = String(spObj.supplier || '').trim();
        if (spSup && supInp.tagName === 'SELECT' && ![...supInp.options].some(o => o.value === spSup)) {
          const opt = document.createElement('option');
          opt.value = spSup;
          opt.textContent = spSup;
          supInp.appendChild(opt);
        }
        supInp.value = spSup;
      }
      supInp.disabled = true;
      supInp.classList.add('opacity-75', 'cursor-not-allowed');
    } else {
      supInp.disabled = false;
      supInp.classList.remove('opacity-75', 'cursor-not-allowed');
    }
  }

  renderReceivingItemsTable();

  const getReceivingOrderTypeInfo = (r) => {
    const spId = String(r?.spId || r?.poId || '').trim();
    if (!spId || spId === '__MANUAL__' || spId === '-') {
      return { label: 'Tanpa SP (Manual)', sub: '', badgeClass: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' };
    }
    const linkedSp = (state.purchaseOrders || []).find(o => String(o.id) === spId);
    const noteMatch = String(r?.notes || '').match(/\[SPTYPE:([^\]]+)\]/i);
    const rawType = String(r?.spType || linkedSp?.spType || (noteMatch ? noteMatch[1] : '') || '').trim();
    let label = rawType ? (rawType.toUpperCase().startsWith('SP') ? rawType : `SP ${rawType}`) : 'Berdasarkan SP';
    const lower = rawType.toLowerCase();
    let badgeClass = 'bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300';
    if (lower.includes('narkotika')) {
      badgeClass = 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300';
    } else if (lower.includes('psikotropika')) {
      badgeClass = 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300';
    } else if (lower.includes('prekursor') || lower.includes('oot')) {
      badgeClass = 'bg-purple-100 text-purple-700 dark:bg-purple-950/70 dark:text-purple-300';
    }
    return { label, sub: spId, badgeClass };
  };

  const histTbody = document.getElementById('rcv-history-tbody');
  const allReceivings = Array.isArray(state.receivings) ? state.receivings : [];
  const todayIsoRcv = getTodayISO();
  let unpaidSumAll = 0;
  let unpaidCountAll = 0;
  allReceivings.forEach(item => {
    if (String(item?.paymentStatus || 'Lunas') === 'Tempo') {
      unpaidSumAll += Math.max(0, Number(item?.totalPurchaseValue) || 0);
      unpaidCountAll += 1;
    }
  });
  const apSumEl = document.getElementById('rcv-ap-summary-text');
  if (apSumEl) {
    apSumEl.textContent = `Total Hutang PBF Belum Lunas: ${formatRupiah(unpaidSumAll)} (${unpaidCountAll} faktur)`;
  }

  const payFilter = document.getElementById('rcv-pay-filter')?.value || 'all';
  const filteredReceivings = allReceivings.filter(item => {
    const pSt = String(item?.paymentStatus || 'Lunas');
    if (payFilter === 'all') return true;
    if (payFilter === 'Tempo') return pSt === 'Tempo';
    if (payFilter === 'Overdue') return pSt === 'Tempo' && String(item?.dueDate || '').slice(0, 10) < todayIsoRcv;
    if (payFilter === 'Lunas') return pSt !== 'Tempo';
    return true;
  });

  const sortedReceivings = (typeof sortLatestFirst === 'function')
    ? sortLatestFirst(filteredReceivings)
    : [...filteredReceivings].reverse();
  const rcvPagerState = window.__rcvHistoryPager || (window.__rcvHistoryPager = { page: 1, pageSize: 20 });
  const totalRcv = sortedReceivings.length;
  const totalRcvPages = Math.max(1, Math.ceil(totalRcv / rcvPagerState.pageSize));
  if (rcvPagerState.page > totalRcvPages) rcvPagerState.page = totalRcvPages;
  if (rcvPagerState.page < 1) rcvPagerState.page = 1;
  const startRcvIdx = (rcvPagerState.page - 1) * rcvPagerState.pageSize;
  const pageReceivings = sortedReceivings.slice(startRcvIdx, startRcvIdx + rcvPagerState.pageSize);

  if (!totalRcv) {
    histTbody.innerHTML = `<tr><td colspan="8" class="py-6 text-center text-xs text-slate-400">Belum ada penerimaan yang sesuai filter.</td></tr>`;
  } else {
    histTbody.innerHTML = pageReceivings.map(r => {
      const orderType = getReceivingOrderTypeInfo(r);
      return `
      <tr>
        <td class="py-2 pr-2 font-mono text-xs font-bold text-center">${escapeHtml(r.id)}</td>
        <td class="py-2 px-2 text-xs tabular-nums text-center">${escapeHtml(formatDateDDMMYYYY(r.date))}</td>
        <td class="py-2 px-2 font-mono text-xs text-center">${escapeHtml(r.invoiceNo || '-')}</td>
        <td class="py-2 px-2 font-semibold text-center">${escapeHtml(r.supplier || '-')}</td>
        <td class="py-2 px-2 text-center">
          <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${orderType.badgeClass}">${escapeHtml(orderType.label)}</span>
          ${orderType.sub ? `<div class="mt-0.5 font-mono text-[10px] text-slate-500 dark:text-slate-400">${escapeHtml(orderType.sub)}</div>` : ''}
        </td>
        <td class="py-2 px-2 text-center whitespace-nowrap">${getReceivingDueBadge(r)}</td>
        <td class="py-2 px-2 tabular-nums font-bold text-emerald-700 dark:text-emerald-400 text-center">${formatRupiah(r.totalPurchaseValue)}</td>
        <td class="py-2 pl-2 whitespace-nowrap space-x-1 text-center">
          ${String(r.paymentStatus || 'Lunas') === 'Tempo' ? `<button type="button" onclick="markReceivingAsPaid('${escapeHtml(r.id)}')" class="px-2 py-1 rounded-lg text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white">Lunasi</button>` : ''}
          ${iconActionBtn('Rincian', 'text-sky-600', `openRecapDetailModal('receiving', '${escapeHtml(r.id)}')`, ICON_DETAIL)}
          ${iconActionBtn('Edit', 'text-amber-600', `requestConfirmAction('Konfirmasi Edit Penerimaan', 'Ubah data penerimaan ${escapeHtml(r.id)}?', () => openEditRcvModal('${escapeHtml(r.id)}'), 'warning')`, ICON_EDIT)}
          ${iconActionBtn('Hapus', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus Penerimaan', 'Hapus data penerimaan ${escapeHtml(r.id)}?', () => deleteReceivingRecord('${escapeHtml(r.id)}'), 'danger')`, ICON_DELETE)}
        </td>
      </tr>
    `;
    }).join('');
  }

  if (histTbody) {
    const tbl = histTbody.closest('table');
    const anchor = (tbl && tbl.parentElement) ? tbl.parentElement : histTbody.parentElement;
    if (anchor) {
      let pagerEl = document.getElementById('rcv-history-pager');
      if (!pagerEl) {
        pagerEl = document.createElement('div');
        pagerEl.id = 'rcv-history-pager';
        pagerEl.className = 'w-full flex flex-wrap items-center justify-between gap-2 pt-3 mt-2 border-t border-slate-200/70 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300';
        anchor.insertAdjacentElement('afterend', pagerEl);
      }
      if (!totalRcv) {
        pagerEl.innerHTML = '';
      } else {
        const fromNum = startRcvIdx + 1;
        const toNum = Math.min(totalRcv, startRcvIdx + pageReceivings.length);
        pagerEl.innerHTML = `
          <div class="flex items-center gap-2">
            <span>Menampilkan <b>${fromNum.toLocaleString('id-ID')}–${toNum.toLocaleString('id-ID')}</b> dari <b>${totalRcv.toLocaleString('id-ID')}</b> riwayat</span>
            <select id="rcv-history-page-size" class="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-semibold">
              ${[10, 20, 50, 100].map(sz => `<option value="${sz}" ${sz === rcvPagerState.pageSize ? 'selected' : ''}>${sz} / hal</option>`).join('')}
            </select>
          </div>
          <div class="flex items-center gap-1.5">
            <button type="button" data-rcv-nav="first" ${rcvPagerState.page <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">« Awal</button>
            <button type="button" data-rcv-nav="prev" ${rcvPagerState.page <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">‹ Sebelumnya</button>
            <span class="px-2 font-bold tabular-nums">Hal ${rcvPagerState.page.toLocaleString('id-ID')} / ${totalRcvPages.toLocaleString('id-ID')}</span>
            <button type="button" data-rcv-nav="next" ${rcvPagerState.page >= totalRcvPages ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">Berikutnya ›</button>
            <button type="button" data-rcv-nav="last" ${rcvPagerState.page >= totalRcvPages ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">Akhir »</button>
          </div>
        `;
        const selSize = pagerEl.querySelector('#rcv-history-page-size');
        if (selSize) {
          selSize.onchange = () => {
            rcvPagerState.pageSize = Number(selSize.value) || 20;
            rcvPagerState.page = 1;
            renderReceivingView();
          };
        }
        pagerEl.querySelectorAll('[data-rcv-nav]').forEach(btn => {
          btn.onclick = () => {
            const act = btn.getAttribute('data-rcv-nav');
            if (act === 'first') rcvPagerState.page = 1;
            if (act === 'prev') rcvPagerState.page = Math.max(1, rcvPagerState.page - 1);
            if (act === 'next') rcvPagerState.page = Math.min(totalRcvPages, rcvPagerState.page + 1);
            if (act === 'last') rcvPagerState.page = totalRcvPages;
            renderReceivingView();
          };
        });
      }
    }
  }
}

function handleSaveReceivingClick() {
  syncReceivingRowsFromDomInputs();
  const invEl = document.getElementById('rcv-invoice-input');
  const invoiceNo = (invEl?.value || '').trim();
  if (!invoiceNo) {
    if (invEl) {
      invEl.focus();
      invEl.classList.add('border-rose-500');
    }
    showToast('Nomor Faktur wajib diisi dan tidak boleh kosong.', 'error');
    return;
  }
  if (invEl) invEl.classList.remove('border-rose-500');
  const spId = document.getElementById('rcv-sp-select')?.value || '__MANUAL__';
  if (rcvActiveContextKey !== spId) {
    rcvActiveContextKey = spId;
    rcvActiveRows = buildReceivingRowsForContext(spId);
  }
  const issues = findExceedingReceivingRows(spId, rcvActiveRows);
  if (issues.length) {
    const first = issues[0];
    if (first.notInSp) {
      showToast(`Jumlah penerimaan "${first.name}" (${first.entered}) melebihi jumlah SP (0 — item tidak ada di SP).`, 'error');
    } else {
      showToast(`Jumlah penerimaan "${first.name}" (${first.entered} ${first.unit}) tidak boleh melebihi jumlah SP (maks. ${first.maxAllowed} ${first.unit}).`, 'error');
    }
    return;
  }
  if (typeof requestConfirmAction === 'function') {
    requestConfirmAction(
      'Konfirmasi Simpan Penerimaan',
      'Simpan penerimaan barang dan tambahkan stok ke sistem?',
      () => processReceivingFromSp()
    );
  } else {
    processReceivingFromSp();
  }
}

function syncReceivingRowsFromDomInputs() {
  if (!Array.isArray(rcvActiveRows) || !rcvActiveRows.length) return;
  const tbody = document.getElementById('rcv-items-tbody');
  if (!tbody) return;
  const trs = tbody.querySelectorAll('tr');
  trs.forEach((tr, idx) => {
    if (!rcvActiveRows[idx]) return;
    const numInputs = tr.querySelectorAll('input[type="number"][min="0"]');
    const qtyInp = numInputs[0] || null;
    if (qtyInp && qtyInp.value !== '') {
      rcvActiveRows[idx].qtyToReceive = Math.max(0, parseInt(qtyInp.value, 10) || 0);
    }
    const buyInp = numInputs[1] || null;
    if (buyInp && buyInp.value !== '') {
      rcvActiveRows[idx].buyPrice = Math.max(0, Number(buyInp.value) || 0);
    }
    const batchInp = tr.querySelector('input[placeholder="Batch"]');
    if (batchInp) {
      rcvActiveRows[idx].batch = normalizeBatchCode(batchInp.value);
    }
    const ddmmInp = tr.querySelector('input[data-ddmm-inline="1"]');
    const datePicker = tr.querySelector('input[type="date"]');
    if (ddmmInp && ddmmInp.value.trim()) {
      const isoFromText = typeof ddmmyyyyToISO === 'function' ? ddmmyyyyToISO(ddmmInp.value.trim()) : '';
      if (isoFromText) {
        rcvActiveRows[idx].expiryDate = isoFromText;
        if (datePicker) datePicker.value = isoFromText;
      } else if (datePicker && datePicker.value) {
        rcvActiveRows[idx].expiryDate = datePicker.value;
      }
    } else if (datePicker && datePicker.value) {
      rcvActiveRows[idx].expiryDate = datePicker.value;
    }
  });
}

function processReceivingFromSp() {
  syncReceivingRowsFromDomInputs();
  const spId = document.getElementById('rcv-sp-select').value;
  const invEl = document.getElementById('rcv-invoice-input');
  const invoiceNo = (invEl?.value || '').trim();
  if (!invoiceNo) {
    if (invEl) {
      invEl.focus();
      invEl.classList.add('border-rose-500');
    }
    showToast('Nomor Faktur wajib diisi dan tidak boleh kosong.', 'error');
    return;
  }
  if (invEl) invEl.classList.remove('border-rose-500');
  const date = document.getElementById('rcv-date-input').value || getTodayISO();
  let supplier = (document.getElementById('rcv-supplier-input')?.value || '').trim();

  if (rcvActiveContextKey !== spId) {
    rcvActiveContextKey = spId;
    rcvActiveRows = buildReceivingRowsForContext(spId);
  }

  const sp = spId !== '__MANUAL__' ? state.purchaseOrders.find(o => o.id === spId) : null;
  if (sp && sp.date && date && String(date) < String(sp.date)) {
    showToast(
      `Tanggal penerimaan (${formatDateDDMMYYYY(date)}) tidak boleh lebih awal dari tanggal SP (${formatDateDDMMYYYY(sp.date)}).`,
      'error'
    );
    return;
  }
  if (!supplier && sp) supplier = sp.supplier || 'Umum';
  if (!supplier) supplier = 'Umum';

  const issues = findExceedingReceivingRows(spId, rcvActiveRows);
  if (issues.length) {
    const first = issues[0];
    if (first.notInSp) {
      showToast(`Jumlah penerimaan "${first.name}" (${first.entered}) melebihi jumlah SP (0 — item tidak ada di SP).`, 'error');
    } else {
      showToast(`Jumlah penerimaan "${first.name}" (${first.entered} ${first.unit}) tidak boleh melebihi jumlah SP (maks. ${first.maxAllowed} ${first.unit}).`, 'error');
    }
    return;
  }

  const activeLines = (rcvActiveRows || []).filter(row => (Math.max(0, parseInt(row.qtyToReceive, 10) || 0)) > 0);
  if (!activeLines.length) {
    showToast('Isi qty terima > 0 atau tambah item manual.', 'error');
    return;
  }

  const snapMedicines = new Map((state.medicines || []).map(m => [m.id, { ...m }]));
  const snapMovementsLen = Array.isArray(state.stockMovements) ? state.stockMovements.length : 0;
  const snapPriceHistoryLen = Array.isArray(state.priceHistory) ? state.priceHistory.length : 0;
  const snapSpItems = sp && Array.isArray(sp.items) ? sp.items.map(i => ({ ...i })) : null;

  let totalQty = 0;
  let totalValue = 0;
  const receivedItems = [];

  try {
    activeLines.forEach(row => {
      const rawQty = Math.max(0, parseInt(row.qtyToReceive, 10) || 0);
      const rawBuyPrice = Math.max(0, Number(row.buyPrice) || 0);
      const batch = normalizeBatchCode(row.batch);
      const expiryDate = row.expiryDate || getDaysFromNowISO(365);

      const med = state.medicines.find(m => m.id === row.medicineId);
      const spItemForUnit = (sp && !row.isManualExtra && Array.isArray(sp.items))
        ? sp.items.find(i => i.medicineId === row.medicineId)
        : null;
      const factor = typeof getEffectiveUnitFactorForSpItem === 'function'
        ? getEffectiveUnitFactorForSpItem(spItemForUnit, med)
        : getMedUnitFactor(med);
      const isPurchaseUnit = (row.rcvUnitMode === 'purchase') && factor > 1;
      const qty = isPurchaseUnit ? rawQty * factor : rawQty;
      const buyPrice = isPurchaseUnit ? (rawBuyPrice / factor) : rawBuyPrice;

      if (med) {
        med.stock = (Number(med.stock) || 0) + qty;
        const prevBuy = Number(med.buyPrice) || 0;
        const prevSell = Number(med.sellPrice) || 0;
        med.buyPrice = buyPrice;
        if (med.priceMode !== 'manual') {
          med.sellPrice = computeStandardSellPrice(buyPrice, med.category);
        }
        recordSellPriceHistory(med, prevBuy, buyPrice, prevSell, med.sellPrice, `Penerimaan PBF (${invoiceNo})`);
        addMedicineBatchStock(med, qty, batch, expiryDate, buyPrice);
        if (!Array.isArray(med.batches) || med.batches.length <= 1) {
          if (batch) med.batch = batch;
          if (expiryDate) med.expiryDate = expiryDate;
        }
        logStockMovement(med.id, invoiceNo, 'Masuk', `Terima ${supplier}`, qty, 0, med.stock, batch, expiryDate);
      }

      if (sp && !row.isManualExtra) {
        const spItem = (sp.items || []).find(i => i.medicineId === row.medicineId);
        if (spItem) {
          const spInPurchase = isSpItemOrderedInPurchaseUnit(spItem, med);
          const receivedInSpUnit = spInPurchase
            ? (isPurchaseUnit ? rawQty : (factor > 1 ? +(qty / factor).toFixed(4) : qty))
            : qty;
          spItem.qtyReceived = (Number(spItem.qtyReceived) || 0) + receivedInSpUnit;
        }
      }

      totalQty += qty;
      totalValue += qty * buyPrice;
      const sellUnitLabel = getMedSellUnitName(med);
      const purchaseUnitLabel = getMedPurchaseUnitName(med);
      const rawSpUnitLabel = String(spItemForUnit?.unit || '').trim();
      const sourceUnitLabel = isPurchaseUnit
        ? ((rawSpUnitLabel && rawSpUnitLabel.toLowerCase() !== sellUnitLabel.toLowerCase())
            ? rawSpUnitLabel
            : purchaseUnitLabel)
        : ((rawSpUnitLabel && rawSpUnitLabel.toLowerCase() !== purchaseUnitLabel.toLowerCase())
            ? rawSpUnitLabel
            : sellUnitLabel);
      const sourceQtyValue = rawQty;
      receivedItems.push({
        medicineId: row.medicineId,
        sku: row.sku || med?.sku || '',
        name: row.name || med?.name || 'Obat',
        sourceUnit: sourceUnitLabel,
        sourceQty: sourceQtyValue,
        unitConversion: factor,
        sellUnit: sellUnitLabel,
        rawBuyPrice,
        qtyReceived: qty,
        buyPrice,
        batch,
        expiryDate
      });
    });

    if (totalQty <= 0) {
      throw new Error('Total qty tidak valid');
    }
  } catch (err) {
    state.medicines = (state.medicines || []).map(m => snapMedicines.get(m.id) || m);
    if (Array.isArray(state.stockMovements) && state.stockMovements.length > snapMovementsLen) {
      state.stockMovements.splice(0, state.stockMovements.length - snapMovementsLen);
    }
    if (Array.isArray(state.priceHistory) && state.priceHistory.length > snapPriceHistoryLen) {
      state.priceHistory.splice(0, state.priceHistory.length - snapPriceHistoryLen);
    }
    if (sp && snapSpItems) {
      sp.items = snapSpItems;
    }
    showToast('Gagal menyimpan penerimaan barang, perubahan dibatalkan.', 'error');
    return;
  }

  const rcvPrefix = 'RCV-' + date.replace(/-/g, '') + '-';
  let maxRcvSeq = 0;
  (Array.isArray(state?.receivings) ? state.receivings : []).forEach(r => {
    const idStr = String(r?.id || '').trim();
    if (idStr.startsWith(rcvPrefix)) {
      const num = parseInt(idStr.slice(rcvPrefix.length), 10);
      if (Number.isFinite(num) && num > maxRcvSeq) maxRcvSeq = num;
    }
  });
  const rcvId = `${rcvPrefix}${String(maxRcvSeq + 1).padStart(2, '0')}`;
  const resolvedSpId = (spId && spId !== '__MANUAL__') ? spId : '__MANUAL__';
  const resolvedSpType = resolvedSpId !== '__MANUAL__' ? (sp?.spType || '') : '';
  const payStatusVal = (document.getElementById('rcv-payment-status')?.value || 'Lunas') === 'Tempo' ? 'Tempo' : 'Lunas';
  const rawDueDateVal = String(document.getElementById('rcv-due-date-input')?.value || '').trim().slice(0, 10);
  const dueDateVal = payStatusVal === 'Tempo' ? (rawDueDateVal || addDaysToIsoDate(date, 30)) : '';
  state.receivings.unshift({
    id: rcvId,
    timestamp: new Date().toISOString(),
    date,
    spId: resolvedSpId,
    poId: resolvedSpId !== '__MANUAL__' ? resolvedSpId : '',
    spType: resolvedSpType,
    invoiceNo,
    supplier,
    paymentStatus: payStatusVal,
    dueDate: dueDateVal,
    totalQtyReceived: totalQty,
    totalPurchaseValue: totalValue,
    items: receivedItems
  });

  if (sp && resolvedSpId !== '__MANUAL__') {
    if (typeof syncPurchaseOrderFromReceivings === 'function') {
      syncPurchaseOrderFromReceivings(resolvedSpId);
    } else {
      const allDone = (sp.items || []).every(i => (Number(i.qtyReceived) || 0) >= (Number(i.qtyOrdered) || 0));
      sp.status = allDone ? 'Selesai Diterima' : 'Diterima Sebagian';
    }
  }

  rcvActiveContextKey = null;
  rcvActiveRows = [];
  document.getElementById('rcv-invoice-input').value = '';
  if (spId === '__MANUAL__') {
    const supInp = document.getElementById('rcv-supplier-input');
    if (supInp) supInp.value = '';
  }
  const payStEl = document.getElementById('rcv-payment-status');
  if (payStEl) payStEl.value = 'Lunas';
  onReceivingDateOrPaymentChange();

  (async () => {
    try {
      invalidatePerfCaches();
      await saveState();
      if (window.ApotekSQLite && typeof window.ApotekSQLite.primeStateCache === 'function') {
        window.ApotekSQLite.primeStateCache(state);
      }
    } catch (_) {}
    refreshAllViews();
    if (typeof renderStockCard === 'function') renderStockCard();
  })();
  showToast(`${rcvId} tersimpan.`);
}

/**
 * =========================================================================
 * KARTU STOK
 * =========================================================================
 */

/**
 * =========================================================================
 * BIAYA OPERASIONAL APOTEK
 * =========================================================================
 */
function resetExpenseFilter() {
  const fromEl = document.getElementById('exp-filter-from');
  const toEl = document.getElementById('exp-filter-to');
  const fromDisp = document.getElementById('exp-filter-from-display');
  const toDisp = document.getElementById('exp-filter-to-display');
  const qEl = document.getElementById('exp-filter-search');
  if (fromEl) fromEl.value = '';
  if (toEl) toEl.value = '';
  if (fromDisp) fromDisp.value = '';
  if (toDisp) toDisp.value = '';
  if (qEl) qEl.value = '';
  renderExpensesView();
}

function resetExpenseForm() {
  const idEl = document.getElementById('exp-edit-id');
  const titleEl = document.getElementById('exp-form-title');
  const dateEl = document.getElementById('exp-date-input');
  const catEl = document.getElementById('exp-category-input');
  const descEl = document.getElementById('exp-title-input');
  const amtEl = document.getElementById('exp-amount-input');
  const noteEl = document.getElementById('exp-notes-input');
  if (idEl) idEl.value = '';
  if (titleEl) titleEl.textContent = 'Catat Biaya Operasional';
  if (dateEl) dateEl.value = getTodayISO();
  if (catEl && catEl.options.length) catEl.selectedIndex = 0;
  if (descEl) descEl.value = '';
  if (amtEl) amtEl.value = '';
  if (noteEl) noteEl.value = '';
}

function openEditExpense(expId) {
  const item = (state.expenses || []).find(e => e.id === expId);
  if (!item) return;
  if (typeof switchView === 'function') switchView('expenses');
  document.getElementById('exp-edit-id').value = item.id;
  document.getElementById('exp-form-title').textContent = 'Edit Biaya Operasional';
  const isoDate = item.date || getTodayISO();
  document.getElementById('exp-date-input').value = isoDate;
  const dispEl = document.getElementById('exp-date-input-display');
  if (dispEl) dispEl.value = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(isoDate) : isoDate;
  document.getElementById('exp-category-input').value = item.category || 'Lain-lain';
  document.getElementById('exp-title-input').value = item.title || '';
  document.getElementById('exp-amount-input').value = String(Number(item.amount) || 0);
  document.getElementById('exp-notes-input').value = item.notes || '';
  document.getElementById('exp-title-input')?.focus();
}

function deleteExpenseRecord(expId) {
  if (!Array.isArray(state.expenses)) state.expenses = [];
  const idx = state.expenses.findIndex(e => e.id === expId);
  if (idx === -1) return;
  state.expenses.splice(idx, 1);
  saveState();
  renderExpensesView();
  renderDashboard();
  showToast('Biaya operasional dihapus.');
}

function saveExpenseForm(event) {
  if (event) event.preventDefault();
  if (!Array.isArray(state.expenses)) state.expenses = [];

  const editId = (document.getElementById('exp-edit-id')?.value || '').trim();
  const date = (document.getElementById('exp-date-input')?.value || '').trim() || getTodayISO();
  const category = (document.getElementById('exp-category-input')?.value || 'Lain-lain').trim();
  const title = (document.getElementById('exp-title-input')?.value || '').trim();
  const amount = Math.max(0, Number(document.getElementById('exp-amount-input')?.value) || 0);
  const notes = (document.getElementById('exp-notes-input')?.value || '').trim();

  if (!title) {
    showToast('Isi uraian biaya operasional.', 'error');
    return;
  }
  if (amount <= 0) {
    showToast('Nominal biaya harus lebih dari 0.', 'error');
    return;
  }

  if (editId) {
    const idx = state.expenses.findIndex(e => e.id === editId);
    if (idx !== -1) {
      state.expenses[idx] = {
        ...state.expenses[idx],
        date,
        category,
        title,
        amount,
        notes,
        updatedAt: new Date().toISOString()
      };
      showToast('Biaya operasional diperbarui.');
    }
  } else {
    const newId = 'EXP-' + date.replace(/-/g, '') + '-' + String(state.expenses.length + 1).padStart(3, '0');
    state.expenses.unshift({
      id: newId,
      date,
      category,
      title,
      amount,
      notes,
      createdAt: new Date().toISOString()
    });
    showToast('Biaya operasional tersimpan.');
  }

  saveState();
  resetExpenseForm();
  renderExpensesView();
  renderDashboard();
}

function renderExpensesView() {
  if (!Array.isArray(state.expenses)) state.expenses = [];
  const dateEl = document.getElementById('exp-date-input');
  if (dateEl && !dateEl.value) dateEl.value = getTodayISO();

  const today = getTodayISO();
  const thisMonth = today.slice(0, 7);

  const todayRows = state.expenses.filter(e => e.date === today);
  const monthRows = state.expenses.filter(e => String(e.date || '').startsWith(thisMonth));

  const todayTotal = todayRows.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const monthTotal = monthRows.reduce((s, e) => s + (Number(e.amount) || 0), 0);

  const monthTx = (state.transactions || []).filter(t => String(t.date || '').startsWith(thisMonth));
  const monthRet = getSalesReturnsSummary(r => String(r.date || '').startsWith(thisMonth));
  const omsetMonth = Math.max(0, monthTx.reduce((s, t) => s + (Number(t.total) || 0), 0) - monthRet.totalValue);
  const hppMonth = Math.max(0, monthTx.reduce((s, t) => s + (Number(t.hppTotal) || 0), 0) - monthRet.totalHpp);
  const grossProfitMonth = omsetMonth - hppMonth;
  const pphPctExp = typeof getPphFinalPct === 'function' ? getPphFinalPct() : 0;
  const pphMonthExp = omsetMonth * (pphPctExp / 100);
  const incSoExp = typeof isPnlIncludeSoVariance === 'function' ? isPnlIncludeSoVariance() : false;
  const soVarMonthExp = (state.stockOpnames || []).filter(s => String(s?.date || '').startsWith(thisMonth)).reduce((s, r) => s + (Number(r?.valueImpact) || 0), 0);
  const netProfitMonth = grossProfitMonth - monthTotal - pphMonthExp + (incSoExp ? soVarMonthExp : 0);

  const kpiToday = document.getElementById('exp-kpi-today');
  const kpiTodayCnt = document.getElementById('exp-kpi-today-count');
  const kpiMonth = document.getElementById('exp-kpi-month');
  const kpiNet = document.getElementById('exp-kpi-net-month');

  if (kpiToday) kpiToday.textContent = formatRupiah(todayTotal);
  if (kpiTodayCnt) kpiTodayCnt.textContent = `${todayRows.length} catatan`;
  if (kpiMonth) kpiMonth.textContent = formatRupiah(monthTotal);
  if (kpiNet) {
    kpiNet.textContent = formatRupiah(netProfitMonth);
    kpiNet.className = `text-xl font-extrabold mt-1 tabular-nums ${netProfitMonth >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`;
  }

  const fromStr = document.getElementById('exp-filter-from')?.value || '';
  const toStr = document.getElementById('exp-filter-to')?.value || '';
  const q = String(document.getElementById('exp-filter-search')?.value || '').toLowerCase().trim();

  const filtered = state.expenses.filter(e => {
    if (fromStr && String(e.date || '') < fromStr) return false;
    if (toStr && String(e.date || '') > toStr) return false;
    if (!q) return true;
    return (
      String(e.title || '').toLowerCase().includes(q) ||
      String(e.category || '').toLowerCase().includes(q) ||
      String(e.notes || '').toLowerCase().includes(q) ||
      String(e.id || '').toLowerCase().includes(q)
    );
  });

  const filteredTotal = filtered.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const sumEl = document.getElementById('exp-filter-summary');
  const totEl = document.getElementById('exp-filter-total');
  if (sumEl) sumEl.textContent = `Menampilkan ${filtered.length.toLocaleString('id-ID')} catatan`;
  if (totEl) totEl.textContent = formatRupiah(filteredTotal);

  const tbody = document.getElementById('exp-list-tbody');
  if (!tbody) return;
  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="py-6 text-center text-xs text-slate-400">Belum ada data biaya operasional.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(e => `
    <tr>
      <td class="py-2 pr-2 text-xs tabular-nums whitespace-nowrap text-center">${escapeHtml(formatDateDDMMYYYY(e.date))}</td>
      <td class="py-2 px-2 text-xs font-semibold text-slate-700 dark:text-slate-200 text-center">${escapeHtml(e.category || 'Lain-lain')}</td>
      <td class="py-2 px-2 text-center">
        <div class="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">${escapeHtml(e.title || '-')}</div>
        ${e.notes ? `<div class="text-[11px] text-slate-500">${escapeHtml(e.notes)}</div>` : ''}
      </td>
      <td class="py-2 px-2 font-bold tabular-nums text-rose-600 dark:text-rose-400 text-center">${formatRupiah(Number(e.amount) || 0)}</td>
      <td class="py-2 pl-2 whitespace-nowrap space-x-1 text-center">
        ${iconActionBtn('Edit', 'text-amber-600', `openEditExpense('${escapeHtml(e.id)}')`, ICON_EDIT)}
        ${iconActionBtn('Hapus', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus Biaya', 'Hapus catatan biaya ${escapeHtml(e.title || e.id)}?', () => deleteExpenseRecord('${escapeHtml(e.id)}'), 'danger')`, ICON_DELETE)}
      </td>
    </tr>
  `).join('');
}

        function getActiveCashierServiceStaff() {
  try {
    const svcSel = document.getElementById('pos-service-staff');
    if (svcSel && String(svcSel.value || '').trim()) {
      return String(svcSel.value).trim();
    }
  } catch (_) {}
  if (typeof getActiveSessionStaffName === 'function') {
    const sessStaff = String(getActiveSessionStaffName() || '').trim();
    if (sessStaff) return sessStaff;
  }
  return String(state?.settings?.apotekerName || 'Admin').trim() || 'Admin';
}
function logStockMovement(medicineId, ref, type, notes, qtyIn, qtyOut, balanceAfter, batch = '', expiryDate = '', extraMeta = {}) {
  const now = new Date();
  let activeStaff = String(extraMeta?.staffName || '').trim();
  if (!activeStaff) {
    activeStaff = getActiveCashierServiceStaff();
  }
  let supplierName = String(extraMeta?.supplier || '').trim();
  if (!supplierName && Number(qtyIn) > 0 && String(notes || '').startsWith('Terima ')) {
    supplierName = String(notes).replace(/^Terima\s+/i, '').trim();
  }
  const movDate = String(extraMeta?.date || getTodayISO()).trim() || getTodayISO();
  const movTs = (movDate === getTodayISO()) ? now.toISOString() : (movDate + 'T' + now.toTimeString().slice(0, 8));
  state.stockMovements.push({
    id: 'MOV-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    date: movDate,
    timestamp: movTs,
    medicineId,
    ref,
    type,
    notes,
    qtyIn: Number(qtyIn) || 0,
    qtyOut: Number(qtyOut) || 0,
    balanceAfter: Number(balanceAfter) || 0,
    batch: batch || '',
    expiryDate: expiryDate || '',
    supplier: supplierName,
    staffName: String(extraMeta?.staffName || activeStaff).trim()
  });
}

function resolveMovementBatchAndEd(mv, med) {
  let b = String(mv?.batch || '').trim();
  let ed = String(mv?.expiryDate || mv?.ed || '').trim();

  const isReceiving =
    String(mv?.notes || '').toLowerCase().includes('terima') ||
    String(mv?.type || '').toLowerCase().includes('terima') ||
    String(mv?.ref || '').toUpperCase().startsWith('FKT') ||
    String(mv?.ref || '').toUpperCase().startsWith('RCV');

  const isEmptyBatch = !b || b === '-' || b.toLowerCase() === 'obat lainnya';

  if ((isEmptyBatch || !ed) && Array.isArray(state.receivings)) {
    for (const rcv of state.receivings) {
      const matchRef =
        (mv?.ref && (String(rcv.invoiceNo || '').trim() === String(mv.ref).trim() || String(rcv.id || '').trim() === String(mv.ref).trim()));
      const items = Array.isArray(rcv.items) ? rcv.items : [];
      const foundItem = items.find(it =>
        (String(it.medicineId || it.id || '') === String(med?.id || '') ||
         (med?.sku && String(it.sku || '').trim().toLowerCase() === String(med.sku).trim().toLowerCase())) &&
        (matchRef || isReceiving || (rcv.date && mv?.date && String(rcv.date) === String(mv.date)))
      );
      if (foundItem) {
        const fb = String(foundItem.batch || '').trim();
        if (isEmptyBatch && fb && fb !== '-' && fb.toLowerCase() !== 'obat lainnya') b = fb;
        if (!ed && (foundItem.expiryDate || foundItem.ed)) ed = String(foundItem.expiryDate || foundItem.ed).trim();
        break;
      }
    }
  }

  if (((!b || b === '-' || b.toLowerCase() === 'obat lainnya') || !ed) && Array.isArray(state.transactions)) {
    const refStr = String(mv?.ref || '').trim();
    const foundTrx = refStr
      ? state.transactions.find(t =>
          String(t.id || '').trim() === refStr ||
          String(t.ref || '').trim() === refStr ||
          String(t.invoiceNo || '').trim() === refStr
        )
      : null;
    const trxItems = Array.isArray(foundTrx?.items) ? foundTrx.items : [];
    const matchedTrxItem = trxItems.find(it =>
      !it.isServiceFee &&
      (String(it.id || it.medicineId || '') === String(med?.id || '') ||
       (med?.sku && String(it.sku || '').trim().toLowerCase() === String(med.sku).trim().toLowerCase()) ||
       (med?.name && String(it.name || '').trim().toLowerCase() === String(med.name).trim().toLowerCase()))
    );
    if (matchedTrxItem) {
      const tb = String(matchedTrxItem.batch || '').trim();
      if ((!b || b === '-' || b.toLowerCase() === 'obat lainnya') && tb && tb !== '-' && tb.toLowerCase() !== 'obat lainnya') b = tb;
      if (!ed && (matchedTrxItem.expiryDate || matchedTrxItem.ed)) ed = String(matchedTrxItem.expiryDate || matchedTrxItem.ed).trim();
    }
  }

  const medBatchFallback = String(med?.batch || '').trim();
  if ((!b || b === '-' || b.toLowerCase() === 'obat lainnya') && medBatchFallback && medBatchFallback !== '-' && medBatchFallback.toLowerCase() !== 'obat lainnya') {
    b = medBatchFallback;
  }
  if (!ed && med?.expiryDate && String(med.expiryDate).trim() !== '-') {
    ed = String(med.expiryDate).trim();
  }

  const cleanBatch = (!b || b.toLowerCase() === 'obat lainnya') ? '-' : b;
  const cleanEd = (!ed || ed === '-') ? '' : ed;

  return {
    batch: cleanBatch,
    expiryDate: cleanEd
  };
}

function resolveMovementDistributorAndStaff(mv) {
  const qIn = Number(mv?.qtyIn) || 0;
  const notesStr = String(mv?.notes || '').trim();
  const refStr = String(mv?.ref || '').trim();

  let distributor = String(mv?.supplier || '').trim();
  if (!distributor && qIn > 0) {
    if (/^Terima\s+/i.test(notesStr)) {
      distributor = notesStr.replace(/^Terima\s+/i, '').trim();
    } else if (Array.isArray(state.receivings)) {
      const foundRcv = state.receivings.find(r =>
        (refStr && (String(r.invoiceNo || '').trim() === refStr || String(r.id || '').trim() === refStr)) ||
        (notesStr && notesStr.includes(String(r.id || '')))
      );
      if (foundRcv && foundRcv.supplier) {
        distributor = String(foundRcv.supplier).trim();
      }
    }
  }

  let staff = String(mv?.staffName || '').trim();
  if (!staff && refStr && Array.isArray(state.transactions)) {
    const foundTrx = state.transactions.find(t => String(t.id || '').trim() === refStr);
    if (foundTrx && foundTrx.staffName) {
      staff = String(foundTrx.staffName).trim();
    }
  }
  if (!staff) {
    staff = getActiveCashierServiceStaff();
  }

  return {
    distributor: qIn > 0 ? (distributor || '-') : '-',
    staff: staff || '-'
  };
}


function formatDetailedStockCardTxType(mv) {
  if (!mv) return '-';
  const qIn = Number(mv.qtyIn) || 0;
  const qOut = Number(mv.qtyOut) || 0;
  const rawType = String(mv.type || '').trim();
  const rawNotes = String(mv.notes || '').trim();
  const refStr = String(mv.ref || '').trim();
  const refUpper = refStr.toUpperCase();
  const combinedLow = (rawType + ' ' + rawNotes + ' ' + refStr).toLowerCase();

  const isSo =
    refUpper === 'SO' ||
    refUpper.startsWith('SO-') ||
    combinedLow.includes('stock opname') ||
    combinedLow.includes('hasil so') ||
    combinedLow.includes('opname');

  const isReturn =
    refUpper.startsWith('RET') ||
    combinedLow.includes('retur');

  const isCancelOrDelete =
    combinedLow.includes('hapus terima') ||
    combinedLow.includes('hapus penerimaan') ||
    combinedLow.includes('batal terima') ||
    combinedLow.includes('batal penerimaan') ||
    combinedLow.includes('batal/hapus') ||
    combinedLow.includes('hapus rekap') ||
    combinedLow.includes('hapus resep');

  const isEditData =
    combinedLow.includes('edit data obat') ||
    combinedLow.includes('edit obat') ||
    combinedLow.includes('edit terima') ||
    combinedLow.includes('edit penerimaan') ||
    combinedLow.includes('edit rekap') ||
    combinedLow.includes('koreksi edit transaksi') ||
    combinedLow.includes('edit ret-');

  if (isCancelOrDelete) {
    if (rawNotes && /^hapus\s*terima/i.test(rawNotes)) {
      return rawNotes.replace(/^hapus\s*terima\s*/i, 'Hapus Penerimaan - ').trim();
    }
    return rawNotes || `Pembatalan / Hapus (${refStr || '-'})`;
  }

  if (isEditData) {
    return rawNotes || `${rawType || 'Edit Data'} (${refStr || '-'})`;
  }

  if (isSo) {
    if (rawNotes && /^hasil\s*so/i.test(rawNotes)) return rawNotes;
    const cleanNote = rawNotes.replace(/^(masuk|keluar|hasil\s*so|stock\s*opname|so)[:\-\s]*/i, '').trim();
    return cleanNote ? `Hasil SO (${cleanNote})` : 'Hasil SO';
  }

  if (qOut > 0 || rawType.toLowerCase() === 'keluar') {
    if (isSo) {
      const cleanNote = rawNotes.replace(/^(keluar|hasil\s*so|stock\s*opname|so)[:\-\s]*/i, '').trim();
      return cleanNote ? `Hasil SO (${cleanNote})` : 'Hasil SO';
    }
    if (isReturn) {
      const cleanNote = rawNotes.replace(/^(keluar|retur(an)?)[:\-\s]*/i, '').trim();
      return cleanNote ? `Retur (${cleanNote})` : 'Retur Keluar';
    }
    let custName = '';
    const linkedTrx = (state.transactions || []).find(t => String(t.id || '').trim() === refStr);
    if (linkedTrx) {
      custName = String(linkedTrx.customer || linkedTrx.customerName || linkedTrx.patientName || '').trim();
    }
    if (!custName && rawNotes) {
      let n = rawNotes.replace(/^(kasir|penjualan|jual)[:\-\s]+/i, '').trim();
      n = n.replace(/\s*\(Resep\b.*$/i, '').trim();
      if (n && n.toLowerCase() !== 'keluar' && n.toLowerCase() !== 'penjualan') {
        custName = n;
      }
    }
    if (custName) return `Penjualan - ${custName}`;
    if (refUpper.startsWith('TRX-')) return 'Penjualan - Pelanggan Umum';
    return 'Penjualan';
  }

  if (qIn > 0 || rawType.toLowerCase() === 'masuk') {
    if (isSo) {
      const cleanNote = rawNotes.replace(/^(masuk|hasil\s*so|stock\s*opname|so)[:\-\s]*/i, '').trim();
      return cleanNote ? `Hasil SO (${cleanNote})` : 'Hasil SO';
    }
    if (isReturn) {
      const cleanNote = rawNotes.replace(/^(masuk|returan|retur)[:\-\s]*/i, '').trim();
      return cleanNote ? `Returan (${cleanNote})` : 'Returan';
    }
    let supName = String(mv.supplier || '').trim();
    if (!supName) {
      const linkedRcv = (state.receivings || []).find(r =>
        String(r.id || '').trim() === refStr ||
        (r.invoiceNo && String(r.invoiceNo || '').trim() === refStr) ||
        (rawNotes && rawNotes.includes(String(r.id || '')))
      );
      if (linkedRcv) {
        supName = String(linkedRcv.supplier || linkedRcv.supplierName || '').trim();
      }
    }
    if (!supName && rawNotes) {
      let n = rawNotes.replace(/^(terima|penerimaan|masuk)[:\-\s]+/i, '').trim();
      if (n && n.toLowerCase() !== 'masuk' && n.toLowerCase() !== 'penerimaan') {
        supName = n;
      }
    }
    if (!supName && (refUpper.startsWith('OBT-') || combinedLow.includes('stok awal') || combinedLow.includes('input obat') || combinedLow.includes('tambah obat'))) {
      return 'Stok Awal / Input Master Obat';
    }
    return supName ? `Penerimaan - ${supName}` : 'Penerimaan';
  }

  if (isSo) {
    return rawNotes ? `Hasil SO (${rawNotes})` : 'Hasil SO';
  }
  if (isReturn) {
    return rawNotes ? `Returan (${rawNotes})` : 'Returan';
  }
  return rawNotes ? `${rawType || 'Mutasi'} (${rawNotes})` : (rawType || 'Mutasi');
}
window.formatDetailedStockCardTxType = formatDetailedStockCardTxType;

function matchStockCardTypeFilter(mv, typeFilter) {
  if (!typeFilter) return true;
  const qIn = Number(mv?.qtyIn) || 0;
  const qOut = Number(mv?.qtyOut) || 0;
  const refUp = String(mv?.ref || '').trim().toUpperCase();
  const txLabel = String(mv?.displayTxType || mv?.type || '').toLowerCase();
  const notesLow = String(mv?.notes || '').toLowerCase();
  const combined = `${refUp.toLowerCase()} ${txLabel} ${notesLow}`;
  if (typeFilter === 'masuk') return qIn > 0;
  if (typeFilter === 'keluar') return qOut > 0;
  if (typeFilter === 'penerimaan') {
    return qIn > 0 && !combined.includes('so-') && !combined.includes('stock opname') && !combined.includes('hasil so') && !combined.includes('retur') && !refUp.startsWith('TRX-') && !combined.includes('batal/hapus') && !combined.includes('koreksi edit');
  }
  if (typeFilter === 'penjualan') {
    const isDeletedRcv = combined.includes('hapus terima') || combined.includes('hapus penerimaan') || combined.includes('batal terima');
    return !isDeletedRcv && (refUp.startsWith('TRX-') || combined.includes('penjualan') || combined.includes('kasir'));
  }
  if (typeFilter === 'so') {
    return refUp.startsWith('SO-') || combined.includes('hasil so') || combined.includes('stock opname');
  }
  if (typeFilter === 'retur') {
    return refUp.startsWith('RET-') || combined.includes('retur');
  }
  return true;
}

function getFilteredStockCardRows(med) {
  const allRows = computeStockCardRows(med);
  const fromVal = String(document.getElementById('sc-date-from')?.value || '').trim();
  const toVal = String(document.getElementById('sc-date-to')?.value || '').trim();
  const typeFilter = String(document.getElementById('sc-type-filter')?.value || '').trim();
  if (!fromVal && !toVal && !typeFilter) return allRows;
  return allRows.filter(mv => {
    if (fromVal || toVal) {
      const d = String(mv.date || '').slice(0, 10);
      if (!d) return false;
      if (fromVal && d < fromVal) return false;
      if (toVal && d > toVal) return false;
    }
    if (typeFilter && !matchStockCardTypeFilter(mv, typeFilter)) return false;
    return true;
  });
}

function onStockCardDateFilterChange() {
  if (typeof renderStockCard === 'function') renderStockCard();
}

function resetStockCardDateFilter() {
  const fEl = document.getElementById('sc-date-from');
  const tEl = document.getElementById('sc-date-to');
  const fDisp = document.getElementById('sc-date-from-display');
  const tDisp = document.getElementById('sc-date-to-display');
  const typeEl = document.getElementById('sc-type-filter');
  if (fEl) fEl.value = '';
  if (tEl) tEl.value = '';
  if (fDisp) fDisp.value = '';
  if (tDisp) tDisp.value = '';
  if (typeEl) typeEl.value = '';
  if (typeof renderStockCard === 'function') renderStockCard();
}

function computeStockCardRows(med) {
  const currentStock = Number(med?.stock) || 0;
  const rawMovs = getMovementsByMedicineId(med.id);
  if (!rawMovs.length) return [];

  const chrono = rawMovs
    .map((mv, idx) => {
      const isAwal = String(mv?.ref || '').trim().toUpperCase() === 'AWAL';
      const tsRaw = String(mv?.timestamp || mv?.date || '');
      const tsMs = Date.parse(tsRaw);
      return { mv, idx, isAwal, tsRaw, tsMs: Number.isFinite(tsMs) ? tsMs : NaN };
    })
    .sort((a, b) => {
      if (a.isAwal && !b.isAwal) return -1;
      if (!a.isAwal && b.isAwal) return 1;
      if (Number.isFinite(a.tsMs) && Number.isFinite(b.tsMs) && a.tsMs !== b.tsMs) {
        return a.tsMs - b.tsMs;
      }
      const cmp = a.tsRaw.localeCompare(b.tsRaw);
      return cmp !== 0 ? cmp : (a.idx - b.idx);
    });

  let runningBal = 0;
  const forwardRows = chrono.map((item, i) => {
    const mv = item.mv;
    const qIn = Number(mv.qtyIn) || 0;
    const qOut = Number(mv.qtyOut) || 0;
    const refUpper = String(mv.ref || '').trim().toUpperCase();
    const recBal = Number(mv.balanceAfter);

    if (i === 0) {
      if (refUpper === 'AWAL') {
        runningBal = Number.isFinite(recBal) ? recBal : (qIn - qOut);
      } else if (Number.isFinite(recBal) && recBal > 0 && qIn === 0 && qOut === 0) {
        runningBal = recBal;
      } else {
        runningBal = qIn - qOut;
      }
    } else {
      if (refUpper === 'AWAL' && Number.isFinite(recBal) && qIn === 0 && qOut === 0) {
        runningBal = recBal;
      } else {
        runningBal = runningBal + qIn - qOut;
      }
    }

    const batchEd = resolveMovementBatchAndEd(mv, med);
    const distStaff = resolveMovementDistributorAndStaff(mv);
    return {
      ...mv,
      _orderIdx: item.idx,
      computedBalance: runningBal,
      displayTxType: formatDetailedStockCardTxType(mv),
      displayBatch: batchEd.batch,
      displayEd: batchEd.expiryDate,
      displayDistributor: distStaff.distributor,
      displayStaff: distStaff.staff
    };
  });

  // Pastikan saldo berjalan tidak pernah minus (sejalan dengan batas stok minimum 0)
  forwardRows.forEach(r => {
    r.computedBalance = Math.max(0, Number(r.computedBalance) || 0);
  });

  const reversedRows = forwardRows.reverse();
  if (med && med.id !== undefined && reversedRows.length > 0) {
    const list = Array.isArray(state?.stockMovements) ? state.stockMovements : [];
    if (_effStockCacheMovArr !== list || _effStockCacheMovLen !== list.length) {
      _effStockCache.clear();
      _effStockCacheMovArr = list;
      _effStockCacheMovLen = list.length;
    }
    _effStockCache.set(String(med.id), Math.max(0, Number(reversedRows[0].computedBalance) || 0));
  }
  return reversedRows;
}

function computeEffectiveStockFromMovements(rawMovs) {
  if (!Array.isArray(rawMovs) || !rawMovs.length) return 0;
  const chrono = rawMovs
    .map((mv, idx) => {
      const isAwal = String(mv?.ref || '').trim().toUpperCase() === 'AWAL';
      const tsRaw = String(mv?.timestamp || mv?.date || '');
      const tsMs = Date.parse(tsRaw);
      return { mv, idx, isAwal, tsRaw, tsMs: Number.isFinite(tsMs) ? tsMs : NaN };
    })
    .sort((a, b) => {
      if (a.isAwal && !b.isAwal) return -1;
      if (!a.isAwal && b.isAwal) return 1;
      if (Number.isFinite(a.tsMs) && Number.isFinite(b.tsMs) && a.tsMs !== b.tsMs) {
        return a.tsMs - b.tsMs;
      }
      const cmp = a.tsRaw.localeCompare(b.tsRaw);
      return cmp !== 0 ? cmp : (a.idx - b.idx);
    });

  let runningBal = 0;
  for (let i = 0; i < chrono.length; i++) {
    const mv = chrono[i].mv;
    const qIn = Number(mv.qtyIn) || 0;
    const qOut = Number(mv.qtyOut) || 0;
    const refUpper = String(mv.ref || '').trim().toUpperCase();
    const recBal = Number(mv.balanceAfter);

    if (i === 0) {
      if (refUpper === 'AWAL') {
        runningBal = Number.isFinite(recBal) ? recBal : (qIn - qOut);
      } else if (Number.isFinite(recBal) && recBal > 0 && qIn === 0 && qOut === 0) {
        runningBal = recBal;
      } else {
        runningBal = qIn - qOut;
      }
    } else {
      if (refUpper === 'AWAL' && Number.isFinite(recBal) && qIn === 0 && qOut === 0) {
        runningBal = recBal;
      } else {
        runningBal = runningBal + qIn - qOut;
      }
    }
  }
  return Math.max(0, Number(runningBal) || 0);
}

function getEffectiveMedicineStock(med) {
  if (!med) return 0;
  const list = Array.isArray(state?.stockMovements) ? state.stockMovements : [];
  if (_effStockCacheMovArr !== list || _effStockCacheMovLen !== list.length) {
    _effStockCache.clear();
    _effStockCacheMovArr = list;
    _effStockCacheMovLen = list.length;
  }
  const medIdKey = med.id !== undefined && med.id !== null ? String(med.id) : '';
  if (medIdKey && _effStockCache.has(medIdKey)) {
    const cachedBal = _effStockCache.get(medIdKey);
    if (Number(med.stock) !== cachedBal) {
      med.stock = cachedBal;
    }
    return cachedBal;
  }
  const rawMovs = (typeof getMovementsByMedicineId === 'function') ? getMovementsByMedicineId(med.id) : [];
  if (!rawMovs || !rawMovs.length) {
    const fallbackBal = Math.max(0, Number(med.stock) || 0);
    if (medIdKey) _effStockCache.set(medIdKey, fallbackBal);
    return fallbackBal;
  }
  const latestBal = computeEffectiveStockFromMovements(rawMovs);
  if (medIdKey) _effStockCache.set(medIdKey, latestBal);
  if (Number(med.stock) !== latestBal) {
    med.stock = latestBal;
  }
  return latestBal;
}
window.getEffectiveMedicineStock = getEffectiveMedicineStock;

function renderStockCard() {
  const sel = document.getElementById('sc-medicine-select');
  if (!sel) return;
  const prev = sel.value;
  const topList = state.medicines.slice(0, 150);
  if (prev && !topList.some(m => String(m.id) === String(prev))) {
    const chosen = state.medicines.find(m => String(m.id) === String(prev));
    if (chosen) topList.unshift(chosen);
  }
  sel.innerHTML = `<option value="">-- Pilih Obat untuk Melihat Kartu Stok --</option>` + topList.map(m =>
    `<option value="${escapeHtml(m.id)}">${escapeHtml(m.sku)} — ${escapeHtml(m.name)}</option>`
  ).join('');
  if (prev && state.medicines.some(m => String(m.id) === String(prev))) {
    sel.value = prev;
  } else {
    sel.value = '';
  }

  const med = sel.value ? state.medicines.find(m => String(m.id) === String(sel.value)) : null;
  if (!med) {
    document.getElementById('sc-med-summary').innerHTML = '';
    document.getElementById('sc-tbody').innerHTML = `<tr><td colspan="9" class="py-8 text-center text-xs text-slate-400">Silakan cari atau pilih obat terlebih dahulu untuk menampilkan kartu stok.</td></tr>`;
    return;
  }

  const allCardRows = computeStockCardRows(med);
  const movs = getFilteredStockCardRows(med);
  const cardCurrentStock = typeof getEffectiveMedicineStock === 'function'
    ? getEffectiveMedicineStock(med)
    : (allCardRows.length ? (Number(allCardRows[0].computedBalance) || 0) : (Number(med.stock) || 0));
  if (typeof reconcileMedicineBatchesToStock === 'function') {
    reconcileMedicineBatchesToStock(med, cardCurrentStock);
  }

  document.getElementById('sc-med-summary').innerHTML = `
    <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
      <span class="text-[11px] text-slate-500">Obat Terpilih</span>
      <p class="text-sm font-extrabold truncate">${escapeHtml(med.name)} <span class="font-mono text-xs font-normal text-slate-500">(${escapeHtml(med.sku)})</span></p>
    </div>
    <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
      <span class="text-[11px] text-slate-500">Stok Saat Ini</span>
      <p class="text-base font-extrabold tabular-nums">${cardCurrentStock} <span class="text-xs font-medium text-slate-500">${escapeHtml(med.unit || 'Unit')}</span></p>
      ${formatDetailedStockSubHtml(med, cardCurrentStock)}
      ${typeof formatMedicineBatchesBadgeHtml === 'function' ? formatMedicineBatchesBadgeHtml(med, cardCurrentStock) : ''}
    </div>
    <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
      <span class="text-[11px] text-slate-500">Total Riwayat Mutasi</span>
      <p class="text-base font-extrabold tabular-nums">${allCardRows.length}</p>
    </div>
  `;
  const tbody = document.getElementById('sc-tbody');
  if (!movs.length) {
    tbody.innerHTML = `<tr><td colspan="9" class="py-5 text-center text-xs text-slate-400">Belum ada mutasi.</td></tr>`;
  } else {
    tbody.innerHTML = movs.map(mv => `
      <tr>
        <td class="py-2 px-3 text-xs tabular-nums whitespace-nowrap text-center">${escapeHtml(formatDateDDMMYYYY(mv.date))}</td>
        <td class="py-2 px-3 font-mono text-xs whitespace-nowrap text-center">${escapeHtml(mv.ref)}</td>
        <td class="py-2 px-3 text-xs font-semibold text-center">${escapeHtml(mv.displayTxType || formatDetailedStockCardTxType(mv))}</td>
        <td class="py-2 px-3 text-xs font-medium text-slate-700 dark:text-slate-300 text-center">${escapeHtml(mv.displayStaff || '-')}</td>
        <td class="py-2 px-3 font-mono text-xs text-center">${escapeHtml(mv.displayBatch || '-')}</td>
        <td class="py-2 px-3 text-xs tabular-nums whitespace-nowrap text-center">${escapeHtml(formatDateDDMMYYYY(mv.displayEd))}</td>
        <td class="py-2 px-3 tabular-nums text-emerald-600 font-semibold text-center">${Number(mv.qtyIn) > 0 ? '+' + mv.qtyIn : '-'}</td>
        <td class="py-2 px-3 tabular-nums text-rose-600 font-semibold text-center">${Number(mv.qtyOut) > 0 ? '-' + mv.qtyOut : '-'}</td>
        <td class="py-2 px-3 tabular-nums font-bold text-center">${Number(mv.computedBalance) || 0}</td>
      </tr>
    `).join('');
  }
}

/**
 * =========================================================================
 * STOCK OPNAME (SO) — ALUR TERKENDALI (PILIH TANGGAL -> MULAI SO -> SO SELESAI)
 * =========================================================================
 */
function isSoSessionActive() {
  return Boolean(state.liveSoSession && state.liveSoSession.started === true);
}

function getLockedOrSelectedSoDate() {
  const dateInput = document.getElementById('so-date-input');
  if (isSoSessionActive() && state.liveSoSession.date) {
    const locked = String(state.liveSoSession.date).slice(0, 10);
    if (dateInput && dateInput.value !== locked) {
      dateInput.value = locked;
      if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('so-date-input');
    }
    return locked;
  }
  if (dateInput && !dateInput.value) dateInput.value = getTodayISO();
  return (dateInput && dateInput.value) ? dateInput.value : getTodayISO();
}

function openSoDatePickerSafe() {
  if (isSoSessionActive()) {
    showToast('Tanggal SO terkunci selama sesi berlangsung. Klik "SO Selesai" terlebih dahulu untuk mengganti tanggal.', 'info');
    return;
  }
  if (typeof openUniversalDatePicker === 'function') {
    openUniversalDatePicker('so-date-input');
  }
}

function onSoDateInputChanged() {
  const dateInput = document.getElementById('so-date-input');
  if (isSoSessionActive()) {
    const locked = String(state.liveSoSession.date || getTodayISO()).slice(0, 10);
    if (dateInput) dateInput.value = locked;
    if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('so-date-input');
    showToast('Tanggal SO tidak dapat diubah sebelum klik tombol "SO Selesai".', 'error');
    return;
  }
  _soPastMapCache = { date: '', movLen: -1, medLen: -1, map: null };
  renderStockOpnameTable();
}

function onSoNativeDatePicked() {
  if (isSoSessionActive()) {
    const dateInput = document.getElementById('so-date-input');
    const locked = String(state.liveSoSession.date || getTodayISO()).slice(0, 10);
    if (dateInput) dateInput.value = locked;
    if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('so-date-input');
    showToast('Tanggal SO tidak dapat diubah sebelum klik tombol "SO Selesai".', 'error');
    return;
  }
  if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('so-date-input');
  _soPastMapCache = { date: '', movLen: -1, medLen: -1, map: null };
  renderStockOpnameTable();
}

function syncSoSessionToolbarUI(checkedCount = 0, totalCount = 0) {
  const started = isSoSessionActive();
  const activeDate = getLockedOrSelectedSoDate();
  const displayDate = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(activeDate) : activeDate;

  const badgeEl = document.getElementById('so-session-status-badge');
  const progressEl = document.getElementById('so-session-progress-text');
  const dispInput = document.getElementById('so-date-input-display');
  const pickerBtn = document.getElementById('so-date-picker-btn');
  const dateBox = document.getElementById('so-date-box');
  const startBtn = document.getElementById('btn-start-so');
  const finishBtn = document.getElementById('btn-finish-so');
  const noticeEl = document.getElementById('so-lock-notice');

  if (dispInput) {
    dispInput.disabled = started;
    dispInput.readOnly = started;
    if (dispInput.value !== displayDate) dispInput.value = displayDate;
  }
  if (pickerBtn) pickerBtn.disabled = started;
  if (dateBox) {
    dateBox.title = started
      ? 'Tanggal SO terkunci sampai tombol "SO Selesai" diklik'
      : 'Pilih tanggal pelaksanaan Stock Opname';
    dateBox.className = started
      ? 'flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/70 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 opacity-80 cursor-not-allowed transition'
      : 'flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 transition';
  }

  if (started) {
    if (badgeEl) {
      badgeEl.className = 'px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300';
      badgeEl.textContent = `Sesi SO Aktif • ${displayDate}`;
    }
    const remaining = Math.max(0, totalCount - checkedCount);
    if (progressEl) {
      progressEl.innerHTML = `Progres SO: <b>${checkedCount.toLocaleString('id-ID')}</b> dari <b>${totalCount.toLocaleString('id-ID')}</b> obat sudah di-SO` +
        (remaining > 0 ? ` (sisa <b>${remaining.toLocaleString('id-ID')}</b> belum di-SO)` : ` — <span class="text-emerald-600 font-semibold">Semua obat telah di-SO!</span>`);
    }
    const cancelBtn = document.getElementById('btn-cancel-so');
    const canFinish = checkedCount >= 1;
    if (startBtn) startBtn.classList.add('hidden');
    if (finishBtn) {
      finishBtn.disabled = !canFinish;
      finishBtn.title = canFinish
        ? 'Simpan hasil Stock Opname, sesuaikan stok sistem, dan buka kembali kunci tanggal'
        : 'Minimal 1 obat harus dihitung/ditandai SO sebelum menyelesaikan sesi';
      finishBtn.className = canFinish
        ? 'px-3.5 py-1.5 rounded-xl text-xs font-bold bg-brand-600 hover:bg-brand-700 text-white shadow-xs transition'
        : 'px-3.5 py-1.5 rounded-xl text-xs font-bold bg-brand-600 text-white shadow-xs transition opacity-50 cursor-not-allowed';
    }
    if (cancelBtn) cancelBtn.classList.remove('hidden');
    if (noticeEl) noticeEl.classList.add('hidden');
  } else {
    if (badgeEl) {
      badgeEl.className = 'px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
      badgeEl.textContent = 'Belum Dimulai';
    }
    if (progressEl) {
      progressEl.textContent = 'Pilih tanggal SO terlebih dahulu, lalu klik tombol Mulai SO.';
    }
    const cancelBtn = document.getElementById('btn-cancel-so');
    if (startBtn) startBtn.classList.remove('hidden');
    if (finishBtn) {
      finishBtn.disabled = true;
      finishBtn.classList.add('hidden');
    }
    if (cancelBtn) cancelBtn.classList.add('hidden');
    if (noticeEl) noticeEl.classList.remove('hidden');
  }
}

function ensureSoSessionInitialized() {
  const dateInput = document.getElementById('so-date-input');
  if (!state.liveSoSession || typeof state.liveSoSession !== 'object') {
    const initialDate = (dateInput && dateInput.value) ? dateInput.value : getTodayISO();
    state.liveSoSession = { started: false, startedAt: '', date: initialDate, items: {} };
  }
  if (typeof state.liveSoSession.started !== 'boolean') {
    // Backward compatibility: if older saved session had any userEdited/adjusted items, resume as active
    const legacyItems = state.liveSoSession.items && typeof state.liveSoSession.items === 'object' ? state.liveSoSession.items : {};
    const hasLegacyProgress = Object.values(legacyItems).some(it => it && (it.userEdited || it.adjusted || it.checked));
    state.liveSoSession.started = hasLegacyProgress;
  }

  let activeDate;
  if (state.liveSoSession.started && state.liveSoSession.date) {
    activeDate = String(state.liveSoSession.date).slice(0, 10);
    if (dateInput && dateInput.value !== activeDate) {
      dateInput.value = activeDate;
      if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('so-date-input');
    }
  } else {
    if (dateInput && !dateInput.value) {
      dateInput.value = state.liveSoSession.date || getTodayISO();
      if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('so-date-input');
    }
    activeDate = (dateInput && dateInput.value) ? dateInput.value : (state.liveSoSession.date || getTodayISO());
    state.liveSoSession.date = activeDate;
  }

  if (!state.liveSoSession.items || typeof state.liveSoSession.items !== 'object') {
    state.liveSoSession.items = {};
  }

  const activeIds = new Set(state.medicines.map(m => m.id));
  Object.keys(state.liveSoSession.items).forEach(id => {
    if (!activeIds.has(id)) delete state.liveSoSession.items[id];
  });

  if (!state.liveSoSession.started) {
    soDraftMap = state.liveSoSession.items;
    return;
  }

  const pastMap = getCachedPastDateStockMap(activeDate);
  let changed = false;
  state.medicines.forEach(m => {
    const sysStock = getSoSystemStockForDate(m, activeDate, pastMap);
    const existing = state.liveSoSession.items[m.id];
    if (!existing || typeof existing !== 'object') {
      state.liveSoSession.items[m.id] = {
        physicalStock: sysStock,
        checked: false,
        userEdited: false,
        notes: '',
        adjusted: false,
        lastSystemStock: sysStock,
        lastAdjustedStock: sysStock
      };
      changed = true;
    } else {
      if (typeof existing.checked !== 'boolean') {
        existing.checked = Boolean(existing.userEdited || existing.adjusted);
        changed = true;
      }
      const prevSys = existing.lastSystemStock !== undefined
        ? (Number(existing.lastSystemStock) || 0)
        : (existing.lastAdjustedStock !== undefined ? (Number(existing.lastAdjustedStock) || 0) : sysStock);
      const stockDelta = sysStock - prevSys;

      if (stockDelta !== 0) {
        const currentPhys = Math.max(0, parseInt(existing.physicalStock, 10) || 0);
        existing.physicalStock = Math.max(0, currentPhys + stockDelta);
        changed = true;
      } else if (!existing.checked && !existing.userEdited && !existing.adjusted && existing.physicalStock !== sysStock) {
        existing.physicalStock = sysStock;
        changed = true;
      }

      if (!existing.adjusted && existing.systemStock !== undefined && existing.systemStock !== sysStock) {
        existing.systemStock = sysStock;
        changed = true;
      }
      if (existing.lastSystemStock !== sysStock) {
        existing.lastSystemStock = sysStock;
        changed = true;
      }
      if (existing.lastAdjustedStock === undefined) {
        existing.lastAdjustedStock = sysStock;
        changed = true;
      }
    }
  });

  soDraftMap = state.liveSoSession.items;
  if (changed && typeof saveState === 'function') {
    saveState();
  }
}

function startStockOpnameSession() {
  if (isSoSessionActive()) {
    showToast('Sesi Stock Opname sudah berjalan.');
    return;
  }
  const dateInput = document.getElementById('so-date-input');
  if (dateInput && !dateInput.value) dateInput.value = getTodayISO();
  const chosenDate = String((dateInput && dateInput.value) ? dateInput.value : getTodayISO()).slice(0, 10);

  const existingSameDate = (Array.isArray(state.stockOpnames) ? state.stockOpnames : [])
    .filter(s => s && String(s.date || '').slice(0, 10) === chosenDate);
  if (existingSameDate.length > 0) {
    const dispExists = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(chosenDate) : chosenDate;
    showToast(`Stock Opname tanggal ${dispExists} sudah pernah dilakukan (${existingSameDate.length} obat tercatat). SO hanya diperbolehkan 1 kali per tanggal.`, 'error');
    return;
  }

  _soPastMapCache = { date: '', movLen: -1, medLen: -1, map: null };
  const pastMap = getCachedPastDateStockMap(chosenDate);
  const nextItems = {};
  const meds = Array.isArray(state.medicines) ? state.medicines : [];

  for (let i = 0; i < meds.length; i++) {
    const m = meds[i];
    const sysStock = getSoSystemStockForDate(m, chosenDate, pastMap);
    nextItems[m.id] = {
      physicalStock: sysStock,
      checked: false,
      userEdited: false,
      notes: '',
      adjusted: false,
      lastSystemStock: sysStock,
      lastAdjustedStock: sysStock
    };
  }

  state.liveSoSession = {
    started: true,
    startedAt: new Date().toISOString(),
    date: chosenDate,
    items: nextItems
  };
  soDraftMap = state.liveSoSession.items;
  _soPager.page = 1;
  _soPager.lastKey = '';

  if (typeof saveState === 'function') saveState();
  renderStockOpnameTable();
  if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
  const dispDate = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(chosenDate) : chosenDate;
  showToast(`Sesi Stock Opname tanggal ${dispDate} dimulai. Tanggal dikunci hingga SO Selesai.`);
}

function buildPastDateStockMap(targetDateStr) {
  const refDate = String(targetDateStr || '').trim().slice(0, 10);
  const todayIso = typeof getTodayISO === 'function' ? getTodayISO() : '';
  const map = new Map();
  if (!refDate || !todayIso || refDate >= todayIso) {
    return map;
  }
  const movs = Array.isArray(state.stockMovements) ? state.stockMovements : [];
  if (!movs.length) return map;

  const netAfterMap = new Map();
  for (let i = 0; i < movs.length; i++) {
    const mv = movs[i];
    if (!mv) continue;
    const mvDate = String(mv.date || '').slice(0, 10);
    if (!mvDate || mvDate <= refDate) continue;
    const medId = String(mv.medicineId || '');
    if (!medId) continue;
    const qIn = Number(mv.qtyIn) || 0;
    const qOut = Number(mv.qtyOut) || 0;
    netAfterMap.set(medId, (netAfterMap.get(medId) || 0) + (qIn - qOut));
  }

  const meds = Array.isArray(state.medicines) ? state.medicines : [];
  for (let i = 0; i < meds.length; i++) {
    const m = meds[i];
    if (!m) continue;
    const curStock = Math.max(0, Number(m.stock) || 0);
    const afterNet = netAfterMap.get(String(m.id || '')) || 0;
    map.set(String(m.id || ''), Math.max(0, curStock - afterNet));
  }
  return map;
}

function getSoSystemStockForDate(med, targetDateStr, pastStockMap = null) {
  const curStock = Math.max(0, Number(med?.stock) || 0);
  const refDate = String(targetDateStr || '').trim().slice(0, 10);
  const todayIso = typeof getTodayISO === 'function' ? getTodayISO() : '';
  if (!refDate || !todayIso || refDate >= todayIso) {
    return curStock;
  }
  if (pastStockMap && pastStockMap.has(String(med?.id || ''))) {
    return pastStockMap.get(String(med.id || ''));
  }
  return curStock;
}

function getSoDisplaySystemStock(med, draft, targetDateStr, pastStockMap = null) {
  if (draft && draft.adjusted && draft.systemStock !== undefined && Number.isFinite(Number(draft.systemStock))) {
    return Math.max(0, Number(draft.systemStock));
  }
  return getSoSystemStockForDate(med, targetDateStr, pastStockMap);
}

function syncAutomaticSoSnapshot(showNotice = false, preserveDrafts = false) {
  if (isSoSessionActive()) {
    onSoDateInputChanged();
    return;
  }
  _soPastMapCache = { date: '', movLen: -1, medLen: -1, map: null };
  renderStockOpnameTable();
  if (showNotice) showToast('Tanggal SO diperbarui. Klik "Mulai SO" untuk memulai sesi.');
}

const _soPager = { page: 1, pageSize: 50, lastKey: '' };
let _soDraftSaveTimer = null;
let _soPastMapCache = { date: '', movLen: -1, medLen: -1, map: null };

function scheduleSoDraftSave() {
  if (_soDraftSaveTimer) clearTimeout(_soDraftSaveTimer);
  _soDraftSaveTimer = setTimeout(() => {
    _soDraftSaveTimer = null;
    if (typeof saveState === 'function') saveState();
  }, 600);
}

function getCachedPastDateStockMap(targetDateStr) {
  const movs = Array.isArray(state.stockMovements) ? state.stockMovements : [];
  const meds = Array.isArray(state.medicines) ? state.medicines : [];
  if (
    _soPastMapCache.date === targetDateStr &&
    _soPastMapCache.movLen === movs.length &&
    _soPastMapCache.medLen === meds.length &&
    _soPastMapCache.map
  ) {
    return _soPastMapCache.map;
  }
  const map = buildPastDateStockMap(targetDateStr);
  _soPastMapCache = { date: targetDateStr, movLen: movs.length, medLen: meds.length, map };
  return map;
}

function renderSoPagerBar(tbody, totalItems) {
  const wrapper = tbody.closest('.overflow-x-auto') || tbody;
  let bar = document.getElementById('pager-bar-stockOpname');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'pager-bar-stockOpname';
    bar.className = 'w-full flex flex-wrap items-center justify-between gap-2 pt-3 mt-2 border-t border-slate-200/70 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300';
    wrapper.insertAdjacentElement('afterend', bar);
  }
  if (!totalItems) {
    bar.innerHTML = '';
    return;
  }
  const totalPages = Math.max(1, Math.ceil(totalItems / _soPager.pageSize));
  if (_soPager.page > totalPages) _soPager.page = totalPages;
  if (_soPager.page < 1) _soPager.page = 1;

  const startIdx = (_soPager.page - 1) * _soPager.pageSize + 1;
  const endIdx = Math.min(totalItems, _soPager.page * _soPager.pageSize);

  bar.innerHTML = `
    <div class="flex items-center gap-2">
      <span>Menampilkan <b>${startIdx.toLocaleString('id-ID')}–${endIdx.toLocaleString('id-ID')}</b> dari <b>${totalItems.toLocaleString('id-ID')}</b> obat</span>
      <select id="so-page-size-select" class="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-semibold">
        ${[50, 100, 200].map(sz => `<option value="${sz}" ${sz === _soPager.pageSize ? 'selected' : ''}>${sz} / hal</option>`).join('')}
      </select>
    </div>
    <div class="flex items-center gap-1.5">
      <button type="button" data-so-nav="first" ${_soPager.page <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">« Awal</button>
      <button type="button" data-so-nav="prev" ${_soPager.page <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">‹ Sebelumnya</button>
      <span class="px-2 font-bold tabular-nums">Hal ${_soPager.page.toLocaleString('id-ID')} / ${totalPages.toLocaleString('id-ID')}</span>
      <button type="button" data-so-nav="next" ${_soPager.page >= totalPages ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">Berikutnya ›</button>
      <button type="button" data-so-nav="last" ${_soPager.page >= totalPages ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">Akhir »</button>
    </div>
  `;

  const sel = document.getElementById('so-page-size-select');
  if (sel) {
    sel.onchange = () => {
      _soPager.pageSize = Number(sel.value) || 50;
      _soPager.page = 1;
      renderStockOpnameTable();
    };
  }
  bar.querySelectorAll('[data-so-nav]').forEach(btn => {
    btn.onclick = () => {
      const act = btn.getAttribute('data-so-nav');
      if (act === 'first') _soPager.page = 1;
      if (act === 'prev') _soPager.page = Math.max(1, _soPager.page - 1);
      if (act === 'next') _soPager.page = Math.min(totalPages, _soPager.page + 1);
      if (act === 'last') _soPager.page = totalPages;
      renderStockOpnameTable();
    };
  });
}

function getSoProgressCounts() {
  const meds = Array.isArray(state.medicines) ? state.medicines : [];
  let checkedCount = 0;
  for (let i = 0; i < meds.length; i++) {
    const d = soDraftMap[meds[i].id];
    if (d && (d.checked || d.adjusted)) checkedCount++;
  }
  return { checkedCount, totalCount: meds.length };
}

function updateSoRowVisualState(medId, rowEl, draft, variance) {
  if (!rowEl) return;
  const isChecked = Boolean(draft && (draft.checked || draft.adjusted));
  const isAdjusted = Boolean(draft && draft.adjusted);

  rowEl.className = isChecked
    ? 'bg-emerald-50/70 dark:bg-emerald-950/25 transition-colors'
    : 'transition-colors';

  const checkCol = rowEl.querySelector('.so-check-cell');
  if (checkCol) {
    checkCol.innerHTML = isChecked
      ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300" title="Obat sudah dihitung SO">✓ Sudah SO</span>`
      : `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">Belum</span>`;
  }

  const varCell = rowEl.querySelector('.so-var-cell');
  if (varCell) {
    varCell.textContent = variance > 0 ? '+' + variance : String(variance);
    varCell.className = `so-var-cell py-2.5 px-2 tabular-nums font-bold ${variance > 0 ? 'text-emerald-600' : variance < 0 ? 'text-rose-600' : 'text-slate-500'} text-center`;
  }

  const badgeEl = rowEl.querySelector('.so-status-badge');
  if (badgeEl) {
    if (isAdjusted) {
      badgeEl.className = 'so-status-badge ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300';
      badgeEl.textContent = 'Tersesuaikan';
    } else if (isChecked) {
      badgeEl.className = 'so-status-badge ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300';
      badgeEl.textContent = 'Sudah Di-SO';
    } else {
      badgeEl.className = 'so-status-badge ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300';
      badgeEl.textContent = 'Belum SO';
    }
  }

  const markBtn = rowEl.querySelector('.so-mark-btn');
  if (markBtn) {
    markBtn.textContent = isChecked ? 'Tandai Ulang' : 'Tandai Sudah SO';
    markBtn.className = isChecked
      ? 'so-mark-btn px-2.5 py-1 rounded-lg text-xs font-semibold border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/40'
      : 'so-mark-btn px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white';
  }
}

function renderStockOpnameTable() {
  ensureSoSessionInitialized();
  const started = isSoSessionActive();
  const activeSoDate = getLockedOrSelectedSoDate();

  const q = (document.getElementById('so-search-input')?.value || '').toLowerCase().trim();
  const statusFilter = document.getElementById('so-status-filter')?.value || 'all';
  const meds = Array.isArray(state.medicines) ? state.medicines : [];

  const { checkedCount, totalCount } = getSoProgressCounts();
  syncSoSessionToolbarUI(started ? checkedCount : 0, totalCount);

  const filteredMeds = meds.filter(m => {
    const matchQ = !q || String(m.name || '').toLowerCase().includes(q) || String(m.sku || '').toLowerCase().includes(q);
    if (!matchQ) return false;
    if (!started || statusFilter === 'all') return true;
    const d = soDraftMap[m.id];
    const isChecked = Boolean(d && (d.checked || d.adjusted));
    return statusFilter === 'checked' ? isChecked : !isChecked;
  });

  const tbody = document.getElementById('so-table-tbody');
  if (!tbody) return;
  if (!filteredMeds.length) {
    tbody.innerHTML = `<tr><td colspan="9" class="py-6 text-center text-xs text-slate-400">Obat tidak ditemukan.</td></tr>`;
    renderSoPagerBar(tbody, 0);
    return;
  }

  const filterKey = `${started ? 1 : 0}|${q}|${statusFilter}|${activeSoDate}|${filteredMeds.length}`;
  if (_soPager.lastKey !== filterKey) {
    _soPager.lastKey = filterKey;
    _soPager.page = 1;
  }
  const totalPages = Math.max(1, Math.ceil(filteredMeds.length / _soPager.pageSize));
  if (_soPager.page > totalPages) _soPager.page = totalPages;
  const startIdx = (_soPager.page - 1) * _soPager.pageSize;
  const pageMeds = filteredMeds.slice(startIdx, startIdx + _soPager.pageSize);

  const pastMap = getCachedPastDateStockMap(activeSoDate);
  const htmlRows = [];
  for (let i = 0; i < pageMeds.length; i++) {
    const m = pageMeds[i];
    let draft = soDraftMap[m.id];
    const sysStock = getSoDisplaySystemStock(m, draft, activeSoDate, pastMap);
    if (!draft) {
      draft = { physicalStock: sysStock, checked: false, userEdited: false, notes: '', adjusted: false, lastSystemStock: sysStock, lastAdjustedStock: sysStock };
      if (started) soDraftMap[m.id] = draft;
    }
    const physStock = started ? Math.max(0, parseInt(draft.physicalStock, 10) || 0) : sysStock;
    const variance = started ? (physStock - sysStock) : 0;
    const varClass = variance > 0 ? 'text-emerald-600' : variance < 0 ? 'text-rose-600' : 'text-slate-500';
    const isChecked = started && Boolean(draft.checked || draft.adjusted);
    const isAdjusted = started && Boolean(draft.adjusted);

    const rowBgClass = isChecked
      ? 'bg-emerald-50/70 dark:bg-emerald-950/25 transition-colors'
      : 'transition-colors';

    const checkCellHtml = !started
      ? `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">Terkunci</span>`
      : (isChecked
        ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300" title="Obat sudah dihitung SO">✓ Sudah SO</span>`
        : `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">Belum</span>`);

    const rowStatusBadge = !started
      ? ''
      : (isAdjusted
        ? `<span class="so-status-badge ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">Tersesuaikan</span>`
        : (isChecked
          ? `<span class="so-status-badge ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300">Sudah Di-SO</span>`
          : `<span class="so-status-badge ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">Belum SO</span>`));

    const disabledAttr = started ? '' : 'disabled';
    const actionBtnHtml = !started
      ? `<span class="text-[11px] text-slate-400">Klik Mulai SO</span>`
      : `<button type="button" onclick="markSingleSoChecked('${escapeHtml(m.id)}', this)" class="so-mark-btn px-2.5 py-1 rounded-lg text-xs font-semibold ${isChecked ? 'border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/40' : 'bg-emerald-600 hover:bg-emerald-700 text-white'}">${isChecked ? 'Tandai Ulang' : 'Tandai Sudah SO'}</button>`;

    htmlRows.push(`
      <tr data-so-med-id="${escapeHtml(m.id)}" class="${rowBgClass}">
        <td class="so-check-cell py-2.5 pr-2 text-center whitespace-nowrap">${checkCellHtml}</td>
        <td class="py-2.5 px-2 font-mono text-xs font-semibold text-center">${escapeHtml(m.sku)}</td>
        <td class="py-2.5 px-2 font-semibold text-left col-med-name">${escapeHtml(m.name)}${rowStatusBadge}</td>
        <td class="py-2.5 px-2 text-xs text-slate-600 dark:text-slate-300 text-center">${escapeHtml(m.unit || 'Strip')}</td>
        <td class="py-2.5 px-2 tabular-nums text-center">${sysStock}</td>
        <td class="py-2.5 px-2 text-center">
          <input type="number" min="0" value="${physStock}" ${disabledAttr}
            oninput="onSoPhysicalChange('${escapeHtml(m.id)}', this.value, this)"
            onchange="onSoPhysicalChange('${escapeHtml(m.id)}', this.value, this)"
            class="w-20 text-right rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-bold tabular-nums disabled:opacity-50 disabled:cursor-not-allowed" />
        </td>
        <td class="so-var-cell py-2.5 px-2 tabular-nums font-bold ${varClass} text-center">${variance > 0 ? '+' + variance : variance}</td>
        <td class="py-2.5 px-2 text-center">
          <input type="text" value="${escapeHtml(started ? (draft.notes || '') : '')}" ${disabledAttr} oninput="onSoNotesChange('${escapeHtml(m.id)}', this.value, this)" onchange="onSoNotesChange('${escapeHtml(m.id)}', this.value, this)" placeholder="Catatan..."
            class="w-36 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs disabled:opacity-50 disabled:cursor-not-allowed" />
        </td>
        <td class="py-2.5 pl-2 text-center whitespace-nowrap">${actionBtnHtml}</td>
      </tr>
    `);
  }
  tbody.innerHTML = htmlRows.join('');
  renderSoPagerBar(tbody, filteredMeds.length);
}

function onSoPhysicalChange(medId, val, inputEl = null) {
  if (!isSoSessionActive()) {
    showToast('Klik tombol "Mulai SO" terlebih dahulu sebelum mengisi stok fisik.', 'error');
    return;
  }
  ensureSoSessionInitialized();
  const med = state.medicines.find(m => m.id === medId);
  const rawStr = String(val ?? '').trim();
  const parsed = parseInt(rawStr, 10);
  const physStock = Number.isNaN(parsed) ? 0 : Math.max(0, parsed);
  const activeSoDate = getLockedOrSelectedSoDate();
  const pastMap = getCachedPastDateStockMap(activeSoDate);
  const prevRaw = soDraftMap[medId];
  const sysStock = med ? getSoDisplaySystemStock(med, prevRaw, activeSoDate, pastMap) : 0;
  const prev = prevRaw || { notes: '', adjusted: false, lastSystemStock: sysStock, lastAdjustedStock: sysStock };

  const updated = {
    ...prev,
    systemStock: sysStock,
    lastSystemStock: prev.adjusted ? (prev.lastSystemStock ?? sysStock) : sysStock,
    physicalStock: physStock,
    checked: true,
    userEdited: true,
    adjusted: Boolean(prev.adjusted)
  };
  soDraftMap[medId] = updated;

  const variance = physStock - sysStock;
  const rowEl = (inputEl && inputEl.closest('tr')) || document.querySelector(`#so-table-tbody tr[data-so-med-id="${CSS.escape(String(medId))}"]`);
  updateSoRowVisualState(medId, rowEl, updated, variance);

  const { checkedCount, totalCount } = getSoProgressCounts();
  syncSoSessionToolbarUI(checkedCount, totalCount);
  scheduleSoDraftSave();
}

function onSoNotesChange(medId, val, inputEl = null) {
  if (!isSoSessionActive()) return;
  ensureSoSessionInitialized();
  const med = state.medicines.find(m => m.id === medId);
  const activeSoDate = getLockedOrSelectedSoDate();
  const pastMap = getCachedPastDateStockMap(activeSoDate);
  const prevRaw = soDraftMap[medId];
  const sysStock = med ? getSoDisplaySystemStock(med, prevRaw, activeSoDate, pastMap) : 0;
  const prev = prevRaw || { physicalStock: sysStock, checked: false, userEdited: false, notes: '', adjusted: false, lastSystemStock: sysStock, lastAdjustedStock: sysStock };
  const hasNote = String(val || '').trim().length > 0;
  const updated = {
    ...prev,
    systemStock: (hasNote || prev.checked || prev.adjusted) ? sysStock : prev.systemStock,
    notes: val,
    checked: hasNote ? true : Boolean(prev.checked)
  };
  soDraftMap[medId] = updated;

  if (hasNote && !prev.checked) {
    const rowEl = (inputEl && inputEl.closest('tr')) || document.querySelector(`#so-table-tbody tr[data-so-med-id="${CSS.escape(String(medId))}"]`);
    const physStock = Math.max(0, parseInt(updated.physicalStock, 10) || 0);
    updateSoRowVisualState(medId, rowEl, updated, physStock - sysStock);
    const { checkedCount, totalCount } = getSoProgressCounts();
    syncSoSessionToolbarUI(checkedCount, totalCount);
  }
  scheduleSoDraftSave();
}

function markSingleSoChecked(medId, btnEl = null) {
  if (!isSoSessionActive()) {
    showToast('Klik tombol "Mulai SO" terlebih dahulu.', 'error');
    return;
  }
  ensureSoSessionInitialized();
  const med = state.medicines.find(m => m.id === medId);
  if (!med) return;
  const activeSoDate = getLockedOrSelectedSoDate();
  const pastMap = getCachedPastDateStockMap(activeSoDate);
  const prevRaw = soDraftMap[medId];
  const sysStock = getSoDisplaySystemStock(med, prevRaw, activeSoDate, pastMap);
  const prev = prevRaw || { physicalStock: sysStock, checked: false, userEdited: false, notes: '', adjusted: false, lastSystemStock: sysStock, lastAdjustedStock: sysStock };

  const physStock = Math.max(0, parseInt(prev.physicalStock, 10) || 0);
  const updated = {
    ...prev,
    systemStock: sysStock,
    lastSystemStock: prev.adjusted ? (prev.lastSystemStock ?? sysStock) : sysStock,
    physicalStock: physStock,
    checked: true,
    userEdited: true
  };
  soDraftMap[medId] = updated;

  const rowEl = (btnEl && btnEl.closest('tr')) || document.querySelector(`#so-table-tbody tr[data-so-med-id="${CSS.escape(String(medId))}"]`);
  updateSoRowVisualState(medId, rowEl, updated, physStock - sysStock);

  const { checkedCount, totalCount } = getSoProgressCounts();
  syncSoSessionToolbarUI(checkedCount, totalCount);
  scheduleSoDraftSave();
  showToast(`${med.name} ditandai sudah di-SO.`);
}

function recordSoHistory(med, sysStock, physStock, notes, date) {
  const variance = physStock - sysStock;
  const buyPrice = Number(med.buyPrice) || 0;
  const soId = 'SO-' + date.replace(/-/g, '') + '-' + String(state.stockOpnames.length + 1).padStart(2, '0');
  state.stockOpnames.unshift({
    id: soId,
    date,
    medicineId: med.id,
    sku: med.sku,
    medicineName: med.name,
    systemStock: sysStock,
    physicalStock: physStock,
    variance,
    buyPrice,
    valueImpact: variance * buyPrice,
    notes: notes || (variance === 0 ? 'Sesuai' : 'Penyesuaian SO'),
    status: 'Tersesuaikan'
  });
}

function handleFinishStockOpnameClick() {
  if (!isSoSessionActive()) {
    showToast('Belum ada sesi Stock Opname yang dimulai.', 'error');
    return;
  }
  ensureSoSessionInitialized();
  const date = getLockedOrSelectedSoDate();
  const dispDate = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(date) : date;
  const { checkedCount, totalCount } = getSoProgressCounts();
  if (checkedCount < 1) {
    showToast('Minimal 1 obat harus dihitung/ditandai SO terlebih dahulu sebelum klik "SO Selesai".', 'error');
    return;
  }
  const uncheckedCount = Math.max(0, totalCount - checkedCount);

  if (uncheckedCount > 0) {
    requestConfirmAction(
      'Belum Semua Obat Di-SO',
      `Masih ada ${uncheckedCount.toLocaleString('id-ID')} dari ${totalCount.toLocaleString('id-ID')} obat yang belum di-SO pada tanggal ${dispDate}. Tetap selesaikan SO dan sesuaikan stok sekarang?`,
      () => finalizeStockOpnameSession()
    );
    return;
  }

  requestConfirmAction(
    'Selesaikan Stock Opname',
    `Semua ${totalCount.toLocaleString('id-ID')} obat telah di-SO untuk tanggal ${dispDate}. Simpan hasil Stock Opname, sesuaikan stok sistem, dan buka kembali kunci tanggal?`,
    () => finalizeStockOpnameSession()
  );
}

function finalizeStockOpnameSession() {
  if (!isSoSessionActive()) return;
  const { checkedCount: preCheckedCount } = getSoProgressCounts();
  if (preCheckedCount < 1) {
    showToast('Minimal 1 obat harus dihitung/ditandai SO terlebih dahulu sebelum menyelesaikan sesi.', 'error');
    return;
  }
  if (_soDraftSaveTimer) {
    clearTimeout(_soDraftSaveTimer);
    _soDraftSaveTimer = null;
  }

  const date = getLockedOrSelectedSoDate();
  const pastMap = getCachedPastDateStockMap(date);
  let adjustedCount = 0;
  let checkedTotal = 0;

  state.medicines.forEach(med => {
    const draft = soDraftMap[med.id];
    if (!draft) return;
    const isChecked = Boolean(draft.checked || draft.userEdited || draft.adjusted);
    if (!isChecked) return;
    checkedTotal += 1;

    const sysStock = Number(med.stock) || 0;
    const physStock = Math.max(0, parseInt(draft.physicalStock, 10) || 0);
    const variance = physStock - sysStock;

    if (!draft.adjusted) {
      const soRefId = 'SO-' + date.replace(/-/g, '') + '-' + String(state.stockOpnames.length + 1).padStart(2, '0');
      const soNoteText = draft.notes
        ? `Hasil SO (${draft.notes})`
        : (variance === 0 ? 'Hasil SO (Stok Sesuai)' : `Hasil SO (${variance > 0 ? '+' + variance : variance})`);
      applySoBatchAdjustment(med, physStock, soRefId, soNoteText, date);
      recordSoHistory(med, sysStock, physStock, draft.notes, date);
      adjustedCount += 1;
    }
  });

  // Reset session so tanggal SO kembali tidak terkunci untuk sesi berikutnya
  state.liveSoSession = {
    started: false,
    startedAt: '',
    date,
    items: {}
  };
  soDraftMap = state.liveSoSession.items;
  _soPastMapCache = { date: '', movLen: -1, medLen: -1, map: null };

  saveState();
  refreshAllViews();
  if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
  const dispDate = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(date) : date;
  showToast(`SO tanggal ${dispDate} selesai (${checkedTotal} obat diperiksa, ${adjustedCount} dicatat/disesuaikan). Kunci tanggal dibuka.`);
}

function cancelStockOpnameSession() {
  if (!isSoSessionActive()) return;
  const date = getLockedOrSelectedSoDate();
  const dispDate = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(date) : date;
  requestConfirmAction(
    'Batalkan Sesi Stock Opname',
    `Batalkan sesi Stock Opname tanggal ${dispDate}? Draft hitungan fisik yang belum difinalisasi akan dihapus dan kunci tanggal akan dibuka tanpa mengubah stok.`,
    () => {
      if (_soDraftSaveTimer) {
        clearTimeout(_soDraftSaveTimer);
        _soDraftSaveTimer = null;
      }
      state.liveSoSession = { started: false, startedAt: '', date, items: {} };
      soDraftMap = state.liveSoSession.items;
      _soPastMapCache = { date: '', movLen: -1, medLen: -1, map: null };
      saveState();
      renderStockOpnameTable();
      if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
      showToast(`Sesi SO tanggal ${dispDate} dibatalkan. Kunci tanggal dibuka.`);
    },
    'danger'
  );
}

function printStockOpnameWorksheet() {
  const activeSoDate = getLockedOrSelectedSoDate();
  const dispDate = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(activeSoDate) : activeSoDate;
  const q = (document.getElementById('so-search-input')?.value || '').toLowerCase().trim();
  const meds = (Array.isArray(state.medicines) ? state.medicines : []).filter(m =>
    !q || String(m.name || '').toLowerCase().includes(q) || String(m.sku || '').toLowerCase().includes(q)
  );
  const pastMap = getCachedPastDateStockMap(activeSoDate);
  const storeName = escapeHtml(state?.settings?.storeName || 'POS Apotek Kasirku');
  const storeAddr = escapeHtml(state?.settings?.storeAddress || '');
  const apaName = escapeHtml(state?.settings?.apotekerName || 'Apoteker Penanggung Jawab');

  const rowsHtml = meds.map((m, idx) => {
    const sysStock = getSoSystemStockForDate(m, activeSoDate, pastMap);
    const bg = (idx & 1) === 1 ? '#f8fafc' : '#ffffff';
    return `<tr style="background:${bg};">
      <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:center;">${idx + 1}</td>
      <td style="border:1px solid #cbd5e1;padding:5px 7px;font-family:monospace;">${escapeHtml(m.sku || '')}</td>
      <td style="border:1px solid #cbd5e1;padding:5px 7px;font-weight:600;">${escapeHtml(m.name || '')}</td>
      <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:center;">${escapeHtml(m.unit || 'Strip')}</td>
      <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:right;">${sysStock.toLocaleString('id-ID')}</td>
      <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:right;"></td>
      <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:right;"></td>
      <td style="border:1px solid #cbd5e1;padding:5px 7px;"></td>
    </tr>`;
  }).join('');

  const html = `
    <div style="font-family:'Segoe UI',Arial,sans-serif;color:#0f172a;font-size:11.5px;padding:4px;">
      <div style="border-bottom:2px solid #0f766e;padding-bottom:8px;margin-bottom:12px;">
        <div style="font-size:16px;font-weight:800;color:#0f766e;">LEMBAR KERJA STOCK OPNAME OBAT</div>
        <div style="font-size:11px;color:#475569;margin-top:2px;">${storeName}${storeAddr ? ' — ' + storeAddr : ''} | Tanggal SO: <b>${escapeHtml(dispDate)}</b> | Total Item: <b>${meds.length.toLocaleString('id-ID')}</b></div>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:10.5px;">
        <thead>
          <tr>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 7px;width:36px;text-align:center;">No</th>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 7px;width:90px;text-align:left;">SKU</th>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 7px;text-align:left;">Nama Obat</th>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 7px;width:65px;text-align:center;">Satuan</th>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 7px;width:72px;text-align:right;">Stok Sist.</th>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 7px;width:78px;text-align:right;">Hitung Fisik</th>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 7px;width:70px;text-align:right;">Selisih</th>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 7px;width:140px;text-align:left;">Catatan</th>
          </tr>
        </thead>
        <tbody>${rowsHtml || '<tr><td colspan="8" style="border:1px solid #cbd5e1;padding:12px;text-align:center;color:#64748b;">Tidak ada data obat</td></tr>'}</tbody>
      </table>
      <div style="margin-top:26px;display:flex;justify-content:space-between;font-size:11px;color:#334155;">
        <div style="width:42%;text-align:center;">Petugas Pelaksana SO,<br><br><br><br>( _______________________ )</div>
        <div style="width:42%;text-align:center;">Apoteker Penanggung Jawab,<br><br><br><br><b>${apaName}</b></div>
      </div>
    </div>
  `;

  if (typeof openStyledPrintSheet === 'function') {
    openStyledPrintSheet(html, `Form_Stock_Opname_${activeSoDate}`, 'portrait');
  } else if (typeof triggerFastBrowserPrint === 'function') {
    triggerFastBrowserPrint(html);
  }
}

function getGroupedSoHistoryDates() {
  const list = Array.isArray(state.stockOpnames) ? state.stockOpnames : [];
  const map = new Map();
  list.forEach(s => {
    if (!s) return;
    const d = String(s.date || '').slice(0, 10);
    if (!d) return;
    if (!map.has(d)) {
      map.set(d, { date: d, items: [], itemCount: 0, diffCount: 0, plusValue: 0, minusValue: 0, netValue: 0 });
    }
    const g = map.get(d);
    const v = Number(s.variance) || 0;
    const imp = Number(s.valueImpact);
    const effImp = Number.isFinite(imp) ? imp : (v * (Number(s.buyPrice) || 0));
    g.items.push(s);
    g.itemCount += 1;
    if (v !== 0) g.diffCount += 1;
    if (effImp > 0) g.plusValue += effImp;
    if (effImp < 0) g.minusValue += effImp;
    g.netValue = g.plusValue + g.minusValue;
  });
  return [...map.values()].sort((a, b) => b.date.localeCompare(a.date));
}

function openSoBeritaAcaraHistoryModal() {
  const modal = document.getElementById('so-ba-history-modal');
  if (!modal) {
    printStockOpnameBeritaAcara();
    return;
  }
  const sEl = document.getElementById('so-ba-history-search');
  if (sEl) sEl.value = '';
  renderSoBeritaAcaraHistoryList();
  modal.classList.remove('hidden');
}

function closeSoBeritaAcaraHistoryModal() {
  const modal = document.getElementById('so-ba-history-modal');
  if (modal) modal.classList.add('hidden');
}

function renderSoBeritaAcaraHistoryList() {
  const tbody = document.getElementById('so-ba-history-tbody');
  const countEl = document.getElementById('so-ba-history-count');
  if (!tbody) return;
  const q = String(document.getElementById('so-ba-history-search')?.value || '').toLowerCase().trim();
  const groups = getGroupedSoHistoryDates().filter(g => {
    if (!q) return true;
    const disp = (typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(g.date) : g.date).toLowerCase();
    return g.date.toLowerCase().includes(q) || disp.includes(q);
  });
  if (countEl) countEl.textContent = `${groups.length.toLocaleString('id-ID')} tanggal SO`;
  if (!groups.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="py-8 text-center text-xs text-slate-400">Belum ada riwayat Stock Opname yang selesai. Selesaikan sesi SO terlebih dahulu untuk mencetak Berita Acara.</td></tr>`;
    return;
  }
  tbody.innerHTML = groups.map(g => {
    const dispDate = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(g.date) : g.date;
    const netCls = g.netValue > 0 ? 'text-emerald-600' : (g.netValue < 0 ? 'text-rose-600' : 'text-slate-600 dark:text-slate-300');
    const safeDate = escapeHtml(g.date);
    return `
      <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
        <td class="py-2.5 px-2 text-center font-bold tabular-nums whitespace-nowrap">${escapeHtml(dispDate)}</td>
        <td class="py-2.5 px-2 text-center tabular-nums">${g.itemCount.toLocaleString('id-ID')}</td>
        <td class="py-2.5 px-2 text-center tabular-nums font-semibold ${g.diffCount > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-slate-500'}">${g.diffCount.toLocaleString('id-ID')}</td>
        <td class="py-2.5 px-2 text-right tabular-nums text-emerald-700 dark:text-emerald-400 font-semibold">${formatRupiah(g.plusValue)}</td>
        <td class="py-2.5 px-2 text-right tabular-nums text-rose-600 dark:text-rose-400 font-semibold">${formatRupiah(g.minusValue)}</td>
        <td class="py-2.5 px-2 text-right tabular-nums font-extrabold ${netCls}">${formatRupiah(g.netValue)}</td>
        <td class="py-2.5 px-2 text-center whitespace-nowrap">
          <div class="inline-flex items-center gap-1.5">
            <button type="button" onclick="printStockOpnameBeritaAcara('${safeDate}')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-brand-600 hover:bg-brand-700 text-white">Cetak Berita Acara</button>
            ${typeof exportSoDetailToPdf === 'function' ? `<button type="button" onclick="exportSoDetailToPdf('${safeDate}')" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200">Rincian PDF</button>` : ''}
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function printStockOpnameBeritaAcara(targetDate = '') {
  const groups = getGroupedSoHistoryDates();
  if (!groups.length) {
    showToast('Belum ada riwayat Stock Opname yang selesai untuk dicetak sebagai Berita Acara.', 'error');
    return;
  }
  const cleanTarget = String(targetDate || '').slice(0, 10);
  const selectedGroup = cleanTarget
    ? groups.find(g => g.date === cleanTarget)
    : groups[0];
  if (!selectedGroup) {
    const dispMissing = (typeof formatDateDDMMYYYY === 'function' && cleanTarget) ? formatDateDDMMYYYY(cleanTarget) : cleanTarget;
    showToast(`Tidak ditemukan riwayat Stock Opname selesai untuk tanggal ${dispMissing}.`, 'error');
    return;
  }

  const activeSoDate = selectedGroup.date;
  const dispDate = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(activeSoDate) : activeSoDate;
  const storeName = escapeHtml(state?.settings?.storeName || 'POS Apotek Kasirku');
  const apaName = escapeHtml(state?.settings?.apotekerName || 'Apoteker Penanggung Jawab');
  const siaNo = escapeHtml(state?.settings?.siaNumber || '-');

  const plusValue = selectedGroup.plusValue;
  const minusValue = selectedGroup.minusValue;
  const netValue = selectedGroup.netValue;
  const checkedCount = selectedGroup.itemCount;
  const diffRows = [];

  selectedGroup.items.forEach(s => {
    const sysStock = Number(s.systemStock) || 0;
    const physStock = Number(s.physicalStock) || 0;
    const variance = Number(s.variance) || 0;
    const rawImp = Number(s.valueImpact);
    const impact = Number.isFinite(rawImp) ? rawImp : (variance * (Number(s.buyPrice) || 0));
    const noteStr = String(s.notes || '').trim();
    const hasCustomNote = noteStr !== '' && noteStr.toLowerCase() !== 'sesuai';
    if (variance !== 0 || hasCustomNote) {
      const bg = (diffRows.length & 1) === 1 ? '#f8fafc' : '#ffffff';
      diffRows.push(`<tr style="background:${bg};">
        <td style="border:1px solid #cbd5e1;padding:5px 7px;font-family:monospace;">${escapeHtml(s.sku || '')}</td>
        <td style="border:1px solid #cbd5e1;padding:5px 7px;font-weight:600;">${escapeHtml(s.medicineName || '')}</td>
        <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:right;">${sysStock.toLocaleString('id-ID')}</td>
        <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:right;">${physStock.toLocaleString('id-ID')}</td>
        <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:right;font-weight:700;">${variance > 0 ? '+' + variance : variance}</td>
        <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:right;">${formatRupiah(impact)}</td>
        <td style="border:1px solid #cbd5e1;padding:5px 7px;">${escapeHtml(noteStr)}</td>
      </tr>`);
    }
  });

  const html = `
    <div style="font-family:'Segoe UI',Arial,sans-serif;color:#0f172a;font-size:11.5px;padding:4px;">
      <div style="border-bottom:2px solid #0f766e;padding-bottom:8px;margin-bottom:12px;text-align:center;">
        <div style="font-size:16px;font-weight:800;color:#0f766e;">BERITA ACARA HASIL STOCK OPNAME</div>
        <div style="font-size:11px;color:#475569;margin-top:3px;">Sarana: <b>${storeName}</b> (SIA: ${siaNo}) | Tanggal SO: <b>${escapeHtml(dispDate)}</b> | Total Obat Dicatat: <b>${checkedCount.toLocaleString('id-ID')}</b> | Item Berselisih: <b>${selectedGroup.diffCount.toLocaleString('id-ID')}</b></div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:14px;">
        <div style="border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px;background:#f8fafc;">
          <div style="font-size:10px;color:#64748b;font-weight:700;text-transform:uppercase;">Selisih Lebih (HPP)</div>
          <div style="font-size:14px;font-weight:800;color:#0f766e;margin-top:2px;">${formatRupiah(plusValue)}</div>
        </div>
        <div style="border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px;background:#f8fafc;">
          <div style="font-size:10px;color:#64748b;font-weight:700;text-transform:uppercase;">Selisih Kurang (HPP)</div>
          <div style="font-size:14px;font-weight:800;color:#be123c;margin-top:2px;">${formatRupiah(minusValue)}</div>
        </div>
        <div style="border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px;background:#f8fafc;">
          <div style="font-size:10px;color:#64748b;font-weight:700;text-transform:uppercase;">Selisih Neto (HPP)</div>
          <div style="font-size:14px;font-weight:800;color:#0f172a;margin-top:2px;">${formatRupiah(netValue)}</div>
        </div>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:10.5px;">
        <thead>
          <tr>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 7px;width:85px;text-align:left;">SKU</th>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 7px;text-align:left;">Obat Dengan Selisih / Catatan</th>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 7px;width:65px;text-align:right;">Sistem</th>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 7px;width:65px;text-align:right;">Fisik</th>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 7px;width:65px;text-align:right;">Selisih</th>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 7px;width:105px;text-align:right;">Nilai HPP</th>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 7px;width:140px;text-align:left;">Catatan</th>
          </tr>
        </thead>
        <tbody>${diffRows.join('') || '<tr><td colspan="7" style="border:1px solid #cbd5e1;padding:12px;text-align:center;color:#64748b;">Seluruh stok fisik sesuai dengan stok sistem (selisih 0).</td></tr>'}</tbody>
      </table>
      <div style="margin-top:26px;display:flex;justify-content:space-between;font-size:11px;color:#334155;">
        <div style="width:42%;text-align:center;">Petugas Pelaksana SO,<br><br><br><br>( _______________________ )</div>
        <div style="width:42%;text-align:center;">Apoteker Penanggung Jawab,<br><br><br><br><b>${apaName}</b></div>
      </div>
    </div>
  `;

  if (typeof openStyledPrintSheet === 'function') {
    openStyledPrintSheet(html, `Berita_Acara_SO_${activeSoDate}`, 'portrait');
  } else if (typeof triggerFastBrowserPrint === 'function') {
    triggerFastBrowserPrint(html);
  }
}

function applySingleSoVariance(medId) {
  markSingleSoChecked(medId);
}

function applyAllSoVariances() {
  handleFinishStockOpnameClick();
}

/**
 * =========================================================================
 * REKAP PER TANGGAL (PENJUALAN, PENERIMAAN, SO) + RINCIAN, EDIT & HAPUS
 * =========================================================================
 */
function setActiveRecapTab(tab) {
  activeRecapTab = (tab === 'receiving' || tab === 'so') ? tab : 'sales';
  renderRecapsView();
}


/**
 * =========================================================================
 * UNIVERSAL dd/mm/yyyy DATE INPUT & FILTER CONTROLLER (ALL MENUS)
 * =========================================================================
 */
function formatDigitsToDdmm(rawVal) {
  const digits = String(rawVal || '').replace(/\D/g, '').slice(0, 8);
  if (digits.length > 4) {
    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
  }
  if (digits.length > 2) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return digits;
}

function syncDdmmDisplayFromPicker(inpId) {
  const picker = document.getElementById(inpId);
  const disp = document.getElementById(`${inpId}-display`);
  if (!picker || !disp) return;
  const nextVal = picker.value ? isoToDDMMYYYY(picker.value) : '';
  if (disp.value !== nextVal) disp.value = nextVal;
}

function openUniversalDatePicker(inpId) {
  const picker = document.getElementById(inpId);
  if (!picker) return;
  if (typeof picker.showPicker === 'function') {
    try { picker.showPicker(); return; } catch (_) {}
  }
  picker.click();
}

function runDdmmCallback(dispEl) {
  if (!dispEl) return;
  const cb = dispEl.getAttribute('data-onchg') || '';
  if (!cb) return;
  try {
    new Function(cb)();
  } catch (_) {}
}

function handleUniversalDdmmInput(inpId) {
  if (inpId === 'so-date-input' && typeof isSoSessionActive === 'function' && isSoSessionActive()) {
    const disp = document.getElementById('so-date-input-display');
    const pk = document.getElementById('so-date-input');
    if (disp && pk && pk.value && typeof formatDateDDMMYYYY === 'function') {
      disp.value = formatDateDDMMYYYY(pk.value);
    }
    return;
  }
  const picker = document.getElementById(inpId);
  const disp = document.getElementById(`${inpId}-display`);
  if (!disp) return;
  const formatted = formatDigitsToDdmm(disp.value);
  if (disp.value !== formatted) disp.value = formatted;

  if (!formatted) {
    if (picker && picker.value !== '') {
      picker.value = '';
      runDdmmCallback(disp);
    }
    return;
  }
  if (formatted.length === 10) {
    const iso = ddmmyyyyToISO(formatted);
    if (iso && picker) {
      if (picker.value !== iso) {
        picker.value = iso;
        runDdmmCallback(disp);
      }
    }
  }
}

function handleUniversalDdmmBlur(inpId) {
  if (inpId === 'so-date-input' && typeof isSoSessionActive === 'function' && isSoSessionActive()) {
    const disp = document.getElementById('so-date-input-display');
    const pk = document.getElementById('so-date-input');
    if (disp && pk && pk.value && typeof formatDateDDMMYYYY === 'function') {
      disp.value = formatDateDDMMYYYY(pk.value);
    }
    return;
  }
  const picker = document.getElementById(inpId);
  const disp = document.getElementById(`${inpId}-display`);
  if (!disp) return;
  const txt = disp.value.trim();
  if (!txt) {
    if (picker) picker.value = '';
    return;
  }
  const iso = ddmmyyyyToISO(txt);
  if (iso) {
    if (picker && picker.value !== iso) {
      picker.value = iso;
      runDdmmCallback(disp);
    }
  } else if (picker && picker.value) {
    disp.value = isoToDDMMYYYY(picker.value);
  } else {
    disp.value = '';
  }
}

function openAdjacentDatePicker(btnEl) {
  const wrap = btnEl ? btnEl.closest('span') : null;
  const picker = wrap ? wrap.querySelector('input[type="date"]') : null;
  if (!picker) return;
  if (typeof picker.showPicker === 'function') {
    try { picker.showPicker(); return; } catch (_) {}
  }
  picker.click();
}

function onInlineDdmmInput(dispEl) {
  if (!dispEl) return;
  const formatted = formatDigitsToDdmm(dispEl.value);
  if (dispEl.value !== formatted) dispEl.value = formatted;
  const wrap = dispEl.closest('span');
  const picker = wrap ? wrap.querySelector('input[type="date"]') : null;
  if (!formatted) {
    if (picker) picker.value = '';
    return;
  }
  if (formatted.length === 10) {
    const iso = ddmmyyyyToISO(formatted);
    if (iso && picker) {
      picker.value = iso;
      picker.dispatchEvent(new Event('change', { bubbles: true }));
      const cb = dispEl.getAttribute('data-onchg') || '';
      if (cb) { try { new Function(cb)(); } catch (_) {} }
    }
  }
}

function onInlineDdmmChange(dispEl) {
  if (!dispEl) return;
  const wrap = dispEl.closest('span');
  const picker = wrap ? wrap.querySelector('input[type="date"]') : null;
  const txt = dispEl.value.trim();
  if (!txt) {
    if (picker) picker.value = '';
    return;
  }
  const iso = ddmmyyyyToISO(txt);
  if (iso && picker) {
    picker.value = iso;
    picker.dispatchEvent(new Event('change', { bubbles: true }));
  } else if (picker && picker.value) {
    dispEl.value = isoToDDMMYYYY(picker.value);
  }
}

function syncAllDdmmDisplays() {
  document.querySelectorAll('input[data-ddmm-target]').forEach(disp => {
    const targetId = disp.getAttribute('data-ddmm-target');
    const picker = targetId ? document.getElementById(targetId) : null;
    if (picker) {
      const nextVal = picker.value ? isoToDDMMYYYY(picker.value) : '';
      if (disp.value !== nextVal) disp.value = nextVal;
    }
  });
  document.querySelectorAll('input[data-ddmm-inline="1"]').forEach(disp => {
    const initIso = disp.getAttribute('data-init-iso');
    const wrap = disp.closest('span');
    const picker = wrap ? wrap.querySelector('input[type="date"]') : null;
    if (initIso && picker && !picker.value) {
      picker.value = initIso;
    }
    disp.removeAttribute('data-init-iso');
    if (picker) {
      const nextVal = picker.value ? isoToDDMMYYYY(picker.value) : '';
      if (disp.value !== nextVal) disp.value = nextVal;
    }
  });
}

(function installDateInputValueHook() {
  try {
    const desc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    if (!desc || !desc.set || !desc.get) return;
    Object.defineProperty(HTMLInputElement.prototype, 'value', {
      get: function () {
        return desc.get.call(this);
      },
      set: function (v) {
        desc.set.call(this, v);
        if (this.type === 'date' && this.id) {
          syncDdmmDisplayFromPicker(this.id);
        }
      },
      configurable: true,
      enumerable: true
    });
  } catch (_) {}
})();

document.addEventListener('DOMContentLoaded', () => {
  syncAllDdmmDisplays();
  setTimeout(syncAllDdmmDisplays, 120);
  try {
    const obs = new MutationObserver(() => syncAllDdmmDisplays());
    obs.observe(document.body, { childList: true, subtree: true });
  } catch (_) {}
});

function isoToDDMMYYYY(isoStr) {
  const m = String(isoStr || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return '';
  return `${m[3]}/${m[2]}/${m[1]}`;
}

function ddmmyyyyToISO(dispStr) {
  const m = String(dispStr || '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return '';
  const dd = Number(m[1]), mm = Number(m[2]), yyyy = Number(m[3]);
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return '';
  const dt = new Date(yyyy, mm - 1, dd);
  if (dt.getFullYear() !== yyyy || dt.getMonth() !== mm - 1 || dt.getDate() !== dd) return '';
  return `${m[3]}-${m[2]}-${m[1]}`;
}

function openRecapNativeDatePicker(which) {
  const picker = document.getElementById(which === 'to' ? 'recap-date-to' : 'recap-date-from');
  if (!picker) return;
  if (typeof picker.showPicker === 'function') {
    try { picker.showPicker(); return; } catch (_) {}
  }
  picker.click();
}

function syncRecapDateFromPicker(which) {
  const isTo = which === 'to';
  const picker = document.getElementById(isTo ? 'recap-date-to' : 'recap-date-from');
  const disp = document.getElementById(isTo ? 'recap-date-to-display' : 'recap-date-from-display');
  if (disp && picker) {
    disp.value = picker.value ? isoToDDMMYYYY(picker.value) : '';
  }
  renderRecapsView();
}

function handleRecapDateDisplayInput(which) {
  const isTo = which === 'to';
  const picker = document.getElementById(isTo ? 'recap-date-to' : 'recap-date-from');
  const disp = document.getElementById(isTo ? 'recap-date-to-display' : 'recap-date-from-display');
  if (!disp) return;
  let digits = disp.value.replace(/\D/g, '').slice(0, 8);
  let formatted = '';
  if (digits.length > 4) {
    formatted = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
  } else if (digits.length > 2) {
    formatted = `${digits.slice(0, 2)}/${digits.slice(2)}`;
  } else {
    formatted = digits;
  }
  if (disp.value !== formatted) disp.value = formatted;

  if (!formatted) {
    if (picker && picker.value !== '') {
      picker.value = '';
    }
    renderRecapsView();
    return;
  }
  if (formatted.length < 10) {
    if (picker && picker.value !== '') {
      picker.value = '';
      renderRecapsView();
    }
    return;
  }
  const iso = ddmmyyyyToISO(formatted);
  if (iso) {
    if (picker && picker.value !== iso) {
      picker.value = iso;
    }
    renderRecapsView();
  }
}

function resetRecapDateFilter() {
  const f = document.getElementById('recap-date-from');
  const t = document.getElementById('recap-date-to');
  const fd = document.getElementById('recap-date-from-display');
  const td = document.getElementById('recap-date-to-display');
  if (f) f.value = '';
  if (t) t.value = '';
  if (fd) fd.value = '';
  if (td) td.value = '';
  renderRecapsView();
}

function isDateInRange(dateStr, fromStr, toStr) {
  if (!dateStr) return false;
  if (fromStr && dateStr < fromStr) return false;
  if (toStr && dateStr > toStr) return false;
  return true;
}

const MAX_EXPORT_RANGE_DAYS = 366;

function showExportRangeWarning(message) {
  showToast(message, 'error');
  const titleEl = document.getElementById('action-confirm-title');
  const msgEl = document.getElementById('action-confirm-message');
  const okBtn = document.getElementById('action-confirm-ok');
  const modalEl = document.getElementById('action-confirm-modal');
  if (titleEl && msgEl && okBtn && modalEl) {
    pendingConfirmCallback = null;
    titleEl.textContent = 'Batas Rentang Ekspor Maksimal 1 Tahun';
    msgEl.textContent = message;
    okBtn.className = 'flex-1 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white';
    modalEl.classList.remove('hidden');
    setTimeout(() => { try { okBtn.focus(); } catch (_) {} }, 15);
  }
}

function validateExportDateRange(fromStr, toStr, contextLabel = 'ekspor data', options = {}) {
  const f = String(fromStr || '').trim().slice(0, 10);
  const t = String(toStr || '').trim().slice(0, 10);
  const yearOnly = String(options.yearFilter || '').trim();

  // If year filter is chosen and explicit from/to are blank, a single calendar year (max 366 days) is valid
  if (!f && !t && /^\d{4}$/.test(yearOnly)) {
    return true;
  }

  if (!f || !t) {
    showExportRangeWarning(
      `Untuk ${contextLabel}, isi Tanggal Awal dan Tanggal Akhir terlebih dahulu dengan rentang maksimal 1 tahun (366 hari).`
    );
    return false;
  }

  const dFrom = new Date(f + 'T00:00:00');
  const dTo = new Date(t + 'T00:00:00');
  if (Number.isNaN(dFrom.getTime()) || Number.isNaN(dTo.getTime())) {
    showExportRangeWarning(`Format tanggal untuk ${contextLabel} tidak valid.`);
    return false;
  }

  if (dTo < dFrom) {
    showExportRangeWarning(`Tanggal Akhir tidak boleh lebih awal dari Tanggal Awal pada ${contextLabel}.`);
    return false;
  }

  const diffDays = Math.floor((dTo.getTime() - dFrom.getTime()) / 86400000) + 1;
  if (diffDays > MAX_EXPORT_RANGE_DAYS) {
    showExportRangeWarning(
      `Rentang tanggal ${contextLabel} adalah ${diffDays.toLocaleString('id-ID')} hari (melebihi batas maksimal 1 tahun / ${MAX_EXPORT_RANGE_DAYS} hari). Silakan persempit periode tanggal sebelum mengekspor.`
    );
    return false;
  }
  return true;
}

function closeRecapDetailModal() {
  document.getElementById('recap-detail-modal').classList.add('hidden');
}

function openRecapDetailModal(kind, idOrDate) {
  const titleEl = document.getElementById('recap-detail-title');
  const subEl = document.getElementById('recap-detail-subtitle');
  const bodyEl = document.getElementById('recap-detail-body');

  if (kind === 'sale') {
    const trx = state.transactions.find(t => t.id === idOrDate);
    if (!trx) return;
    titleEl.textContent = `Rincian Penjualan • ${trx.id}`;
    subEl.textContent = `${formatReceiptDateTime(trx)} • Pelanggan: ${trx.customer || 'Umum'} • Metode: ${trx.paymentMethod || 'Tunai'}`;
    const rowsHtml = (trx.items || []).map((it, idx) => `
      <tr>
        <td class="py-2 px-3 text-xs text-center">${idx + 1}</td>
        <td class="py-2 px-3 font-mono text-xs text-center">${escapeHtml(it.sku || '-')}</td>
        <td class="py-2 px-3 font-semibold text-left col-med-name">${escapeHtml(it.name)}</td>
        <td class="py-2 px-3 tabular-nums text-center">${Number(it.qty) || 0}</td>
        <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(it.sellPrice)}</td>
        <td class="py-2 px-3 tabular-nums font-bold text-center">${formatRupiah((Number(it.qty) || 0) * (Number(it.sellPrice) || 0))}</td>
      </tr>
    `).join('');

    bodyEl.innerHTML = `
      <div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500">
              <th class="py-2 px-3 text-center">No</th>
              <th class="py-2 px-3 text-center">SKU</th>
              <th class="py-2 px-3 text-left col-med-name">Obat</th>
              <th class="py-2 px-3 text-center">Qty</th>
              <th class="py-2 px-3 text-center">Harga</th>
              <th class="py-2 px-3 text-center">Subtotal</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800 text-xs">${rowsHtml}</tbody>
        </table>
      </div>
      <div class="flex flex-wrap justify-between items-center gap-2 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl text-xs">
        <span>Diskon: <strong class="tabular-nums">${formatRupiah(trx.discount || 0)}</strong> • Bayar: <strong class="tabular-nums">${formatRupiah(trx.cashReceived || trx.total || 0)}</strong> • Kembali: <strong class="tabular-nums">${formatRupiah(trx.change || 0)}</strong></span>
        <span class="text-sm font-extrabold text-brand-600 tabular-nums">Total: ${formatRupiah(trx.total || 0)}</span>
      </div>
    `;
  } else if (kind === 'receiving') {
    const rcv = state.receivings.find(r => r.id === idOrDate);
    if (!rcv) return;
    titleEl.textContent = `Rincian Penerimaan • ${rcv.id}`;
    subEl.textContent = `Tanggal: ${formatDateDDMMYYYY(rcv.date)} • Faktur: ${rcv.invoiceNo || '-'} • PBF: ${rcv.supplier || '-'}`;

    if (Array.isArray(rcv.items) && rcv.items.length) {
      const linkedSp = (rcv.spId && rcv.spId !== '__MANUAL__')
        ? (state.purchaseOrders || []).find(o => String(o.id) === String(rcv.spId))
        : null;
      const rowsHtml = rcv.items.map((it, idx) => {
        const medRef = (state.medicines || []).find(m => m.id === it.medicineId);
        const editMeta = typeof getReceivingItemUnitMeta === 'function'
          ? getReceivingItemUnitMeta(it, medRef)
          : null;
        const dispInfo = typeof resolveReceivingItemDisplayInfo === 'function'
          ? resolveReceivingItemDisplayInfo(it, medRef, null)
          : null;
        const unitSummary = editMeta
          ? (editMeta.isPurchaseUnit && editMeta.displayUnit.toLowerCase() !== editMeta.sellUnit.toLowerCase() && editMeta.factor > 1
              ? `${editMeta.qtyInDisplayUnit.toLocaleString('id-ID')} ${editMeta.displayUnit} (${editMeta.qtyBase.toLocaleString('id-ID')} ${editMeta.sellUnit})`
              : `${editMeta.qtyInDisplayUnit.toLocaleString('id-ID')} ${editMeta.displayUnit}`)
          : (typeof formatReceivingItemUnitSummary === 'function'
              ? formatReceivingItemUnitSummary(it, medRef, null)
              : `${Number(it.qtyReceived) || 0} ${escapeHtml(it.sellUnit || medRef?.unit || 'Strip')}`);
        const displayUnitPrice = editMeta ? editMeta.buyInDisplayUnit : (dispInfo ? dispInfo.unitPrice : (Number(it.buyPrice) || 0));
        const lineSubtotal = dispInfo ? dispInfo.subtotal : ((Number(it.qtyReceived) || 0) * (Number(it.buyPrice) || 0));
        return `
        <tr>
          <td class="py-2 px-3 text-xs text-center">${idx + 1}</td>
          <td class="py-2 px-3 font-mono text-xs text-center">${escapeHtml(it.sku || '-')}</td>
          <td class="py-2 px-3 font-semibold text-left col-med-name">${escapeHtml(it.name)}</td>
          <td class="py-2 px-3 text-xs text-center">${escapeHtml(it.batch || '-')}</td>
          <td class="py-2 px-3 text-xs tabular-nums text-center">${escapeHtml(formatDateDDMMYYYY(it.expiryDate))}</td>
          <td class="py-2 px-3 tabular-nums font-bold text-center">${escapeHtml(unitSummary)}</td>
          <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(displayUnitPrice)}</td>
          <td class="py-2 px-3 tabular-nums font-bold text-center">${formatRupiah(lineSubtotal)}</td>
        </tr>
      `;
      }).join('');

      bodyEl.innerHTML = `
        <div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500">
                <th class="py-2 px-3 text-center">No</th>
                <th class="py-2 px-3 text-center">SKU</th>
                <th class="py-2 px-3 text-left col-med-name">Obat</th>
                <th class="py-2 px-3 text-center">Batch</th>
                <th class="py-2 px-3 text-center">ED</th>
                <th class="py-2 px-3 text-center">Qty / Satuan Asal</th>
                <th class="py-2 px-3 text-center">Harga Beli</th>
                <th class="py-2 px-3 text-center">Subtotal</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800 text-xs">${rowsHtml}</tbody>
          </table>
        </div>
      `;
    } else {
      bodyEl.innerHTML = `
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4 text-xs space-y-1.5">
          <p><strong>No. Terima:</strong> ${escapeHtml(rcv.id)}</p>
          <p><strong>No. Faktur:</strong> ${escapeHtml(rcv.invoiceNo || '-')}</p>
          <p><strong>Distributor / PBF:</strong> ${escapeHtml(rcv.supplier || '-')}</p>
          <p><strong>Total Unit:</strong> ${Number(rcv.totalQtyReceived) || 0}</p>
          <p><strong>Total Nilai Beli:</strong> ${formatRupiah(rcv.totalPurchaseValue || 0)}</p>
        </div>
      `;
    }
  } else if (kind === 'so') {
    const list = (state.stockOpnames || []).filter(s =>
      String(s.date || '') === String(idOrDate || '') ||
      formatDateDDMMYYYY(s.date) === String(idOrDate || '')
    );
    const dispDate = list[0]?.date ? formatDateDDMMYYYY(list[0].date) : formatDateDDMMYYYY(idOrDate);
    titleEl.textContent = `Rincian Stock Opname • ${dispDate}`;
    subEl.textContent = `${list.length} catatan opname pada tanggal ini`;
    const rowsHtml = list.map((s, idx) => {
      const v = Number(s.variance) || 0;
      return `
        <tr>
          <td class="py-2 px-3 text-xs text-center">${idx + 1}</td>
          <td class="py-2 px-3 font-mono text-xs text-center">${escapeHtml(s.sku || '-')}</td>
          <td class="py-2 px-3 font-semibold text-left col-med-name">${escapeHtml(s.medicineName)}</td>
          <td class="py-2 px-3 tabular-nums text-center">${Number(s.systemStock) || 0}</td>
          <td class="py-2 px-3 tabular-nums font-bold text-center">${Number(s.physicalStock) || 0}</td>
          <td class="py-2 px-3 text-center tabular-nums font-bold ${v > 0 ? 'text-emerald-600' : v < 0 ? 'text-rose-600' : ''}">${v > 0 ? '+' + v : v}</td>
          <td class="py-2 px-3 text-xs text-center">${escapeHtml(s.notes || '-')}</td>
        </tr>
      `;
    }).join('');

    bodyEl.innerHTML = `
      <div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500">
              <th class="py-2 px-3 text-center">No</th>
              <th class="py-2 px-3 text-center">SKU</th>
              <th class="py-2 px-3 text-left col-med-name">Obat</th>
              <th class="py-2 px-3 text-center">Sistem</th>
              <th class="py-2 px-3 text-center">Fisik</th>
              <th class="py-2 px-3 text-center">Selisih</th>
              <th class="py-2 px-3 text-center">Catatan</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800 text-xs">${rowsHtml}</tbody>
        </table>
      </div>
    `;
  }

  document.getElementById('recap-detail-modal').classList.remove('hidden');
}

function openEditSaleModal(trxId) {
  const trx = state.transactions.find(t => t.id === trxId);
  if (!trx) return;

  document.getElementById('edit-sale-id').value = trx.id;
  document.getElementById('edit-sale-date').value = trx.date || getTodayISO();
  document.getElementById('edit-sale-customer').value = trx.customer || 'Umum';
  document.getElementById('edit-sale-method').value = trx.paymentMethod || 'Tunai';
  document.getElementById('edit-sale-discount').value = Number(trx.discount) || 0;
  document.getElementById('edit-sale-cash').value = Number(trx.cashReceived) || Number(trx.total) || 0;

  const itemsTbody = document.getElementById('edit-sale-items-tbody');
  itemsTbody.innerHTML = (trx.items || []).map((it, idx) => {
    const qty = Number(it.qty) || 0;
    const price = Number(it.sellPrice) || 0;
    return `
      <tr>
        <td class="py-2 px-3 font-semibold text-left col-med-name">${escapeHtml(it.name)}</td>
        <td class="py-2 px-3 text-center">
          <input type="number" min="0" data-sale-idx="${idx}" data-sale-price="${price}" value="${qty}" oninput="recalcEditSaleSummary()"
            class="edit-sale-qty-input w-20 text-right rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-bold tabular-nums" />
        </td>
        <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(price)}</td>
        <td id="edit-sale-sub-${idx}" class="py-2 px-3 tabular-nums font-bold text-center">${formatRupiah(qty * price)}</td>
      </tr>
    `;
  }).join('');

  recalcEditSaleSummary();
  document.getElementById('recap-edit-sale-modal').classList.remove('hidden');
}

function recalcEditSaleSummary() {
  let subtotal = 0;
  document.querySelectorAll('.edit-sale-qty-input').forEach(inp => {
    const idx = inp.getAttribute('data-sale-idx');
    const price = Number(inp.getAttribute('data-sale-price')) || 0;
    const qty = Math.max(0, parseInt(inp.value, 10) || 0);
    const sub = qty * price;
    subtotal += sub;
    const subEl = document.getElementById(`edit-sale-sub-${idx}`);
    if (subEl) subEl.textContent = formatRupiah(sub);
  });
  const disc = Math.max(0, Number(document.getElementById('edit-sale-discount')?.value) || 0);
  const total = Math.max(0, subtotal - disc);
  const prevEl = document.getElementById('edit-sale-total-preview');
  if (prevEl) prevEl.textContent = formatRupiah(total);
}

function closeEditSaleModal() {
  document.getElementById('recap-edit-sale-modal').classList.add('hidden');
}

bindFormWithConfirmation('edit-sale-form', 'Konfirmasi Simpan Perubahan Penjualan', () => 'Simpan perubahan data transaksi penjualan ini?', function (e) {
  e.preventDefault();
  const trxId = document.getElementById('edit-sale-id').value;
  const trx = state.transactions.find(t => t.id === trxId);
  if (!trx) return;

  const qtyInputs = [...document.querySelectorAll('.edit-sale-qty-input')];
  let newSubtotal = 0;
  let newHpp = 0;

  qtyInputs.forEach(inp => {
    const idx = parseInt(inp.getAttribute('data-sale-idx'), 10);
    const newQty = Math.max(0, parseInt(inp.value, 10) || 0);
    const item = trx.items[idx];
    if (!item) return;

    const oldQty = Number(item.qty) || 0;
    const diffSold = newQty - oldQty;
    if (diffSold !== 0 && !item.isServiceFee) {
      const med = state.medicines.find(m => m.id === item.id);
      if (med) {
        med.stock = Math.max(0, (Number(med.stock) || 0) - diffSold);
        logStockMovement(
          med.id,
          trx.id,
          diffSold > 0 ? 'Keluar' : 'Masuk',
          `Edit rekap ${trx.id}`,
          diffSold < 0 ? Math.abs(diffSold) : 0,
          diffSold > 0 ? diffSold : 0,
          med.stock,
          item.batch || med.batch || '',
          item.expiryDate || med.expiryDate || ''
        );
      }
    }

    item.qty = newQty;
    newSubtotal += newQty * (Number(item.sellPrice) || 0);
    newHpp += newQty * (Number(item.buyPrice) || 0);
  });

  const discount = Math.max(0, Number(document.getElementById('edit-sale-discount').value) || 0);
  const total = Math.max(0, newSubtotal - discount);
  const cashReceived = Math.max(0, Number(document.getElementById('edit-sale-cash').value) || total);

  trx.date = document.getElementById('edit-sale-date').value || trx.date;
  trx.customer = (document.getElementById('edit-sale-customer').value || '').trim() || 'Umum';
  trx.paymentMethod = document.getElementById('edit-sale-method').value || 'Tunai';
  trx.discount = discount;
  trx.total = total;
  trx.hppTotal = newHpp;
  trx.cashReceived = cashReceived;
  trx.change = Math.max(0, cashReceived - total);

  saveState();
  closeEditSaleModal();
  refreshAllViews();
  showToast(`Penjualan ${trx.id} diperbarui.`);
});

function deleteSaleRecord(trxId) {
  const idx = state.transactions.findIndex(t => t.id === trxId);
  if (idx === -1) return;
  const trx = state.transactions[idx];

  (trx.items || []).forEach(item => {
    if (item.isServiceFee) return;
    const med = state.medicines.find(m => m.id === item.id);
    const q = Number(item.qty) || 0;
    if (med && q > 0) {
      med.stock = (Number(med.stock) || 0) + q;
      logStockMovement(med.id, trx.id, 'Masuk', `Hapus rekap ${trx.id}`, q, 0, med.stock, item.batch || med.batch || '', item.expiryDate || med.expiryDate || '');
    }
  });

  state.transactions.splice(idx, 1);
  saveState();
  refreshAllViews();
  showToast(`Penjualan ${trxId} dihapus.`);
}

function syncPurchaseOrderFromReceivings(spId) {
  if (!spId || spId === '__MANUAL__') return;
  const sp = (state.purchaseOrders || []).find(o => o.id === spId);
  if (!sp) return;

  const linkedReceivings = (state.receivings || []).filter(r => r.spId === spId);
  const totalsByMedId = new Map();
  const totalsByName = new Map();

  linkedReceivings.forEach(r => {
    (r.items || []).forEach(it => {
      const qBase = Number(it.qtyReceived) || 0;
      if (it.medicineId) {
        totalsByMedId.set(it.medicineId, (totalsByMedId.get(it.medicineId) || 0) + qBase);
      }
      const nKey = String(it.name || '').trim().toLowerCase();
      if (nKey) {
        totalsByName.set(nKey, (totalsByName.get(nKey) || 0) + qBase);
      }
    });
  });

  let totalReceivedAll = 0;
  (sp.items || []).forEach(spItem => {
    const med = (state.medicines || []).find(m => m.id === spItem.medicineId);
    const factor = getMedUnitFactor(med);
    const spInPurchase = isSpItemOrderedInPurchaseUnit(spItem, med);
    let sumBaseQty = 0;
    if (spItem.medicineId && totalsByMedId.has(spItem.medicineId)) {
      sumBaseQty = totalsByMedId.get(spItem.medicineId);
    } else {
      const nKey = String(spItem.name || '').trim().toLowerCase();
      sumBaseQty = totalsByName.get(nKey) || 0;
    }
    const sumInSpUnit = spInPurchase && factor > 1 ? +(sumBaseQty / factor).toFixed(2) : sumBaseQty;
    spItem.qtyReceived = Math.max(0, sumInSpUnit);
    totalReceivedAll += spItem.qtyReceived;
  });

  if (totalReceivedAll <= 0) {
    sp.status = 'Menunggu Kedatangan';
  } else {
    const allDone = (sp.items || []).every(i => (Number(i.qtyReceived) || 0) >= (Number(i.qtyOrdered) || 0));
    sp.status = allDone ? 'Selesai Diterima' : 'Diterima Sebagian';
  }
}

function getReceivingItemUnitMeta(it, medRef) {
  const resolver = (typeof resolveReceivingItemDisplayInfo === 'function')
    ? resolveReceivingItemDisplayInfo
    : window.resolveReceivingItemDisplayInfo;
  const info = (typeof resolver === 'function')
    ? resolver(it, medRef, null)
    : {
        conv: Math.max(1, parseInt(it?.unitConversion || medRef?.unitConversion, 10) || 1),
        sellUnit: String(it?.sellUnit || medRef?.unit || 'Strip').trim() || 'Strip',
        displayUnit: String(it?.sourceUnit || it?.sellUnit || medRef?.unit || 'Strip').trim() || 'Strip',
        isPurchaseUnit: false,
        qtyBase: Math.max(0, Number(it?.qtyReceived) || 0),
        qtyInDisplayUnit: Math.max(0, Number(it?.sourceQty) || Number(it?.qtyReceived) || 0),
        unitPrice: Math.max(0, Number(it?.rawBuyPrice) || Number(it?.buyPrice) || 0)
      };
  return {
    factor: info.conv,
    sellUnit: info.sellUnit,
    displayUnit: info.displayUnit,
    isPurchaseUnit: info.isPurchaseUnit,
    qtyBase: info.baseQty,
    qtyInDisplayUnit: info.displayQty,
    buyBase: Math.max(0, Number(it?.buyPrice) || 0),
    buyInDisplayUnit: info.unitPrice
  };
}

function openEditRcvModal(rcvId) {
  const detailModal = document.getElementById('recap-detail-modal');
  if (detailModal && !detailModal.classList.contains('hidden')) {
    detailModal.classList.add('hidden');
  }
  const rcv = (state.receivings || []).find(r => String(r.id) === String(rcvId));
  if (!rcv) {
    if (typeof showToast === 'function') showToast('Data penerimaan tidak ditemukan.', 'error');
    return;
  }

  document.getElementById('edit-rcv-id').value = rcv.id;
  const editRcvDateEl = document.getElementById('edit-rcv-date');
  editRcvDateEl.value = rcv.date || getTodayISO();
  const editRcvDateDispEl = document.getElementById('edit-rcv-date-display');
  if (editRcvDateDispEl && typeof formatDateDDMMYYYY === 'function') {
    editRcvDateDispEl.value = formatDateDDMMYYYY(editRcvDateEl.value);
  }
  document.getElementById('edit-rcv-invoice').value = rcv.invoiceNo || '';
  const editRcvSupEl = document.getElementById('edit-rcv-supplier');
  editRcvSupEl.value = rcv.supplier || '-';
  editRcvSupEl.disabled = true;
  const editRcvSpEl = document.getElementById('edit-rcv-spid');
  editRcvSpEl.value = rcv.spId || '-';
  editRcvSpEl.disabled = true;

  const linkedSp = (rcv.spId && rcv.spId !== '__MANUAL__')
    ? (state.purchaseOrders || []).find(o => o.id === rcv.spId)
    : null;
  const hintEl = document.getElementById('edit-rcv-sp-date-hint');
  if (linkedSp && linkedSp.date) {
    editRcvDateEl.min = linkedSp.date;
    if (hintEl) {
      hintEl.textContent = `Tanggal SP: ${formatDateDDMMYYYY(linkedSp.date)} (Tanggal terima tidak boleh lebih awal dari tanggal SP)`;
      hintEl.classList.remove('hidden');
    }
  } else {
    editRcvDateEl.removeAttribute('min');
    if (hintEl) {
      hintEl.textContent = '';
      hintEl.classList.add('hidden');
    }
  }

  const itemsSec = document.getElementById('edit-rcv-items-section');
  const sumFields = document.getElementById('edit-rcv-summary-fields');

  if (Array.isArray(rcv.items) && rcv.items.length) {
    sumFields.classList.add('hidden');
    const rowsHtml = rcv.items.map((it, idx) => {
      const medRef = (state.medicines || []).find(m => m.id === it.medicineId);
      const meta = getReceivingItemUnitMeta(it, medRef);
      const unitDisplay = meta.isPurchaseUnit
        ? `${escapeHtml(meta.displayUnit)} <span class="text-[10px] text-slate-400">(&times;${meta.factor})</span>`
        : escapeHtml(meta.displayUnit);

      let pesanDisplay = '-';
      let sisaDisplay = '-';
      if (linkedSp && Array.isArray(linkedSp.items)) {
        const spItem = linkedSp.items.find(i => i.medicineId === it.medicineId) ||
          linkedSp.items.find(i => String(i.name || '').trim().toLowerCase() === String(it.name || '').trim().toLowerCase());
        if (spItem) {
          const spInPurchase = isSpItemOrderedInPurchaseUnit(spItem, medRef);
          const orderedRaw = Number(spItem.qtyOrdered) || 0;
          const orderedBase = spInPurchase ? orderedRaw * meta.factor : orderedRaw;
          const otherRcvBase = (state.receivings || [])
            .filter(other => other.id !== rcv.id && other.spId === linkedSp.id)
            .reduce((acc, other) => {
              const found = (other.items || []).find(oi =>
                (oi.medicineId && oi.medicineId === it.medicineId) ||
                String(oi.name || '').trim().toLowerCase() === String(it.name || '').trim().toLowerCase()
              );
              return acc + (Number(found?.qtyReceived) || 0);
            }, 0);
          const remBeforeThisBase = Math.max(0, orderedBase - otherRcvBase);
          const orderedInItemUnit = meta.isPurchaseUnit ? +(orderedBase / meta.factor).toFixed(4) : orderedBase;
          const remInItemUnit = meta.isPurchaseUnit ? +(remBeforeThisBase / meta.factor).toFixed(4) : remBeforeThisBase;
          pesanDisplay = `${orderedInItemUnit.toLocaleString('id-ID')}`;
          sisaDisplay = `${remInItemUnit.toLocaleString('id-ID')}`;
        } else {
          pesanDisplay = '0';
          sisaDisplay = '0';
        }
      }

      const initRowSubtotal = (Math.max(0, Number(meta.qtyInDisplayUnit) || 0)) * (Math.max(0, Number(meta.buyInDisplayUnit) || 0));
      return `
      <tr>
        <td class="py-2 px-3 font-semibold text-left col-med-name">${escapeHtml(it.name)}</td>
        <td class="py-2 px-3 tabular-nums text-slate-600 dark:text-slate-300 text-center">${pesanDisplay}</td>
        <td class="py-2 px-3 tabular-nums font-semibold text-amber-700 dark:text-amber-300 text-center">${sisaDisplay}</td>
        <td class="py-2 px-3 text-xs whitespace-nowrap text-center">${unitDisplay}</td>
        <td class="py-2 px-3 text-center">
          <input type="number" min="0" step="1" data-rcv-idx="${idx}" value="${meta.qtyInDisplayUnit}" oninput="refreshEditReceivingTotals(${idx})" onkeyup="refreshEditReceivingTotals(${idx})" onchange="refreshEditReceivingTotals(${idx})"
            class="edit-rcv-qty-input w-20 text-right rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-bold tabular-nums" />
        </td>
        <td class="py-2 px-3 text-center">
          <input type="number" min="0" data-rcv-buy-idx="${idx}" value="${meta.buyInDisplayUnit}" oninput="refreshEditReceivingTotals(${idx})" onkeyup="refreshEditReceivingTotals(${idx})" onchange="refreshEditReceivingTotals(${idx})"
            class="edit-rcv-buy-input w-24 text-right rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs tabular-nums" />
        </td>
        <td class="py-2 px-3 text-center">
          <input type="text" data-rcv-batch-idx="${idx}" value="${escapeHtml(it.batch || '')}" placeholder="Batch"
            class="edit-rcv-batch-input w-24 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs" />
        </td>
        <td class="py-2 px-3">
          <span class="relative inline-flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1"><input type="text" inputmode="numeric" maxlength="10" placeholder="dd/mm/yyyy" data-ddmm-inline="1" data-rcv-ed-text-idx="${idx}" value="${escapeHtml(formatDateDDMMYYYY(it.expiryDate || ''))}" data-init-iso="${escapeHtml(it.expiryDate || '')}" data-onchg="" oninput="onInlineDdmmInput(this)" onblur="onInlineDdmmChange(this)" onchange="onInlineDdmmChange(this)" class="w-[5.8rem] bg-transparent text-xs tabular-nums focus:outline-none" /><button type="button" onclick="openAdjacentDatePicker(this)" title="Pilih tanggal (dd/mm/yyyy)" class="ml-1 text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 shrink-0"><svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg></button><input type="date" style="position:absolute;opacity:0;pointer-events:none;width:1px;height:1px;" tabindex="-1" aria-hidden="true" data-rcv-ed-idx="${idx}" value="${escapeHtml(it.expiryDate || '')}" onchange="(function(el){const w=el.closest('span');const t=w?w.querySelector('input[data-ddmm-inline]'):null;if(t&&typeof isoToDDMMYYYY==='function')t.value=el.value?isoToDDMMYYYY(el.value):'';})(this)"
            class="edit-rcv-ed-input" /></span>
        </td>
        <td id="edit-rcv-row-subtotal-${idx}" class="py-2 px-3 text-right font-bold tabular-nums text-slate-800 dark:text-slate-100 whitespace-nowrap">
          ${formatRupiah(initRowSubtotal)}
        </td>
      </tr>
    `;
    }).join('');
    itemsSec.innerHTML = `
      <div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500">
              <th class="py-2 px-3 text-left col-med-name">Obat</th>
              <th class="py-2 px-3 text-center">Pesan</th>
              <th class="py-2 px-3 text-center">Sisa</th>
              <th class="py-2 px-3 text-center">Satuan</th>
              <th class="py-2 px-3 text-center">Qty Terima</th>
              <th class="py-2 px-3 text-center">Harga Beli</th>
              <th class="py-2 px-3 text-center">Batch</th>
              <th class="py-2 px-3 text-center">ED</th>
              <th class="py-2 px-3 text-right">Jumlah</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800 text-xs">${rowsHtml}</tbody>
        </table>
      </div>
      <div class="flex items-center justify-end">
        <div class="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">
          <span class="text-slate-500 dark:text-slate-400">Total Penerimaan:</span>
          <strong id="edit-rcv-total-display" class="ml-1 text-sm font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">Rp 0</strong>
        </div>
      </div>
    `;
    if (typeof refreshEditReceivingTotals === 'function') {
      refreshEditReceivingTotals(-1);
    }
  } else {
    itemsSec.innerHTML = '';
    sumFields.classList.remove('hidden');
    document.getElementById('edit-rcv-qty').value = Number(rcv.totalQtyReceived) || 0;
    document.getElementById('edit-rcv-value').value = Number(rcv.totalPurchaseValue) || 0;
  }

  const hasItems = Array.isArray(rcv.items) && rcv.items.length > 0;
  const sumQtyEl = document.getElementById('edit-rcv-qty');
  const sumValEl = document.getElementById('edit-rcv-value');
  if (sumQtyEl) sumQtyEl.required = !hasItems;
  if (sumValEl) sumValEl.required = !hasItems;

  document.getElementById('recap-edit-rcv-modal').classList.remove('hidden');
}

function refreshEditReceivingTotals(targetIdx = -1) {
  const itemsSec = document.getElementById('edit-rcv-items-section');
  if (!itemsSec) return;
  const qtyInputs = itemsSec.querySelectorAll('.edit-rcv-qty-input');
  let grandTotal = 0;
  qtyInputs.forEach((qInp) => {
    const idx = parseInt(qInp.getAttribute('data-rcv-idx'), 10);
    if (!Number.isInteger(idx)) return;
    const bInp = itemsSec.querySelector(`.edit-rcv-buy-input[data-rcv-buy-idx="${idx}"]`);
    const qVal = parseReceivingNumericValue(qInp.value, true);
    const bVal = bInp ? parseReceivingNumericValue(bInp.value, false) : 0;
    const sub = qVal * bVal;
    grandTotal += sub;
    if (targetIdx < 0 || targetIdx === idx) {
      const subEl = document.getElementById(`edit-rcv-row-subtotal-${idx}`);
      if (subEl) subEl.textContent = formatRupiah(sub);
    }
  });
  const totalEl = document.getElementById('edit-rcv-total-display');
  if (totalEl) {
    totalEl.textContent = formatRupiah(grandTotal);
  }
}

function closeEditRcvModal() {
  document.getElementById('recap-edit-rcv-modal').classList.add('hidden');
}

function validateEditReceivingDateAgainstSp(rcv, newDateVal) {
  if (!rcv || !rcv.spId || rcv.spId === '__MANUAL__') return true;
  const linkedSp = (state.purchaseOrders || []).find(o => o.id === rcv.spId);
  if (linkedSp && linkedSp.date && newDateVal && String(newDateVal) < String(linkedSp.date)) {
    showToast(
      `Tanggal penerimaan (${formatDateDDMMYYYY(newDateVal)}) tidak boleh lebih awal dari tanggal SP (${formatDateDDMMYYYY(linkedSp.date)}).`,
      'error'
    );
    return false;
  }
  return true;
}

function saveEditedReceivingData() {
  const rcvId = String(document.getElementById('edit-rcv-id')?.value || '').trim();
  const rcv = (state.receivings || []).find(r => String(r.id) === rcvId);
  if (!rcv) {
    if (typeof showToast === 'function') showToast('Data penerimaan tidak ditemukan saat menyimpan perubahan.', 'error');
    return;
  }

  const nextDate = document.getElementById('edit-rcv-date').value || rcv.date;
  if (!validateEditReceivingDateAgainstSp(rcv, nextDate)) {
    return;
  }

  const oldSpId = rcv.spId || '';
  rcv.date = nextDate;
  rcv.invoiceNo = (document.getElementById('edit-rcv-invoice').value || '').trim() || rcv.invoiceNo;
  // PBF dan No. SP dikunci dan tidak boleh diubah saat edit penerimaan

  const qtyInputs = [...document.querySelectorAll('.edit-rcv-qty-input')];
  if (qtyInputs.length && Array.isArray(rcv.items)) {
    const linkedSp = (rcv.spId && rcv.spId !== '__MANUAL__')
      ? (state.purchaseOrders || []).find(o => o.id === rcv.spId)
      : null;
    if (linkedSp && Array.isArray(linkedSp.items)) {
      for (const inp of qtyInputs) {
        const idx = parseInt(inp.getAttribute('data-rcv-idx'), 10);
        const item = rcv.items[idx];
        if (!item) continue;
        const rawQtyInput = Math.max(0, parseInt(inp.value, 10) || 0);
        const spItem = linkedSp.items.find(i => i.medicineId === item.medicineId) ||
          linkedSp.items.find(i => String(i.name || '').trim().toLowerCase() === String(item.name || '').trim().toLowerCase());
        const med = (state.medicines || []).find(m => m.id === item.medicineId);
        const meta = getReceivingItemUnitMeta(item, med);
        if (!spItem) {
          if (rawQtyInput > 0) {
            showToast(`Jumlah penerimaan "${item.name}" (${rawQtyInput}) melebihi jumlah SP (item tidak ada di ${linkedSp.id}).`, 'error');
            return;
          }
          continue;
        }
        const spInPurchase = isSpItemOrderedInPurchaseUnit(spItem, med);
        const orderedRaw = Number(spItem.qtyOrdered) || 0;
        const orderedBase = spInPurchase ? orderedRaw * meta.factor : orderedRaw;
        const orderedInItemUnit = meta.isPurchaseUnit ? +(orderedBase / meta.factor).toFixed(4) : orderedBase;

        const otherRcvQtyBase = (state.receivings || [])
          .filter(other => other.id !== rcv.id && other.spId === linkedSp.id)
          .reduce((acc, other) => {
            const found = (other.items || []).find(oi =>
              (oi.medicineId && oi.medicineId === item.medicineId) ||
              String(oi.name || '').trim().toLowerCase() === String(item.name || '').trim().toLowerCase()
            );
            return acc + (Number(found?.qtyReceived) || 0);
          }, 0);
        const newQtyBase = meta.isPurchaseUnit ? rawQtyInput * meta.factor : rawQtyInput;
        const maxRemInItemUnit = meta.isPurchaseUnit
          ? +(Math.max(0, orderedBase - otherRcvQtyBase) / meta.factor).toFixed(4)
          : Math.max(0, orderedBase - otherRcvQtyBase);
        if (otherRcvQtyBase + newQtyBase > orderedBase + 1e-6 || rawQtyInput > orderedInItemUnit + 1e-6) {
          showToast(`Jumlah penerimaan "${item.name}" (${rawQtyInput} ${meta.displayUnit}) tidak boleh melebihi sisa/jumlah Surat Pesanan (maks. ${maxRemInItemUnit} ${meta.displayUnit}).`, 'error');
          return;
        }
      }
    }

    let totalQtyBase = 0;
    let totalVal = 0;
    qtyInputs.forEach(inp => {
      const idx = parseInt(inp.getAttribute('data-rcv-idx'), 10);
      const item = rcv.items[idx];
      if (!item) return;

      const med = state.medicines.find(m => m.id === item.medicineId);
      const meta = getReceivingItemUnitMeta(item, med);

      const rawQtyInput = Math.max(0, parseInt(inp.value, 10) || 0);
      const buyInp = document.querySelector(`.edit-rcv-buy-input[data-rcv-buy-idx="${idx}"]`);
      const batchInp = document.querySelector(`.edit-rcv-batch-input[data-rcv-batch-idx="${idx}"]`);
      const edTextInp = document.querySelector(`input[data-rcv-ed-text-idx="${idx}"]`);
      const edDateInp = document.querySelector(`input[type="date"].edit-rcv-ed-input[data-rcv-ed-idx="${idx}"]`);

      const rawBuyInput = buyInp ? Math.max(0, Number(buyInp.value) || 0) : meta.buyInDisplayUnit;
      const newBatch = normalizeBatchCode(batchInp ? batchInp.value : (item.batch || '-'));
      let newEd = normalizeExpiryIso(item.expiryDate || '');
      if (edTextInp) {
        const txtTrim = String(edTextInp.value || '').trim();
        if (!txtTrim) {
          newEd = '';
        } else if (typeof ddmmyyyyToISO === 'function') {
          const parsedIso = ddmmyyyyToISO(txtTrim);
          if (parsedIso) newEd = parsedIso;
          else if (edDateInp && edDateInp.value) newEd = normalizeExpiryIso(edDateInp.value);
        } else if (edDateInp) {
          newEd = normalizeExpiryIso(edDateInp.value);
        }
      } else if (edDateInp) {
        newEd = normalizeExpiryIso(edDateInp.value);
      }

      const newQtyBase = meta.isPurchaseUnit ? rawQtyInput * meta.factor : rawQtyInput;
      const newBuyBase = meta.isPurchaseUnit ? (rawBuyInput / meta.factor) : rawBuyInput;

      const oldQtyBase = Math.max(0, Number(item.qtyReceived) || 0);
      const oldBatch = normalizeBatchCode(item.batch || '-');
      const oldEd = normalizeExpiryIso(item.expiryDate || '');
      const diffBase = newQtyBase - oldQtyBase;
      const batchOrEdChanged = (oldBatch.toLowerCase() !== newBatch.toLowerCase()) || (oldEd !== newEd);

      item.sourceUnit = meta.displayUnit;
      item.sourceQty = rawQtyInput;
      item.unitConversion = meta.factor;
      item.sellUnit = meta.sellUnit;
      item.rawBuyPrice = rawBuyInput;
      item.qtyReceived = newQtyBase;
      item.buyPrice = newBuyBase;
      item.batch = newBatch;
      item.expiryDate = newEd;

      if (med) {
        ensureMedicineBatches(med);
        if (oldQtyBase > 0 && (diffBase !== 0 || batchOrEdChanged)) {
          const oldEntry = med.batches.find(
            b => normalizeBatchCode(b.batch).toLowerCase() === oldBatch.toLowerCase() &&
                 normalizeExpiryIso(b.expiryDate) === oldEd
          );
          if (oldEntry) {
            oldEntry.qty = Math.max(0, (Number(oldEntry.qty) || 0) - oldQtyBase);
          } else if (Array.isArray(med.batches) && med.batches.length > 0) {
            med.batches[0].qty = Math.max(0, (Number(med.batches[0].qty) || 0) - oldQtyBase);
          }
        }
        if (newQtyBase > 0 && (diffBase !== 0 || batchOrEdChanged)) {
          addMedicineBatchStock(med, newQtyBase, newBatch, newEd, newBuyBase > 0 ? newBuyBase : null);
        }
        if (typeof syncMedicinePrimaryBatchFromList === 'function') {
          syncMedicinePrimaryBatchFromList(med);
        } else {
          if (newBatch) med.batch = newBatch;
          if (newEd) med.expiryDate = newEd;
        }

        if (diffBase !== 0) {
          med.stock = Math.max(0, (Number(med.stock) || 0) + diffBase);
          logStockMovement(
            med.id,
            rcv.invoiceNo || rcv.id,
            diffBase > 0 ? 'Masuk' : 'Keluar',
            `Edit terima ${rcv.id}`,
            diffBase > 0 ? diffBase : 0,
            diffBase < 0 ? Math.abs(diffBase) : 0,
            med.stock,
            newBatch,
            newEd
          );
        }
        if (batchOrEdChanged && Array.isArray(state.stockMovements)) {
          const refCandidates = [String(rcv.invoiceNo || '').trim(), String(rcv.id || '').trim()].filter(Boolean);
          state.stockMovements.forEach(mv => {
            if (String(mv.medicineId || '') !== String(med.id || '')) return;
            const mvRef = String(mv.ref || '').trim();
            const mvNotes = String(mv.notes || '').toLowerCase();
            const matchesRcv = refCandidates.includes(mvRef) || (rcv.id && mvNotes.includes(String(rcv.id).toLowerCase()));
            if (matchesRcv) {
              mv.batch = newBatch;
              mv.expiryDate = newEd;
            }
          });
        }
        if (newBuyBase > 0) {
          const prevBuy = Number(med.buyPrice) || 0;
          const prevSell = Number(med.sellPrice) || 0;
          med.buyPrice = newBuyBase;
          if (med.priceMode !== 'manual') {
            med.sellPrice = computeStandardSellPrice(newBuyBase, med.category);
          }
          recordSellPriceHistory(med, prevBuy, newBuyBase, prevSell, med.sellPrice, `Penerimaan PBF (${rcv.invoiceNo || 'Edit'})`);
        }
      }

      totalQtyBase += newQtyBase;
      totalVal += newQtyBase * newBuyBase;
    });
    rcv.totalQtyReceived = totalQtyBase;
    rcv.totalPurchaseValue = totalVal;
  } else {
    rcv.totalQtyReceived = Math.max(0, parseInt(document.getElementById('edit-rcv-qty').value, 10) || 0);
    rcv.totalPurchaseValue = Math.max(0, Number(document.getElementById('edit-rcv-value').value) || 0);
  }

  if (oldSpId && oldSpId !== rcv.spId) {
    syncPurchaseOrderFromReceivings(oldSpId);
  }
  if (rcv.spId) {
    syncPurchaseOrderFromReceivings(rcv.spId);
  }

  closeEditRcvModal();
  if (typeof refreshAllViews === 'function') {
    refreshAllViews();
  }
  (async () => {
    try {
      if (typeof saveState === 'function') {
        await saveState();
      }
      if (typeof refreshAllViews === 'function') {
        refreshAllViews();
      }
    } catch (err) {
      console.error('Gagal menyimpan perubahan penerimaan:', err);
      if (typeof showToast === 'function') {
        showToast('Perubahan tersimpan di layar, namun gagal menyinkronkan ke penyimpanan.', 'error');
      }
    }
  })();
  showToast(`Penerimaan ${rcv.id} diperbarui${rcv.spId && rcv.spId !== '__MANUAL__' ? ' & SP ' + rcv.spId + ' disesuaikan' : ''}.`);
}

(function attachEditReceivingSubmit() {
  const formEl = document.getElementById('edit-rcv-form');
  if (formEl) {
    formEl.addEventListener('submit', function (e) {
      e.preventDefault();
      const rcvId = document.getElementById('edit-rcv-id')?.value || '';
      const rcv = (state.receivings || []).find(r => r.id === rcvId);
      const nextDate = document.getElementById('edit-rcv-date')?.value || rcv?.date || '';
      if (!validateEditReceivingDateAgainstSp(rcv, nextDate)) {
        return;
      }
      requestConfirmAction(
        'Konfirmasi Simpan Perubahan Penerimaan',
        'Simpan perubahan data penerimaan obat ini dan sesuaikan Surat Pesanan terkait?',
        () => saveEditedReceivingData()
      );
    });
  }
})();

function deleteReceivingRecord(rcvId) {
  const idx = state.receivings.findIndex(r => r.id === rcvId);
  if (idx === -1) return;
  const rcv = state.receivings[idx];
  const linkedSpId = rcv.spId || '';

  if (Array.isArray(rcv.items)) {
    rcv.items.forEach(it => {
      const med = state.medicines.find(m => m.id === it.medicineId);
      const q = Number(it.qtyReceived) || 0;
      if (med && q > 0) {
        ensureMedicineBatches(med);
        const bTarget = med.batches.find(
          b => String(b.batch || '').trim().toLowerCase() === String(it.batch || '').trim().toLowerCase() &&
               String(b.expiryDate || '').trim() === String(it.expiryDate || '').trim()
        );
        if (bTarget) {
          bTarget.qty = Math.max(0, (Number(bTarget.qty) || 0) - q);
          syncMedicinePrimaryBatchFromList(med);
        } else {
          deductMedicineBatchStockFefo(med, q);
        }
        med.stock = Math.max(0, (Number(med.stock) || 0) - q);
        logStockMovement(med.id, rcv.id, 'Keluar', `Hapus terima ${rcv.id}`, 0, q, med.stock, it.batch || '', it.expiryDate || '');
      }
    });
  }

  state.receivings.splice(idx, 1);

  if (linkedSpId && linkedSpId !== '__MANUAL__') {
    syncPurchaseOrderFromReceivings(linkedSpId);
  }

  (async () => {
    try {
      await saveState();
    } catch (_) {}
    refreshAllViews();
  })();
  showToast(`Penerimaan ${rcvId} dihapus${linkedSpId ? ' & status SP diperbarui' : ''}.`);
}

function deleteSoByDate(dateStr) {
  const target = String(dateStr || '').trim();
  const beforeLen = (state.stockOpnames || []).length;
  state.stockOpnames = (state.stockOpnames || []).filter(s => {
    const dRaw = String(s.date || '').trim();
    const dFmt = formatDateDDMMYYYY(dRaw);
    return dRaw !== target && dFmt !== target;
  });
  const deletedCount = beforeLen - state.stockOpnames.length;
  saveState();
  if (typeof markAllViewsDirty === 'function') markAllViewsDirty();
  refreshAllViews();
  showToast(deletedCount > 0 ? `SO tanggal ${formatDateDDMMYYYY(target)} (${deletedCount} item) dihapus.` : `SO tanggal ${formatDateDDMMYYYY(target)} dihapus.`);
}

function formatSalesRecapDateTime(trx) {
  const datePart = formatDateDDMMYYYY(trx?.date || '');
  const ts = trx?.timestamp;
  if (ts) {
    const parsed = new Date(ts);
    if (!Number.isNaN(parsed.getTime())) {
      const hh = String(parsed.getHours()).padStart(2, '0');
      const mm = String(parsed.getMinutes()).padStart(2, '0');
      return datePart ? `${datePart} ${hh}:${mm}` : `${hh}:${mm}`;
    }
    const m = String(ts).match(/T(\d{2}:\d{2})/) || String(ts).match(/\b(\d{2}:\d{2})\b/);
    if (m && m[1]) {
      return datePart ? `${datePart} ${m[1]}` : m[1];
    }
  }
  return datePart || '-';
}

function renderRecapsView() {
  document.querySelectorAll('.recap-tab-btn').forEach(btn => {
    const active = btn.getAttribute('data-recap-tab') === activeRecapTab;
    btn.className = `recap-tab-btn px-3 py-1.5 rounded-xl text-xs font-semibold transition ${active ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`;
  });

  const fromStr = document.getElementById('recap-date-from').value;
  const toStr = document.getElementById('recap-date-to').value;
  const cardsEl = document.getElementById('recap-summary-cards');
  const headEl = document.getElementById('recap-table-head');
  const bodyEl = document.getElementById('recap-table-body');
  const footEl = document.getElementById('recap-table-foot');

  if (activeRecapTab === 'sales') {
    const rows = state.transactions.filter(t => isDateInRange(t.date, fromStr, toStr));
    const retSum = getSalesReturnsSummary(r => isDateInRange(r.date, fromStr, toStr));
    const grossOmset = rows.reduce((s, t) => s + (Number(t.total) || 0), 0);
    const grossHpp = rows.reduce((s, t) => s + (Number(t.hppTotal) || 0), 0);
    const omset = Math.max(0, grossOmset - retSum.totalValue);
    const hpp = Math.max(0, grossHpp - retSum.totalHpp);
    const retLabel = retSum.totalValue > 0 ? `-${formatRupiah(retSum.totalValue)}` : formatRupiah(0);

    setRecapSummaryGridCols(cardsEl, 5);
    cardsEl.innerHTML = `
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Transaksi</span><p class="text-base font-extrabold tabular-nums">${rows.length.toLocaleString('id-ID')}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Penjualan Kotor</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(grossOmset)}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Retur Penjualan</span><p class="text-base font-extrabold ${retSum.totalValue > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-200'} tabular-nums">${retLabel}</p><span class="text-[11px] text-slate-500">${retSum.count.toLocaleString('id-ID')} catatan retur</span></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Omset Bersih</span><p class="text-base font-extrabold text-brand-700 dark:text-brand-400 tabular-nums">${formatRupiah(omset)}</p><span class="text-[11px] text-slate-500">Kotor − Retur</span></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Laba</span><p class="text-base font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">${formatRupiah(omset - hpp)}</p><span class="text-[11px] text-slate-500">Koreksi HPP retur</span></div>
    `;

    headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">Tanggal</th><th class="py-2 px-3 text-center">Struk</th><th class="py-2 px-3 text-center">Pelanggan</th><th class="py-2 px-3 text-center">Petugas</th><th class="py-2 px-3 text-center">Metode</th><th class="py-2 px-3 text-center">Total</th><th class="py-2 px-3 text-center">Aksi</th></tr>`;
    if (!rows.length) {
      bodyEl.innerHTML = `<tr><td colspan="7" class="py-6 text-center text-xs text-slate-400">Tidak ada data.</td></tr>`;
    } else {
      bodyEl.innerHTML = rows.map(t => `
        <tr>
          <td class="py-2 px-3 text-xs tabular-nums text-center">${escapeHtml(formatSalesRecapDateTime(t))}</td>
          <td class="py-2 px-3 font-mono text-xs font-semibold text-center">${escapeHtml(t.id)}</td>
          <td class="py-2 px-3 font-semibold text-center">${escapeHtml(t.customer || 'Umum')}</td>
          <td class="py-2 px-3 text-xs font-medium text-slate-700 dark:text-slate-300 text-center">${escapeHtml(t.staffName || state?.settings?.apotekerName || '-')}</td>
          <td class="py-2 px-3 text-xs text-center">${escapeHtml(t.paymentMethod || 'Tunai')}</td>
          <td class="py-2 px-3 font-bold tabular-nums text-center">${formatRupiah(t.total)}</td>
          <td class="py-2 px-3 whitespace-nowrap space-x-1 text-center">
            ${iconActionBtn('Rincian', 'text-sky-600', `openRecapDetailModal('sale', '${escapeHtml(t.id)}')`, ICON_DETAIL)}
            ${iconActionBtn('Edit', 'text-amber-600', `requestConfirmAction('Konfirmasi Edit Penjualan', 'Ubah data transaksi ${escapeHtml(t.id)}?', () => openEditSaleModal('${escapeHtml(t.id)}'), 'warning')`, ICON_EDIT)}
            ${iconActionBtn('Struk', 'text-indigo-600', `openReceiptModal('${escapeHtml(t.id)}')`, ICON_RECEIPT)}
            ${iconActionBtn('Hapus', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus Penjualan', 'Hapus transaksi ${escapeHtml(t.id)} dan kembalikan stok?', () => deleteSaleRecord('${escapeHtml(t.id)}'), 'danger')`, ICON_DELETE)}
          </td>
        </tr>
      `).join('');
    }
    if (footEl) {
      footEl.innerHTML = (rows.length || retSum.count)
        ? buildRecapSummaryFootHtml(7, 'Total Rincian Tabel', grossOmset, 'Retur Penjualan', retSum.count, retSum.totalValue, 'Omset Bersih', omset)
        : '';
    }
    renderRecapReturnsPanel('Retur Penjualan', retSum.rows, grossOmset, retSum.totalValue, omset);
  } else if (activeRecapTab === 'receiving') {
    const rows = state.receivings.filter(r => isDateInRange(r.date, fromStr, toStr));
    const units = rows.reduce((s, r) => s + (Number(r.totalQtyReceived) || 0), 0);
    const grossVal = rows.reduce((s, r) => s + (Number(r.totalPurchaseValue) || 0), 0);
    const retSum = getPurchaseReturnsSummary(r => isDateInRange(r.date, fromStr, toStr));
    const netVal = Math.max(0, grossVal - retSum.totalValue);
    const retLabel = retSum.totalValue > 0 ? `-${formatRupiah(retSum.totalValue)}` : formatRupiah(0);

    setRecapSummaryGridCols(cardsEl, 5);
    cardsEl.innerHTML = `
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Faktur</span><p class="text-base font-extrabold tabular-nums">${rows.length.toLocaleString('id-ID')}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Unit Masuk</span><p class="text-base font-extrabold tabular-nums">${units.toLocaleString('id-ID')}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Pembelian Kotor</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(grossVal)}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Retur Pembelian</span><p class="text-base font-extrabold ${retSum.totalValue > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-200'} tabular-nums">${retLabel}</p><span class="text-[11px] text-slate-500">${retSum.count.toLocaleString('id-ID')} catatan retur</span></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Nilai Beli Bersih</span><p class="text-base font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">${formatRupiah(netVal)}</p><span class="text-[11px] text-slate-500">Kotor − Retur</span></div>
    `;

    headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">Tanggal</th><th class="py-2 px-3 text-center">No. Terima</th><th class="py-2 px-3 text-center">Faktur</th><th class="py-2 px-3 text-center">PBF</th><th class="py-2 px-3 text-center">Unit</th><th class="py-2 px-3 text-center">Nilai</th><th class="py-2 px-3 text-center">Aksi</th></tr>`;
    if (!rows.length) {
      bodyEl.innerHTML = `<tr><td colspan="7" class="py-6 text-center text-xs text-slate-400">Tidak ada data.</td></tr>`;
    } else {
      bodyEl.innerHTML = rows.map(r => `
        <tr>
          <td class="py-2 px-3 text-xs tabular-nums text-center">${escapeHtml(formatDateDDMMYYYY(r.date))}</td>
          <td class="py-2 px-3 font-mono text-xs font-bold text-center">${escapeHtml(r.id)}</td>
          <td class="py-2 px-3 font-mono text-xs text-center">${escapeHtml(r.invoiceNo || '-')}</td>
          <td class="py-2 px-3 font-semibold text-center">${escapeHtml(r.supplier || '-')}</td>
          <td class="py-2 px-3 tabular-nums text-center">${Number(r.totalQtyReceived) || 0}</td>
          <td class="py-2 px-3 tabular-nums font-bold text-center">${formatRupiah(r.totalPurchaseValue)}</td>
          <td class="py-2 px-3 whitespace-nowrap space-x-1 text-center">
            ${iconActionBtn('Rincian', 'text-sky-600', `openRecapDetailModal('receiving', '${escapeHtml(r.id)}')`, ICON_DETAIL)}
            ${iconActionBtn('Edit', 'text-amber-600', `requestConfirmAction('Konfirmasi Edit Penerimaan', 'Ubah data penerimaan ${escapeHtml(r.id)}?', () => openEditRcvModal('${escapeHtml(r.id)}'), 'warning')`, ICON_EDIT)}
            ${iconActionBtn('Hapus', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus Penerimaan', 'Hapus data penerimaan ${escapeHtml(r.id)}?', () => deleteReceivingRecord('${escapeHtml(r.id)}'), 'danger')`, ICON_DELETE)}
          </td>
        </tr>
      `).join('');
    }
    if (footEl) {
      footEl.innerHTML = (rows.length || retSum.count)
        ? buildRecapSummaryFootHtml(7, 'Total Rincian Faktur', grossVal, 'Retur Pembelian', retSum.count, retSum.totalValue, 'Nilai Beli Bersih', netVal)
        : '';
    }
    renderRecapReturnsPanel('Retur Pembelian', retSum.rows, grossVal, retSum.totalValue, netVal);
  } else {
    setRecapSummaryGridCols(cardsEl, 3);
    clearRecapExtraPanels();
    const filteredSo = state.stockOpnames.filter(s => isDateInRange(s.date, fromStr, toStr));
    const byDate = new Map();
    filteredSo.forEach(s => {
      if (!byDate.has(s.date)) byDate.set(s.date, { date: s.date, count: 0, variance: 0, impact: 0 });
      const g = byDate.get(s.date);
      g.count += 1;
      g.variance += Number(s.variance) || 0;
      g.impact += Number(s.valueImpact) || 0;
    });
    const groups = [...byDate.values()];
    const totalVar = groups.reduce((s, g) => s + g.variance, 0);
    const totalImp = groups.reduce((s, g) => s + g.impact, 0);

    cardsEl.innerHTML = `
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Tanggal SO</span><p class="text-base font-extrabold tabular-nums">${groups.length}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Selisih</span><p class="text-base font-extrabold tabular-nums">${totalVar > 0 ? '+' + totalVar : totalVar}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Dampak Nilai</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(totalImp)}</p></div>
    `;

    headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">Tanggal</th><th class="py-2 px-3 text-center">Item</th><th class="py-2 px-3 text-center">Selisih</th><th class="py-2 px-3 text-center">Dampak Nilai</th><th class="py-2 px-3 text-center">Aksi</th></tr>`;
    if (!groups.length) {
      bodyEl.innerHTML = `<tr><td colspan="5" class="py-6 text-center text-xs text-slate-400">Tidak ada data.</td></tr>`;
    } else {
      bodyEl.innerHTML = groups.map(g => `
        <tr>
          <td class="py-2 px-3 text-xs font-bold tabular-nums text-center">${escapeHtml(formatDateDDMMYYYY(g.date))}</td>
          <td class="py-2 px-3 tabular-nums text-center">${g.count}</td>
          <td class="py-2 px-3 tabular-nums font-bold text-center">${g.variance > 0 ? '+' + g.variance : g.variance}</td>
          <td class="py-2 px-3 tabular-nums font-bold text-center">${formatRupiah(g.impact)}</td>
          <td class="py-2 px-3 whitespace-nowrap space-x-1 text-center">
            ${iconActionBtn('Rincian', 'text-sky-600', `openRecapDetailModal('so', '${escapeHtml(String(g.date || ''))}')`, ICON_DETAIL)}
            ${iconActionBtn('Export PDF Rincian SO', 'text-emerald-600', `exportSoDetailToPdf('${escapeHtml(String(g.date || ''))}')`, ICON_PDF)}
            ${iconActionBtn('Hapus', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus SO', 'Hapus seluruh riwayat Stock Opname tanggal ${escapeHtml(formatDateDDMMYYYY(g.date))}?', () => deleteSoByDate('${escapeHtml(String(g.date || ''))}'), 'danger')`, ICON_DELETE)}
          </td>
        </tr>
      `).join('');
    }
  }
}

/**
 * =========================================================================
 * PARETO (ABC) & MIN / MAKS
 * =========================================================================
 */
function resetPrescriptionRecapFilter() {
  const fromEl = document.getElementById('rx-recap-date-from');
  const toEl = document.getElementById('rx-recap-date-to');
  const fromDispEl = document.getElementById('rx-recap-date-from-display');
  const toDispEl = document.getElementById('rx-recap-date-to-display');
  const qEl = document.getElementById('rx-recap-search');
  if (fromEl) fromEl.value = '';
  if (toEl) toEl.value = '';
  if (fromDispEl) fromDispEl.value = '';
  if (toDispEl) toDispEl.value = '';
  if (qEl) qEl.value = '';
  renderPrescriptionRecapView();
}

function openPrescriptionDetailModal(trxId) {
  const trx = (state.transactions || []).find(t => String(t.id) === String(trxId));
  const box = document.getElementById('rx-detail-content');
  const modal = document.getElementById('rx-detail-modal');
  if (!trx || !box || !modal) return;
  const rx = trx.prescription || {};
  const feeVal = Number(rx.rxFee ?? trx.rxFee) || 0;
  const itemsHtml = (trx.items || []).map(it => {
    const lineSub = (Number(it.qty) || 0) * (Number(it.sellPrice) || 0);
    const sText = it.signa && it.signa !== '-' ? it.signa : 'Belum diatur';
    return `
      <div class="rounded-xl border border-slate-200 dark:border-slate-800 p-2.5 flex items-start justify-between gap-3">
        <div>
          <p class="font-bold text-slate-900 dark:text-white">${escapeHtml(it.name)}</p>
          <p class="text-xs text-slate-500 tabular-nums">${it.qty} × ${formatRupiah(it.sellPrice)}</p>
          <p class="text-xs font-medium text-brand-700 dark:text-brand-300 mt-1">Signa: ${escapeHtml(sText)}</p>
        </div>
        <span class="font-bold tabular-nums text-xs">${formatRupiah(lineSub)}</span>
      </div>
    `;
  }).join('');

  box.innerHTML = `
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
      <div><span class="text-[11px] text-slate-500">No. Resep</span><p class="font-mono font-bold">${escapeHtml(rx.rxNo || '-')}</p></div>
      <div><span class="text-[11px] text-slate-500">No. Struk & Tanggal</span><p class="font-semibold tabular-nums">${escapeHtml(trx.id)} • ${escapeHtml(formatDateDDMMYYYY(trx.date))}</p></div>
      <div><span class="text-[11px] text-slate-500">Dokter</span><p class="font-semibold">${escapeHtml(rx.doctorName || rx.doctor || '-')}</p></div>
      <div><span class="text-[11px] text-slate-500">Pasien</span><p class="font-semibold">${escapeHtml(rx.patientName || trx.customer || 'Umum')}</p></div>
      <div class="sm:col-span-2"><span class="text-[11px] text-slate-500">Alamat Pasien</span><p class="font-medium">${escapeHtml(rx.patientAddress || '-')}</p></div>
    </div>
    <div class="space-y-2">
      <p class="text-xs font-bold text-slate-700 dark:text-slate-200">Daftar Obat & Signa Per Item</p>
      ${itemsHtml || '<p class="text-xs text-slate-400">Tidak ada item obat.</p>'}
    </div>
    <div class="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-1 text-xs">
      <div class="flex justify-between"><span>Jasa Resep</span><span class="font-semibold tabular-nums">${formatRupiah(feeVal)}</span></div>
      <div class="flex justify-between"><span>Diskon</span><span class="font-semibold tabular-nums">${formatRupiah(Number(trx.discount) || 0)}</span></div>
      <div class="flex justify-between font-bold text-sm border-t border-slate-200 dark:border-slate-800 pt-1.5"><span>Total Transaksi</span><span class="text-brand-600 tabular-nums">${formatRupiah(Number(trx.total) || 0)}</span></div>
    </div>
  `;
  modal.classList.remove('hidden');
}

function closePrescriptionDetailModal() {
  document.getElementById('rx-detail-modal')?.classList.add('hidden');
}

function openPrescriptionEditModal(trxId) {
  const trx = (state.transactions || []).find(t => String(t.id) === String(trxId));
  const modal = document.getElementById('rx-edit-modal');
  if (!trx || !modal) return;
  const rx = trx.prescription || {};
  document.getElementById('rx-edit-trx-id').value = trx.id;
  document.getElementById('rx-edit-no').value = rx.rxNo || '';
  document.getElementById('rx-edit-date').value = trx.date || getTodayISO();
  document.getElementById('rx-edit-doctor').value = rx.doctorName && rx.doctorName !== '-' ? rx.doctorName : '';
  document.getElementById('rx-edit-patient').value = rx.patientName || trx.customer || '';
  document.getElementById('rx-edit-address').value = rx.patientAddress && rx.patientAddress !== '-' ? rx.patientAddress : '';
  document.getElementById('rx-edit-fee').value = String(Number(rx.rxFee ?? trx.rxFee) || 0);

  const itemsWrap = document.getElementById('rx-edit-items-list');
  const items = Array.isArray(trx.items) ? trx.items : [];
  itemsWrap.innerHTML = items.length ? items.map((it, idx) => {
    const curSigna = it.signa && it.signa !== '-' ? it.signa : '';
    return `
      <div class="rounded-xl border border-slate-200 dark:border-slate-800 p-2.5 space-y-1.5">
        <div class="flex justify-between items-center text-xs">
          <span class="font-bold">${escapeHtml(it.name)}</span>
          <span class="text-slate-500 tabular-nums">Qty: ${it.qty}</span>
        </div>
        <input type="text" data-rx-item-idx="${idx}" value="${escapeHtml(curSigna)}" placeholder="Signa / aturan pakai obat ini..."
          class="rx-edit-signa-input w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs" />
      </div>
    `;
  }).join('') : '<p class="text-xs text-slate-400">Tidak ada item obat.</p>';

  modal.classList.remove('hidden');
}

function closePrescriptionEditModal() {
  document.getElementById('rx-edit-modal')?.classList.add('hidden');
}

function submitPrescriptionEditForm(e) {
  e.preventDefault();
  const trxId = document.getElementById('rx-edit-trx-id').value;
  const trx = (state.transactions || []).find(t => String(t.id) === String(trxId));
  if (!trx) return;

  const oldFee = Number(trx.prescription?.rxFee ?? trx.rxFee) || 0;
  const newFee = Math.max(0, Number(document.getElementById('rx-edit-fee').value) || 0);
  const newDate = document.getElementById('rx-edit-date').value || trx.date || getTodayISO();
  const newDoctor = (document.getElementById('rx-edit-doctor').value || '').trim() || '-';
  const newPatient = (document.getElementById('rx-edit-patient').value || '').trim() || 'Umum';
  const newAddress = (document.getElementById('rx-edit-address').value || '').trim() || '-';

  const signaInputs = document.querySelectorAll('#rx-edit-items-list .rx-edit-signa-input');
  if (Array.isArray(trx.items)) {
    signaInputs.forEach(inp => {
      const idx = Number(inp.getAttribute('data-rx-item-idx'));
      if (!Number.isNaN(idx) && trx.items[idx]) {
        trx.items[idx].signa = (inp.value || '').trim() || '-';
      }
    });
  }

  const combinedSigna = (trx.items || [])
    .map(it => it.signa && it.signa !== '-' ? `${it.name}: ${it.signa}` : '')
    .filter(Boolean)
    .join(' | ') || '-';

  trx.date = newDate;
  trx.customer = newPatient;
  trx.rxFee = newFee;
  trx.total = Math.max(0, (Number(trx.total) || 0) - oldFee + newFee);
  if (typeof trx.cashReceived === 'number' && trx.cashReceived > 0) {
    trx.change = Math.max(0, trx.cashReceived - trx.total);
  }
  trx.prescription = {
    ...(trx.prescription || {}),
    isPrescription: true,
    rxNo: trx.prescription?.rxNo || getNextAutoRxNumber(newDate, 1),
    doctorName: newDoctor,
    doctor: newDoctor,
    patientName: newPatient,
    patientAddress: newAddress,
    signa: combinedSigna,
    rxFee: newFee
  };

  saveState();
  closePrescriptionEditModal();
  refreshAllViews();
  showToast(`Data resep ${trx.prescription.rxNo} diperbarui.`);
}

function deletePrescriptionRecord(trxId) {
  const target = (state.transactions || []).find(t => String(t.id) === String(trxId));
  const rxLabel = target?.prescription?.rxNo || trxId;
  if (target && Array.isArray(target.items)) {
    target.items.forEach(it => {
      if (it.isServiceFee) return;
      const med = (state.medicines || []).find(m => String(m.id) === String(it.id) || String(m.sku) === String(it.sku));
      const q = Number(it.qty) || 0;
      if (med && q > 0) {
        med.stock = (Number(med.stock) || 0) + q;
        logStockMovement(med.id, target.id, 'Masuk', `Hapus resep ${rxLabel}`, q, 0, med.stock, it.batch || med.batch || '', it.expiryDate || med.expiryDate || '');
      }
    });
  }
  state.transactions = (state.transactions || []).filter(t => String(t.id) !== String(trxId));
  saveState();
  refreshAllViews();
  showToast(`Resep ${rxLabel} dan transaksi penjualan terkait dihapus.`);
}

function renderPrescriptionRecapView() {
  const tbody = document.getElementById('rx-recap-tbody');
  const cardsEl = document.getElementById('rx-recap-summary-cards');
  if (!tbody || !cardsEl) return;

  const fromStr = document.getElementById('rx-recap-date-from')?.value || '';
  const toStr = document.getElementById('rx-recap-date-to')?.value || '';
  const q = (document.getElementById('rx-recap-search')?.value || '').toLowerCase().trim();

  const rxRows = (state.transactions || []).filter(t => {
    const isRx = Boolean(t.prescription && t.prescription.isPrescription);
    if (!isRx) return false;
    if (!isDateInRange(t.date, fromStr, toStr)) return false;
    if (!q) return true;
    const rxNo = String(t.prescription.rxNo || '').toLowerCase();
    const doc = String(t.prescription.doctorName || '').toLowerCase();
    const pat = String(t.prescription.patientName || t.customer || '').toLowerCase();
    const addr = String(t.prescription.patientAddress || '').toLowerCase();
    const staff = String(t.staffName || t.prescription.staffName || '').toLowerCase();
    const itemsText = (t.items || []).map(i => `${String(i.name || '')} ${String(i.signa || '')}`).join(' ').toLowerCase();
    return rxNo.includes(q) || doc.includes(q) || pat.includes(q) || addr.includes(q) || staff.includes(q) || itemsText.includes(q);
  });

  const totalOmset = rxRows.reduce((s, t) => s + (Number(t.total) || 0), 0);
  const totalFee = rxRows.reduce((s, t) => s + (Number(t.prescription?.rxFee ?? t.rxFee) || 0), 0);

  cardsEl.innerHTML = `
    <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
      <span class="text-xs text-slate-500">Jumlah Resep Terlayani</span>
      <p class="text-base font-extrabold tabular-nums">${rxRows.length}</p>
    </div>
    <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
      <span class="text-xs text-slate-500">Total Jasa Resep</span>
      <p class="text-base font-extrabold text-brand-600 tabular-nums">${formatRupiah(totalFee)}</p>
    </div>
    <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
      <span class="text-xs text-slate-500">Total Nilai Resep</span>
      <p class="text-base font-extrabold tabular-nums">${formatRupiah(totalOmset)}</p>
    </div>
  `;

  if (!rxRows.length) {
    tbody.innerHTML = `<tr><td colspan="9" class="py-6 text-center text-xs text-slate-400">Belum ada data rekap pelayanan resep.</td></tr>`;
    return;
  }

  tbody.innerHTML = rxRows.map(t => {
    const rx = t.prescription || {};
    const patientName = rx.patientName || t.customer || 'Umum';
    const patientAddr = rx.patientAddress && rx.patientAddress !== '-' ? `<div class="text-[11px] text-slate-500 mt-0.5">${escapeHtml(rx.patientAddress)}</div>` : '';
    const itemsDetailHtml = (t.items || []).map(i => {
      const sText = i.signa && i.signa !== '-' ? ` — <span class="text-brand-700 dark:text-brand-300 font-medium">${escapeHtml(i.signa)}</span>` : '';
      return `<div>${escapeHtml(i.name)} (${i.qty})${sText}</div>`;
    }).join('') || '-';
    const feeVal = Number(rx.rxFee ?? t.rxFee) || 0;
    const safeId = escapeHtml(t.id);
    const safeNo = escapeHtml(rx.rxNo || t.id);

    const actionsHtml = [
      iconActionBtn('Rincian', 'text-sky-600', `openPrescriptionDetailModal('${safeId}')`, ICON_DETAIL),
      iconActionBtn('Edit', 'text-amber-600', `openPrescriptionEditModal('${safeId}')`, ICON_EDIT),
      iconActionBtn('Hapus', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus Resep', 'Hapus data resep ${safeNo}?', () => deletePrescriptionRecord('${safeId}'), 'danger')`, ICON_DELETE)
    ].join('');

    return `
      <tr>
        <td class="py-2 px-3 tabular-nums whitespace-nowrap text-center">${escapeHtml(formatDateDDMMYYYY(t.date))}</td>
        <td class="py-2 px-3 font-mono font-semibold whitespace-nowrap text-center">${escapeHtml(rx.rxNo || '-')}</td>
        <td class="py-2 px-3 text-center">${escapeHtml(rx.doctorName || rx.doctor || '-')}</td>
        <td class="py-2 px-3 text-center"><div class="font-semibold">${escapeHtml(patientName)}</div>${patientAddr}</td>
        <td class="py-2 px-3 text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap text-center">${escapeHtml(t.staffName || rx.staffName || state?.settings?.apotekerName || '-')}</td>
        <td class="py-2 px-3 space-y-0.5 text-center">${itemsDetailHtml}</td>
        <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(feeVal)}</td>
        <td class="py-2 px-3 font-bold tabular-nums text-center">${formatRupiah(Number(t.total) || 0)}</td>
        <td class="py-2 px-3 whitespace-nowrap text-center"><div class="inline-flex items-center gap-1">${actionsHtml}</div></td>
      </tr>
    `;
  }).join('');
}

function getMinMaxGlobalParams() {
  const savedLt = Number(state?.settings?.minMaxLeadTimeDays);
  const savedSs = Number(state?.settings?.minMaxSafetyDays);
  const savedCy = Number(state?.settings?.minMaxCycleDays);

  const leadTimeDays = Number.isFinite(savedLt) && savedLt >= 0 ? savedLt : 3;
  const safetyDays = Number.isFinite(savedSs) && savedSs >= 0 ? savedSs : 2;
  const cycleDays = Number.isFinite(savedCy) && savedCy >= 1 ? savedCy : 14;

  return { leadTimeDays, safetyDays, cycleDays };
}

let _minMaxInputsInitialized = false;
function syncMinMaxParamInputsFromSettings(forceReset = false) {
  const ltEl = document.getElementById('minmax-leadtime-input');
  const ssEl = document.getElementById('minmax-safety-input');
  const cyEl = document.getElementById('minmax-cycle-input');
  if (!ltEl || !ssEl || !cyEl) return;
  if (!_minMaxInputsInitialized || forceReset) {
    const { leadTimeDays, safetyDays, cycleDays } = getMinMaxGlobalParams();
    ltEl.value = String(leadTimeDays);
    ssEl.value = String(safetyDays);
    cyEl.value = String(cycleDays);
    _minMaxInputsInitialized = true;
  }
}

function applyMinMaxAnalysisParams() {
  const ltEl = document.getElementById('minmax-leadtime-input');
  const ssEl = document.getElementById('minmax-safety-input');
  const cyEl = document.getElementById('minmax-cycle-input');

  const cur = getMinMaxGlobalParams();
  const rawLt = ltEl ? Number(ltEl.value) : cur.leadTimeDays;
  const rawSs = ssEl ? Number(ssEl.value) : cur.safetyDays;
  const rawCy = cyEl ? Number(cyEl.value) : cur.cycleDays;

  const leadTimeDays = Number.isFinite(rawLt) && rawLt >= 0 ? rawLt : cur.leadTimeDays;
  const safetyDays = Number.isFinite(rawSs) && rawSs >= 0 ? rawSs : cur.safetyDays;
  const cycleDays = Number.isFinite(rawCy) && rawCy >= 1 ? rawCy : cur.cycleDays;

  if (ltEl) ltEl.value = String(leadTimeDays);
  if (ssEl) ssEl.value = String(safetyDays);
  if (cyEl) cyEl.value = String(cycleDays);
  _minMaxInputsInitialized = true;

  if (state && state.settings) {
    state.settings.minMaxLeadTimeDays = leadTimeDays;
    state.settings.minMaxSafetyDays = safetyDays;
    state.settings.minMaxCycleDays = cycleDays;
  }
  if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches({ movements: false, pareto: false });
  if (typeof saveState === 'function') saveState();
  renderParetoAndMinMax();
  if (typeof showToast === 'function') {
    showToast(`Analisis diperbarui (Lead Time: ${leadTimeDays} hr, Safety Stock: ${safetyDays} hr, Siklus: ${cycleDays} hr).`, 'success');
  }
}

function getActiveSpInfoMap() {
  const map = new Map();
  const addInfo = (medId, sku, label, statusText, spId, isDraft) => {
    const keys = [];
    if (medId !== undefined && medId !== null && String(medId).trim()) keys.push('id:' + String(medId).trim());
    if (sku && String(sku).trim()) keys.push('sku:' + String(sku).trim().toLowerCase());
    keys.forEach(k => {
      const arr = map.get(k) || [];
      if (!arr.some(x => x.spId === spId && x.isDraft === isDraft)) {
        arr.push({ label, statusText, spId, isDraft });
        map.set(k, arr);
      }
    });
  };

  // 1. Cek di Draf SP (spDraftItems) yang sedang disusun
  if (Array.isArray(spDraftItems)) {
    spDraftItems.forEach(it => {
      if (!it) return;
      addInfo(it.medicineId ?? it.id, it.sku, 'Draf SP', 'Dalam Draf SP', 'DRAFT', true);
    });
  }

  // 2. Cek di Surat Pesanan (state.purchaseOrders) yang masih aktif / belum selesai diterima
  const poArr = Array.isArray(state?.purchaseOrders) ? state.purchaseOrders : [];
  poArr.forEach(sp => {
    if (!sp) return;
    const st = String(sp.status || '').trim();
    if (st === 'Selesai Diterima' || st === 'Dibatalkan') return;
    const spCode = String(sp.id || 'SP');
    (sp.items || []).forEach(it => {
      if (!it) return;
      const ordered = Number(it.qtyOrdered) || 0;
      const received = Number(it.qtyReceived) || 0;
      if (ordered > 0 && received >= ordered) return;
      addInfo(it.medicineId ?? it.id, it.sku, spCode, st || 'Menunggu Kedatangan', spCode, false);
    });
  });

  return map;
}

function getActiveSpInfoForMedicine(med, spInfoMap) {
  const m = spInfoMap || getActiveSpInfoMap();
  const idKey = (med?.id !== undefined && med?.id !== null) ? ('id:' + String(med.id).trim()) : '';
  const skuKey = med?.sku ? ('sku:' + String(med.sku).trim().toLowerCase()) : '';
  const found = [];
  if (idKey && m.has(idKey)) found.push(...m.get(idKey));
  if (skuKey && m.has(skuKey)) {
    m.get(skuKey).forEach(x => {
      if (!found.some(y => y.spId === x.spId && y.isDraft === x.isDraft)) found.push(x);
    });
  }
  return found;
}

function reorderSingleMedicineToSp(medId) {
  const m = (state?.medicines || []).find(x => String(x.id) === String(medId));
  if (!m) {
    showToast('Data obat tidak ditemukan.', 'error');
    return;
  }
  const stock = Number(m.stock) || 0;
  const mm = getEffectiveMinMax(m);
  const minSt = Number(mm.minStock) || 0;
  const maxSt = Math.max(minSt, Number(mm.maxStock) || 0);
  const neededBase = Math.max(1, (maxSt > stock ? (maxSt - stock) : (minSt > 0 ? minSt : 1)));
  const factor = getMedUnitFactor(m);
  const spUnit = factor > 1 ? getMedPurchaseUnitName(m) : getMedSellUnitName(m);
  const qtyInSpUnit = factor > 1 ? Math.max(1, Math.ceil(neededBase / factor)) : neededBase;

  if (!Array.isArray(spDraftItems)) spDraftItems = [];
  const existing = spDraftItems.find(i => String(i.medicineId) === String(m.id));
  if (existing) {
    existing.qtyOrdered = Math.max(Number(existing.qtyOrdered) || 0, qtyInSpUnit);
  } else {
    spDraftItems.push({
      medicineId: m.id,
      sku: m.sku,
      name: m.name,
      unit: spUnit,
      sellUnit: getMedSellUnitName(m),
      unitConversion: factor,
      qtyOrdered: qtyInSpUnit,
      qtyReceived: 0,
      defaultBuyPrice: Number(m.buyPrice) || 0
    });
  }

  if (typeof renderParetoAndMinMax === 'function') {
    renderParetoAndMinMax();
  }
  if (typeof renderPurchaseOrdersView === 'function') {
    renderPurchaseOrdersView();
  }
  showToast(`${m.name} (${qtyInSpUnit} ${spUnit}) masuk ke draf Surat Pesanan.`, 'success');
}

function computeConsumptionAnalysisRows(searchQuery = '') {
  const leadMonths = Math.max(1, parseInt(document.getElementById('consumption-lead-months')?.value, 10) || 1);
  const bufferPct = Math.max(0, Number(document.getElementById('consumption-buffer-pct')?.value) || 0);
  const cq = String(searchQuery || '').trim().toLowerCase();

  const allMeds = Array.isArray(state?.medicines) ? state.medicines : [];
  const txArr = Array.isArray(state?.transactions) ? state.transactions : [];
  const retArr = Array.isArray(state?.returns) ? state.returns : [];

  const medById = new Map();
  const medBySku = new Map();
  const medByName = new Map();
  allMeds.forEach(m => {
    if (!m) return;
    if (m.id !== undefined && m.id !== null) medById.set(String(m.id), m);
    if (m.sku) medBySku.set(String(m.sku).trim().toLowerCase(), m);
    if (m.name) medByName.set(String(m.name).trim().toLowerCase(), m);
  });

  const resolveMed = (it) => {
    if (!it || it.isServiceFee) return null;
    const iid = String(it.id || it.medicineId || '');
    if (iid && medById.has(iid)) return medById.get(iid);
    const isku = String(it.sku || '').trim().toLowerCase();
    if (isku && medBySku.has(isku)) return medBySku.get(isku);
    const iname = String(it.name || it.medicineName || '').trim().toLowerCase();
    if (iname && medByName.has(iname)) return medByName.get(iname);
    return null;
  };

  const grossSoldMap = new Map();
  const saleDatesByMed = new Map();
  txArr.forEach(trx => {
    if (!Array.isArray(trx?.items)) return;
    const dStr = String(trx.date || '').slice(0, 10);
    trx.items.forEach(it => {
      const med = resolveMed(it);
      if (!med) return;
      const mid = String(med.id);
      const factor = (it.unitMode === 'purchase') ? getMedUnitFactor(med) : 1;
      const qtyBase = Math.max(0, Number(it.qty) || 0) * factor;
      if (qtyBase <= 0) return;
      grossSoldMap.set(mid, (grossSoldMap.get(mid) || 0) + qtyBase);
      if (dStr) {
        const arr = saleDatesByMed.get(mid) || [];
        arr.push(dStr);
        saleDatesByMed.set(mid, arr);
      }
    });
  });

  const returnMap = new Map();
  retArr.forEach(ret => {
    if (!ret || (ret.type || 'Retur Penjualan') !== 'Retur Penjualan') return;
    const med = resolveMed(ret);
    if (!med) return;
    const mid = String(med.id);
    returnMap.set(mid, (returnMap.get(mid) || 0) + Math.max(0, Number(ret.qty) || 0));
  });

  const todayMs = new Date(getTodayISO() + 'T00:00:00').getTime();

  return allMeds
    .filter(m => !cq || String(m.name || '').toLowerCase().includes(cq) || String(m.sku || '').toLowerCase().includes(cq))
    .map(m => {
      const mid = String(m.id);
      const unitLbl = getMedSellUnitName(m);
      const curStock = Math.max(0, Number(m.stock) || 0);
      const grossSold = grossSoldMap.get(mid) || 0;
      const retQty = returnMap.get(mid) || 0;
      const soldQty = Math.max(0, grossSold - retQty);

      let spanMonths = 1;
      let activeDays = 30;
      const dates = saleDatesByMed.get(mid) || [];
      if (soldQty > 0 && dates.length > 0) {
        const sortedD = dates.slice().sort();
        const firstMs = new Date(sortedD[0] + 'T00:00:00').getTime();
        const lastMs = new Date(sortedD[sortedD.length - 1] + 'T00:00:00').getTime();
        const spanFromFirst = Number.isFinite(firstMs) && Number.isFinite(todayMs)
          ? Math.max(1, Math.round((todayMs - firstMs) / 86400000) + 1)
          : 30;
        const spanBetween = (Number.isFinite(firstMs) && Number.isFinite(lastMs))
          ? Math.round((lastMs - firstMs) / 86400000) + 1
          : 1;
        activeDays = Math.max(30, Math.max(spanFromFirst, spanBetween));
        spanMonths = Math.max(1, activeDays / 30);
      }

      const avgPerMonth = soldQty > 0 ? (soldQty / spanMonths) : 0;
      const baseNeed = avgPerMonth * leadMonths;
      const totalNeed = avgPerMonth > 0 ? Math.max(1, Math.ceil(baseNeed * (1 + bufferPct / 100))) : 0;
      const orderPlan = Math.max(0, totalNeed - curStock);

      return {
        med: m,
        id: m.id,
        sku: m.sku,
        name: m.name,
        unitLbl,
        soldQty,
        retQty,
        activeDays,
        spanMonths,
        avgPerMonth,
        totalNeed,
        curStock,
        orderPlan,
        leadMonths,
        bufferPct
      };
    });
}

function orderSingleConsumptionItemToSp(medId, customBaseQty = 0) {
  const m = (state?.medicines || []).find(x => String(x.id) === String(medId));
  if (!m) {
    showToast('Data obat tidak ditemukan.', 'error');
    return;
  }
  let neededBase = Math.max(0, Number(customBaseQty) || 0);
  if (neededBase <= 0) {
    const rows = computeConsumptionAnalysisRows('');
    const found = rows.find(r => String(r.id) === String(m.id));
    neededBase = found && found.orderPlan > 0 ? found.orderPlan : 1;
  }
  const factor = getMedUnitFactor(m);
  const spUnit = factor > 1 ? getMedPurchaseUnitName(m) : getMedSellUnitName(m);
  const qtyInSpUnit = factor > 1 ? Math.max(1, Math.ceil(neededBase / factor)) : Math.max(1, Math.ceil(neededBase));

  if (!Array.isArray(spDraftItems)) spDraftItems = [];
  const existing = spDraftItems.find(i => String(i.medicineId) === String(m.id));
  if (existing) {
    existing.qtyOrdered = Math.max(Number(existing.qtyOrdered) || 0, qtyInSpUnit);
  } else {
    spDraftItems.push({
      medicineId: m.id,
      sku: m.sku,
      name: m.name,
      unit: spUnit,
      sellUnit: getMedSellUnitName(m),
      unitConversion: factor,
      qtyOrdered: qtyInSpUnit,
      qtyReceived: 0,
      defaultBuyPrice: Number(m.buyPrice) || 0
    });
  }

  if (typeof renderParetoAndMinMax === 'function') {
    renderParetoAndMinMax();
  }
  if (typeof renderPurchaseOrdersView === 'function') {
    renderPurchaseOrdersView();
  }
  showToast(`${m.name} (${qtyInSpUnit} ${spUnit}) masuk ke draf Surat Pesanan.`, 'success');
}

function createSpFromConsumptionPlan() {
  const rows = computeConsumptionAnalysisRows('');
  const toOrder = rows.filter(r => r.orderPlan > 0);
  if (!toOrder.length) {
    showToast('Tidak ada obat dengan rencana pengadaan > 0.', 'info');
    return;
  }
  if (!Array.isArray(spDraftItems)) spDraftItems = [];
  let added = 0;
  toOrder.forEach(r => {
    const m = r.med;
    const factor = getMedUnitFactor(m);
    const spUnit = factor > 1 ? getMedPurchaseUnitName(m) : getMedSellUnitName(m);
    const qtyInSpUnit = factor > 1 ? Math.max(1, Math.ceil(r.orderPlan / factor)) : Math.max(1, Math.ceil(r.orderPlan));
    const existing = spDraftItems.find(i => String(i.medicineId) === String(m.id));
    if (existing) {
      existing.qtyOrdered = Math.max(Number(existing.qtyOrdered) || 0, qtyInSpUnit);
    } else {
      spDraftItems.push({
        medicineId: m.id,
        sku: m.sku,
        name: m.name,
        unit: spUnit,
        sellUnit: getMedSellUnitName(m),
        unitConversion: factor,
        qtyOrdered: qtyInSpUnit,
        qtyReceived: 0,
        defaultBuyPrice: Number(m.buyPrice) || 0
      });
    }
    added += 1;
  });
  if (typeof renderParetoAndMinMax === 'function') {
    renderParetoAndMinMax();
  }
  if (typeof renderPurchaseOrdersView === 'function') {
    renderPurchaseOrdersView();
  }
  showToast(`${added} obat dari rencana pengadaan masuk ke draf Surat Pesanan.`, 'success');
}

function computeDeathStockRows(searchQuery = '', minIdleDays = 90) {
  const dq = String(searchQuery || '').trim().toLowerCase();
  const threshold = Math.max(1, parseInt(minIdleDays, 10) || 90);
  const allMeds = Array.isArray(state?.medicines) ? state.medicines : [];
  const txArr = Array.isArray(state?.transactions) ? state.transactions : [];

  const medById = new Map();
  const medBySku = new Map();
  const medByName = new Map();
  allMeds.forEach(m => {
    if (!m) return;
    if (m.id !== undefined && m.id !== null) medById.set(String(m.id), String(m.id));
    if (m.sku) medBySku.set(String(m.sku).trim().toLowerCase(), String(m.id));
    if (m.name) medByName.set(String(m.name).trim().toLowerCase(), String(m.id));
  });

  const resolveMedId = (it) => {
    if (!it || it.isServiceFee || (Number(it.qty) || 0) <= 0) return '';
    const iid = String(it.id || it.medicineId || '');
    if (iid && medById.has(iid)) return medById.get(iid);
    const isku = String(it.sku || '').trim().toLowerCase();
    if (isku && medBySku.has(isku)) return medBySku.get(isku);
    const iname = String(it.name || it.medicineName || '').trim().toLowerCase();
    if (iname && medByName.has(iname)) return medByName.get(iname);
    return iid;
  };

  const lastSaleMap = new Map();
  txArr.forEach(trx => {
    const dStr = String(trx?.date || '').slice(0, 10);
    if (!dStr) return;
    (trx?.items || []).forEach(it => {
      const mid = resolveMedId(it);
      if (!mid) return;
      const prev = lastSaleMap.get(mid);
      if (!prev || dStr > prev) {
        lastSaleMap.set(mid, dStr);
      }
    });
  });

  const todayIso = typeof getTodayISO === 'function' ? getTodayISO() : new Date().toISOString().slice(0, 10);
  const todayMs = new Date(todayIso + 'T00:00:00').getTime();

  return allMeds
    .filter(m => (Number(m.stock) || 0) > 0)
    .filter(m => !dq || String(m.name || '').toLowerCase().includes(dq) || String(m.sku || '').toLowerCase().includes(dq))
    .map(m => {
      const mid = String(m.id);
      const lastSaleDate = lastSaleMap.get(mid) || '';
      const hasSaleRecord = Boolean(lastSaleDate);
      let idleDays = threshold + 30;
      if (hasSaleRecord) {
        const saleMs = new Date(lastSaleDate + 'T00:00:00').getTime();
        if (Number.isFinite(saleMs) && Number.isFinite(todayMs)) {
          idleDays = Math.max(0, Math.round((todayMs - saleMs) / 86400000));
        }
      }
      const stockQty = Number(m.stock) || 0;
      const unitLbl = typeof getMedSellUnitName === 'function' ? getMedSellUnitName(m) : (m.sellUnit || m.unit || 'Strip');
      const unitCost = Number(m.buyPrice ?? m.costPrice ?? 0) || 0;
      const deadValue = stockQty * unitCost;
      return {
        med: m,
        id: m.id,
        sku: m.sku,
        name: m.name,
        unitLbl,
        stockQty,
        lastSaleDate,
        hasSaleRecord,
        idleDays,
        deadValue
      };
    })
    .filter(r => r.idleDays >= threshold)
    .sort((a, b) => (b.idleDays - a.idleDays) || (b.deadValue - a.deadValue));
}

function computeFormulaMinMaxForMedicine(med) {
  const txArr = Array.isArray(state?.transactions) ? state.transactions : [];
  const retArr = Array.isArray(state?.returns) ? state.returns : [];
  const medId = String(med?.id || '');
  const medNameLow = String(med?.name || '').trim().toLowerCase();
  const medSkuLow = String(med?.sku || '').trim().toLowerCase();
  const unitFactor = getMedUnitFactor(med);
  const { leadTimeDays, safetyDays, cycleDays } = getMinMaxGlobalParams();

  const matchesItem = (it) => {
    if (!it || it.isServiceFee) return false;
    const iid = String(it.id || it.medicineId || '');
    if (medId && iid && iid === medId) return true;
    const isku = String(it.sku || '').trim().toLowerCase();
    if (medSkuLow && isku && isku === medSkuLow) return true;
    const iname = String(it.name || it.medicineName || '').trim().toLowerCase();
    if (medNameLow && iname && iname === medNameLow) return true;
    return false;
  };

  // Hitung total penjualan kotor (dalam satuan jual) & rentang hari transaksi obat
  let grossSold = 0;
  const saleDates = [];
  let txCount = 0;
  txArr.forEach(trx => {
    if (!Array.isArray(trx?.items)) return;
    let matchedQty = 0;
    trx.items.forEach(it => {
      if (matchesItem(it)) {
        const factor = (it.unitMode === 'purchase') ? unitFactor : 1;
        matchedQty += Math.max(0, Number(it.qty) || 0) * factor;
      }
    });
    if (matchedQty > 0) {
      grossSold += matchedQty;
      txCount += 1;
      if (trx.date) saleDates.push(String(trx.date).slice(0, 10));
    }
  });

  // Kurangkan Retur Penjualan agar rata-rata konsumsi memakai penjualan bersih
  let returnQty = 0;
  retArr.forEach(ret => {
    if (!ret || (ret.type || 'Retur Penjualan') !== 'Retur Penjualan') return;
    if (matchesItem(ret)) {
      returnQty += Math.max(0, Number(ret.qty) || 0);
    }
  });
  const totalSold = Math.max(0, grossSold - returnQty);
  const hasSales = totalSold > 0 && saleDates.length > 0;

  // Tentukan rentang hari aktif penjualan (minimal 7 hari bila ada transaksi, maksimal 90 hari)
  let activeDays = 30;
  if (hasSales) {
    const sortedD = saleDates.filter(Boolean).sort();
    const firstMs = new Date(sortedD[0] + 'T00:00:00').getTime();
    const lastMs = new Date(sortedD[sortedD.length - 1] + 'T00:00:00').getTime();
    const todayMs = new Date(getTodayISO() + 'T00:00:00').getTime();
    const spanFromFirst = Number.isFinite(firstMs) && Number.isFinite(todayMs)
      ? Math.max(1, Math.round((todayMs - firstMs) / 86400000) + 1)
      : 30;
    const spanBetween = (Number.isFinite(firstMs) && Number.isFinite(lastMs))
      ? Math.round((lastMs - firstMs) / 86400000) + 1
      : 1;
    activeDays = Math.max(7, Math.min(90, Math.max(spanFromFirst, spanBetween)));
  }

  const missingReasons = [];
  if (!hasSales) {
    missingReasons.push('belum ada riwayat penjualan bersih');
  } else if (txCount < 2 || activeDays < 7) {
    missingReasons.push('riwayat penjualan masih sedikit');
  }

  if (!hasSales) {
    return {
      isComplete: false,
      minStock: 0,
      maxStock: 0,
      safetyStock: 0,
      safetyDays,
      avgDailySales: 0,
      leadTimeDays,
      cycleDays,
      activeDays: 0,
      totalSold: 0,
      missingNote: `Data kurang: ${missingReasons.join(' & ')}.`
    };
  }

  const avgDailySales = totalSold / activeDays;
  const safetyStock = safetyDays > 0 ? Math.max(1, Math.ceil(avgDailySales * safetyDays)) : 0;
  const minStock = Math.max(1, Math.ceil((avgDailySales * leadTimeDays) + safetyStock));
  const maxStock = Math.max(minStock + 1, Math.ceil(minStock + (avgDailySales * cycleDays)));

  return {
    isComplete: missingReasons.length === 0,
    minStock,
    maxStock,
    safetyStock,
    safetyDays,
    avgDailySales,
    leadTimeDays,
    cycleDays,
    activeDays,
    totalSold,
    missingNote: missingReasons.length ? `Data kurang: ${missingReasons.join(' & ')}.` : ''
  };
}

function updateMedicineModalMinMaxPreview(med) {
  const box = document.getElementById('med-minmax-auto-preview');
  if (!box) return;
  if (!med) {
    box.textContent = 'Otomatis dihitung dari rata-rata penjualan, Lead Time, Safety Stock & Siklus Order';
    return;
  }
  const calc = computeFormulaMinMaxForMedicine(med);
  if (calc.minStock > 0 || calc.maxStock > 0) {
    box.innerHTML = `Min: <strong class="mx-1 tabular-nums">${calc.minStock}</strong> • Maks: <strong class="mx-1 tabular-nums">${calc.maxStock}</strong>${calc.missingNote ? ` <span class="text-amber-600 dark:text-amber-400 ml-1">(${escapeHtml(calc.missingNote)})</span>` : ''}`;
  } else {
    box.innerHTML = `<span class="text-amber-600 dark:text-amber-400">${escapeHtml(calc.missingNote || 'Data perhitungan masih kurang.')}</span>`;
  }
}

function getEffectiveMinMax(med) {
  const calc = computeFormulaMinMaxForMedicine(med);
  return {
    minStock: calc.minStock,
    maxStock: calc.maxStock,
    safetyStock: calc.safetyStock,
    safetyDays: calc.safetyDays,
    isComplete: calc.isComplete,
    missingNote: calc.missingNote,
    avgDailySales: calc.avgDailySales,
    leadTimeDays: calc.leadTimeDays,
    cycleDays: calc.cycleDays
  };
}

function onParetoPeriodChange() {
  const mode = document.getElementById('pareto-period-select')?.value || 'all';
  const wrap = document.getElementById('pareto-custom-date-wrap');
  if (wrap) {
    wrap.classList.toggle('hidden', mode !== 'custom');
  }
  renderParetoAndMinMax();
}

function resetParetoDateFilter() {
  const fromEl = document.getElementById('pareto-date-from');
  const toEl = document.getElementById('pareto-date-to');
  const fromDisp = document.getElementById('pareto-date-from-display');
  const toDisp = document.getElementById('pareto-date-to-display');
  if (fromEl) fromEl.value = '';
  if (toEl) toEl.value = '';
  if (fromDisp) fromDisp.value = '';
  if (toDisp) toDisp.value = '';
  renderParetoAndMinMax();
}

function isDateInParetoPeriod(isoDateStr, periodMode, startIso, endIso) {
  if (!periodMode || periodMode === 'all') return true;
  const dStr = String(isoDateStr || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dStr)) return false;

  const todayStr = getTodayISO();
  if (periodMode === 'today') {
    return dStr === todayStr;
  }
  if (periodMode === 'this_month') {
    return dStr.slice(0, 7) === todayStr.slice(0, 7);
  }
  if (periodMode === '7d' || periodMode === '30d') {
    const days = periodMode === '7d' ? 6 : 29;
    const endMs = new Date(todayStr + 'T00:00:00').getTime();
    const startMs = endMs - days * 86400000;
    const curMs = new Date(dStr + 'T00:00:00').getTime();
    return curMs >= startMs && curMs <= endMs;
  }
  if (periodMode === 'custom') {
    if (startIso && dStr < startIso) return false;
    if (endIso && dStr > endIso) return false;
    return true;
  }
  return true;
}

function updateParetoSummaryBanner(rows, periodMode, startIso, endIso) {
  const infoEl = document.getElementById('pareto-summary-info');
  if (!infoEl) return;
  const list = Array.isArray(rows) ? rows : [];
  const activeItems = list.filter(r => (Number(r.value) || 0) > 0);
  const totalNet = activeItems.reduce((s, r) => s + (Number(r.value) || 0), 0);
  const totalRet = list.reduce((s, r) => s + (Number(r.returnValue) || 0), 0);
  const countA = activeItems.filter(r => r.abcClass === 'A').length;
  const countB = activeItems.filter(r => r.abcClass === 'B').length;
  const countC = activeItems.filter(r => r.abcClass === 'C').length;
  const periodLabels = {
    all: 'Semua Periode',
    today: 'Hari Ini',
    '7d': '7 Hari Terakhir',
    '30d': '30 Hari Terakhir',
    this_month: 'Bulan Ini',
    custom: `Rentang ${startIso ? formatDateDDMMYYYY(startIso) : 'Awal'} s.d. ${endIso ? formatDateDDMMYYYY(endIso) : 'Sekarang'}`
  };
  const pLbl = periodLabels[periodMode] || 'Semua Periode';
  const retText = totalRet > 0 ? ` • Potongan Retur: ${formatRupiah(totalRet)}` : '';
  infoEl.textContent = `Periode: ${pLbl} • Penjualan Bersih: ${formatRupiah(totalNet)}${retText} • Kelas A: ${countA}, B: ${countB}, C: ${countC}`;
}

function getParetoRankedRows(opts = {}) {
  const txArr = Array.isArray(state?.transactions) ? state.transactions : [];
  const retArr = Array.isArray(state?.returns) ? state.returns : [];
  const medArr = Array.isArray(state?.medicines) ? state.medicines : [];

  const periodMode = opts.periodMode || document.getElementById('pareto-period-select')?.value || 'all';
  const startIso = opts.startIso ?? (document.getElementById('pareto-date-from')?.value || '');
  const endIso = opts.endIso ?? (document.getElementById('pareto-date-to')?.value || '');

  const cacheKey = `${txArr.length}|${retArr.length}|${medArr.length}|${periodMode}|${startIso}|${endIso}`;
  if (_paretoCache && _paretoCacheKey === cacheKey) {
    return _paretoCache;
  }

  const medById = new Map();
  const medBySku = new Map();
  const medByName = new Map();
  medArr.forEach(m => {
    if (m.id !== undefined && m.id !== null) medById.set(String(m.id), m);
    if (m.sku) medBySku.set(String(m.sku).trim().toLowerCase(), m);
    if (m.name) medByName.set(String(m.name).trim().toLowerCase(), m);
  });

  const resolveMed = (idVal, skuVal, nameVal) => {
    if (idVal !== undefined && idVal !== null && medById.has(String(idVal))) return medById.get(String(idVal));
    const sKey = String(skuVal || '').trim().toLowerCase();
    if (sKey && medBySku.has(sKey)) return medBySku.get(sKey);
    const nKey = String(nameVal || '').trim().toLowerCase();
    if (nKey && medByName.has(nKey)) return medByName.get(nKey);
    return null;
  };

  const salesMap = new Map();
  medArr.forEach(m => {
    salesMap.set(String(m.id), {
      sku: m.sku,
      name: m.name,
      unit: getMedSellUnitName(m),
      grossQty: 0,
      grossValue: 0,
      returnQty: 0,
      returnValue: 0,
      qty: 0,
      value: 0
    });
  });

  txArr.forEach(trx => {
    if (!isDateInParetoPeriod(trx?.date, periodMode, startIso, endIso)) return;
    (trx.items || []).forEach(it => {
      if (!it || it.isServiceFee) return;
      const medMatch = resolveMed(it.id ?? it.medicineId, it.sku, it.name);
      const key = medMatch ? String(medMatch.id) : String(it.id ?? it.medicineId ?? it.sku ?? it.name ?? '');
      if (!key) return;

      const factor = (it.unitMode === 'purchase' && medMatch) ? getMedUnitFactor(medMatch) : 1;
      const rawQty = Number(it.qty) || 0;
      const baseQty = rawQty * factor;
      const lineTotal = rawQty * (Number(it.sellPrice) || 0);

      const entry = salesMap.get(key) || {
        sku: medMatch?.sku || it.sku || '-',
        name: medMatch?.name || it.name || 'Obat',
        unit: medMatch ? getMedSellUnitName(medMatch) : (it.unit || 'Strip'),
        grossQty: 0,
        grossValue: 0,
        returnQty: 0,
        returnValue: 0,
        qty: 0,
        value: 0
      };
      entry.grossQty += baseQty;
      entry.grossValue += lineTotal;
      entry.qty += baseQty;
      entry.value += lineTotal;
      salesMap.set(key, entry);
    });
  });

  retArr.forEach(ret => {
    if (!ret || (ret.type || 'Retur Penjualan') !== 'Retur Penjualan') return;
    if (!isDateInParetoPeriod(ret?.date, periodMode, startIso, endIso)) return;
    const medMatch = resolveMed(ret.medicineId ?? ret.id, ret.sku, ret.medicineName ?? ret.name);
    const key = medMatch ? String(medMatch.id) : String(ret.medicineId ?? ret.id ?? ret.sku ?? ret.medicineName ?? '');
    if (!key) return;

    const retBaseQty = Math.max(0, Number(ret.qty) || 0);
    const retVal = (Number(ret.value) > 0)
      ? Number(ret.value)
      : retBaseQty * (Number(medMatch?.sellPrice) || 0);

    const entry = salesMap.get(key) || {
      sku: medMatch?.sku || ret.sku || '-',
      name: medMatch?.name || ret.medicineName || 'Obat',
      unit: medMatch ? getMedSellUnitName(medMatch) : (ret.sellUnit || 'Strip'),
      grossQty: 0,
      grossValue: 0,
      returnQty: 0,
      returnValue: 0,
      qty: 0,
      value: 0
    };
    entry.returnQty += retBaseQty;
    entry.returnValue += retVal;
    entry.qty = Math.max(0, entry.grossQty - entry.returnQty);
    entry.value = Math.max(0, entry.grossValue - entry.returnValue);
    salesMap.set(key, entry);
  });

  const ranked = [...salesMap.values()].sort((a, b) => (b.value - a.value) || (b.qty - a.qty));
  const grandVal = ranked.reduce((s, r) => s + r.value, 0);
  let running = 0;

  const outRows = ranked.map((r, idx) => {
    running += r.value;
    const cumPct = grandVal > 0 ? (running / grandVal) * 100 : 0;
    const abcClass = r.value <= 0 ? 'C' : (cumPct <= 80 ? 'A' : cumPct <= 95 ? 'B' : 'C');
    const badge = abcClass === 'A'
      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
      : abcClass === 'B'
        ? 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';

    return {
      rank: idx + 1,
      sku: r.sku,
      name: r.name,
      unit: r.unit || 'Strip',
      grossQty: r.grossQty,
      grossValue: r.grossValue,
      returnQty: r.returnQty,
      returnValue: r.returnValue,
      qty: r.qty,
      value: r.value,
      cumPct,
      abcClass,
      badge
    };
  });

  _paretoCache = outRows;
  _paretoCacheKey = cacheKey;
  return outRows;
}
function renderParetoAndMinMax() {
  if (typeof syncAnalysisTabUI === 'function') syncAnalysisTabUI();
  if (typeof syncMinMaxParamInputsFromSettings === 'function') syncMinMaxParamInputsFromSettings();
  const medArr = Array.isArray(state?.medicines) ? state.medicines : [];
  const medById = new Map(medArr.map(m => [String(m.id), m]));
  const txArr = Array.isArray(state?.transactions) ? state.transactions : [];

  const periodMode = document.getElementById('pareto-period-select')?.value || 'all';
  const startIso = document.getElementById('pareto-date-from')?.value || '';
  const endIso = document.getElementById('pareto-date-to')?.value || '';
  const allPareto = getParetoRankedRows({ periodMode, startIso, endIso });
  updateParetoSummaryBanner(allPareto, periodMode, startIso, endIso);

  const paretoSearch = String(document.getElementById('pareto-search-input')?.value || '').trim().toLowerCase();
  const paretoRows = allPareto.filter(r => {
    if (!paretoSearch) return true;
    return String(r.name || '').toLowerCase().includes(paretoSearch) ||
      String(r.sku || '').toLowerCase().includes(paretoSearch) ||
      String(r.abcClass || '').toLowerCase() === paretoSearch;
  });
  const paretoTbody = document.getElementById('pareto-tbody');
  if (paretoTbody) {
    paretoTbody.innerHTML = paretoRows.length ? paretoRows.map(r => {
      const unitLbl = r.unit || (medById.get(String(r.sku)) ? getMedSellUnitName(medById.get(String(r.sku))) : 'Strip');
      const retBadge = r.returnQty > 0
        ? `<div class="text-[10px] font-medium text-rose-600 dark:text-rose-400">Retur: -${Number(r.returnQty).toLocaleString('id-ID')} ${escapeHtml(unitLbl)} (-${formatRupiah(r.returnValue)})</div>`
        : '';
      return `
        <tr>
          <td class="py-2 pr-2 text-xs tabular-nums text-center">${r.rank}</td>
          <td class="py-2 px-2 font-mono text-xs text-center">${escapeHtml(r.sku)}</td>
          <td class="py-2 px-2 font-semibold text-left col-med-name">
            <div>${escapeHtml(r.name)}</div>
            ${retBadge}
          </td>
          <td class="py-2 px-2 text-xs text-slate-600 dark:text-slate-300 text-center">${escapeHtml(unitLbl)}</td>
          <td class="py-2 px-2 tabular-nums text-center">${Number(r.qty || 0).toLocaleString('id-ID')} ${escapeHtml(unitLbl)}</td>
          <td class="py-2 px-2 tabular-nums font-bold text-center">${formatRupiah(r.value)}</td>
          <td class="py-2 px-2 tabular-nums text-xs text-center">${Number(r.cumPct || 0).toFixed(1)}%</td>
          <td class="py-2 pl-2 text-center"><span class="px-2 py-0.5 rounded-full text-xs font-bold ${r.badge}">${r.abcClass}</span></td>
        </tr>
      `;
    }).join('') : `<tr><td colspan="8" class="py-6 text-center text-xs text-slate-400">Tidak ada data analisis Pareto pada periode ini.</td></tr>`;
  }

  const mmSearch = String(document.getElementById('minmax-search-input')?.value || '').trim().toLowerCase();
  const mmList = medArr.filter(m => {
    if (!mmSearch) return true;
    return String(m.name || '').toLowerCase().includes(mmSearch) || String(m.sku || '').toLowerCase().includes(mmSearch);
  });
  const mmTbody = document.getElementById('minmax-tbody');
  if (mmTbody) {
    const spInfoMap = getActiveSpInfoMap();
    mmTbody.innerHTML = mmList.length ? mmList.map(m => {
      const stock = Number(m.stock) || 0;
      const unitLbl = getMedSellUnitName(m);
      const mm = getEffectiveMinMax(m);
      const minS = mm.minStock;
      const maxS = mm.maxStock;
      const stInfo = getStockStatus(m);
      const rec = (minS > 0 && stock <= minS) ? Math.max(1, maxS - stock) : 0;
      const activeSpList = getActiveSpInfoForMedicine(m, spInfoMap);
      const spBadgeHtml = activeSpList.length
        ? `<div class="mt-1 flex flex-wrap items-center gap-1">${activeSpList.map(sp =>
            `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${sp.isDraft ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300' : 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300'}">Sudah di SP: ${escapeHtml(sp.label)} (${escapeHtml(sp.statusText)})</span>`
          ).join('')}</div>`
        : '';
      const formulaSub = (mm.avgDailySales > 0)
        ? `<div class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Rata-rata: ${Number(mm.avgDailySales).toFixed(2)} ${escapeHtml(unitLbl)}/hr • LT: ${mm.leadTimeDays} hr • SS: ${mm.safetyStock} ${escapeHtml(unitLbl)} (${mm.safetyDays} hr) • Siklus: ${mm.cycleDays} hr</div>`
        : '';
      const noteHtml = mm.missingNote
        ? `<div class="text-[11px] text-amber-600 dark:text-amber-400 mt-0.5">${escapeHtml(mm.missingNote)}</div>`
        : '';
      const reorderBtnClass = rec > 0
        ? 'bg-brand-600 hover:bg-brand-700 text-white shadow-sm'
        : 'bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200';
      return `
        <tr>
          <td class="py-2.5 px-2 font-mono text-xs font-semibold align-middle text-center">${escapeHtml(m.sku)}</td>
          <td class="py-2.5 px-2 font-semibold align-middle text-left col-med-name">
            <div>${escapeHtml(m.name)}</div>
            ${formulaSub}
            ${noteHtml}
            ${spBadgeHtml}
          </td>
          <td class="py-2.5 px-2 text-xs text-slate-600 dark:text-slate-300 align-middle text-center">${escapeHtml(unitLbl)}</td>
          <td class="py-2.5 px-2 tabular-nums font-bold align-middle text-center">${stock.toLocaleString('id-ID')} ${escapeHtml(unitLbl)}</td>
          <td class="py-2.5 px-2 tabular-nums align-middle text-center">${minS > 0 ? `${minS.toLocaleString('id-ID')} ${escapeHtml(unitLbl)}` : '-'}</td>
          <td class="py-2.5 px-2 tabular-nums align-middle text-center">${maxS > 0 ? `${maxS.toLocaleString('id-ID')} ${escapeHtml(unitLbl)}` : '-'}</td>
          <td class="py-2.5 px-2 align-middle text-center"><span class="inline-block px-2 py-0.5 rounded-full text-xs font-bold ${stInfo.badgeClass}">${escapeHtml(stInfo.label)}</span></td>
          <td class="py-2.5 px-2 text-center tabular-nums font-bold align-middle ${rec > 0 ? 'text-amber-600' : 'text-slate-400'}">${rec > 0 ? '+' + rec.toLocaleString('id-ID') + ' ' + escapeHtml(unitLbl) : '-'}</td>
          <td class="py-2.5 px-2 align-middle text-center">
            <button type="button" onclick="reorderSingleMedicineToSp('${escapeHtml(m.id)}')"
              class="inline-flex items-center justify-center px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${reorderBtnClass}">
              Reorder
            </button>
          </td>
        </tr>
      `;
    }).join('') : `<tr><td colspan="9" class="py-6 text-center text-xs text-slate-400">Tidak ada data obat.</td></tr>`;
  }

  const consTbody = document.getElementById('consumption-tbody');
  if (consTbody) {
    const consSearch = String(document.getElementById('consumption-search-input')?.value || '').trim().toLowerCase();
    const consList = computeConsumptionAnalysisRows(consSearch);
    const spInfoMap = getActiveSpInfoMap();

    consTbody.innerHTML = consList.length ? consList.map(r => {
      const unitLbl = r.unitLbl;
      const activeSpList = getActiveSpInfoForMedicine(r.med, spInfoMap);
      const spBadgeHtml = activeSpList.length
        ? `<div class="mt-1 flex flex-wrap items-center gap-1">${activeSpList.map(sp =>
            `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${sp.isDraft ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300' : 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300'}">Sudah di SP: ${escapeHtml(sp.label)} (${escapeHtml(sp.statusText)})</span>`
          ).join('')}</div>`
        : '';
      const subFormula = r.soldQty > 0
        ? `<div class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Periode: ${r.leadMonths} bln • Buffer: ${r.bufferPct}% • Basis: ${Math.round(r.activeDays)} hr</div>`
        : `<div class="text-[11px] text-amber-600 dark:text-amber-400 mt-0.5">Data kurang: belum ada riwayat penjualan bersih.</div>`;
      const orderBtnClass = r.orderPlan > 0
        ? 'bg-brand-600 hover:bg-brand-700 text-white shadow-sm'
        : 'bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200';
      return `
        <tr>
          <td class="py-2.5 px-2 font-mono text-xs font-semibold align-middle text-center">${escapeHtml(r.sku)}</td>
          <td class="py-2.5 px-2 font-semibold align-middle text-left col-med-name">
            <div>${escapeHtml(r.name)}</div>
            ${subFormula}
            ${spBadgeHtml}
          </td>
          <td class="py-2.5 px-2 text-xs text-slate-600 dark:text-slate-300 align-middle text-center">${escapeHtml(unitLbl)}</td>
          <td class="py-2.5 px-2 tabular-nums align-middle text-center">${r.soldQty.toLocaleString('id-ID')} ${escapeHtml(unitLbl)}</td>
          <td class="py-2.5 px-2 tabular-nums align-middle text-center">${r.avgPerMonth > 0 ? Number(r.avgPerMonth).toFixed(1) + ' ' + escapeHtml(unitLbl) : '-'}</td>
          <td class="py-2.5 px-2 tabular-nums font-semibold align-middle text-center">${r.totalNeed > 0 ? r.totalNeed.toLocaleString('id-ID') + ' ' + escapeHtml(unitLbl) : '-'}</td>
          <td class="py-2.5 px-2 tabular-nums font-bold align-middle text-center">${r.curStock.toLocaleString('id-ID')} ${escapeHtml(unitLbl)}</td>
          <td class="py-2.5 px-2 text-center tabular-nums font-bold align-middle ${r.orderPlan > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}">${r.orderPlan > 0 ? '+' + r.orderPlan.toLocaleString('id-ID') + ' ' + escapeHtml(unitLbl) : '-'}</td>
          <td class="py-2.5 px-2 align-middle text-center">
            <button type="button" onclick="orderSingleConsumptionItemToSp('${escapeHtml(r.id)}', ${r.orderPlan})"
              class="inline-flex items-center justify-center px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${orderBtnClass}">
              Reorder
            </button>
          </td>
        </tr>
      `;
    }).join('') : `<tr><td colspan="9" class="py-6 text-center text-xs text-slate-400">Tidak ada data perencanaan obat.</td></tr>`;
  }

  const deathTbody = document.getElementById('deathstock-tbody');
  if (deathTbody) {
    const minIdleDays = Math.max(1, parseInt(document.getElementById('deathstock-days-select')?.value, 10) || 90);
    const deathSearch = String(document.getElementById('deathstock-search-input')?.value || '').trim().toLowerCase();
    const deathRows = computeDeathStockRows(deathSearch, minIdleDays);
    const dsInfoEl = document.getElementById('deathstock-summary-info');
    if (dsInfoEl) {
      const totalDeadVal = deathRows.reduce((s, r) => s + (Number(r.deadValue) || 0), 0);
      dsInfoEl.textContent = `${deathRows.length.toLocaleString('id-ID')} item • Total Nilai Stok Mati: ${formatRupiah(totalDeadVal)}`;
    }

    deathTbody.innerHTML = deathRows.length ? deathRows.map(r => {
      const lastTrxLbl = r.hasSaleRecord ? formatDateDDMMYYYY(r.lastSaleDate) : 'Belum pernah terjual';
      const idleLbl = r.hasSaleRecord ? `${r.idleDays.toLocaleString('id-ID')} hari` : '-';
      return `
        <tr>
          <td class="py-2.5 px-2 font-mono text-xs font-semibold align-middle text-center">${escapeHtml(r.sku)}</td>
          <td class="py-2.5 px-2 font-semibold align-middle text-left col-med-name">
            <div>${escapeHtml(r.name)}</div>
          </td>
          <td class="py-2.5 px-2 text-xs text-slate-600 dark:text-slate-300 align-middle text-center">${escapeHtml(r.unitLbl)}</td>
          <td class="py-2.5 px-2 tabular-nums font-bold align-middle text-center">${r.stockQty.toLocaleString('id-ID')} ${escapeHtml(r.unitLbl)}</td>
          <td class="py-2.5 px-2 text-xs tabular-nums align-middle text-center">${escapeHtml(lastTrxLbl)}</td>
          <td class="py-2.5 px-2 tabular-nums font-semibold ${r.hasSaleRecord ? 'text-rose-600 dark:text-rose-400' : 'text-slate-400'} align-middle text-center">${idleLbl}</td>
          <td class="py-2.5 px-2 tabular-nums font-bold align-middle text-center">${formatRupiah(r.deadValue)}</td>
        </tr>
      `;
    }).join('') : `<tr><td colspan="7" class="py-6 text-center text-xs text-slate-400">Tidak ada obat yang memenuhi kriteria Death Stock.</td></tr>`;
  }
}

/**
 * =========================================================================
 * LAPORAN (HASIL SO, SISA STOK, OMSET HARIAN, BULANAN, TAHUNAN)
 * =========================================================================
 */
    function dedupeReportRows(rows, keyFn) {
  if (!Array.isArray(rows) || rows.length <= 1) return Array.isArray(rows) ? rows.slice() : [];
  const seen = new Set();
  const out = [];
  for (const r of rows) {
    if (!r || typeof r !== 'object') continue;
    const k = typeof keyFn === 'function' ? String(keyFn(r)) : JSON.stringify(r);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(r);
  }
  return out;
}

function setActiveReportTab(tab) {
  activeReportTab = tab;
  renderActiveReport();
}

function populateReportYearFilter() {
  const sel = document.getElementById('rep-year-filter');
  if (!sel) return;
  const prev = sel.value;
  const years = new Set([String(new Date().getFullYear())]);
  state.transactions.forEach(t => { if (t.date) years.add(String(t.date).slice(0, 4)); });
  state.stockOpnames.forEach(s => { if (s.date) years.add(String(s.date).slice(0, 4)); });
  const sorted = [...years].sort().reverse();
  sel.innerHTML = `<option value="">Semua Tahun</option>` + sorted.map(y => `<option value="${y}">${y}</option>`).join('');
  if (prev && sorted.includes(prev)) sel.value = prev;
}

function renderActiveReport() {
  populateReportYearFilter();

  document.querySelectorAll('.report-tab-btn').forEach(btn => {
    const active = btn.getAttribute('data-report-tab') === activeReportTab;
    btn.className = `report-tab-btn px-3 py-1.5 rounded-xl text-xs font-semibold transition ${active ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`;
  });

  const _finCtrlBar = document.getElementById('rep-finance-controls-bar');
  if (_finCtrlBar) _finCtrlBar.classList.toggle('hidden', activeReportTab !== 'finance');
  const _repPnlWrap = document.getElementById('rep-pnl-statement-wrap');
  if (_repPnlWrap && activeReportTab !== 'finance') _repPnlWrap.classList.add('hidden');

  const dateFrom = document.getElementById('rep-date-from').value;
  const dateTo = document.getElementById('rep-date-to').value;
  const yearFilter = document.getElementById('rep-year-filter').value;
  const q = (document.getElementById('rep-search-filter').value || '').toLowerCase().trim();

  const cardsEl = document.getElementById('report-summary-cards');
  const headEl = document.getElementById('report-table-head');
  const bodyEl = document.getElementById('report-table-body');
  const footEl = document.getElementById('report-table-foot');
  const headingEl = document.getElementById('report-active-heading');
  const countEl = document.getElementById('report-row-count');
  setReportSummaryGridCols(cardsEl, 4);

  if (activeReportTab === 'so') {
    headingEl.textContent = 'Hasil Stock Opname';
    const rows = dedupeReportRows(state.stockOpnames.filter(s => {
      const okDate = isDateInRange(s.date, dateFrom, dateTo);
      const okYear = !yearFilter || String(s.date || '').startsWith(yearFilter);
      const okQ = !q || String(s.medicineName).toLowerCase().includes(q) || String(s.sku).toLowerCase().includes(q);
      return okDate && okYear && okQ;
    }), r => r.id ? `id:${r.id}` : `${r.date}|${r.medicineId || r.sku}|${r.systemStock}|${r.physicalStock}|${r.variance}|${r.notes || ''}`);

    const totSys = rows.reduce((a, r) => a + (Number(r.systemStock) || 0), 0);
    const totPhys = rows.reduce((a, r) => a + (Number(r.physicalStock) || 0), 0);
    const totVar = rows.reduce((a, r) => a + (Number(r.variance) || 0), 0);
    const totImp = rows.reduce((a, r) => a + (Number(r.valueImpact) || 0), 0);

    cardsEl.innerHTML = `
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Item</span><p class="text-base font-extrabold tabular-nums">${rows.length}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Sistem</span><p class="text-base font-extrabold tabular-nums">${totSys}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Fisik</span><p class="text-base font-extrabold tabular-nums">${totPhys}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Dampak</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(totImp)}</p></div>
    `;

    headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">Tanggal</th><th class="py-2 px-3 text-center">SKU</th><th class="py-2 px-3 text-left col-med-name">Obat</th><th class="py-2 px-3 text-center">Sistem</th><th class="py-2 px-3 text-center">Fisik</th><th class="py-2 px-3 text-center">Selisih</th><th class="py-2 px-3 text-center">Dampak</th></tr>`;
    bodyEl.innerHTML = rows.length ? rows.map(r => `
      <tr>
        <td class="py-2 px-3 text-xs tabular-nums text-center">${escapeHtml(formatDateDDMMYYYY(r.date))}</td>
        <td class="py-2 px-3 font-mono text-xs text-center">${escapeHtml(r.sku)}</td>
        <td class="py-2 px-3 font-semibold text-left col-med-name">${escapeHtml(r.medicineName)}</td>
        <td class="py-2 px-3 tabular-nums text-center">${Number(r.systemStock) || 0}</td>
        <td class="py-2 px-3 tabular-nums font-bold text-center">${Number(r.physicalStock) || 0}</td>
        <td class="py-2 px-3 tabular-nums font-bold text-center">${Number(r.variance) || 0}</td>
        <td class="py-2 px-3 tabular-nums font-bold text-center">${formatRupiah(r.valueImpact)}</td>
      </tr>
    `).join('') : `<tr><td colspan="7" class="py-6 text-center text-xs text-slate-400">Tidak ada data.</td></tr>`;

    footEl.innerHTML = `<tr><td colspan="3" class="py-2 px-3 text-right">Total</td><td class="py-2 px-3 tabular-nums text-center">${totSys}</td><td class="py-2 px-3 tabular-nums text-center">${totPhys}</td><td class="py-2 px-3 tabular-nums text-center">${totVar}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totImp)}</td></tr>`;
    countEl.textContent = `${rows.length} baris`;
  } else if (activeReportTab === 'stock') {
    headingEl.textContent = 'Sisa Stok';
    const rows = dedupeReportRows(state.medicines.filter(m =>
      !q || String(m.name).toLowerCase().includes(q) || String(m.sku).toLowerCase().includes(q) || String(m.category).toLowerCase().includes(q)
    ), m => m.id ? `id:${m.id}` : `sku:${m.sku}|name:${m.name}`);
    const totQty = rows.reduce((s, m) => s + (Number(m.stock) || 0), 0);
    const totBuy = rows.reduce((s, m) => s + ((Number(m.stock) || 0) * (Number(m.buyPrice) || 0)), 0);
    const totSell = rows.reduce((s, m) => s + ((Number(m.stock) || 0) * (Number(m.sellPrice) || 0)), 0);

    cardsEl.innerHTML = `
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Item</span><p class="text-base font-extrabold tabular-nums">${rows.length}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Unit</span><p class="text-base font-extrabold tabular-nums">${totQty}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Nilai Beli</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(totBuy)}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Nilai Jual</span><p class="text-base font-extrabold text-brand-600 tabular-nums">${formatRupiah(totSell)}</p></div>
    `;

    headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">SKU</th><th class="py-2 px-3 text-left col-med-name">Obat</th><th class="py-2 px-3 text-center">Golongan</th><th class="py-2 px-3 text-center">Stok</th><th class="py-2 px-3 text-center">Nilai Beli</th><th class="py-2 px-3 text-center">Nilai Jual</th></tr>`;
    bodyEl.innerHTML = rows.length ? rows.map(m => {
      const st = Number(m.stock) || 0;
      return `
        <tr>
          <td class="py-2 px-3 font-mono text-xs text-center">${escapeHtml(m.sku)}</td>
          <td class="py-2 px-3 font-semibold text-left col-med-name">${escapeHtml(m.name)}</td>
          <td class="py-2 px-3 text-xs text-center">${escapeHtml(m.category)}</td>
          <td class="py-2 px-3 tabular-nums font-bold text-center">
            <div>${st} ${escapeHtml(m.unit || 'Strip')}</div>
            ${formatDetailedStockSubHtml(m, st)}
          </td>
          <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(st * (Number(m.buyPrice) || 0))}</td>
          <td class="py-2 px-3 tabular-nums font-bold text-brand-700 dark:text-brand-400 text-center">${formatRupiah(st * (Number(m.sellPrice) || 0))}</td>
        </tr>
      `;
    }).join('') : `<tr><td colspan="6" class="py-6 text-center text-xs text-slate-400">Tidak ada data.</td></tr>`;

    footEl.innerHTML = `<tr><td colspan="3" class="py-2 px-3 text-right">Total</td><td class="py-2 px-3 tabular-nums text-center">${totQty}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totBuy)}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totSell)}</td></tr>`;
    countEl.textContent = `${rows.length} baris`;
  } else if (activeReportTab === 'finance') {
    headingEl.textContent = 'Laporan Keuangan (Omset, Laba Kotor & Laba Bersih)';
    const filteredTx = (state.transactions || []).filter(t => {
      const okDate = isDateInRange(t.date, dateFrom, dateTo);
      const okYear = !yearFilter || String(t.date || '').startsWith(yearFilter);
      const okQ = !q || String(t.customer || '').toLowerCase().includes(q) || String(t.id || '').toLowerCase().includes(q);
      return okDate && okYear && okQ;
    });
    const filteredExp = (state.expenses || []).filter(e => {
      const okDate = isDateInRange(e.date, dateFrom, dateTo);
      const okYear = !yearFilter || String(e.date || '').startsWith(yearFilter);
      const okQ = !q || String(e.title || '').toLowerCase().includes(q) || String(e.category || '').toLowerCase().includes(q);
      return okDate && okYear && okQ;
    });

    const map = new Map();
    filteredTx.forEach(t => {
      const d = String(t.date || '');
      if (!d) return;
      if (!map.has(d)) map.set(d, { date: d, txCount: 0, omset: 0, hpp: 0, expense: 0 });
      const g = map.get(d);
      g.txCount += 1;
      g.omset += Number(t.total) || 0;
      g.hpp += Number(t.hppTotal) || 0;
    });
    (state.returns || []).forEach(ret => {
      if (!ret || (ret.type || 'Retur Penjualan') !== 'Retur Penjualan') return;
      const d = String(ret.date || '');
      if (!d || !isDateInRange(d, dateFrom, dateTo)) return;
      if (yearFilter && !d.startsWith(yearFilter)) return;
      if (q && !String(ret.medicineName || '').toLowerCase().includes(q) && !String(ret.refNo || '').toLowerCase().includes(q) && !String(ret.id || '').toLowerCase().includes(q)) return;
      if (!map.has(d)) map.set(d, { date: d, txCount: 0, omset: 0, hpp: 0, expense: 0 });
      const g = map.get(d);
      g.omset = Math.max(0, g.omset - (Number(ret.value) || 0));
      g.hpp = Math.max(0, g.hpp - getSalesReturnHpp(ret));
    });
    filteredExp.forEach(e => {
      const d = String(e.date || '');
      if (!d) return;
      if (!map.has(d)) map.set(d, { date: d, txCount: 0, omset: 0, hpp: 0, expense: 0 });
      const g = map.get(d);
      g.expense += Number(e.amount) || 0;
    });

    const groups = [...map.values()].sort((a, b) => b.date.localeCompare(a.date));
    const totOmset = groups.reduce((s, g) => s + g.omset, 0);
    const totHpp = groups.reduce((s, g) => s + g.hpp, 0);
    const totGross = totOmset - totHpp;
    const totExp = groups.reduce((s, g) => s + g.expense, 0);
    const totNet = totGross - totExp;

    cardsEl.innerHTML = `
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Omset</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(totOmset)}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Laba Kotor</span><p class="text-base font-extrabold text-brand-700 dark:text-brand-400 tabular-nums">${formatRupiah(totGross)}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Biaya Operasional</span><p class="text-base font-extrabold text-rose-600 tabular-nums">${formatRupiah(totExp)}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Laba Bersih</span><p class="text-base font-extrabold ${totNet >= 0 ? 'text-emerald-600' : 'text-rose-600'} tabular-nums">${formatRupiah(totNet)}</p></div>
    `;

    headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">Tanggal</th><th class="py-2 px-3 text-center">Omset</th><th class="py-2 px-3 text-center">HPP</th><th class="py-2 px-3 text-center">Laba Kotor</th><th class="py-2 px-3 text-center">Biaya Ops</th><th class="py-2 px-3 text-center">Laba Bersih</th></tr>`;
    bodyEl.innerHTML = groups.length ? groups.map(g => {
      const gross = g.omset - g.hpp;
      const net = gross - g.expense;
      return `
        <tr>
          <td class="py-2 px-3 font-bold tabular-nums text-center">${escapeHtml(formatDateDDMMYYYY(g.date))}</td>
          <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(g.omset)}</td>
          <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(g.hpp)}</td>
          <td class="py-2 px-3 tabular-nums font-semibold text-brand-700 dark:text-brand-400 text-center">${formatRupiah(gross)}</td>
          <td class="py-2 px-3 tabular-nums text-rose-600 text-center">${formatRupiah(g.expense)}</td>
          <td class="py-2 px-3 text-center tabular-nums font-extrabold ${net >= 0 ? 'text-emerald-600' : 'text-rose-600'}">${formatRupiah(net)}</td>
        </tr>
      `;
    }).join('') : `<tr><td colspan="6" class="py-6 text-center text-xs text-slate-400">Tidak ada data keuangan pada periode ini.</td></tr>`;

    footEl.innerHTML = `<tr><td class="py-2 px-3 text-center">Total</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totOmset)}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totHpp)}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totGross)}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totExp)}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totNet)}</td></tr>`;
    countEl.textContent = `${groups.length} hari`;
  } else if (activeReportTab === 'fefo_ed') {
    headingEl.textContent = 'Laporan Batch & Kedaluwarsa (FEFO)';
    const rows = (state.medicines || [])
      .filter(m => !q || String(m.name || '').toLowerCase().includes(q) || String(m.sku || '').toLowerCase().includes(q) || String(m.batch || '').toLowerCase().includes(q))
      .sort((a, b) => String(a.expiryDate || '9999-12-31').localeCompare(String(b.expiryDate || '9999-12-31')));
    const nowMs = Date.now();
    const expCount = rows.filter(m => m.expiryDate && new Date(m.expiryDate + 'T23:59:59').getTime() < nowMs).length;
    const nearCount = rows.filter(m => {
      if (!m.expiryDate) return false;
      const d = (new Date(m.expiryDate + 'T23:59:59').getTime() - nowMs) / 86400000;
      return d >= 0 && d <= 90;
    }).length;
    const totHppVal = rows.reduce((s, m) => s + ((Number(m.stock) || 0) * (Number(m.buyPrice) || 0)), 0);

    cardsEl.innerHTML = `
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Total Item</span><p class="text-base font-extrabold tabular-nums">${rows.length}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Dekat ED (&le;90 hr)</span><p class="text-base font-extrabold text-amber-600 tabular-nums">${nearCount}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Sudah ED</span><p class="text-base font-extrabold text-rose-600 tabular-nums">${expCount}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Nilai Stok (HPP)</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(totHppVal)}</p></div>
    `;
    headEl.innerHTML = `<tr><th class="py-2 px-3 text-left col-med-name">Obat</th><th class="py-2 px-3 text-center">No. Batch</th><th class="py-2 px-3 text-center">Tgl ED</th><th class="py-2 px-3 text-center">Status FEFO</th><th class="py-2 px-3 text-center">Stok</th><th class="py-2 px-3 text-center">Nilai HPP</th></tr>`;
    bodyEl.innerHTML = rows.length ? rows.map(m => {
      const st = Number(m.stock) || 0;
      const edRaw = String(m.expiryDate || '');
      let statusTxt = 'Aman';
      let badgeCls = 'bg-emerald-100 text-emerald-700';
      if (edRaw) {
        const diffD = Math.ceil((new Date(edRaw + 'T23:59:59').getTime() - nowMs) / 86400000);
        if (diffD < 0) { statusTxt = 'Kedaluwarsa'; badgeCls = 'bg-rose-100 text-rose-700'; }
        else if (diffD <= 90) { statusTxt = `Prioritas (${diffD} hr)`; badgeCls = 'bg-amber-100 text-amber-800'; }
      }
      return `
        <tr>
          <td class="py-2 px-3 text-left col-med-name"><div class="font-semibold">${escapeHtml(m.name)}</div><div class="font-mono text-[11px] text-slate-500">${escapeHtml(m.sku)}</div></td>
          <td class="py-2 px-3 font-mono text-xs text-center">${escapeHtml(m.batch || '-')}</td>
          <td class="py-2 px-3 text-xs tabular-nums font-semibold text-center">${escapeHtml(edRaw ? formatDateDDMMYYYY(edRaw) : '-')}</td>
          <td class="py-2 px-3 text-center"><span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${badgeCls}">${escapeHtml(statusTxt)}</span></td>
          <td class="py-2 px-3 tabular-nums font-bold text-center">${escapeHtml(formatDetailedStockText(m, st))}</td>
          <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(st * (Number(m.buyPrice) || 0))}</td>
        </tr>
      `;
    }).join('') : `<tr><td colspan="6" class="py-6 text-center text-xs text-slate-400">Tidak ada data batch/ED.</td></tr>`;
    footEl.innerHTML = `<tr><td colspan="5" class="py-2 px-3 text-right">Total Nilai HPP</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totHppVal)}</td></tr>`;
    countEl.textContent = `${rows.length} item`;
  } else if (activeReportTab === 'receiving_pbf') {
    headingEl.textContent = 'Laporan Penerimaan & Pembelian PBF';
    const rows = (state.receivings || []).filter(r =>
      isDateInRange(r.date, dateFrom, dateTo) &&
      (!yearFilter || String(r.date || '').startsWith(yearFilter)) &&
      (!q || String(r.supplier || r.supplierName || '').toLowerCase().includes(q) || String(r.invoiceNo || r.id || '').toLowerCase().includes(q))
    );
    const retSum = getPurchaseReturnsSummary(r =>
      isDateInRange(r.date, dateFrom, dateTo) &&
      (!yearFilter || String(r.date || '').startsWith(yearFilter)) &&
      (!q || String(r.medicineName || '').toLowerCase().includes(q) || String(r.refNo || '').toLowerCase().includes(q) || String(r.reason || '').toLowerCase().includes(q) || String(r.id || '').toLowerCase().includes(q))
    );
    const getRcvVal = (r) => Number(r.totalPurchaseValue !== undefined && r.totalPurchaseValue !== null ? r.totalPurchaseValue : (r.totalAmount || 0)) || 0;
    const totGross = rows.reduce((s, r) => s + getRcvVal(r), 0);
    const totNet = Math.max(0, totGross - retSum.totalValue);
    const totItems = rows.reduce((s, r) => s + ((r.items || []).length), 0);
    const retLabel = retSum.totalValue > 0 ? `-${formatRupiah(retSum.totalValue)}` : formatRupiah(0);
    setReportSummaryGridCols(cardsEl, 5);
    cardsEl.innerHTML = `
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Faktur Terima</span><p class="text-base font-extrabold tabular-nums">${rows.length.toLocaleString('id-ID')}</p><span class="text-[11px] text-slate-500">${totItems.toLocaleString('id-ID')} baris item</span></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Pembelian Kotor</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(totGross)}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Retur Pembelian</span><p class="text-base font-extrabold ${retSum.totalValue > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-200'} tabular-nums">${retLabel}</p><span class="text-[11px] text-slate-500">${retSum.count.toLocaleString('id-ID')} catatan retur</span></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Pembelian Bersih</span><p class="text-base font-extrabold text-brand-700 dark:text-brand-400 tabular-nums">${formatRupiah(totNet)}</p><span class="text-[11px] text-slate-500">Kotor − Retur</span></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Rata-rata Faktur</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(rows.length ? totGross / rows.length : 0)}</p><span class="text-[11px] text-slate-500">Nilai kotor / faktur</span></div>
    `;
    headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">Tanggal</th><th class="py-2 px-3 text-center">No. Faktur</th><th class="py-2 px-3 text-center">Distributor / PBF</th><th class="py-2 px-3 text-center">Item</th><th class="py-2 px-3 text-center">Total</th></tr>`;
    bodyEl.innerHTML = rows.length ? rows.map(r => `
      <tr>
        <td class="py-2 px-3 text-xs tabular-nums text-center">${escapeHtml(formatDateDDMMYYYY(r.date))}</td>
        <td class="py-2 px-3 font-mono text-xs font-semibold text-center">${escapeHtml(r.invoiceNo || r.id)}</td>
        <td class="py-2 px-3 font-semibold text-center">${escapeHtml(r.supplier || r.supplierName || '-')}</td>
        <td class="py-2 px-3 tabular-nums text-center">${(r.items || []).length}</td>
        <td class="py-2 px-3 tabular-nums font-bold text-center">${formatRupiah(getRcvVal(r))}</td>
      </tr>
    `).join('') : `<tr><td colspan="5" class="py-6 text-center text-xs text-slate-400">Tidak ada data penerimaan PBF.</td></tr>`;
    footEl.innerHTML = buildRecapSummaryFootHtml(5, 'Total Pembelian Kotor', totGross, 'Retur Pembelian', retSum.count, retSum.totalValue, 'Total Pembelian Bersih', totNet);
    countEl.textContent = `${rows.length.toLocaleString('id-ID')} faktur`;
  } else if (activeReportTab === 'returns_rep') {
    headingEl.textContent = 'Laporan Retur Obat';
    const rows = dedupeReportRows((state.returns || []).filter(r =>
      isDateInRange(r.date, dateFrom, dateTo) &&
      (!yearFilter || String(r.date || '').startsWith(yearFilter)) &&
      (!q || String(r.medicineName || '').toLowerCase().includes(q) || String(r.reason || '').toLowerCase().includes(q))
    ), r => r.id ? `id:${r.id}` : `${r.date}|${r.type || ''}|${r.medicineName || ''}|${r.qty || 0}|${r.totalValue || 0}`);
    const totQty = rows.reduce((s, r) => s + (Number(r.qty) || 0), 0);
    const totVal = rows.reduce((s, r) => s + (Number(r.totalValue) || 0), 0);
    cardsEl.innerHTML = `
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Catatan Retur</span><p class="text-base font-extrabold tabular-nums">${rows.length}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Total Qty</span><p class="text-base font-extrabold tabular-nums">${totQty}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Nilai Retur</span><p class="text-base font-extrabold text-rose-600 tabular-nums">${formatRupiah(totVal)}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Periode</span><p class="text-sm font-bold">${escapeHtml((dateFrom || dateTo) ? `${formatDateDDMMYYYY(dateFrom || '-')} s/d ${formatDateDDMMYYYY(dateTo || '-')}` : 'Semua')}</p></div>
    `;
    headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">Tanggal</th><th class="py-2 px-3 text-center">Jenis</th><th class="py-2 px-3 text-left col-med-name">Obat</th><th class="py-2 px-3 text-center">Qty</th><th class="py-2 px-3 text-center">Nilai</th><th class="py-2 px-3 text-center">Alasan</th></tr>`;
    bodyEl.innerHTML = rows.length ? rows.map(r => `
      <tr>
        <td class="py-2 px-3 text-xs tabular-nums text-center">${escapeHtml(formatDateDDMMYYYY(r.date))}</td>
        <td class="py-2 px-3 text-xs font-semibold text-center">${escapeHtml(r.type || '-')}</td>
        <td class="py-2 px-3 font-semibold text-left col-med-name">${escapeHtml(r.medicineName || '-')}</td>
        <td class="py-2 px-3 tabular-nums font-bold text-center">${Number(r.qty) || 0}</td>
        <td class="py-2 px-3 tabular-nums font-bold text-rose-600 text-center">${formatRupiah(r.totalValue || 0)}</td>
        <td class="py-2 px-3 text-xs text-slate-500 text-center">${escapeHtml(r.reason || '-')}</td>
      </tr>
    `).join('') : `<tr><td colspan="6" class="py-6 text-center text-xs text-slate-400">Tidak ada data retur obat.</td></tr>`;
    footEl.innerHTML = `<tr><td colspan="3" class="py-2 px-3 text-right">Total</td><td class="py-2 px-3 tabular-nums text-center">${totQty}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totVal)}</td><td class="text-center"></td></tr>`;
    countEl.textContent = `${rows.length} retur`;
  } else if (activeReportTab === 'prescriptions_rep') {
    headingEl.textContent = 'Laporan Pelayanan Resep & Racikan';
    const rxRows = dedupeReportRows((state.transactions || []).filter(t =>
      t.prescription && t.prescription.isPrescription &&
      isDateInRange(t.date, dateFrom, dateTo) &&
      (!yearFilter || String(t.date || '').startsWith(yearFilter)) &&
      (!q || String(t.customer || '').toLowerCase().includes(q) || String(t.prescription.rxNo || '').toLowerCase().includes(q) || String(t.prescription.doctor || '').toLowerCase().includes(q))
    ), t => t.id ? `id:${t.id}` : `${t.date}|${t.prescription?.rxNo || ''}|${t.customer || ''}|${t.total || 0}`);
    const totOmsetRx = rxRows.reduce((s, t) => s + (Number(t.total) || 0), 0);
    const totJasaRx = rxRows.reduce((s, t) => s + (Number(t.rxFee) || 0), 0);
    cardsEl.innerHTML = `
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Jumlah Resep</span><p class="text-base font-extrabold tabular-nums">${rxRows.length}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Jasa / Tuslah</span><p class="text-base font-extrabold text-brand-700 tabular-nums">${formatRupiah(totJasaRx)}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Total Nilai Resep</span><p class="text-base font-extrabold text-emerald-600 tabular-nums">${formatRupiah(totOmsetRx)}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Rata-rata / Resep</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(rxRows.length ? totOmsetRx / rxRows.length : 0)}</p></div>
    `;
    headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">Tanggal</th><th class="py-2 px-3 text-center">No. Resep</th><th class="py-2 px-3 text-center">Pasien</th><th class="py-2 px-3 text-center">Dokter</th><th class="py-2 px-3 text-center">Jasa</th><th class="py-2 px-3 text-center">Total</th></tr>`;
    bodyEl.innerHTML = rxRows.length ? rxRows.map(t => `
      <tr>
        <td class="py-2 px-3 text-xs tabular-nums text-center">${escapeHtml(formatDateDDMMYYYY(t.date))}</td>
        <td class="py-2 px-3 font-mono text-xs font-semibold text-center">${escapeHtml(t.prescription?.rxNo || t.id)}</td>
        <td class="py-2 px-3 font-semibold text-center">${escapeHtml(t.customer || '-')}</td>
        <td class="py-2 px-3 text-xs text-center">${escapeHtml(t.prescription?.doctor || '-')}</td>
        <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(t.rxFee || 0)}</td>
        <td class="py-2 px-3 tabular-nums font-bold text-center">${formatRupiah(t.total || 0)}</td>
      </tr>
    `).join('') : `<tr><td colspan="6" class="py-6 text-center text-xs text-slate-400">Tidak ada data resep/racikan.</td></tr>`;
    footEl.innerHTML = `<tr><td colspan="4" class="py-2 px-3 text-right">Total</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totJasaRx)}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totOmsetRx)}</td></tr>`;
    countEl.textContent = `${rxRows.length} resep`;
  } else {
    const filteredTx = state.transactions.filter(t => {
      const okDate = isDateInRange(t.date, dateFrom, dateTo);
      const okYear = !yearFilter || String(t.date || '').startsWith(yearFilter);
      const okQ = !q || String(t.customer || '').toLowerCase().includes(q) || String(t.id || '').toLowerCase().includes(q);
      return okDate && okYear && okQ;
    });

    const groupKeyFn = activeReportTab === 'daily'
      ? (d) => d
      : activeReportTab === 'monthly'
        ? (d) => String(d || '').slice(0, 7)
        : (d) => String(d || '').slice(0, 4);

    const map = new Map();
    filteredTx.forEach(t => {
      const key = groupKeyFn(t.date);
      if (!key) return;
      if (!map.has(key)) map.set(key, { period: key, txCount: 0, omset: 0, hpp: 0 });
      const g = map.get(key);
      g.txCount += 1;
      g.omset += Number(t.total) || 0;
      g.hpp += Number(t.hppTotal) || 0;
    });
    (state.returns || []).forEach(ret => {
      if (!ret || (ret.type || 'Retur Penjualan') !== 'Retur Penjualan') return;
      if (!isDateInRange(ret.date, dateFrom, dateTo)) return;
      if (yearFilter && !String(ret.date || '').startsWith(yearFilter)) return;
      if (q && !String(ret.medicineName || '').toLowerCase().includes(q) && !String(ret.refNo || '').toLowerCase().includes(q) && !String(ret.id || '').toLowerCase().includes(q)) return;
      const key = groupKeyFn(ret.date);
      if (!key) return;
      if (!map.has(key)) map.set(key, { period: key, txCount: 0, omset: 0, hpp: 0 });
      const g = map.get(key);
      g.omset = Math.max(0, g.omset - (Number(ret.value) || 0));
      g.hpp = Math.max(0, g.hpp - getSalesReturnHpp(ret));
    });

    const groups = [...map.values()].sort((a, b) => b.period.localeCompare(a.period));
    const totTx = groups.reduce((s, g) => s + g.txCount, 0);
    const totOmset = groups.reduce((s, g) => s + g.omset, 0);
    const totHpp = groups.reduce((s, g) => s + g.hpp, 0);
    const totProfit = totOmset - totHpp;

    headingEl.textContent = activeReportTab === 'daily' ? 'Omset Harian' : activeReportTab === 'monthly' ? 'Omset Bulanan' : 'Omset Tahunan';
    cardsEl.innerHTML = `
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Periode</span><p class="text-base font-extrabold tabular-nums">${groups.length}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Transaksi</span><p class="text-base font-extrabold tabular-nums">${totTx}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Omset</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(totOmset)}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Laba</span><p class="text-base font-extrabold text-emerald-600 tabular-nums">${formatRupiah(totProfit)}</p></div>
    `;

    headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">Periode</th><th class="py-2 px-3 text-center">Transaksi</th><th class="py-2 px-3 text-center">Omset</th><th class="py-2 px-3 text-center">HPP</th><th class="py-2 px-3 text-center">Laba</th></tr>`;
    bodyEl.innerHTML = groups.length ? groups.map(g => {
      const pr = g.omset - g.hpp;
      return `
        <tr>
          <td class="py-2 px-3 font-bold tabular-nums text-center">${escapeHtml(formatDateDDMMYYYY(g.period))}</td>
          <td class="py-2 px-3 tabular-nums text-center">${g.txCount}</td>
          <td class="py-2 px-3 tabular-nums font-bold text-center">${formatRupiah(g.omset)}</td>
          <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(g.hpp)}</td>
          <td class="py-2 px-3 tabular-nums font-bold text-emerald-600 text-center">${formatRupiah(pr)}</td>
        </tr>
      `;
    }).join('') : `<tr><td colspan="5" class="py-6 text-center text-xs text-slate-400">Tidak ada data.</td></tr>`;

    footEl.innerHTML = `<tr><td class="py-2 px-3 text-center">Total</td><td class="py-2 px-3 tabular-nums text-center">${totTx}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totOmset)}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totHpp)}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totProfit)}</td></tr>`;
    countEl.textContent = `${groups.length} baris`;
  }
}

function buildExcelBrandHeaderHtml(reportTitle) {
  const sName = escapeHtml(state?.settings?.storeName || 'POS Apotek Kasirku');
  const sAddr = escapeHtml(state?.settings?.storeAddress || '');
  const apoteker = escapeHtml(state?.settings?.apotekerName || '-');
  const sia = escapeHtml(state?.settings?.siaNumber || '-');
  const sipa = escapeHtml(state?.settings?.sipaNumber || '-');
  const logo = String(state?.settings?.customLogo || '').trim();
  const logoCell = logo.startsWith('data:image/')
    ? `<td rowspan="3" style="width:58px;vertical-align:middle;text-align:center;padding:4px;"><img src="${escapeHtml(logo)}" width="48" height="48" style="object-fit:contain;" /></td>`
    : '';
  return `
    <table style="border-collapse:collapse;margin-bottom:10px;font-family:Arial,sans-serif;">
      <tr>${logoCell}<td style="font-size:15px;font-weight:bold;color:#0f766e;">${sName}</td></tr>
      <tr><td style="font-size:11px;color:#475569;">${sAddr}</td></tr>
      <tr><td style="font-size:10px;color:#64748b;">Apoteker: ${apoteker} | SIA: ${sia} | SIPA: ${sipa}</td></tr>
    </table>
    <h3 style="margin:6px 0 8px 0;font-family:Arial,sans-serif;color:#0f172a;">${escapeHtml(reportTitle)}</h3>
  `;
}

function buildExcelSignatureFooterHtml() {
  const apoteker = escapeHtml(state?.settings?.apotekerName || '-');
  const titimangsa = escapeHtml(formatTitimangsa(getTodayISO()));
  return `
    <br/>
    <table style="border-collapse:collapse;margin-top:14px;font-family:Arial,sans-serif;width:100%;">
      <tr>
        <td style="width:65%;"></td>
        <td style="text-align:center;font-size:11px;">${titimangsa}</td>
      </tr>
      <tr>
        <td class="text-center"></td>
        <td style="text-align:center;font-size:11px;">Mengetahui,</td>
      </tr>
      <tr><td class="text-center"></td><td style="height:44px;"></td></tr>
      <tr>
        <td class="text-center"></td>
        <td style="text-align:center;font-size:11px;font-weight:bold;text-decoration:underline;">${apoteker}</td>
      </tr>
      <tr>
        <td class="text-center"></td>
        <td style="text-align:center;font-size:10px;color:#475569;">Apoteker Pengelola Apotek</td>
      </tr>
    </table>
  `;
}

async function saveExportBlob(blob, filename) {
  const safeName = String(filename || `export_apotek_${getTodayISO()}.xls`).trim();
  const triggerBrowserDownload = () => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    if (typeof showToast === 'function') {
      showToast(`File berhasil diunduh: ${safeName}`, 'success');
    }
  };

  if (typeof showToast === 'function') {
    showToast('Menyiapkan file Excel untuk disimpan...', 'info');
  }

  try {
    const base64Data = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const res = String(reader.result || '');
        const commaIdx = res.indexOf(',');
        resolve(commaIdx >= 0 ? res.slice(commaIdx + 1) : res);
      };
      reader.onerror = () => reject(reader.error || new Error('Gagal membaca data file ekspor.'));
      reader.readAsDataURL(blob);
    });

    const resp = await fetch('/api/export-file', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        filename: safeName,
        contentBase64: base64Data
      })
    });
    const data = await resp.json().catch(() => null);
    if (resp.ok && data && data.ok) {
      if (typeof showToast === 'function') {
        if (data.cancelled) {
          showToast('Penyimpanan file dibatalkan.', 'info');
        } else if (data.savedPath) {
          showToast(`File Excel berhasil disimpan di: ${data.savedPath}`, 'success');
        } else {
          showToast(`File Excel berhasil disimpan: ${data.filename || safeName}`, 'success');
        }
      }
      return data;
    }
    if (data && data.error) {
      if (typeof showToast === 'function') {
        showToast(data.error, 'error');
      }
      return data;
    }
  } catch (_) {
    // Fallback unduhan browser standar jika backend lokal tidak merespons
  }

  try {
    triggerBrowserDownload();
  } catch (err) {
    if (typeof showToast === 'function') {
      showToast('Gagal menyimpan file ekspor: ' + (err?.message || err), 'error');
    }
  }
}
window.saveExportBlob = saveExportBlob;

const EXCEL_HTML_STYLE = '<style>table{border-collapse:collapse;font-family:Arial,sans-serif;font-size:10pt;}th,td{border:1px solid #cbd5e1;padding:5px 7px;vertical-align:middle;}th{background:#0f766e;color:#ffffff;font-weight:bold;text-align:center;}.text-left{text-align:left;}.text-center{text-align:center;}.text-right{text-align:right;}</style>';

function exportActiveReportToExcel() {
  if (activeReportTab === 'finance' && typeof exportPnlToExcel === 'function') {
    const df = document.getElementById('rep-date-from')?.value || '';
    const dt = document.getElementById('rep-date-to')?.value || '';
    if (df && dt) {
      const pFrom = document.getElementById('pnl-date-from');
      const pTo = document.getElementById('pnl-date-to');
      if (pFrom) pFrom.value = df;
      if (pTo) pTo.value = dt;
    }
    return exportPnlToExcel();
  }
  const table = document.getElementById('report-data-table');
  if (!table) {
    if (typeof showToast === 'function') showToast('Tabel laporan tidak ditemukan.', 'error');
    return;
  }
  if (activeReportTab !== 'stock' && activeReportTab !== 'fefo_ed') {
    const dateFrom = document.getElementById('rep-date-from')?.value || '';
    const dateTo = document.getElementById('rep-date-to')?.value || '';
    const yearFilter = document.getElementById('rep-year-filter')?.value || '';
    if (!validateExportDateRange(dateFrom, dateTo, 'Export Excel Laporan', { yearFilter })) {
      return;
    }
  }
  const heading = document.getElementById('report-active-heading')?.textContent || 'Laporan Apotek';
  const headerHtml = buildExcelBrandHeaderHtml(heading);
  const sigHtml = buildExcelSignatureFooterHtml();
  const tableHtml = table.outerHTML.replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, '$3/$2/$1');
  const htmlDoc = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="UTF-8" />${EXCEL_HTML_STYLE}</head><body>${headerHtml}${tableHtml}${sigHtml}</body></html>`;
  const blob = new Blob(['\uFEFF' + htmlDoc], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  saveExportBlob(blob, `laporan-${activeReportTab}-${getTodayISO()}.xls`);
}

function renderAll() {
  if (typeof renderBranding === 'function') {
    try { renderBranding(); } catch (_) {}
  }
  if (typeof markAllViewsDirty === 'function') {
    try { markAllViewsDirty(activeView || 'settings'); } catch (_) {}
  }
  if (typeof syncNavBadgesAndDropdowns === 'function') {
    try { syncNavBadgesAndDropdowns(); } catch (_) {}
  }
  if (typeof renderSingleView === 'function') {
    try { renderSingleView(activeView || 'settings'); } catch (_) {}
  }
}

var _apotekBusyCount = 0;
var _apotekBusyTimer = null;

function startBusy(labelText, subText) {
  _apotekBusyCount += 1;
  if (document && document.body) {
    document.body.classList.add('apotek-is-busy');
  }
  var textEl = document.getElementById('apotek-global-busy-text');
  if (textEl) {
    textEl.textContent = labelText || 'Sedang memproses...';
  }
  var subEl = document.getElementById('apotek-global-busy-sub');
  if (subEl) {
    subEl.textContent = subText || 'Mohon tunggu sebentar, jangan tutup aplikasi.';
  }
  var overlay = document.getElementById('apotek-global-busy-overlay');
  if (overlay) {
    overlay.classList.add('is-active');
  }
  if (_apotekBusyTimer) {
    clearTimeout(_apotekBusyTimer);
  }
  _apotekBusyTimer = setTimeout(function () {
    _apotekBusyCount = 0;
    stopBusy(true);
  }, 45000);
}

function stopBusy(force) {
  if (force) {
    _apotekBusyCount = 0;
  } else if (_apotekBusyCount > 0) {
    _apotekBusyCount -= 1;
  }
  if (_apotekBusyCount === 0) {
    if (_apotekBusyTimer) {
      clearTimeout(_apotekBusyTimer);
      _apotekBusyTimer = null;
    }
    if (document && document.body) {
      document.body.classList.remove('apotek-is-busy');
    }
    var overlay = document.getElementById('apotek-global-busy-overlay');
    if (overlay) {
      overlay.classList.remove('is-active');
    }
  }
}

(function installAutoFetchBusyIndicator() {
  if (typeof window === 'undefined' || typeof window.fetch !== 'function' || window.__apotekFetchBusyInstalled) {
    return;
  }
  window.__apotekFetchBusyInstalled = true;
  var origFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var urlStr = '';
    if (typeof input === 'string') urlStr = input;
    else if (input && input.url) urlStr = input.url;
    var isBackgroundSync = urlStr.indexOf('/api/license/status') !== -1 ||
      urlStr.indexOf('/api/license/verify-online') !== -1 ||
      urlStr.indexOf('/api/state') !== -1 ||
      urlStr.indexOf('/api/delta') !== -1;
    var splashEl = document.getElementById('apotek-startup-splash');
    var splashActive = Boolean(splashEl && !splashEl.classList.contains('is-hiding') && !splashEl.classList.contains('hidden') && splashEl.style.display !== 'none');
    var shouldShow = urlStr.indexOf('/api/') !== -1 && !isBackgroundSync && !splashActive;
    var msg = 'Sedang memproses data...';
    var sub = 'Mohon tunggu sebentar, jangan tutup aplikasi.';
    if (urlStr.indexOf('/api/license/activate') !== -1) {
      msg = 'Memverifikasi kode lisensi...';
      sub = 'Menghubungkan ke server aktivasi perangkat';
    } else if (urlStr.indexOf('/archive/') !== -1) {
      msg = 'Sedang memproses arsip database...';
      sub = 'Mengelola arsip transaksi secara aman';
    } else if (urlStr.indexOf('/backup') !== -1) {
      msg = 'Sedang memproses backup database...';
      sub = 'Menyiapkan salinan file database SQLite (.db)';
    } else if (urlStr.indexOf('/vacuum') !== -1) {
      msg = 'Sedang mengompresi database...';
      sub = 'Merapikan ukuran file SQLite agar tetap cepat';
    } else if (urlStr.indexOf('/restore') !== -1) {
      msg = 'Sedang memulihkan database...';
      sub = 'Memverifikasi integritas file cadangan';
    }
    var showTimer = null;
    var shownNow = false;
    if (shouldShow) {
      showTimer = setTimeout(function () {
        shownNow = true;
        startBusy(msg, sub);
      }, 180);
    }
    return origFetch(input, init).finally(function () {
      if (showTimer) {
        clearTimeout(showTimer);
        showTimer = null;
      }
      if (shownNow) stopBusy();
    });
  };
})();

function exportActiveReportToPdf() {
  const dateFrom = document.getElementById('rep-date-from')?.value || '';
  const dateTo = document.getElementById('rep-date-to')?.value || '';
  const yearFilter = document.getElementById('rep-year-filter')?.value || '';
  if (activeReportTab !== 'stock' && activeReportTab !== 'fefo_ed') {
    if (!validateExportDateRange(dateFrom, dateTo, 'Export PDF Laporan', { yearFilter })) {
      return;
    }
  }
  const q = (document.getElementById('rep-search-filter')?.value || '').toLowerCase().trim();
  const periodText = (dateFrom || dateTo)
    ? `${dateFrom ? formatDateDDMMYYYY(dateFrom) : 'Awal'} s/d ${dateTo ? formatDateDDMMYYYY(dateTo) : 'Sekarang'}`
    : (yearFilter ? `Tahun ${yearFilter}` : 'Semua Periode');

  if (activeReportTab === 'so') {
    const rows = (state.stockOpnames || []).filter(s =>
      isDateInRange(s.date, dateFrom, dateTo) &&
      (!yearFilter || String(s.date || '').startsWith(yearFilter)) &&
      (!q || String(s.medicineName || '').toLowerCase().includes(q) || String(s.sku || '').toLowerCase().includes(q))
    );
    const totSys = rows.reduce((a, r) => a + (Number(r.systemStock) || 0), 0);
    const totPhys = rows.reduce((a, r) => a + (Number(r.physicalStock) || 0), 0);
    const totImp = rows.reduce((a, r) => a + (Number(r.valueImpact) || 0), 0);
    const html = buildStyledPdfDocumentHtml({
      title: 'LAPORAN HASIL STOCK OPNAME',
      subtitle: 'Rekapitulasi penyesuaian stok fisik terhadap stok sistem',
      periodText,
      summaryCards: [
        { label: 'Total Item', value: rows.length.toLocaleString('id-ID') },
        { label: 'Stok Sistem', value: totSys.toLocaleString('id-ID') },
        { label: 'Stok Fisik', value: totPhys.toLocaleString('id-ID') },
        { label: 'Dampak Nilai', value: formatRupiah(totImp), color: '#0f766e' }
      ],
      headers: [
        { label: 'No', align: 'center' },
        { label: 'Tanggal' },
        { label: 'SKU' },
        { label: 'Nama Obat', bold: true },
        { label: 'Sistem', align: 'right' },
        { label: 'Fisik', align: 'right', bold: true },
        { label: 'Selisih', align: 'right', bold: true },
        { label: 'Dampak Nilai', align: 'right', bold: true }
      ],
      rows: rows.map((r, i) => [
        i + 1,
        escapeHtml(formatDateDDMMYYYY(r.date)),
        escapeHtml(r.sku || '-'),
        escapeHtml(r.medicineName || '-'),
        (Number(r.systemStock) || 0).toLocaleString('id-ID'),
        (Number(r.physicalStock) || 0).toLocaleString('id-ID'),
        (Number(r.variance) || 0).toLocaleString('id-ID'),
        formatRupiah(r.valueImpact)
      ])
    });
    openStyledPrintSheet(html, `Laporan_Hasil_SO_${getTodayISO()}`, 'portrait');
    return;
  }

  if (activeReportTab === 'stock') {
    const rows = (state.medicines || []).filter(m =>
      !q || String(m.name || '').toLowerCase().includes(q) || String(m.sku || '').toLowerCase().includes(q) || String(m.category || '').toLowerCase().includes(q)
    );
    const totQty = rows.reduce((s, m) => s + (Number(m.stock) || 0), 0);
    const totBuy = rows.reduce((s, m) => s + ((Number(m.stock) || 0) * (Number(m.buyPrice) || 0)), 0);
    const totSell = rows.reduce((s, m) => s + ((Number(m.stock) || 0) * (Number(m.sellPrice) || 0)), 0);
    const html = buildStyledPdfDocumentHtml({
      title: 'LAPORAN SISA STOK & NILAI PERSEDIAAN',
      subtitle: 'Daftar stok akhir seluruh obat beserta valuasi nilai beli dan jual',
      periodText: `Per Tanggal ${formatDateDDMMYYYY(getTodayISO())}`,
      summaryCards: [
        { label: 'Total Item', value: rows.length.toLocaleString('id-ID') },
        { label: 'Total Unit', value: totQty.toLocaleString('id-ID') },
        { label: 'Nilai Beli', value: formatRupiah(totBuy) },
        { label: 'Nilai Jual', value: formatRupiah(totSell), color: '#0f766e' }
      ],
      headers: [
        { label: 'No', align: 'center' },
        { label: 'SKU' },
        { label: 'Nama Obat', bold: true },
        { label: 'Golongan' },
        { label: 'Stok', align: 'right', bold: true },
        { label: 'Nilai Beli', align: 'right' },
        { label: 'Nilai Jual', align: 'right', bold: true }
      ],
      rows: rows.map((m, i) => {
        const st = Number(m.stock) || 0;
        return [
          i + 1,
          escapeHtml(m.sku || '-'),
          escapeHtml(m.name || '-'),
          escapeHtml(m.category || '-'),
          st.toLocaleString('id-ID'),
          formatRupiah(st * (Number(m.buyPrice) || 0)),
          formatRupiah(st * (Number(m.sellPrice) || 0))
        ];
      })
    });
    openStyledPrintSheet(html, `Laporan_Sisa_Stok_${getTodayISO()}`, 'portrait');
    return;
  }

  if (activeReportTab === 'finance') {
    const filteredTx = (state.transactions || []).filter(t =>
      isDateInRange(t.date, dateFrom, dateTo) &&
      (!yearFilter || String(t.date || '').startsWith(yearFilter)) &&
      (!q || String(t.customer || '').toLowerCase().includes(q) || String(t.id || '').toLowerCase().includes(q))
    );
    const filteredExp = (state.expenses || []).filter(e =>
      isDateInRange(e.date, dateFrom, dateTo) &&
      (!yearFilter || String(e.date || '').startsWith(yearFilter)) &&
      (!q || String(e.title || '').toLowerCase().includes(q) || String(e.category || '').toLowerCase().includes(q))
    );
    const map = new Map();
    filteredTx.forEach(t => {
      const d = String(t.date || '');
      if (!d) return;
      if (!map.has(d)) map.set(d, { date: d, omset: 0, hpp: 0, expense: 0 });
      const g = map.get(d);
      g.omset += Number(t.total) || 0;
      g.hpp += Number(t.hppTotal) || 0;
    });
    (state.returns || []).forEach(ret => {
      if (!ret || (ret.type || 'Retur Penjualan') !== 'Retur Penjualan') return;
      const d = String(ret.date || '');
      if (!d || !isDateInRange(d, dateFrom, dateTo)) return;
      if (yearFilter && !d.startsWith(yearFilter)) return;
      if (q && !String(ret.medicineName || '').toLowerCase().includes(q) && !String(ret.refNo || '').toLowerCase().includes(q) && !String(ret.id || '').toLowerCase().includes(q)) return;
      if (!map.has(d)) map.set(d, { date: d, omset: 0, hpp: 0, expense: 0 });
      const g = map.get(d);
      g.omset = Math.max(0, g.omset - (Number(ret.value) || 0));
      g.hpp = Math.max(0, g.hpp - getSalesReturnHpp(ret));
    });
    filteredExp.forEach(e => {
      const d = String(e.date || '');
      if (!d) return;
      if (!map.has(d)) map.set(d, { date: d, omset: 0, hpp: 0, expense: 0 });
      const g = map.get(d);
      g.expense += Number(e.amount) || 0;
    });
    const groups = [...map.values()].sort((a, b) => b.date.localeCompare(a.date));
    const totOmset = groups.reduce((s, g) => s + g.omset, 0);
    const totHpp = groups.reduce((s, g) => s + g.hpp, 0);
    const totGross = totOmset - totHpp;
    const totExp = groups.reduce((s, g) => s + g.expense, 0);
    const totNet = totGross - totExp;

    const html = buildStyledPdfDocumentHtml({
      title: 'LAPORAN KEUANGAN APOTEK (LABA RUGI)',
      subtitle: 'Rekapitulasi omset, HPP, laba kotor, biaya operasional, dan laba bersih',
      periodText,
      summaryCards: [
        { label: 'Omset', value: formatRupiah(totOmset), color: '#0f766e' },
        { label: 'Laba Kotor', value: formatRupiah(totGross), color: '#0284c7' },
        { label: 'Biaya Ops', value: formatRupiah(totExp), color: '#dc2626' },
        { label: 'Laba Bersih', value: formatRupiah(totNet), color: '#059669' }
      ],
      headers: [
        { label: 'No', align: 'center' },
        { label: 'Tanggal', bold: true },
        { label: 'Omset', align: 'right' },
        { label: 'HPP', align: 'right' },
        { label: 'Laba Kotor', align: 'right', bold: true },
        { label: 'Biaya Ops', align: 'right' },
        { label: 'Laba Bersih', align: 'right', bold: true }
      ],
      rows: groups.map((g, i) => {
        const gr = g.omset - g.hpp;
        const nt = gr - g.expense;
        return [
          i + 1,
          escapeHtml(formatDateDDMMYYYY(g.date)),
          formatRupiah(g.omset),
          formatRupiah(g.hpp),
          formatRupiah(gr),
          formatRupiah(g.expense),
          formatRupiah(nt)
        ];
      })
    });
    openStyledPrintSheet(html, `Laporan_Keuangan_${getTodayISO()}`, 'landscape');
    return;
  }

  if (activeReportTab === 'fefo_ed') {
    const rows = (typeof expandMedicineFefoBatchRows === 'function' ? expandMedicineFefoBatchRows(state.medicines) : (state.medicines || []))
      .filter(m => !q || String(m.name || '').toLowerCase().includes(q) || String(m.sku || '').toLowerCase().includes(q) || String(m.batch || '').toLowerCase().includes(q))
      .sort((a, b) => String(a.expiryDate || '9999-12-31').localeCompare(String(b.expiryDate || '9999-12-31')));
    const nowMs = Date.now();
    const expCount = rows.filter(m => m.expiryDate && new Date(m.expiryDate + 'T23:59:59').getTime() < nowMs).length;
    const nearCount = rows.filter(m => {
      if (!m.expiryDate) return false;
      const d = (new Date(m.expiryDate + 'T23:59:59').getTime() - nowMs) / 86400000;
      return d >= 0 && d <= 90;
    }).length;
    const totHppVal = rows.reduce((s, m) => s + ((Number(m.stock) || 0) * (Number(m.buyPrice) || 0)), 0);
    const html = buildStyledPdfDocumentHtml({
      title: 'LAPORAN BATCH & KEDALUWARSA (FEFO)',
      subtitle: 'Pemantauan nomor batch dan tanggal kedaluwarsa obat berdasarkan urutan FEFO',
      periodText: `Per Tanggal ${formatDateDDMMYYYY(getTodayISO())}`,
      summaryCards: [
        { label: 'Total Batch/Item', value: rows.length.toLocaleString('id-ID') },
        { label: 'Dekat ED (<=90 hr)', value: nearCount.toLocaleString('id-ID'), color: '#d97706' },
        { label: 'Sudah ED', value: expCount.toLocaleString('id-ID'), color: '#dc2626' },
        { label: 'Nilai Stok (HPP)', value: formatRupiah(totHppVal), color: '#0f766e' }
      ],
      headers: [
        { label: 'No', align: 'center' },
        { label: 'SKU' },
        { label: 'Nama Obat', bold: true },
        { label: 'No. Batch' },
        { label: 'Tgl ED' },
        { label: 'Status' },
        { label: 'Stok', align: 'right', bold: true },
        { label: 'Nilai HPP', align: 'right' }
      ],
      rows: rows.map((m, i) => {
        const st = Number(m.stock) || 0;
        const edRaw = String(m.expiryDate || '');
        let statusTxt = 'Aman';
        if (edRaw) {
          const diffD = Math.ceil((new Date(edRaw + 'T23:59:59').getTime() - nowMs) / 86400000);
          if (diffD < 0) statusTxt = 'Kedaluwarsa';
          else if (diffD <= 90) statusTxt = `Prioritas (${diffD} hr)`;
        }
        return [
          i + 1,
          escapeHtml(m.sku || '-'),
          escapeHtml(m.name || '-'),
          escapeHtml(m.batch || '-'),
          escapeHtml(edRaw ? formatDateDDMMYYYY(edRaw) : '-'),
          escapeHtml(statusTxt),
          st.toLocaleString('id-ID'),
          formatRupiah(st * (Number(m.buyPrice) || 0))
        ];
      })
    });
    openStyledPrintSheet(html, `Laporan_Batch_ED_${getTodayISO()}`, 'landscape');
    return;
  }

  if (activeReportTab === 'receiving_pbf') {
    const rows = (state.receivings || []).filter(r =>
      isDateInRange(r.date, dateFrom, dateTo) &&
      (!yearFilter || String(r.date || '').startsWith(yearFilter)) &&
      (!q || String(r.supplier || r.supplierName || '').toLowerCase().includes(q) || String(r.invoiceNo || r.id || '').toLowerCase().includes(q))
    );
    const retSum = getPurchaseReturnsSummary(r =>
      isDateInRange(r.date, dateFrom, dateTo) &&
      (!yearFilter || String(r.date || '').startsWith(yearFilter)) &&
      (!q || String(r.medicineName || '').toLowerCase().includes(q) || String(r.refNo || '').toLowerCase().includes(q) || String(r.reason || '').toLowerCase().includes(q) || String(r.id || '').toLowerCase().includes(q))
    );
    const getRcvVal = (r) => Number(r.totalPurchaseValue !== undefined && r.totalPurchaseValue !== null ? r.totalPurchaseValue : (r.totalAmount || 0)) || 0;
    const totGross = rows.reduce((s, r) => s + getRcvVal(r), 0);
    const totNet = Math.max(0, totGross - retSum.totalValue);
    const totItems = rows.reduce((s, r) => s + ((r.items || []).length), 0);
    const html = buildStyledPdfDocumentHtml({
      title: 'LAPORAN PENERIMAAN & PEMBELIAN PBF',
      subtitle: 'Rekapitulasi faktur penerimaan barang dari distributor / PBF (sudah diperhitungkan Retur Pembelian)',
      periodText,
      summaryCards: [
        { label: 'Faktur Terima', value: rows.length.toLocaleString('id-ID') },
        { label: 'Pembelian Kotor', value: formatRupiah(totGross) },
        { label: 'Retur Pembelian', value: retSum.totalValue > 0 ? `-${formatRupiah(retSum.totalValue)}` : formatRupiah(0), color: retSum.totalValue > 0 ? '#dc2626' : '#334155' },
        { label: 'Pembelian Bersih', value: formatRupiah(totNet), color: '#0f766e' }
      ],
      footerNote: `Baris item faktur: ${totItems.toLocaleString('id-ID')} • Catatan Retur Pembelian: ${retSum.count.toLocaleString('id-ID')} (${formatRupiah(retSum.totalValue)}).`, 
      headers: [
        { label: 'No', align: 'center' },
        { label: 'Tanggal' },
        { label: 'No. Faktur', bold: true },
        { label: 'Distributor / PBF', bold: true },
        { label: 'Item', align: 'right' },
        { label: 'Total Pembelian', align: 'right', bold: true }
      ],
      rows: rows.map((r, i) => [
        i + 1,
        escapeHtml(formatDateDDMMYYYY(r.date)),
        escapeHtml(r.invoiceNo || r.id || '-'),
        escapeHtml(r.supplier || r.supplierName || '-'),
        ((r.items || []).length).toLocaleString('id-ID'),
        formatRupiah(getRcvVal(r))
      ])
    });
    openStyledPrintSheet(html, `Laporan_Pembelian_PBF_${getTodayISO()}`, 'portrait');
    return;
  }

  if (activeReportTab === 'returns_rep') {
    const rows = (state.returns || []).filter(r =>
      isDateInRange(r.date, dateFrom, dateTo) &&
      (!yearFilter || String(r.date || '').startsWith(yearFilter)) &&
      (!q || String(r.medicineName || '').toLowerCase().includes(q) || String(r.reason || '').toLowerCase().includes(q))
    );
    const totQty = rows.reduce((s, r) => s + (Number(r.qty) || 0), 0);
    const totVal = rows.reduce((s, r) => s + (Number(r.totalValue ?? r.value) || 0), 0);
    const html = buildStyledPdfDocumentHtml({
      title: 'LAPORAN RETUR OBAT',
      subtitle: 'Rekapitulasi retur penjualan dan retur pembelian obat',
      periodText,
      summaryCards: [
        { label: 'Catatan Retur', value: rows.length.toLocaleString('id-ID') },
        { label: 'Total Qty', value: totQty.toLocaleString('id-ID') },
        { label: 'Nilai Retur', value: formatRupiah(totVal), color: '#dc2626' }
      ],
      headers: [
        { label: 'No', align: 'center' },
        { label: 'Tanggal' },
        { label: 'Jenis' },
        { label: 'Nama Obat', bold: true },
        { label: 'Qty', align: 'right', bold: true },
        { label: 'Nilai', align: 'right', bold: true },
        { label: 'Alasan' }
      ],
      rows: rows.map((r, i) => [
        i + 1,
        escapeHtml(formatDateDDMMYYYY(r.date)),
        escapeHtml(r.type || '-'),
        escapeHtml(r.medicineName || '-'),
        (Number(r.qty) || 0).toLocaleString('id-ID'),
        formatRupiah(r.totalValue ?? r.value ?? 0),
        escapeHtml(r.reason || '-')
      ])
    });
    openStyledPrintSheet(html, `Laporan_Retur_Obat_${getTodayISO()}`, 'landscape');
    return;
  }

  if (activeReportTab === 'prescriptions_rep') {
    const rxRows = (state.transactions || []).filter(t =>
      t.prescription && t.prescription.isPrescription &&
      isDateInRange(t.date, dateFrom, dateTo) &&
      (!yearFilter || String(t.date || '').startsWith(yearFilter)) &&
      (!q || String(t.customer || '').toLowerCase().includes(q) || String(t.prescription.rxNo || '').toLowerCase().includes(q) || String(t.prescription.doctor || t.prescription.doctorName || '').toLowerCase().includes(q))
    );
    const totOmsetRx = rxRows.reduce((s, t) => s + (Number(t.total) || 0), 0);
    const totJasaRx = rxRows.reduce((s, t) => s + (Number(t.rxFee ?? t.prescription?.rxFee) || 0), 0);
    const html = buildStyledPdfDocumentHtml({
      title: 'LAPORAN PELAYANAN RESEP & RACIKAN',
      subtitle: 'Rekapitulasi transaksi resep dokter, pasien, tuslah/embalase, dan total nilai',
      periodText,
      summaryCards: [
        { label: 'Jumlah Resep', value: rxRows.length.toLocaleString('id-ID') },
        { label: 'Jasa / Tuslah', value: formatRupiah(totJasaRx), color: '#0f766e' },
        { label: 'Total Nilai Resep', value: formatRupiah(totOmsetRx), color: '#059669' },
        { label: 'Rata-rata / Resep', value: formatRupiah(rxRows.length ? totOmsetRx / rxRows.length : 0) }
      ],
      headers: [
        { label: 'No', align: 'center' },
        { label: 'Tanggal' },
        { label: 'No. Resep', bold: true },
        { label: 'Pasien', bold: true },
        { label: 'Dokter' },
        { label: 'Jasa', align: 'right' },
        { label: 'Total', align: 'right', bold: true }
      ],
      rows: rxRows.map((t, i) => [
        i + 1,
        escapeHtml(formatDateDDMMYYYY(t.date)),
        escapeHtml(t.prescription?.rxNo || t.id || '-'),
        escapeHtml(t.prescription?.patientName || t.customer || '-'),
        escapeHtml(t.prescription?.doctor || t.prescription?.doctorName || '-'),
        formatRupiah(t.rxFee ?? t.prescription?.rxFee ?? 0),
        formatRupiah(t.total || 0)
      ])
    });
    openStyledPrintSheet(html, `Laporan_Resep_Racikan_${getTodayISO()}`, 'landscape');
    return;
  }

  const filteredTx = (state.transactions || []).filter(t =>
    isDateInRange(t.date, dateFrom, dateTo) &&
    (!yearFilter || String(t.date || '').startsWith(yearFilter)) &&
    (!q || String(t.customer || '').toLowerCase().includes(q) || String(t.id || '').toLowerCase().includes(q))
  );
  const groupKeyFn = activeReportTab === 'daily'
    ? (d) => d
    : activeReportTab === 'monthly'
      ? (d) => String(d || '').slice(0, 7)
      : (d) => String(d || '').slice(0, 4);
  const map = new Map();
  filteredTx.forEach(t => {
    const key = groupKeyFn(t.date);
    if (!key) return;
    if (!map.has(key)) map.set(key, { period: key, txCount: 0, omset: 0, hpp: 0 });
    const g = map.get(key);
    g.txCount += 1;
    g.omset += Number(t.total) || 0;
    g.hpp += Number(t.hppTotal) || 0;
  });
  (state.returns || []).forEach(ret => {
    if (!ret || (ret.type || 'Retur Penjualan') !== 'Retur Penjualan') return;
    if (!isDateInRange(ret.date, dateFrom, dateTo)) return;
    if (yearFilter && !String(ret.date || '').startsWith(yearFilter)) return;
    if (q && !String(ret.medicineName || '').toLowerCase().includes(q) && !String(ret.refNo || '').toLowerCase().includes(q) && !String(ret.id || '').toLowerCase().includes(q)) return;
    const key = groupKeyFn(ret.date);
    if (!key) return;
    if (!map.has(key)) map.set(key, { period: key, txCount: 0, omset: 0, hpp: 0 });
    const g = map.get(key);
    g.omset = Math.max(0, g.omset - (Number(ret.value) || 0));
    g.hpp = Math.max(0, g.hpp - getSalesReturnHpp(ret));
  });
  const groups = [...map.values()].sort((a, b) => b.period.localeCompare(a.period));
  const totTx = groups.reduce((s, g) => s + g.txCount, 0);
  const totOmset = groups.reduce((s, g) => s + g.omset, 0);
  const totHpp = groups.reduce((s, g) => s + g.hpp, 0);
  const totProfit = totOmset - totHpp;
  const modeTitle = activeReportTab === 'daily' ? 'OMSET HARIAN' : activeReportTab === 'monthly' ? 'OMSET BULANAN' : 'OMSET TAHUNAN';

  const html = buildStyledPdfDocumentHtml({
    title: `LAPORAN ${modeTitle}`,
    subtitle: `Rekapitulasi transaksi, omset, HPP, dan laba (${modeTitle.toLowerCase()})`,
    periodText,
    summaryCards: [
      { label: 'Jumlah Periode', value: groups.length.toLocaleString('id-ID') },
      { label: 'Total Transaksi', value: totTx.toLocaleString('id-ID') },
      { label: 'Total Omset', value: formatRupiah(totOmset), color: '#0f766e' },
      { label: 'Total Laba', value: formatRupiah(totProfit), color: '#059669' }
    ],
    headers: [
      { label: 'No', align: 'center' },
      { label: 'Periode', bold: true },
      { label: 'Transaksi', align: 'right' },
      { label: 'Omset', align: 'right', bold: true },
      { label: 'HPP', align: 'right' },
      { label: 'Laba', align: 'right', bold: true }
    ],
    rows: groups.map((g, i) => [
      i + 1,
      escapeHtml(formatDateDDMMYYYY(g.period)),
      g.txCount.toLocaleString('id-ID'),
      formatRupiah(g.omset),
      formatRupiah(g.hpp),
      formatRupiah(g.omset - g.hpp)
    ])
  });
  openStyledPrintSheet(html, `Laporan_${modeTitle}_${getTodayISO()}`, 'portrait');
}

/**
 * =========================================================================
 * RESEP & RACIKAN, RETUR OBAT (EDIT & HAPUS PER ITEM), FEFO, GOLONGAN & SETTINGS
 * =========================================================================
 */
let rxDraftItems = [];

function renderPrescriptionView() {
  const sel = document.getElementById('rx-med-select');
  if (sel) {
    const prev = sel.value;
    sel.innerHTML = state.medicines.map(m =>
      `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)} (Stok: ${Number(m.stock) || 0} • ${formatRupiah(m.sellPrice)})</option>`
    ).join('');
    if (prev && state.medicines.some(m => m.id === prev)) sel.value = prev;
  }
  calcRxNeededUnits();
  renderPrescriptionDraft();
}

function calcRxNeededUnits() {
  const packs = Math.max(1, parseInt(document.getElementById('rx-pack-qty')?.value, 10) || 1);
  const dosePerPack = Math.max(1, Number(document.getElementById('rx-dose-per-pack')?.value) || 1);
  const strengthMg = Math.max(1, Number(document.getElementById('rx-strength-mg')?.value) || 1);
  const needed = Math.max(1, Math.ceil((packs * dosePerPack) / strengthMg));
  const out = document.getElementById('rx-units-needed');
  if (out) out.value = String(needed);
}

function addPrescriptionIngredient() {
  const medId = document.getElementById('rx-med-select')?.value;
  const med = state.medicines.find(m => m.id === medId);
  if (!med) return;
  const dosePerPack = Math.max(1, Number(document.getElementById('rx-dose-per-pack')?.value) || 0);
  const unitsNeeded = Math.max(1, parseInt(document.getElementById('rx-units-needed')?.value, 10) || 1);
  rxDraftItems.push({
    id: med.id,
    sku: med.sku,
    name: med.name,
    dosePerPack,
    qty: unitsNeeded,
    buyPrice: Number(med.buyPrice) || 0,
    sellPrice: Number(med.sellPrice) || 0
  });
  renderPrescriptionDraft();
}

function removeRxIngredient(idx) {
  rxDraftItems.splice(idx, 1);
  renderPrescriptionDraft();
}

function clearPrescriptionDraft() {
  rxDraftItems = [];
  renderPrescriptionDraft();
}

function renderPrescriptionDraft() {
  const tbody = document.getElementById('rx-items-tbody');
  const sumBox = document.getElementById('rx-summary-box');
  if (!tbody || !sumBox) return;

  if (!rxDraftItems.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="py-5 text-center text-xs text-slate-400">Belum ada bahan racikan.</td></tr>`;
  } else {
    tbody.innerHTML = rxDraftItems.map((it, idx) => {
      const sub = (Number(it.qty) || 0) * (Number(it.sellPrice) || 0);
      return `
        <tr>
          <td class="py-2 px-3 font-semibold text-left col-med-name">${escapeHtml(it.name)}</td>
          <td class="py-2 px-3 tabular-nums text-xs text-center">${it.dosePerPack} mg</td>
          <td class="py-2 px-3 tabular-nums font-bold text-center">${it.qty}</td>
          <td class="py-2 px-3 tabular-nums font-bold text-center">${formatRupiah(sub)}</td>
          <td class="py-2 px-3 text-center">${iconActionBtn('Hapus', 'text-rose-600', `removeRxIngredient(${idx})`, ICON_DELETE)}</td>
        </tr>
      `;
    }).join('');
  }

  const packs = Math.max(1, parseInt(document.getElementById('rx-pack-qty')?.value, 10) || 1);
  const tuslah = Math.max(0, Number(document.getElementById('rx-tuslah-fee')?.value) || 0);
  const embalase = Math.max(0, Number(document.getElementById('rx-embalase-fee')?.value) || 0);
  const medTotal = rxDraftItems.reduce((s, i) => s + ((Number(i.qty) || 0) * (Number(i.sellPrice) || 0)), 0);
  const serviceTotal = tuslah + embalase;
  const grandTotal = medTotal + serviceTotal;

  sumBox.innerHTML = `
    <div class="flex justify-between"><span>Biaya Bahan Obat:</span><span class="font-semibold tabular-nums">${formatRupiah(medTotal)}</span></div>
    <div class="flex justify-between"><span>Tuslah + Embalase (${packs} bks):</span><span class="font-semibold tabular-nums">${formatRupiah(serviceTotal)}</span></div>
    <div class="flex justify-between text-sm font-extrabold border-t border-slate-200 dark:border-slate-700 pt-1"><span>Total Resep:</span><span class="text-brand-600 tabular-nums">${formatRupiah(grandTotal)}</span></div>
  `;
}

function sendPrescriptionToCart() {
  if (!rxDraftItems.length) {
    showToast('Tambahkan minimal 1 bahan obat.', 'error');
    return;
  }
  const patient = (document.getElementById('rx-patient-name')?.value || '').trim();
  const docRef = (document.getElementById('rx-doctor-ref')?.value || '').trim();
  const packs = Math.max(1, parseInt(document.getElementById('rx-pack-qty')?.value, 10) || 1);
  const tuslah = Math.max(0, Number(document.getElementById('rx-tuslah-fee')?.value) || 0);
  const embalase = Math.max(0, Number(document.getElementById('rx-embalase-fee')?.value) || 0);

  for (const it of rxDraftItems) {
    const med = state.medicines.find(m => m.id === it.id);
    if (!med) continue;
    const availStock = Math.max(0, Number(med.stock) || 0);
    const reqQty = Math.max(1, Number(it.qty) || 1);
    const existing = cart.find(c => c.id === med.id && !c.isServiceFee);
    const nextTotalQty = (existing ? (Number(existing.qty) || 0) : 0) + reqQty;
    if (nextTotalQty > availStock) {
      showToast(`Stok "${med.name}" tidak cukup untuk racikan (tersedia ${availStock}, dibutuhkan ${nextTotalQty}).`, 'error');
      return;
    }
  }

  rxDraftItems.forEach(it => {
    const med = state.medicines.find(m => m.id === it.id);
    if (!med) return;
    const reqQty = Math.max(1, Number(it.qty) || 1);
    const existing = cart.find(c => c.id === med.id && !c.isServiceFee);
    if (existing) {
      existing.qty = (Number(existing.qty) || 0) + reqQty;
    } else {
      cart.push({
        id: med.id,
        sku: med.sku,
        name: `${med.name} (Racik)`,
        buyPrice: Number(med.buyPrice) || 0,
        sellPrice: Number(med.sellPrice) || 0,
        qty: reqQty,
        isServiceFee: false
      });
    }
  });

  const feeSum = tuslah + embalase;
  if (feeSum > 0) {
    const feeId = 'fee-rx-' + Date.now();
    cart.push({
      id: feeId,
      sku: 'JASA-RX',
      name: `Jasa Racik/Tuslah/Embalase (${packs} bks)${docRef ? ' • ' + docRef : ''}`,
      buyPrice: 0,
      sellPrice: feeSum,
      qty: 1,
      isServiceFee: true
    });
  }

  if (patient) {
    const custInp = document.getElementById('pos-customer-name');
    if (custInp) custInp.value = patient;
  }

  if (patient || docRef || feeSum > 0) {
    const rxToggle = document.getElementById('pos-rx-toggle');
    if (rxToggle) {
      rxToggle.checked = true;
      document.getElementById('pos-rx-fields')?.classList.remove('hidden');
    }
    const rxPatInp = document.getElementById('pos-rx-patient');
    const rxDocInp = document.getElementById('pos-rx-doctor');
    if (rxPatInp && patient) rxPatInp.value = patient;
    if (rxDocInp && docRef) rxDocInp.value = docRef;
  }

  rxDraftItems = [];
  switchView('pos');
  renderCart();
  showToast('Resep dikirim ke keranjang kasir.');
}

function sortLatestFirst(list) {
  const parseSeq = (idVal) => {
    const m = String(idVal || '').match(/(\d+)(?!.*\d)/);
    return m ? parseInt(m[1], 10) : 0;
  };
  return (Array.isArray(list) ? list : [])
    .map((item, idx) => ({ item, idx }))
    .sort((a, b) => {
      const dA = String(a.item?.date || '').slice(0, 10);
      const dB = String(b.item?.date || '').slice(0, 10);
      if (dB !== dA) return dB.localeCompare(dA);
      const tsA = Date.parse(a.item?.timestamp || '') || 0;
      const tsB = Date.parse(b.item?.timestamp || '') || 0;
      if (tsB !== tsA) return tsB - tsA;
      const idA = String(a.item?.id || a.item?.spNo || a.item?.receiveNo || '');
      const idB = String(b.item?.id || b.item?.spNo || b.item?.receiveNo || '');
      if (idB !== idA) {
        const seqA = parseSeq(idA);
        const seqB = parseSeq(idB);
        if (seqB !== seqA) return seqB - seqA;
        return idB.localeCompare(idA);
      }
      return a.idx - b.idx;
    })
    .map(x => x.item);
}

function populateReturnUnitSelect(selectEl, med, preferredMode = 'sell', hintEl = null) {
  if (!selectEl) return;
  if (!med) {
    selectEl.innerHTML = `<option value="sell">Strip</option>`;
    if (hintEl) {
      hintEl.textContent = '';
      hintEl.classList.add('hidden');
    }
    return;
  }
  const factor = getMedUnitFactor(med);
  const sellUnit = getMedSellUnitName(med);
  const purchaseUnit = getMedPurchaseUnitName(med);
  if (factor > 1 && purchaseUnit.toLowerCase() !== sellUnit.toLowerCase()) {
    selectEl.innerHTML =
      `<option value="sell">${escapeHtml(sellUnit)}</option>` +
      `<option value="purchase">${escapeHtml(purchaseUnit)} (&times;${factor})</option>`;
    selectEl.value = preferredMode === 'purchase' ? 'purchase' : 'sell';
    if (hintEl) {
      const isPurch = selectEl.value === 'purchase';
      hintEl.textContent = isPurch
        ? `1 ${purchaseUnit} = ${factor} ${sellUnit}`
        : `Satuan kecil (${sellUnit}) • 1 ${purchaseUnit} = ${factor} ${sellUnit}`;
      hintEl.classList.remove('hidden');
    }
  } else {
    selectEl.innerHTML = `<option value="sell">${escapeHtml(sellUnit)}</option>`;
    selectEl.value = 'sell';
    if (hintEl) {
      hintEl.textContent = '';
      hintEl.classList.add('hidden');
    }
  }
}

function onReturnUnitChange() {
  const medId = document.getElementById('ret-med-select')?.value || '';
  const unitSel = document.getElementById('ret-unit-select');
  const hintEl = document.getElementById('ret-unit-hint');
  const med = (state.medicines || []).find(m => String(m.id) === String(medId));
  if (!med || !unitSel || !hintEl) return;
  const factor = getMedUnitFactor(med);
  const sellUnit = getMedSellUnitName(med);
  const purchaseUnit = getMedPurchaseUnitName(med);
  if (factor > 1 && purchaseUnit.toLowerCase() !== sellUnit.toLowerCase()) {
    const isPurch = unitSel.value === 'purchase';
    hintEl.textContent = isPurch
      ? `1 ${purchaseUnit} = ${factor} ${sellUnit}`
      : `Satuan kecil (${sellUnit}) • 1 ${purchaseUnit} = ${factor} ${sellUnit}`;
    hintEl.classList.remove('hidden');
  } else {
    hintEl.textContent = '';
    hintEl.classList.add('hidden');
  }
}

function onReturnMedChange() {
  const medSel = document.getElementById('ret-med-select');
  const unitSel = document.getElementById('ret-unit-select');
  const hintEl = document.getElementById('ret-unit-hint');
  const medId = medSel?.value || '';
  const med = (state.medicines || []).find(m => String(m.id) === String(medId));
  const opt = medSel && medSel.selectedIndex >= 0 ? medSel.options[medSel.selectedIndex] : null;
  const defaultMode = opt?.getAttribute('data-default-unit-mode') || 'sell';
  populateReturnUnitSelect(unitSel, med, defaultMode, hintEl);
}

function populateEditReturnUnitOptions(preferredMode = null) {
  const medId = document.getElementById('edit-ret-med')?.value || '';
  const unitSel = document.getElementById('edit-ret-unit');
  const med = (state.medicines || []).find(m => String(m.id) === String(medId));
  const mode = preferredMode || unitSel?.value || 'sell';
  populateReturnUnitSelect(unitSel, med, mode, null);
}

function renderReturnRefOptions() {
  const type = document.getElementById('ret-type-select')?.value || 'Retur Penjualan';
  const refSel = document.getElementById('ret-ref-select');
  const medSel = document.getElementById('ret-med-select');
  const searchVal = String(document.getElementById('ret-ref-search')?.value || '').trim().toLowerCase();
  if (!refSel || !medSel) return;

  const prevRef = refSel.value || '';

  if (type === 'Retur Penjualan') {
    const sortedTx = sortLatestFirst(state.transactions);
    const filteredTx = searchVal
      ? sortedTx.filter(t => {
          const hay = `${t.id || ''} ${t.date || ''} ${t.customer || ''} ${t.staffName || ''}`.toLowerCase();
          return hay.includes(searchVal);
        })
      : sortedTx;
    const recentTx = filteredTx.slice(0, 250);
    const labelPrefix = searchVal ? `Hasil Pencarian (${recentTx.length})` : `${recentTx.length} terbaru`;
    refSel.innerHTML = `<option value="">-- Pilih Struk Penjualan (${labelPrefix}) --</option>` +
      recentTx.map(t => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.id)} • ${escapeHtml(formatDateDDMMYYYY(t.date || ''))} (${escapeHtml(t.customer || 'Umum')})</option>`).join('');
  } else {
    const sortedRcv = sortLatestFirst(state.receivings);
    const filteredRcv = searchVal
      ? sortedRcv.filter(r => {
          const hay = `${r.id || ''} ${r.invoiceNo || ''} ${r.spId || ''} ${r.date || ''} ${r.supplier || ''}`.toLowerCase();
          return hay.includes(searchVal);
        })
      : sortedRcv;
    const recentRcv = filteredRcv.slice(0, 250);
    const labelPrefix = searchVal ? `Hasil Pencarian (${recentRcv.length})` : `${recentRcv.length} terbaru`;
    refSel.innerHTML = `<option value="">-- Pilih Faktur Penerimaan (${labelPrefix}) --</option>` +
      recentRcv.map(r => `<option value="${escapeHtml(r.id)}">${escapeHtml(r.id)} / ${escapeHtml(r.invoiceNo || '-')} (${escapeHtml(r.supplier || '-')})</option>`).join('');
  }

  if (prevRef && [...refSel.options].some(o => o.value === prevRef)) {
    refSel.value = prevRef;
  } else {
    medSel.innerHTML = `<option value="">-- Pilih Struk / Faktur terlebih dahulu --</option>`;
    populateReturnUnitSelect(document.getElementById('ret-unit-select'), null, 'sell', document.getElementById('ret-unit-hint'));
  }
}

function onReturnRefChange() {
  const type = document.getElementById('ret-type-select')?.value || 'Retur Penjualan';
  const refVal = document.getElementById('ret-ref-select')?.value || '';
  const medSel = document.getElementById('ret-med-select');
  if (!medSel) return;

  if (!refVal) {
    medSel.innerHTML = `<option value="">-- Pilih Struk / Faktur terlebih dahulu --</option>`;
    populateReturnUnitSelect(document.getElementById('ret-unit-select'), null, 'sell', document.getElementById('ret-unit-hint'));
    return;
  }

  const medById = new Map((state.medicines || []).map(m => [String(m.id), m]));
  const allowedOptions = [];

  if (type === 'Retur Penjualan') {
    const trx = (state.transactions || []).find(t => String(t.id) === String(refVal));
    const items = Array.isArray(trx?.items) ? trx.items : [];
    const seenIds = new Set();
    items.forEach(it => {
      if (!it || it.isServiceFee) return;
      const mid = String(it.id || it.medicineId || '');
      if (!mid || seenIds.has(mid)) return;
      seenIds.add(mid);
      const med = medById.get(mid);
      const labelName = med ? `${med.sku} — ${med.name}` : (it.name || mid);
      const qtyBought = Number(it.qty) || 0;
      const curStock = med ? (Number(med.stock) || 0) : 0;
      const sUnit = med ? getMedSellUnitName(med) : 'Strip';
      const defaultMode = it.unitMode === 'purchase' ? 'purchase' : 'sell';
      allowedOptions.push(`<option value="${escapeHtml(mid)}" data-default-unit-mode="${defaultMode}">${escapeHtml(labelName)} (Dibeli: ${qtyBought} ${escapeHtml(sUnit)}, Stok: ${curStock} ${escapeHtml(sUnit)})</option>`);
    });
  } else {
    const rcv = (state.receivings || []).find(r => String(r.id) === String(refVal));
    const items = Array.isArray(rcv?.items) ? rcv.items : [];
    const seenIds = new Set();
    items.forEach(it => {
      if (!it) return;
      const mid = String(it.medicineId || it.id || '');
      if (!mid || seenIds.has(mid)) return;
      seenIds.add(mid);
      const med = medById.get(mid);
      const labelName = med ? `${med.sku} — ${med.name}` : (it.name || mid);
      const qtyRcv = Number(it.qtyReceived ?? it.qty ?? 0) || 0;
      const curStock = med ? (Number(med.stock) || 0) : 0;
      const sUnit = med ? getMedSellUnitName(med) : 'Strip';
      const factor = med ? getMedUnitFactor(med) : 1;
      const pUnit = med ? getMedPurchaseUnitName(med) : '';
      const rawSrc = String(it.sourceUnit || '').trim();
      const defaultMode = (factor > 1 && pUnit && rawSrc.toLowerCase() === pUnit.toLowerCase()) ? 'purchase' : 'sell';
      const rcvSummary = (defaultMode === 'purchase' && Number(it.sourceQty) > 0)
        ? `${Number(it.sourceQty)} ${pUnit} / ${qtyRcv} ${sUnit}`
        : `${qtyRcv} ${sUnit}`;
      allowedOptions.push(`<option value="${escapeHtml(mid)}" data-default-unit-mode="${defaultMode}">${escapeHtml(labelName)} (Diterima: ${escapeHtml(rcvSummary)}, Stok: ${curStock} ${escapeHtml(sUnit)})</option>`);
    });
  }

  if (!allowedOptions.length) {
    medSel.innerHTML = `<option value="">-- Tidak ada obat pada referensi ini --</option>`;
    populateReturnUnitSelect(document.getElementById('ret-unit-select'), null, 'sell', document.getElementById('ret-unit-hint'));
    return;
  }
  medSel.innerHTML = allowedOptions.join('');
  onReturnMedChange();
}

function computeReturnValue(med, returnType, baseQty) {
  const unitPrice = returnType === 'Retur Penjualan'
    ? (Number(med?.sellPrice) || 0)
    : (Number(med?.buyPrice) || 0);
  return (Number(baseQty) || 0) * unitPrice;
}

function applyReturnStockDelta(med, returnType, deltaBaseQty) {
  if (!med || !deltaBaseQty) return;
  const signedDelta = (returnType === 'Retur Penjualan') ? Number(deltaBaseQty) : -Number(deltaBaseQty);
  if (signedDelta > 0) {
    if (typeof addMedicineBatchStock === 'function') {
      addMedicineBatchStock(med, signedDelta, med.batch || '', med.expiryDate || getDaysFromNowISO(365), Number(med.buyPrice) || 0);
    }
    med.stock = Math.max(0, (Number(med.stock) || 0) + signedDelta);
  } else if (signedDelta < 0) {
    const decQty = Math.abs(signedDelta);
    if (typeof deductMedicineBatchStockFefo === 'function') {
      deductMedicineBatchStockFefo(med, decQty);
    }
    med.stock = Math.max(0, (Number(med.stock) || 0) - decQty);
  }
}

function formatReturnQtyWithUnit(r, medRef = null) {
  const baseQty = Math.max(0, Number(r?.qty) || 0);
  const sellUnit = String(r?.sellUnit || medRef?.unit || 'Strip').trim() || 'Strip';
  const srcUnit = String(r?.sourceUnit || '').trim();
  const srcQty = Math.max(0, Number(r?.sourceQty) || 0);
  const conv = Math.max(1, parseInt(r?.unitConversion || medRef?.unitConversion, 10) || 1);
  if (srcUnit && srcUnit.toLowerCase() !== sellUnit.toLowerCase() && conv > 1 && srcQty > 0) {
    return `${srcQty.toLocaleString('id-ID')} ${srcUnit} (${baseQty.toLocaleString('id-ID')} ${sellUnit})`;
  }
  return `${baseQty.toLocaleString('id-ID')} ${sellUnit}`;
}

function processReturnEntry() {
  if (!Array.isArray(state.returns)) state.returns = [];
  const returnType = document.getElementById('ret-type-select')?.value || 'Retur Penjualan';
  const refNo = (document.getElementById('ret-ref-select')?.value || '').trim() || '-';
  const medId = document.getElementById('ret-med-select')?.value;
  const unitMode = document.getElementById('ret-unit-select')?.value || 'sell';
  const rawQty = Math.max(1, parseInt(document.getElementById('ret-qty-input')?.value, 10) || 1);
  const reason = (document.getElementById('ret-reason-input')?.value || '').trim() || 'Retur obat';

  const med = state.medicines.find(m => m.id === medId);
  if (!med) {
    showToast('Pilih obat terlebih dahulu.', 'error');
    return;
  }

  const factor = getMedUnitFactor(med);
  const isPurchaseUnit = (unitMode === 'purchase') && factor > 1;
  const sellUnit = getMedSellUnitName(med);
  const sourceUnit = isPurchaseUnit ? getMedPurchaseUnitName(med) : sellUnit;
  const baseQty = isPurchaseUnit ? rawQty * factor : rawQty;

  if (returnType === 'Retur Pembelian' && (Number(med.stock) || 0) < baseQty) {
    showToast(`Stok ${med.name} tidak cukup untuk retur pembelian (${rawQty} ${sourceUnit} = ${baseQty} ${sellUnit}, stok: ${Number(med.stock) || 0} ${sellUnit}).`, 'error');
    return;
  }

  const retId = 'RET-' + getTodayISO().replace(/-/g, '') + '-' + String(state.returns.length + 1).padStart(2, '0');
  applyReturnStockDelta(med, returnType, baseQty);
  const unitNote = isPurchaseUnit ? ` [${rawQty} ${sourceUnit}]` : '';
  if (returnType === 'Retur Penjualan') {
    logStockMovement(med.id, retId, 'Masuk', `Retur Penjualan (${refNo})${unitNote}: ${reason}`, baseQty, 0, med.stock, med.batch || '', med.expiryDate || '');
  } else {
    logStockMovement(med.id, retId, 'Keluar', `Retur Pembelian (${refNo})${unitNote}: ${reason}`, 0, baseQty, med.stock, med.batch || '', med.expiryDate || '');
  }
  const value = computeReturnValue(med, returnType, baseQty);

  state.returns.unshift({
    id: retId,
    date: getTodayISO(),
    type: returnType,
    returnType,
    refNo,
    medicineId: med.id,
    sku: med.sku,
    medicineName: med.name,
    sourceUnit,
    sourceQty: rawQty,
    unitConversion: factor,
    sellUnit,
    qty: baseQty,
    buyPrice: Number(med?.buyPrice) || 0,
    value,
    reason
  });

  document.getElementById('ret-reason-input').value = '';
  document.getElementById('ret-qty-input').value = '1';
  saveState();
  refreshAllViews();
  showToast(`${retId} diproses (${rawQty} ${sourceUnit}).`);
}

function openEditReturnModal(retId) {
  const ret = (state.returns || []).find(r => r.id === retId);
  if (!ret) return;

  document.getElementById('edit-ret-id').value = ret.id;
  document.getElementById('edit-ret-code-label').textContent = `No. Retur: ${ret.id}`;
  document.getElementById('edit-ret-date').value = ret.date || getTodayISO();
  const editDateDisp = document.getElementById('edit-ret-date-display');
  if (editDateDisp && typeof formatDateDDMMYYYY === 'function') {
    editDateDisp.value = formatDateDDMMYYYY(ret.date || getTodayISO());
  }
  document.getElementById('edit-ret-type').value = ret.type || 'Retur Penjualan';
  document.getElementById('edit-ret-ref').value = ret.refNo || '-';

  const medSel = document.getElementById('edit-ret-med');
  medSel.innerHTML = state.medicines.map(m =>
    `<option value="${escapeHtml(m.id)}">${escapeHtml(m.sku)} — ${escapeHtml(m.name)} (Stok: ${Number(m.stock) || 0} ${escapeHtml(getMedSellUnitName(m))})</option>`
  ).join('');
  if (ret.medicineId && state.medicines.some(m => m.id === ret.medicineId)) {
    medSel.value = ret.medicineId;
  } else if (state.medicines.length) {
    medSel.value = state.medicines[0].id;
  }

  const med = state.medicines.find(m => m.id === medSel.value);
  const factor = med ? getMedUnitFactor(med) : 1;
  const sellUnit = med ? getMedSellUnitName(med) : 'Strip';
  const purchaseUnit = med ? getMedPurchaseUnitName(med) : '';
  const rawSrc = String(ret.sourceUnit || '').trim();
  const isPurchase = (
    factor > 1 &&
    purchaseUnit &&
    rawSrc.toLowerCase() === purchaseUnit.toLowerCase() &&
    rawSrc.toLowerCase() !== sellUnit.toLowerCase()
  );
  populateEditReturnUnitOptions(isPurchase ? 'purchase' : 'sell');

  const displayQty = isPurchase
    ? Math.max(1, parseInt(ret.sourceQty, 10) || Math.round((Number(ret.qty) || 1) / factor) || 1)
    : Math.max(1, parseInt(ret.qty, 10) || 1);

  document.getElementById('edit-ret-qty').value = String(displayQty);
  document.getElementById('edit-ret-reason').value = ret.reason || '';

  document.getElementById('return-edit-modal').classList.remove('hidden');
}

function closeEditReturnModal() {
  document.getElementById('return-edit-modal').classList.add('hidden');
}

bindFormWithConfirmation(
  'edit-return-form',
  'Konfirmasi Simpan Perubahan Retur',
  () => 'Simpan perubahan item retur obat ini dan sesuaikan stok sistem?',
  function (e) {
    e.preventDefault();
    const retId = document.getElementById('edit-ret-id').value;
    const ret = (state.returns || []).find(r => r.id === retId);
    if (!ret) return;

    const oldType = ret.type || 'Retur Penjualan';
    const oldBaseQty = Math.max(0, parseInt(ret.qty, 10) || 0);
    const oldMed = state.medicines.find(m => m.id === ret.medicineId);

    const newType = document.getElementById('edit-ret-type').value || 'Retur Penjualan';
    const newRef = (document.getElementById('edit-ret-ref').value || '').trim() || '-';
    const newMedId = document.getElementById('edit-ret-med').value;
    const newUnitMode = document.getElementById('edit-ret-unit')?.value || 'sell';
    const newRawQty = Math.max(1, parseInt(document.getElementById('edit-ret-qty').value, 10) || 1);
    const newReason = (document.getElementById('edit-ret-reason').value || '').trim() || 'Retur obat';
    const newDate = document.getElementById('edit-ret-date').value || ret.date || getTodayISO();

    const newMed = state.medicines.find(m => m.id === newMedId);
    if (!newMed) {
      showToast('Obat tidak ditemukan.', 'error');
      return;
    }

    const factor = getMedUnitFactor(newMed);
    const isPurchaseUnit = (newUnitMode === 'purchase') && factor > 1;
    const sellUnit = getMedSellUnitName(newMed);
    const sourceUnit = isPurchaseUnit ? getMedPurchaseUnitName(newMed) : sellUnit;
    const newBaseQty = isPurchaseUnit ? newRawQty * factor : newRawQty;

    // Batalkan efek retur lama terlebih dahulu
    if (oldMed && oldBaseQty > 0) {
      applyReturnStockDelta(oldMed, oldType, -oldBaseQty);
    }

    // Validasi stok bila retur pembelian baru mengurangi stok
    if (newType === 'Retur Pembelian' && (Number(newMed.stock) || 0) < newBaseQty) {
      if (oldMed && oldBaseQty > 0) {
        applyReturnStockDelta(oldMed, oldType, oldBaseQty);
      }
      showToast(`Stok ${newMed.name} tidak cukup untuk retur pembelian (${newRawQty} ${sourceUnit} = ${newBaseQty} ${sellUnit}).`, 'error');
      return;
    }

    // Terapkan efek retur baru
    applyReturnStockDelta(newMed, newType, newBaseQty);

    if (oldMed && oldMed.id === newMed.id) {
      const netDelta = (newType === 'Retur Penjualan' ? newBaseQty : -newBaseQty) - (oldType === 'Retur Penjualan' ? oldBaseQty : -oldBaseQty);
      if (netDelta !== 0) {
        logStockMovement(
          newMed.id,
          ret.id,
          netDelta > 0 ? 'Masuk' : 'Keluar',
          `Edit ${ret.id}: ${newReason}`,
          netDelta > 0 ? netDelta : 0,
          netDelta < 0 ? Math.abs(netDelta) : 0,
          newMed.stock
        );
      }
    } else {
      if (oldMed && oldBaseQty > 0) {
        logStockMovement(
          oldMed.id,
          ret.id,
          oldType === 'Retur Penjualan' ? 'Keluar' : 'Masuk',
          `Batal edit ${ret.id}`,
          oldType === 'Retur Penjualan' ? 0 : oldBaseQty,
          oldType === 'Retur Penjualan' ? oldBaseQty : 0,
          oldMed.stock
        );
      }
      logStockMovement(
        newMed.id,
        ret.id,
        newType === 'Retur Penjualan' ? 'Masuk' : 'Keluar',
        `Edit ${ret.id}: ${newReason}`,
        newType === 'Retur Penjualan' ? newBaseQty : 0,
        newType === 'Retur Penjualan' ? 0 : newBaseQty,
        newMed.stock
      );
    }

    ret.date = newDate;
    ret.type = newType;
    ret.returnType = newType;
    ret.refNo = newRef;
    ret.medicineId = newMed.id;
    ret.sku = newMed.sku;
    ret.medicineName = newMed.name;
    ret.sourceUnit = sourceUnit;
    ret.sourceQty = newRawQty;
    ret.unitConversion = factor;
    ret.sellUnit = sellUnit;
    ret.qty = newBaseQty;
    ret.buyPrice = Number(newMed?.buyPrice) || 0;
    ret.value = computeReturnValue(newMed, newType, newBaseQty);
    ret.reason = newReason;

    saveState();
    closeEditReturnModal();
    refreshAllViews();
    showToast(`${ret.id} diperbarui.`);
  }
);

function deleteReturnItem(retId) {
  if (!Array.isArray(state.returns)) state.returns = [];
  const idx = state.returns.findIndex(r => r.id === retId);
  if (idx === -1) return;
  const ret = state.returns[idx];

  const med = state.medicines.find(m => m.id === ret.medicineId);
  const qty = Math.max(0, parseInt(ret.qty, 10) || 0);
  const type = ret.type || 'Retur Penjualan';

  if (med && qty > 0) {
    applyReturnStockDelta(med, type, -qty);
    logStockMovement(
      med.id,
      ret.id,
      type === 'Retur Penjualan' ? 'Keluar' : 'Masuk',
      `Hapus ${ret.id}`,
      type === 'Retur Penjualan' ? 0 : qty,
      type === 'Retur Penjualan' ? qty : 0,
      med.stock
    );
  }

  state.returns.splice(idx, 1);
  saveState();
  refreshAllViews();
  showToast(`${retId} dihapus.`);
}

function renderReturnsView() {
  const list = Array.isArray(state.returns) ? state.returns : [];
  const badge = document.getElementById('nav-ret-badge');
  if (badge) badge.remove();

  renderReturnRefOptions();

  const tbody = document.getElementById('returns-history-tbody');
  if (!tbody) return;
  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="9" class="py-6 text-center text-xs text-slate-400">Belum ada riwayat retur obat.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map(r => {
    const medRef = (state.medicines || []).find(m => String(m.id) === String(r.medicineId));
    const qtyDisplay = formatReturnQtyWithUnit(r, medRef);
    return `
    <tr>
      <td class="py-2 pr-2 font-mono text-xs font-bold text-center">${escapeHtml(r.id)}</td>
      <td class="py-2 px-2 text-xs tabular-nums text-center">${escapeHtml(formatDateDDMMYYYY(r.date))}</td>
      <td class="py-2 px-2 text-xs font-semibold text-center">${escapeHtml(r.type)}</td>
      <td class="py-2 px-2 font-mono text-xs text-center">${escapeHtml(r.refNo || '-')}</td>
      <td class="py-2 px-2 font-semibold text-left col-med-name">${escapeHtml(r.medicineName)}</td>
      <td class="py-2 px-2 tabular-nums font-bold text-center">${escapeHtml(qtyDisplay)}</td>
      <td class="py-2 px-2 tabular-nums font-bold text-center">${formatRupiah(r.value || 0)}</td>
      <td class="py-2 px-2 text-xs text-center">${escapeHtml(r.reason || '-')}</td>
      <td class="py-2 pl-2 whitespace-nowrap space-x-1 text-left col-med-name">
        ${iconActionBtn('Edit Item Retur', 'text-amber-600', `openEditReturnModal('${escapeHtml(r.id)}')`, ICON_EDIT)}
        ${iconActionBtn('Hapus Item Retur', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus Retur', 'Hapus item retur ${escapeHtml(r.id)} (${escapeHtml(r.medicineName)}) dan kembalikan penyesuaian stok?', () => deleteReturnItem('${escapeHtml(r.id)}'), 'danger')`, ICON_DELETE)}
      </td>
    </tr>
  `;
  }).join('');
}

function computeBatchEdBalancesFromMovements(med) {
  if (!med) return [];
  const rawMovs = (typeof getMovementsByMedicineId === 'function')
    ? getMovementsByMedicineId(med.id)
    : (Array.isArray(state.stockMovements)
        ? state.stockMovements.filter(mv => String(mv?.medicineId || '') === String(med.id || ''))
        : []);
  if (!rawMovs.length) return [];

  const chrono = rawMovs
    .map((mv, idx) => {
      const isAwal = String(mv?.ref || '').trim().toUpperCase() === 'AWAL';
      const tsRaw = String(mv?.timestamp || mv?.date || '');
      const tsMs = Date.parse(tsRaw);
      return { mv, idx, isAwal, tsRaw, tsMs: Number.isFinite(tsMs) ? tsMs : NaN };
    })
    .sort((a, b) => {
      if (a.isAwal && !b.isAwal) return -1;
      if (!a.isAwal && b.isAwal) return 1;
      if (Number.isFinite(a.tsMs) && Number.isFinite(b.tsMs) && a.tsMs !== b.tsMs) {
        return a.tsMs - b.tsMs;
      }
      const cmp = a.tsRaw.localeCompare(b.tsRaw);
      return cmp !== 0 ? cmp : (a.idx - b.idx);
    });

  const mapByKey = new Map();
  let unallocatedOut = 0;

  const getOrCreateBucket = (batchRaw, edRaw) => {
    const batchClean = normalizeBatchCode(batchRaw);
    const edClean = normalizeExpiryIso(edRaw);
    const key = `${batchClean.toLowerCase()}||${edClean}`;
    let cur = mapByKey.get(key);
    if (!cur) {
      cur = {
        batch: batchClean || '-',
        expiryDate: edClean,
        qty: 0
      };
      mapByKey.set(key, cur);
    }
    return cur;
  };

  chrono.forEach(item => {
    const mv = item.mv;
    const qIn = Math.max(0, Number(mv?.qtyIn) || 0);
    const qOut = Math.max(0, Number(mv?.qtyOut) || 0);
    const rawBatch = String(mv?.batch || '').trim();
    const rawEd = String(mv?.expiryDate || mv?.ed || '').trim();
    const hasExplicitBatch = Boolean(rawBatch && rawBatch !== '-' && rawBatch.toLowerCase() !== 'obat lainnya');

    if (qIn > 0) {
      const resolved = (typeof resolveMovementBatchAndEd === 'function')
        ? resolveMovementBatchAndEd(mv, med)
        : { batch: rawBatch || '-', expiryDate: rawEd };
      const bucket = getOrCreateBucket(resolved.batch, resolved.expiryDate);
      bucket.qty += qIn;
    }

    if (qOut > 0) {
      if (hasExplicitBatch) {
        const bucket = getOrCreateBucket(rawBatch, rawEd);
        if (bucket.qty >= qOut) {
          bucket.qty -= qOut;
        } else {
          const rem = qOut - Math.max(0, bucket.qty);
          bucket.qty = 0;
          unallocatedOut += rem;
        }
      } else {
        unallocatedOut += qOut;
      }
    }
  });

  const entries = Array.from(mapByKey.values()).sort((a, b) => {
    const ea = normalizeExpiryIso(a.expiryDate) || '9999-12-31';
    const eb = normalizeExpiryIso(b.expiryDate) || '9999-12-31';
    const cmp = ea.localeCompare(eb);
    if (cmp !== 0) return cmp;
    return normalizeBatchCode(a.batch).localeCompare(normalizeBatchCode(b.batch));
  });

  if (unallocatedOut > 0) {
    let rem = unallocatedOut;
    for (let i = 0; i < entries.length && rem > 0; i++) {
      const avail = Math.max(0, Number(entries[i].qty) || 0);
      if (avail <= 0) continue;
      const cut = Math.min(avail, rem);
      entries[i].qty = avail - cut;
      rem -= cut;
    }
  }

  return entries.filter(entry => (Number(entry.qty) || 0) > 0);
}

function expandMedicineFefoBatchRows(medicines) {
  const list = Array.isArray(medicines) ? medicines : [];
  if (!list.length) return [];
  const todayMs = new Date(getTodayISO() + 'T00:00:00').getTime();
  const daysCache = new Map();
  const getDaysForExp = (expStr) => {
    if (!expStr) return 999999;
    if (daysCache.has(expStr)) return daysCache.get(expStr);
    const val = Math.ceil((new Date(expStr + 'T00:00:00').getTime() - todayMs) / 86400000);
    daysCache.set(expStr, val);
    return val;
  };

  const rows = [];
  for (let i = 0; i < list.length; i++) {
    const m = list[i];
    if (!m) continue;
    const rawMStock = Math.max(0, Number(m.stock) || 0);
    const totalStock = typeof getEffectiveMedicineStock === 'function'
      ? getEffectiveMedicineStock(m)
      : rawMStock;
    if (totalStock <= 0) continue;

    const batchArr = Array.isArray(m.batches) ? m.batches : [];
    let batchSum = 0;
    const activeBatches = [];
    for (let j = 0; j < batchArr.length; j++) {
      const bq = Math.max(0, Number(batchArr[j]?.qty) || 0);
      if (bq > 0) {
        batchSum += bq;
        activeBatches.push({
          batch: normalizeBatchCode(batchArr[j].batch),
          expiryDate: normalizeExpiryIso(batchArr[j].expiryDate || batchArr[j].ed || ''),
          qty: bq,
          buyPrice: Number(batchArr[j]?.buyPrice) || (Number(m.buyPrice) || 0)
        });
      }
    }

    const hasGenericOnly = activeBatches.length === 1 && activeBatches[0].batch === '-' && !activeBatches[0].expiryDate;
    const needCheckMovements = !activeBatches.length || Math.abs(batchSum - totalStock) > 0.0001 || hasGenericOnly || activeBatches.length === 1;
    if (needCheckMovements) {
      const txBatches = computeBatchEdBalancesFromMovements(m);
      const txSum = txBatches.reduce((acc, it) => acc + (Number(it.qty) || 0), 0);
      if (txBatches.length > 0 && Math.abs(txSum - totalStock) <= 0.0001 && (txBatches.length > activeBatches.length || Math.abs(batchSum - totalStock) > 0.0001 || hasGenericOnly)) {
        m.batches = txBatches.map(it => ({
          batch: normalizeBatchCode(it.batch),
          expiryDate: normalizeExpiryIso(it.expiryDate),
          qty: Number(it.qty) || 0,
          buyPrice: Number(m.buyPrice) || 0
        }));
        if (typeof syncMedicinePrimaryBatchFromList === 'function') {
          syncMedicinePrimaryBatchFromList(m);
        }
      } else if (txBatches.length > 1 && txBatches.length > activeBatches.length) {
        m.batches = txBatches.map(it => ({
          batch: normalizeBatchCode(it.batch),
          expiryDate: normalizeExpiryIso(it.expiryDate),
          qty: Number(it.qty) || 0,
          buyPrice: Number(m.buyPrice) || 0
        }));
        if (typeof reconcileMedicineBatchesToStock === 'function') {
          reconcileMedicineBatchesToStock(m, totalStock);
        }
        if (typeof syncMedicinePrimaryBatchFromList === 'function') {
          syncMedicinePrimaryBatchFromList(m);
        }
      } else if ((!activeBatches.length || Math.abs(batchSum - totalStock) > 0.0001) && typeof reconcileMedicineBatchesToStock === 'function') {
        reconcileMedicineBatchesToStock(m, totalStock);
      }
    }

    const curBatches = Array.isArray(m.batches)
      ? m.batches.filter(b => (Number(b?.qty) || 0) > 0)
      : [];

    if (curBatches.length > 0) {
      for (let j = 0; j < curBatches.length; j++) {
        const b = curBatches[j];
        const bq = Number(b?.qty) || 0;
        if (bq <= 0) continue;
        const rawExp = normalizeExpiryIso(b.expiryDate || b.ed || '');
        const hasRealEd = Boolean(rawExp);
        rows.push({
          id: m.id,
          sku: m.sku,
          name: m.name,
          batch: normalizeBatchCode(b.batch),
          expiryDate: rawExp,
          hasRealEd,
          stock: bq,
          daysLeft: hasRealEd ? getDaysForExp(rawExp) : 999999
        });
      }
    } else {
      const rawExp = normalizeExpiryIso(m.expiryDate || '');
      const hasRealEd = Boolean(rawExp);
      rows.push({
        id: m.id,
        sku: m.sku,
        name: m.name,
        batch: normalizeBatchCode(m.batch),
        expiryDate: rawExp,
        hasRealEd,
        stock: totalStock,
        daysLeft: hasRealEd ? getDaysForExp(rawExp) : 999999
      });
    }
  }
  return rows.sort((a, b) => a.daysLeft - b.daysLeft);
}


function renderFefoView() {
  const tbody = document.getElementById('fefo-tbody');
  if (!tbody) return;
  const q = (document.getElementById('fefo-search-input')?.value || '').toLowerCase().trim();
  const filter = document.getElementById('fefo-filter-select')?.value || 'all';
  const rows = expandMedicineFefoBatchRows(state.medicines).filter(item => {
    if (q) {
      const matchQ = String(item.name || '').toLowerCase().includes(q)
        || String(item.sku || '').toLowerCase().includes(q)
        || String(item.batch || '').toLowerCase().includes(q);
      if (!matchQ) return false;
    }
    if (filter === 'critical') return item.hasRealEd && item.daysLeft <= 90;
    if (filter === 'warning') return item.hasRealEd && item.daysLeft > 90 && item.daysLeft <= 180;
    return true;
  });

  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="py-6 text-center text-xs text-slate-400">Tidak ada data batch pada filter ini.</td></tr>`;
    return;
  }

  tbody.innerHTML = rows.map(r => {
    const isExpired = r.hasRealEd && r.daysLeft < 0;
    const isCrit = r.hasRealEd && r.daysLeft <= 90;
    const isWarn = r.hasRealEd && r.daysLeft > 90 && r.daysLeft <= 180;
    const badgeClass = !r.hasRealEd
      ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
      : (isExpired || isCrit)
        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
        : isWarn
          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300';
    const priorityLabel = !r.hasRealEd
      ? 'Tanpa ED'
      : isExpired ? 'Kadaluwarsa' : isCrit ? 'Prioritas Utama (FEFO)' : isWarn ? 'Waspada' : 'Aman';
    const edDisplay = r.hasRealEd ? escapeHtml(formatDateDDMMYYYY(r.expiryDate)) : '-';
    const daysDisplay = r.hasRealEd ? `${r.daysLeft} hr` : '-';

    return `
      <tr>
        <td class="py-2 pr-2 font-mono text-xs text-center">${escapeHtml(r.sku)}</td>
        <td class="py-2 px-2 font-semibold text-left col-med-name">${escapeHtml(r.name)}</td>
        <td class="py-2 px-2 font-mono text-xs text-center">${escapeHtml(r.batch || '-')}</td>
        <td class="py-2 px-2 text-xs tabular-nums text-center">${edDisplay}</td>
        <td class="py-2 px-2 tabular-nums font-bold ${isCrit ? 'text-rose-600' : ''} text-center">${daysDisplay}</td>
        <td class="py-2 px-2 tabular-nums font-bold text-center">${Number(r.stock) || 0}</td>
        <td class="py-2 pl-2 text-center"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold ${badgeClass}">${priorityLabel}</span></td>
      </tr>
    `;
  }).join('');
}

function resetCategoryForm() {
  const form = document.getElementById('category-form');
  if (form) form.reset();
  const idEl = document.getElementById('cat-edit-id');
  const titleEl = document.getElementById('cat-form-title');
  const cancelBtn = document.getElementById('cat-cancel-edit-btn');
  const markupEl = document.getElementById('cat-markup-input');
  if (idEl) idEl.value = '';
  if (titleEl) titleEl.textContent = 'Tambah Golongan';
  if (cancelBtn) cancelBtn.classList.add('hidden');
  if (markupEl) markupEl.value = 25;
}

function startEditCategory(catId) {
  const cat = (state.categories || []).find(c => c.id === catId);
  if (!cat) return;
  document.getElementById('cat-edit-id').value = cat.id;
  document.getElementById('cat-form-title').textContent = 'Edit Golongan';
  document.getElementById('cat-name-input').value = cat.name || '';
  document.getElementById('cat-markup-input').value = Number(cat.markup) || 0;
  const cancelBtn = document.getElementById('cat-cancel-edit-btn');
  if (cancelBtn) cancelBtn.classList.remove('hidden');
  document.getElementById('cat-name-input').focus();
}

let priceHistoryPage = 1;

function updateHargaJualSimulation() {
  const ppnInput = document.getElementById('hj-ppn-input');
  const rStepEl = document.getElementById('hj-rounding-step');
  const rModeEl = document.getElementById('hj-rounding-mode');
  const buyInput = document.getElementById('hj-sim-buy');
  const catSel = document.getElementById('hj-sim-category');
  const resEl = document.getElementById('hj-sim-result');
  const brkEl = document.getElementById('hj-sim-breakdown');
  if (!resEl || !brkEl) return;

  const ppnPct = Math.max(0, Number(ppnInput?.value) || 0);
  const stepVal = rStepEl ? rStepEl.value : (state?.settings?.priceRoundingStep ?? '500');
  const modeVal = rModeEl ? rModeEl.value : (state?.settings?.priceRoundingMode || 'ceil');
  const buyVal = Math.max(0, Number(buyInput?.value) || 0);
  const catName = catSel?.value || '';
  const mkPct = getCategoryMarkup(catName);
  const afterPpn = buyVal * (1 + ppnPct / 100);
  const finalSell = applyPriceRoundingWithOptions(afterPpn * (1 + mkPct / 100), stepVal, modeVal);

  resEl.textContent = formatRupiah(finalSell);
  brkEl.textContent = `Beli+PPN ${ppnPct}%: ${formatRupiah(Math.round(afterPpn))} • Mk ${mkPct}%`;
}

function savePricingRulesSetting() {
  const ppnInput = document.getElementById('hj-ppn-input');
  const rStepEl = document.getElementById('hj-rounding-step');
  const rModeEl = document.getElementById('hj-rounding-mode');
  const newPpn = ppnInput ? Math.max(0, Number(ppnInput.value) || 0) : getActivePpnPct();
  const newStep = rStepEl ? String(rStepEl.value ?? '500') : String(state?.settings?.priceRoundingStep ?? '500');
  const newMode = rModeEl ? String(rModeEl.value || 'ceil') : String(state?.settings?.priceRoundingMode || 'ceil');

  state.settings = state.settings || {};
  state.settings.ppnPct = newPpn;
  state.settings.priceRoundingStep = newStep;
  state.settings.priceRoundingMode = newMode;
  saveState();
  renderCategoriesTable();
  showToast(`Pengaturan PPN ${newPpn}% & pembulatan harga jual disimpan.`);
}

function confirmRecalculateAllSellPrices() {
  const ppnInput = document.getElementById('hj-ppn-input');
  const rStepEl = document.getElementById('hj-rounding-step');
  const rModeEl = document.getElementById('hj-rounding-mode');
  const targetPpn = ppnInput ? Math.max(0, Number(ppnInput.value) || 0) : getActivePpnPct();
  const targetStep = rStepEl ? String(rStepEl.value ?? '500') : String(state?.settings?.priceRoundingStep ?? '500');
  const targetMode = rModeEl ? String(rModeEl.value || 'ceil') : String(state?.settings?.priceRoundingMode || 'ceil');
  const autoCount = (state.medicines || []).filter(m => m.priceMode !== 'manual').length;
  if (!autoCount) {
    showToast('Tidak ada obat dengan mode harga otomatis.', 'error');
    return;
  }
  const stepLabel = Number(targetStep) > 0 ? `Kelipatan Rp ${Number(targetStep).toLocaleString('id-ID')} (${targetMode === 'round' ? 'Terdekat' : 'Ke Atas'})` : 'Tanpa Pembulatan';
  requestConfirmAction(
    'Terapkan Tarif PPN, Markup & Pembulatan',
    `Hitung ulang harga jual untuk ${autoCount.toLocaleString('id-ID')} obat mode otomatis menggunakan rumus (Harga Beli + PPN ${targetPpn}%) + Markup Golongan dengan ${stepLabel}?`,
    () => recalculateAllAutoSellPrices(targetPpn, targetStep, targetMode),
    'warning'
  );
}

function recalculateAllAutoSellPrices(targetPpn, targetStep, targetMode) {
  state.settings = state.settings || {};
  state.settings.ppnPct = Math.max(0, Number(targetPpn) || 0);
  if (targetStep !== undefined) state.settings.priceRoundingStep = String(targetStep);
  if (targetMode !== undefined) state.settings.priceRoundingMode = String(targetMode || 'ceil');
  let changedCount = 0;
  (state.medicines || []).forEach(med => {
    if (med.priceMode === 'manual') return;
    const buy = Math.max(0, Number(med.buyPrice) || 0);
    const oldSell = Math.round(Number(med.sellPrice) || 0);
    const newSell = computeStandardSellPrice(buy, med.category);
    if (oldSell !== newSell) {
      recordSellPriceHistory(med, buy, buy, oldSell, newSell, 'Update Tarif PPN/Markup');
      med.sellPrice = newSell;
      changedCount += 1;
    }
  });
  saveState();
  refreshAllViews();
  showToast(changedCount > 0
    ? `Harga jual ${changedCount.toLocaleString('id-ID')} obat diperbarui & dicatat di riwayat.`
    : `Aturan PPN ${state.settings.ppnPct}% & pembulatan disimpan (tidak ada selisih harga baru).`);
}

function onPriceHistoryFilterChange() {
  priceHistoryPage = 1;
  renderPriceHistoryTable();
}

function changePriceHistoryPage(delta) {
  priceHistoryPage = Math.max(1, priceHistoryPage + delta);
  renderPriceHistoryTable();
}

function getFilteredPriceHistory() {
  const q = (document.getElementById('ph-search-input')?.value || '').toLowerCase().trim();
  const src = (document.getElementById('ph-source-filter')?.value || '').trim();
  const list = Array.isArray(state.priceHistory) ? state.priceHistory : [];
  return list.filter(item => {
    if (src && item.source !== src && !String(item.source || '').startsWith(src)) return false;
    if (!q) return true;
    return (
      String(item.medicineName || '').toLowerCase().includes(q) ||
      String(item.sku || '').toLowerCase().includes(q) ||
      String(item.category || '').toLowerCase().includes(q)
    );
  });
}

function renderPriceHistoryTable() {
  const tbody = document.getElementById('price-history-tbody');
  if (!tbody) return;
  const filtered = getFilteredPriceHistory();
  const pageSize = Math.max(10, parseInt(document.getElementById('ph-page-size')?.value, 10) || 50);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  if (priceHistoryPage > totalPages) priceHistoryPage = totalPages;

  const startIdx = (priceHistoryPage - 1) * pageSize;
  const pageItems = filtered.slice(startIdx, startIdx + pageSize);

  const countEl = document.getElementById('ph-count-label');
  const infoEl = document.getElementById('ph-page-info');
  const prevBtn = document.getElementById('ph-prev-btn');
  const nextBtn = document.getElementById('ph-next-btn');
  if (countEl) countEl.textContent = `${filtered.length.toLocaleString('id-ID')} riwayat perubahan`;
  if (infoEl) infoEl.textContent = `Hal ${priceHistoryPage} / ${totalPages}`;
  if (prevBtn) prevBtn.disabled = priceHistoryPage <= 1;
  if (nextBtn) nextBtn.disabled = priceHistoryPage >= totalPages;

  if (!pageItems.length) {
    tbody.innerHTML = `<tr><td colspan="9" class="py-6 text-center text-xs text-slate-400">Belum ada riwayat perubahan harga jual obat.</td></tr>`;
    return;
  }

  tbody.innerHTML = pageItems.map(h => {
    const diff = Number(h.diff) || ((Number(h.newSellPrice) || 0) - (Number(h.oldSellPrice) || 0));
    const diffClass = diff > 0
      ? 'text-emerald-600 dark:text-emerald-400'
      : diff < 0
        ? 'text-rose-600 dark:text-rose-400'
        : 'text-slate-500';
    const diffPrefix = diff > 0 ? '+' : '';
    return `
      <tr>
        <td class="py-2 px-3 text-xs tabular-nums whitespace-nowrap text-slate-500 text-center">${escapeHtml(formatDateDDMMYYYY(h.timestamp || h.date))}</td>
        <td class="py-2 px-3 font-mono text-xs whitespace-nowrap text-center">${escapeHtml(h.sku || '-')}</td>
        <td class="py-2 px-3 font-semibold text-left col-med-name">${escapeHtml(h.medicineName || '-')}</td>
        <td class="py-2 px-3 text-xs tabular-nums whitespace-nowrap text-slate-500 text-center">${formatRupiah(h.oldBuyPrice)} → ${formatRupiah(h.newBuyPrice)}</td>
        <td class="py-2 px-3 tabular-nums whitespace-nowrap text-slate-500 text-center">${formatRupiah(h.oldSellPrice)}</td>
        <td class="py-2 px-3 tabular-nums whitespace-nowrap font-bold text-brand-700 dark:text-brand-400 text-center">${formatRupiah(h.newSellPrice)}</td>
        <td class="py-2 px-3 tabular-nums whitespace-nowrap font-bold ${diffClass} text-center">${diffPrefix}${formatRupiah(diff)}</td>
        <td class="py-2 px-3 text-xs text-center"><span class="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-medium">${escapeHtml(h.source || '-')}</span></td>
        <td class="py-2 px-3 text-xs text-slate-600 dark:text-slate-300 text-center">${escapeHtml(h.staff || '-')}</td>
      </tr>
    `;
  }).join('');
}

function exportPriceHistoryToExcel() {
  const allRows = getFilteredPriceHistory();
  if (!allRows.length) {
    showToast('Tidak ada data riwayat perubahan harga untuk diekspor.', 'error');
    return;
  }
  const cutoffDate = new Date(Date.now() - (MAX_EXPORT_RANGE_DAYS * 86400000)).toISOString().slice(0, 10);
  const rows = allRows.filter(h => String(h.date || h.timestamp || '').slice(0, 10) >= cutoffDate);
  if (rows.length < allRows.length) {
    showExportRangeWarning(
      `Data riwayat perubahan harga melebihi rentang 1 tahun (${allRows.length.toLocaleString('id-ID')} baris). Hanya ${rows.length.toLocaleString('id-ID')} data dalam 1 tahun terakhir yang diekspor.`
    );
    if (!rows.length) return;
  }
  const trHtml = rows.map((h, i) => `
    <tr>
      <td class="text-center">${i + 1}</td>
      <td class="text-center">${escapeHtml(formatDateDDMMYYYY(h.timestamp || h.date))}</td>
      <td class="text-center">${escapeHtml(h.sku || '-')}</td>
      <td class="text-left col-med-name">${escapeHtml(h.medicineName || '-')}</td>
      <td class="text-center">${Number(h.oldBuyPrice) || 0}</td>
      <td class="text-center">${Number(h.newBuyPrice) || 0}</td>
      <td class="text-center">${Number(h.oldSellPrice) || 0}</td>
      <td class="text-center">${Number(h.newSellPrice) || 0}</td>
      <td class="text-center">${Number(h.diff) || 0}</td>
      <td class="text-center">${escapeHtml(h.source || '-')}</td>
      <td class="text-center">${escapeHtml(h.staff || '-')}</td>
    </tr>
  `).join('');
  const headerHtml = buildExcelBrandHeaderHtml('Riwayat Perubahan Harga Jual Obat');
  const sigHtml = buildExcelSignatureFooterHtml();
  const htmlDoc = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="UTF-8" />${EXCEL_HTML_STYLE}</head><body>${headerHtml}<table border="1"><thead><tr><th class="text-center">No</th><th class="text-center">Waktu</th><th class="text-center">SKU</th><th class="text-left col-med-name">Nama Obat</th><th class="text-center">Harga Beli Lama</th><th class="text-center">Harga Beli Baru</th><th class="text-center">Harga Jual Lama</th><th class="text-center">Harga Jual Baru</th><th class="text-center">Selisih</th><th class="text-center">Sumber</th><th class="text-center">Petugas</th></tr></thead><tbody>${trHtml}</tbody></table>${sigHtml}</body></html>`;
  const blob = new Blob(['﻿' + htmlDoc], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  saveExportBlob(blob, `riwayat-harga-jual-${getTodayISO()}.xls`);
}

function exportPriceHistoryToPdf() {
  const allRows = getFilteredPriceHistory();
  if (!allRows.length) {
    showToast('Tidak ada data riwayat perubahan harga untuk dicetak.', 'error');
    return;
  }
  const cutoffDate = new Date(Date.now() - (MAX_EXPORT_RANGE_DAYS * 86400000)).toISOString().slice(0, 10);
  const rows = allRows.filter(h => String(h.date || h.timestamp || '').slice(0, 10) >= cutoffDate);
  if (rows.length < allRows.length) {
    showExportRangeWarning(
      `Data riwayat perubahan harga melebihi rentang 1 tahun (${allRows.length.toLocaleString('id-ID')} baris). Hanya ${rows.length.toLocaleString('id-ID')} data dalam 1 tahun terakhir yang dicetak.`
    );
    if (!rows.length) return;
  }
  const upCount = rows.filter(r => (Number(r.diff) || 0) > 0).length;
  const downCount = rows.filter(r => (Number(r.diff) || 0) < 0).length;
  const html = buildStyledPdfDocumentHtml({
    title: 'RIWAYAT PERUBAHAN HARGA JUAL OBAT',
    subtitle: `Tarif PPN Aktif: ${getActivePpnPct()}% • Rumus: (Harga Beli + PPN %) + Markup %`,
    periodText: `Per Tanggal ${formatDateDDMMYYYY(getTodayISO())}`,
    summaryCards: [
      { label: 'Total Perubahan', value: rows.length.toLocaleString('id-ID') },
      { label: 'Harga Naik', value: upCount.toLocaleString('id-ID'), color: '#059669' },
      { label: 'Harga Turun', value: downCount.toLocaleString('id-ID'), color: '#e11d48' },
      { label: 'Tarif PPN', value: `${getActivePpnPct()}%` }
    ],
    headers: [
      { label: 'No', align: 'center' },
      { label: 'Waktu' },
      { label: 'SKU' },
      { label: 'Nama Obat', bold: true },
      { label: 'Jual Lama', align: 'right' },
      { label: 'Jual Baru', align: 'right', bold: true },
      { label: 'Selisih', align: 'right', bold: true },
      { label: 'Sumber' },
      { label: 'Petugas' }
    ],
    rows: rows.map((h, i) => {
      const d = Number(h.diff) || 0;
      return [
        i + 1,
        escapeHtml(formatDateDDMMYYYY(h.timestamp || h.date)),
        escapeHtml(h.sku || '-'),
        escapeHtml(h.medicineName || '-'),
        formatRupiah(h.oldSellPrice),
        formatRupiah(h.newSellPrice),
        `${d > 0 ? '+' : ''}${formatRupiah(d)}`,
        escapeHtml(h.source || '-'),
        escapeHtml(h.staff || '-')
      ];
    })
  });
  openStyledPrintSheet(html, `Riwayat_Harga_Jual_${getTodayISO()}`, 'landscape');
}

function renderCategoriesTable() {
  const ppnPct = getActivePpnPct();
  const ppnInput = document.getElementById('hj-ppn-input');
  if (ppnInput && document.activeElement !== ppnInput) {
    ppnInput.value = ppnPct;
  }
  const rStepEl = document.getElementById('hj-rounding-step');
  if (rStepEl && document.activeElement !== rStepEl) {
    rStepEl.value = String(state?.settings?.priceRoundingStep ?? '500');
  }
  const rModeEl = document.getElementById('hj-rounding-mode');
  if (rModeEl && document.activeElement !== rModeEl) {
    rModeEl.value = String(state?.settings?.priceRoundingMode || 'ceil');
  }

  const simCatSel = document.getElementById('hj-sim-category');
  if (simCatSel) {
    const prevSim = simCatSel.value;
    simCatSel.innerHTML = state.categories.map(c =>
      `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)} (Markup ${Number(c.markup ?? c.markupPct) || 0}%)</option>`
    ).join('');
    if (prevSim && state.categories.some(c => c.name === prevSim)) {
      simCatSel.value = prevSim;
    }
  }
  updateHargaJualSimulation();

  document.getElementById('categories-tbody').innerHTML = state.categories.map(c => {
    const mk = Number(c.markup ?? c.markupPct) || 0;
    const totalFactorPct = (((1 + ppnPct / 100) * (1 + mk / 100) - 1) * 100);
    const count = state.medicines.filter(m => m.category === c.name).length;
    return `
      <tr>
        <td class="py-2 pr-2 font-semibold text-left col-med-name">${escapeHtml(c.name)}</td>
        <td class="py-2 px-2 tabular-nums text-slate-500 text-center">${ppnPct}%</td>
        <td class="py-2 px-2 tabular-nums font-bold text-brand-700 dark:text-brand-400 text-center">${mk}%</td>
        <td class="py-2 px-2 tabular-nums font-semibold text-emerald-700 dark:text-emerald-400 text-center">+${totalFactorPct.toFixed(2)}%</td>
        <td class="py-2 px-2 tabular-nums text-center">${count}</td>
        <td class="py-2 pl-2 whitespace-nowrap space-x-1 text-left col-med-name">
          ${iconActionBtn('Edit', 'text-amber-600', `requestConfirmAction('Konfirmasi Edit Golongan', 'Edit golongan ${escapeHtml(c.name)}?', () => startEditCategory('${escapeHtml(c.id)}'), 'warning')`, ICON_EDIT)}
          ${iconActionBtn('Hapus', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus Golongan', 'Hapus golongan ${escapeHtml(c.name)}?', () => deleteCategory('${escapeHtml(c.id)}'), 'danger')`, ICON_DELETE)}
        </td>
      </tr>
    `;
  }).join('');

  renderPriceHistoryTable();
}

bindFormWithConfirmation('category-form', 'Konfirmasi Simpan Golongan', () => 'Simpan golongan obat dan tarif markup ini?', function (e) {
  e.preventDefault();
  const editId = (document.getElementById('cat-edit-id')?.value || '').trim();
  const name = (document.getElementById('cat-name-input').value || '').trim();
  const markup = Math.max(0, Number(document.getElementById('cat-markup-input').value) || 0);
  if (!name) return;

  const duplicate = state.categories.find(
    c => c.name.toLowerCase() === name.toLowerCase() && c.id !== editId
  );

  if (editId) {
    const target = state.categories.find(c => c.id === editId);
    if (target) {
      const oldName = target.name;
      if (duplicate) {
        state.medicines.forEach(m => {
          if (m.category === oldName) m.category = duplicate.name;
        });
        duplicate.markup = markup;
        state.categories = state.categories.filter(c => c.id !== editId);
      } else {
        target.name = name;
        target.markup = markup;
        if (oldName !== name) {
          state.medicines.forEach(m => {
            if (m.category === oldName) m.category = name;
          });
        }
      }
    }
  } else if (duplicate) {
    duplicate.markup = markup;
  } else {
    state.categories.push({ id: 'cat-' + Date.now(), name, markup });
  }

  resetCategoryForm();
  saveState();
  refreshAllViews();
  showToast('Golongan tersimpan.');
});

function deleteCategory(catId) {
  if (state.categories.length <= 1) {
    showToast('Minimal 1 golongan.', 'error');
    return;
  }
  const target = state.categories.find(c => c.id === catId);
  const remaining = state.categories.filter(c => c.id !== catId);
  const fallbackCat = remaining[0];
  if (target && fallbackCat) {
    (state.medicines || []).forEach(m => {
      if (String(m.category || '').toLowerCase() === String(target.name || '').toLowerCase()) {
        m.category = fallbackCat.name;
      }
    });
  }
  state.categories = remaining;
  saveState();
  refreshAllViews();
  showToast('Golongan dihapus.');
}

function populateSettingsForm() {
  document.getElementById('set-store-name').value = state.settings.storeName || '';
  const cityEl = document.getElementById('set-store-city');
  if (cityEl) cityEl.value = state.settings.storeCity || extractCityFromAddress(state.settings.storeAddress || '') || '';
  document.getElementById('set-store-address').value = state.settings.storeAddress || '';
  document.getElementById('set-apoteker-name').value = state.settings.apotekerName || '';
  document.getElementById('set-sia-number').value = state.settings.siaNumber || '';
  document.getElementById('set-sipa-number').value = state.settings.sipaNumber || '';
  const bdirEl = document.getElementById('set-backup-dir');
  if (bdirEl) bdirEl.value = state.settings.backupDir || 'C:\\aplikasi apotek\\backups';
  document.getElementById('set-receipt-footer').value = state.settings.receiptFooter || '';
  document.getElementById('set-lock-enabled').checked = Boolean(state.settings.lockEnabled);
  document.getElementById('set-lock-password').value = state.settings.lockPassword || '';
  const cPinEl = document.getElementById('set-cashier-pin');
  if (cPinEl) cPinEl.value = state.settings.cashierPin || '1234';
  const allowedSet = getCashierAllowedViewSet();
  CASHIER_CUSTOMIZABLE_VIEWS.forEach(v => {
    const cb = document.getElementById('set-cashier-allow-' + v);
    if (cb) cb.checked = allowedSet.has(v);
  });
  const ttkEl = document.getElementById('set-ttk-staff');
  if (ttkEl) ttkEl.value = Array.isArray(state.settings.ttkStaff) ? state.settings.ttkStaff.join('\n') : (state.settings.ttkStaff || '');
  const bRemEl = document.getElementById('set-backup-reminder-days');
  if (bRemEl) bRemEl.value = String(state.settings.backupReminderDays ?? 7);
  const abEnEl = document.getElementById('set-auto-backup-enabled');
  const abKeepEl = document.getElementById('set-auto-backup-keep');
  if (abEnEl && typeof state.settings.autoBackupEnabled === 'boolean') abEnEl.checked = state.settings.autoBackupEnabled;
  if (abKeepEl && state.settings.autoBackupKeep !== undefined) abKeepEl.value = String(state.settings.autoBackupKeep);
  syncAutoBackupFormFromBackend();
  populateServiceStaffDropdown();
  checkBackupReminderBanner();
}

function handleLogoUpload(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async (e) => {
    let dataUrl = String(e.target?.result || '');
    try {
      if (dataUrl.startsWith('data:image/') && dataUrl.length > 180000) {
        const img = new Image();
        await new Promise((resolve) => {
          img.onload = resolve;
          img.onerror = resolve;
          img.src = dataUrl;
        });
        if (img.width && img.height) {
          const maxDim = 256;
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w >= h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.clearRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);
            dataUrl = canvas.toDataURL('image/png');
          }
        }
      }
    } catch (_) {}
    state.settings.customLogo = dataUrl;
    saveState();
    if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
      try { await window.ApotekSQLite.syncNow(); } catch (_) {}
    }
    try {
      await fetch('/api/delta', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ upserts: {}, deletes: {}, meta: { settings: state.settings, theme: state.theme || 'light' } })
      });
    } catch (_) {}
    renderBranding();
    showToast('Logo diperbarui & tersimpan permanen.');
  };
  reader.readAsDataURL(file);
}

async function clearCustomLogo() {
  state.settings.customLogo = '';
  saveState();
  if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
    try { await window.ApotekSQLite.syncNow(); } catch (_) {}
  }
  try {
    await fetch('/api/delta', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ upserts: {}, deletes: {}, meta: { settings: state.settings, theme: state.theme || 'light' } })
    });
  } catch (_) {}
  renderBranding();
  showToast('Logo dihapus.');
}

bindFormWithConfirmation('settings-form', 'Konfirmasi Simpan Pengaturan', () => 'Simpan perubahan pengaturan apotek, apoteker, dan keamanan ini?', async function (e) {
  e.preventDefault();
  const lockChecked = document.getElementById('set-lock-enabled').checked;
  const pwdVal = (document.getElementById('set-lock-password').value || '').trim();
  if (lockChecked && !pwdVal) {
    showToast('Isi PIN / Kata sandi terlebih dahulu jika kunci login diaktifkan.', 'error');
    return;
  }
  const _keptCustomLogo = (state.settings && state.settings.customLogo) ? state.settings.customLogo : '';
  state.settings.storeName = (document.getElementById('set-store-name').value || '').trim() || 'POS Apotek Kasirku';
  state.settings.storeCity = (document.getElementById('set-store-city')?.value || '').trim();
  state.settings.storeAddress = (document.getElementById('set-store-address').value || '').trim();
  state.settings.apotekerName = (document.getElementById('set-apoteker-name').value || '').trim();
  state.settings.siaNumber = (document.getElementById('set-sia-number').value || '').trim();
  state.settings.sipaNumber = (document.getElementById('set-sipa-number').value || '').trim();
  const rawBackupDir = (document.getElementById('set-backup-dir')?.value || '').trim();
  state.settings.backupDir = rawBackupDir || 'C:\\aplikasi apotek\\backups';
  state.settings.receiptFooter = (document.getElementById('set-receipt-footer').value || '').trim();
  const cashierPinVal = (document.getElementById('set-cashier-pin')?.value || '').trim() || '1234';
  const rawTtk = String(document.getElementById('set-ttk-staff')?.value || '');
  const ttkList = rawTtk.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const bRemDays = Math.max(0, Number(document.getElementById('set-backup-reminder-days')?.value) || 0);

  state.settings.lockEnabled = lockChecked;
  state.settings.lockPassword = pwdVal;
  state.settings.cashierPin = cashierPinVal;
  const nextCashierAllowed = [];
  CASHIER_CUSTOMIZABLE_VIEWS.forEach(v => {
    const cb = document.getElementById('set-cashier-allow-' + v);
    if (cb && cb.checked) nextCashierAllowed.push(v);
  });
  state.settings.cashierAllowedViews = nextCashierAllowed;
  state.settings.ttkStaff = ttkList;
  state.settings.backupReminderDays = bRemDays;
  backupReminderDismissed = false;

  state.settings.customLogo = _keptCustomLogo;
  saveState();
  if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
    await window.ApotekSQLite.syncNow();
  }
  saveAutoBackupSettingsFromForm();
  populateSettingsForm();
  populateServiceStaffDropdown();
  renderBranding();
  updateSpNumberPreview();
  showToast('Pengaturan tersimpan ke database SQLite.');
});

async function syncAutoBackupFormFromBackend() {
  const enEl = document.getElementById('set-auto-backup-enabled');
  const keepEl = document.getElementById('set-auto-backup-keep');
  const noteEl = document.getElementById('auto-backup-status-note');
  if (!enEl || !keepEl) return;
  try {
    if (!window.ApotekSQLite || typeof window.ApotekSQLite.getAutoBackupStatus !== 'function') return;
    const st = await window.ApotekSQLite.getAutoBackupStatus();
    if (!st || !st.ok) return;
    enEl.checked = Boolean(st.enabled);
    keepEl.value = String(st.keep ?? 14);
    if (noteEl) {
      const lastTxt = st.lastAutoBackupDate ? `Backup otomatis terakhir: ${st.lastAutoBackupDate}` : 'Belum ada backup otomatis tercatat';
      noteEl.textContent = `${lastTxt} • Folder: ${st.backupDir || 'default'}`;
    }
  } catch (_) {}
}

async function runAutoBackupNow() {
  try {
    if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
      await window.ApotekSQLite.syncNow();
    }
    const bdirEl = document.getElementById('set-backup-dir');
    const keepEl = document.getElementById('set-auto-backup-keep');
    const enEl = document.getElementById('set-auto-backup-enabled');
    const enabled = enEl ? Boolean(enEl.checked) : true;
    const keep = keepEl ? Math.max(1, Math.min(365, Number(keepEl.value) || 14)) : 14;
    const backupDir = bdirEl ? String(bdirEl.value || '').trim() : undefined;
    if (window.ApotekSQLite && typeof window.ApotekSQLite.saveAutoBackupConfig === 'function') {
      const res = await window.ApotekSQLite.saveAutoBackupConfig({ enabled, keep, backupDir, runNow: true });
      await syncAutoBackupFormFromBackend();
      const bkFile = res?.backupResult?.backupFile || '';
      showToast(bkFile ? `Backup tersimpan: ${bkFile}` : 'Auto-backup berhasil dijalankan.');
      return;
    }
    showToast('Server SQLite tidak aktif.', 'error');
  } catch (err) {
    showToast(err?.message || 'Gagal menjalankan auto-backup.', 'error');
  }
}

async function openConfiguredBackupFolder() {
  try {
    const resp = await fetch('/api/open-backup-folder', { method: 'GET' });
    const data = await resp.json().catch(() => ({}));
    if (data && data.ok) {
      showToast(data.opened ? `Folder dibuka: ${data.path}` : `Folder backup: ${data.path}`);
    } else {
      showToast('Gagal membuka folder backup.', 'error');
    }
  } catch (_) {
    showToast('Server lokal tidak merespons.', 'error');
  }
}

async function saveAutoBackupSettingsFromForm() {
  const enEl = document.getElementById('set-auto-backup-enabled');
  const keepEl = document.getElementById('set-auto-backup-keep');
  const bdirEl = document.getElementById('set-backup-dir');
  if (!enEl || !keepEl) return;
  try {
    if (!window.ApotekSQLite || typeof window.ApotekSQLite.saveAutoBackupConfig !== 'function') return;
    const enabled = Boolean(enEl.checked);
    const keep = Math.max(1, Math.min(365, Number(keepEl.value) || 14));
    const backupDir = bdirEl ? String(bdirEl.value || '').trim() : undefined;
    await window.ApotekSQLite.saveAutoBackupConfig({ enabled, keep, backupDir, runNow: enabled });
    await syncAutoBackupFormFromBackend();
  } catch (_) {}
}

async function exportBackupDb() {
  try {
    if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
      await window.ApotekSQLite.syncNow();
    }
    if (window.ApotekSQLite && typeof window.ApotekSQLite.downloadDbBackup === 'function') {
      const fname = await window.ApotekSQLite.downloadDbBackup();
      state.settings.lastBackupAt = new Date().toISOString();
      backupReminderDismissed = false;
      saveState();
      checkBackupReminderBanner();
      showToast(`Backup SQLite (${fname}) berhasil diunduh.`);
      return;
    }
    showToast('Server SQLite tidak aktif. Jalankan aplikasi melalui app.py / .exe.', 'error');
  } catch (err) {
    showToast(err?.message || 'Gagal mengunduh backup file .db.', 'error');
  }
}

function restoreBackupDb(event) {
  const inputEl = event?.target;
  const file = inputEl?.files?.[0];
  if (!file) return;

  requestConfirmAction(
    'Konfirmasi Restore Database (.db)',
    `Pulihkan database SQLite dari file "${file.name}"? Seluruh data di pos_apotek_kasirku.db saat ini akan diganti.`,
    async () => {
      try {
        if (!window.ApotekSQLite || typeof window.ApotekSQLite.uploadDbRestore !== 'function') {
          showToast('Server SQLite tidak aktif.', 'error');
          return;
        }
        await window.ApotekSQLite.uploadDbRestore(file);
        const freshState = await window.ApotekSQLite.reloadFromDb();
        if (freshState) {
          const fallback = createDefaultData();
          state = {
            ...fallback,
            ...freshState,
            settings: { ...fallback.settings, ...(freshState.settings || {}) }
          };
        }
        try { window.localStorage?.removeItem('kasirku_cleared_state_v1'); } catch (_) {}
        cart = [];
        spDraftItems = [];
        soDraftMap = state.liveSoSession?.items || {};
        applyTheme();
        renderBranding();
        refreshAllViews();
        showToast('Database SQLite (.db) berhasil dipulihkan.');
      } catch (err) {
        showToast(err?.message || 'Gagal memulihkan file .db.', 'error');
      }
    },
    'warning'
  );
  if (inputEl) inputEl.value = '';
}

function formatBytesHuman(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function compactSqliteDatabase() {
  requestConfirmAction(
    'Konfirmasi Kompresi Database (VACUUM)',
    'Optimalkan dan rapikan ukuran file database SQLite (.db) sekarang? Proses ini aman dan tidak menghapus data.',
    async () => {
      try {
        if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
          await window.ApotekSQLite.syncNow();
        }
        if (!window.ApotekSQLite || typeof window.ApotekSQLite.compactDb !== 'function') {
          showToast('Server SQLite tidak aktif. Jalankan aplikasi melalui app.py / .exe.', 'error');
          return;
        }
        const res = await window.ApotekSQLite.compactDb();
        if (!res || !res.ok) {
          showToast(res?.error || 'Gagal mengompresi database SQLite.', 'error');
          return;
        }
        const beforeTxt = formatBytesHuman(res.sizeBeforeBytes);
        const afterTxt = formatBytesHuman(res.sizeAfterBytes);
        showToast(`Kompresi (VACUUM) selesai: ${beforeTxt} → ${afterTxt}.`);
      } catch (err) {
        showToast(err?.message || 'Gagal mengompresi database SQLite.', 'error');
      }
    },
    'primary'
  );
}
window.compactSqliteDatabase = compactSqliteDatabase;

async function resetToDemoData() {
  const preservedCategories = Array.isArray(state.categories)
    ? state.categories.map(c => ({ ...c }))
    : [];
  const preservedSettings = state.settings
    ? { ...state.settings }
    : createDefaultData().settings;
  const preservedTheme = state.theme || 'light';

  state = {
    theme: preservedTheme,
    settings: preservedSettings,
    liveSoSession: null,
    suppliers: [],
    categories: preservedCategories,
    medicines: [],
    transactions: [],
    stockOpnames: [],
    purchaseOrders: [],
    receivings: [],
    stockMovements: [],
    returns: [],
    expenses: [],
    priceHistory: []
  };

  cart = [];
  spDraftItems = [];
  soDraftMap = {};
  stagedImportRows = [];
  invalidatePerfCaches();

  try {
    if (window.localStorage) {
      window.localStorage.removeItem('kasirku_cleared_state_v1');
    }
  } catch (_) {}

  try {
    if (window.ApotekSQLite && typeof window.ApotekSQLite.resetAllState === 'function') {
      await window.ApotekSQLite.resetAllState(state);
    } else if (window.ApotekSQLite && typeof window.ApotekSQLite.saveStateDirect === 'function') {
      window.ApotekSQLite.saveStateDirect(state);
      if (typeof window.ApotekSQLite.syncNow === 'function') {
        await window.ApotekSQLite.syncNow();
      }
    } else if (typeof saveState === 'function') {
      await saveState();
    }
  } catch (_) {}

  applyTheme();
  renderBranding();
  refreshAllViews();
  showToast('Data transaksi, SP, penerimaan, obat & resep berhasil dikosongkan (golongan dipertahankan).');
}

/**
 * =========================================================================
 * INITIALIZATION
 * =========================================================================
 */
window.addEventListener('beforeunload', () => {
  try {
    if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
      window.ApotekSQLite.syncNow();
    }
  } catch (_) {}
});

let currentMachineHwid = '';
try {
  if (window.localStorage && window.localStorage.getItem('kasirku_lic_verified_v1') === '1') {
    const g0 = document.getElementById('license-gate-screen');
    if (g0) {
      g0.classList.add('hidden');
      g0.style.setProperty('display', 'none', 'important');
      g0.style.setProperty('pointer-events', 'none', 'important');
      g0.style.setProperty('visibility', 'hidden', 'important');
    }
  }
} catch (_) {}

function syncLicenseHwidInputs(code) {
  const clean = String(code || '').trim();
  if (!clean) return;
  const dispEl = document.getElementById('license-hwid-display');
  if (dispEl && String(dispEl.textContent || '').trim() !== clean) {
    dispEl.textContent = clean;
  }
}

let __lastCopyHwidRunAt = 0;
async function copyMachineHwid() {
  const nowMs = Date.now();
  if (nowMs - __lastCopyHwidRunAt < 180) return;
  __lastCopyHwidRunAt = nowMs;

  const dispEl = document.getElementById('license-hwid-display');
  const fbEl = document.getElementById('license-copy-feedback');

  let rawText = dispEl ? String(dispEl.textContent || '').trim() : '';
  if (rawText.startsWith('Memuat') || rawText === 'Tidak terdeteksi' || rawText.startsWith('Gagal')) {
    rawText = '';
  }
  let code = String(currentMachineHwid || rawText || '').trim();
  if (!code && typeof getFallbackBrowserHwid === 'function') {
    code = getFallbackBrowserHwid();
    if (code) currentMachineHwid = code;
  }

  if (!code) {
    if (fbEl) fbEl.textContent = 'Kode Aktivasi belum siap disalin.';
    if (typeof showToast === 'function') showToast('Kode Aktivasi belum siap disalin.', 'error');
    return;
  }

  syncLicenseHwidInputs(code);

  const selectInputAndText = () => {
    try {
      if (dispEl && window.getSelection && document.createRange) {
        const range = document.createRange();
        range.selectNodeContents(dispEl);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
      }
    } catch (_) {}
  };

  const tryExecCommand = () => {
    try {
    } catch (_) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = code;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '0';
      ta.style.left = '0';
      ta.style.width = '2px';
      ta.style.height = '2px';
      ta.style.opacity = '0.01';
      document.body.appendChild(ta);
      ta.focus({ preventScroll: true });
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return !!ok;
    } catch (_) {
      return false;
    }
  };

  // Jalankan penyalinan sinkron terlebih dahulu saat user gesture masih aktif
  let copiedDone = tryExecCommand();
  if (!copiedDone && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(code);
      copiedDone = true;
    } catch (_) {
      copiedDone = false;
    }
  }

  // Coba ambil HWID resmi dari server jika tersedia, lalu salin ulang jika berbeda
  try {
    const res = await fetch('/api/license/status', { cache: 'no-store' });
    if (res.ok) {
      const st = await res.json();
      const serverHwid = st && st.hwid ? String(st.hwid).trim() : '';
      if (serverHwid && serverHwid !== code) {
        code = serverHwid;
        currentMachineHwid = serverHwid;
        syncLicenseHwidInputs(code);
        if (!tryExecCommand() && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          try { await navigator.clipboard.writeText(code); } catch (_) {}
        }
      }
    }
  } catch (_) {}

  if (!copiedDone) {
    try {
      const r = await fetch('/api/clipboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: code })
      });
      if (r.ok) {
        const j = await r.json();
        if (j && j.ok) copiedDone = true;
      }
    } catch (_) {}
  }

  selectInputAndText();
  if (copiedDone) {
    if (fbEl) fbEl.textContent = `Tersalin ke clipboard: ${code}`;
    if (typeof showToast === 'function') showToast('Kode Aktivasi disalin: ' + code);
  } else {
    if (fbEl) fbEl.textContent = `Kode terpilih (${code}). Tekan Ctrl+C untuk menyalin.`;
    if (typeof showToast === 'function') showToast('Kode diseleksi. Tekan Ctrl+C untuk menyalin: ' + code, 'info');
  }
}





// =========================================================================
// GENERATOR QR CODE STANDAR ISO/IEC 18004 (TERVERIFIKASI DECODER)
// =========================================================================
(function () {
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

  function gfMul(a, b) {
    return (a === 0 || b === 0) ? 0 : EXP[LOG[a] + LOG[b]];
  }

  function rsGenPoly(ecLen) {
    let poly = [1];
    for (let i = 0; i < ecLen; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const alpha = EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], alpha);
      }
      poly = next;
    }
    return poly;
  }

  function rsCalcEcc(data, ecLen) {
    const gen = rsGenPoly(ecLen);
    const ecc = new Array(ecLen).fill(0);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ ecc[0];
      for (let j = 0; j < ecLen - 1; j++) {
        ecc[j] = ecc[j + 1] ^ gfMul(gen[j + 1], factor);
      }
      ecc[ecLen - 1] = gfMul(gen[ecLen], factor);
    }
    return ecc;
  }

  function calcFormatBitsL(maskId) {
    // ECC Level L = 01 (bits 4..3), Mask = maskId (bits 2..0)
    const d = (0b01 << 3) | (maskId & 0b111);
    let rem = d << 10;
    const gen = 0x537;
    for (let bit = 14; bit >= 10; bit--) {
      if (((rem >>> bit) & 1) !== 0) {
        rem ^= (gen << (bit - 10));
      }
    }
    return (((d << 10) | (rem & 0x3ff)) ^ 0x5412) & 0x7fff;
  }

  // ECC Level L table for Versions 1..10
  const QR_L_TABLE = [
    null,
    { tot: 26, ec: 7,  g1: 1, d1: 19, g2: 0, d2: 0,  align: [] },
    { tot: 44, ec: 10, g1: 1, d1: 34, g2: 0, d2: 0,  align: [6, 18] },
    { tot: 70, ec: 15, g1: 1, d1: 55, g2: 0, d2: 0,  align: [6, 22] },
    { tot: 100,ec: 20, g1: 1, d1: 80, g2: 0, d2: 0,  align: [6, 26] },
    { tot: 134,ec: 26, g1: 1, d1: 108,g2: 0, d2: 0,  align: [6, 30] },
    { tot: 172,ec: 18, g1: 2, d1: 68, g2: 0, d2: 0,  align: [6, 34] },
    { tot: 196,ec: 20, g1: 2, d1: 78, g2: 0, d2: 0,  align: [6, 22, 38] },
    { tot: 242,ec: 24, g1: 2, d1: 97, g2: 0, d2: 0,  align: [6, 24, 42] },
    { tot: 292,ec: 30, g1: 2, d1: 116,g2: 0, d2: 0,  align: [6, 26, 46] },
    { tot: 346,ec: 18, g1: 2, d1: 68, g2: 2, d2: 69, align: [6, 28, 50] }
  ];

  function totalDataBytes(spec) {
    return spec.g1 * spec.d1 + spec.g2 * spec.d2;
  }

  function maskCondition(maskId, r, c) {
    switch (maskId) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return ((((r * c) % 2) + ((r * c) % 3)) % 2) === 0;
      case 7: return ((((r + c) % 2) + ((r * c) % 3)) % 2) === 0;
      default: return false;
    }
  }

  function calcPenalty(grid) {
    const n = grid.length;
    let score = 0;

    for (let r = 0; r < n; r++) {
      let run = 1;
      for (let c = 1; c < n; c++) {
        if (grid[r][c] === grid[r][c - 1]) {
          run++;
        } else {
          if (run >= 5) score += 3 + (run - 5);
          run = 1;
        }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
    for (let c = 0; c < n; c++) {
      let run = 1;
      for (let r = 1; r < n; r++) {
        if (grid[r][c] === grid[r - 1][c]) {
          run++;
        } else {
          if (run >= 5) score += 3 + (run - 5);
          run = 1;
        }
      }
      if (run >= 5) score += 3 + (run - 5);
    }

    for (let r = 0; r < n - 1; r++) {
      for (let c = 0; c < n - 1; c++) {
        const v = grid[r][c];
        if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) {
          score += 3;
        }
      }
    }

    const pA = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
    const pB = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c <= n - 11; c++) {
        let mA = true, mB = true;
        for (let k = 0; k < 11; k++) {
          const bit = grid[r][c + k] ? 1 : 0;
          if (bit !== pA[k]) mA = false;
          if (bit !== pB[k]) mB = false;
        }
        if (mA || mB) score += 40;
      }
    }
    for (let c = 0; c < n; c++) {
      for (let r = 0; r <= n - 11; r++) {
        let mA = true, mB = true;
        for (let k = 0; k < 11; k++) {
          const bit = grid[r + k][c] ? 1 : 0;
          if (bit !== pA[k]) mA = false;
          if (bit !== pB[k]) mB = false;
        }
        if (mA || mB) score += 40;
      }
    }

    let darkCnt = 0;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (grid[r][c]) darkCnt++;
      }
    }
    const pct = (darkCnt * 100) / (n * n);
    const prev5 = Math.floor(pct / 5) * 5;
    const next5 = prev5 + 5;
    score += Math.min(Math.abs(prev5 - 50), Math.abs(next5 - 50)) * 2;

    return score;
  }

  window.generateQrDataUrl = function generateQrDataUrl(text, pxSize = 220) {
    const bytes = new TextEncoder().encode(String(text || ''));
    let ver = 1;
    while (ver <= 10) {
      const spec = QR_L_TABLE[ver];
      const capBytes = totalDataBytes(spec);
      const countBits = ver <= 9 ? 8 : 16;
      const neededBits = 4 + countBits + bytes.length * 8;
      if (Math.ceil(neededBits / 8) <= capBytes) break;
      ver++;
    }
    if (ver > 10) return '';

    const spec = QR_L_TABLE[ver];
    const size = 17 + ver * 4;
    const capBytes = totalDataBytes(spec);
    const countBits = ver <= 9 ? 8 : 16;

    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    };

    pushBits(0b0100, 4);
    pushBits(bytes.length, countBits);
    for (const b of bytes) pushBits(b, 8);

    const maxBits = capBytes * 8;
    const termLen = Math.min(4, Math.max(0, maxBits - bits.length));
    pushBits(0, termLen);
    while (bits.length % 8 !== 0) bits.push(0);

    const dataCw = [];
    for (let i = 0; i < bits.length; i += 8) {
      let v = 0;
      for (let b = 0; b < 8; b++) v = (v << 1) | bits[i + b];
      dataCw.push(v);
    }
    const pads = [0xec, 0x11];
    let pIdx = 0;
    while (dataCw.length < capBytes) {
      dataCw.push(pads[pIdx++ & 1]);
    }

    const dataBlocks = [];
    const eccBlocks = [];
    let offset = 0;
    for (let i = 0; i < spec.g1; i++) {
      const blk = dataCw.slice(offset, offset + spec.d1);
      offset += spec.d1;
      dataBlocks.push(blk);
      eccBlocks.push(rsCalcEcc(blk, spec.ec));
    }
    for (let i = 0; i < spec.g2; i++) {
      const blk = dataCw.slice(offset, offset + spec.d2);
      offset += spec.d2;
      dataBlocks.push(blk);
      eccBlocks.push(rsCalcEcc(blk, spec.ec));
    }

    const msg = [];
    const maxD = Math.max(spec.d1 || 0, spec.d2 || 0);
    for (let i = 0; i < maxD; i++) {
      for (const blk of dataBlocks) {
        if (i < blk.length) msg.push(blk[i]);
      }
    }
    for (let i = 0; i < spec.ec; i++) {
      for (const eblk of eccBlocks) {
        msg.push(eblk[i]);
      }
    }

    const base = Array.from({ length: size }, () => new Uint8Array(size));
    const funcMask = Array.from({ length: size }, () => new Uint8Array(size));

    const putFunc = (r, c, dark) => {
      if (r < 0 || c < 0 || r >= size || c >= size) return;
      base[r][c] = dark ? 1 : 0;
      funcMask[r][c] = 1;
    };

    const putFinder = (r0, c0) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const inside = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const center = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          const ring = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          putFunc(r0 + dr, c0 + dc, inside && (center || ring));
        }
      }
    };

    putFinder(0, 0);
    putFinder(0, size - 7);
    putFinder(size - 7, 0);

    for (const r of spec.align) {
      for (const c of spec.align) {
        if (funcMask[r][c]) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
            putFunc(r + dr, c + dc, dark);
          }
        }
      }
    }

    for (let i = 8; i < size - 8; i++) {
      putFunc(6, i, (i & 1) === 0);
      putFunc(i, 6, (i & 1) === 0);
    }

    for (let i = 0; i <= 5; i++) { putFunc(8, i, false); putFunc(i, 8, false); }
    putFunc(8, 7, false); putFunc(8, 8, false); putFunc(7, 8, false);
    for (let i = 0; i < 8; i++) { putFunc(8, size - 1 - i, false); }
    for (let i = 0; i < 7; i++) { putFunc(size - 1 - i, 8, false); }
    putFunc(size - 8, 8, true);

    const copy1Coords = [
      [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
      [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
    ];
    const copy2Coords = [
      [size - 1, 8], [size - 2, 8], [size - 3, 8], [size - 4, 8], [size - 5, 8], [size - 6, 8], [size - 7, 8],
      [8, size - 8], [8, size - 7], [8, size - 6], [8, size - 5], [8, size - 4], [8, size - 3], [8, size - 2], [8, size - 1]
    ];

    function placeFormatInfo(grid, maskId) {
      const bits15 = calcFormatBitsL(maskId);
      for (let i = 0; i < 15; i++) {
        const dark = ((bits15 >>> (14 - i)) & 1) === 1 ? 1 : 0;
        const [r1, c1] = copy1Coords[i];
        grid[r1][c1] = dark;
        const [r2, c2] = copy2Coords[i];
        grid[r2][c2] = dark;
      }
    }

    let bestGrid = null;
    let bestScore = Infinity;

    for (let maskId = 0; maskId < 8; maskId++) {
      const grid = base.map(row => row.slice());
      let bitPtr = 0;
      const totalBits = msg.length * 8;
      let goingUp = true;

      for (let col = size - 1; col >= 1; col -= 2) {
        if (col === 6) col--;
        for (let step = 0; step < size; step++) {
          const r = goingUp ? (size - 1 - step) : step;
          for (let dx = 0; dx < 2; dx++) {
            const c = col - dx;
            if (!funcMask[r][c]) {
              let rawBit = 0;
              if (bitPtr < totalBits) {
                rawBit = (msg[bitPtr >>> 3] >>> (7 - (bitPtr & 7))) & 1;
                bitPtr++;
              }
              const flip = maskCondition(maskId, r, c) ? 1 : 0;
              grid[r][c] = rawBit ^ flip;
            }
          }
        }
        goingUp = !goingUp;
      }

      placeFormatInfo(grid, maskId);
      const sc = calcPenalty(grid);
      if (sc < bestScore) {
        bestScore = sc;
        bestGrid = grid;
      }
    }

    if (!bestGrid) return '';

    const quiet = 4;
    const totalMods = size + quiet * 2;
    const scale = Math.max(8, Math.floor(pxSize / totalMods));
    const canvas = document.createElement('canvas');
    canvas.width = totalMods * scale;
    canvas.height = totalMods * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#000000';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (bestGrid[r][c] === 1) {
          ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
        }
      }
    }

    return canvas.toDataURL('image/png');
  };
})();

function updateSettingsLicenseInfo(status) {
  if (!status) return;
  const badge = document.getElementById('settings-license-badge');
  const hwidEl = document.getElementById('settings-license-hwid');
  const ownerEl = document.getElementById('settings-license-owner');
  const keyEl = document.getElementById('settings-license-key');
  if (hwidEl) hwidEl.textContent = status.hwid || '-';
  if (ownerEl) ownerEl.textContent = status.licensedTo || '-';
  if (keyEl) keyEl.textContent = status.maskedKey || '-';
  if (badge) {
    badge.textContent = status.activated ? 'Aktif' : 'Belum Aktivasi';
  }
}

function applyLicenseGateState(activated) {
  const gate = document.getElementById('license-gate-screen');
  if (!gate) return;
  if (activated) {
    isAppLicenseVerified = true;
    gate.classList.add('hidden');
    gate.style.setProperty('display', 'none', 'important');
    gate.style.setProperty('pointer-events', 'none', 'important');
    gate.style.setProperty('visibility', 'hidden', 'important');
    gate.setAttribute('aria-hidden', 'true');
  } else {
    isAppLicenseVerified = false;
    gate.style.removeProperty('display');
    gate.style.removeProperty('pointer-events');
    gate.style.removeProperty('visibility');
    gate.style.display = 'flex';
    gate.removeAttribute('aria-hidden');
    gate.classList.remove('hidden');
  }
}


function computeClientFallbackHwid() {
  try {
    const navInfo = [
      navigator.userAgent || '',
      navigator.platform || '',
      navigator.language || '',
      String(screen && screen.width ? screen.width : 0),
      String(screen && screen.height ? screen.height : 0),
      String(navigator.hardwareConcurrency || 0)
    ].join('|');
    let h1 = 0x811c9dc5;
    let h2 = 0x01000193;
    for (let i = 0; i < navInfo.length; i++) {
      const ch = navInfo.charCodeAt(i);
      h1 ^= ch;
      h1 = Math.imul(h1, 0x01000193) >>> 0;
      h2 = (Math.imul(h2, 31) + ch) >>> 0;
    }
    const hex = (h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0')).toUpperCase();
    return `AZH-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}`;
  } catch (_) {
    return 'AZH-0000-0000-0000';
  }
}

function getFallbackBrowserHwid() {
  if (currentMachineHwid && String(currentMachineHwid).startsWith('AZH-')) {
    return currentMachineHwid;
  }
  const fb = computeClientFallbackHwid();
  currentMachineHwid = fb;
  return fb;
}

async function verifyLicenseStatus(timeoutMs = 4000) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const res = await fetch('/api/license/status', {
      cache: 'no-store',
      signal: controller ? controller.signal : undefined
    });
    if (!res.ok) return { ok: false, activated: false };
    const data = await res.json();
    return { ok: true, ...data };
  } catch (_) {
    return { ok: false, activated: false };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

const LIC_PRECHECK_KEY = 'kasirku_lic_verified_v1';
const LIC_CACHED_HWID_KEY = 'kasirku_cached_hwid_v1';
try {
  const savedHwid = window.localStorage ? window.localStorage.getItem(LIC_CACHED_HWID_KEY) : '';
  if (savedHwid && savedHwid.startsWith('AZH-')) {
    currentMachineHwid = savedHwid;
    const initDisp = document.getElementById('license-hwid-display');
    if (initDisp) initDisp.textContent = savedHwid;
  }
} catch (_) {}

async function checkLicenseOnLoad(attempt = 0, force = false) {
  const gate = document.getElementById('license-gate-screen');
  const hwidDisp = document.getElementById('license-hwid-display');
  const ownerInp = document.getElementById('license-owner-input');
  if (!gate) {
    window.__apotekLicenseCheckDone = true;
    hideStartupSplash(250);
    return;
  }
  if (attempt === 0 && !force) {
    if (window.__apotekLicenseCheckInFlight || window.__apotekLicenseCheckDone) return;
  }
  if (attempt === 0) {
    window.__apotekLicenseCheckInFlight = true;
    updateStartupSplash({
      percent: 16,
      status: 'Memeriksa lisensi perangkat...',
      sub: 'Menghubungkan ke server lokal POS Apotek Kasirku',
      steps: { license: 'active' }
    });
  }
  try {
    const res = await fetch('/api/license/status', { cache: 'no-store' });
    if (!res.ok) {
      if (hwidDisp && (!currentMachineHwid || hwidDisp.textContent.includes('Memuat') || hwidDisp.textContent.includes('Gagal'))) {
        hwidDisp.textContent = getFallbackBrowserHwid();
      }
      if (attempt < 6) {
        updateStartupSplash({
          percent: Math.min(40, 18 + attempt * 4),
          status: 'Menghubungkan ke server lokal...',
          sub: 'Percobaan ' + (attempt + 1) + ' dari 7 — mohon tunggu',
          steps: { license: 'active' }
        });
        setTimeout(() => checkLicenseOnLoad(attempt + 1, false), 600);
      } else {
        window.__apotekLicenseCheckInFlight = false;
        window.__apotekLicenseCheckDone = true;
        updateStartupSplash({
          percent: 100,
          status: 'Server lokal belum merespons',
          sub: 'Membuka layar aktivasi / pengecekan perangkat',
          steps: { license: 'error' }
        });
        applyLicenseGateState(false);
        hideStartupSplash(250);
      }
      return;
    }
    const status = await res.json();
    const serverHwid = String(status?.hwid || '').trim();
    if (serverHwid && serverHwid.startsWith('AZH-')) {
      currentMachineHwid = serverHwid;
    } else if (!currentMachineHwid || !currentMachineHwid.startsWith('AZH-')) {
      currentMachineHwid = getFallbackBrowserHwid();
    }
    if (currentMachineHwid && currentMachineHwid.startsWith('AZH-')) {
      try { if (window.localStorage) window.localStorage.setItem(LIC_CACHED_HWID_KEY, currentMachineHwid); } catch (_) {}
    }
    if (hwidDisp) hwidDisp.textContent = currentMachineHwid; if (typeof syncLicenseHwidInputs === 'function') syncLicenseHwidInputs(currentMachineHwid);
    if (ownerInp && !ownerInp.value && status.email) {
      ownerInp.value = status.email;
    }
    updateSettingsLicenseInfo(status);
    try {
      if (window.localStorage) {
        if (status.activated) window.localStorage.setItem(LIC_PRECHECK_KEY, '1');
        else window.localStorage.removeItem(LIC_PRECHECK_KEY);
      }
    } catch (_) {}
    if (status.activated) {
      updateStartupSplash({
        percent: 42,
        status: 'Memverifikasi lisensi perangkat...',
        sub: 'Mengecek status aktivasi aktif',
        steps: { license: 'active' }
      });
      let currentStatus = status;
      let onlineRevoked = false;
      if (typeof navigator === 'undefined' || navigator.onLine !== false) {
        try {
          const vCtrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
          const vTimer = vCtrl ? setTimeout(() => vCtrl.abort(), 5000) : null;
          try {
            const vRes = await fetch('/api/license/verify-online', {
              cache: 'no-store',
              signal: vCtrl ? vCtrl.signal : undefined
            });
            if (vRes && vRes.ok) {
              const vData = await vRes.json();
              if (vData && vData.onlineChecked && vData.revoked && !vData.activated) {
                onlineRevoked = true;
                currentStatus = vData;
              }
            }
          } finally {
            if (vTimer) clearTimeout(vTimer);
          }
        } catch (_) {
          // Offline atau timeout -> lewati pengecekan agar tetap bisa masuk secara offline
        }
      }

      if (onlineRevoked) {
        try { if (window.localStorage) window.localStorage.removeItem(LIC_PRECHECK_KEY); } catch (_) {}
        window.__apotekLicenseCheckInFlight = false;
        window.__apotekLicenseCheckDone = true;
        updateSettingsLicenseInfo(currentStatus);
        updateStartupSplash({
          percent: 100,
          status: 'Lisensi perlu aktivasi ulang',
          sub: 'Membuka layar aktivasi perangkat',
          steps: { license: 'error' }
        });
        applyLicenseGateState(false);
        const errEl = document.getElementById('license-error-msg');
        if (errEl) {
          errEl.textContent = currentStatus.reason || 'Lisensi tidak ditemukan di spreadsheet. Silakan masukkan ulang kode lisensi.';
          errEl.classList.remove('hidden');
        }
        hideStartupSplash(200);
        return;
      }

      applyLicenseGateState(true);
      window.__apotekLicenseCheckInFlight = false;
      window.__apotekLicenseCheckDone = true;
      if (typeof startOnlineLicenseWatchdog === 'function') startOnlineLicenseWatchdog();
      updateStartupSplash({
        percent: 68,
        status: 'Memuat database SQLite...',
        sub: 'Menyiapkan data obat, stok & transaksi',
        steps: { license: 'done', db: 'active' }
      });
      await hydrateStateFromSqliteWithRetry(8);
      updateStartupSplash({
        percent: 94,
        status: 'Menyiapkan antarmuka aplikasi...',
        sub: 'Hampir selesai',
        steps: { license: 'done', db: 'done', ready: 'active' }
      });
      try { if (typeof switchView === 'function') switchView(activeView || 'dashboard'); } catch (_) {}
      checkLockScreenOnLoad();
      checkBackupReminderBanner();
      updateStartupSplash({
        percent: 100,
        status: 'Siap digunakan!',
        sub: '',
        steps: { license: 'done', db: 'done', ready: 'done' }
      });
      hideStartupSplash(550);
    } else {
      try { if (window.localStorage) window.localStorage.removeItem(LIC_PRECHECK_KEY); } catch (_) {}
      window.__apotekLicenseCheckInFlight = false;
      window.__apotekLicenseCheckDone = true;
      updateStartupSplash({
        percent: 100,
        status: 'Menunggu aktivasi lisensi',
        sub: 'Membuka halaman aktivasi',
        steps: { license: 'error' }
      });
      applyLicenseGateState(false);
      hideStartupSplash(200);
    }
  } catch (_) {
    if (hwidDisp && (!currentMachineHwid || hwidDisp.textContent.includes('Memuat') || hwidDisp.textContent.includes('Gagal'))) {
      hwidDisp.textContent = getFallbackBrowserHwid();
    }
    if (attempt < 6) {
      updateStartupSplash({
        percent: Math.min(40, 18 + attempt * 4),
        status: 'Menghubungkan ke server lokal...',
        sub: 'Percobaan ' + (attempt + 1) + ' dari 7 — mohon tunggu',
        steps: { license: 'active' }
      });
      setTimeout(() => checkLicenseOnLoad(attempt + 1, false), 600);
    } else {
      window.__apotekLicenseCheckInFlight = false;
      window.__apotekLicenseCheckDone = true;
      updateStartupSplash({
        percent: 100,
        status: 'Server lokal belum merespons',
        sub: 'Silakan pastikan aplikasi server aktif',
        steps: { license: 'error' }
      });
      applyLicenseGateState(false);
      hideStartupSplash(250);
    }
  }
}



let _onlineLicenseTimer = null;
let _onlineLicenseListenerBound = false;

async function verifyLicenseOnlineInBackground() {
  if (!isAppLicenseVerified) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  try {
    const res = await fetch('/api/license/verify-online', { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    if (data && data.onlineChecked && data.revoked && !data.activated) {
      try { if (window.localStorage) window.localStorage.removeItem(LIC_PRECHECK_KEY); } catch (_) {}
      updateSettingsLicenseInfo(data);
      applyLicenseGateState(false);
      const errEl = document.getElementById('license-error-msg');
      if (errEl) {
        errEl.textContent = data.reason || 'Kode lisensi tidak ditemukan di spreadsheet server. Silakan masukkan ulang kode lisensi.';
        errEl.classList.remove('hidden');
      }
      showToast('Lisensi tidak ditemukan / nonaktif di server. Silakan aktivasi ulang.', 'error');
    }
  } catch (_) {
    // Offline atau server tidak terjangkau -> abaikan tanpa mengganggu kasir
  }
}

function startOnlineLicenseWatchdog() {
  setTimeout(() => { verifyLicenseOnlineInBackground(); }, 2500);
  if (_onlineLicenseTimer) clearInterval(_onlineLicenseTimer);
  _onlineLicenseTimer = setInterval(() => {
    verifyLicenseOnlineInBackground();
  }, 15 * 60 * 1000);
  if (!_onlineLicenseListenerBound) {
    _onlineLicenseListenerBound = true;
    window.addEventListener('online', () => {
      setTimeout(() => { verifyLicenseOnlineInBackground(); }, 1500);
    });
  }
}

const licenseForm = document.getElementById('license-activate-form');
if (licenseForm) {
  licenseForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    const errEl = document.getElementById('license-error-msg');
    const keyVal = (document.getElementById('license-key-input')?.value || '').trim();
    const ownerVal = (document.getElementById('license-owner-input')?.value || '').trim();
    if (errEl) errEl.classList.add('hidden');
    try {
      const res = await fetch('/api/license/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ licenseKey: keyVal, licensedTo: ownerVal })
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.activated) {
        if (errEl) {
          errEl.textContent = data.error || 'Kode Lisensi tidak cocok dengan ID Komputer ini.';
          errEl.classList.remove('hidden');
        }
        return;
      }
      try { if (window.localStorage) window.localStorage.setItem(LIC_PRECHECK_KEY, '1'); } catch (_) {}
      window.__apotekLicenseCheckInFlight = false;
      window.__apotekLicenseCheckDone = true;
      updateSettingsLicenseInfo(data);
      applyLicenseGateState(true);
      if (typeof startOnlineLicenseWatchdog === 'function') startOnlineLicenseWatchdog();
      await hydrateStateFromSqliteWithRetry(4);
      try { if (typeof switchView === 'function') switchView(activeView || 'dashboard'); } catch (_) {}
      showToast('Lisensi berhasil diaktivasi untuk komputer ini!');
      if (typeof checkLockScreenOnLoad === 'function') checkLockScreenOnLoad();
      if (typeof refreshAllViews === 'function') refreshAllViews(false);
    } catch (_) {
      if (errEl) {
        errEl.textContent = 'Gagal terhubung ke server lokal untuk aktivasi.';
        errEl.classList.remove('hidden');
      }
    }
  });
}


    (function initApp() {
  try { if (typeof applyTheme === 'function') applyTheme(); } catch (_) {}
  try { if (typeof renderBranding === 'function') renderBranding(); } catch (_) {}
  try { if (typeof checkLicenseOnLoad === 'function') checkLicenseOnLoad(0, false); } catch (_) {}
  try {
    if (typeof refreshAllViews === 'function') {
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => { try { refreshAllViews(false); } catch (_) {} });
      } else {
        refreshAllViews(false);
      }
    }
  } catch (_) {}
  window.addEventListener('DOMContentLoaded', () => {
    const dEl = document.getElementById('license-hwid-display');
    if (dEl && dEl.textContent.includes('Memuat')) {
      dEl.textContent = getFallbackBrowserHwid();
    }
    if (!window.__apotekLicenseCheckInFlight && !window.__apotekLicenseCheckDone) {
      try { if (typeof checkLicenseOnLoad === 'function') checkLicenseOnLoad(0, false); } catch (_) {}
    }
  });
  window.addEventListener('focus', () => {
    if (!isAppLicenseVerified && !window.__apotekLicenseCheckInFlight && (!currentMachineHwid || !String(currentMachineHwid).startsWith('AZH-'))) {
      try { checkLicenseOnLoad(0, true); } catch (_) {}
    }
  });
})();


/* ================= AUDIT LOG (LOKAL) ================= */
(function initAuditLogOnly() {
  const AUDIT_KEY = 'apotek_audit_log_v1';
  const MAX_AUDIT = 500;
  let _isAuditExcelBusy = false;

  function getActiveStateRef() {
    try {
      return window.state || (typeof state !== 'undefined' ? state : null);
    } catch (_) {
      return null;
    }
  }

  function getAuditActorName() {
    const st = getActiveStateRef();
    const nm = String(st?.settings?.apotekerName || '').trim();
    return nm || 'Admin/Kasir';
  }

  function loadAuditLogs() {
    try {
      const raw = localStorage.getItem(AUDIT_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveAuditLogs(list) {
    try {
      localStorage.setItem(AUDIT_KEY, JSON.stringify(list.slice(0, MAX_AUDIT)));
    } catch (_) {}
  }

  window.recordAuditLog = function(action, detail = '') {
    try {
      const logs = loadAuditLogs();
      logs.unshift({
        id: 'AL-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        ts: new Date().toISOString(),
        actor: getAuditActorName(),
        action: String(action || 'Aktivitas'),
        detail: String(detail || '')
      });
      saveAuditLogs(logs);
      const modal = document.getElementById('audit-log-modal');
      if (modal && !modal.classList.contains('hidden')) {
        renderAuditLogTable();
      }
    } catch (_) {}
  };

  function fmtAuditTime(iso) {
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return String(iso || '-');
      return d.toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'medium' });
    } catch (_) {
      return String(iso || '-');
    }
  }

  function escHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  window.renderAuditLogTable = function() {
    const tbody = document.getElementById('audit-log-tbody');
    if (!tbody) return;
    const logs = loadAuditLogs();
    if (!logs.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="py-6 text-center text-slate-400">Belum ada catatan audit log.</td></tr>';
      return;
    }
    tbody.innerHTML = logs.map((item, idx) => `
      <tr>
        <td class="py-2 px-2.5 text-center font-mono text-[11px] text-slate-400">${idx + 1}</td>
        <td class="py-2 px-2.5 whitespace-nowrap font-mono text-[11px] text-slate-500">${escHtml(fmtAuditTime(item.ts))}</td>
        <td class="py-2 px-2.5 font-semibold text-slate-800 dark:text-slate-100">${escHtml(item.action || '-')}</td>
        <td class="py-2 px-2.5 text-slate-600 dark:text-slate-300">${escHtml(item.detail || '-')}</td>
        <td class="py-2 px-2.5 whitespace-nowrap text-slate-500 dark:text-slate-400">${escHtml(item.actor || getAuditActorName())}</td>
      </tr>
    `).join('');
  };

  window.openAuditLogModal = function() {
    const modal = document.getElementById('audit-log-modal');
    if (!modal) return;
    renderAuditLogTable();
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  };

  window.closeAuditLogModal = function() {
    const modal = document.getElementById('audit-log-modal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  };

  window.clearAuditLogEntries = function() {
    const doClear = () => {
      saveAuditLogs([]);
      renderAuditLogTable();
      if (typeof showToast === 'function') showToast('Audit log dibersihkan.', 'info');
    };
    if (typeof requestConfirmAction === 'function') {
      requestConfirmAction(
        'Konfirmasi Bersihkan Audit Log',
        'Hapus seluruh riwayat Audit Log lokal? Tindakan ini tidak dapat dibatalkan.',
        doClear,
        'danger'
      );
    } else if (confirm('Hapus seluruh riwayat Audit Log lokal?')) {
      doClear();
    }
  };

  window.exportAuditLogPdf = async function() {
    const logs = loadAuditLogs();
    if (!logs.length) {
      if (typeof showToast === 'function') showToast('Belum ada catatan audit log untuk diekspor.', 'info');
      return;
    }
    if (typeof buildStyledPdfDocumentHtml !== 'function' || typeof openStyledPrintSheet !== 'function') {
      if (typeof showToast === 'function') showToast('Modul ekspor PDF belum siap.', 'error');
      return;
    }
    const dateTag = typeof getTodayISO === 'function' ? getTodayISO() : new Date().toISOString().slice(0, 10);
    const htmlDoc = buildStyledPdfDocumentHtml({
      title: 'Audit Log Aktivitas Aplikasi',
      subtitle: 'Riwayat perubahan data, transaksi, dan pengaturan',
      periodText: `Seluruh Log Tersimpan (${logs.length.toLocaleString('id-ID')} entri)`,
      summaryCards: [
        { label: 'Total Entri Log', value: `${logs.length.toLocaleString('id-ID')} Baris`, color: '#0f766e' },
        { label: 'Entri Terbaru', value: fmtAuditTime(logs[0]?.ts), color: '#0284c7' },
        { label: 'Entri Terlama', value: fmtAuditTime(logs[logs.length - 1]?.ts), color: '#475569' }
      ],
      headers: [
        { label: 'No', align: 'center' },
        { label: 'Waktu', align: 'center' },
        { label: 'Aksi', align: 'left', bold: true },
        { label: 'Detail Aktivitas', align: 'left' },
        { label: 'Pengguna / Petugas', align: 'left' }
      ],
      rows: logs.map((item, idx) => [
        String(idx + 1),
        escHtml(fmtAuditTime(item.ts)),
        escHtml(item.action || '-'),
        escHtml(item.detail || '-'),
        escHtml(item.actor || getAuditActorName())
      ]),
      footerNote: 'Diekspor dari menu Pengaturan → Audit Log (penyimpanan lokal, maksimal 500 entri).'
    });

    const result = await openStyledPrintSheet(htmlDoc, `Audit_Log_Apotek_${dateTag}`, 'landscape');
    if (result === 'saved' || result === 'fallback_print') {
      window.recordAuditLog('Export Audit Log (PDF)', `${logs.length} baris diekspor`);
    }
  };

  window.exportAuditLogExcel = async function() {
    const logs = loadAuditLogs();
    if (!logs.length) {
      if (typeof showToast === 'function') showToast('Belum ada catatan audit log untuk diekspor.', 'info');
      return;
    }
    if (_isAuditExcelBusy) {
      if (typeof showToast === 'function') showToast('Proses export Excel Audit Log masih berjalan, mohon tunggu...', 'info');
      return;
    }
    _isAuditExcelBusy = true;
    const dateTag = typeof getTodayISO === 'function' ? getTodayISO() : new Date().toISOString().slice(0, 10);
    const st = getActiveStateRef();
    const payload = {
      storeName: String(st?.settings?.storeName || '').trim(),
      dateTag,
      logs: logs.map(item => ({
        ts: item.ts || '',
        timeText: fmtAuditTime(item.ts),
        action: String(item.action || '-'),
        detail: String(item.detail || '-'),
        actor: String(item.actor || getAuditActorName())
      }))
    };

    if (typeof showToast === 'function') showToast('Menyiapkan file Excel Audit Log (.xlsx)...', 'info');
    try {
      const resp = await fetch('/api/export-audit-log-excel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const ct = String(resp.headers.get('Content-Type') || '').toLowerCase();
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        if (typeof showToast === 'function') showToast(err.error || 'Gagal membuat Excel Audit Log.', 'error');
        return;
      }
      if (ct.includes('application/json')) {
        const d = await resp.json().catch(() => ({}));
        if (d.cancelled) {
          if (typeof showToast === 'function') showToast('Export Excel Audit Log dibatalkan.', 'info');
          return;
        }
        const msg = d.savedPath
          ? `Excel Audit Log tersimpan di: ${d.savedPath}`
          : `Excel Audit Log tersimpan: ${d.filename || `Audit_Log_Apotek_${dateTag}.xlsx`}`;
        if (typeof showToast === 'function') showToast(msg, 'success');
        window.recordAuditLog('Export Audit Log (Excel)', `${logs.length} baris diekspor`);
        return;
      }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Audit_Log_Apotek_${dateTag}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      if (typeof showToast === 'function') showToast('File Excel Audit Log (.xlsx) berhasil diunduh.', 'success');
      window.recordAuditLog('Export Audit Log (Excel)', `${logs.length} baris diekspor`);
    } catch (err) {
      console.error('exportAuditLogExcel error:', err);
      if (typeof showToast === 'function') showToast('Server aplikasi tidak aktif. Jalankan melalui app.py / .exe untuk export Excel.', 'error');
    } finally {
      _isAuditExcelBusy = false;
    }
  };

  const origSaveState = window.saveState;
  if (typeof origSaveState === 'function') {
    let lastAuditSave = 0;
    window.saveState = function(...args) {
      const res = origSaveState.apply(this, args);
      const now = Date.now();
      if (now - lastAuditSave > 3000) {
        lastAuditSave = now;
        window.recordAuditLog('Simpan State', 'Perubahan data/pengaturan tersimpan');
      }
      return res;
    };
  }

  document.addEventListener('DOMContentLoaded', () => {
    window.recordAuditLog('Sesi Aplikasi Dimulai', 'Audit Log aktif');
  });
})();
