/* demo_bridge.js — Adapter statis GitHub Pages (tanpa server Python/SQLite) */
(function () {
  const DEMO_STORAGE_KEY = 'pos_apotek_kasirku_demo_db_v1';
  const DEMO_REMOTE_KEY = 'pos_apotek_kasirku_demo_remote_v1';
  const AUDIT_KEY = 'apotek_audit_log_v1';
  const DEMO_PIN = '1234';
  const COLLECTIONS = [
    'suppliers', 'categories', 'medicines', 'transactions',
    'purchaseOrders', 'receivings', 'stockOpnames',
    'stockMovements', 'returns', 'expenses'
  ];

  const isRemotePage = /(^|\/)remote\.html$/i.test(window.location.pathname || '');

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadDemoState() {
    try {
      const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && Array.isArray(parsed.medicines)) {
          return parsed;
        }
      }
    } catch (_) {}
    const seeded = window.createPosApotekDemoState();
    saveDemoState(seeded);
    return seeded;
  }

  function saveDemoState(st) {
    try {
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(st));
    } catch (_) {}
  }

  let demoState = loadDemoState();

  function loadRemoteCache() {
    try {
      const raw = window.localStorage.getItem(DEMO_REMOTE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (_) {}
    return {
      cart: [],
      medicines: null,
      meta: null,
      history: null,
      soSession: { active: false, sessionId: '', startedAt: '', date: '', checkedIds: [] }
    };
  }

  function saveRemoteCache(rc) {
    try {
      window.localStorage.setItem(DEMO_REMOTE_KEY, JSON.stringify(rc));
    } catch (_) {}
  }

  function buildFallbackRemoteMeta() {
    const today = new Date().toISOString().slice(0, 10);
    const txs = Array.isArray(demoState.transactions) ? demoState.transactions : [];
    const cats = (demoState.categories || [])
      .map((c) => (typeof c === 'string' ? c : String(c?.name || '')))
      .filter(Boolean);
    const staffOpts = [];
    if (demoState.settings?.apotekerName) staffOpts.push(String(demoState.settings.apotekerName));
    if (Array.isArray(demoState.settings?.ttkStaff)) {
      demoState.settings.ttkStaff.forEach((n) => {
        if (n && !staffOpts.includes(String(n))) staffOpts.push(String(n));
      });
    }
    if (!staffOpts.length) staffOpts.push('Petugas Apotek');
    return {
      storeName: String(demoState.settings?.storeName || 'Apotek Kasirku (DEMO)'),
      todayTxCount: txs.filter((t) => String(t?.date || '').slice(0, 10) === today).length,
      categories: Array.from(new Set(cats)),
      staffOptions: staffOpts,
      customerName: '',
      paymentMethod: 'Tunai',
      serviceStaff: staffOpts[0],
      discount: 0,
      cashReceived: 0,
      rxEnabled: false,
      rxDoctor: '',
      rxPatient: ''
    };
  }

  function buildFallbackRemoteHistory() {
    return (demoState.transactions || []).slice(0, 100).map((t) => ({
      id: String(t.id || ''),
      date: String(t.date || ''),
      customer: String(t.customer || 'Umum'),
      paymentMethod: String(t.paymentMethod || 'Tunai'),
      total: Number(t.total) || 0,
      items: (Array.isArray(t.items) ? t.items : []).map((it) => ({
        name: String(it.name || '-'),
        qty: Number(it.qty) || 0
      }))
    }));
  }

  function jsonResp(payload, status = 200) {
    return new Response(JSON.stringify(payload), {
      status,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  }

  function applyDelta(body) {
    if (!body || typeof body !== 'object') return;
    const isReset = Boolean(body.resetAll || body.replaceAll);
    if (isReset && body.state && typeof body.state === 'object') {
      demoState = clone(body.state);
      saveDemoState(demoState);
      return;
    }
    if (isReset) {
      COLLECTIONS.forEach((col) => { demoState[col] = []; });
    }
    const upserts = body.upserts || {};
    const deletes = body.deletes || {};
    for (const col of COLLECTIONS) {
      if (!Array.isArray(demoState[col])) demoState[col] = [];
      const delSet = new Set((deletes[col] || []).map(String));
      if (delSet.size > 0) {
        demoState[col] = demoState[col].filter((it) => !delSet.has(String(it?.id ?? '')));
      }
      const ups = Array.isArray(upserts[col]) ? upserts[col] : [];
      if (ups.length > 0) {
        const idxMap = new Map();
        demoState[col].forEach((it, i) => idxMap.set(String(it?.id ?? ''), i));
        ups.forEach((rawItem) => {
          if (!rawItem || typeof rawItem !== 'object') return;
          const id = String(rawItem.id ?? '');
          if (id && idxMap.has(id)) {
            demoState[col][idxMap.get(id)] = rawItem;
          } else {
            demoState[col].push(rawItem);
            if (id) idxMap.set(id, demoState[col].length - 1);
          }
        });
      }
    }
    if (body.meta && typeof body.meta === 'object') {
      const metaCopy = clone(body.meta);
      if (metaCopy.priceHistoryReset) {
        demoState.priceHistory = [];
      } else if (Array.isArray(metaCopy.priceHistoryDelta) && metaCopy.priceHistoryDelta.length > 0) {
        const existing = Array.isArray(demoState.priceHistory) ? demoState.priceHistory : [];
        const seen = new Set();
        const merged = [];
        for (const row of [...metaCopy.priceHistoryDelta, ...existing]) {
          if (!row || typeof row !== 'object') continue;
          const rid = String(row.id ?? '');
          if (rid && seen.has(rid)) continue;
          if (rid) seen.add(rid);
          merged.push(row);
        }
        demoState.priceHistory = merged;
      }
      delete metaCopy.priceHistoryDelta;
      delete metaCopy.priceHistoryReset;
      for (const [k, v] of Object.entries(metaCopy)) {
        if (!COLLECTIONS.includes(k)) demoState[k] = v;
      }
    }
    saveDemoState(demoState);
  }

  function computeDashboardKpi(todayIso) {
    const today = (todayIso || new Date().toISOString().slice(0, 10)).slice(0, 10);
    const monthPrefix = today.slice(0, 7);
    let omsetToday = 0;
    let todayTxCount = 0;
    let omsetMonth = 0;
    let hppMonth = 0;

    (demoState.transactions || []).forEach((tx) => {
      const d = String(tx.date || '').slice(0, 10);
      const tot = Number(tx.total) || 0;
      const hpp = Number(tx.hppTotal) || 0;
      if (d === today) {
        omsetToday += tot;
        todayTxCount += 1;
      }
      if (d.startsWith(monthPrefix)) {
        omsetMonth += tot;
        hppMonth += hpp;
      }
    });

    const medBuyMap = Object.fromEntries(
      (demoState.medicines || []).map((m) => [String(m.id || ''), Number(m.buyPrice) || 0])
    );

    (demoState.returns || []).forEach((r) => {
      const rType = String(r.type || r.returnType || 'Retur Penjualan');
      if (rType && rType !== 'Retur Penjualan') return;
      const d = String(r.date || '').slice(0, 10);
      const val = Number(r.value ?? r.total ?? 0);
      const qtyBase = (Number(r.qty) || 0) * (Number(r.unitConversion) || 1);
      const hppRet = qtyBase * (medBuyMap[String(r.medicineId || '')] || 0);
      if (d === today) omsetToday -= val;
      if (d.startsWith(monthPrefix)) {
        omsetMonth -= val;
        hppMonth -= hppRet;
      }
    });

    const expensesMonth = (demoState.expenses || [])
      .filter((e) => String(e.date || '').startsWith(monthPrefix))
      .reduce((acc, e) => acc + (Number(e.amount) || 0), 0);

    const soVarianceMonth = (demoState.stockOpnames || [])
      .filter((s) => String(s.date || '').startsWith(monthPrefix))
      .reduce((acc, s) => acc + (Number(s.valueImpact) || 0), 0);

    const labaMonth = omsetMonth - hppMonth;
    const pphFinalPct = Number(demoState.settings?.pphFinalPct) || 0;
    const pphFinalMonth = Math.max(0, omsetMonth * (pphFinalPct / 100));
    const pnlIncludeSoVariance = Boolean(demoState.settings?.pnlIncludeSoVariance);
    const labaBersihMonth = labaMonth - expensesMonth - pphFinalMonth + (pnlIncludeSoVariance ? soVarianceMonth : 0);

    return {
      ok: true,
      today,
      omsetToday,
      todayTxCount,
      omsetMonth,
      hppMonth,
      labaMonth,
      expensesMonth,
      soVarianceMonth,
      pphFinalPct,
      pphFinalMonth,
      pnlIncludeSoVariance,
      labaBersihMonth
    };
  }

  function queryMedicinesPage(params) {
    const q = (params.get('q') || '').trim().toLowerCase();
    const category = (params.get('category') || '').trim();
    const status = (params.get('status') || '').trim();
    const inStockOnly = params.get('inStockOnly') === '1';
    const limit = Math.max(1, parseInt(params.get('limit') || '50', 10));
    const offset = Math.max(0, parseInt(params.get('offset') || '0', 10));
    const today = new Date().toISOString().slice(0, 10);
    const in90 = new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10);

    const filtered = (demoState.medicines || []).filter((m) => {
      const stock = Number(m.stock) || 0;
      const minStock = Number(m.minStock) || 0;
      if (inStockOnly && stock <= 0) return false;
      if (category && category !== 'Semua' && m.category !== category) return false;
      if (q) {
        const hay = `${m.name || ''} ${m.sku || ''} ${m.batch || ''} ${m.category || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (status) {
        if (status === 'Habis' && stock > 0) return false;
        if (status === 'Menipis' && !(stock > 0 && stock <= minStock)) return false;
        if (status === 'Aman' && !(stock > minStock)) return false;
        if (status === 'Kadaluarsa' && !(m.expiryDate && m.expiryDate < today)) return false;
        if (status === 'Dekat ED' && !(m.expiryDate && m.expiryDate >= today && m.expiryDate <= in90)) return false;
      }
      return true;
    });

    return {
      ok: true,
      total: filtered.length,
      limit,
      offset,
      items: filtered.slice(offset, offset + limit)
    };
  }

  function queryHistoryPage(params) {
    const type = (params.get('type') || 'transactions').trim();
    const q = (params.get('q') || '').trim().toLowerCase();
    const medId = (params.get('medicineId') || '').trim();
    const dateFrom = (params.get('dateFrom') || '').trim();
    const dateTo = (params.get('dateTo') || '').trim();
    const limit = Math.max(1, parseInt(params.get('limit') || '100', 10));
    const offset = Math.max(0, parseInt(params.get('offset') || '0', 10));

    const src = Array.isArray(demoState[type]) ? demoState[type] : [];
    const filtered = src.filter((row) => {
      const d = String(row.date || '').slice(0, 10);
      if (dateFrom && d && d < dateFrom) return false;
      if (dateTo && d && d > dateTo) return false;
      if (medId && String(row.medicineId || '') !== medId) return false;
      if (q && !JSON.stringify(row).toLowerCase().includes(q)) return false;
      return true;
    });

    return {
      ok: true,
      total: filtered.length,
      limit,
      offset,
      items: filtered.slice(offset, offset + limit)
    };
  }

  function getDemoRemoteUrl() {
    try {
      return new URL('remote.html', window.location.href).href;
    } catch (_) {
      return 'remote.html';
    }
  }

  const bc = typeof BroadcastChannel !== 'undefined'
    ? new BroadcastChannel('pos_apotek_kasirku_demo_remote')
    : null;

  function checkRemotePin(init, parsedUrl) {
    let hdrPin = '';
    if (init && init.headers) {
      if (init.headers instanceof Headers) {
        hdrPin = init.headers.get('X-Remote-Pin') || '';
      } else if (typeof init.headers === 'object') {
        hdrPin = init.headers['X-Remote-Pin'] || init.headers['x-remote-pin'] || '';
      }
    }
    const qPin = parsedUrl.searchParams.get('pin') || '';
    const supplied = String(hdrPin || qPin || '').trim();
    return supplied === DEMO_PIN;
  }

  async function readBodyJson(init) {
    if (!init || !init.body) return {};
    try {
      if (typeof init.body === 'string') return JSON.parse(init.body);
      if (init.body instanceof Blob) return JSON.parse(await init.body.text());
    } catch (_) {}
    return {};
  }

  const origFetch = window.fetch.bind(window);
  window.fetch = async function (input, init) {
    const urlStr = typeof input === 'string' ? input : (input && input.url ? input.url : '');
    let parsedUrl;
    try {
      parsedUrl = new URL(urlStr, window.location.href);
    } catch (_) {
      return origFetch(input, init);
    }

    const path = parsedUrl.pathname;
    if (!path.startsWith('/api/')) {
      return origFetch(input, init);
    }

    const method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();

    // 1. Lisensi — langsung aktif dalam mode demo
    if (path === '/api/license/status' || path === '/api/license/verify-online') {
      return jsonResp({
        ok: true,
        activated: true,
        hwid: 'DEMO-GITHUB-PAGES',
        activationUrl: 'https://www.excelindonesia.net/p/aktivasi-pos-apotek-kasirku.html',
        email: 'demo@apotekkasirku.local',
        licensedTo: 'Mode Demo GitHub Pages',
        activatedAt: new Date().toISOString(),
        onlineChecked: false,
        revoked: false
      });
    }

    // 2. State & Delta (localStorage)
    if (path === '/api/state' && method === 'GET') {
      demoState = loadDemoState();
      return jsonResp({ ok: true, exists: true, state: clone(demoState) });
    }
    if (path === '/api/state' && method === 'POST') {
      const body = await readBodyJson(init);
      demoState = clone(body.state || body);
      saveDemoState(demoState);
      return jsonResp({ ok: true });
    }
    if (path === '/api/state/summary') {
      return jsonResp({
        ok: true,
        exists: true,
        stats: { totalRows: (demoState.medicines || []).length + (demoState.transactions || []).length },
        theme: demoState.theme || 'light',
        settings: demoState.settings || {}
      });
    }
    if (path === '/api/delta') {
      const body = await readBodyJson(init);
      applyDelta(body);
      return jsonResp({ ok: true, syncedAt: new Date().toISOString() });
    }

    // 3. Pagination & Dashboard KPI
    if (path === '/api/dashboard/kpi') {
      return jsonResp(computeDashboardKpi(parsedUrl.searchParams.get('today')));
    }
    if (path === '/api/medicines/page') {
      return jsonResp(queryMedicinesPage(parsedUrl.searchParams));
    }
    if (path === '/api/history/page') {
      return jsonResp(queryHistoryPage(parsedUrl.searchParams));
    }

    // 4. Ekspor PDF
    if (path === '/api/export-pdf') {
      return jsonResp({ ok: false, error: 'Mode Demo: menggunakan cetak / Simpan sebagai PDF bawaan browser.' }, 503);
    }
    if (path === '/api/export-recap-pdf') {
      return jsonResp({ ok: false, error: 'Mode Demo GitHub: untuk ekspor PDF rekapan gunakan tombol Cetak (Ctrl+P) di browser.' }, 503);
    }

    // 5. Fitur khusus Desktop Python (Excel native, backup .db, dialog folder)
    if (
      path === '/api/export-audit-log-excel' ||
      path === '/api/export-pnl-excel' ||
      path === '/api/export-recap-excel' ||
      path === '/api/export-file' ||
      path === '/api/import-template-xlsx' ||
      path === '/api/parse-import-xlsx'
    ) {
      return jsonResp({ ok: false, error: 'Mode Demo GitHub: ekspor/impor file Excel (.xlsx) native hanya aktif di aplikasi Desktop PC.' }, 503);
    }
    if (path === '/api/auto-backup/status') {
      return jsonResp({
        ok: true,
        enabled: false,
        keep: 14,
        backupDir: 'Browser LocalStorage (Mode Demo)',
        lastBackupAt: '',
        files: []
      });
    }
    if (path === '/api/auto-backup/config' || path === '/api/db/vacuum') {
      return jsonResp({ ok: true, message: 'Mode Demo menggunakan penyimpanan lokal browser.' });
    }
    if (path === '/api/clipboard') {
      return jsonResp({ ok: false, error: 'Gunakan Ctrl+C / Ctrl+V di browser.' }, 503);
    }
    if (
      path === '/api/open-backup-folder' ||
      path === '/api/pick-folder' ||
      path === '/api/fullscreen' ||
      path === '/api/exit-app' ||
      path === '/api/backup/db' ||
      path === '/api/restore/db'
    ) {
      return jsonResp({ ok: false, error: 'Fitur ini hanya tersedia di aplikasi Desktop PC.' }, 503);
    }

    // 6. Remote HP simulasi lintas tab (localStorage + BroadcastChannel)
    if (path === '/api/remote/info') {
      return jsonResp({
        ok: true,
        url: getDemoRemoteUrl(),
        pin: DEMO_PIN,
        lanIp: 'DEMO-TAB',
        port: '',
        qrDataUri: ''
      });
    }
    if (path === '/api/remote/rotate-pin') {
      return jsonResp({ ok: true, pin: DEMO_PIN });
    }
    if (path === '/api/remote/sync-cart') {
      const body = await readBodyJson(init);
      const rc = loadRemoteCache();
      if (Array.isArray(body.cart)) rc.cart = body.cart;
      if (Array.isArray(body.medicines)) rc.medicines = body.medicines;
      if (body.meta && typeof body.meta === 'object') rc.meta = body.meta;
      if (Array.isArray(body.history)) rc.history = body.history;
      if (body.soSession && typeof body.soSession === 'object') rc.soSession = body.soSession;
      saveRemoteCache(rc);
      if (bc) bc.postMessage(Object.assign({ type: 'sync' }, body));
      return jsonResp({ ok: true });
    }

    if (
      path === '/api/remote/status' ||
      path === '/api/remote/cart' ||
      path === '/api/remote/medicines' ||
      path === '/api/remote/meta' ||
      path === '/api/remote/history' ||
      path === '/api/remote/action'
    ) {
      if (!checkRemotePin(init, parsedUrl)) {
        return jsonResp({ ok: false, error: 'PIN salah. Gunakan PIN demo: 1234' }, 401);
      }
      demoState = loadDemoState();
      const rc = loadRemoteCache();
      if (path === '/api/remote/status') {
        return jsonResp({ ok: true, pinOk: true });
      }
      if (path === '/api/remote/cart') {
        return jsonResp({ ok: true, cart: Array.isArray(rc.cart) ? rc.cart : [] });
      }
      if (path === '/api/remote/medicines') {
        const meds = Array.isArray(rc.medicines) && rc.medicines.length ? rc.medicines : (demoState.medicines || []);
        return jsonResp({ ok: true, medicines: meds });
      }
      if (path === '/api/remote/meta') {
        return jsonResp({
          ok: true,
          meta: rc.meta && typeof rc.meta === 'object' ? rc.meta : buildFallbackRemoteMeta(),
          soSession: rc.soSession || { active: false, sessionId: '', startedAt: '', date: '', checkedIds: [] }
        });
      }
      if (path === '/api/remote/history') {
        const hist = Array.isArray(rc.history) ? rc.history : buildFallbackRemoteHistory();
        return jsonResp({ ok: true, history: hist });
      }
      if (path === '/api/remote/action') {
        const body = await readBodyJson(init);
        if (bc) bc.postMessage(Object.assign({}, body, { source: 'remote' }));
        return jsonResp({ ok: true, cart: Array.isArray(rc.cart) ? rc.cart : [] });
      }
    }

    // 7. PIN / OTP fallback demo
    if (path.startsWith('/api/pin/') || path.startsWith('/api/license/')) {
      return jsonResp({ ok: false, error: 'Tidak aktif di Mode Demo GitHub Pages.' }, 503);
    }

    return jsonResp({ ok: false, error: 'Endpoint demo tidak tersedia: ' + path }, 503);
  };

  // Intercept sendBeacon untuk /api/delta agar tidak memicu POST 405 di GitHub Pages
  if (navigator.sendBeacon) {
    const origBeacon = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = function (url, data) {
      if (String(url || '').includes('/api/delta')) {
        try {
          if (data instanceof Blob) {
            data.text().then((txt) => applyDelta(JSON.parse(txt))).catch(() => {});
          } else if (typeof data === 'string') {
            applyDelta(JSON.parse(data));
          }
        } catch (_) {}
        return true;
      }
      return origBeacon(url, data);
    };
  }

  // Mock EventSource agar /api/remote/events tidak menghasilkan error 404 di DevTools
  const OrigEventSource = window.EventSource;
  window.EventSource = function DemoEventSource(url) {
    if (!String(url || '').includes('/api/remote/events')) {
      return new OrigEventSource(url);
    }
    const listeners = {};
    const self = {
      readyState: 1,
      onopen: null,
      onmessage: null,
      onerror: null,
      addEventListener(type, fn) {
        (listeners[type] = listeners[type] || []).push(fn);
      },
      removeEventListener(type, fn) {
        if (!listeners[type]) return;
        listeners[type] = listeners[type].filter((f) => f !== fn);
      },
      close() {
        self.readyState = 2;
      }
    };
    const dispatchMsg = (dataObj) => {
      if (self.readyState === 2) return;
      const msgEvent = { data: JSON.stringify(dataObj || {}) };
      if (typeof self.onmessage === 'function') self.onmessage(msgEvent);
      (listeners.message || []).forEach((fn) => fn(msgEvent));
    };
    if (bc) {
      const handler = (ev) => dispatchMsg(ev.data || {});
      bc.addEventListener('message', handler);
      const origClose = self.close;
      self.close = () => {
        origClose();
        bc.removeEventListener('message', handler);
      };
    }
    setTimeout(() => {
      if (self.readyState === 2) return;
      if (typeof self.onopen === 'function') self.onopen({ type: 'open' });
      const rc = loadRemoteCache();
      dispatchMsg({
        type: 'sync',
        cart: Array.isArray(rc.cart) ? rc.cart : [],
        medicines: Array.isArray(rc.medicines) && rc.medicines.length ? rc.medicines : (demoState.medicines || []),
        meta: rc.meta && typeof rc.meta === 'object' ? rc.meta : buildFallbackRemoteMeta(),
        history: Array.isArray(rc.history) ? rc.history : buildFallbackRemoteHistory(),
        soSession: rc.soSession || { active: false, sessionId: '', startedAt: '', date: '', checkedIds: [] }
      });
    }, 50);
    return self;
  };

  window.demoResetData = function () {
    if (!window.confirm('Reset seluruh data simulasi demo ke kondisi awal?')) return;
    window.localStorage.removeItem(DEMO_STORAGE_KEY);
    window.localStorage.removeItem(DEMO_REMOTE_KEY);
    window.localStorage.removeItem(AUDIT_KEY);
    window.location.reload();
  };

  // Tampilkan bilah mode demo hanya di halaman utama (tidak menutupi bottom nav remote.html)
  if (!isRemotePage) {
    document.addEventListener('DOMContentLoaded', () => {
      const bar = document.createElement('div');
      bar.className = 'no-print fixed bottom-3 left-3 z-[9000] flex flex-wrap items-center gap-2 rounded-xl bg-slate-900/95 text-white px-3 py-2 text-[11px] shadow-xl border border-slate-700';
      bar.innerHTML =
        '<span class="inline-flex items-center gap-1.5 font-bold text-emerald-400">● MODE DEMO GITHUB</span>' +
        '<span class="text-slate-300 hidden sm:inline">Data tersimpan lokal di browser</span>' +
        '<a href="remote.html" target="_blank" rel="noopener" class="px-2 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 font-semibold transition">Simulasi HP</a>' +
        '<button type="button" onclick="window.demoResetData()" class="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 font-semibold transition">Reset Data</button>';
      document.body.appendChild(bar);
    });
  }
})();
