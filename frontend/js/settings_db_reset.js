// =========================================================================
// settings_db_reset.js — Modul Reset ke Data Demo (v57)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

let _dbResetInFlight = false;
async function resetToDemoData() {
  if (_dbResetInFlight) return;
  _dbResetInFlight = true;

  const tplSettings = (typeof createDefaultSettingsTemplate === 'function')
    ? createDefaultSettingsTemplate()
    : createDefaultData().settings;
  const curSettings = (state && state.settings && typeof state.settings === 'object') ? state.settings : {};
  const preservedSettings = {
    ...tplSettings,
    ...curSettings,
    storeName: String(curSettings.storeName || '').trim() || tplSettings.storeName,
    storeCity: String(curSettings.storeCity || '').trim() || tplSettings.storeCity,
    storeAddress: String(curSettings.storeAddress || '').trim() || tplSettings.storeAddress,
    apotekerName: String(curSettings.apotekerName || '').trim() || tplSettings.apotekerName,
    siaNumber: String(curSettings.siaNumber || '').trim() || tplSettings.siaNumber,
    sipaNumber: String(curSettings.sipaNumber || '').trim() || tplSettings.sipaNumber,
    receiptFooter: String(curSettings.receiptFooter || '').trim() || tplSettings.receiptFooter,
    receiptPaperSize: String(curSettings.receiptPaperSize || '').trim() || tplSettings.receiptPaperSize,
    // Pertahankan hash PIN scrypt yang sudah ada di SQLite (jangan kirim plaintext default 'admin'/'1234')
    lockPassword: '',
    cashierPin: '',
    lastBackupAt: ''
  };

  const existingCategories = Array.isArray(state?.categories)
    ? state.categories.filter(c => c && String(c.name || '').trim()).map(c => ({ ...c }))
    : [];
  const preservedCategories = existingCategories.length
    ? existingCategories
    : (typeof createDefaultCategoryTemplates === 'function' ? createDefaultCategoryTemplates() : []);
  const preservedTheme = state?.theme || 'light';

  const nextState = {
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
    stockDestructions: [],
    priceHistory: []
  };

  try {
    if (typeof startBusy === 'function') startBusy('Mereset seluruh data operasional...');
    if (window.ApotekSQLite && typeof window.ApotekSQLite.resetAllState === 'function') {
      await window.ApotekSQLite.resetAllState(nextState);
    } else if (window.ApotekSQLite && typeof window.ApotekSQLite.saveStateDirect === 'function') {
      window.ApotekSQLite.saveStateDirect(nextState);
      if (typeof window.ApotekSQLite.syncNow === 'function') {
        await window.ApotekSQLite.syncNow();
      }
    } else if (typeof saveState === 'function') {
      const prevState = state;
      state = nextState;
      window.state = state;
      try {
        await saveState();
      } catch (eSave) {
        state = prevState;
        window.state = prevState;
        throw eSave;
      }
    }
  } catch (err) {
    showToast('Gagal mereset database: ' + (err?.message || err), 'error');
    return;
  } finally {
    _dbResetInFlight = false;
    if (typeof stopBusy === 'function') stopBusy();
  }

  // Terapkan ke memori UI HANYA setelah server SQLite mengonfirmasi reset berhasil
  state = nextState;
  window.state = state;

  cart = [];
  spDraftItems = [];
  soDraftMap = {};
  stagedImportRows = [];
  if (typeof rcvActiveRows !== 'undefined') rcvActiveRows = [];
  if (typeof rcvActiveContextKey !== 'undefined') rcvActiveContextKey = null;
  window.__activeEmployeeShift = null;
  if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();

  try {
    if (window.localStorage) {
      window.localStorage.removeItem('kasirku_cleared_state_v1');
    }
  } catch (_) {}

  try { if (typeof applyTheme === 'function') applyTheme(); } catch (_) {}
  try { if (typeof renderBranding === 'function') renderBranding(); } catch (_) {}
  try { if (typeof populateSettingsForm === 'function') populateSettingsForm(); } catch (_) {}
  try { if (typeof refreshAllViews === 'function') refreshAllViews(); } catch (_) {}
  try { if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync(); } catch (_) {}
  try { if (typeof window.anv2Render === 'function') window.anv2Render(); } catch (_) {}
  try { if (typeof window.loadShiftsView === 'function') window.loadShiftsView(); } catch (_) {}
  try { if (typeof window.loadTargetOmsetView === 'function') window.loadTargetOmsetView(); } catch (_) {}
  try { if (typeof window.loadCustomersView === 'function') window.loadCustomersView(); } catch (_) {}
  try { if (typeof window.loadMutasiView === 'function') window.loadMutasiView(); } catch (_) {}
  try { if (typeof window.loadDefektaView === 'function') window.loadDefektaView(); } catch (_) {}
  try { if (typeof updateNotifBadge === 'function') updateNotifBadge(true); } catch (_) {}
  try { if (typeof window.pushCartToRemoteNow === 'function') window.pushCartToRemoteNow(true); } catch (_) {}
  showToast('Semua data operasional berhasil dihapus. Menu Harga Jual (golongan obat) & Pengaturan tetap dipertahankan.');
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

// [v127] currentMachineHwid dideklarasikan di app.js sebelum blok cache HWID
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

