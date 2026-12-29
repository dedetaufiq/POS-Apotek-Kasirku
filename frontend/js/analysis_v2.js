/* ==========================================================================
 * MODUL ANALISIS V2 — 3 Kategori, 10 Sub-Menu (Server-Side SQLite Engine)
 * ========================================================================== */
(function () {
  'use strict';

  const ANV2_CATEGORIES = [
    {
      id: 'produk_stok',
      label: 'Produk & Stok',
      tabs: [
        { id: 'pareto', label: 'Pareto / ABC' },
        { id: 'profitabilitas', label: 'Profitabilitas' },
        { id: 'tor', label: 'Perputaran (TOR)' },
        { id: 'harga_pbf', label: 'Harga & PBF' }
      ]
    },
    {
      id: 'penjualan',
      label: 'Penjualan',
      tabs: [
        { id: 'tren_omzet', label: 'Tren Omzet' },
        { id: 'jam_sibuk', label: 'Jam Sibuk' },
        { id: 'basket_size', label: 'Basket Size' },
        { id: 'repeat_order', label: 'Repeat Order' }
      ]
    },
    {
      id: 'sdm_mitra',
      label: 'SDM & Mitra',
      tabs: [
        { id: 'performa_kasir', label: 'Performa Kasir' },
        { id: 'performa_dokter', label: 'Performa Dokter' }
      ]
    }
  ];

  const anv2State = {
    category: 'produk_stok',
    tab: 'pareto',
    limit: 50,
    offset: 0,
    total: 0,
    filters: {
      range_days: '30',
      abc_class: '',
      category: '',
      sort_by: 'laba_desc',
      tor_period: 'bulanan',
      compare_mode: 'bulanan',
      dow: '',
      payment_method: '',
      sale_kind: '',
      routine_group: '',
      shift: '',
      doctor: '',
      date_from: '',
      date_to: '',
      q: ''
    },
    options: null,
    optionsPromise: null,
    optionsSeq: 0,
    reqSeq: 0,
    searchTimer: null
  };

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function fmtRp(n) {
    const num = Number(n || 0);
    return 'Rp ' + Math.round(num).toLocaleString('id-ID');
  }

  function fmtInt(n) {
    const num = Math.round((Number(n) || 0) * 10) / 10;
    return num.toLocaleString('id-ID', { maximumFractionDigits: 1 });
  }

  async function ensureOptions(force) {
    if (anv2State.options && !force) return anv2State.options;
    if (anv2State.optionsPromise && !force) return anv2State.optionsPromise;
    const seq = (anv2State.optionsSeq = (anv2State.optionsSeq || 0) + 1);
    const p = (async () => {
      try {
        const resp = await fetch('/api/analysis/options', { cache: 'no-store' });
        const data = await resp.json();
        if (data && data.ok && seq === anv2State.optionsSeq) {
          anv2State.options = data;
        }
      } catch (_) {} finally {
        if (seq === anv2State.optionsSeq) anv2State.optionsPromise = null;
      }
      return anv2State.options || { categories: [], paymentMethods: [], routineGroups: [], doctors: [], shifts: ['Pagi', 'Sore', 'Malam'] };
    })();
    anv2State.optionsPromise = p;
    return p;
  }

  window.anv2InvalidateOptions = function () {
    anv2State.options = null;
    anv2State.optionsSeq = (anv2State.optionsSeq || 0) + 1;
    anv2State.optionsPromise = null;
  };

  window.anv2RefreshAfterSync = function () {
    window.anv2InvalidateOptions();
    if (typeof activeView !== 'undefined' && activeView === 'analysis') {
      window.anv2Render(true);
    }
  };

  window.anv2SyncSidebarActive = function (isAnalysisActive) {
    const active = typeof isAnalysisActive === 'boolean'
      ? isAnalysisActive
      : (typeof activeView !== 'undefined' && activeView === 'analysis');
    document.querySelectorAll('.anv2-nav-cat-btn').forEach(btn => {
      const isCat = active && btn.getAttribute('data-anv2-nav') === anv2State.category;
      btn.classList.toggle('bg-brand-50', isCat);
      btn.classList.toggle('dark:bg-brand-950/50', isCat);
      btn.classList.toggle('text-brand-700', isCat);
      btn.classList.toggle('dark:text-brand-300', isCat);
      btn.classList.toggle('font-bold', isCat);
    });
  };

  function renderNav() {
    const catSel = document.getElementById('anv2-category-select');
    if (catSel) {
      if (catSel.options.length !== ANV2_CATEGORIES.length) {
        catSel.innerHTML = ANV2_CATEGORIES.map(c =>
          `<option value="${esc(c.id)}">${esc(c.label)}</option>`
        ).join('');
      }
      catSel.value = anv2State.category;
    }
    const subBox = document.getElementById('anv2-submenu-tabs');
    if (!subBox) return;
    const catObj = ANV2_CATEGORIES.find(c => c.id === anv2State.category) || ANV2_CATEGORIES[0];
    subBox.innerHTML = catObj.tabs.map(t => {
      const active = t.id === anv2State.tab;
      const cls = active
        ? 'px-3 py-1 rounded-lg text-xs font-bold bg-emerald-600 text-white shadow-sm transition'
        : 'px-3 py-1 rounded-lg text-xs font-semibold bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-400 transition';
      return `<button type="button" onclick="window.anv2SetTab('${t.id}')" class="${cls}">${esc(t.label)}</button>`;
    }).join('');
    window.anv2SyncSidebarActive();
  }

  function renderFilters(opts) {
    const box = document.getElementById('anv2-filters-bar');
    if (!box) return;
    const f = anv2State.filters;
    const tab = anv2State.tab;
    const catOpts = `<option value="">Semua Kategori</option>` + (opts.categories || []).map(c => `<option value="${esc(c)}" ${f.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('');
    const pmOpts = `<option value="">Semua Metode</option>` + (opts.paymentMethods || []).map(c => `<option value="${esc(c)}" ${f.payment_method === c ? 'selected' : ''}>${esc(c)}</option>`).join('');
    const rtOpts = `<option value="">Semua Obat Rutin</option>` + (opts.routineGroups || []).map(c => `<option value="${esc(c)}" ${f.routine_group === c ? 'selected' : ''}>${esc(c)}</option>`).join('');
    const docOpts = `<option value="">Semua Dokter</option>` + (opts.doctors || []).map(c => `<option value="${esc(c)}" ${f.doctor === c ? 'selected' : ''}>${esc(c)}</option>`).join('');
    const clsSel = 'rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs font-semibold';
    const datePair = `
      <input type="date" value="${esc(f.date_from)}" onchange="window.anv2SetFilter('date_from', this.value)" class="${clsSel}" title="Dari Tanggal" />
      <span class="text-xs text-slate-400">s/d</span>
      <input type="date" value="${esc(f.date_to)}" onchange="window.anv2SetFilter('date_to', this.value)" class="${clsSel}" title="Sampai Tanggal" />`;
    let html = '';
    if (tab === 'pareto') {
      const presets = ['7', '14', '30', '60', '90', '180', '365'];
      const curDays = String(f.range_days || (typeof getMinMaxGlobalParams === 'function' ? getMinMaxGlobalParams().avgDays : 30));
      const isPreset = presets.includes(curDays);
      html = `
        <select id="anv2-pareto-days-select" onchange="if(this.value!=='__custom__'){ window.anv2SetParetoRangeDays(this.value); } else { document.getElementById('anv2-pareto-days-input')?.focus(); }" class="${clsSel}" title="Preset periode hari Pareto & Rata-rata Stok">
          <option value="7" ${curDays === '7' ? 'selected' : ''}>7 Hari</option>
          <option value="14" ${curDays === '14' ? 'selected' : ''}>14 Hari</option>
          <option value="30" ${curDays === '30' ? 'selected' : ''}>30 Hari</option>
          <option value="60" ${curDays === '60' ? 'selected' : ''}>60 Hari</option>
          <option value="90" ${curDays === '90' ? 'selected' : ''}>90 Hari</option>
          <option value="180" ${curDays === '180' ? 'selected' : ''}>180 Hari</option>
          <option value="365" ${curDays === '365' ? 'selected' : ''}>365 Hari</option>
          <option value="__custom__" ${!isPreset ? 'selected' : ''}>Custom (${esc(curDays)} hr)</option>
        </select>
        <div class="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs" title="Isi bebas jumlah hari (1–365), otomatis sinkron ke Defekta & Perencanaan Stok">
          <input id="anv2-pareto-days-input" type="number" min="1" max="365" step="1" value="${esc(curDays)}"
            onchange="window.anv2SetParetoRangeDays(this.value)"
            onkeydown="if(event.key==='Enter'){ event.preventDefault(); window.anv2SetParetoRangeDays(this.value); }"
            class="w-14 bg-transparent text-xs font-bold text-center tabular-nums focus:outline-none" />
          <span class="text-[11px] text-slate-500">hr</span>
        </div>
        <select onchange="window.anv2SetFilter('category', this.value)" class="${clsSel}">${catOpts}</select>
        <select onchange="window.anv2SetFilter('abc_class', this.value)" class="${clsSel}">
          <option value="">Semua Kelas</option>
          <option value="A" ${f.abc_class === 'A' ? 'selected' : ''}>Kelas A</option>
          <option value="B" ${f.abc_class === 'B' ? 'selected' : ''}>Kelas B</option>
          <option value="C" ${f.abc_class === 'C' ? 'selected' : ''}>Kelas C</option>
          <option value="Dead Stock" ${f.abc_class === 'Dead Stock' ? 'selected' : ''}>Dead Stock</option>
        </select>`;
    } else if (tab === 'profitabilitas') {
      html = `${datePair}
        <select onchange="window.anv2SetFilter('category', this.value)" class="${clsSel}">${catOpts}</select>
        <select onchange="window.anv2SetFilter('sort_by', this.value)" class="${clsSel}">
          <option value="laba_desc" ${f.sort_by === 'laba_desc' ? 'selected' : ''}>Laba (Rp) Tertinggi</option>
          <option value="laba_asc" ${f.sort_by === 'laba_asc' ? 'selected' : ''}>Laba (Rp) Terendah</option>
          <option value="margin_desc" ${f.sort_by === 'margin_desc' ? 'selected' : ''}>Margin (%) Tertinggi</option>
          <option value="margin_asc" ${f.sort_by === 'margin_asc' ? 'selected' : ''}>Margin (%) Terendah</option>
        </select>`;
    } else if (tab === 'tor') {
      html = `
        <select onchange="window.anv2SetFilter('tor_period', this.value)" class="${clsSel}">
          <option value="bulanan" ${f.tor_period === 'bulanan' ? 'selected' : ''}>Bulanan (30 hr)</option>
          <option value="kuartalan" ${f.tor_period === 'kuartalan' ? 'selected' : ''}>Kuartalan (90 hr)</option>
          <option value="tahunan" ${f.tor_period === 'tahunan' ? 'selected' : ''}>Tahunan (365 hr)</option>
        </select>
        <select onchange="window.anv2SetFilter('category', this.value)" class="${clsSel}">${catOpts}</select>`;
    } else if (tab === 'harga_pbf') {
      html = `${datePair}`;
    } else if (tab === 'tren_omzet') {
      html = `
        <select onchange="window.anv2SetFilter('compare_mode', this.value)" class="${clsSel}">
          <option value="harian" ${f.compare_mode === 'harian' ? 'selected' : ''}>Harian</option>
          <option value="bulanan" ${f.compare_mode === 'bulanan' ? 'selected' : ''}>Bulanan</option>
          <option value="yoy" ${f.compare_mode === 'yoy' ? 'selected' : ''}>YoY (Tahunan)</option>
        </select>
        <select onchange="window.anv2SetFilter('category', this.value)" class="${clsSel}">${catOpts}</select>
        ${datePair}`;
    } else if (tab === 'jam_sibuk') {
      html = `${datePair}
        <select onchange="window.anv2SetFilter('dow', this.value)" class="${clsSel}">
          <option value="">Semua Hari</option>
          <option value="1" ${f.dow === '1' ? 'selected' : ''}>Senin</option>
          <option value="2" ${f.dow === '2' ? 'selected' : ''}>Selasa</option>
          <option value="3" ${f.dow === '3' ? 'selected' : ''}>Rabu</option>
          <option value="4" ${f.dow === '4' ? 'selected' : ''}>Kamis</option>
          <option value="5" ${f.dow === '5' ? 'selected' : ''}>Jumat</option>
          <option value="6" ${f.dow === '6' ? 'selected' : ''}>Sabtu</option>
          <option value="0" ${f.dow === '0' ? 'selected' : ''}>Minggu</option>
        </select>`;
    } else if (tab === 'basket_size') {
      html = `${datePair}
        <select onchange="window.anv2SetFilter('payment_method', this.value)" class="${clsSel}">${pmOpts}</select>
        <select onchange="window.anv2SetFilter('sale_kind', this.value)" class="${clsSel}">
          <option value="">Semua Jenis</option>
          <option value="reguler" ${f.sale_kind === 'reguler' ? 'selected' : ''}>Reguler</option>
          <option value="resep" ${f.sale_kind === 'resep' ? 'selected' : ''}>Resep</option>
        </select>`;
    } else if (tab === 'repeat_order') {
      html = `
        <select onchange="window.anv2SetFilter('routine_group', this.value)" class="${clsSel}">${rtOpts}</select>
        <span class="text-[11px] font-semibold text-slate-500">Tgl Terakhir:</span>
        ${datePair}`;
    } else if (tab === 'performa_kasir') {
      html = `${datePair}
        <select onchange="window.anv2SetFilter('shift', this.value)" class="${clsSel}">
          <option value="">Semua Shift</option>
          <option value="Pagi" ${f.shift === 'Pagi' ? 'selected' : ''}>Pagi</option>
          <option value="Sore" ${f.shift === 'Sore' ? 'selected' : ''}>Sore</option>
          <option value="Malam" ${f.shift === 'Malam' ? 'selected' : ''}>Malam</option>
        </select>`;
    } else if (tab === 'performa_dokter') {
      html = `${datePair}
        <select onchange="window.anv2SetFilter('doctor', this.value)" class="${clsSel}">${docOpts}</select>`;
    }
    const searchPh = (tab === 'tren_omzet' || tab === 'jam_sibuk' || tab === 'basket_size')
      ? 'Cari nama obat / SKU / no. nota / pelanggan...'
      : 'Cari nama / SKU / kata kunci...';
    html += `<input type="text" value="${esc(f.q)}" oninput="window.anv2OnSearch(this.value)" placeholder="${searchPh}" class="flex-1 min-w-[11rem] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500" />`;
    html += `<button type="button" onclick="window.anv2ResetFilters()" class="rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 px-3 py-1.5 text-xs font-semibold">Reset</button>`;
    box.innerHTML = html;
  }

  function renderChart(chart) {
    const wrap = document.getElementById('anv2-chart-wrap');
    if (!wrap) return;
    if (!chart || !chart.labels || !chart.labels.length) {
      wrap.classList.add('hidden');
      wrap.innerHTML = '';
      return;
    }
    wrap.classList.remove('hidden');
    const labels = chart.labels;
    const vals = chart.values.map(v => Number(v || 0));
    const maxAbsV = Math.max(1, ...vals.map(v => Math.abs(v)));
    const maxLen = Math.max(...labels.map(l => String(l || '').length));
    const W = 790;
    const stepEst = (W - 78) / labels.length;
    const rotate = (labels.length > 6 && maxLen > 7) || (maxLen * 5.2 > stepEst * 0.92);
    const padL = rotate ? 58 : 20;
    const padR = 20;
    const padT = 18;
    const padB = rotate ? 64 : 32;
    const H = rotate ? 216 : 184;
    const innerW = W - padL - padR;
    const innerH = H - padT - padB;
    const step = innerW / labels.length;
    const bw = Math.max(10, Math.min(44, step * 0.62));
    const maxChars = rotate ? 14 : Math.max(8, Math.floor((step * 0.9) / 5.2));
    const trunc = (s, n) => {
      const str = String(s || '');
      return str.length > n ? str.slice(0, n - 1).trimEnd() + '…' : str;
    };
    const bars = labels.map((lbl, i) => {
      const v = vals[i];
      const bh = Math.max(2, (Math.abs(v) / maxAbsV) * innerH);
      const x = padL + i * step + (step - bw) / 2;
      const y = padT + innerH - bh;
      const cx = x + bw / 2;
      const fillColor = v < 0 ? '#e11d48' : '#0d9488';
      const titleTxt = chart.unit === 'Rp' ? fmtRp(v) : `${fmtInt(v)} ${chart.unit || ''}`;
      const shortLbl = trunc(lbl, maxChars);
      const lblY = rotate ? (padT + innerH + 12) : (H - 12);
      const textEl = rotate
        ? `<text x="${(cx + 3).toFixed(1)}" y="${lblY.toFixed(1)}" text-anchor="end" font-size="9" fill="#64748b" transform="rotate(-32 ${(cx + 3).toFixed(1)} ${lblY.toFixed(1)})">${esc(shortLbl)}</text>`
        : `<text x="${cx.toFixed(1)}" y="${lblY.toFixed(1)}" text-anchor="middle" font-size="9" fill="#64748b">${esc(shortLbl)}</text>`;
      return `<g><rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="4" fill="${fillColor}"><title>${esc(lbl)}: ${esc(titleTxt)}</title></rect>${textEl}</g>`;
    }).join('');
    wrap.innerHTML = `
      <div class="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3">
        <div class="text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">${esc(chart.title || 'Grafik')}</div>
        <svg viewBox="0 0 ${W} ${H}" class="w-full ${rotate ? 'h-48' : 'h-40'}">${bars}</svg>
      </div>`;
  }

  function renderBadge(txt) {
    const t = String(txt || '-');
    const low = t.toLowerCase();
    let cls = 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
    if (['a', 'cepat', 'termurah', 'resep', 'pagi'].includes(low)) cls = 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300';
    else if (['b', 'normal', 'stabil', 'sore'].includes(low)) cls = 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300';
    else if (['dead stock', 'mandek', 'lambat', 'termahal', 'malam'].includes(low)) cls = 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300';
    return `<span class="inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold ${cls}">${esc(t)}</span>`;
  }

  async function fetchAndRender() {
    const seq = ++anv2State.reqSeq;
    const tbody = document.getElementById('anv2-tbody');
    if (tbody) tbody.innerHTML = `<tr><td colspan="12" class="py-8 text-center text-xs text-slate-500">Memuat data analisis...</td></tr>`;
    try {
      const st = window.__LAST_APOTEK_DB_STATUS__;
      if (st && (st.syncing || st.hasPending) && window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
        await window.ApotekSQLite.syncNow();
        if (seq !== anv2State.reqSeq) return;
      }
    } catch (_) {}
    const qs = new URLSearchParams({ tab: anv2State.tab, limit: String(anv2State.limit), offset: String(anv2State.offset) });
    Object.entries(anv2State.filters).forEach(([k, v]) => {
      if (v !== '' && v != null) qs.set(k, String(v));
    });
    try {
      const resp = await fetch('/api/analysis/query?' + qs.toString(), { cache: 'no-store' });
      const data = await resp.json();
      if (seq !== anv2State.reqSeq) return;
      if (!data || !data.ok) {
        if (tbody) tbody.innerHTML = `<tr><td colspan="12" class="py-8 text-center text-xs text-rose-600">${esc(data && data.error || 'Gagal memuat analisis.')}</td></tr>`;
        return;
      }
      anv2State.total = Number(data.total || 0);
      const subEl = document.getElementById('anv2-subtitle');
      if (subEl) subEl.textContent = data.subtitle || '';
      const headingEl = document.getElementById('anv2-table-heading');
      if (headingEl) headingEl.textContent = data.title || 'Analisis';
      const cntEl = document.getElementById('anv2-row-count');
      if (cntEl) cntEl.textContent = `${fmtInt(anv2State.total)} baris`;

      const cardsEl = document.getElementById('anv2-cards');
      if (cardsEl) {
        cardsEl.innerHTML = (data.cards || []).map(c => {
          const valCls = c.tone === 'brand' ? 'text-brand-600 dark:text-brand-400' : (c.tone === 'emerald' ? 'text-emerald-600 dark:text-emerald-400' : (c.tone === 'rose' ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'));
          return `<div class="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3"><div class="text-[11px] font-semibold text-slate-500">${esc(c.label)}</div><div class="text-sm sm:text-base font-extrabold tabular-nums mt-0.5 ${valCls}">${esc(c.value)}</div></div>`;
        }).join('');
      }

      renderChart(data.chart);

      const headers = data.headers || [];
      const thead = document.getElementById('anv2-thead');
      if (thead) {
        thead.innerHTML = `<tr><th class="py-2 px-2 text-center w-10">No</th>` + headers.map(h => `<th class="py-2 px-2 text-${esc(h.align || 'left')}">${esc(h.label)}</th>`).join('') + `</tr>`;
      }
      const rows = data.rows || [];
      if (tbody) {
        if (!rows.length) {
          tbody.innerHTML = `<tr><td colspan="${headers.length + 1}" class="py-8 text-center text-xs text-slate-500">Tidak ada data pada filter yang dipilih.</td></tr>`;
        } else {
          tbody.innerHTML = rows.map((r, i) => {
            const no = anv2State.offset + i + 1;
            const tds = headers.map(h => {
              const v = r[h.key];
              let cell = esc(v == null || v === '' ? '-' : v);
              let extraCls = '';
              if (h.kind === 'money') {
                const isNumM = (typeof v === 'number') || (v !== '' && v !== '-' && v !== null && v !== undefined && Number.isFinite(Number(v)));
                if (isNumM) {
                  cell = fmtRp(v);
                  if (Number(v) < 0) extraCls = ' text-rose-600 dark:text-rose-400';
                } else {
                  cell = esc(v == null || v === '' ? '-' : v);
                  extraCls = ' text-slate-400';
                }
              } else if (h.kind === 'pct') {
                const pNum = Number(v || 0);
                cell = `${pNum.toFixed(1)}%`;
                if (pNum < 0) extraCls = ' text-rose-600 dark:text-rose-400';
              } else if ((h.kind === 'int' || h.kind === 'num') && typeof v === 'number') {
                cell = fmtInt(v);
              } else if (h.kind === 'badge') {
                cell = renderBadge(v);
              }
              return `<td class="py-2 px-2 text-${esc(h.align || 'left')} tabular-nums${extraCls}">${cell}</td>`;
            }).join('');
            return `<tr class="hover:bg-slate-50 dark:hover:bg-slate-800/50"><td class="py-2 px-2 text-center text-slate-500 tabular-nums">${no}</td>${tds}</tr>`;
          }).join('');
        }
      }

      const tfoot = document.getElementById('anv2-tfoot');
      if (tfoot) {
        const tr = data.totals_row;
        if (tr && typeof tr === 'object') {
          tfoot.innerHTML = `<tr><td></td>` + headers.map(h => {
            if (!(h.key in tr)) return `<td></td>`;
            const v = tr[h.key];
            let txt = esc(v);
            if (h.kind === 'money' && typeof v === 'number') txt = fmtRp(v);
            else if (h.kind === 'pct' && typeof v === 'number') txt = `${v.toFixed(1)}%`;
            else if ((h.kind === 'int' || h.kind === 'num') && typeof v === 'number') txt = fmtInt(v);
            return `<td class="py-2 px-2 text-${esc(h.align || 'left')} tabular-nums">${txt}</td>`;
          }).join('') + `</tr>`;
        } else {
          tfoot.innerHTML = '';
        }
      }

      const pBar = document.getElementById('anv2-pagination');
      if (pBar) {
        const total = anv2State.total || 0;
        const limit = anv2State.limit || 50;
        const totalPages = Math.max(1, Math.ceil(total / limit));
        const curPage = Math.min(totalPages, Math.floor(anv2State.offset / limit) + 1);
        const startItem = total === 0 ? 0 : anv2State.offset + 1;
        const endItem = Math.min(total, anv2State.offset + limit);
        pBar.innerHTML = `<div class="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
          <div class="flex flex-wrap items-center gap-2">
            <span class="whitespace-nowrap">Menampilkan <b class="tabular-nums">${fmtInt(startItem)}–${fmtInt(endItem)}</b> dari <b class="tabular-nums">${fmtInt(total)}</b> baris</span>
            <select onchange="window.anv2SetLimit(this.value)" class="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-semibold whitespace-nowrap">
              ${[25, 50, 100, 200].map(sz => `<option value="${sz}"${sz === limit ? ' selected' : ''}>${sz} / hal</option>`).join('')}
            </select>
          </div>
          <div class="flex flex-wrap items-center gap-1.5">
            <button type="button" ${curPage <= 1 ? 'disabled' : ''} onclick="window.anv2GoPage(1)" class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">« Awal</button>
            <button type="button" ${curPage <= 1 ? 'disabled' : ''} onclick="window.anv2GoPage(${curPage - 1})" class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">‹ Sebelumnya</button>
            <span class="px-2 font-bold tabular-nums whitespace-nowrap">Hal ${fmtInt(curPage)} / ${fmtInt(totalPages)}</span>
            <button type="button" ${curPage >= totalPages ? 'disabled' : ''} onclick="window.anv2GoPage(${curPage + 1})" class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">Berikutnya ›</button>
            <button type="button" ${curPage >= totalPages ? 'disabled' : ''} onclick="window.anv2GoPage(${totalPages})" class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">Akhir »</button>
          </div>
        </div>`;
      }
    } catch (_) {
      if (seq !== anv2State.reqSeq) return;
      if (tbody) tbody.innerHTML = `<tr><td colspan="12" class="py-8 text-center text-xs text-rose-600">Gagal terhubung ke server lokal.</td></tr>`;
    }
  }

  window.anv2SetCategory = function (catId) {
    const found = ANV2_CATEGORIES.find(c => c.id === catId);
    if (!found) return;
    anv2State.category = found.id;
    anv2State.tab = found.tabs[0].id;
    anv2State.offset = 0;
    window.anv2Render();
  };

  window.anv2SetTab = function (tabId) {
    anv2State.tab = tabId;
    anv2State.offset = 0;
    window.anv2Render();
  };

  window.anv2OpenTab = function (catId, tabId) {
    const found = ANV2_CATEGORIES.find(c => c.id === catId)
      || ANV2_CATEGORIES.find(c => c.tabs.some(t => t.id === tabId));
    if (found) {
      anv2State.category = found.id;
      const validTab = found.tabs.some(t => t.id === tabId) ? tabId : found.tabs[0].id;
      anv2State.tab = validTab;
    }
    anv2State.offset = 0;
    window.anv2Render();
  };

  window.syncParetoRangeDaysFromPlanning = function (daysVal, shouldRefetch) {
    const d = Math.max(1, Math.min(365, Math.round(Number(daysVal) || 30)));
    anv2State.filters.range_days = String(d);
    anv2State.filters.date_from = '';
    anv2State.filters.date_to = '';
    const inp = document.getElementById('anv2-pareto-days-input');
    if (inp) inp.value = String(d);
    const sel = document.getElementById('anv2-pareto-days-select');
    if (sel) {
      const hasOpt = Array.from(sel.options).some(o => o.value === String(d));
      sel.value = hasOpt ? String(d) : '__custom__';
      const customOpt = Array.from(sel.options).find(o => o.value === '__custom__');
      if (customOpt) customOpt.textContent = `Custom (${d} hr)`;
    }
    if (shouldRefetch && anv2State.tab === 'pareto') {
      anv2State.offset = 0;
      window.anv2Render(false);
    }
  };

  window.anv2SetParetoRangeDays = async function (val) {
    const d = Math.max(1, Math.min(365, Math.round(Number(val) || 30)));
    anv2State.filters.range_days = String(d);
    anv2State.filters.date_from = '';
    anv2State.filters.date_to = '';
    anv2State.offset = 0;
    if (typeof window.applyUnifiedPlanningParams === 'function') {
      try {
        await window.applyUnifiedPlanningParams('pareto', { avgDays: d }, { silent: true });
      } catch (_) {}
    }
    if (typeof showToast === 'function') {
      showToast(`Periode Pareto & Rata-rata Stok disinkronkan ke ${d} hari.`, 'success');
    }
    window.anv2Render(false);
  };

  window.anv2SetFilter = function (key, val) {
    if (key === 'range_days' && anv2State.tab === 'pareto') {
      window.anv2SetParetoRangeDays(val);
      return;
    }
    anv2State.filters[key] = val;
    if ((key === 'date_from' || key === 'date_to') && anv2State.filters.date_from && anv2State.filters.date_to && anv2State.filters.date_from > anv2State.filters.date_to) {
      if (typeof showToast === 'function') showToast('Tanggal awal tidak boleh lebih besar dari tanggal akhir.', 'error');
      return;
    }
    anv2State.offset = 0;
    fetchAndRender();
  };

  window.anv2OnSearch = function (val) {
    anv2State.filters.q = val;
    anv2State.offset = 0;
    clearTimeout(anv2State.searchTimer);
    anv2State.searchTimer = setTimeout(fetchAndRender, 250);
  };

  window.anv2ResetFilters = function () {
    const syncedAvg = (typeof getMinMaxGlobalParams === 'function') ? String(getMinMaxGlobalParams().avgDays || 30) : '30';
    anv2State.filters = {
      range_days: syncedAvg, abc_class: '', category: '', sort_by: 'laba_desc',
      tor_period: 'bulanan', compare_mode: 'bulanan', dow: '',
      payment_method: '', sale_kind: '', routine_group: '',
      shift: '', doctor: '', date_from: '', date_to: '', q: ''
    };
    anv2State.offset = 0;
    window.anv2Render();
  };

  window.anv2GoPage = function (page) {
    const totalPages = Math.max(1, Math.ceil(anv2State.total / anv2State.limit));
    const p = Math.max(1, Math.min(totalPages, page));
    anv2State.offset = (p - 1) * anv2State.limit;
    fetchAndRender();
  };

  window.anv2SetLimit = function (val) {
    anv2State.limit = Math.max(10, Math.min(200, Number(val) || 50));
    anv2State.offset = 0;
    fetchAndRender();
  };

  let _anv2ExcelInFlight = false;
  window.anv2ExportExcel = async function () {
    if (_anv2ExcelInFlight) return;
    if (anv2State.filters.date_from && anv2State.filters.date_to && anv2State.filters.date_from > anv2State.filters.date_to) {
      if (typeof showToast === 'function') showToast('Tanggal awal tidak boleh lebih besar dari tanggal akhir.', 'error');
      return;
    }
    _anv2ExcelInFlight = true;
    if (typeof showToast === 'function') showToast('Menyiapkan file Excel analisis (.xlsx)...', 'info');
    try {
      if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
        try { await window.ApotekSQLite.syncNow(); } catch (_) {}
      }
      const resp = await fetch('/api/analysis/export-excel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tab: anv2State.tab, params: anv2State.filters })
      });
      const ct = (resp.headers.get('content-type') || '').toLowerCase();
      if (ct.includes('application/json')) {
        const data = await resp.json();
        if (!resp.ok || !data.ok) {
          if (typeof showToast === 'function') showToast(data.error || 'Gagal export Excel analisis.', 'error');
        } else if (data.cancelled) {
          if (typeof showToast === 'function') showToast('Penyimpanan file dibatalkan.', 'info');
        } else {
          if (typeof showToast === 'function') showToast(`Excel tersimpan: ${data.savedPath || data.filename}`, 'success');
        }
        return;
      }
      if (!resp.ok) {
        if (typeof showToast === 'function') showToast('Gagal export Excel analisis.', 'error');
        return;
      }
      const blob = await resp.blob();
      const cd = resp.headers.get('content-disposition') || '';
      const m = cd.match(/filename="?([^"]+)"?/i);
      const fname = m ? m[1] : `Analisis_${anv2State.tab}.xlsx`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fname;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2500);
      if (typeof showToast === 'function') showToast(`Excel diunduh: ${fname}`, 'success');
    } catch (_) {
      if (typeof showToast === 'function') showToast('Gagal terhubung ke server.', 'error');
    } finally {
      _anv2ExcelInFlight = false;
    }
  };

  let _anv2PdfInFlight = false;
  window.anv2ExportPdf = async function () {
    if (_anv2PdfInFlight) return;
    if (anv2State.filters.date_from && anv2State.filters.date_to && anv2State.filters.date_from > anv2State.filters.date_to) {
      if (typeof showToast === 'function') showToast('Tanggal awal tidak boleh lebih besar dari tanggal akhir.', 'error');
      return;
    }
    _anv2PdfInFlight = true;
    if (typeof showToast === 'function') showToast('Menyiapkan file PDF analisis...', 'info');
    try {
      if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
        try { await window.ApotekSQLite.syncNow(); } catch (_) {}
      }
      const resp = await fetch('/api/analysis/export-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tab: anv2State.tab, params: anv2State.filters })
      });
      const data = await resp.json();
      if (!resp.ok || !data || !data.ok) {
        if (typeof showToast === 'function') showToast((data && data.error) || 'Gagal export PDF analisis.', 'error');
        return;
      }
      if (data.cancelled) {
        if (typeof showToast === 'function') showToast('Export PDF dibatalkan.', 'info');
      } else if (data.savedPath) {
        if (typeof showToast === 'function') showToast(`PDF berhasil disimpan & dibuka: ${data.filename || data.savedPath}`, 'success');
      } else if (data.fallbackHtml) {
        if (typeof openStyledPrintSheet === 'function') {
          await openStyledPrintSheet(data.fallbackHtml, data.filename || `Analisis_${anv2State.tab}.pdf`, 'landscape');
        } else if (typeof triggerFastBrowserPrint === 'function') {
          triggerFastBrowserPrint(data.fallbackHtml);
        }
      }
    } catch (_) {
      if (typeof showToast === 'function') showToast('Gagal export PDF analisis.', 'error');
    } finally {
      _anv2PdfInFlight = false;
    }
  };

  window.anv2Render = async function (forceOpts) {
    if (anv2State.tab === 'pareto' && typeof getMinMaxGlobalParams === 'function') {
      const mmAvg = String(getMinMaxGlobalParams().avgDays || 30);
      if (anv2State.filters.range_days !== mmAvg) {
        anv2State.filters.range_days = mmAvg;
        anv2State.filters.date_from = '';
        anv2State.filters.date_to = '';
      }
    }
    renderNav();
    const opts = await ensureOptions(Boolean(forceOpts));
    renderFilters(opts);
    await fetchAndRender();
  };

  document.addEventListener('DOMContentLoaded', () => {
    renderNav();
  });
})();
