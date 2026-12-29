// =========================================================================
// analysis_tabs.js — Modul Navigasi Tab Analisis (v78)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function syncAnalysisTabUI() {
  const key = ANALYSIS_TAB_META[activeAnalysisTab] ? activeAnalysisTab : 'minmax';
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

function openParetoInAnalysisV2() {
  switchView('analysis', 'produk_stok');
}

function setActiveAnalysisTab(tabName) {
  if (tabName === 'pareto') {
    openParetoInAnalysisV2();
    return;
  }
  activeAnalysisTab = ANALYSIS_TAB_META[tabName] ? tabName : 'minmax';
  syncAnalysisTabUI();
  if (typeof renderParetoAndMinMax === 'function') {
    renderParetoAndMinMax();
  }
}
