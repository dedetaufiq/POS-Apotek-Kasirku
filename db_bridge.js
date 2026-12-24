/**
 * db_bridge.js (v54) - Penyimpanan Murni SQLite Lokal (Ultra-Fast Object-Ref Delta)
 * Menggunakan referensi objek memori (prevObj === item) untuk melewati ratusan ribu baris
 * lama secara instan tanpa JSON.stringify ulang item yang tidak berubah.
 */
(function () {
  const TARGET_KEY = 'pos_apotek_kasirku_v25';
  const API_STATE_URL = '/api/state';
  const API_DELTA_URL = '/api/delta';
  const API_BACKUP_DB_URL = '/api/backup/db';
  const API_RESTORE_DB_URL = '/api/restore/db';

  const COLLECTIONS = [
    'suppliers',
    'categories',
    'medicines',
    'transactions',
    'purchaseOrders',
    'receivings',
    'stockOpnames',
    'stockMovements',
    'returns',
    'expenses'
  ];

  let sqliteOnline = false;
  let initialHydrated = false;
  let sqliteCacheStr = null;
  let lastObjMap = new Map();
  let lastSerMap = new Map();
  let lastMetaSig = '';
  let lastPriceHistoryIds = new Set();
  let saveTimer = null;
  let pendingDelta = null;
  let isFlushing = false;
  let activeFlushPromise = null;
  let lastSyncError = null;
  let lastSyncAt = null;
  let latestStateRef = null;
  let indexBuilt = false;

  const origGetItem = Storage.prototype.getItem;
  const origSetItem = Storage.prototype.setItem;
  const origRemoveItem = Storage.prototype.removeItem;

  function extractMeta(stateObj) {
    const meta = {};
    if (!stateObj || typeof stateObj !== 'object') return meta;
    for (const k of Object.keys(stateObj)) {
      if (!COLLECTIONS.includes(k)) {
        meta[k] = stateObj[k];
      }
    }
    return meta;
  }

  function itemIdOf(item, col, idx) {
    if (item && typeof item === 'object') {
      return String(item.id ?? `${col}-${idx}`);
    }
    return `${col}-${idx}`;
  }

  function rebuildIndexFromState(stateObj) {
    latestStateRef = stateObj || null;
    indexBuilt = true;
    lastObjMap.clear();
    lastSerMap.clear();
    for (const col of COLLECTIONS) {
      const objM = new Map();
      const serM = new Map();
      const arr = Array.isArray(stateObj?.[col]) ? stateObj[col] : [];
      for (let idx = 0; idx < arr.length; idx++) {
        const rawItem = arr[idx];
        if (rawItem !== undefined) {
          const item = (rawItem && typeof rawItem === 'object') ? rawItem : { id: `${col}-${idx}`, value: rawItem };
          const id = itemIdOf(item, col, idx);
          objM.set(id, item);
          serM.set(id, JSON.stringify(item));
        }
      }
      lastObjMap.set(col, objM);
      lastSerMap.set(col, serM);
    }
    lastPriceHistoryIds.clear();
    if (stateObj && Array.isArray(stateObj.priceHistory)) {
      for (const h of stateObj.priceHistory) {
        if (h && typeof h === 'object' && h.id !== undefined) {
          lastPriceHistoryIds.add(String(h.id));
        }
      }
    }
    const baseMeta = extractMeta(stateObj);
    delete baseMeta.priceHistory;
    lastMetaSig = JSON.stringify(baseMeta);
  }

  function buildDelta(stateObj) {
    const upserts = {};
    const deletes = {};
    let hasChanges = false;

    const nextObjMap = new Map();
    const nextSerMap = new Map();

    for (const col of COLLECTIONS) {
      const nextArr = Array.isArray(stateObj?.[col]) ? stateObj[col] : [];
      const prevObjM = lastObjMap.get(col) || new Map();
      const prevSerM = lastSerMap.get(col) || new Map();
      const objM = new Map();
      const serM = new Map();
      const colUpserts = [];
      const colDeletes = [];

      for (let idx = 0; idx < nextArr.length; idx++) {
        const rawItem = nextArr[idx];
        if (rawItem === undefined) continue;
        const item = (rawItem && typeof rawItem === 'object') ? rawItem : { id: `${col}-${idx}`, value: rawItem };
        const id = itemIdOf(item, col, idx);
        const prevObj = prevObjM.get(id);

        if (prevObj === item && prevSerM.has(id)) {
          const cachedSer = prevSerM.get(id);
          objM.set(id, item);
          serM.set(id, cachedSer);
          continue;
        }

        const ser = JSON.stringify(item);
        objM.set(id, item);
        serM.set(id, ser);
        if (prevSerM.get(id) !== ser) {
          colUpserts.push(item);
        }
      }

      prevSerM.forEach((_, prevId) => {
        if (!serM.has(prevId)) {
          colDeletes.push(prevId);
        }
      });

      nextObjMap.set(col, objM);
      nextSerMap.set(col, serM);

      if (colUpserts.length > 0) {
        upserts[col] = colUpserts;
        hasChanges = true;
      }
      if (colDeletes.length > 0) {
        deletes[col] = colDeletes;
        hasChanges = true;
      }
    }

    const phArr = Array.isArray(stateObj?.priceHistory) ? stateObj.priceHistory : [];
    const newPhEntries = [];
    const nextPhIds = new Set();
    for (let i = 0; i < phArr.length; i++) {
      const h = phArr[i];
      if (!h || typeof h !== 'object') continue;
      const hid = String(h.id ?? `ph-${i}`);
      nextPhIds.add(hid);
      if (!lastPriceHistoryIds.has(hid)) {
        newPhEntries.push(h);
      }
    }
    const phWasCleared = lastPriceHistoryIds.size > 0 && nextPhIds.size === 0;

    const nextMeta = extractMeta(stateObj);
    delete nextMeta.priceHistory;
    const nextMetaSig = JSON.stringify(nextMeta);
    const metaChanged = nextMetaSig !== lastMetaSig || newPhEntries.length > 0 || phWasCleared;
    if (metaChanged) {
      if (newPhEntries.length > 0) {
        nextMeta.priceHistoryDelta = newPhEntries;
      } else if (phWasCleared) {
        nextMeta.priceHistoryReset = true;
      }
      hasChanges = true;
    }

    if (!hasChanges) return null;

    return {
      upserts,
      deletes,
      meta: metaChanged ? nextMeta : null,
      nextObjMap,
      nextSerMap,
      nextMetaSig,
      nextPhIds
    };
  }

  function mergeDelta(existing, incoming) {
    if (!existing) return incoming;
    const upserts = { ...(existing.upserts || {}) };
    const deletes = { ...(existing.deletes || {}) };

    for (const [col, items] of Object.entries(incoming.upserts || {})) {
      const mapById = new Map();
      for (const oldIt of (upserts[col] || [])) {
        if (oldIt && typeof oldIt === 'object' && oldIt.id !== undefined) {
          mapById.set(String(oldIt.id), oldIt);
        }
      }
      for (const newIt of items) {
        if (newIt && typeof newIt === 'object' && newIt.id !== undefined) {
          mapById.set(String(newIt.id), newIt);
        }
      }
      upserts[col] = Array.from(mapById.values());
    }

    for (const [col, ids] of Object.entries(incoming.deletes || {})) {
      const setIds = new Set([...(deletes[col] || []), ...ids]);
      deletes[col] = Array.from(setIds);
    }

    let mergedMeta = incoming.meta !== null ? { ...incoming.meta } : (existing.meta ? { ...existing.meta } : null);
    if (existing.meta && incoming.meta) {
      if (incoming.meta.priceHistoryReset) {
        delete mergedMeta.priceHistoryDelta;
        mergedMeta.priceHistoryReset = true;
      } else if (Array.isArray(existing.meta.priceHistoryDelta) || Array.isArray(incoming.meta.priceHistoryDelta)) {
        const prevD = Array.isArray(existing.meta.priceHistoryDelta) ? existing.meta.priceHistoryDelta : [];
        const nextD = Array.isArray(incoming.meta.priceHistoryDelta) ? incoming.meta.priceHistoryDelta : [];
        const seenD = new Set();
        const combinedD = [];
        for (const item of [...nextD, ...prevD]) {
          const id = String(item?.id ?? '');
          if (!id || !seenD.has(id)) {
            if (id) seenD.add(id);
            combinedD.push(item);
          }
        }
        mergedMeta.priceHistoryDelta = combinedD;
      }
    }

    return {
      upserts,
      deletes,
      meta: mergedMeta,
      nextObjMap: incoming.nextObjMap,
      nextSerMap: incoming.nextSerMap,
      nextMetaSig: incoming.nextMetaSig,
      nextPhIds: incoming.nextPhIds || existing.nextPhIds
    };
  }

  function emitDbStatus(patch) {
    const status = {
      online: sqliteOnline,
      hydrated: initialHydrated,
      syncing: isFlushing,
      loading: false,
      loaded: false,
      saved: false,
      hasPending: Boolean(pendingDelta),
      error: lastSyncError,
      lastSyncAt,
      ...(patch || {})
    };
    try {
      window.__LAST_APOTEK_DB_STATUS__ = status;
    } catch (_) {}
    if (typeof window.onApotekDbStatusChange === 'function') {
      try {
        window.onApotekDbStatusChange(status);
      } catch (_) {}
    }
  }

  async function initFromSqlite() {
    emitDbStatus({ loading: true, syncing: true, error: null });
    try {
      const res = await fetch(API_STATE_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (data && data.ok) {
        sqliteOnline = true;
        initialHydrated = true;
        if (data.exists && data.state && typeof data.state === 'object') {
          latestStateRef = data.state;
          sqliteCacheStr = null;
          indexBuilt = false;
        } else {
          latestStateRef = null;
          sqliteCacheStr = null;
          indexBuilt = true;
        }
        lastSyncError = null;
        lastSyncAt = new Date().toISOString();
        emitDbStatus({ online: true, loading: false, loaded: true, syncing: false, error: null, lastSyncAt });
        if (pendingDelta) {
          scheduleFlush();
        }
      } else {
        sqliteOnline = false;
        lastSyncError = 'Respons awal SQLite tidak valid';
        emitDbStatus({ online: false, loading: false, loaded: false, syncing: false, error: lastSyncError });
      }
    } catch (err) {
      sqliteOnline = false;
      lastSyncError = err?.message || 'Koneksi SQLite terputus';
      emitDbStatus({ online: false, loading: false, loaded: false, syncing: false, error: lastSyncError });
    }
  }

  async function flushDeltaNow() {
    if (!sqliteOnline) return;
    if (isFlushing) {
      if (activeFlushPromise) {
        try { await activeFlushPromise; } catch (_) {}
      }
      if (!pendingDelta || isFlushing) return;
    }
    if (!pendingDelta) return;
    const batch = pendingDelta;
    pendingDelta = null;
    if (!batch || typeof batch !== 'object') {
      return;
    }
    isFlushing = true;
    emitDbStatus({ syncing: true, saved: false, error: null, hasPending: Boolean(pendingDelta) });
    activeFlushPromise = (async () => {
    try {
      const payload = {
        resetAll: Boolean(batch.resetAll),
        upserts: batch.upserts || {},
        deletes: batch.deletes || {},
        meta: batch.meta ?? null
      };
      const res = await fetch(API_DELTA_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const out = await res.json();
      if (!out || !out.ok) throw new Error('Delta gagal');

      if (batch.nextObjMap) {
        lastObjMap = batch.nextObjMap;
      }
      if (batch.nextSerMap) {
        lastSerMap = batch.nextSerMap;
      }
      if (typeof batch.nextMetaSig === 'string') {
        lastMetaSig = batch.nextMetaSig;
      }
      if (batch.nextPhIds instanceof Set) {
        lastPriceHistoryIds = batch.nextPhIds;
      }
      lastSyncError = null;
      lastSyncAt = new Date().toISOString();
      emitDbStatus({ online: true, syncing: false, saved: true, error: null, hasPending: Boolean(pendingDelta), lastSyncAt });
    } catch (err) {
      if (batch && typeof batch === 'object') {
        pendingDelta = mergeDelta(batch, pendingDelta);
      }
      lastSyncError = err?.message || 'Koneksi SQLite terputus';
      emitDbStatus({ online: sqliteOnline, syncing: false, saved: false, error: lastSyncError, hasPending: true });
    } finally {
      isFlushing = false;
      activeFlushPromise = null;
      if (pendingDelta) {
        scheduleFlush();
      }
    }
    })();
    return activeFlushPromise;
  }

  function scheduleFlush() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      flushDeltaNow();
    }, 0);
  }

  function scheduleDeltaFromObject(stateObj) {
    try {
      if (!initialHydrated) {
        // Jangan pernah mengirim delta dari state sementara sebelum SQLite selesai dimuat awal
        return;
      }
      if (!indexBuilt && latestStateRef) {
        rebuildIndexFromState(latestStateRef);
      }
      latestStateRef = stateObj;
      const delta = buildDelta(stateObj);
      if (!delta) return;
      pendingDelta = mergeDelta(pendingDelta, delta);
      if (!sqliteOnline) {
        initFromSqlite().then(() => {
          if (sqliteOnline && pendingDelta) {
            flushDeltaNow();
          }
        }).catch(() => {});
      } else {
        flushDeltaNow();
      }
    } catch (_) {}
  }

  function scheduleDeltaSave(serializedState) {
    try {
      const parsed = JSON.parse(serializedState);
      sqliteCacheStr = serializedState;
      scheduleDeltaFromObject(parsed);
    } catch (_) {}
  }

  Storage.prototype.getItem = function (key) {
    if (this === window.localStorage && key === TARGET_KEY) {
      if (sqliteCacheStr !== null) return sqliteCacheStr;
      if (latestStateRef && typeof latestStateRef === 'object') {
        sqliteCacheStr = JSON.stringify(latestStateRef);
        return sqliteCacheStr;
      }
      return null;
    }
    return origGetItem.apply(this, arguments);
  };

  Storage.prototype.setItem = function (key, value) {
    if (this === window.localStorage && key === TARGET_KEY) {
      sqliteCacheStr = String(value);
      try { origRemoveItem.call(this, TARGET_KEY); } catch (_) {}
      scheduleDeltaSave(sqliteCacheStr);
      return;
    }
    return origSetItem.apply(this, arguments);
  };

  Storage.prototype.removeItem = function (key) {
    if (this === window.localStorage && key === TARGET_KEY) {
      sqliteCacheStr = null;
      latestStateRef = null;
      indexBuilt = false;
    }
    return origRemoveItem.apply(this, arguments);
  };

  window.addEventListener('beforeunload', (e) => {
    if (sqliteOnline && pendingDelta) {
      if (navigator.sendBeacon) {
        try {
          const blob = new Blob([JSON.stringify({
            upserts: pendingDelta.upserts,
            deletes: pendingDelta.deletes,
            meta: pendingDelta.meta
          })], { type: 'application/json' });
          navigator.sendBeacon(API_DELTA_URL, blob);
        } catch (_) {}
      }
      e.preventDefault();
      e.returnValue = 'Masih ada perubahan data yang sedang disinkronkan. Yakin ingin menutup aplikasi?';
      return e.returnValue;
    }
  });

  window.ApotekSQLite = {
    isOnline: () => sqliteOnline,
    isHydrated: () => initialHydrated,
    getStatus: () => ({
      online: sqliteOnline,
      hydrated: initialHydrated,
      syncing: isFlushing,
      hasPending: Boolean(pendingDelta),
      lastError: lastSyncError,
      lastSyncAt
    }),
    getCachedState: () => latestStateRef,
    saveStateDirect: (stateObj) => {
      if (!stateObj || typeof stateObj !== 'object') return false;
      if (!initialHydrated) return false;
      sqliteCacheStr = null;
      scheduleDeltaFromObject(stateObj);
      return true;
    },
    resetAllState: async (stateObj) => {
      if (!stateObj || typeof stateObj !== 'object') return false;
      initialHydrated = true;
      latestStateRef = stateObj;
      const serialized = JSON.stringify(stateObj);
      sqliteCacheStr = serialized;
      try { origRemoveItem.call(window.localStorage, TARGET_KEY); } catch (_) {}
      lastObjMap = new Map();
      lastSerMap = new Map();
      lastMetaSig = '';
      lastPriceHistoryIds = new Set();
      indexBuilt = true;
      pendingDelta = null;
      if (saveTimer) {
        clearTimeout(saveTimer);
        saveTimer = null;
      }
      const delta = buildDelta(stateObj) || { upserts: {}, deletes: {}, meta: extractMeta(stateObj) };
      const resetPayload = {
        resetAll: true,
        upserts: delta.upserts || {},
        deletes: {},
        meta: delta.meta || {}
      };
      emitDbStatus({ syncing: true, saved: false, error: null, hasPending: false });
      let resetSavedOnline = false;
      try {
        const res = await fetch(API_DELTA_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(resetPayload)
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const out = await res.json();
        if (!out || !out.ok) throw new Error('Reset database gagal');
        sqliteOnline = true;
        resetSavedOnline = true;
      } catch (err) {
        if (sqliteOnline) {
          lastSyncError = err?.message || 'Reset database gagal';
          emitDbStatus({ online: true, syncing: false, saved: false, error: lastSyncError, hasPending: Boolean(pendingDelta) });
          throw err;
        }
        pendingDelta = {
          resetAll: true,
          upserts: delta.upserts || {},
          deletes: {},
          meta: delta.meta || {},
          nextObjMap: new Map(),
          nextSerMap: new Map(),
          nextMetaSig: ''
        };
        lastSyncError = err?.message || 'Koneksi SQLite terputus';
        emitDbStatus({ online: false, syncing: false, saved: false, error: lastSyncError, hasPending: true });
      }
      rebuildIndexFromState(stateObj);
      if (resetSavedOnline) {
        lastSyncAt = new Date().toISOString();
        lastSyncError = null;
        emitDbStatus({ online: true, syncing: false, saved: true, error: null, hasPending: false, lastSyncAt });
      }
      return true;
    },
    primeStateCache: (stateObj) => {
      initialHydrated = true;
      rebuildIndexFromState(stateObj);
    },
    syncNow: async () => {
      if (!sqliteOnline) {
        await initFromSqlite();
      }
      if (latestStateRef) {
        scheduleDeltaFromObject(latestStateRef);
      } else if (sqliteCacheStr) {
        scheduleDeltaSave(sqliteCacheStr);
      }
      if (saveTimer) {
        clearTimeout(saveTimer);
        saveTimer = null;
      }
      if (activeFlushPromise) {
        try { await activeFlushPromise; } catch (_) {}
      }
      if (pendingDelta) {
        await flushDeltaNow();
      }
      if (activeFlushPromise) {
        try { await activeFlushPromise; } catch (_) {}
      }
    },
    reloadFromDb: async (opts = null) => {
      emitDbStatus({ loading: true, syncing: true, error: null });
      try {
        const url = (opts && opts.full) ? (API_STATE_URL + '?full=1') : API_STATE_URL;
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        if (data && data.ok) {
          sqliteOnline = true;
          initialHydrated = true;
          lastSyncError = null;
          lastSyncAt = new Date().toISOString();
          if (data.exists && data.state && typeof data.state === 'object') {
            latestStateRef = data.state;
            sqliteCacheStr = null;
            if (opts && opts.skipIndex) {
              indexBuilt = false;
            } else {
              rebuildIndexFromState(data.state);
            }
            emitDbStatus({ online: true, loading: false, loaded: true, syncing: false, error: null, hasPending: Boolean(pendingDelta), lastSyncAt });
            return data.state;
          }
          indexBuilt = true;
          emitDbStatus({ online: true, loading: false, loaded: true, syncing: false, error: null, hasPending: Boolean(pendingDelta), lastSyncAt });
          return null;
        }
        lastSyncError = 'Respons SQLite tidak valid';
        emitDbStatus({ online: sqliteOnline, loading: false, loaded: false, syncing: false, error: lastSyncError, hasPending: Boolean(pendingDelta) });
        return null;
      } catch (err) {
        sqliteOnline = false;
        lastSyncError = err?.message || 'Gagal memuat database SQLite';
        emitDbStatus({ online: false, loading: false, loaded: false, syncing: false, error: lastSyncError, hasPending: Boolean(pendingDelta) });
        throw err;
      }
    },
    downloadDbBackup: async () => {
      const res = await fetch(API_BACKUP_DB_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error('Gagal mengunduh file .db dari server');
      const blob = await res.blob();
      const disposition = res.headers.get('Content-Disposition') || '';
      const match = disposition.match(/filename="?([^"]+)"?/i);
      const filename = match ? match[1] : `pos_apotek_kasirku_backup_${new Date().toISOString().slice(0,10).replace(/-/g,'')}.db`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return filename;
    },
    uploadDbRestore: async (file) => {
      const buf = await file.arrayBuffer();
      const res = await fetch(API_RESTORE_DB_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: buf
      });
      const out = await res.json();
      if (!res.ok || !out || !out.ok) {
        throw new Error(out?.error || 'Restore file .db gagal');
      }
      return out;
    }
  };

  window.ApotekSQLite.fetchHistoryPage = async ({ type = 'transactions', limit = 100, offset = 0, q = '', medicineId = '', dateFrom = '', dateTo = '' } = {}) => {
    const qs = new URLSearchParams({
      type,
      limit: String(limit),
      offset: String(offset),
      q,
      medicineId,
      dateFrom,
      dateTo
    });
    const res = await fetch('/api/history/page?' + qs.toString(), { cache: 'no-store' });
    return await res.json();
  };

  window.ApotekSQLite.searchMedicinesPage = async ({ limit = 50, offset = 0, q = '', category = '', status = '', inStockOnly = false } = {}) => {
    const qs = new URLSearchParams({
      limit: String(limit),
      offset: String(offset),
      q,
      category,
      status,
      inStockOnly: inStockOnly ? '1' : '0'
    });
    const res = await fetch('/api/medicines/page?' + qs.toString(), { cache: 'no-store' });
    return await res.json();
  };

  window.ApotekSQLite.compactDb = async () => {
    const res = await fetch('/api/db/vacuum', { method: 'POST' });
    return await res.json();
  };

  window.ApotekSQLite.getAutoBackupStatus = async () => {
    const res = await fetch('/api/auto-backup/status', { cache: 'no-store' });
    return await res.json();
  };

  window.ApotekSQLite.saveAutoBackupConfig = async ({ enabled, keep = 14, backupDir = undefined, runNow = false }) => {
    const payload = { enabled, keep, runNow };
    if (backupDir !== undefined) payload.backupDir = backupDir;
    const res = await fetch('/api/auto-backup/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return await res.json();
  };

  window.__SQLITE_INIT_PROMISE__ = initFromSqlite();
})();
