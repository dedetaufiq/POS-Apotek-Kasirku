// =========================================================================
// db_state_hydrate.js — Modul Normalisasi, Hidrasi SQLite & Cache State (v78)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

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
    stockDestructions: Array.isArray(parsed.stockDestructions) ? parsed.stockDestructions : [],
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
  try { if (typeof window.applyHiddenMenus === 'function') window.applyHiddenMenus(); } catch (_) {}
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
            dbState = await window.ApotekSQLite.reloadFromDb({ skipIndex: true });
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
  if (typeof window.invalidateMinMaxCache === 'function') window.invalidateMinMaxCache();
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
        return window.ApotekSQLite.syncNow({ skipRescan: true });
      }
      return Promise.resolve();
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    showToast('Gagal menyimpan data lokal.', 'error');
  }
  return Promise.resolve();
}
