/* ==========================================================================
 * REKAP DAN LAPORAN APOTEK — 4 Kategori, 15 Sub-Menu (Server-Side SQLite Engine)
 * ========================================================================== */
(function () {
  'use strict';

  const RV2_CATEGORIES = [
    {
      id: 'penjualan',
      label: 'Penjualan',
      tabs: [
        { id: 'nota', label: 'Per Nota', defaultPreset: 'today' },
        { id: 'item', label: 'Per Item', defaultPreset: 'today' },
        { id: 'resep', label: 'Resep & Racikan', defaultPreset: 'this_month' },
        { id: 'retur_batal', label: 'Retur & Batal', defaultPreset: 'this_month' }
      ]
    },
    {
      id: 'pembelian',
      label: 'Pembelian',
      tabs: [
        { id: 'sp', label: 'Surat Pesanan', defaultPreset: 'this_month' },
        { id: 'penerimaan', label: 'Penerimaan', defaultPreset: 'this_month' },
        { id: 'rekap_pbf_pajak', label: 'Rekap PBF & Pajak', defaultPreset: 'this_month' },
        { id: 'retur_pbf', label: 'Retur PBF', defaultPreset: 'this_month' }
      ]
    },
    {
      id: 'stok',
      label: 'Stok',
      tabs: [
        { id: 'kartu_stok', label: 'Kartu Stok', defaultPreset: 'today' },
        { id: 'rekap_stok', label: 'Pergerakan Stok', defaultPreset: 'this_month' },
        { id: 'batch_fefo', label: 'Batch & FEFO', defaultPreset: 'all', noDate: true },
        { id: 'berita_acara_so', label: 'Berita Acara SO', defaultPreset: 'this_month' },
        { id: 'pemusnahan', label: 'Pemusnahan', defaultPreset: 'this_month' }
      ]
    },
    {
      id: 'keuangan',
      label: 'Keuangan & Audit',
      tabs: [
        { id: 'hutang_pbf', label: 'Hutang PBF', defaultPreset: 'all' },
        { id: 'piutang', label: 'Piutang', defaultPreset: 'all' },
        { id: 'kas', label: 'Kas Masuk/Keluar', defaultPreset: 'today' },
        { id: 'rekap_shift', label: 'Rekap Shift', defaultPreset: 'this_month' },
        { id: 'laba_bersih', label: 'Laba/Rugi Bersih', defaultPreset: 'this_month', noSearch: true },
        { id: 'neraca', label: 'Neraca Keuangan', defaultPreset: 'this_month', noSearch: true },
        { id: 'audit_log', label: 'Audit Log', defaultPreset: 'this_month' }
      ]
    }
  ];

  const RV2_TAB_MAP = {};
  const RV2_TAB_TO_CAT = {};
  RV2_CATEGORIES.forEach(c => {
    c.tabs.forEach(t => {
      RV2_TAB_MAP[t.id] = t;
      RV2_TAB_TO_CAT[t.id] = c.id;
    });
  });

  const RV2_ALIASES = {
    so: 'berita_acara_so',
    stock: 'batch_fefo',
    fefo_ed: 'batch_fefo',
    receiving_pbf: 'penerimaan',
    returns_rep: 'retur_batal',
    prescriptions_rep: 'resep',
    finance: 'kas',
    daily: 'nota',
    monthly: 'nota',
    yearly: 'nota'
  };

  const rv2State = {
    category: 'penjualan',
    tab: 'nota',
    notaMode: 'nota',
    limit: 50,
    offset: 0,
    total: 0,
    preset: 'today',
    dateFrom: '',
    dateTo: '',
    filters: {},
    options: null,
    optionsLoading: false,
    optionsPromise: null,
    optionsSeq: 0,
    latestDataDate: '',
    lastRows: [],
    lastHeaders: [],
    reqSeq: 0,
    searchTimer: null,
    activeApRow: null,
    activeArRow: null,
    initializedTabs: {}
  };

  function rv2Esc(val) {
    if (typeof escapeHtml === 'function') return escapeHtml(String(val == null ? '' : val));
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function rv2Rp(n) {
    const num = Number(n || 0);
    if (typeof formatRupiah === 'function') return formatRupiah(num);
    const neg = num < 0;
    const s = Math.round(Math.abs(num)).toLocaleString('id-ID');
    return neg ? `-Rp ${s}` : `Rp ${s}`;
  }

  function rv2Int(n) {
    const num = Number(n || 0);
    if (!Number.isFinite(num)) return String(n == null ? '-' : n);
    const r = Math.round(num * 10) / 10;
    if (Math.abs(r - Math.round(r)) < 1e-9) return Math.round(r).toLocaleString('id-ID');
    return r.toLocaleString('id-ID', { maximumFractionDigits: 1 });
  }

  function rv2IsoToday() {
    if (typeof getTodayISO === 'function') return getTodayISO();
    const d = new Date();
    const p = x => String(x).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  function rv2ShiftIso(iso, deltaDays) {
    const parts = String(iso || rv2IsoToday()).slice(0, 10).split('-').map(Number);
    const dt = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
    dt.setDate(dt.getDate() + deltaDays);
    const p = x => String(x).padStart(2, '0');
    return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}`;
  }

  function rv2IsoToDdmm(iso) {
    const s = String(iso || '').slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}`;
    return '';
  }

  function rv2MonthBounds(isoRef) {
    const ref = String(isoRef || rv2IsoToday()).slice(0, 10);
    const y = Number(ref.slice(0, 4));
    const m = Number(ref.slice(5, 7));
    const p = x => String(x).padStart(2, '0');
    const lastDay = new Date(y, m, 0).getDate();
    return { from: `${y}-${p(m)}-01`, to: `${y}-${p(m)}-${p(lastDay)}` };
  }

  function rv2ApplyPresetRange(preset, refDateIso) {
    const today = refDateIso || rv2IsoToday();
    if (preset === 'today') return { from: today, to: today };
    if (preset === '7d') return { from: rv2ShiftIso(today, -6), to: today };
    if (preset === '30d') return { from: rv2ShiftIso(today, -29), to: today };
    if (preset === 'this_month') {
      if (refDateIso) return rv2MonthBounds(refDateIso);
      return { from: `${today.slice(0, 7)}-01`, to: today };
    }
    return { from: '', to: '' };
  }

  function rv2SyncDateInputs() {
    const fromEl = document.getElementById('rep-date-from');
    const fromDisp = document.getElementById('rep-date-from-display');
    const toEl = document.getElementById('rep-date-to');
    const toDisp = document.getElementById('rep-date-to-display');
    if (fromEl) fromEl.value = rv2State.dateFrom || '';
    if (fromDisp) fromDisp.value = rv2IsoToDdmm(rv2State.dateFrom);
    if (toEl) toEl.value = rv2State.dateTo || '';
    if (toDisp) toDisp.value = rv2IsoToDdmm(rv2State.dateTo);
    document.querySelectorAll('.rv2-preset-btn').forEach(btn => {
      const active = btn.getAttribute('data-rv2-preset') === rv2State.preset;
      btn.className = `rv2-preset-btn px-2.5 py-1 rounded-lg text-[11px] font-semibold transition border ${
        active
          ? 'bg-brand-600 text-white border-brand-600'
          : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
      }`;
    });
  }

  function rv2BadgeClass(raw) {
    const s = String(raw || '').toLowerCase();
    if (['selesai', 'lunas', 'ditebus', 'cocok', 'masuk', 'aman', 'info', 'aktif', 'selesai diterima'].some(k => s === k)) {
      return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300';
    }
    if (['batal', 'void', 'dibatalkan', 'ed', 'belum lunas', 'keluar', 'kurang', 'kritis', 'recall', 'rusak'].some(k => s.includes(k))) {
      return 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300';
    }
    if (['tempo', 'sebagian', 'menunggu', 'draft', 'retur', '<3', '3–6', '3-6', 'lebih', 'peringatan', 'tumpah', 'oot', 'prekursor', 'psiko', 'narko', 'resep'].some(k => s.includes(k))) {
      return 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300';
    }
    return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
  }

  function rv2CardToneClass(tone) {
    if (tone === 'brand') return 'text-brand-600 dark:text-brand-400';
    if (tone === 'emerald') return 'text-emerald-600 dark:text-emerald-400';
    if (tone === 'rose') return 'text-rose-600 dark:text-rose-400';
    if (tone === 'amber') return 'text-amber-600 dark:text-amber-400';
    return 'text-slate-900 dark:text-white';
  }

  async function rv2LoadOptions(force) {
    if (rv2State.options && !force) return rv2State.options;
    if (rv2State.optionsPromise && !force) return rv2State.optionsPromise;
    const seq = (rv2State.optionsSeq = (rv2State.optionsSeq || 0) + 1);
    rv2State.optionsLoading = true;
    const p = (async () => {
      try {
        const resp = await fetch('/api/reports/options', { cache: 'no-store' });
        if (resp.ok) {
          const data = await resp.json();
          if (data && data.ok && seq === rv2State.optionsSeq) {
            rv2State.options = data;
            rv2State.latestDataDate = data.latestDataDate || rv2State.latestDataDate;
          }
        }
      } catch (_) {
        // Abaikan jika server sedang sibuk
      } finally {
        if (seq === rv2State.optionsSeq) {
          rv2State.optionsLoading = false;
          rv2State.optionsPromise = null;
        }
      }
      return rv2State.options;
    })();
    rv2State.optionsPromise = p;
    return p;
  }

  function rv2ApplyStockSyncResponse(data) {
    let applied = false;
    const stObj = (typeof state === 'object' && state) ? state : window.state;
    if (stObj && data) {
      if (Array.isArray(data.updated_medicines) && data.updated_medicines.length) {
        if (!Array.isArray(stObj.medicines)) stObj.medicines = [];
        const byId = new Map(stObj.medicines.map((m, idx) => [String(m?.id || ''), idx]));
        data.updated_medicines.forEach(um => {
          if (!um || um.id === undefined || um.id === null) return;
          const key = String(um.id);
          if (byId.has(key)) {
            const idx = byId.get(key);
            stObj.medicines[idx] = { ...stObj.medicines[idx], ...um };
          } else {
            stObj.medicines.push(um);
            byId.set(key, stObj.medicines.length - 1);
          }
        });
        applied = true;
      }
      if (data.deleted_ref_no && Array.isArray(stObj.stockMovements)) {
        const refKey = String(data.deleted_ref_no);
        const beforeLen = stObj.stockMovements.length;
        stObj.stockMovements = stObj.stockMovements.filter(mv => String(mv?.ref || mv?.refNo || '') !== refKey);
        if (stObj.stockMovements.length !== beforeLen) applied = true;
      }
      if (Array.isArray(data.created_movements) && data.created_movements.length) {
        if (!Array.isArray(stObj.stockMovements)) stObj.stockMovements = [];
        const seenIds = new Set(stObj.stockMovements.map(mv => String(mv?.id || '')));
        data.created_movements.forEach(mv => {
          if (!mv || !mv.id) return;
          const mid = String(mv.id);
          if (!seenIds.has(mid)) {
            stObj.stockMovements.push(mv);
            seenIds.add(mid);
          }
        });
        applied = true;
      }
      if (data.destruction_record && data.destruction_record.id) {
        if (!Array.isArray(stObj.stockDestructions)) stObj.stockDestructions = [];
        const dId = String(data.destruction_record.id);
        const dIdx = stObj.stockDestructions.findIndex(x => String(x?.id || '') === dId);
        if (dIdx >= 0) stObj.stockDestructions[dIdx] = data.destruction_record;
        else stObj.stockDestructions.unshift(data.destruction_record);
        applied = true;
      }
      if (data.deleted_destruction_id && Array.isArray(stObj.stockDestructions)) {
        const delId = String(data.deleted_destruction_id);
        const bLen = stObj.stockDestructions.length;
        stObj.stockDestructions = stObj.stockDestructions.filter(x => String(x?.id || '') !== delId);
        if (stObj.stockDestructions.length !== bLen) applied = true;
      }
    }
    if (applied) {
      if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();
      if (window.ApotekSQLite && typeof window.ApotekSQLite.primeStateCache === 'function') {
        window.ApotekSQLite.primeStateCache(stObj);
      }
      if (typeof refreshAllViews === 'function') refreshAllViews(false);
      if (typeof renderDashboard === 'function') renderDashboard();
      if (typeof updateNotifBadge === 'function') updateNotifBadge(true);
      if (typeof window.loadShiftsView === 'function') window.loadShiftsView();
      if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
    }
    return applied;
  }

  function rv2OptHtml(list, placeholder, current) {
    const cur = String(current || '');
    const opts = [`<option value="">${rv2Esc(placeholder)}</option>`];
    (list || []).forEach(item => {
      const val = typeof item === 'object' ? item.value : item;
      const lbl = typeof item === 'object' ? item.label : item;
      opts.push(`<option value="${rv2Esc(val)}"${String(val) === cur ? ' selected' : ''}>${rv2Esc(lbl)}</option>`);
    });
    return opts.join('');
  }

  window.rv2SyncSidebarActive = function (isReportsActive) {
    const active = typeof isReportsActive === 'boolean'
      ? isReportsActive
      : (typeof activeView !== 'undefined' && activeView === 'reports');
    document.querySelectorAll('.rv2-nav-cat-btn').forEach(btn => {
      const isCat = active && btn.getAttribute('data-rv2-nav') === rv2State.category;
      btn.classList.toggle('bg-brand-50', isCat);
      btn.classList.toggle('dark:bg-brand-950/50', isCat);
      btn.classList.toggle('text-brand-700', isCat);
      btn.classList.toggle('dark:text-brand-300', isCat);
      btn.classList.toggle('font-bold', isCat);
    });
  };

  function rv2RenderNav() {
    const catSel = document.getElementById('rv2-category-select');
    if (catSel) {
      if (catSel.options.length !== RV2_CATEGORIES.length) {
        catSel.innerHTML = RV2_CATEGORIES.map(c =>
          `<option value="${rv2Esc(c.id)}">${rv2Esc(c.label)}</option>`
        ).join('');
      }
      catSel.value = rv2State.category;
    }
    const subWrap = document.getElementById('rv2-submenu-tabs');
    const activeCat = RV2_CATEGORIES.find(c => c.id === rv2State.category) || RV2_CATEGORIES[0];
    if (subWrap && activeCat) {
      subWrap.innerHTML = activeCat.tabs.map(t => {
        const active = t.id === rv2State.tab;
        return `<button type="button" data-report-tab="${t.id}" onclick="window.setActiveReportTab('${t.id}')" class="report-tab-btn px-3 py-1 rounded-xl text-xs font-semibold transition ${
          active
            ? 'bg-brand-600 text-white shadow-xs'
            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
        }">${rv2Esc(t.label)}</button>`;
      }).join('');
    }
    const rxBtn = document.getElementById('rv2-btn-add-rx');
    if (rxBtn) rxBtn.classList.toggle('hidden', rv2State.tab !== 'resep');
    const destrBtn = document.getElementById('rv2-btn-add-destruction');
    if (destrBtn) destrBtn.classList.toggle('hidden', rv2State.tab !== 'pemusnahan');
    const modeWrap = document.getElementById('rv2-nota-mode-wrap');
    if (modeWrap) modeWrap.classList.toggle('hidden', rv2State.tab !== 'nota');
    const modeSel = document.getElementById('rv2-nota-mode-select');
    if (modeSel) modeSel.value = rv2State.notaMode || 'nota';
    const dateWrap = document.getElementById('rv2-date-filter-wrap');
    const tabMeta = RV2_TAB_MAP[rv2State.tab];
    if (dateWrap) dateWrap.classList.toggle('hidden', Boolean(tabMeta && tabMeta.noDate));
    const searchEl = document.getElementById('rep-search-filter');
    if (searchEl) {
      const hideSearch = Boolean(tabMeta && tabMeta.noSearch);
      searchEl.classList.toggle('hidden', hideSearch);
      if (hideSearch) searchEl.value = '';
    }
    window.rv2SyncSidebarActive();
  }

  function rv2GetFilterDefs(tab) {
    const o = rv2State.options || {};
    const cashiers = o.cashiers || ['Admin/Kasir'];
    const suppliers = o.suppliers || [];
    const cats = o.categories || [];
    const doctors = o.doctors || [];
    const officers = o.officers || ['Apoteker', 'Admin/Kasir'];
    const auditUsers = o.auditUsers || [];
    const expCats = o.expenseCategories || [];
    const payMethods = o.paymentMethods || ['Tunai', 'QRIS', 'Transfer Bank', 'Debit / Kartu', 'Piutang'];

    switch (tab) {
      case 'nota':
        return [
          { key: 'cashier', type: 'select', label: 'Semua Kasir', items: cashiers },
          { key: 'shift', type: 'select', label: 'Semua Shift', items: ['Pagi', 'Sore', 'Malam'] },
          { key: 'payment_method', type: 'select', label: 'Semua Metode Bayar', items: payMethods },
          { key: 'status', type: 'select', label: 'Semua Status', items: ['Selesai', 'Batal'] }
        ];
      case 'item':
        return [
          { key: 'category', type: 'select', label: 'Semua Kategori', items: cats },
          { key: 'item_type', type: 'select', label: 'Semua Jenis', items: ['Reguler', 'Resep'] },
          { key: 'cashier', type: 'select', label: 'Semua Kasir', items: cashiers }
        ];
      case 'resep':
        return [
          { key: 'doctor', type: 'select', label: 'Semua Dokter', items: doctors },
          { key: 'status', type: 'select', label: 'Semua Status', items: ['Ditebus', 'Menunggu'] }
        ];
      case 'retur_batal':
        return [
          { key: 'jenis', type: 'select', label: 'Retur & Void', items: [{ value: 'retur', label: 'Retur Penjualan' }, { value: 'void', label: 'Void / Batal' }] },
          { key: 'cashier', type: 'select', label: 'Semua Kasir', items: cashiers }
        ];
      case 'sp':
        return [
          { key: 'sp_type', type: 'select', label: 'Semua Jenis SP', items: [{ value: 'reguler', label: 'SP Reguler' }, { value: 'oot', label: 'OOT' }, { value: 'prekursor', label: 'Prekursor' }, { value: 'psiko', label: 'Psikotropika' }, { value: 'narko', label: 'Narkotika' }] },
          { key: 'supplier', type: 'select', label: 'Semua PBF', items: suppliers },
          { key: 'status', type: 'select', label: 'Semua Status', items: ['Menunggu Kedatangan', 'Diterima Sebagian', 'Selesai Diterima', 'Dibatalkan', 'Draft'] }
        ];
      case 'penerimaan':
      case 'rekap_pbf_pajak':
        return [
          { key: 'supplier', type: 'select', label: 'Semua PBF', items: suppliers },
          { key: 'payment_mode', type: 'select', label: 'Semua Cara Bayar', items: ['Tunai', 'Tempo'] }
        ];
      case 'rekap_stok':
        return [
          { key: 'category', type: 'select', label: 'Semua Kategori', items: cats },
          { key: 'mov_filter', type: 'select', label: 'Semua Obat', items: [{ value: 'aktif', label: 'Ada Pergerakan' }, { value: 'diam', label: 'Tanpa Pergerakan' }] }
        ];
      case 'rekap_shift':
        return [
          { key: 'employee', type: 'select', label: 'Semua Pegawai', items: (o.shiftEmployees || cashiers) },
          { key: 'status', type: 'select', label: 'Semua Status', items: ['Aktif', 'Selesai'] }
        ];
      case 'retur_pbf':
        return [
          { key: 'supplier', type: 'select', label: 'Semua PBF', items: suppliers },
          { key: 'reason', type: 'select', label: 'Semua Alasan', items: ['ED', 'Mendekati ED', 'Rusak', 'Recall'] },
          { key: 'status', type: 'select', label: 'Semua Status', items: ['Selesai', 'Menunggu', 'Diproses'] }
        ];
      case 'kartu_stok':
        return [
          { key: 'mov_type', type: 'select', label: 'Semua Mutasi', items: [{ value: 'masuk', label: 'Masuk' }, { value: 'keluar', label: 'Keluar' }, { value: 'so', label: 'Penyesuaian SO' }, { value: 'retur', label: 'Retur' }, { value: 'mutasi', label: 'Mutasi Antar Apotek' }, { value: 'pemusnahan', label: 'Pemusnahan (BAP)' }] }
        ];
      case 'batch_fefo':
        return [
          { key: 'category', type: 'select', label: 'Semua Kategori', items: cats },
          { key: 'ed_status', type: 'select', label: 'Semua Status ED', items: [{ value: 'ed', label: 'Sudah ED' }, { value: '<3 bln', label: '< 3 Bulan' }, { value: '3–6 bln', label: '3–6 Bulan' }, { value: 'aman', label: 'Aman' }, { value: 'tanpa_ed', label: 'Tanpa ED' }, { value: 'no_batch', label: 'Tanpa No. Batch (-)' }] }
        ];
      case 'berita_acara_so':
        return [
          { key: 'officer', type: 'select', label: 'Semua Petugas', items: officers },
          { key: 'diff_status', type: 'select', label: 'Semua Hasil', items: [{ value: 'selisih', label: 'Ada Selisih' }, { value: 'cocok', label: 'Cocok' }] }
        ];
      case 'pemusnahan':
        return [
          { key: 'reason', type: 'select', label: 'Semua Alasan', items: ['ED', 'Rusak', 'Tumpah', 'Recall'] },
          { key: 'officer', type: 'select', label: 'Semua Petugas', items: officers }
        ];
      case 'hutang_pbf':
        return [
          { key: 'supplier', type: 'select', label: 'Semua PBF', items: suppliers },
          { key: 'status', type: 'select', label: 'Semua Status', items: ['Belum Lunas', 'Sebagian', 'Lunas'] }
        ];
      case 'piutang':
        return [
          { key: 'status', type: 'select', label: 'Semua Status', items: ['Belum Lunas', 'Sebagian', 'Lunas'] }
        ];
      case 'kas':
        return [
          { key: 'jenis', type: 'select', label: 'Masuk & Keluar', items: [{ value: 'masuk', label: 'Kas Masuk' }, { value: 'keluar', label: 'Kas Keluar' }] },
          { key: 'category', type: 'select', label: 'Semua Kategori', items: expCats }
        ];
      case 'audit_log':
        return [
          { key: 'user', type: 'select', label: 'Semua User', items: auditUsers },
          { key: 'module', type: 'select', label: 'Semua Modul', items: ['Harga', 'Stok', 'Kasir', 'Pengaturan'] },
          { key: 'severity', type: 'select', label: 'Semua Tingkat', items: ['Info', 'Peringatan', 'Kritis'] }
        ];
      default:
        return [];
    }
  }

  function rv2RenderExtraFilters() {
    const wrap = document.getElementById('rv2-extra-filters');
    if (!wrap) return;
    const defs = rv2GetFilterDefs(rv2State.tab);
    const cur = rv2State.filters || {};
    wrap.innerHTML = defs.map(d => {
      return `<select data-rv2-filter="${d.key}" onchange="window.rv2SetFilter('${d.key}', this.value)"
        class="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500">
        ${rv2OptHtml(d.items, d.label, cur[d.key] || '')}
      </select>`;
    }).join('');
  }

  function rv2SyncHiddenDateFromDisplay(hiddenId) {
    const dispEl = document.getElementById(hiddenId + '-display');
    const hidEl = document.getElementById(hiddenId);
    if (dispEl && hidEl) {
      const txt = String(dispEl.value || '').trim();
      if (!txt) {
        hidEl.value = '';
      } else if (typeof ddmmyyyyToISO === 'function') {
        const iso = ddmmyyyyToISO(txt);
        if (iso) hidEl.value = iso;
      }
    }
    return String(hidEl?.value || '').trim().slice(0, 10);
  }

  function rv2BuildParamsObj() {
    const p = Object.assign({}, rv2State.filters || {});
    if (rv2State.tab === 'nota') {
      p.mode = rv2State.notaMode || 'nota';
    }
    const tabMeta = RV2_TAB_MAP[rv2State.tab];
    if (!tabMeta || !tabMeta.noDate) {
      const syncedFrom = rv2SyncHiddenDateFromDisplay('rep-date-from');
      const syncedTo = rv2SyncHiddenDateFromDisplay('rep-date-to');
      if (syncedFrom) rv2State.dateFrom = syncedFrom;
      if (syncedTo) rv2State.dateTo = syncedTo;
      if (rv2State.dateFrom) p.date_from = rv2State.dateFrom;
      if (rv2State.dateTo) p.date_to = rv2State.dateTo;
    }
    if (!tabMeta || !tabMeta.noSearch) {
      const qVal = (document.getElementById('rep-search-filter')?.value || '').trim();
      if (qVal) p.q = qVal;
    }
    return p;
  }

  function rv2RenderPagination() {
    const bar = document.getElementById('rv2-pagination-bar');
    if (!bar) return;
    const total = rv2State.total || 0;
    const limit = rv2State.limit || 50;
    const offset = rv2State.offset || 0;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const curPage = Math.min(totalPages, Math.floor(offset / limit) + 1);
    const startItem = total === 0 ? 0 : offset + 1;
    const endItem = Math.min(total, offset + limit);

    bar.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
        <div class="flex flex-wrap items-center gap-2">
          <span class="whitespace-nowrap">Menampilkan <b class="tabular-nums">${rv2Int(startItem)}–${rv2Int(endItem)}</b> dari <b class="tabular-nums">${rv2Int(total)}</b> baris</span>
          <select onchange="window.rv2SetLimit(this.value)" class="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-semibold whitespace-nowrap">
            ${[25, 50, 100, 200].map(sz => `<option value="${sz}"${sz === limit ? ' selected' : ''}>${sz} / hal</option>`).join('')}
          </select>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          <button type="button" onclick="window.rv2GoPage(1)" ${curPage <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">« Awal</button>
          <button type="button" onclick="window.rv2GoPage(${curPage - 1})" ${curPage <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">‹ Sebelumnya</button>
          <span class="px-2 font-bold tabular-nums whitespace-nowrap">Hal ${rv2Int(curPage)} / ${rv2Int(totalPages)}</span>
          <button type="button" onclick="window.rv2GoPage(${curPage + 1})" ${curPage >= totalPages ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">Berikutnya ›</button>
          <button type="button" onclick="window.rv2GoPage(${totalPages})" ${curPage >= totalPages ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">Akhir »</button>
        </div>
      </div>
    `;
  }

  function rv2RenderNoticeBanner(data) {
    const notice = document.getElementById('rv2-empty-notice');
    if (!notice) return;
    const latest = (data && data.meta && data.meta.latestDataDate) || rv2State.latestDataDate || '';
    const tabMeta = RV2_TAB_MAP[rv2State.tab];
    const hasDateFilter = !!(rv2State.dateFrom || rv2State.dateTo) && !(tabMeta && tabMeta.noDate);
    const safeLatest = /^\d{4}-\d{2}-\d{2}$/.test(String(latest || '').slice(0, 10)) ? String(latest).slice(0, 10) : '';
    if (data && Number(data.total || 0) === 0 && hasDateFilter && safeLatest && ((rv2State.dateFrom && rv2State.dateFrom > safeLatest) || (rv2State.dateTo && rv2State.dateTo < safeLatest))) {
      notice.classList.remove('hidden');
      notice.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span>Tidak ada data pada rentang tanggal yang dipilih. Data terbaru tercatat pada <strong>${rv2Esc(rv2IsoToDdmm(safeLatest))}</strong>.</span>
          <div class="flex items-center gap-1.5">
            <button type="button" onclick="window.rv2JumpToDate('${rv2Esc(safeLatest)}', 'today')" class="px-2.5 py-1 rounded-lg font-bold bg-amber-600 hover:bg-amber-700 text-white">Tgl Terakhir</button>
            <button type="button" onclick="window.rv2JumpToDate('${rv2Esc(safeLatest)}', 'this_month')" class="px-2.5 py-1 rounded-lg font-bold bg-white dark:bg-slate-900 border border-amber-400 text-amber-800 dark:text-amber-300">Bulan Terakhir</button>
            <button type="button" onclick="window.rv2SetDatePreset('all')" class="px-2.5 py-1 rounded-lg font-semibold bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100">Semua</button>
          </div>
        </div>
      `;
    } else {
      notice.classList.add('hidden');
      notice.innerHTML = '';
    }
  }

  function rv2RenderTable(data) {
    const cardsEl = document.getElementById('report-summary-cards');
    const headEl = document.getElementById('report-table-head');
    const bodyEl = document.getElementById('report-table-body');
    const footEl = document.getElementById('report-table-foot');
    const headingEl = document.getElementById('report-active-heading');
    const subEl = document.getElementById('rv2-active-subtitle');
    const countEl = document.getElementById('report-row-count');

    if (headingEl) headingEl.textContent = data.title || 'Laporan';
    if (subEl) subEl.textContent = data.subtitle || '';
    if (countEl) countEl.textContent = `${rv2Int(data.total || 0)} baris`;

    if (cardsEl) {
      cardsEl.innerHTML = (data.cards || []).map(c => `
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 p-3">
          <span class="text-[11px] font-medium text-slate-500 dark:text-slate-400">${rv2Esc(c.label)}</span>
          <p class="text-sm sm:text-base font-extrabold tabular-nums mt-0.5 ${rv2CardToneClass(c.tone)}">${rv2Esc(c.value)}</p>
        </div>
      `).join('');
    }

    const headers = data.headers || [];
    const rows = data.rows || [];
    const rowAction = (data.meta && data.meta.rowAction) || '';
    rv2State.lastHeaders = headers;
    rv2State.lastRows = rows;

    const totalCols = headers.length + (rowAction ? 1 : 0);
    if (headEl) {
      headEl.innerHTML = `<tr>
        ${headers.map(h => `<th class="py-2 px-3 whitespace-nowrap ${h.align === 'right' ? 'text-right' : (h.align === 'center' ? 'text-center' : 'text-left')}">${rv2Esc(h.label)}</th>`).join('')}
        ${rowAction ? '<th class="py-2 px-3 text-center whitespace-nowrap">Aksi</th>' : ''}
      </tr>`;
    }

    if (bodyEl) {
      if (!rows.length) {
        bodyEl.innerHTML = `<tr><td colspan="${Math.max(1, totalCols)}" class="py-8 text-center text-xs text-slate-400">Tidak ada data pada filter yang dipilih.</td></tr>`;
      } else {
        bodyEl.innerHTML = rows.map((r, rIdx) => {
          const cells = headers.map(h => {
            const val = r[h.key];
            const alignCls = h.align === 'right' ? 'text-right tabular-nums' : (h.align === 'center' ? 'text-center' : 'text-left');
            if (h.kind === 'money') {
              const isNumMoney = (typeof val === 'number') || (val !== '' && val !== '-' && val !== null && val !== undefined && Number.isFinite(Number(val)));
              if (!isNumMoney) {
                return `<td class="py-2 px-3 whitespace-nowrap ${alignCls} text-slate-400">${rv2Esc(val || '-')}</td>`;
              }
              const negCls = Number(val || 0) < 0 ? 'text-rose-600 dark:text-rose-400' : '';
              return `<td class="py-2 px-3 whitespace-nowrap ${alignCls} ${negCls}">${rv2Esc(rv2Rp(val))}</td>`;
            }
            if (h.kind === 'int') {
              return `<td class="py-2 px-3 whitespace-nowrap ${alignCls}">${rv2Esc(typeof val === 'number' ? rv2Int(val) : (val == null ? '-' : val))}</td>`;
            }
            if (h.kind === 'badge') {
              const cls = rv2BadgeClass(val);
              const extra = (r.overdue && h.key === 'status') ? ' ring-1 ring-rose-500' : '';
              return `<td class="py-2 px-3 whitespace-nowrap text-center"><span class="inline-block px-2 py-0.5 rounded-full text-[11px] font-bold ${cls}${extra}">${rv2Esc(val || '-')}</span></td>`;
            }
            const boldCls = (h.key === 'invoice_no' || h.key === 'sp_no' || h.key === 'rx_no' || h.key === 'doc_no' || h.key === 'return_no') ? 'font-semibold text-slate-800 dark:text-slate-100' : '';
            const overdueCls = (r.overdue && h.key === 'due_date_fmt') ? 'text-rose-600 dark:text-rose-400 font-bold' : '';
            const nowrapCls = (h.key === 'date_fmt' || h.key === 'due_date_fmt' || h.key === 'expiry_fmt') ? 'whitespace-nowrap tabular-nums' : '';
            return `<td class="py-2 px-3 ${alignCls} ${boldCls} ${overdueCls} ${nowrapCls}">${rv2Esc(val == null || val === '' ? '-' : val)}</td>`;
          }).join('');
          let actCell = '';
          if (rowAction === 'ap_payment') {
            actCell = Number(r.remaining || 0) > 0
              ? `<td class="py-2 px-3 text-center whitespace-nowrap"><button type="button" onclick="window.rv2OpenApModal(${rIdx})" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-brand-600 hover:bg-brand-700 text-white">Bayar</button></td>`
              : `<td class="py-2 px-3 text-center whitespace-nowrap text-[11px] text-emerald-600 font-semibold">Lunas</td>`;
          } else if (rowAction === 'ar_payment') {
            actCell = Number(r.remaining || 0) > 0
              ? `<td class="py-2 px-3 text-center whitespace-nowrap"><button type="button" onclick="window.rv2OpenArModal(${rIdx})" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-brand-600 hover:bg-brand-700 text-white">Lunasi</button></td>`
              : `<td class="py-2 px-3 text-center whitespace-nowrap text-[11px] text-emerald-600 font-semibold">Lunas</td>`;
          } else if (rowAction === 'nota') {
            actCell = `<td class="py-2 px-3 text-center whitespace-nowrap"><div class="inline-flex items-center gap-1">
              <button type="button" onclick="window.rv2RowSaleAction('detail', ${rIdx})" title="Rincian" class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200">Detail</button>
              <button type="button" onclick="window.rv2RowSaleAction('receipt', ${rIdx})" title="Cetak Ulang Struk" class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-sky-100 hover:bg-sky-200 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300">Struk</button>
              <button type="button" onclick="window.rv2RowSaleAction('edit', ${rIdx})" title="Edit Nota" class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-amber-100 hover:bg-amber-200 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300">Edit</button>
              <button type="button" onclick="window.rv2RowSaleAction('delete', ${rIdx})" title="Hapus Nota" class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-rose-100 hover:bg-rose-200 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300">Hapus</button>
            </div></td>`;
          } else if (rowAction === 'resep') {
            actCell = `<td class="py-2 px-3 text-center whitespace-nowrap"><div class="inline-flex items-center gap-1">
              <button type="button" onclick="window.rv2RowRxEtiket(${rIdx})" title="Cetak Etiket Obat" class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white">Etiket</button>
              <button type="button" onclick="window.rv2RowRxDetail(${rIdx})" title="Rincian Resep" class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200">Detail</button>
            </div></td>`;
          } else if (rowAction === 'penerimaan') {
            actCell = `<td class="py-2 px-3 text-center whitespace-nowrap"><div class="inline-flex items-center gap-1">
              <button type="button" onclick="window.rv2RowRcvAction('detail', ${rIdx})" title="Rincian" class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200">Detail</button>
              <button type="button" onclick="window.rv2RowRcvAction('edit', ${rIdx})" title="Edit Penerimaan" class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-amber-100 hover:bg-amber-200 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300">Edit</button>
              <button type="button" onclick="window.rv2RowRcvAction('delete', ${rIdx})" title="Hapus Penerimaan" class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-rose-100 hover:bg-rose-200 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300">Hapus</button>
            </div></td>`;
          } else if (rowAction === 'so') {
            actCell = `<td class="py-2 px-3 text-center whitespace-nowrap"><div class="inline-flex items-center gap-1">
              <button type="button" onclick="window.rv2RowSoAction('print_ba', ${rIdx})" title="Unduh / Cetak Berita Acara SO" class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white">Unduh BA</button>
              <button type="button" onclick="window.rv2RowSoAction('detail', ${rIdx})" title="Rincian SO Tanggal Ini" class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200">Detail</button>
              <button type="button" onclick="window.rv2RowSoAction('delete', ${rIdx})" title="Hapus Seluruh SO Tanggal Ini" class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-rose-100 hover:bg-rose-200 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300">Hapus SO</button>
            </div></td>`;
          } else if (rowAction === 'pemusnahan') {
            actCell = `<td class="py-2 px-3 text-center whitespace-nowrap"><div class="inline-flex items-center gap-1">
              <button type="button" onclick="window.rv2RowDestrAction('edit', ${rIdx})" title="Edit BAP" class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-amber-100 hover:bg-amber-200 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300">Edit</button>
              <button type="button" onclick="window.rv2RowDestrAction('delete', ${rIdx})" title="Hapus BAP" class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-rose-100 hover:bg-rose-200 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300">Hapus</button>
            </div></td>`;
          }
          return `<tr class="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">${cells}${actCell}</tr>`;
        }).join('');
      }
    }

    if (footEl) {
      const tr = data.totals_row;
      if (tr && typeof tr === 'object') {
        footEl.innerHTML = `<tr>
          ${headers.map(h => {
            const alignCls = h.align === 'right' ? 'text-right tabular-nums' : (h.align === 'center' ? 'text-center' : 'text-left');
            if (!(h.key in tr)) return `<td class="py-2 px-3"></td>`;
            const v = tr[h.key];
            const txt = (h.kind === 'money' && typeof v === 'number') ? rv2Rp(v)
              : ((h.kind === 'int' && typeof v === 'number') ? rv2Int(v) : String(v || ''));
            return `<td class="py-2 px-3 whitespace-nowrap ${alignCls}">${rv2Esc(txt)}</td>`;
          }).join('')}
          ${rowAction ? '<td class="py-2 px-3"></td>' : ''}
        </tr>`;
      } else {
        footEl.innerHTML = '';
      }
    }

    rv2State.total = Number(data.total || 0);
    if (data.meta && data.meta.latestDataDate) rv2State.latestDataDate = data.meta.latestDataDate;
    rv2RenderNoticeBanner(data);
    rv2RenderPagination();
  }

  async function rv2FetchAndRender() {
    const seq = ++rv2State.reqSeq;
    const bodyEl = document.getElementById('report-table-body');
    if (bodyEl) {
      bodyEl.innerHTML = `<tr><td colspan="12" class="py-6 text-center text-xs text-slate-400">Memuat data laporan...</td></tr>`;
    }
    try {
      const st = window.__LAST_APOTEK_DB_STATUS__;
      if (st && (st.syncing || st.hasPending) && window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
        await window.ApotekSQLite.syncNow();
        if (seq !== rv2State.reqSeq) return;
      }
    } catch (_) {}
    const qs = new URLSearchParams();
    qs.set('tab', rv2State.tab);
    qs.set('limit', String(rv2State.limit));
    qs.set('offset', String(rv2State.offset));
    const params = rv2BuildParamsObj();
    Object.keys(params).forEach(k => {
      if (params[k] !== '' && params[k] != null) qs.set(k, String(params[k]));
    });
    try {
      const resp = await fetch(`/api/reports/query?${qs.toString()}`);
      const data = await resp.json();
      if (seq !== rv2State.reqSeq) return;
      if (!resp.ok || !data || !data.ok) {
        if (bodyEl) bodyEl.innerHTML = `<tr><td colspan="12" class="py-6 text-center text-xs text-rose-500">${rv2Esc((data && data.error) || 'Gagal memuat laporan.')}</td></tr>`;
        return;
      }
      rv2RenderTable(data);
    } catch (err) {
      if (seq !== rv2State.reqSeq) return;
      if (bodyEl) bodyEl.innerHTML = `<tr><td colspan="12" class="py-6 text-center text-xs text-rose-500">Koneksi ke server lokal gagal.</td></tr>`;
    }
  }

  window.rv2SetNotaMode = function (mode) {
    const validModes = ['nota', 'daily', 'monthly', 'yearly'];
    const m = validModes.includes(String(mode || '').toLowerCase()) ? String(mode).toLowerCase() : 'nota';
    rv2State.notaMode = m;
    rv2State.offset = 0;
    if (rv2State.preset !== 'custom') {
      if ((m === 'monthly' || m === 'yearly') && (rv2State.preset === 'today' || rv2State.preset === '7d' || rv2State.preset === '30d')) {
        rv2State.preset = 'all';
      } else if (m === 'daily' && rv2State.preset === 'today') {
        rv2State.preset = 'this_month';
      } else if (m === 'nota' && rv2State.preset === 'all') {
        rv2State.preset = 'today';
      }
      const rng = rv2ApplyPresetRange(rv2State.preset);
      rv2State.dateFrom = rng.from;
      rv2State.dateTo = rng.to;
      rv2SyncDateInputs();
    }
    rv2RenderNav();
    rv2FetchAndRender();
  };

  function rv2FindTxInState(row) {
    const txs = (typeof state !== 'undefined' && state && Array.isArray(state.transactions)) ? state.transactions : [];
    const rid = String((row && row.id) || '').trim();
    const inv = String((row && (row.invoice_no || row.rx_no)) || '').trim();
    if (rid) {
      const f = txs.find(t => String(t.id) === rid);
      if (f) return f;
    }
    if (inv && inv !== '-') {
      const f = txs.find(t => String(t.invoiceNo || '') === inv || String(t.id) === inv || String((t.prescription && t.prescription.rxNo) || '') === inv);
      if (f) return f;
    }
    return null;
  }

  function rv2FindRcvInState(row) {
    const rcvs = (typeof state !== 'undefined' && state && Array.isArray(state.receivings)) ? state.receivings : [];
    const rid = String((row && row.id) || '').trim();
    const inv = String((row && row.invoice_no) || '').trim();
    if (rid) {
      const f = rcvs.find(r => String(r.id) === rid);
      if (f) return f;
    }
    if (inv && inv !== '-') {
      const f = rcvs.find(r => String(r.invoiceNo || '') === inv || String(r.receiveNo || '') === inv || String(r.id) === inv);
      if (f) return f;
    }
    return null;
  }

  window.rv2RowSaleAction = function (action, rowIdx) {
    const row = rv2State.lastRows[rowIdx];
    if (!row) return;
    const trx = rv2FindTxInState(row);
    if (!trx) {
      if (typeof showToast === 'function') showToast('Transaksi ini belum dimuat di memori lokal. Coba muat ulang halaman atau cek sinkronisasi.', 'error');
      return;
    }
    if (action === 'detail') {
      if (typeof openRecapDetailModal === 'function') openRecapDetailModal('sale', trx.id);
    } else if (action === 'receipt') {
      if (typeof openReceiptModal === 'function') openReceiptModal(trx.id);
    } else if (action === 'edit') {
      if (typeof openEditSaleModal === 'function') openEditSaleModal(trx.id);
    } else if (action === 'delete') {
      if (typeof requestConfirmAction === 'function' && typeof deleteSaleRecord === 'function') {
        requestConfirmAction('Hapus Transaksi Penjualan', `Hapus nota ${trx.invoiceNo || trx.id}? Stok obat akan dikembalikan.`, () => deleteSaleRecord(trx.id), 'danger');
      }
    }
  };

  window.rv2RowRxDetail = function (rowIdx) {
    const row = rv2State.lastRows[rowIdx];
    if (!row) return;
    const trx = rv2FindTxInState(row);
    if (!trx) {
      if (typeof showToast === 'function') showToast('Data resep belum dimuat di memori lokal.', 'error');
      return;
    }
    if (typeof openPrescriptionDetailModal === 'function') openPrescriptionDetailModal(trx.id);
    else if (typeof openRecapDetailModal === 'function') openRecapDetailModal('sale', trx.id);
  };

  window.rv2RowRxEtiket = function (rowIdx) {
    const row = rv2State.lastRows[rowIdx];
    if (!row) return;
    const trx = rv2FindTxInState(row);
    if (!trx) {
      if (typeof showToast === 'function') showToast('Data resep belum dimuat di memori lokal.', 'error');
      return;
    }
    if (typeof printTransactionEtiket === 'function') printTransactionEtiket(trx.id);
  };

  window.rv2RowRcvAction = function (action, rowIdx) {
    const row = rv2State.lastRows[rowIdx];
    if (!row) return;
    const rcv = rv2FindRcvInState(row);
    if (!rcv) {
      if (typeof showToast === 'function') showToast('Data penerimaan ini belum dimuat di memori lokal.', 'error');
      return;
    }
    if (action === 'detail') {
      if (typeof openRecapDetailModal === 'function') openRecapDetailModal('receiving', rcv.id);
    } else if (action === 'edit') {
      if (typeof openEditRcvModal === 'function') openEditRcvModal(rcv.id);
    } else if (action === 'delete') {
      if (typeof requestConfirmAction === 'function' && typeof deleteReceivingRecord === 'function') {
        requestConfirmAction('Hapus Penerimaan PBF', `Hapus penerimaan ${rcv.invoiceNo || rcv.id}? Stok dan status SP akan disesuaikan.`, () => deleteReceivingRecord(rcv.id), 'danger');
      }
    }
  };

  window.rv2RowSoAction = function (action, rowIdx) {
    const row = rv2State.lastRows[rowIdx];
    if (!row) return;
    const targetDate = String(row.date || '').slice(0, 10) || String(row.date_fmt || '');
    if (!targetDate) return;
    const list = (typeof state !== 'undefined' && state && Array.isArray(state.stockOpnames))
      ? state.stockOpnames.filter(s => String(s.date || '').slice(0, 10) === targetDate || (typeof formatDateDDMMYYYY === 'function' && formatDateDDMMYYYY(s.date) === row.date_fmt))
      : [];
    if (!list.length) {
      if (typeof showToast === 'function') showToast('Data SO tanggal tersebut belum dimuat di memori lokal.', 'error');
      return;
    }
    if (action === 'print_ba') {
      if (typeof printStockOpnameBeritaAcara === 'function') {
        printStockOpnameBeritaAcara(targetDate);
      } else if (typeof showToast === 'function') {
        showToast('Fungsi cetak Berita Acara SO tidak tersedia.', 'error');
      }
    } else if (action === 'detail') {
      if (typeof openRecapDetailModal === 'function') openRecapDetailModal('so', targetDate);
    } else if (action === 'delete') {
      if (typeof confirmDeleteSoByDate === 'function') {
        confirmDeleteSoByDate(targetDate, row.date_fmt || targetDate);
      } else if (typeof requestConfirmAction === 'function' && typeof deleteSoByDate === 'function') {
        requestConfirmAction('Hapus Stock Opname per Tanggal', `Hapus seluruh catatan SO tanggal ${row.date_fmt || targetDate} (${list.length} item)?`, () => deleteSoByDate(targetDate), 'danger');
      }
    }
  };

  let _rv2SyncRunning = false;
  let _rv2SyncQueued = false;

  window.rv2RefreshAfterSync = function () {
    rv2State.options = null;
    rv2State.optionsSeq = (rv2State.optionsSeq || 0) + 1;
    rv2State.optionsPromise = null;
    rv2State.optionsLoading = false;
    if (typeof window.anv2InvalidateOptions === 'function') {
      try { window.anv2InvalidateOptions(); } catch (_) {}
    }
    if (_rv2SyncRunning) {
      _rv2SyncQueued = true;
      return;
    }
    _rv2SyncRunning = true;
    const doRun = async () => {
      try {
        if (typeof activeView !== 'undefined' && activeView === 'reports') {
          try {
            await rv2LoadOptions(true);
            rv2RenderExtraFilters();
          } catch (_) {}
          await rv2FetchAndRender();
        } else if (typeof activeView !== 'undefined' && activeView === 'analysis') {
          if (typeof window.anv2RefreshAfterSync === 'function') {
            try { window.anv2RefreshAfterSync(); } catch (_) {}
          }
        } else {
          rv2State.options = null;
        }
      } finally {
        _rv2SyncRunning = false;
        if (_rv2SyncQueued) {
          _rv2SyncQueued = false;
          window.rv2RefreshAfterSync();
        }
      }
    };
    if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
      Promise.resolve(window.ApotekSQLite.syncNow()).then(doRun).catch(() => setTimeout(doRun, 180));
    } else {
      setTimeout(doRun, 220);
    }
  };

  window.rv2SetCategory = function (catId) {
    const cat = RV2_CATEGORIES.find(c => c.id === catId);
    if (!cat) return;
    rv2State.category = catId;
    window.setActiveReportTab(cat.tabs[0].id);
  };

  window.setActiveReportTab = function (rawTab) {
    const rawKey = String(rawTab || '').toLowerCase();
    const t = RV2_ALIASES[rawKey] || rawKey || 'nota';
    const validTab = RV2_TAB_MAP[t] ? t : 'nota';
    if (rawKey === 'daily' || rawKey === 'monthly' || rawKey === 'yearly') {
      rv2State.notaMode = rawKey;
    } else if (validTab === 'nota' && rawKey === 'nota') {
      rv2State.notaMode = 'nota';
    }
    rv2State.tab = validTab;
    rv2State.category = RV2_TAB_TO_CAT[validTab] || 'penjualan';
    rv2State.offset = 0;
    rv2State.filters = {};
    const searchEl = document.getElementById('rep-search-filter');
    if (searchEl) searchEl.value = '';

    const meta = RV2_TAB_MAP[validTab];
    if (validTab === 'nota' && (rv2State.notaMode === 'monthly' || rv2State.notaMode === 'yearly')) {
      rv2State.preset = 'all';
    } else if (validTab === 'nota' && rv2State.notaMode === 'daily') {
      rv2State.preset = 'this_month';
    } else {
      rv2State.preset = meta.defaultPreset || 'this_month';
    }
    const rng = rv2ApplyPresetRange(rv2State.preset);
    rv2State.dateFrom = rng.from;
    rv2State.dateTo = rng.to;
    rv2State.initializedTabs[validTab] = true;

    rv2SyncDateInputs();
    rv2RenderNav();
    rv2RenderExtraFilters();
    window.renderActiveReport();
  };

  window.renderActiveReport = async function () {
    const fromEl = document.getElementById('rep-date-from');
    const toEl = document.getElementById('rep-date-to');
    if (fromEl && toEl && rv2State.initializedTabs[rv2State.tab]) {
      rv2State.dateFrom = fromEl.value || '';
      rv2State.dateTo = toEl.value || '';
    } else if (!rv2State.initializedTabs[rv2State.tab]) {
      const meta = RV2_TAB_MAP[rv2State.tab] || { defaultPreset: 'today' };
      rv2State.preset = meta.defaultPreset || 'today';
      const rng = rv2ApplyPresetRange(rv2State.preset);
      rv2State.dateFrom = rng.from;
      rv2State.dateTo = rng.to;
      rv2State.initializedTabs[rv2State.tab] = true;
    }
    rv2SyncDateInputs();
    rv2RenderNav();
    await rv2LoadOptions(false);
    rv2RenderExtraFilters();
    await rv2FetchAndRender();
  };

  window.rv2SetDatePreset = function (preset) {
    rv2State.preset = preset;
    const rng = rv2ApplyPresetRange(preset);
    rv2State.dateFrom = rng.from;
    rv2State.dateTo = rng.to;
    rv2State.offset = 0;
    rv2SyncDateInputs();
    rv2FetchAndRender();
  };

  window.rv2JumpToDate = function (isoDate, mode) {
    rv2State.preset = mode === 'this_month' ? 'this_month' : 'today';
    const rng = rv2ApplyPresetRange(rv2State.preset, isoDate);
    rv2State.dateFrom = rng.from;
    rv2State.dateTo = rng.to;
    rv2State.offset = 0;
    rv2SyncDateInputs();
    rv2FetchAndRender();
  };

  window.rv2OnDateChange = function () {
    rv2State.preset = 'custom';
    rv2State.dateFrom = rv2SyncHiddenDateFromDisplay('rep-date-from');
    rv2State.dateTo = rv2SyncHiddenDateFromDisplay('rep-date-to');
    if (rv2State.dateFrom && rv2State.dateTo && rv2State.dateFrom > rv2State.dateTo) {
      if (typeof showToast === 'function') {
        showToast('Tanggal awal tidak boleh lebih besar dari tanggal akhir.', 'error');
      }
      return;
    }
    rv2State.offset = 0;
    rv2SyncDateInputs();
    rv2FetchAndRender();
  };

  window.rv2OnSearchInput = function () {
    if (rv2State.searchTimer) clearTimeout(rv2State.searchTimer);
    rv2State.searchTimer = setTimeout(() => {
      rv2State.offset = 0;
      rv2FetchAndRender();
    }, 220);
  };

  window.rv2SetFilter = function (key, val) {
    rv2State.filters = rv2State.filters || {};
    rv2State.filters[key] = val || '';
    rv2State.offset = 0;
    rv2FetchAndRender();
  };

  window.rv2ResetFilters = function () {
    rv2State.filters = {};
    const searchEl = document.getElementById('rep-search-filter');
    if (searchEl) searchEl.value = '';
    const meta = RV2_TAB_MAP[rv2State.tab] || { defaultPreset: 'this_month' };
    rv2State.preset = meta.defaultPreset || 'this_month';
    const rng = rv2ApplyPresetRange(rv2State.preset);
    rv2State.dateFrom = rng.from;
    rv2State.dateTo = rng.to;
    rv2State.offset = 0;
    rv2SyncDateInputs();
    rv2RenderExtraFilters();
    rv2FetchAndRender();
  };

  window.rv2SetLimit = function (val) {
    rv2State.limit = Math.max(10, Math.min(200, Number(val) || 50));
    rv2State.offset = 0;
    rv2FetchAndRender();
  };

  window.rv2GoPage = function (page) {
    const totalPages = Math.max(1, Math.ceil((rv2State.total || 0) / (rv2State.limit || 50)));
    const p = Math.max(1, Math.min(totalPages, Number(page) || 1));
    rv2State.offset = (p - 1) * (rv2State.limit || 50);
    rv2FetchAndRender();
  };

  // === EXPORT EXCEL & PDF ===
  let _rv2ExcelInFlight = false;
  window.exportActiveReportToExcel = async function () {
    if (_rv2ExcelInFlight) return;
    const params = rv2BuildParamsObj();
    if (params.date_from && params.date_to && params.date_from > params.date_to) {
      if (typeof showToast === 'function') showToast('Tanggal awal tidak boleh lebih besar dari tanggal akhir.', 'error');
      return;
    }
    _rv2ExcelInFlight = true;
    if (typeof showToast === 'function') showToast('Menyiapkan file Excel (.xlsx)...', 'info');
    try {
      if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
        try { await window.ApotekSQLite.syncNow(); } catch (_) {}
      }
      const resp = await fetch('/api/reports/export-excel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tab: rv2State.tab, params })
      });
      const ct = (resp.headers.get('content-type') || '').toLowerCase();
      if (ct.includes('application/json')) {
        const data = await resp.json();
        if (!resp.ok || !data.ok) {
          if (typeof showToast === 'function') showToast(data.error || 'Gagal export Excel.', 'error');
        } else if (data.cancelled) {
          if (typeof showToast === 'function') showToast('Penyimpanan file dibatalkan.', 'info');
        } else {
          if (typeof showToast === 'function') showToast(`Excel tersimpan: ${data.savedPath || data.filename}`, 'success');
        }
        return;
      }
      if (!resp.ok) {
        if (typeof showToast === 'function') showToast('Gagal mengunduh file Excel.', 'error');
        return;
      }
      const blob = await resp.blob();
      const cd = resp.headers.get('content-disposition') || '';
      const m = cd.match(/filename="?([^"]+)"?/i);
      const suf = (rv2State.tab === 'nota' && rv2State.notaMode !== 'nota') ? `nota_${rv2State.notaMode}` : rv2State.tab;
      const fname = m ? m[1] : `Laporan_${suf}_${rv2IsoToday()}.xlsx`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fname;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2500);
      if (typeof showToast === 'function') showToast(`Excel diunduh: ${fname}`, 'success');
    } catch (e) {
      if (typeof showToast === 'function') showToast('Gagal terhubung ke server untuk export Excel.', 'error');
    } finally {
      _rv2ExcelInFlight = false;
    }
  };

  let _rv2PdfInFlight = false;
  window.exportActiveReportToPdf = async function () {
    if (_rv2PdfInFlight) return;
    const params = rv2BuildParamsObj();
    if (params.date_from && params.date_to && params.date_from > params.date_to) {
      if (typeof showToast === 'function') showToast('Tanggal awal tidak boleh lebih besar dari tanggal akhir.', 'error');
      return;
    }
    _rv2PdfInFlight = true;
    if (typeof showToast === 'function') showToast('Menyiapkan file PDF laporan...', 'info');
    try {
      if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
        try { await window.ApotekSQLite.syncNow(); } catch (_) {}
      }
      const resp = await fetch('/api/reports/export-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tab: rv2State.tab, params })
      });
      const data = await resp.json();
      if (!resp.ok || !data || !data.ok) {
        if (typeof showToast === 'function') showToast((data && data.error) || 'Gagal export PDF.', 'error');
        return;
      }
      if (data.cancelled) {
        if (typeof showToast === 'function') showToast('Export PDF dibatalkan.', 'info');
      } else if (data.savedPath) {
        if (typeof showToast === 'function') showToast(`PDF berhasil disimpan & dibuka: ${data.filename || data.savedPath}`, 'success');
      } else if (data.fallbackHtml) {
        const orient = (rv2State.lastHeaders || []).length >= 7 ? 'landscape' : 'portrait';
        if (typeof openStyledPrintSheet === 'function') {
          await openStyledPrintSheet(data.fallbackHtml, data.filename || `Laporan_${rv2State.tab}.pdf`, orient);
        } else if (typeof triggerFastBrowserPrint === 'function') {
          triggerFastBrowserPrint(data.fallbackHtml);
        }
      }
    } catch (e) {
      if (typeof showToast === 'function') showToast('Gagal terhubung ke server untuk export PDF.', 'error');
    } finally {
      _rv2PdfInFlight = false;
    }
  };

  // === MODAL PEMUSNAHAN OBAT ===
  function rv2GetDestrMedObj(medId) {
    const key = String(medId || '').trim();
    if (!key) return null;
    const optMeds = (rv2State.options && rv2State.options.medicines) || [];
    const foundOpt = optMeds.find(m => String(m?.id || '') === key) || null;
    const stObj = (typeof state === 'object' && state) ? state : window.state;
    const foundSt = (stObj && Array.isArray(stObj.medicines))
      ? (stObj.medicines.find(m => String(m?.id || '') === key) || null)
      : null;
    if (!foundOpt && !foundSt) return null;
    const rawBatches = (foundOpt && Array.isArray(foundOpt.batches) && foundOpt.batches.length)
      ? foundOpt.batches
      : (foundSt && Array.isArray(foundSt.batches) ? foundSt.batches : []);
    const bMap = new Map();
    rawBatches.forEach(b => {
      if (!b || typeof b !== 'object') return;
      const qty = Number(b.qty) || 0;
      if (qty <= 0) return;
      const batch = String(b.batch || '').trim();
      let ed = String(b.expiryDate || b.expiry_date || b.ed || '').trim().slice(0, 10);
      if (ed === '-') ed = '';
      const bk = `${batch.toLowerCase()}||${ed}`;
      if (bMap.has(bk)) {
        bMap.get(bk).qty = Math.round((bMap.get(bk).qty + qty) * 10000) / 10000;
      } else {
        bMap.set(bk, { batch, expiryDate: ed, qty: Math.round(qty * 10000) / 10000 });
      }
    });
    const primBatch = String(foundOpt?.batch ?? foundSt?.batch ?? '').trim();
    let primEd = String(foundOpt?.expiryDate ?? foundSt?.expiryDate ?? '').trim().slice(0, 10);
    if (primEd === '-') primEd = '';
    const stockVal = Number(foundOpt?.stock ?? foundSt?.stock ?? 0) || 0;
    if (!bMap.size && (primBatch || primEd)) {
      bMap.set(`${primBatch.toLowerCase()}||${primEd}`, { batch: primBatch, expiryDate: primEd, qty: stockVal });
    }
    const batches = Array.from(bMap.values()).sort((a, b) => {
      const ae = a.expiryDate || '9999-12-31';
      const be = b.expiryDate || '9999-12-31';
      if (ae !== be) return ae.localeCompare(be);
      return a.batch.localeCompare(b.batch, 'id', { sensitivity: 'base' });
    });
    return {
      id: key,
      name: String(foundOpt?.name ?? foundSt?.name ?? ''),
      sku: String(foundOpt?.sku ?? foundSt?.sku ?? ''),
      unit: String(foundOpt?.unit ?? foundSt?.unit ?? 'Pcs'),
      stock: stockVal,
      buyPrice: Number(foundOpt?.buyPrice ?? foundSt?.buyPrice ?? 0) || 0,
      batch: primBatch,
      expiryDate: primEd,
      batches
    };
  }

  function rv2UpdateDestrStockHint(medObj, batchQtyOverride) {
    const hEl = document.getElementById('rv2-destr-stock-hint');
    if (!hEl) return;
    if (!medObj) {
      hEl.textContent = '';
      return;
    }
    const bPart = (batchQtyOverride !== null && batchQtyOverride !== undefined && Number.isFinite(Number(batchQtyOverride)))
      ? ` • Stok batch terpilih: ${rv2Int(batchQtyOverride)} ${medObj.unit}`
      : '';
    hEl.textContent = `Stok total: ${rv2Int(medObj.stock)} ${medObj.unit}${bPart} • HPP: ${rv2Rp(medObj.buyPrice)}`;
  }

  window.rv2PopulateDestrBatchOptions = function (medId, preferredBatch, preferredEd, isEditMode) {
    const bSel = document.getElementById('rv2-destr-batch-select');
    const bInp = document.getElementById('rv2-destr-batch');
    const eEl = document.getElementById('rv2-destr-ed');
    const medObj = rv2GetDestrMedObj(medId);

    if (!bSel) {
      if (bInp && preferredBatch !== undefined) bInp.value = preferredBatch === '-' ? '' : String(preferredBatch || '');
      if (eEl && preferredEd !== undefined) eEl.value = String(preferredEd || '').slice(0, 10);
      rv2UpdateDestrStockHint(medObj, null);
      return;
    }

    if (!medObj) {
      bSel.innerHTML = `<option value="">-- Pilih obat terlebih dahulu --</option>`;
      bSel.value = '';
      if (bInp) { bInp.value = ''; bInp.classList.add('hidden'); }
      if (eEl) eEl.value = '';
      rv2UpdateDestrStockHint(null, null);
      return;
    }

    const batches = Array.isArray(medObj.batches) ? medObj.batches : [];
    const optsHtml = batches.map((b, idx) => {
      const bLbl = b.batch || '(Tanpa No. Batch)';
      const edLbl = b.expiryDate ? ` • ED ${rv2IsoToDdmm(b.expiryDate)}` : '';
      const qLbl = ` (Stok ${rv2Int(b.qty)} ${medObj.unit})`;
      return `<option value="B:${idx}" data-batch="${rv2Esc(b.batch)}" data-ed="${rv2Esc(b.expiryDate)}" data-qty="${b.qty}">${rv2Esc(bLbl + edLbl + qLbl)}</option>`;
    });
    optsHtml.push(`<option value="__CUSTOM__">✎ Ketik No. Batch Bebas...</option>`);
    bSel.innerHTML = optsHtml.join('');

    const prefB = String(preferredBatch === '-' ? '' : (preferredBatch ?? '')).trim();
    const prefE = String(preferredEd === '-' ? '' : (preferredEd ?? '')).trim().slice(0, 10);

    if (isEditMode) {
      let matchIdx = -1;
      if (prefB || prefE) {
        matchIdx = batches.findIndex(b => b.batch.toLowerCase() === prefB.toLowerCase() && (!prefE || b.expiryDate === prefE));
        if (matchIdx < 0 && prefB) {
          matchIdx = batches.findIndex(b => b.batch.toLowerCase() === prefB.toLowerCase());
        }
      }
      if (matchIdx >= 0) {
        bSel.value = `B:${matchIdx}`;
        if (bInp) { bInp.value = batches[matchIdx].batch; bInp.classList.add('hidden'); }
        if (eEl) eEl.value = prefE || batches[matchIdx].expiryDate || '';
        rv2UpdateDestrStockHint(medObj, batches[matchIdx].qty);
      } else {
        bSel.value = '__CUSTOM__';
        if (bInp) { bInp.value = prefB; bInp.classList.remove('hidden'); }
        if (eEl) eEl.value = prefE;
        rv2UpdateDestrStockHint(medObj, null);
      }
      return;
    }

    if (batches.length > 0) {
      bSel.value = 'B:0';
      if (bInp) { bInp.value = batches[0].batch; bInp.classList.add('hidden'); }
      if (eEl) eEl.value = batches[0].expiryDate || '';
      rv2UpdateDestrStockHint(medObj, batches[0].qty);
    } else {
      bSel.value = '__CUSTOM__';
      if (bInp) { bInp.value = ''; bInp.classList.remove('hidden'); }
      if (eEl) eEl.value = '';
      rv2UpdateDestrStockHint(medObj, null);
    }
  };

  window.rv2OnDestrBatchSelectChange = function () {
    const medId = document.getElementById('rv2-destr-med')?.value || '';
    const medObj = rv2GetDestrMedObj(medId);
    const bSel = document.getElementById('rv2-destr-batch-select');
    const bInp = document.getElementById('rv2-destr-batch');
    const eEl = document.getElementById('rv2-destr-ed');
    if (!bSel) return;
    const val = String(bSel.value || '');
    if (val === '__CUSTOM__') {
      if (bInp) {
        bInp.classList.remove('hidden');
        bInp.focus();
        if (typeof bInp.select === 'function') bInp.select();
      }
      rv2UpdateDestrStockHint(medObj, null);
      return;
    }
    const opt = bSel.options[bSel.selectedIndex];
    if (!opt || !val) {
      if (bInp) { bInp.value = ''; bInp.classList.add('hidden'); }
      rv2UpdateDestrStockHint(medObj, null);
      return;
    }
    const bVal = opt.getAttribute('data-batch') || '';
    const edVal = (opt.getAttribute('data-ed') || '').slice(0, 10);
    const qVal = Number(opt.getAttribute('data-qty'));
    if (bInp) {
      bInp.value = bVal;
      bInp.classList.add('hidden');
    }
    if (eEl) eEl.value = edVal;
    rv2UpdateDestrStockHint(medObj, Number.isFinite(qVal) ? qVal : null);
  };

  window.rv2FilterDestrMeds = function (selectedId) {
    const sel = document.getElementById('rv2-destr-med');
    if (!sel) return;
    const q = String(document.getElementById('rv2-destr-med-search')?.value || '').trim().toLowerCase();
    const keepId = selectedId !== undefined ? String(selectedId || '') : String(sel.value || '');
    const allMeds = (rv2State.options && rv2State.options.medicines) || [];
    const filtered = q
      ? allMeds.filter(m => String(m.name || '').toLowerCase().includes(q) || String(m.sku || '').toLowerCase().includes(q) || String(m.id || '') === keepId)
      : allMeds;
    const MAX_OPTS = 150;
    const shown = filtered.slice(0, MAX_OPTS);
    if (keepId && !shown.some(m => String(m.id || '') === keepId)) {
      const keepObj = allMeds.find(m => String(m.id || '') === keepId);
      if (keepObj) shown.unshift(keepObj);
    }
    sel.innerHTML = `<option value="">-- Pilih Obat --</option>` + shown.map(m =>
      `<option value="${rv2Esc(m.id)}" data-batch="${rv2Esc(m.batch)}" data-ed="${rv2Esc(m.expiryDate)}" data-stock="${m.stock}" data-buy="${m.buyPrice}" data-unit="${rv2Esc(m.unit)}">${rv2Esc(m.name)} (${rv2Esc(m.sku)}) — Stok ${rv2Int(m.stock)}</option>`
    ).join('') + (filtered.length > MAX_OPTS ? `<option value="" disabled>— Menampilkan ${MAX_OPTS} dari ${rv2Int(filtered.length)} obat, ketik untuk menyaring —</option>` : '');
    if (keepId && [...sel.options].some(o => o.value === keepId)) {
      sel.value = keepId;
    }
  };

  window.rv2OpenDestructionModal = async function (editRow) {
    await rv2LoadOptions(true);
    const modal = document.getElementById('rv2-destruction-modal');
    if (!modal) return;
    const idEl = document.getElementById('rv2-destr-id');
    const titleEl = document.getElementById('rv2-destr-modal-title');
    const searchEl = document.getElementById('rv2-destr-med-search');
    if (searchEl) searchEl.value = '';
    if (editRow && editRow.id) {
      if (idEl) idEl.value = editRow.id;
      if (titleEl) titleEl.textContent = `Edit Pemusnahan Obat (${editRow.doc_no || editRow.id})`;
      window.rv2FilterDestrMeds(editRow.medicine_id || '');
      const dEl = document.getElementById('rv2-destr-date'); if (dEl) dEl.value = String(editRow.date || rv2IsoToday()).slice(0, 10);
      const qEl = document.getElementById('rv2-destr-qty'); if (qEl) qEl.value = String(editRow.qty || 1);
      window.rv2PopulateDestrBatchOptions(editRow.medicine_id || '', editRow.batch, editRow.expiry_date, true);
      const rEl = document.getElementById('rv2-destr-reason'); if (rEl) rEl.value = editRow.reason || 'ED';
      const offEl = document.getElementById('rv2-destr-officer'); if (offEl) offEl.value = editRow.officer || 'Apoteker';
      const wEl = document.getElementById('rv2-destr-witness'); if (wEl) wEl.value = editRow.witness === '-' ? '' : (editRow.witness || '');
      const nEl = document.getElementById('rv2-destr-notes'); if (nEl) nEl.value = editRow.notes || '';
    } else {
      if (idEl) idEl.value = '';
      if (titleEl) titleEl.textContent = 'Catat Pemusnahan Obat (BAP)';
      window.rv2FilterDestrMeds('');
      const dEl = document.getElementById('rv2-destr-date');
      if (dEl) dEl.value = rv2IsoToday();
      ['rv2-destr-batch', 'rv2-destr-ed', 'rv2-destr-witness', 'rv2-destr-notes'].forEach(id => {
        const el = document.getElementById(id); if (el) el.value = '';
      });
      window.rv2PopulateDestrBatchOptions('', '', '', false);
      const qEl = document.getElementById('rv2-destr-qty'); if (qEl) qEl.value = '1';
      const offEl = document.getElementById('rv2-destr-officer'); if (offEl) offEl.value = 'Apoteker';
    }
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  };

  window.rv2RowDestrAction = function (action, rowIdx) {
    const row = rv2State.lastRows[rowIdx];
    if (!row || !row.id) return;
    if (action === 'edit') {
      window.rv2OpenDestructionModal(row);
    } else if (action === 'delete') {
      const doDelete = async () => {
        try {
          const resp = await fetch('/api/reports/destruction/delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: row.id })
          });
          const data = await resp.json();
          if (!resp.ok || !data.ok) {
            if (typeof showToast === 'function') showToast(data.error || 'Gagal menghapus BAP.', 'error');
            return;
          }
          rv2ApplyStockSyncResponse(data);
          if (typeof showToast === 'function') showToast(`BAP ${row.doc_no || row.id} dihapus & stok dikembalikan.`, 'success');
          if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
          else { rv2State.options = null; rv2FetchAndRender(); }
        } catch (_) {
          if (typeof showToast === 'function') showToast('Gagal terhubung ke server.', 'error');
        }
      };
      if (typeof requestConfirmAction === 'function') {
        requestConfirmAction('Hapus Pemusnahan Obat', `Hapus BAP ${row.doc_no || row.id} (${row.medicine_name})? Stok obat akan dikembalikan dan mutasi di Kartu Stok dihapus.`, doDelete, 'danger');
      } else {
        doDelete();
      }
    }
  };

  window.rv2CloseDestructionModal = function () {
    const modal = document.getElementById('rv2-destruction-modal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  };

  window.rv2OnDestrMedChange = function () {
    const sel = document.getElementById('rv2-destr-med');
    if (!sel) return;
    const medId = String(sel.value || '');
    window.rv2PopulateDestrBatchOptions(medId, '', '', false);
  };

  let _rv2DestrInFlight = false;
  window.rv2SubmitDestruction = async function (ev) {
    if (ev) ev.preventDefault();
    if (_rv2DestrInFlight) return;
    const medId = document.getElementById('rv2-destr-med')?.value || '';
    const qty = Math.round(Number(document.getElementById('rv2-destr-qty')?.value || 0) * 10) / 10;
    if (!medId || !Number.isFinite(qty) || qty <= 0) {
      if (typeof showToast === 'function') showToast('Pilih obat dan isi qty > 0.', 'error');
      return;
    }
    const editId = String(document.getElementById('rv2-destr-id')?.value || '').trim();
    const bSel = document.getElementById('rv2-destr-batch-select');
    const bSelVal = String(bSel?.value || '');
    const resolvedBatch = (bSel && bSelVal && bSelVal !== '__CUSTOM__')
      ? String(bSel.options[bSel.selectedIndex]?.getAttribute('data-batch') || '')
      : String(document.getElementById('rv2-destr-batch')?.value || '').trim();
    const payload = {
      id: editId,
      medicine_id: medId,
      date: document.getElementById('rv2-destr-date')?.value || rv2IsoToday(),
      batch: resolvedBatch,
      expiry_date: document.getElementById('rv2-destr-ed')?.value || '',
      qty: qty,
      reason: document.getElementById('rv2-destr-reason')?.value || 'ED',
      officer: document.getElementById('rv2-destr-officer')?.value || 'Apoteker',
      witness: document.getElementById('rv2-destr-witness')?.value || '-',
      notes: document.getElementById('rv2-destr-notes')?.value || '',
      deduct_stock: Boolean(document.getElementById('rv2-destr-deduct')?.checked)
    };
    _rv2DestrInFlight = true;
    const subBtn = document.getElementById('rv2-destr-submit-btn');
    if (subBtn) subBtn.disabled = true;
    try {
      if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
        try { await window.ApotekSQLite.syncNow(); } catch (_) {}
      }
      const endpoint = editId ? '/api/reports/destruction/update' : '/api/reports/destruction';
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        if (typeof showToast === 'function') showToast(data.error || 'Gagal menyimpan BAP pemusnahan.', 'error');
        return;
      }
      rv2ApplyStockSyncResponse(data);
      window.rv2CloseDestructionModal();
      if (typeof showToast === 'function') showToast(editId ? `BAP ${data.doc_no} diperbarui.` : `BAP ${data.doc_no} tersimpan & tercatat di Kartu Stok.`, 'success');
      if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
      else { rv2State.options = null; rv2FetchAndRender(); }
    } catch (_) {
      if (typeof showToast === 'function') showToast('Gagal terhubung ke server.', 'error');
    } finally {
      _rv2DestrInFlight = false;
      if (subBtn) subBtn.disabled = false;
    }
  };

  // === MODAL BAYAR HUTANG PBF ===
  window.rv2ComputeApStatus = function (paidVal, totalVal) {
    const tot = Number(totalVal || 0);
    const paid = Number(paidVal || 0);
    if (paid <= 0) return 'Tempo';
    if (tot > 0 && paid >= tot) return 'Lunas';
    return 'Sebagian';
  };

  window.rv2OnApPaidInput = function () {
    const r = rv2State.activeApRow;
    const stEl = document.getElementById('rv2-ap-status');
    const amtEl = document.getElementById('rv2-ap-paid');
    if (!r || !stEl || !amtEl) return;
    stEl.value = window.rv2ComputeApStatus(amtEl.value, r.total);
  };

  window.rv2OpenApModalByData = function (rObj) {
    if (!rObj || !rObj.id) return;
    rv2State.activeApRow = rObj;
    const modal = document.getElementById('rv2-ap-modal');
    if (!modal) return;
    document.getElementById('rv2-ap-info').textContent = `${rObj.invoice_no || rObj.id} — ${rObj.supplier || 'PBF'} (Total: ${rv2Rp(rObj.total)}, Sisa: ${rv2Rp(rObj.remaining)})`;
    const stEl = document.getElementById('rv2-ap-status');
    const amtEl = document.getElementById('rv2-ap-paid');
    const pmEl = document.getElementById('rv2-ap-method');
    const initPaid = Math.round(Number(rObj.total || 0));
    if (amtEl) amtEl.value = String(initPaid);
    if (stEl) stEl.value = window.rv2ComputeApStatus(initPaid, rObj.total);
    if (pmEl) pmEl.value = 'Tunai';
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  };

  window.rv2OpenApModal = function (rowIdx) {
    const r = rv2State.lastRows[rowIdx];
    if (!r) return;
    window.rv2OpenApModalByData(r);
  };

  window.rv2CloseApModal = function () {
    const modal = document.getElementById('rv2-ap-modal');
    if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
  };

  window.rv2OnApStatusChange = function () {
    window.rv2OnApPaidInput();
  };

  let _rv2ApInFlight = false;
  window.rv2SubmitApPayment = async function (ev) {
    if (ev) ev.preventDefault();
    if (_rv2ApInFlight) return;
    const r = rv2State.activeApRow;
    if (!r) return;
    const paidVal = Number(document.getElementById('rv2-ap-paid')?.value || 0);
    if (!Number.isFinite(paidVal) || paidVal < 0) {
      if (typeof showToast === 'function') showToast('Nominal pembayaran tidak valid.', 'error');
      return;
    }
    const autoStatus = window.rv2ComputeApStatus(paidVal, r.total);
    const payMethod = String(document.getElementById('rv2-ap-method')?.value || 'Tunai').trim() || 'Tunai';
    const actSh = window.__activeEmployeeShift;
    const actShiftId = (actSh && String(actSh.status || 'open').toLowerCase() === 'open' && actSh.id) ? String(actSh.id) : '';
    const payload = {
      id: r.id,
      status: autoStatus,
      paid_amount: paidVal,
      payment_method: payMethod,
      shift_id: actShiftId,
      actor: (typeof getActiveSessionStaffName === 'function' ? getActiveSessionStaffName() : '') || 'Admin/Apoteker'
    };
    _rv2ApInFlight = true;
    const apBtn = document.getElementById('rv2-ap-submit-btn');
    if (apBtn) apBtn.disabled = true;
    try {
      if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
        try { await window.ApotekSQLite.syncNow(); } catch (_) {}
      }
      const resp = await fetch('/api/reports/ap-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        if (typeof showToast === 'function') showToast(data.error || 'Gagal memperbarui pembayaran.', 'error');
        return;
      }
      const stObjAp = (typeof state === 'object' && state) ? state : window.state;
      if (stObjAp && Array.isArray(stObjAp.receivings)) {
        const rcvMatch = stObjAp.receivings.find(x => x && String(x.id) === String(data.id || r.id));
        if (rcvMatch) {
          rcvMatch.paymentStatus = data.status;
          rcvMatch.paidAmount = Number(data.paid_amount || 0);
          rcvMatch.paidDate = data.paid_date || (rcvMatch.paidAmount > 0 && typeof getTodayISO === 'function' ? getTodayISO() : '');
          if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();
          if (window.ApotekSQLite && typeof window.ApotekSQLite.primeStateCache === 'function') {
            window.ApotekSQLite.primeStateCache(stObjAp);
          }
          if (typeof renderReceivingView === 'function') renderReceivingView();
          if (typeof renderSuppliersView === 'function') renderSuppliersView();
          if (typeof renderDashboard === 'function') renderDashboard();
        }
      }
      if (typeof markAllViewsDirty === 'function') markAllViewsDirty();
      rv2State.options = null;
      rv2State.optionsSeq = (rv2State.optionsSeq || 0) + 1;
      rv2State.optionsPromise = null;
      if (typeof window.anv2InvalidateOptions === 'function') {
        try { window.anv2InvalidateOptions(); } catch (_) {}
      }
      window.rv2CloseApModal();
      if (typeof showToast === 'function') showToast(`Pembayaran hutang PBF dicatat (${data.status} • ${data.payment_method || payMethod}).`, 'success');
      if (typeof activeView !== 'undefined' && activeView === 'reports') {
        rv2FetchAndRender();
      }
      if (typeof window.loadShiftsView === 'function') window.loadShiftsView();
      if (typeof updateNotifBadge === 'function') updateNotifBadge(true);
    } catch (_) {
      if (typeof showToast === 'function') showToast('Gagal terhubung ke server.', 'error');
    } finally {
      _rv2ApInFlight = false;
      if (apBtn) apBtn.disabled = false;
    }
  };

  // === MODAL PELUNASAN PIUTANG ===
  window.rv2OnArStatusChange = function () {
    const r = rv2State.activeArRow;
    const stEl = document.getElementById('rv2-ar-status');
    const amtEl = document.getElementById('rv2-ar-paid');
    if (!r || !stEl || !amtEl) return;
    if (stEl.value === 'Lunas') {
      amtEl.value = String(Math.round(Number(r.total || 0)));
    } else if (stEl.value === 'Belum Lunas') {
      amtEl.value = '0';
    }
  };

  window.rv2OnArPaidInput = function () {
    const r = rv2State.activeArRow;
    const stEl = document.getElementById('rv2-ar-status');
    const amtEl = document.getElementById('rv2-ar-paid');
    if (!r || !stEl || !amtEl) return;
    const tot = Number(r.total || 0);
    const val = Number(amtEl.value || 0);
    if (val <= 0) stEl.value = 'Belum Lunas';
    else if (tot > 0 && val >= tot) stEl.value = 'Lunas';
    else stEl.value = 'Sebagian';
  };

  window.rv2OpenArModal = function (rowIdx) {
    const r = rv2State.lastRows[rowIdx];
    if (!r) return;
    rv2State.activeArRow = r;
    const modal = document.getElementById('rv2-ar-modal');
    if (!modal) return;
    document.getElementById('rv2-ar-info').textContent = `${r.invoice_no} — ${r.customer} (Total: ${rv2Rp(r.total)}, Sisa: ${rv2Rp(r.remaining)})`;
    const stEl = document.getElementById('rv2-ar-status');
    const amtEl = document.getElementById('rv2-ar-paid');
    const pmEl = document.getElementById('rv2-ar-method');
    if (stEl) stEl.value = 'Lunas';
    if (amtEl) amtEl.value = String(Math.round(Number(r.total || 0)));
    if (pmEl) pmEl.value = 'Tunai';
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  };

  window.rv2CloseArModal = function () {
    const modal = document.getElementById('rv2-ar-modal');
    if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
  };

  let _rv2ArInFlight = false;
  window.rv2SubmitArPayment = async function (ev) {
    if (ev) ev.preventDefault();
    if (_rv2ArInFlight) return;
    const r = rv2State.activeArRow;
    if (!r) return;
    const paidVal = Number(document.getElementById('rv2-ar-paid')?.value || 0);
    if (!Number.isFinite(paidVal) || paidVal < 0) {
      if (typeof showToast === 'function') showToast('Nominal pelunasan piutang tidak valid.', 'error');
      return;
    }
    const payMethod = String(document.getElementById('rv2-ar-method')?.value || 'Tunai').trim() || 'Tunai';
    const actSh = window.__activeEmployeeShift;
    const actShiftId = (actSh && String(actSh.status || 'open').toLowerCase() === 'open' && actSh.id) ? String(actSh.id) : '';
    const totAr = Number(r.total || 0);
    const autoArSt = paidVal <= 0 ? 'Belum Lunas' : (totAr > 0 && paidVal >= totAr ? 'Lunas' : 'Sebagian');
    const payload = {
      id: r.id,
      status: autoArSt,
      paid_amount: paidVal,
      payment_method: payMethod,
      shift_id: actShiftId,
      actor: (typeof getActiveSessionStaffName === 'function' ? getActiveSessionStaffName() : '') || 'Admin/Kasir'
    };
    _rv2ArInFlight = true;
    const arBtn = document.getElementById('rv2-ar-submit-btn');
    if (arBtn) arBtn.disabled = true;
    try {
      if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
        try { await window.ApotekSQLite.syncNow(); } catch (_) {}
      }
      const resp = await fetch('/api/reports/ar-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        if (typeof showToast === 'function') showToast(data.error || 'Gagal memperbarui piutang.', 'error');
        return;
      }
      const stObjAr = (typeof state === 'object' && state) ? state : window.state;
      if (stObjAr && Array.isArray(stObjAr.transactions)) {
        const txMatch = stObjAr.transactions.find(x => x && String(x.id) === String(data.id || r.id));
        if (txMatch) {
          txMatch.status = data.status;
          txMatch.paidAmount = Number(data.paid_amount || 0);
          txMatch.paidDate = data.paid_date || (txMatch.paidAmount > 0 && typeof getTodayISO === 'function' ? getTodayISO() : '');
          if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();
          if (window.ApotekSQLite && typeof window.ApotekSQLite.primeStateCache === 'function') {
            window.ApotekSQLite.primeStateCache(stObjAr);
          }
          if (typeof renderDashboard === 'function') renderDashboard();
        }
      }
      if (typeof markAllViewsDirty === 'function') markAllViewsDirty();
      rv2State.options = null;
      rv2State.optionsSeq = (rv2State.optionsSeq || 0) + 1;
      rv2State.optionsPromise = null;
      if (typeof window.anv2InvalidateOptions === 'function') {
        try { window.anv2InvalidateOptions(); } catch (_) {}
      }
      window.rv2CloseArModal();
      if (typeof showToast === 'function') showToast(`Pelunasan piutang dicatat (${data.status} • ${data.payment_method || payMethod}).`, 'success');
      if (typeof activeView !== 'undefined' && activeView === 'reports') {
        rv2FetchAndRender();
      }
      if (typeof window.loadShiftsView === 'function') window.loadShiftsView();
      if (typeof updateNotifBadge === 'function') updateNotifBadge(true);
    } catch (_) {
      if (typeof showToast === 'function') showToast('Gagal terhubung ke server.', 'error');
    } finally {
      _rv2ArInFlight = false;
      if (arBtn) arBtn.disabled = false;
    }
  };

  // === QUICK PRESET STRIP UNTUK REKAP TRANSAKSI & REKAP RESEP ===
  function rv2InjectRecapPreset(sectionId, fromId, toId, renderFnName) {
    const sec = document.getElementById(sectionId);
    const fromEl = document.getElementById(fromId);
    if (!sec || !fromEl || sec.querySelector('.rv2-quick-presets')) return;
    const gridParent = fromEl.closest('.grid');
    if (!gridParent || !gridParent.parentElement) return;
    const strip = document.createElement('div');
    strip.className = 'rv2-quick-presets flex flex-wrap items-center gap-1.5';
    const items = [
      ['today', 'Hari Ini'],
      ['7d', '7 Hari'],
      ['30d', '30 Hari'],
      ['this_month', 'Bulan Ini'],
      ['all', 'Semua']
    ];
    strip.innerHTML = `<span class="text-[11px] font-semibold text-slate-500 mr-0.5">Periode Cepat:</span>` + items.map(([k, lbl]) =>
      `<button type="button" data-qpreset="${k}" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-brand-600 hover:text-white text-slate-600 dark:text-slate-300 transition">${lbl}</button>`
    ).join('');
    strip.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-qpreset');
        const rng = rv2ApplyPresetRange(key);
        const f = document.getElementById(fromId);
        const t = document.getElementById(toId);
        const fd = document.getElementById(fromId + '-display');
        const td = document.getElementById(toId + '-display');
        if (f) f.value = rng.from;
        if (t) t.value = rng.to;
        if (fd) fd.value = rv2IsoToDdmm(rng.from);
        if (td) td.value = rv2IsoToDdmm(rng.to);
        if (typeof window[renderFnName] === 'function') window[renderFnName]();
      });
    });
    gridParent.parentElement.insertBefore(strip, gridParent);
  }

  document.addEventListener('DOMContentLoaded', () => {
    rv2InjectRecapPreset('recap-main-panel', 'recap-date-from', 'recap-date-to', 'renderRecapsView');
    rv2InjectRecapPreset('recap-prescription-panel', 'rx-recap-date-from', 'rx-recap-date-to', 'renderPrescriptionRecapView');
    rv2RenderNav();
    rv2SyncDateInputs();
  });
})();
