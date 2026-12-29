// =========================================================================
// pnl_settings.js — Modul Pengaturan PPh Final & Opsi Laba Rugi (v78)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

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
