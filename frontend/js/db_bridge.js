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
  let lastFastSigMap = new Map();
  let lastMetaSig = '';

  // [v174] Fast-path scalar signature untuk koleksi riwayat besar (tanpa JSON.stringify berulang)
  function computeFastHistorySig(col, item) {
    if (!item || typeof item !== 'object') return '';
    if (col === 'stockMovements') {
      return `${item.id ?? ''}|${item.date ?? ''}|${item.timestamp ?? ''}|${item.medicineId ?? ''}|${item.type ?? ''}|${item.ref ?? item.refNo ?? ''}|${item.qtyIn ?? 0}|${item.qtyOut ?? 0}|${item.balanceAfter ?? item.balance ?? 0}|${item.batch ?? ''}|${item.expiryDate ?? ''}|${item.notes ?? ''}`;
    }
    if (col === 'transactions') {
      const itLen = Array.isArray(item.items) ? item.items.length : 0;
      const rx = item.prescription;
      return `${item.id ?? ''}|${item.date ?? ''}|${item.status ?? ''}|${item.total ?? 0}|${item.subtotal ?? 0}|${item.discount ?? 0}|${item.hppTotal ?? 0}|${item.paidAmount ?? ''}|${item.paidDate ?? ''}|${item.paymentMethod ?? ''}|${item.customer ?? ''}|${item.customerPhone ?? ''}|${item.rxStatus ?? (rx ? rx.rxStatus : '') ?? ''}|${item.rxFee ?? (rx ? rx.rxFee : '') ?? 0}|${item.notes ?? ''}|${itLen}`;
    }
    if (col === 'medicines') {
      let bSig = '';
      if (Array.isArray(item.batches) && item.batches.length) {
        const parts = new Array(item.batches.length);
        for (let bi = 0; bi < item.batches.length; bi++) {
          const b = item.batches[bi];
          parts[bi] = b ? `${b.batch ?? ''}:${b.expiryDate ?? ''}:${b.qty ?? 0}:${b.buyPrice ?? 0}` : '';
        }
        bSig = parts.join(',');
      }
      return `${item.id ?? ''}|${item.sku ?? ''}|${item.name ?? ''}|${item.category ?? ''}|${item.unit ?? ''}|${item.purchaseUnit ?? ''}|${item.unitConversion ?? 1}|${item.stock ?? 0}|${item.minStock ?? 0}|${item.maxStock ?? 100}|${item.buyPrice ?? 0}|${item.grossBuyPrice ?? 0}|${item.sellPrice ?? 0}|${item.priceMode ?? 'auto'}|${item.batch ?? ''}|${item.expiryDate ?? ''}|${item.notes ?? ''}|${bSig}`;
    }
    return '';
  }
  let lastPriceHistoryIds = new Set();
  let saveTimer = null;
  let pendingDelta = null;
  let isFlushing = false;
  let isRestoring = false;
  let activeFlushPromise = null;
  let flushRetryCount = 0;
  let lastSyncError = null;
  let lastRejectedError = null;
  let lastSaveSucceeded = true;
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
    lastFastSigMap.clear();
    for (const col of COLLECTIONS) {
      const objM = new Map();
      const serM = new Map();
      const fastM = new Map();
      const useFastCol = (col === 'stockMovements' || col === 'transactions' || col === 'medicines');
      const arr = Array.isArray(stateObj?.[col]) ? stateObj[col] : [];
      for (let idx = 0; idx < arr.length; idx++) {
        const rawItem = arr[idx];
        if (rawItem !== undefined) {
          const item = (rawItem && typeof rawItem === 'object') ? rawItem : { id: `${col}-${idx}`, value: rawItem };
          const id = itemIdOf(item, col, idx);
          objM.set(id, item);
          if (useFastCol && (col === 'stockMovements' || col === 'medicines' || idx >= 50)) {
            fastM.set(id, computeFastHistorySig(col, item));
            serM.set(id, null);
          } else {
            serM.set(id, JSON.stringify(item));
            if (useFastCol) fastM.set(id, computeFastHistorySig(col, item));
          }
        }
      }
      lastObjMap.set(col, objM);
      lastSerMap.set(col, serM);
      if (useFastCol) lastFastSigMap.set(col, fastM);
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
    const nextFastSigMap = new Map();

    for (const col of COLLECTIONS) {
      const nextArr = Array.isArray(stateObj?.[col]) ? stateObj[col] : [];
      const prevObjM = lastObjMap.get(col) || new Map();
      const prevSerM = lastSerMap.get(col) || new Map();
      const prevFastM = lastFastSigMap.get(col) || new Map();
      const useFastCol = (col === 'stockMovements' || col === 'transactions' || col === 'medicines');
      const objM = new Map();
      const serM = new Map();
      const fastM = useFastCol ? new Map() : null;
      const colUpserts = [];
      const colDeletes = [];

      for (let idx = 0; idx < nextArr.length; idx++) {
        const rawItem = nextArr[idx];
        if (rawItem === undefined) continue;
        const item = (rawItem && typeof rawItem === 'object') ? rawItem : { id: `${col}-${idx}`, value: rawItem };
        const id = itemIdOf(item, col, idx);
        objM.set(id, item);

        // [v174/v244] Fast-path untuk koleksi besar (stockMovements, medicines & transaksi lama idx >= 50): hindari JSON.stringify massal
        if (useFastCol && (col === 'stockMovements' || col === 'medicines' || idx >= 50)) {
          const fSig = computeFastHistorySig(col, item);
          fastM.set(id, fSig);
          const prevObj = prevObjM.get(id);
          const prevFSig = prevFastM.get(id);
          if (prevObj === item && prevFSig === fSig) {
            serM.set(id, prevSerM.has(id) ? prevSerM.get(id) : null);
            continue;
          }
          if (prevFSig !== undefined && prevFSig === fSig && prevSerM.get(id) === null) {
            serM.set(id, null);
            continue;
          }
          const ser = JSON.stringify(item);
          serM.set(id, ser);
          const prevSer = prevSerM.get(id);
          if (prevSer === undefined || prevSer === null || prevSer !== ser) {
            colUpserts.push(item);
          }
          continue;
        }

        // [v141] Bandingkan serialisasi penuh untuk koleksi master/operasional & 50 transaksi terbaru
        const ser = JSON.stringify(item);
        serM.set(id, ser);
        if (useFastCol) fastM.set(id, computeFastHistorySig(col, item));
        const prevSer = prevSerM.get(id);
        if (prevSer === null) {
          // Item baru masuk dari zona fast-path ke top-50: cek perubahan via fastSig
          if (prevFastM.get(id) !== fastM.get(id)) {
            colUpserts.push(item);
          }
        } else if (prevSer !== ser) {
          colUpserts.push(item);
        }
      }

      prevObjM.forEach((_, prevId) => {
        if (!objM.has(prevId)) {
          colDeletes.push(prevId);
        }
      });

      nextObjMap.set(col, objM);
      nextSerMap.set(col, serM);
      if (useFastCol) nextFastSigMap.set(col, fastM);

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
      nextFastSigMap,
      nextMetaSig,
      nextPhIds
    };
  }

  function mergeDelta(existing, incoming) {
    if (!existing) return incoming;
    if (!incoming) return existing;
    const upserts = {};
    for (const [col, arr] of Object.entries(existing.upserts || {})) {
      upserts[col] = Array.isArray(arr) ? arr.slice() : [];
    }
    const deletes = {};
    for (const [col, arr] of Object.entries(existing.deletes || {})) {
      deletes[col] = Array.isArray(arr) ? arr.slice() : [];
    }

    for (const [col, items] of Object.entries(incoming.upserts || {})) {
      const mapById = new Map();
      for (const oldIt of (upserts[col] || [])) {
        if (oldIt && typeof oldIt === 'object' && oldIt.id !== undefined) {
          mapById.set(String(oldIt.id), oldIt);
        }
      }
      const upsertedIds = new Set();
      for (const newIt of items) {
        if (newIt && typeof newIt === 'object' && newIt.id !== undefined) {
          const nid = String(newIt.id);
          mapById.set(nid, newIt);
          upsertedIds.add(nid);
        }
      }
      upserts[col] = Array.from(mapById.values());
      // [v141] Jika ID dibuat ulang (upsert), batalkan delete lama untuk ID tersebut
      if (deletes[col] && deletes[col].length > 0 && upsertedIds.size > 0) {
        const filteredDel = deletes[col].filter((did) => !upsertedIds.has(String(did)));
        if (filteredDel.length > 0) deletes[col] = filteredDel;
        else delete deletes[col];
      }
    }

    for (const [col, ids] of Object.entries(incoming.deletes || {})) {
      const delSet = new Set([...(deletes[col] || []).map(String), ...ids.map(String)]);
      deletes[col] = Array.from(delSet);
      // [v141] Jika ID dihapus, batalkan upsert tertunda agar tidak hidup kembali di server
      if (upserts[col] && upserts[col].length > 0) {
        const filteredUp = upserts[col].filter((it) => !(it && typeof it === 'object' && it.id !== undefined && delSet.has(String(it.id))));
        if (filteredUp.length > 0) upserts[col] = filteredUp;
        else delete upserts[col];
      }
    }

    let mergedMeta = incoming.meta !== null && incoming.meta !== undefined
      ? { ...incoming.meta }
      : (existing.meta ? { ...existing.meta } : null);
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
      resetAll: Boolean(existing.resetAll || incoming.resetAll),
      upserts,
      deletes,
      meta: mergedMeta,
      nextObjMap: incoming.nextObjMap || existing.nextObjMap,
      nextSerMap: incoming.nextSerMap || existing.nextSerMap,
      nextFastSigMap: incoming.nextFastSigMap || existing.nextFastSigMap,
      nextMetaSig: typeof incoming.nextMetaSig === 'string' ? incoming.nextMetaSig : existing.nextMetaSig,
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
        lastSaveSucceeded = true;
        if (typeof data.backendRole === 'string' && data.backendRole) {
          window.__apotekBackendSessionRole = data.backendRole;
        }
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
    if (!sqliteOnline || isRestoring) return;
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
    let flushFailed = false;
    lastRejectedError = null;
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
      let out = null;
      try { out = await res.json(); } catch (_) { out = null; }
      if (!res.ok) {
        const msg = (out && typeof out.error === 'string' && out.error.trim())
          ? out.error.trim()
          : ('HTTP ' + res.status);
        const httpErr = new Error(msg);
        httpErr.status = res.status;
        httpErr.code = (out && out.code) ? String(out.code) : '';
        httpErr.permanent = (res.status === 400 || res.status === 403);
        throw httpErr;
      }
      if (!out || !out.ok) {
        const deltaErr = new Error((out && out.error) ? String(out.error) : 'Delta gagal');
        deltaErr.status = res.status;
        deltaErr.code = (out && out.code) ? String(out.code) : '';
        throw deltaErr;
      }

      if (batch.nextObjMap) {
        lastObjMap = batch.nextObjMap;
      }
      if (batch.nextSerMap) {
        lastSerMap = batch.nextSerMap;
      }
      if (batch.nextFastSigMap) {
        lastFastSigMap = batch.nextFastSigMap;
      }
      if (typeof batch.nextMetaSig === 'string') {
        lastMetaSig = batch.nextMetaSig;
      }
      if (batch.nextPhIds instanceof Set) {
        lastPriceHistoryIds = batch.nextPhIds;
      }
      flushRetryCount = 0;
      lastSyncError = null;
      lastRejectedError = null;
      lastSaveSucceeded = true;
      lastSyncAt = new Date().toISOString();
      emitDbStatus({ online: true, syncing: false, saved: true, error: null, hasPending: Boolean(pendingDelta), lastSyncAt });
    } catch (err) {
      lastSaveSucceeded = false;
      if (err && err.permanent) {
        // [v236] Penolakan validasi/hak akses (400/403): jangan antre ulang agar tidak meracuni transaksi berikutnya
        flushFailed = false;
        flushRetryCount = 0;
        lastSyncError = err.message || 'Perubahan ditolak oleh server.';
        lastRejectedError = {
          message: lastSyncError,
          status: err.status || 400,
          code: err.code || ''
        };
        emitDbStatus({
          online: sqliteOnline,
          syncing: false,
          saved: false,
          rejected: true,
          error: lastSyncError,
          hasPending: Boolean(pendingDelta)
        });
      } else {
        flushFailed = true;
        flushRetryCount = Math.min(flushRetryCount + 1, 6);
        if (batch && typeof batch === 'object') {
          pendingDelta = mergeDelta(batch, pendingDelta);
        }
        lastSyncError = err?.message || 'Koneksi SQLite terputus';
        emitDbStatus({ online: sqliteOnline, syncing: false, saved: false, error: lastSyncError, hasPending: true });
      }
    } finally {
      isFlushing = false;
      activeFlushPromise = null;
      if (pendingDelta) {
        // [v141] Exponential backoff saat gagal agar tidak membombardir server dalam loop 0ms
        const delayMs = flushFailed ? Math.min(15000, 1000 * Math.pow(2, Math.max(0, flushRetryCount - 1))) : 0;
        scheduleFlush(delayMs);
      }
    }
    })();
    return activeFlushPromise;
  }

  function scheduleFlush(delayMs = 0) {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = null;
      flushDeltaNow();
    }, Math.max(0, Number(delayMs) || 0));
  }

  function scheduleDeltaFromObject(stateObj) {
    try {
      if (!initialHydrated || isRestoring) {
        // Jangan pernah mengirim delta dari state sementara sebelum SQLite siap atau saat restore/reset berlangsung
        return;
      }
      if (!indexBuilt && latestStateRef) {
        rebuildIndexFromState(latestStateRef);
      }
      latestStateRef = stateObj;
      const delta = buildDelta(stateObj);
      if (!delta) return;
      flushRetryCount = 0;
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
            resetAll: Boolean(pendingDelta.resetAll),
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
      saved: lastSaveSucceeded && !pendingDelta && !lastRejectedError && !lastSyncError,
      hasPending: Boolean(pendingDelta),
      lastError: lastSyncError,
      lastRejectedError,
      lastSyncAt
    }),
    clearLastRejectedError: () => {
      lastRejectedError = null;
    },
    discardPendingAndPrimeCache: (stateObj) => {
      if (saveTimer) {
        clearTimeout(saveTimer);
        saveTimer = null;
      }
      pendingDelta = null;
      flushRetryCount = 0;
      lastSyncError = null;
      lastRejectedError = null;
      lastSaveSucceeded = true;
      initialHydrated = true;
      rebuildIndexFromState(stateObj);
      emitDbStatus({ online: sqliteOnline, syncing: false, saved: true, error: null, hasPending: false, lastSyncAt });
    },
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
      if (saveTimer) {
        clearTimeout(saveTimer);
        saveTimer = null;
      }
      if (activeFlushPromise) {
        try { await activeFlushPromise; } catch (_) {}
      }
      const upserts = {};
      for (const col of COLLECTIONS) {
        const arr = Array.isArray(stateObj[col]) ? stateObj[col] : [];
        if (arr.length > 0) upserts[col] = arr;
      }
      const nextMeta = extractMeta(stateObj);
      delete nextMeta.priceHistory;
      const resetPayload = {
        resetAll: true,
        upserts,
        deletes: {},
        meta: nextMeta
      };
      isRestoring = true;
      emitDbStatus({ syncing: true, saved: false, error: null, hasPending: Boolean(pendingDelta) });
      try {
        const res = await fetch(API_DELTA_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(resetPayload)
        });
        let out = null;
        try { out = await res.json(); } catch (_) { out = null; }
        if (!res.ok) {
          const msg = (out && typeof out.error === 'string' && out.error.trim())
            ? out.error.trim()
            : ('HTTP ' + res.status);
          throw new Error(msg);
        }
        if (!out || !out.ok) {
          throw new Error((out && out.error) ? String(out.error) : 'Reset database gagal');
        }
        // Commit ke cache lokal HANYA setelah SQLite mengonfirmasi reset berhasil
        sqliteOnline = true;
        initialHydrated = true;
        pendingDelta = null;
        flushRetryCount = 0;
        lastRejectedError = null;
        if (saveTimer) {
          clearTimeout(saveTimer);
          saveTimer = null;
        }
        try { origRemoveItem.call(window.localStorage, TARGET_KEY); } catch (_) {}
        sqliteCacheStr = JSON.stringify(stateObj);
        rebuildIndexFromState(stateObj);
        lastSyncAt = new Date().toISOString();
        lastSyncError = null;
        emitDbStatus({ online: true, syncing: false, saved: true, error: null, hasPending: false, lastSyncAt });
        return true;
      } catch (err) {
        lastSyncError = err?.message || 'Reset database gagal';
        emitDbStatus({ online: sqliteOnline, syncing: false, saved: false, error: lastSyncError, hasPending: Boolean(pendingDelta) });
        throw err;
      } finally {
        isRestoring = false;
      }
    },
    primeStateCache: (stateObj) => {
      initialHydrated = true;
      lastRejectedError = null;
      rebuildIndexFromState(stateObj);
    },
    syncNow: async (opts = null) => {
      if (!sqliteOnline) {
        await initFromSqlite();
      }
      const skipRescan = Boolean(opts && opts.skipRescan);
      if (!skipRescan) {
        if (latestStateRef) {
          scheduleDeltaFromObject(latestStateRef);
        } else if (sqliteCacheStr) {
          scheduleDeltaSave(sqliteCacheStr);
        }
      }
      if (activeFlushPromise) {
        try { await activeFlushPromise; } catch (_) {}
      }
      if (pendingDelta && !(skipRescan && flushRetryCount > 0)) {
        if (saveTimer) {
          clearTimeout(saveTimer);
          saveTimer = null;
        }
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
          if (typeof data.backendRole === 'string' && data.backendRole) {
            window.__apotekBackendSessionRole = data.backendRole;
          }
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
      const _localTag = (typeof getTodayISO === 'function' ? getTodayISO() : (() => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); })()).replace(/-/g, '');
      const filename = match ? match[1] : `pos_apotek_kasirku_backup_${_localTag}.db`;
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
      if (saveTimer) {
        clearTimeout(saveTimer);
        saveTimer = null;
      }
      if (activeFlushPromise) {
        try { await activeFlushPromise; } catch (_) {}
      }
      isRestoring = true;
      try {
        const buf = await file.arrayBuffer();
        const res = await fetch(API_RESTORE_DB_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/octet-stream' },
          body: buf
        });
        let out = null;
        try { out = await res.json(); } catch (_) { out = null; }
        if (!res.ok || !out || !out.ok) {
          throw new Error((out && out.error) ? String(out.error) : ('Restore file .db gagal (HTTP ' + res.status + ')'));
        }
        // Bersihkan antrean delta lama agar tidak menimpa database hasil restore
        if (saveTimer) {
          clearTimeout(saveTimer);
          saveTimer = null;
        }
        pendingDelta = null;
        flushRetryCount = 0;
        lastSyncError = null;
        lastRejectedError = null;
        sqliteCacheStr = null;
        latestStateRef = null;
        indexBuilt = false;
        sqliteOnline = true;
        initialHydrated = true;
        try { origRemoveItem.call(window.localStorage, TARGET_KEY); } catch (_) {}
        emitDbStatus({ online: true, syncing: false, saved: true, error: null, hasPending: false });
        return out;
      } finally {
        isRestoring = false;
      }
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
