// =========================================================================
// nav_router.js — Modul Navigasi Menu, Switch View & Render View (v77)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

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

function openReportCategory(catId) {
  const firstTabs = {
    penjualan: 'nota',
    pembelian: 'sp',
    stok: 'kartu_stok',
    keuangan: 'hutang_pbf'
  };
  switchView('reports', firstTabs[catId] || 'nota');
}

function openAnalysisCategory(catId) {
  switchView('analysis', catId || 'produk_stok');
}

function switchView(viewName, reportTab = null) {
  if (!isAppLicenseVerified) {
    if (window.__apotekLicenseCheckDone === true) {
      const gate = document.getElementById('license-gate-screen');
      if (gate) gate.classList.remove('hidden');
    }
    return;
  }
  let _rv2TargetTab = reportTab;
  if (viewName === 'prescription-recap') {
    viewName = 'reports';
    activeRecapTab = 'prescription';
    _rv2TargetTab = 'resep';
  } else if (viewName === 'recaps') {
    viewName = 'reports';
    if (!_rv2TargetTab) {
      _rv2TargetTab = (activeRecapTab === 'prescription') ? 'resep'
        : (activeRecapTab === 'receiving') ? 'penerimaan'
        : (activeRecapTab === 'so') ? 'berita_acara_so'
        : 'nota';
    }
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
  if (viewName === 'reports') {
    toggleNavGroup('reports-cat', true);
  } else if (viewName === 'analysis') {
    toggleNavGroup('analysis-cat', true);
  }

  document.querySelectorAll('.nav-btn').forEach(btn => {
    const isActive = btn.getAttribute('data-nav') === viewName;
    btn.classList.toggle('bg-brand-50', isActive);
    btn.classList.toggle('dark:bg-brand-950/50', isActive);
    btn.classList.toggle('text-brand-700', isActive);
    btn.classList.toggle('dark:text-brand-300', isActive);
    btn.classList.toggle('font-semibold', isActive);
  });

  if (typeof window.rv2SyncSidebarActive === 'function') {
    window.rv2SyncSidebarActive(viewName === 'reports');
  }
  if (typeof window.anv2SyncSidebarActive === 'function') {
    window.anv2SyncSidebarActive(viewName === 'analysis');
  }

  document.documentElement.classList.toggle('pos-hide-page-scrollbar', viewName === 'pos');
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
  } else if (viewName === 'reports' && _rv2TargetTab && typeof window.setActiveReportTab === 'function') {
    window.setActiveReportTab(_rv2TargetTab);
    _dirtyViews.delete('reports');
    if (target) target.dataset.renderedOnce = '1';
  } else if (viewName === 'analysis' && _rv2TargetTab && typeof window.anv2SetCategory === 'function') {
    window.anv2SetCategory(_rv2TargetTab);
    _dirtyViews.delete('analysis');
    if (target) target.dataset.renderedOnce = '1';
  } else if (viewName === 'dashboard' || viewName === 'pos' || viewName === 'inventory' || _dirtyViews.has(viewName) || !target || target.dataset.renderedOnce !== '1') {
    renderSingleView(viewName);
    if (target) target.dataset.renderedOnce = '1';
  }
}

const _dirtyViews = new Set();
let _badgesAndDropdownsDirty = true;

const KNOWN_VIEW_KEYS = [
  'dashboard', 'pos', 'inventory', 'defekta', 'orders', 'suppliers', 'receiving',
  'stock-card', 'stock-opname', 'mutasi', 'customers', 'shifts', 'expenses',
  'recaps', 'pareto', 'target-omset',
  'import', 'reports', 'analysis', 'prescription', 'returns', 'fefo', 'categories', 'settings'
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
    case 'defekta':
      if (typeof window.loadDefektaView === 'function') window.loadDefektaView();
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
      if (typeof renderActiveReport === 'function') renderActiveReport();
      else if (typeof renderRecapsView === 'function') renderRecapsView();
      break;
    case 'prescription-recap':
      activeRecapTab = 'prescription';
      if (typeof window.setActiveReportTab === 'function') window.setActiveReportTab('resep');
      else if (typeof renderRecapsView === 'function') renderRecapsView();
      break;
    case 'pareto':
      if (typeof renderParetoAndMinMax === 'function') renderParetoAndMinMax();
      break;
    case 'reports':
      if (typeof renderActiveReport === 'function') renderActiveReport();
      break;
    case 'analysis':
      if (typeof window.anv2Render === 'function') window.anv2Render();
      break;
    case 'categories':
      if (typeof renderCategoriesTable === 'function') renderCategoriesTable();
      break;
    case 'prescription':
      if (typeof renderPrescriptionView === 'function') renderPrescriptionView();
      break;
    case 'target-omset':
      if (typeof window.loadTargetOmsetView === 'function') window.loadTargetOmsetView();
      break;
    case 'shifts':
      if (typeof window.loadShiftsView === 'function') window.loadShiftsView();
      break;
    case 'returns':
      if (typeof renderReturnsView === 'function') renderReturnsView();
      break;
    case 'expenses':
      if (typeof renderExpensesView === 'function') renderExpensesView();
      break;
    case 'mutasi':
      if (typeof window.loadMutasiView === 'function') window.loadMutasiView();
      break;
    case 'customers':
      if (typeof window.loadCustomersView === 'function') window.loadCustomersView();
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
  if (typeof updateNotifBadge === 'function') setTimeout(() => updateNotifBadge(true), 60);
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
  if (activeRecapTab !== 'prescription') renderPrescriptionRecapView();
  renderParetoAndMinMax();
  renderActiveReport();
  renderCategoriesTable();
  renderPrescriptionView();
  renderReturnsView();
  renderExpensesView();
  renderFefoView();
  populateSettingsForm();
  _dirtyViews.clear();
  ['defekta', 'mutasi', 'customers', 'shifts', 'target-omset', 'analysis'].forEach(v => {
    if (activeView === v) renderSingleView(v);
    else _dirtyViews.add(v);
  });
}
