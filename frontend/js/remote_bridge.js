/**
 * remote_bridge.js — Bridge real-time Komputer Kasir <-> Remote HP (v10.230)
 * Komputer tetap menjadi satu-satunya yang menulis ke SQLite & memproses pembayaran.
 * - Menggunakan window.state & window.getEffectiveMedicineStock(m) langsung.
 * - Sinkronisasi penuh keranjang (unitMode, unitLabel, signa), meta Kasir (pelanggan, metode,
 *   petugas, diskon, bayar, resep dokter), katalog obat lengkap, dan riwayat transaksi.
 * - Input SO dari HP disimpan sebagai draft ke state.liveSoSession.items sampai SO Selesai diklik di PC.
 */
(function () {
  let lastCartSig = '';
  let lastMedsSig = '';
  let lastMetaSig = '';
  let lastHistSig = '';
  let lastSoSessionSig = '';
  let soSessionState = { active: false, sessionId: '', startedAt: '', date: '', checkedIds: [] };
  let lastStateRef = null;
  let lastMovSig = '';
  let lastMedsInputKey = '';
  let cachedMeds = [];
  let cachedMedsSig = '';
  let cachedMedStockMap = new Map();
  let lastTxsRef = null;
  let lastTxsLen = -1;
  let lastTxsDate = '';
  let lastTopTxKey = '';
  let lastTailTxKey = '';
  let lastTxsPartial = false;
  let cachedTodayTxCount = 0;
  let cachedHist = [];
  let cachedHistSig = '';
  let lastMetaInputKey = '';
  let cachedMeta = null;
  let cachedMetaSig = '';
  let lastLogoRef = '';
  let lastLogoVersion = '';
  let es = null;
  let esReconnectTimer = null;
  let esRetryDelay = 2000;
  let esUnloading = false;
  let clientsPollTimer = null;
  let pushIntervalTimer = null;
  let lastMedsCheckAt = 0;
  let lastMedsStateRef = null;
  let lastMedsMovRef = -1;
  const escapeHtml = (s) => String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  function hashStrPair(h, s) {
    const str = String(s == null ? '' : s);
    let h1 = h[0], h2 = h[1];
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 16777619);
      h2 = Math.imul(h2 ^ (c + i), 2246822507);
    }
    h[0] = Math.imul(h1 ^ 124, 16777619);
    h[1] = Math.imul(h2 ^ 31, 2246822507);
  }

  function computeMedsInputKey(st, movSig) {
    const meds = Array.isArray(st?.medicines) ? st.medicines : [];
    const h = [2166136261, 3266489909];
    for (let i = 0; i < meds.length; i++) {
      const m = meds[i];
      if (!m) { hashStrPair(h, ''); continue; }
      hashStrPair(h, m.id);
      hashStrPair(h, m.sku);
      hashStrPair(h, m.name);
      hashStrPair(h, m.category);
      hashStrPair(h, m.unit);
      hashStrPair(h, m.purchaseUnit);
      hashStrPair(h, m.unitConversion);
      hashStrPair(h, m.stock);
      hashStrPair(h, m.sellPrice);
      hashStrPair(h, m.batch);
      hashStrPair(h, m.expiryDate);
      hashStrPair(h, m.notes);
    }
    return `${meds.length}|${movSig}|${h[0] >>> 0}|${h[1] >>> 0}`;
  }

  function computeTxSliceFingerprint(txs, len) {
    const h = [2166136261, 3266489909];
    const lim = Math.min(len, 100);
    for (let i = 0; i < lim; i++) {
      const t = txs[i];
      if (!t) { hashStrPair(h, ''); continue; }
      hashStrPair(h, t.id);
      hashStrPair(h, t.date);
      hashStrPair(h, t.timestamp);
      hashStrPair(h, t.customer);
      hashStrPair(h, t.customerPhone);
      hashStrPair(h, t.paymentMethod);
      hashStrPair(h, t.staffName || t.cashier);
      hashStrPair(h, t.subtotal);
      hashStrPair(h, t.discount);
      hashStrPair(h, t.rxFee ?? t.prescription?.rxFee);
      hashStrPair(h, t.total);
      hashStrPair(h, t.cashReceived ?? t.cashPaid);
      hashStrPair(h, t.change ?? t.changeAmount);
      const rx = (t.prescription && typeof t.prescription === 'object') ? t.prescription : null;
      if (rx && rx.isPrescription) {
        hashStrPair(h, rx.rxNo || t.rxNo);
        hashStrPair(h, rx.doctorName || rx.doctor || t.doctorName);
        hashStrPair(h, rx.patientName || t.patientName);
        hashStrPair(h, rx.patientAddress || t.patientAddress);
        hashStrPair(h, rx.rxStatus || t.rxStatus);
      }
      const its = Array.isArray(t.items) ? t.items : [];
      hashStrPair(h, its.length);
      for (let j = 0; j < its.length; j++) {
        const it = its[j];
        hashStrPair(h, it?.name);
        hashStrPair(h, it?.qty);
        hashStrPair(h, it?.sellPrice);
        hashStrPair(h, it?.subtotal);
        hashStrPair(h, it?.signa);
        hashStrPair(h, it?.unitLabel || it?.unit);
      }
    }
    return `${lim}|${h[0] >>> 0}|${h[1] >>> 0}`;
  }

  function ensureTxCache(st, td, force = false) {
    const txs = Array.isArray(st?.transactions) ? st.transactions : [];
    const len = txs.length;
    const partial = Boolean(st?._historyMeta && st._historyMeta.partial);
    const topKey = len > 0 ? computeTxSliceFingerprint(txs, len) : '';
    const tail = len > 0 ? txs[len - 1] : null;
    const tailKey = tail ? `${tail.id || ''}|${tail.date || ''}|${tail.total ?? ''}|${tail.discount ?? ''}` : '';
    if (
      force ||
      txs !== lastTxsRef ||
      len !== lastTxsLen ||
      td !== lastTxsDate ||
      topKey !== lastTopTxKey ||
      tailKey !== lastTailTxKey ||
      partial !== lastTxsPartial
    ) {
      let todayCnt = 0;
      for (let i = 0; i < len; i++) {
        if (String(txs[i]?.date || '').slice(0, 10) === td) todayCnt++;
      }
      cachedTodayTxCount = todayCnt;
      const histArr = [];
      const h = [2166136261, 3266489909];
      const hLimit = Math.min(len, 100);
      for (let i = 0; i < hLimit; i++) {
        const t = txs[i];
        const tid = String(t.id || '');
        const itemsClean = (Array.isArray(t.items) ? t.items : []).map(it => {
          const iq = Number(it.qty) || 0;
          const ip = Number(it.sellPrice) || 0;
          const isub = (Number.isFinite(Number(it.subtotal)) && Number(it.subtotal) > 0) ? Number(it.subtotal) : (iq * ip);
          return {
            name: String(it.name || '-'),
            qty: iq,
            sellPrice: ip,
            subtotal: isub,
            signa: String(it.signa || ''),
            unitLabel: String(it.unitLabel || it.unit || '')
          };
        });
        const itemsSub = itemsClean.reduce((acc, it) => acc + (Number(it.subtotal) || 0), 0);
        const tsub = (Number.isFinite(Number(t.subtotal)) && Number(t.subtotal) > 0) ? Number(t.subtotal) : itemsSub;
        const trxFee = Number(t.rxFee ?? t.prescription?.rxFee ?? 0) || 0;
        const tdisc = Number(t.discount) || 0;
        const hasTot = t.total !== undefined && t.total !== null && t.total !== '' && Number.isFinite(Number(t.total));
        const ttot = hasTot ? Math.max(0, Number(t.total)) : Math.max(0, tsub + trxFee - tdisc);
        const cashRaw = t.cashReceived ?? t.cashPaid;
        const hasCash = cashRaw !== undefined && cashRaw !== null && cashRaw !== '' && Number.isFinite(Number(cashRaw));
        const tcash = hasCash ? Math.max(0, Number(cashRaw)) : ttot;
        const chgRaw = t.change ?? t.changeAmount;
        const hasChg = chgRaw !== undefined && chgRaw !== null && chgRaw !== '' && Number.isFinite(Number(chgRaw));
        const tchg = hasChg ? Math.max(0, Number(chgRaw)) : Math.max(0, tcash - ttot);
        const tstaff = String(t.staffName || t.cashier || '');
        const tphone = String(t.customerPhone || '');
        const tts = String(t.timestamp || '');
        const tdate = String(t.date || '');
        const rxRaw = (t.prescription && typeof t.prescription === 'object') ? t.prescription : null;
        const trxObj = (rxRaw && rxRaw.isPrescription) ? {
          isPrescription: true,
          rxNo: String(rxRaw.rxNo || t.rxNo || ''),
          doctorName: String(rxRaw.doctorName || rxRaw.doctor || t.doctorName || ''),
          patientName: String(rxRaw.patientName || t.patientName || ''),
          patientAddress: String(rxRaw.patientAddress || t.patientAddress || ''),
          signa: String(rxRaw.signa || t.rxSigna || ''),
          rxFee: Number(rxRaw.rxFee ?? trxFee) || 0,
          rxStatus: String(rxRaw.rxStatus || t.rxStatus || '')
        } : null;
        hashStrPair(h, tid);
        hashStrPair(h, tdate);
        hashStrPair(h, tts);
        hashStrPair(h, t.customer || 'Umum');
        hashStrPair(h, t.paymentMethod || 'Tunai');
        hashStrPair(h, tsub);
        hashStrPair(h, tdisc);
        hashStrPair(h, trxFee);
        hashStrPair(h, ttot);
        hashStrPair(h, tcash);
        hashStrPair(h, tchg);
        hashStrPair(h, tphone);
        hashStrPair(h, tstaff);
        hashStrPair(h, itemsClean.length);
        for (let j = 0; j < itemsClean.length; j++) {
          const ic = itemsClean[j];
          hashStrPair(h, ic.name);
          hashStrPair(h, ic.qty);
          hashStrPair(h, ic.sellPrice);
          hashStrPair(h, ic.subtotal);
          hashStrPair(h, ic.signa);
          hashStrPair(h, ic.unitLabel);
        }
        if (trxObj) {
          hashStrPair(h, trxObj.rxNo);
          hashStrPair(h, trxObj.doctorName);
          hashStrPair(h, trxObj.patientName);
          hashStrPair(h, trxObj.patientAddress);
          hashStrPair(h, trxObj.rxStatus);
        }
        histArr.push({
          id: tid,
          date: tdate,
          timestamp: tts,
          customer: String(t.customer || 'Umum'),
          customerPhone: tphone,
          staffName: tstaff,
          paymentMethod: String(t.paymentMethod || 'Tunai'),
          subtotal: tsub,
          discount: tdisc,
          rxFee: trxFee,
          total: ttot,
          cashReceived: tcash,
          change: tchg,
          prescription: trxObj,
          items: itemsClean
        });
      }
      cachedHist = histArr;
      cachedHistSig = `${hLimit}|${h[0] >>> 0}|${h[1] >>> 0}`;
      lastTxsRef = txs;
      lastTxsLen = len;
      lastTxsDate = td;
      lastTopTxKey = topKey;
      lastTailTxKey = tailKey;
      lastTxsPartial = partial;
    }
    let effectiveTodayCount = cachedTodayTxCount;
    if (partial && typeof window !== 'undefined' && typeof window.getTodayTxCache === 'function') {
      const hasPending = Boolean(window.ApotekSQLite && typeof window.ApotekSQLite.getStatus === 'function' && window.ApotekSQLite.getStatus().hasPending);
      if (!hasPending) {
        const srvCnt = window.getTodayTxCache();
        if (typeof srvCnt === 'number' && Number.isFinite(srvCnt) && srvCnt > effectiveTodayCount) {
          effectiveTodayCount = srvCnt;
        }
      }
    }
    return { todayTxCount: effectiveTodayCount, hist: cachedHist, histSig: cachedHistSig };
  }

  function getLiveState() {
    if (typeof window !== 'undefined' && window.state && typeof window.state === 'object') {
      return window.state;
    }
    if (typeof state !== 'undefined' && state && typeof state === 'object') {
      return state;
    }
    return null;
  }

  function getMovementsSig(st) {
    const movs = Array.isArray(st?.stockMovements) ? st.stockMovements : [];
    const len = movs.length;
    if (!len) return '0';
    const first = movs[0];
    const last = movs[len - 1];
    return `${len}|${first?.id || ''}|${last?.id || ''}|${last?.balanceAfter ?? ''}|${last?.timestamp || last?.date || ''}`;
  }

  function callInvalidatePerfCaches() {
    try {
      if (typeof window !== 'undefined' && typeof window.invalidatePerfCaches === 'function') {
        window.invalidatePerfCaches();
      } else if (typeof invalidatePerfCaches === 'function') {
        invalidatePerfCaches();
      }
    } catch (e) {}
  }

  function maybeResetPerfCaches(st, force = false) {
    if (!st) return;
    const movSig = getMovementsSig(st);
    if (force || st !== lastStateRef || movSig !== lastMovSig) {
      callInvalidatePerfCaches();
      lastStateRef = st;
      lastMovSig = movSig;
    }
  }

  function getEffectiveStockSafe(med) {
    if (!med) return 0;
    try {
      if (typeof window !== 'undefined' && typeof window.getEffectiveMedicineStock === 'function') {
        const val = Number(window.getEffectiveMedicineStock(med));
        if (Number.isFinite(val)) return Math.max(0, val);
      } else if (typeof getEffectiveMedicineStock === 'function') {
        const val = Number(getEffectiveMedicineStock(med));
        if (Number.isFinite(val)) return Math.max(0, val);
      }
    } catch (e) {}
    return Math.max(0, Number(med.stock) || 0);
  }

  function todayISO() {
    if (typeof getTodayISO === 'function') return getTodayISO();
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function safeCartSnapshot() {
    const cList = (typeof cart !== 'undefined' && Array.isArray(cart))
      ? cart
      : (typeof window !== 'undefined' && Array.isArray(window.cart) ? window.cart : []);
    return cList.map(c => ({
      id: String(c.id || ''),
      sku: String(c.sku || ''),
      name: String(c.name || ''),
      unitMode: c.unitMode === 'purchase' ? 'purchase' : 'sell',
      unitLabel: String(c.unitLabel || ''),
      sellPrice: Number(c.sellPrice) || 0,
      qty: Number(c.qty) || 0,
      signa: String(c.signa || ''),
      isServiceFee: Boolean(c.isServiceFee)
    }));
  }

  function safeMedicinesSnapshotCached(st, force = false) {
    if (!st || !Array.isArray(st.medicines)) {
      cachedMeds = [];
      cachedMedsSig = '';
      cachedMedStockMap = new Map();
      lastMedsInputKey = '';
      return { meds: cachedMeds, medsSig: cachedMedsSig, changed: false };
    }
    const movSig = getMovementsSig(st);
    const stateChanged = (st !== lastStateRef || movSig !== lastMovSig);
    if (force || stateChanged) {
      maybeResetPerfCaches(st, force);
    }
    const inputKey = computeMedsInputKey(st, movSig);
    if (!force && !stateChanged && inputKey === lastMedsInputKey && cachedMeds.length === st.medicines.length) {
      return { meds: cachedMeds, medsSig: cachedMedsSig, changed: false };
    }
    const rows = st.medicines.map(m => {
      const effStock = getEffectiveStockSafe(m);
      return {
        id: String(m.id || ''),
        sku: String(m.sku || ''),
        barcode: String(m.sku || ''),
        name: String(m.name || ''),
        category: String(m.category || ''),
        unit: String(m.unit || ''),
        purchaseUnit: String(m.purchaseUnit || 'Box'),
        unitConversion: Math.max(1, parseInt(m.unitConversion, 10) || 1),
        batch: String(m.batch || ''),
        expiryDate: String(m.expiryDate || ''),
        notes: String(m.notes || ''),
        stock: effStock,
        sellPrice: Number(m.sellPrice) || 0,
        _expiryDate: String(m.expiryDate || '9999-12-31')
      };
    });
    rows.sort((a, b) => {
      const stA = a.stock > 0 ? 0 : 1;
      const stB = b.stock > 0 ? 0 : 1;
      if (stA !== stB) return stA - stB;
      if (a._expiryDate !== b._expiryDate) return a._expiryDate.localeCompare(b._expiryDate);
      return a.name.localeCompare(b.name);
    });
    const out = new Array(rows.length);
    const stockMap = new Map();
    const sigH = [2166136261, 3266489909];
    for (let i = 0; i < rows.length; i++) {
      const { _expiryDate, ...item } = rows[i];
      out[i] = item;
      stockMap.set(item.id, Number(item.stock) || 0);
      hashStrPair(sigH, item.id);
      hashStrPair(sigH, item.sku);
      hashStrPair(sigH, item.name);
      hashStrPair(sigH, item.category);
      hashStrPair(sigH, item.notes);
      hashStrPair(sigH, item.unit);
      hashStrPair(sigH, item.purchaseUnit);
      hashStrPair(sigH, item.unitConversion);
      hashStrPair(sigH, item.stock);
      hashStrPair(sigH, item.sellPrice);
      hashStrPair(sigH, item.batch);
      hashStrPair(sigH, item.expiryDate);
    }
    cachedMeds = out;
    cachedMedStockMap = stockMap;
    cachedMedsSig = out.length ? `${out.length}|${sigH[0] >>> 0}|${sigH[1] >>> 0}` : '';
    lastMedsInputKey = inputKey;
    return { meds: cachedMeds, medsSig: cachedMedsSig, changed: true };
  }

  function getLogoVersionCached(customLogo) {
    const raw = (typeof customLogo === 'string' && customLogo.startsWith('data:image/')) ? customLogo : '';
    if (!raw) {
      lastLogoRef = '';
      lastLogoVersion = '';
      return '';
    }
    if (raw === lastLogoRef && lastLogoVersion) return lastLogoVersion;
    const h = [2166136261, 3266489909];
    const step = Math.max(1, Math.floor(raw.length / 512));
    for (let i = 0; i < raw.length; i += step) {
      hashStrPair(h, raw.charCodeAt(i));
    }
    hashStrPair(h, raw.length);
    lastLogoRef = raw;
    lastLogoVersion = `${raw.length.toString(36)}_${(h[0] >>> 0).toString(36)}${(h[1] >>> 0).toString(36)}`;
    return lastLogoVersion;
  }

  function safeMetaSnapshotCached(st, todayTxCount, force = false) {
    const sObj = st?.settings || {};
    const storeName = String(sObj.storeName || 'POS Apotek Kasirku');
    const storeAddress = String(sObj.storeAddress || '');
    const storeCity = String(sObj.storeCity || '');
    const siaNumber = String(sObj.siaNumber || '');
    const sipaNumber = String(sObj.sipaNumber || '');
    const receiptFooter = String(sObj.receiptFooter || '');
    const logoVersion = getLogoVersionCached(sObj.customLogo);
    const hasLogo = Boolean(logoVersion);
    const catsRaw = Array.isArray(st?.categories) ? st.categories : [];
    const catsKey = catsRaw.map(c => (typeof c === 'string' ? c : String(c?.name || ''))).filter(Boolean).join('\x1f');
    const apoteker = String(sObj.apotekerName || '');
    const ttkKey = Array.isArray(sObj.ttkStaff) ? sObj.ttkStaff.filter(Boolean).join('\x1f') : '';
    const requireOpenShift = Boolean(sObj.requireOpenShift);
    const activeShiftObj = window.__activeEmployeeShift || null;
    const shiftOpen = Boolean(activeShiftObj && String(activeShiftObj.status || '').toLowerCase() === 'open');
    const activeShiftName = shiftOpen ? String(activeShiftObj.shift_name || window.__activeEmployeeShiftName || '') : '';
    const inputKey = `${storeName}\x1e${storeAddress}\x1e${storeCity}\x1e${siaNumber}\x1e${sipaNumber}\x1e${receiptFooter}\x1e${logoVersion}\x1e${todayTxCount}\x1e${catsKey}\x1e${apoteker}\x1e${ttkKey}\x1e${requireOpenShift ? '1' : '0'}\x1e${shiftOpen ? '1' : '0'}\x1e${activeShiftName}`;
    if (!force && cachedMeta && inputKey === lastMetaInputKey) {
      return { meta: cachedMeta, metaSig: cachedMetaSig };
    }
    const cats = catsKey ? catsKey.split('\x1f') : [];
    let staffOpts = [];
    try {
      if (typeof getStaffOptionsList === 'function') staffOpts = getStaffOptionsList();
    } catch (e) {}
    if (!staffOpts.length) {
      if (apoteker) staffOpts.push(apoteker);
      if (ttkKey) ttkKey.split('\x1f').forEach(n => { if (n) staffOpts.push(String(n)); });
      if (!staffOpts.length) staffOpts = ['Petugas Apotek'];
    }
    // Kirim hanya metadata toko bersama (tanpa base64 logo mentah); form keranjang/pembayaran PC tetap independen dari HP
    cachedMeta = {
      storeName,
      storeAddress,
      storeCity,
      apotekerName: apoteker,
      siaNumber,
      sipaNumber,
      receiptFooter,
      hasLogo,
      logoVersion,
      todayTxCount,
      categories: Array.from(new Set(cats)),
      staffOptions: staffOpts,
      requireOpenShift,
      shiftOpen,
      activeShiftName
    };
    cachedMetaSig = JSON.stringify(cachedMeta);
    lastMetaInputKey = inputKey;
    return { meta: cachedMeta, metaSig: cachedMetaSig };
  }

  function pushCartToRemote(force = false) {
    const st = getLiveState();
    const td = todayISO();
    const snap = safeCartSnapshot();
    const _nowMs = Date.now();
    const _movLen = Array.isArray(st?.stockMovements) ? st.stockMovements.length : 0;
    const _needMedsCheck = Boolean(force || st !== lastMedsStateRef || _movLen !== lastMedsMovRef || (_nowMs - lastMedsCheckAt) >= 2000);
    const medsInfo = _needMedsCheck
      ? (() => {
          lastMedsCheckAt = _nowMs;
          lastMedsStateRef = st;
          lastMedsMovRef = _movLen;
          return safeMedicinesSnapshotCached(st, force);
        })()
      : { meds: cachedMeds, medsSig: cachedMedsSig, changed: false };
    const meds = medsInfo.meds;
    const txInfo = ensureTxCache(st, td, force);
    const metaInfo = safeMetaSnapshotCached(st, txInfo.todayTxCount, force);
    const meta = metaInfo.meta;
    const hist = txInfo.hist;

    const cartSig = JSON.stringify(snap.map(c => [c.id, c.qty, c.sellPrice, c.unitMode, c.signa]));
    const medsSig = medsInfo.medsSig;
    const metaSig = metaInfo.metaSig;
    const histSig = txInfo.histSig;
    const liveSo = st?.liveSoSession;
    if (liveSo && typeof liveSo === 'object') {
      const liveStarted = Boolean(liveSo.started);
      const itemsObj = (liveSo.items && typeof liveSo.items === 'object') ? liveSo.items : {};
      const checkedArr = [];
      if (liveStarted) {
        const medStockMap = cachedMedStockMap;
        Object.keys(itemsObj).forEach(mid => {
          const it = itemsObj[mid];
          if (!it || (!it.checked && !it.adjusted)) return;
          const prevMark = Array.isArray(soSessionState.checkedIds)
            ? soSessionState.checkedIds.find(x => String(x?.medicineId || x) === String(mid))
            : null;
          const sysVal = it.systemStock ?? prevMark?.systemStock ?? it.lastSystemStock ?? medStockMap.get(String(mid)) ?? 0;
          checkedArr.push({
            medicineId: String(mid),
            name: String(it.name || prevMark?.name || ''),
            physicalStock: Number(it.physicalStock ?? 0),
            systemStock: Number(sysVal) || 0,
            adjusted: Boolean(it.adjusted),
            at: prevMark?.at || liveSo.startedAt || ''
          });
        });
      }
      soSessionState = {
        active: liveStarted,
        sessionId: liveStarted ? ('SO-' + String(liveSo.date || '').replace(/-/g, '')) : '',
        startedAt: liveStarted ? String(liveSo.startedAt || '') : '',
        date: liveStarted ? String(liveSo.date || '') : '',
        checkedIds: checkedArr
      };
    } else {
      soSessionState = { active: false, sessionId: '', startedAt: '', date: '', checkedIds: [] };
    }
    const soSig = JSON.stringify(soSessionState);

    const cartChanged = cartSig !== lastCartSig;
    const medsChanged = Boolean(meds.length && medsSig !== lastMedsSig);
    const metaChanged = metaSig !== lastMetaSig;
    const histChanged = histSig !== lastHistSig;
    const soChanged = soSig !== lastSoSessionSig;

    if (!force && !cartChanged && !medsChanged && !metaChanged && !histChanged && !soChanged) return;

    const prevCartSig = lastCartSig;
    const prevMedsSig = lastMedsSig;
    const prevMetaSig = lastMetaSig;
    const prevHistSig = lastHistSig;
    const prevSoSig = lastSoSessionSig;

    lastCartSig = cartSig;
    if (meds.length) lastMedsSig = medsSig;
    lastMetaSig = metaSig;
    lastHistSig = histSig;

    const multiCartInfo = (typeof window.getMultiCartState === 'function') ? window.getMultiCartState() : null;
    const payload = { cart: snap, meta };
    if (multiCartInfo) payload.multiCart = multiCartInfo;
    if (meds.length) payload.medicines = meds;
    if (force || histChanged) payload.history = hist;
    if (force || soChanged) payload.soSession = soSessionState;
    lastSoSessionSig = soSig;

    window.pushCartToRemoteNow = pushCartToRemote;
    fetch('/api/remote/sync-cart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(res => {
      if (!res || !res.ok) {
        if (lastCartSig === cartSig) lastCartSig = prevCartSig;
        if (meds.length && lastMedsSig === medsSig) lastMedsSig = prevMedsSig;
        if (lastMetaSig === metaSig) lastMetaSig = prevMetaSig;
        if (lastHistSig === histSig) lastHistSig = prevHistSig;
        if (lastSoSessionSig === soSig) lastSoSessionSig = prevSoSig;
      }
    }).catch(() => {
      if (lastCartSig === cartSig) lastCartSig = prevCartSig;
      if (meds.length && lastMedsSig === medsSig) lastMedsSig = prevMedsSig;
      if (lastMetaSig === metaSig) lastMetaSig = prevMetaSig;
      if (lastHistSig === histSig) lastHistSig = prevHistSig;
      if (lastSoSessionSig === soSig) lastSoSessionSig = prevSoSig;
    });
  }

  function applyMetaToPcDom(m) {
    if (!m || typeof m !== 'object') return;
    const setVal = (id, val) => {
      const el = document.getElementById(id);
      if (el && val !== undefined && val !== null) el.value = String(val);
    };
    if (typeof m.customerName === 'string') setVal('pos-customer-name', m.customerName);
    if (typeof m.customerPhone === 'string') setVal('pos-customer-phone', m.customerPhone);
    if (typeof m.paymentMethod === 'string' && m.paymentMethod) setVal('pos-payment-method', m.paymentMethod);
    if (typeof m.serviceStaff === 'string' && m.serviceStaff) setVal('pos-service-staff', m.serviceStaff);
    if (m.discount !== undefined) setVal('pos-discount-input', Math.max(0, Number(m.discount) || 0));
    if (m.cashReceived !== undefined) setVal('pos-cash-input', Math.max(0, Number(m.cashReceived) || 0));
    if (typeof m.rxEnabled === 'boolean') {
      const rxEl = document.getElementById('pos-rx-toggle');
      if (rxEl && Boolean(rxEl.checked) !== m.rxEnabled) {
        rxEl.checked = m.rxEnabled;
        if (typeof togglePosPrescriptionFields === 'function') togglePosPrescriptionFields();
        else document.getElementById('pos-rx-fields')?.classList.toggle('hidden', !m.rxEnabled);
      }
    }
    if (typeof m.rxDoctor === 'string') setVal('pos-rx-doctor', m.rxDoctor);
    if (typeof m.rxPatient === 'string') setVal('pos-rx-patient', m.rxPatient);
    if (typeof m.rxAddress === 'string') setVal('pos-rx-address', m.rxAddress);
    if (m.rxFee !== undefined) setVal('pos-rx-fee', Math.max(0, Number(m.rxFee) || 0));
  }

  function refreshPcViewsAfterRemoteSo() {
    try { if (typeof window.refreshAllViews === 'function') { window.refreshAllViews(false); return; } } catch (e) {}
    try { if (typeof refreshAllViews === 'function') { refreshAllViews(false); return; } } catch (e) {}
    try { if (typeof window.renderPosCatalog === 'function') window.renderPosCatalog(); } catch (e) {}
    try { if (typeof window.renderCart === 'function') window.renderCart(); } catch (e) {}
    try { if (typeof window.renderStockCard === 'function') window.renderStockCard(); } catch (e) {}
    try { if (typeof window.renderMedicines === 'function') window.renderMedicines(); } catch (e) {}
  }

  function syncRemoteCustomerToPc(rawName, rawPhone, trxId = '', totalAmount = 0) {
    const name = String(rawName || '').trim();
    const phone = String(rawPhone || '').trim();
    const phoneDigits = phone.replace(/[^0-9]/g, '');
    const txIdClean = String(trxId || '').trim();
    const totNum = Number(totalAmount) || 0;
    const hasValidCustomer = !((!name || name.toLowerCase() === 'umum') && phoneDigits.length < 6);
    const safeName = (name && name.toLowerCase() !== 'umum') ? name : (phoneDigits.length >= 6 ? `Pelanggan ${phoneDigits.slice(-4)}` : '');

    const runSync = async () => {
      try {
        if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
          try { await window.ApotekSQLite.syncNow(); } catch (_) {}
        }
        if (hasValidCustomer && safeName) {
          const noteParts = ['Dari Remote HP'];
          if (txIdClean) noteParts.push(`No. ${txIdClean}`);
          if (totNum > 0) noteParts.push(`Rp ${Math.round(totNum).toLocaleString('id-ID')}`);
          await fetch('/api/customers', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: safeName,
              phone: phoneDigits.length >= 6 ? phone : '',
              notes: noteParts.join(' · ')
            })
          }).catch(() => {});
        }
        await fetch('/api/customers/sync', { method: 'POST' }).catch(() => {});
        if (typeof window.rv2RefreshAfterSync === 'function') {
          try { window.rv2RefreshAfterSync(); } catch (_) {}
        }
        if (typeof window.loadCustomersView === 'function') {
          try { window.loadCustomersView(); } catch (_) {}
        }
      } catch (_) {}
    };
    return runSync();
  }

  function handleRemoteAction(msg) {
    if (!msg || msg.source !== 'remote') return;
    const type = String(msg.type || '').toLowerCase();
    const st = getLiveState();

    // Keranjang & form bayar PC/HP independen: abaikan sinkronisasi item & meta (diskon, bayar, uang pas, dll.) dari HP
    if (type === 'add' || type === 'qty' || type === 'remove' || type === 'unit_mode' || type === 'signa' || type === 'clear' || type === 'meta') {
      return;
    }
    if (false && type === 'add' && msg.medicineId) {
      if (typeof window.ensureShiftOpenForCart === 'function' && !window.ensureShiftOpenForCart('REMOTE')) {
        return;
      }
      if (typeof addToCart === 'function') {
        addToCart(msg.medicineId);
      } else if (Array.isArray(st?.medicines) && Array.isArray(cart)) {
        const med = st.medicines.find(m => String(m.id) === String(msg.medicineId));
        if (med) {
          const ex = cart.find(c => String(c.id) === String(med.id) && !c.isServiceFee);
          if (ex) ex.qty = (Number(ex.qty) || 0) + 1;
          else cart.push({ id: med.id, sku: med.sku, name: med.name, unitMode: 'sell', unitLabel: med.unit || 'Strip', buyPrice: Number(med.buyPrice) || 0, sellPrice: Number(med.sellPrice) || 0, qty: 1, isServiceFee: false });
          if (typeof renderCart === 'function') renderCart();
        }
      }
      pushCartToRemote(true);
      if (typeof showToast === 'function') showToast('HP: obat ditambahkan ke keranjang.', 'info');
      return;
    }

    if (type === 'qty' && msg.medicineId) {
      const ex = (Array.isArray(cart) ? cart : []).find(c => String(c.id) === String(msg.medicineId));
      if (ex) {
        if (msg.qty !== undefined && msg.qty !== null && typeof updateCartQtyDirect === 'function') {
          updateCartQtyDirect(msg.medicineId, msg.qty);
        } else {
          const nextQty = (msg.qty !== undefined && msg.qty !== null)
            ? Number(msg.qty)
            : (Number(ex.qty) || 0) + (Number(msg.delta) || 0);
          if (nextQty <= 0) {
            if (typeof removeCartItem === 'function') removeCartItem(msg.medicineId);
            else { const idx = cart.indexOf(ex); if (idx >= 0) cart.splice(idx, 1); }
          } else {
            if (typeof updateCartQtyDirect === 'function') updateCartQtyDirect(msg.medicineId, nextQty);
            else ex.qty = nextQty;
          }
        }
        if (typeof renderCart === 'function') renderCart();
        pushCartToRemote(true);
      }
      return;
    }

    if (type === 'remove' && msg.medicineId) {
      if (typeof removeCartItem === 'function') {
        removeCartItem(msg.medicineId);
      } else if (Array.isArray(cart)) {
        const idx = cart.findIndex(c => String(c.id) === String(msg.medicineId));
        if (idx >= 0) cart.splice(idx, 1);
        if (typeof renderCart === 'function') renderCart();
      }
      pushCartToRemote(true);
      return;
    }

    if (type === 'unit_mode' && msg.medicineId) {
      if (typeof setCartItemUnitMode === 'function') {
        setCartItemUnitMode(msg.medicineId, msg.mode === 'purchase' ? 'purchase' : 'sell');
      }
      pushCartToRemote(true);
      return;
    }

    if (type === 'signa' && msg.medicineId) {
      if (typeof updateCartItemSigna === 'function') {
        updateCartItemSigna(msg.medicineId, msg.signa || '');
      } else {
        const ex = (Array.isArray(cart) ? cart : []).find(c => String(c.id) === String(msg.medicineId));
        if (ex) ex.signa = String(msg.signa || '');
      }
      pushCartToRemote(true);
      return;
    }

    if (false && type === 'meta') {
      applyMetaToPcDom(msg);
      if (typeof renderCart === 'function') renderCart();
      pushCartToRemote(true);
      return;
    }

    if (type === 'clear') {
      if (typeof clearCart === 'function') {
        clearCart();
      } else if (Array.isArray(cart)) {
        cart.length = 0;
        const dEl = document.getElementById('pos-discount-input'); if (dEl) dEl.value = 0;
        const cEl = document.getElementById('pos-cash-input'); if (cEl) cEl.value = 0;
        if (typeof renderCart === 'function') renderCart();
      }
      pushCartToRemote(true);
      if (typeof showToast === 'function') showToast('HP: keranjang dikosongkan.', 'info');
      return;
    }

    if (type === 'pay') {
      const executeRemotePay = async () => {
      const hasRemoteItems = Array.isArray(msg.items) && msg.items.length > 0;
      const savedPcCart = Array.isArray(cart) ? cart.slice() : [];
      const savedDom = {
        customerName: document.getElementById('pos-customer-name')?.value || '',
        customerPhone: document.getElementById('pos-customer-phone')?.value || '',
        paymentMethod: document.getElementById('pos-payment-method')?.value || 'Tunai',
        serviceStaff: document.getElementById('pos-service-staff')?.value || '',
        discount: document.getElementById('pos-discount-input')?.value || '0',
        cashReceived: document.getElementById('pos-cash-input')?.value || '0',
        rxEnabled: Boolean(document.getElementById('pos-rx-toggle')?.checked),
        rxDoctor: document.getElementById('pos-rx-doctor')?.value || '',
        rxPatient: document.getElementById('pos-rx-patient')?.value || '',
        rxAddress: document.getElementById('pos-rx-address')?.value || '',
        rxFee: document.getElementById('pos-rx-fee')?.value || '0'
      };
      if (hasRemoteItems) {
        cart.splice(0, cart.length, ...msg.items.map(it => Object.assign({}, it)));
      } else if (!Array.isArray(cart) || !cart.length) {
        if (msg.remoteReqId) {
          fetch('/api/remote/receipt-ready', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              status: 'failed',
              remoteReqId: String(msg.remoteReqId || ''),
              code: 'EMPTY_CART',
              error: 'Keranjang kosong.'
            })
          }).catch(() => {});
        }
        return;
      }
      applyMetaToPcDom({
        customerName: msg.customerName,
        customerPhone: msg.customerPhone,
        paymentMethod: msg.method,
        serviceStaff: msg.serviceStaff,
        discount: msg.discount,
        cashReceived: msg.paidAmount,
        rxEnabled: msg.rxEnabled,
        rxDoctor: msg.rxDoctor,
        rxPatient: msg.rxPatient,
        rxAddress: msg.rxAddress,
        rxFee: msg.rxFee
      });
      const notifyRemotePayFailed = (errMsg, errCode = 'CHECKOUT_FAILED') => {
        try {
          if (!msg.remoteReqId) return;
          fetch('/api/remote/receipt-ready', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              status: 'failed',
              remoteReqId: String(msg.remoteReqId || ''),
              code: String(errCode || 'CHECKOUT_FAILED'),
              error: String(errMsg || 'Transaksi ditolak komputer kasir.')
            })
          }).catch(() => {});
        } catch (e) {}
      };
      if (typeof confirmAndProcessCheckout === 'function') {
        let res = null;
        try {
          res = await confirmAndProcessCheckout({ suppressReceiptModal: true, source: 'remote', allowExpired: Boolean(msg.allowExpired) });
        } catch (checkoutErr) {
          res = { ok: false, code: 'CHECKOUT_ERROR', error: String(checkoutErr?.message || 'Gagal memproses transaksi di komputer.') };
        } finally {
          if (hasRemoteItems) {
            cart.splice(0, cart.length, ...savedPcCart);
            applyMetaToPcDom(savedDom);
            if (typeof renderCart === 'function') renderCart();
            if (typeof window.syncActiveMultiCartSlot === 'function') window.syncActiveMultiCartSlot();
          }
        }
        setTimeout(() => pushCartToRemote(true), 250);
        if (!res || !res.ok) {
          notifyRemotePayFailed(res?.error || 'Transaksi ditolak komputer kasir.', res?.code || 'CHECKOUT_FAILED');
        }
        if (res && res.ok) {
          if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
          const doneTrx = (st && Array.isArray(st.transactions)) ? st.transactions.find(t => t && String(t.id) === String(res.trxId)) : null;
          const srcItems = Array.isArray(doneTrx?.items) ? doneTrx.items : (Array.isArray(msg.items) ? msg.items : []);
          const rrItems = srcItems.map(it => {
            const iq = Number(it.qty) || 0;
            const ip = Number(it.sellPrice) || 0;
            const isub = (Number.isFinite(Number(it.subtotal)) && Number(it.subtotal) > 0) ? Number(it.subtotal) : (iq * ip);
            return {
              name: String(it.name || '-'),
              qty: iq,
              sellPrice: ip,
              subtotal: isub,
              signa: String(it.signa || ''),
              unitLabel: String(it.unitLabel || it.unit || '')
            };
          });
          const rrItemsSub = rrItems.reduce((acc, it) => acc + (Number(it.subtotal) || 0), 0);
          const rrSubtotal = (Number.isFinite(Number(doneTrx?.subtotal)) && Number(doneTrx.subtotal) > 0) ? Number(doneTrx.subtotal) : rrItemsSub;
          const rrRxFee = Number(doneTrx?.rxFee ?? doneTrx?.prescription?.rxFee ?? (msg.rxEnabled ? msg.rxFee : 0)) || 0;
          const rrDiscount = Number(doneTrx?.discount ?? msg.discount ?? 0) || 0;
          const rrTotal = Number(res.total ?? doneTrx?.total ?? Math.max(0, rrSubtotal + rrRxFee - rrDiscount)) || 0;
          const rrCash = Number(doneTrx?.cashReceived ?? doneTrx?.cashPaid ?? msg.paidAmount ?? rrTotal) || 0;
          const rrChange = Number(res.change ?? doneTrx?.change ?? doneTrx?.changeAmount ?? Math.max(0, rrCash - rrTotal)) || 0;
          const rrRxRaw = (doneTrx?.prescription && typeof doneTrx.prescription === 'object') ? doneTrx.prescription : null;
          const rrRx = (rrRxRaw && rrRxRaw.isPrescription) ? {
            isPrescription: true,
            rxNo: String(rrRxRaw.rxNo || doneTrx?.rxNo || ''),
            doctorName: String(rrRxRaw.doctorName || rrRxRaw.doctor || doneTrx?.doctorName || ''),
            patientName: String(rrRxRaw.patientName || doneTrx?.patientName || ''),
            patientAddress: String(rrRxRaw.patientAddress || doneTrx?.patientAddress || ''),
            signa: String(rrRxRaw.signa || doneTrx?.rxSigna || ''),
            rxFee: Number(rrRxRaw.rxFee ?? rrRxFee) || 0,
            rxStatus: String(rrRxRaw.rxStatus || doneTrx?.rxStatus || '')
          } : (msg.rxEnabled ? {
            isPrescription: true,
            rxNo: String(doneTrx?.rxNo || ''),
            doctorName: String(msg.rxDoctor || '-'),
            patientName: String(msg.rxPatient || msg.customerName || 'Umum'),
            patientAddress: String(msg.rxAddress || ''),
            signa: '',
            rxFee: rrRxFee,
            rxStatus: 'Ditebus'
          } : null);
          try {
            fetch('/api/remote/receipt-ready', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                remoteReqId: String(msg.remoteReqId || ''),
                trxId: String(res.trxId || ''),
                date: String(doneTrx?.date || ''),
                timestamp: String(doneTrx?.timestamp || ''),
                customer: String(doneTrx?.customer || msg.customerName || 'Umum'),
                customerPhone: String(doneTrx?.customerPhone || msg.customerPhone || ''),
                staffName: String(doneTrx?.staffName || doneTrx?.cashier || msg.serviceStaff || ''),
                paymentMethod: String(doneTrx?.paymentMethod || msg.method || 'Tunai'),
                subtotal: rrSubtotal,
                discount: rrDiscount,
                rxFee: rrRxFee,
                prescription: rrRx,
                total: rrTotal,
                cashReceived: rrCash,
                change: rrChange,
                items: rrItems
              })
            }).catch(() => {});
          } catch (e) {}
          const payCustName = String(msg.customerName || '').trim();
          const payCustPhone = String(msg.customerPhone || '').trim();
          const payTrxIdx = (st && Array.isArray(st.transactions) && res.trxId)
            ? st.transactions.findIndex(t => t && String(t.id) === String(res.trxId))
            : -1;
          let syncedTrx = doneTrx;
          if (payTrxIdx !== -1) {
            const curTx = st.transactions[payTrxIdx];
            const fixCust = (payCustName && payCustName.toLowerCase() !== 'umum' && (!curTx.customer || String(curTx.customer).trim().toLowerCase() === 'umum'));
            const fixPhone = (payCustPhone && !String(curTx.customerPhone || '').trim());
            if (fixCust || fixPhone) {
              syncedTrx = Object.assign({}, curTx, {
                ...(fixCust ? { customer: payCustName } : {}),
                ...(fixPhone ? { customerPhone: payCustPhone } : {})
              });
              st.transactions[payTrxIdx] = syncedTrx;
            }
          }
          const finalPayCust = (syncedTrx?.customer && String(syncedTrx.customer).trim().toLowerCase() !== 'umum')
            ? syncedTrx.customer
            : (payCustName || syncedTrx?.customer || '');
          const finalPayPhone = syncedTrx?.customerPhone || payCustPhone || '';
          const finalPayTrxId = res.trxId || syncedTrx?.id || '';
          const finalPayTotal = res.total ?? syncedTrx?.total ?? rrTotal ?? 0;
          const runPayCustomerSync = () => {
            syncRemoteCustomerToPc(finalPayCust, finalPayPhone, finalPayTrxId, finalPayTotal);
          };
          if (payTrxIdx !== -1 && syncedTrx !== doneTrx && typeof saveState === 'function') {
            Promise.resolve(saveState()).then(runPayCustomerSync).catch(runPayCustomerSync);
          } else {
            runPayCustomerSync();
          }
          if (typeof showToast === 'function') {
            const idTxt = res.trxId ? ` (${res.trxId})` : '';
            const totTxt = res.total ? ` — Rp ${Math.round(Number(res.total) || 0).toLocaleString('id-ID')}` : '';
            showToast(`🔔 Transaksi HP selesai${idTxt}${totTxt}`, 'success');
          }
        }
      } else if (typeof openPaymentConfirmationModal === 'function') {
        openPaymentConfirmationModal();
        if (typeof showToast === 'function') showToast('HP: silakan klik OK di modal bayar komputer.', 'info');
      }
      };
      if (st?.settings?.requireOpenShift) {
        const notifyShiftRejected = (errTxt) => {
          try {
            if (!msg.remoteReqId) return;
            fetch('/api/remote/receipt-ready', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                status: 'failed',
                remoteReqId: String(msg.remoteReqId || ''),
                code: 'SHIFT_REQUIRED',
                error: errTxt
              })
            }).catch(() => {});
          } catch (e) {}
        };
        fetch('/api/shifts', { cache: 'no-store' })
          .then(r => r.json())
          .then(d => {
            if (d && d.ok && d.active && String(d.active.status || '').toLowerCase() === 'open') {
              window.__activeEmployeeShift = d.active;
              window.__activeEmployeeShiftName = d.active.shift_name || '';
              executeRemotePay();
            } else {
              window.__activeEmployeeShift = null;
              window.__activeEmployeeShiftName = '';
              notifyShiftRejected('Wajib buka shift sedang aktif. Silakan buka shift terlebih dahulu di komputer kasir.');
              if (typeof window.showShiftRequiredModal === 'function') {
                window.showShiftRequiredModal('REMOTE');
              } else if (typeof showToast === 'function') {
                showToast('Transaksi HP ditolak: wajib buka shift terlebih dahulu.', 'error');
              }
              pushCartToRemote(true);
            }
          })
          .catch(() => {
            notifyShiftRejected('Gagal memverifikasi status shift di komputer kasir.');
            if (typeof window.showShiftRequiredModal === 'function') {
              window.showShiftRequiredModal('REMOTE');
            } else if (typeof showToast === 'function') {
              showToast('Transaksi HP ditolak: status shift belum terbuka.', 'error');
            }
            pushCartToRemote(true);
          });
        return;
      }
      executeRemotePay();
      return;
    }

    if (type === 'so' && msg.medicineId) {
      if (!st?.liveSoSession || st.liveSoSession.started !== true) {
        if (typeof showToast === 'function') {
          showToast('Input SO dari HP ditolak: sesi SO belum dimulai di komputer kasir.', 'error');
        }
        pushCartToRemote(true);
        return;
      }
      const ensureFn = (typeof window.ensureSoSessionInitialized === 'function')
        ? window.ensureSoSessionInitialized
        : (typeof ensureSoSessionInitialized === 'function' ? ensureSoSessionInitialized : null);
      if (ensureFn) ensureFn();

      const med = (Array.isArray(st?.medicines) ? st.medicines : []).find(m => String(m.id) === String(msg.medicineId));
      const rawPhys = Number(msg.physicalStock);
      if (med && Number.isFinite(rawPhys) && rawPhys >= 0) {
        const physStock = Math.max(0, Math.round(rawPhys * 10) / 10);
        const soDate = String(st.liveSoSession.date || todayISO()).slice(0, 10);
        const soNoteText = 'Input dari Remote HP';

        if (!st.liveSoSession.items || typeof st.liveSoSession.items !== 'object') {
          st.liveSoSession.items = {};
        }
        const prevEntry = st.liveSoSession.items[med.id] || {};
        if (prevEntry.adjusted === true) {
          if (typeof showToast === 'function') {
            showToast(`"${med.name}" sudah disesuaikan pada sesi lama dan tidak ditimpa otomatis.`, 'info');
          }
          pushCartToRemote(true);
          return;
        }

        let sysStock = null;
        try {
          const pastMapFn = (typeof window.getCachedPastDateStockMap === 'function')
            ? window.getCachedPastDateStockMap
            : (typeof getCachedPastDateStockMap === 'function' ? getCachedPastDateStockMap : null);
          const sysStockFn = (typeof window.getSoSystemStockForDate === 'function')
            ? window.getSoSystemStockForDate
            : (typeof getSoSystemStockForDate === 'function' ? getSoSystemStockForDate : null);
          if (sysStockFn) {
            const pMap = pastMapFn ? pastMapFn(soDate) : null;
            const computed = Number(sysStockFn(med, soDate, pMap));
            if (Number.isFinite(computed)) sysStock = Math.max(0, computed);
          }
        } catch (e) {}
        if (sysStock === null) sysStock = getEffectiveStockSafe(med);

        st.liveSoSession.items[med.id] = Object.assign({}, prevEntry, {
          medicineId: med.id,
          name: med.name || '',
          systemStock: sysStock,
          lastSystemStock: sysStock,
          lastAdjustedStock: sysStock,
          physicalStock: physStock,
          checked: true,
          userEdited: true,
          adjusted: false,
          notes: prevEntry.notes || soNoteText
        });

        const prevChecked = Array.isArray(soSessionState.checkedIds)
          ? soSessionState.checkedIds.filter(x => String(x?.medicineId || x) !== String(med.id))
          : [];
        prevChecked.unshift({
          medicineId: String(med.id),
          name: med.name || '',
          physicalStock: physStock,
          systemStock: sysStock,
          adjusted: false,
          at: new Date().toISOString()
        });
        soSessionState.checkedIds = prevChecked.slice(0, 500);

        if (typeof saveState === 'function') saveState();
        refreshPcViewsAfterRemoteSo();
        pushCartToRemote(true);
        if (typeof showToast === 'function') showToast(`SO (Draft) dari HP: ${med.name} → ${physStock}`, 'success');
      }
      return;
    }


    if (type === 'update_receipt_customer') {
      const trxId = String(msg.trxId || '').trim();
      const customer = String(msg.customer || '').trim();
      const customerPhone = String(msg.customerPhone || '').trim();
      if (!trxId) return;
      const idx = (st && Array.isArray(st.transactions))
        ? st.transactions.findIndex(t => t && String(t.id) === trxId)
        : -1;
      if (idx !== -1) {
        const updatedTrx = Object.assign({}, st.transactions[idx], {
          ...(customer ? { customer } : {}),
          ...(customerPhone ? { customerPhone } : {})
        });
        st.transactions[idx] = updatedTrx;
        const finishSync = () => {
          if (typeof renderHistory === 'function') { try { renderHistory(); } catch (e) {} }
          if (typeof pushCartToRemote === 'function') pushCartToRemote(true);
          syncRemoteCustomerToPc(
            updatedTrx.customer || customer,
            updatedTrx.customerPhone || customerPhone,
            updatedTrx.id || trxId,
            updatedTrx.total || 0
          );
          if (typeof showToast === 'function') {
            showToast(`Data pelanggan ${trxId} diperbarui & disinkronkan ke PC.`, 'success');
          }
        };
        if (typeof saveState === 'function') {
          Promise.resolve(saveState()).then(finishSync).catch(finishSync);
        } else {
          finishSync();
        }
      } else if (customer || customerPhone) {
        syncRemoteCustomerToPc(customer, customerPhone, trxId, 0);
        if (typeof showToast === 'function') {
          showToast(`Data pelanggan ${trxId} diperbarui & disinkronkan ke PC.`, 'success');
        }
      }
      return;
    }

    if (type === 'print_receipt') {
      const trxId = String(msg.trxId || '').trim();
      if (!trxId) return;
      const doPrintTrx = (trxObj) => {
        if (typeof printReceiptByTransactionId === 'function') {
          printReceiptByTransactionId(trxId, trxObj);
        } else if (typeof openReceiptModal === 'function') {
          openReceiptModal(trxId, trxObj);
          setTimeout(() => {
            try {
              if (typeof printReceiptModal === 'function') printReceiptModal();
              else window.print();
            } catch (e) {}
          }, 180);
        } else if (typeof showReceipt === 'function') {
          showReceipt(trxObj);
          setTimeout(() => { try { window.print(); } catch (e) {} }, 250);
        } else if (typeof window.print === 'function') {
          window.print();
        }
        if (typeof showToast === 'function') {
          showToast(`🖨️ Mencetak struk ${trxId} atas permintaan HP...`, 'success');
        }
      };
      const doneTrx = (st && Array.isArray(st.transactions))
        ? st.transactions.find(t => t && String(t.id) === trxId)
        : null;
      if (doneTrx) {
        doPrintTrx(doneTrx);
        return;
      }
      fetch('/api/remote/receipt-data?id=' + encodeURIComponent(trxId), { cache: 'no-store' })
        .then(r => r.json())
        .then(data => {
          if (data && data.ok && data.receipt) {
            doPrintTrx(data.receipt);
          } else if (typeof showToast === 'function') {
            showToast(`🖨️ Struk ${trxId} tidak ditemukan di PC.`, 'error');
          }
        })
        .catch(() => {
          if (typeof showToast === 'function') {
            showToast(`🖨️ Struk ${trxId} tidak ditemukan di PC.`, 'error');
          }
        });
      return;
    }


    if (type === 'commit_receiving' && msg.payload) {
      const p = msg.payload || {};
      const commitId = String(p.commitId || '').trim();
      if (commitId) {
        if (!window.__processedRemoteCommitIds) window.__processedRemoteCommitIds = new Set();
        if (window.__processedRemoteCommitIds.has(commitId)) return;
        window.__processedRemoteCommitIds.add(commitId);
        if (window.__processedRemoteCommitIds.size > 100) {
          const firstKey = window.__processedRemoteCommitIds.values().next().value;
          window.__processedRemoteCommitIds.delete(firstKey);
        }
      }
      if (!st?.settings?.remoteReceivingEnabled) {
        if (typeof showToast === 'function') {
          showToast('Penerimaan SP dari HP ditolak: sakelar dinonaktifkan di Pengaturan.', 'error');
        }
        return;
      }
      const spId = String(p.spId || '').trim();
      const invoiceNo = String(p.invoiceNo || '').trim();
      const date = String(p.date || todayISO()).trim().slice(0, 10) || todayISO();
      const sp = (Array.isArray(st.purchaseOrders) ? st.purchaseOrders : []).find(o => String(o.id) === spId);
      if (!sp || !invoiceNo || !Array.isArray(p.items) || !p.items.length) {
        if (typeof showToast === 'function') showToast('Data penerimaan dari HP tidak lengkap / SP tidak ditemukan.', 'error');
        return;
      }

      const supplier = String(p.supplier || sp.supplier || 'Umum').trim() || 'Umum';
      const remoteStaff = String(p.staff || p.staffName || '').trim()
        || (typeof getActiveSessionStaffName === 'function' ? getActiveSessionStaffName() : '')
        || (st?.settings?.apotekerName || 'Admin');
      const payStatusVal = String(p.paymentStatus || 'Lunas') === 'Tempo' ? 'Tempo' : 'Lunas';
      const rawDue = String(p.dueDate || '').trim().slice(0, 10);
      const dueDateVal = payStatusVal === 'Tempo'
        ? (rawDue || (typeof addDaysToIsoDate === 'function' ? addDaysToIsoDate(date, 30) : ''))
        : '';

      const snapMedicines = new Map((st.medicines || []).map(m => [m.id, { ...m, batches: Array.isArray(m.batches) ? m.batches.map(b => ({ ...b })) : m.batches }]));
      const snapMovLen = Array.isArray(st.stockMovements) ? st.stockMovements.length : 0;
      const snapPhLen = Array.isArray(st.priceHistory) ? st.priceHistory.length : 0;
      const snapSpItems = Array.isArray(sp.items) ? sp.items.map(i => ({ ...i })) : [];

      let totalQty = 0;
      let totalValue = 0;
      const receivedItems = [];

      try {
        p.items.forEach(row => {
          const rawQty = Math.max(0, parseInt(row.qtyToReceive, 10) || 0);
          if (rawQty <= 0) return;
          const rawBuyPrice = Math.max(0, Number(row.buyPrice) || 0);
          const discountPct = Math.round(Math.min(100, Math.max(0, Number(row.discountPct) || 0)) * 100) / 100;
          const batch = (typeof normalizeBatchCode === 'function') ? normalizeBatchCode(row.batch) : (String(row.batch || '').trim() || '-');
          const expiryIso = (typeof normalizeExpiryIso === 'function') ? normalizeExpiryIso(row.expiryDate) : String(row.expiryDate || '').trim();
          const expiryDate = expiryIso || '-';

          const med = (st.medicines || []).find(m => String(m.id) === String(row.medicineId));
          const spItemForUnit = (sp.items || []).find(i => String(i.medicineId) === String(row.medicineId));
          const factor = (typeof getEffectiveUnitFactorForSpItem === 'function')
            ? getEffectiveUnitFactorForSpItem(spItemForUnit, med)
            : ((typeof getMedUnitFactor === 'function') ? getMedUnitFactor(med) : Math.max(1, parseInt(row.unitConversion, 10) || 1));
          const isPurchaseUnit = (row.rcvUnitMode === 'purchase') && factor > 1;
          const qty = isPurchaseUnit ? rawQty * factor : rawQty;
          const grossBuyBase = isPurchaseUnit ? (rawBuyPrice / factor) : rawBuyPrice;
          const buyPrice = grossBuyBase * (1 - discountPct / 100);

          if (med) {
            // [v167] Tambahkan ke daftar batch SEBELUM menaikkan med.stock agar tidak tercipta batch hantu '-'
            if (typeof addMedicineBatchStock === 'function') {
              addMedicineBatchStock(med, qty, batch, expiryIso, buyPrice);
            }
            const _rStkRem = (typeof roundStockQty === 'function') ? roundStockQty : (v => Math.round((Number(v) || 0) * 10000) / 10000);
            med.stock = _rStkRem((Number(med.stock) || 0) + qty);
            if (grossBuyBase > 0) {
              const prevGrossBuy = (Number(med.grossBuyPrice) > 0) ? Number(med.grossBuyPrice) : (Number(med.buyPrice) || 0);
              const prevSell = Number(med.sellPrice) || 0;
              med.buyPrice = buyPrice;
              med.grossBuyPrice = grossBuyBase;
              if (med.priceMode !== 'manual' && typeof computeStandardSellPrice === 'function') {
                med.sellPrice = computeStandardSellPrice(grossBuyBase, med.category);
              }
              if (typeof recordSellPriceHistory === 'function') {
                recordSellPriceHistory(med, prevGrossBuy, grossBuyBase, prevSell, med.sellPrice, `Penerimaan PBF (${invoiceNo})`, remoteStaff);
              }
            }
            if (typeof logStockMovement === 'function') {
              logStockMovement(med.id, invoiceNo, 'Masuk', `Terima ${supplier} (Remote HP)`, qty, 0, med.stock, batch, expiryDate, { staffName: remoteStaff, supplier, date });
            }
          }

          if (spItemForUnit) {
            const spInPurchase = (typeof isSpItemOrderedInPurchaseUnit === 'function') ? isSpItemOrderedInPurchaseUnit(spItemForUnit, med) : (factor > 1);
            const receivedInSpUnit = spInPurchase
              ? (isPurchaseUnit ? rawQty : (factor > 1 ? +(qty / factor).toFixed(4) : qty))
              : qty;
            spItemForUnit.qtyReceived = (Number(spItemForUnit.qtyReceived) || 0) + receivedInSpUnit;
          }

          totalQty += qty;
          totalValue += qty * buyPrice;
          const sellUnitLabel = (typeof getMedSellUnitName === 'function') ? getMedSellUnitName(med) : (med?.unit || 'Strip');
          const purchaseUnitLabel = (typeof getMedPurchaseUnitName === 'function') ? getMedPurchaseUnitName(med) : (med?.purchaseUnit || 'Box');
          const rawSpUnitLabel = String(spItemForUnit?.unit || '').trim();
          const sourceUnitLabel = isPurchaseUnit
            ? ((rawSpUnitLabel && rawSpUnitLabel.toLowerCase() !== sellUnitLabel.toLowerCase()) ? rawSpUnitLabel : purchaseUnitLabel)
            : ((rawSpUnitLabel && rawSpUnitLabel.toLowerCase() !== purchaseUnitLabel.toLowerCase()) ? rawSpUnitLabel : sellUnitLabel);

          receivedItems.push({
            medicineId: row.medicineId,
            sku: row.sku || med?.sku || '',
            name: row.name || med?.name || 'Obat',
            sourceUnit: sourceUnitLabel,
            sourceQty: rawQty,
            unitConversion: factor,
            sellUnit: sellUnitLabel,
            rawBuyPrice,
            discountPct,
            qtyReceived: qty,
            buyPrice,
            batch,
            expiryDate
          });
        });

        if (totalQty <= 0) throw new Error('Total qty tidak valid');
      } catch (err) {
        st.medicines = (st.medicines || []).map(m => snapMedicines.get(m.id) || m);
        if (Array.isArray(st.stockMovements) && st.stockMovements.length > snapMovLen) {
          st.stockMovements.splice(snapMovLen);
        }
        if (Array.isArray(st.priceHistory) && st.priceHistory.length > snapPhLen) {
          st.priceHistory.splice(0, st.priceHistory.length - snapPhLen);
        }
        sp.items = snapSpItems;
        if (typeof showToast === 'function') showToast('Gagal memproses penerimaan dari Remote HP.', 'error');
        return;
      }

      const rcvPrefix = 'RCV-' + date.replace(/-/g, '') + '-';
      let maxRcvSeq = 0;
      (Array.isArray(st.receivings) ? st.receivings : []).forEach(r => {
        const idStr = String(r?.id || '').trim();
        if (idStr.startsWith(rcvPrefix)) {
          const num = parseInt(idStr.slice(rcvPrefix.length), 10);
          if (Number.isFinite(num) && num > maxRcvSeq) maxRcvSeq = num;
        }
      });
      const rcvId = `${rcvPrefix}${String(maxRcvSeq + 1).padStart(2, '0')}`;
      if (!Array.isArray(st.receivings)) st.receivings = [];
      st.receivings.unshift({
        id: rcvId,
        receiveNo: rcvId,
        timestamp: new Date().toISOString(),
        date,
        spId,
        poId: spId,
        spType: sp.spType || '',
        invoiceNo,
        supplier,
        staff: remoteStaff,
        paymentStatus: payStatusVal,
        paidAmount: payStatusVal === 'Lunas' ? Math.round(totalValue) : 0,
        paidDate: payStatusVal === 'Lunas' ? date : '',
        dueDate: dueDateVal,
        notes: 'Input via Remote HP (Scan Faktur)',
        invoicePhoto: String(p.invoicePhoto || '').trim(),
        totalQtyReceived: totalQty,
        totalPurchaseValue: totalValue,
        items: receivedItems
      });

      if (typeof syncPurchaseOrderFromReceivings === 'function') {
        syncPurchaseOrderFromReceivings(spId);
      } else {
        const allDone = (sp.items || []).every(i => (Number(i.qtyReceived) || 0) >= (Number(i.qtyOrdered) || 0));
        sp.status = allDone ? 'Selesai Diterima' : 'Diterima Sebagian';
      }

      try {
        if (typeof rcvActiveContextKey !== 'undefined' && rcvActiveContextKey === spId) {
          rcvActiveContextKey = null;
          rcvActiveRows = [];
        }
      } catch (_) {}

      (async () => {
        try {
          if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();
          if (typeof saveState === 'function') await saveState();
          if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
            await window.ApotekSQLite.syncNow();
          }
          if (window.ApotekSQLite && typeof window.ApotekSQLite.primeStateCache === 'function') {
            window.ApotekSQLite.primeStateCache(st);
          }
        } catch (_) {}
        if (typeof refreshAllViews === 'function') refreshAllViews();
        if (typeof updateNotifBadge === 'function') updateNotifBadge(true);
        if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
        if (typeof window.loadShiftsView === 'function') window.loadShiftsView();
        pushCartToRemote(true);
      })();

      if (typeof showToast === 'function') {
        const valTxt = (typeof formatRupiah === 'function') ? formatRupiah(totalValue) : ('Rp ' + Math.round(totalValue).toLocaleString('id-ID'));
        showToast(`📥 Penerimaan ${rcvId} (${invoiceNo} • ${valTxt}) tersimpan dari Remote HP!`, 'success');
      }
      return;
    }

    if (type === 'so_reset_marks') {
      soSessionState.checkedIds = [];
      if (st?.liveSoSession?.items && typeof st.liveSoSession.items === 'object') {
        Object.keys(st.liveSoSession.items).forEach(k => {
          const it = st.liveSoSession.items[k];
          if (it && !it.adjusted) {
            it.checked = false;
            it.userEdited = false;
          }
        });
        if (typeof saveState === 'function') saveState();
        if (typeof renderStockOpnameTable === 'function') renderStockOpnameTable();
      }
      pushCartToRemote(true);
      if (typeof showToast === 'function') showToast('HP: tanda draft SO direset.', 'info');
      return;
    }
  }

  function closePCStream() {
    if (esReconnectTimer) { clearTimeout(esReconnectTimer); esReconnectTimer = null; }
    if (es) { try { es.close(); } catch (e) {} es = null; }
  }

  function connectPCStream() {
    if (esUnloading) return;
    closePCStream();
    const curEs = new EventSource('/api/remote/events');
    es = curEs;
    curEs.onopen = () => {
      if (es !== curEs) return;
      esRetryDelay = 2000;
    };
    curEs.onmessage = (ev) => {
      if (es !== curEs) return;
      try {
        const msg = JSON.parse(ev.data || '{}');
        if (msg.source === 'remote') handleRemoteAction(msg);
      } catch (e) {}
    };
    curEs.onerror = () => {
      if (es !== curEs) return;
      try { curEs.close(); } catch (e) {}
      es = null;
      if (esUnloading || esReconnectTimer) return;
      const delay = esRetryDelay;
      esRetryDelay = Math.min(30000, Math.round(esRetryDelay * 1.8));
      esReconnectTimer = setTimeout(() => {
        esReconnectTimer = null;
        connectPCStream();
      }, delay);
    };
  }

  function _ensureRemoteHpModalEl() {
    let modal = document.getElementById('remote-hp-qr-modal');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'remote-hp-qr-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.68);display:none;align-items:center;justify-content:center;padding:16px;';
    modal.innerHTML = `
      <div style="width:100%;max-width:400px;max-height:92vh;overflow-y:auto;background:#ffffff;color:#0f172a;border-radius:20px;padding:18px 20px;box-shadow:0 20px 50px rgba(0,0,0,.35);text-align:center;font-family:system-ui,-apple-system,sans-serif;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
          <h3 style="margin:0;font-size:17px;font-weight:800;color:#15803d;">📱 Remote Kasir HP</h3>
          <button type="button" id="remote-hp-close-x" style="border:none;background:#e2e8f0;color:#334155;width:30px;height:30px;border-radius:999px;font-weight:800;cursor:pointer;">✕</button>
        </div>
        <p style="margin:0 0 12px;font-size:12px;color:#475569;">Scan QR Code di bawah dengan kamera HP (Wi-Fi yang sama), lalu masukkan PIN yang muncul di layar ini.</p>
        <div style="display:inline-flex;align-items:center;justify-content:center;padding:12px;background:#fff;border:2px solid #e2e8f0;border-radius:16px;margin-bottom:12px;">
          <img id="remote-hp-qr-img" alt="QR Code Remote HP" width="210" height="210" style="display:block;width:210px;height:210px;object-fit:contain;" />
        </div>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:8px;margin-bottom:10px;">
          <div style="font-size:10px;font-weight:800;color:#64748b;margin-bottom:6px;letter-spacing:.3px;">MODE KONEKSI REMOTE HP</div>
          <div id="remote-hp-mode-group" style="display:flex;gap:4px;">
            <button type="button" data-rmode="https_auto" style="flex:1;border:1px solid #cbd5e1;background:#fff;color:#334155;padding:6px 4px;border-radius:9px;font-size:11px;font-weight:700;cursor:pointer;">🔒 Otomatis</button>
            <button type="button" data-rmode="https_custom" style="flex:1;border:1px solid #cbd5e1;background:#fff;color:#334155;padding:6px 4px;border-radius:9px;font-size:11px;font-weight:700;cursor:pointer;">📄 Cert PEM</button>
            <button type="button" data-rmode="http" style="flex:1;border:1px solid #cbd5e1;background:#fff;color:#334155;padding:6px 4px;border-radius:9px;font-size:11px;font-weight:700;cursor:pointer;">HTTP Biasa</button>
          </div>
          <div id="remote-hp-ssl-note" style="font-size:10.5px;color:#475569;margin-top:6px;line-height:1.35;text-align:left;"></div>
          <div id="remote-hp-cert-actions" style="display:none;gap:6px;margin-top:6px;justify-content:flex-end;">
            <button type="button" id="remote-hp-reload-cert-btn" style="border:none;background:#e2e8f0;color:#1e293b;padding:4px 8px;border-radius:8px;font-size:10.5px;font-weight:700;cursor:pointer;">↻ Muat Ulang Cert</button>
            <a id="remote-hp-dl-cert-btn" href="/api/remote/download-cert" download style="display:inline-flex;align-items:center;text-decoration:none;border:none;background:#dcfce7;color:#166534;padding:4px 8px;border-radius:8px;font-size:10.5px;font-weight:700;cursor:pointer;">⬇ Unduh Cert Publik</a>
          </div>
        </div>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:10px;margin-bottom:10px;">
          <div id="remote-hp-url-label" style="font-size:11px;font-weight:700;color:#64748b;margin-bottom:2px;">ALAMAT REMOTE (TANPA PIN DI QR)</div>
          <div id="remote-hp-url-text" style="font-size:13px;font-weight:700;color:#0f172a;word-break:break-all;">-</div>
        </div>
        <div style="background:#f0fdf4;border:1.5px solid #86efac;border-radius:12px;padding:10px;margin-bottom:12px;">
          <div style="font-size:11px;font-weight:700;color:#15803d;margin-bottom:2px;">PIN MASUK (TETAP HINGGA DIACAK)</div>
          <div id="remote-hp-pin-text" style="font-size:32px;font-weight:900;letter-spacing:8px;color:#14532d;font-variant-numeric:tabular-nums;">----</div>
        </div>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:10px;margin-bottom:10px;text-align:left;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
            <span style="font-size:11px;font-weight:800;color:#334155;">PERANGKAT TERHUBUNG</span>
            <span id="remote-hp-clients-count" style="font-size:11px;font-weight:800;color:#15803d;">0 HP</span>
          </div>
          <div id="remote-hp-clients-list" style="display:grid;gap:6px;max-height:110px;overflow-y:auto;font-size:11px;color:#64748b;">
            <div>Belum ada HP yang terhubung.</div>
          </div>
          <div id="remote-hp-blocked-wrap" style="display:none;margin-top:8px;padding-top:8px;border-top:1px dashed #cbd5e1;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
              <span style="font-size:11px;font-weight:800;color:#b91c1c;">PERANGKAT DIBLOKIR</span>
              <span id="remote-hp-blocked-count" style="font-size:11px;font-weight:800;color:#b91c1c;">0 HP</span>
            </div>
            <div id="remote-hp-blocked-list" style="display:grid;gap:6px;max-height:96px;overflow-y:auto;font-size:11px;color:#64748b;"></div>
          </div>
        </div>
        <div style="display:flex;gap:8px;justify-content:center;">
          <button type="button" id="remote-hp-rotate-btn" style="flex:1;border:none;background:#16a34a;color:#fff;padding:10px 12px;border-radius:12px;font-size:13px;font-weight:800;cursor:pointer;">🔄 Acak PIN Baru</button>
          <button type="button" id="remote-hp-copy-btn" style="flex:1;border:none;background:#e2e8f0;color:#0f172a;padding:10px 12px;border-radius:12px;font-size:13px;font-weight:700;cursor:pointer;">📋 Salin URL</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    window.__refreshRemoteHpClients = async () => {
      const cntEl = document.getElementById('remote-hp-clients-count');
      const listEl = document.getElementById('remote-hp-clients-list');
      const blockedWrapEl = document.getElementById('remote-hp-blocked-wrap');
      const blockedCntEl = document.getElementById('remote-hp-blocked-count');
      const blockedListEl = document.getElementById('remote-hp-blocked-list');
      if (!cntEl || !listEl) return;
      try {
        const res = await fetch('/api/remote/clients', { cache: 'no-store' });
        const data = await res.json();
        if (!data || !data.ok) return;
        const arr = Array.isArray(data.clients) ? data.clients : [];
        const blockedArr = Array.isArray(data.blocked) ? data.blocked : [];
        cntEl.textContent = `${arr.length} HP`;
        if (!listEl.dataset.blockDelegated) {
          listEl.dataset.blockDelegated = '1';
          listEl.addEventListener('click', (ev) => {
            const btn = ev.target && ev.target.closest ? ev.target.closest('button[data-block-ip]') : null;
            if (!btn) return;
            const targetIp = btn.getAttribute('data-block-ip') || '';
            if (targetIp) window.__blockRemoteHpClient(targetIp);
          });
        }
        if (!arr.length) {
          listEl.innerHTML = '<div>Belum ada HP yang terhubung.</div>';
        } else {
          listEl.innerHTML = arr.map(c => {
            const ip = String(c.ip || '');
            const ua = String(c.userAgent || '').slice(0, 38) || 'Perangkat HP';
            const ago = c.lastSeenSec <= 5 ? 'baru saja' : `${Number(c.lastSeenSec) || 0}d lalu`;
            return `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:6px 8px;">
                <div style="min-width:0;">
                  <div style="font-weight:800;color:#0f172a;font-family:ui-monospace,monospace;">${escapeHtml(ip)}</div>
                  <div style="font-size:10px;color:#64748b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(ua)} • ${escapeHtml(ago)}</div>
                </div>
                <button type="button" data-block-ip="${escapeHtml(ip)}" style="flex-shrink:0;border:none;background:#fee2e2;color:#b91c1c;padding:4px 8px;border-radius:7px;font-size:11px;font-weight:800;cursor:pointer;">Blokir</button>
              </div>
            `;
          }).join('');
        }
        if (blockedWrapEl && blockedCntEl && blockedListEl) {
          if (!blockedListEl.dataset.unblockDelegated) {
            blockedListEl.dataset.unblockDelegated = '1';
            blockedListEl.addEventListener('click', (ev) => {
              const btn = ev.target && ev.target.closest ? ev.target.closest('button[data-unblock-ip]') : null;
              if (!btn) return;
              const targetIp = btn.getAttribute('data-unblock-ip') || '';
              if (targetIp) window.__unblockRemoteHpClient(targetIp);
            });
          }
          blockedCntEl.textContent = `${blockedArr.length} HP`;
          if (!blockedArr.length) {
            blockedWrapEl.style.display = 'none';
            blockedListEl.innerHTML = '';
          } else {
            blockedWrapEl.style.display = 'block';
            blockedListEl.innerHTML = blockedArr.map(ipRaw => {
              const ip = String(ipRaw || '');
              return `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:#fff5f5;border:1px solid #fecaca;border-radius:8px;padding:6px 8px;">
                  <div style="min-width:0;">
                    <div style="font-weight:800;color:#991b1b;font-family:ui-monospace,monospace;">${escapeHtml(ip)}</div>
                    <div style="font-size:10px;color:#b91c1c;">Diblokir</div>
                  </div>
                  <button type="button" data-unblock-ip="${escapeHtml(ip)}" style="flex-shrink:0;border:none;background:#dcfce7;color:#166534;padding:4px 8px;border-radius:7px;font-size:11px;font-weight:800;cursor:pointer;">Unblok</button>
                </div>
              `;
            }).join('');
          }
        }
      } catch (e) {}
    };
    window.__blockRemoteHpClient = async (ip) => {
      if (!ip) return;
      const doBlock = async () => {
        try {
          const resp = await fetch('/api/remote/clients/block', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ip, action: 'block' })
          });
          const data = await resp.json().catch(() => ({}));
          if (!resp.ok || !data.ok) {
            if (typeof showToast === 'function') showToast(data.error || 'Gagal memblokir perangkat.', 'error');
          } else {
            if (typeof showToast === 'function') showToast(`Perangkat ${ip} diblokir.`, 'info');
          }
          window.__refreshRemoteHpClients();
        } catch (e) {
          if (typeof showToast === 'function') showToast('Gagal terhubung ke server.', 'error');
        }
      };
      if (typeof window.requestConfirmAction === 'function') {
        window.requestConfirmAction(
          'Blokir Perangkat HP',
          `Blokir perangkat HP ${ip}? Perangkat ini tidak dapat mengakses Remote Kasir sampai blokir dibuka.`,
          doBlock,
          'danger'
        );
        return;
      }
      if (!confirm(`Blokir perangkat HP ${ip}?`)) return;
      await doBlock();
    };
    window.__unblockRemoteHpClient = async (ip) => {
      if (!ip) return;
      const doUnblock = async () => {
        try {
          const resp = await fetch('/api/remote/clients/block', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ip, action: 'unblock' })
          });
          const data = await resp.json().catch(() => ({}));
          if (!resp.ok || !data.ok) {
            if (typeof showToast === 'function') showToast(data.error || 'Gagal membuka blokir perangkat.', 'error');
          } else {
            if (typeof showToast === 'function') showToast(`Blokir perangkat ${ip} dibuka.`, 'success');
          }
          window.__refreshRemoteHpClients();
        } catch (e) {
          if (typeof showToast === 'function') showToast('Gagal terhubung ke server.', 'error');
        }
      };
      if (typeof window.requestConfirmAction === 'function') {
        window.requestConfirmAction(
          'Buka Blokir Perangkat HP',
          `Buka blokir perangkat HP ${ip}?`,
          doUnblock,
          'primary'
        );
        return;
      }
      if (!confirm(`Buka blokir perangkat HP ${ip}?`)) return;
      await doUnblock();
    };
    const _stopClientsPolling = () => {
      if (clientsPollTimer) { clearInterval(clientsPollTimer); clientsPollTimer = null; }
    };
    const _startClientsPolling = () => {
      _stopClientsPolling();
      clientsPollTimer = setInterval(() => {
        if (modal.style.display !== "none" && !modal.classList.contains("hidden")) {
          window.__refreshRemoteHpClients();
        } else {
          _stopClientsPolling();
        }
      }, 3000);
    };
    modal._startClientsPolling = _startClientsPolling;
    const closeFn = () => {
      modal.style.display = 'none';
      _stopClientsPolling();
    };
    modal.querySelector('#remote-hp-close-x').addEventListener('click', closeFn);
    modal.addEventListener('click', (ev) => { if (ev.target === modal) closeFn(); });
    modal.querySelector('#remote-hp-rotate-btn').addEventListener('click', async () => {
      try {
        const rr = await fetch('/api/remote/rotate-pin', { method: 'POST' });
        const rd = await rr.json();
        if (rd.ok) {
          document.getElementById('remote-hp-pin-text').textContent = rd.pin;
          if (typeof showToast === 'function') showToast('PIN Remote HP diacak: ' + rd.pin, 'success');
          if (typeof window.__refreshRemoteHpClients === 'function') window.__refreshRemoteHpClients();
        }
      } catch (e) {}
    });
    modal.querySelector('#remote-hp-copy-btn').addEventListener('click', () => {
      const u = document.getElementById('remote-hp-url-text').textContent || '';
      if (navigator.clipboard && u) {
        navigator.clipboard.writeText(u).then(() => {
          if (typeof showToast === 'function') showToast('URL Remote HP disalin.', 'info');
        }).catch(() => {});
      }
    });
    const applyRemoteInfoUi = (d) => {
      if (!d || !d.ok) return;
      document.getElementById('remote-hp-url-text').textContent = d.url || '-';
      if (d.pin) document.getElementById('remote-hp-pin-text').textContent = d.pin;
      const urlLbl = document.getElementById('remote-hp-url-label');
      if (urlLbl) {
        urlLbl.textContent = d.protocol === 'https'
          ? `ALAMAT REMOTE HTTPS (${d.httpsCertMode === 'custom' ? 'CERT KUSTOM' : 'AUTO SELF-SIGNED'})`
          : 'ALAMAT REMOTE HTTP (TANPA SSL)';
        urlLbl.style.color = d.protocol === 'https' ? '#15803d' : '#64748b';
      }
      const qrImg = document.getElementById('remote-hp-qr-img');
      if (d.qrDataUri) {
        qrImg.src = d.qrDataUri;
        qrImg.style.display = 'block';
      } else {
        qrImg.style.display = 'none';
      }
      const sel = d.selectedMode || 'https_auto';
      modal.querySelectorAll('#remote-hp-mode-group [data-rmode]').forEach((btn) => {
        const active = btn.dataset.rmode === sel;
        btn.style.background = active ? '#15803d' : '#ffffff';
        btn.style.color = active ? '#ffffff' : '#334155';
        btn.style.borderColor = active ? '#15803d' : '#cbd5e1';
      });
      const noteEl = document.getElementById('remote-hp-ssl-note');
      const actEl = document.getElementById('remote-hp-cert-actions');
      const dlBtn = document.getElementById('remote-hp-dl-cert-btn');
      if (noteEl) {
        if (sel === 'http') {
          noteEl.style.color = '#64748b';
          noteEl.textContent = 'Mode HTTP: tanpa peringatan sertifikat. Live Kamera HP butuh flags atau mode HTTPS.';
        } else if (d.httpsEnabled && d.httpsCertMode === 'custom') {
          noteEl.style.color = '#15803d';
          noteEl.textContent = 'Aktif: memakai remote_cert.pem & remote_key.pem. Live Kamera HP langsung jalan.';
        } else if (d.httpsEnabled && d.httpsCertMode === 'auto') {
          noteEl.style.color = sel === 'https_custom' ? '#b45309' : '#0f766e';
          noteEl.textContent = sel === 'https_custom'
            ? (d.httpsError || 'File remote_cert.pem / remote_key.pem belum ada; sementara pakai HTTPS otomatis.')
            : 'Aktif: HTTPS otomatis (self-signed). Di HP klik Lanjutan → Lanjutkan untuk Live Kamera.';
        } else {
          noteEl.style.color = '#b91c1c';
          noteEl.textContent = 'HTTPS belum aktif: ' + (d.httpsError || 'Gunakan HTTP Biasa / pasang cryptography.');
        }
      }
      if (actEl) {
        actEl.style.display = (sel === 'https_custom' || d.httpsEnabled) ? 'flex' : 'none';
      }
      if (dlBtn) {
        dlBtn.style.display = d.httpsEnabled ? 'inline-flex' : 'none';
      }
      modal._lastRemoteInfo = d;
    };
    modal._applyRemoteInfoUi = applyRemoteInfoUi;

    const switchMode = async (mode) => {
      try {
        const res = await fetch('/api/remote/https-mode', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode }),
        });
        const nd = await res.json();
        if (nd && nd.ok) {
          applyRemoteInfoUi(nd);
          if (typeof showToast === 'function') {
            showToast('Mode Remote HP: ' + (nd.protocol === 'https' ? `HTTPS (${nd.httpsCertMode})` : 'HTTP'), 'info');
          }
        }
      } catch (e) {}
    };
    modal.querySelectorAll('#remote-hp-mode-group [data-rmode]').forEach((btn) => {
      btn.addEventListener('click', () => switchMode(btn.dataset.rmode));
    });
    const reloadCertBtn = modal.querySelector('#remote-hp-reload-cert-btn');
    if (reloadCertBtn) {
      reloadCertBtn.addEventListener('click', () => {
        const curMode = (modal._lastRemoteInfo && modal._lastRemoteInfo.selectedMode) || 'https_custom';
        switchMode(curMode);
      });
    }
    return modal;
  }

  window.openRemoteHpModal = async function () {
    try {
      const r = await fetch('/api/remote/info', { cache: 'no-store' });
      const d = await r.json();
      if (!d.ok) { const msg = d.error || 'Gagal memuat info Remote HP.'; if (typeof showToast === 'function') return showToast(msg, 'error'); return alert(msg); }
      const modal = _ensureRemoteHpModalEl();
      modal._applyRemoteInfoUi(d);
      const syncSoBtnUi = () => {
        const stLbl = document.getElementById('remote-hp-so-status');
        if (!stLbl) return;
        const liveSo = getLiveState()?.liveSoSession;
        const liveStarted = Boolean(liveSo && liveSo.started === true);
        if (liveStarted) {
          const itemsObj = (liveSo.items && typeof liveSo.items === 'object') ? liveSo.items : {};
          const cnt = Object.values(itemsObj).filter(it => it && (it.checked || it.adjusted)).length;
          const dateRaw = String(liveSo.date || '').slice(0, 10);
          const dateDisp = (typeof formatDateDDMMYYYY === 'function' && dateRaw) ? formatDateDDMMYYYY(dateRaw) : dateRaw;
          stLbl.textContent = `Aktif${dateDisp ? ' • ' + dateDisp : ''} (${cnt} draft)`;
          stLbl.style.color = '#15803d';
        } else {
          stLbl.textContent = 'Belum Aktif';
          stLbl.style.color = '#b45309';
        }
      };
      syncSoBtnUi();
      const rBtnEl = modal.querySelector('#remote-hp-so-reset-btn');
      if (rBtnEl && !rBtnEl.dataset.bound) {
        rBtnEl.dataset.bound = '1';
        rBtnEl.addEventListener('click', () => {
          const liveSt = getLiveState();
          soSessionState.checkedIds = [];
          if (liveSt?.liveSoSession?.items && typeof liveSt.liveSoSession.items === 'object') {
            Object.keys(liveSt.liveSoSession.items).forEach(k => {
              const it = liveSt.liveSoSession.items[k];
              if (it && !it.adjusted) {
                it.checked = false;
                it.userEdited = false;
              }
            });
            if (typeof saveState === 'function') saveState();
            if (typeof renderStockOpnameTable === 'function') renderStockOpnameTable();
          }
          syncSoBtnUi();
          pushCartToRemote(true);
          if (typeof showToast === 'function') showToast('Tanda draft obat SO direset.', 'info');
        });
      }
      modal.style.display = 'flex';
      if (typeof window.__refreshRemoteHpClients === 'function') window.__refreshRemoteHpClients();
      if (typeof modal._startClientsPolling === 'function') modal._startClientsPolling();
    } catch (e) {
      if (typeof showToast === 'function') showToast('Tidak dapat terhubung ke server Remote HP.', 'error'); else alert('Tidak dapat terhubung ke server Remote HP.');
    }
  };

  window.forceSyncRemoteMedicines = function () {
    pushCartToRemote(true);
  };

  const _cleanupRemoteBridge = () => {
    esUnloading = true;
    closePCStream();
    if (clientsPollTimer) { clearInterval(clientsPollTimer); clientsPollTimer = null; }
    if (pushIntervalTimer) { clearInterval(pushIntervalTimer); pushIntervalTimer = null; }
  };
  window.addEventListener('pagehide', _cleanupRemoteBridge);
  window.addEventListener('beforeunload', _cleanupRemoteBridge);
  window.addEventListener('pageshow', () => {
    esUnloading = false;
    if (!es) connectPCStream();
    if (!pushIntervalTimer) pushIntervalTimer = setInterval(() => pushCartToRemote(false), 600);
  });

  document.addEventListener('DOMContentLoaded', () => {
    connectPCStream();
    pushCartToRemote(true);
    if (!pushIntervalTimer) pushIntervalTimer = setInterval(() => pushCartToRemote(false), 600);
  });
})();
