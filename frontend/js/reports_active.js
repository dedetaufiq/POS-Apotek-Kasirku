// =========================================================================
// reports_active.js — Modul Render Laporan Aktif (v72)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function setActiveReportTab(tab) {
  activeReportTab = tab;
  renderActiveReport();
}

function populateReportYearFilter() {
  const sel = document.getElementById('rep-year-filter');
  if (!sel) return;
  const prev = sel.value;
  const years = new Set([String(new Date().getFullYear())]);
  state.transactions.forEach(t => { if (t.date) years.add(String(t.date).slice(0, 4)); });
  state.stockOpnames.forEach(s => { if (s.date) years.add(String(s.date).slice(0, 4)); });
  const sorted = [...years].sort().reverse();
  sel.innerHTML = `<option value="">Semua Tahun</option>` + sorted.map(y => `<option value="${y}">${y}</option>`).join('');
  if (prev && sorted.includes(prev)) sel.value = prev;
}

function renderActiveReport() {
  populateReportYearFilter();

  document.querySelectorAll('.report-tab-btn').forEach(btn => {
    const active = btn.getAttribute('data-report-tab') === activeReportTab;
    btn.className = `report-tab-btn px-3 py-1.5 rounded-xl text-xs font-semibold transition ${active ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`;
  });

  const _finCtrlBar = document.getElementById('rep-finance-controls-bar');
  if (_finCtrlBar) _finCtrlBar.classList.toggle('hidden', activeReportTab !== 'finance');
  const _repPnlWrap = document.getElementById('rep-pnl-statement-wrap');
  if (_repPnlWrap && activeReportTab !== 'finance') _repPnlWrap.classList.add('hidden');

  const dateFrom = document.getElementById('rep-date-from').value;
  const dateTo = document.getElementById('rep-date-to').value;
  const yearFilter = document.getElementById('rep-year-filter').value;
  const q = (document.getElementById('rep-search-filter').value || '').toLowerCase().trim();

  const cardsEl = document.getElementById('report-summary-cards');
  const headEl = document.getElementById('report-table-head');
  const bodyEl = document.getElementById('report-table-body');
  const footEl = document.getElementById('report-table-foot');
  const headingEl = document.getElementById('report-active-heading');
  const countEl = document.getElementById('report-row-count');
  setReportSummaryGridCols(cardsEl, 4);

  if (activeReportTab === 'so') {
    headingEl.textContent = 'Hasil Stock Opname';
    const rows = dedupeReportRows(state.stockOpnames.filter(s => {
      const okDate = isDateInRange(s.date, dateFrom, dateTo);
      const okYear = !yearFilter || String(s.date || '').startsWith(yearFilter);
      const okQ = !q || String(s.medicineName).toLowerCase().includes(q) || String(s.sku).toLowerCase().includes(q);
      return okDate && okYear && okQ;
    }), r => r.id ? `id:${r.id}` : `${r.date}|${r.medicineId || r.sku}|${r.systemStock}|${r.physicalStock}|${r.variance}|${r.notes || ''}`);

    const totSys = rows.reduce((a, r) => a + (Number(r.systemStock) || 0), 0);
    const totPhys = rows.reduce((a, r) => a + (Number(r.physicalStock) || 0), 0);
    const totVar = rows.reduce((a, r) => a + (Number(r.variance) || 0), 0);
    const totImp = rows.reduce((a, r) => a + (Number(r.valueImpact) || 0), 0);

    cardsEl.innerHTML = `
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Item</span><p class="text-base font-extrabold tabular-nums">${rows.length}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Sistem</span><p class="text-base font-extrabold tabular-nums">${totSys}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Fisik</span><p class="text-base font-extrabold tabular-nums">${totPhys}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Dampak</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(totImp)}</p></div>
    `;

    headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">Tanggal</th><th class="py-2 px-3 text-center">SKU</th><th class="py-2 px-3 text-left col-med-name">Obat</th><th class="py-2 px-3 text-center">Sistem</th><th class="py-2 px-3 text-center">Fisik</th><th class="py-2 px-3 text-center">Selisih</th><th class="py-2 px-3 text-center">Dampak</th></tr>`;
    bodyEl.innerHTML = rows.length ? rows.map(r => `
      <tr>
        <td class="py-2 px-3 text-xs tabular-nums text-center">${escapeHtml(formatDateDDMMYYYY(r.date))}</td>
        <td class="py-2 px-3 font-mono text-xs text-center">${escapeHtml(r.sku)}</td>
        <td class="py-2 px-3 font-semibold text-left col-med-name">${escapeHtml(r.medicineName)}</td>
        <td class="py-2 px-3 tabular-nums text-center">${Number(r.systemStock) || 0}</td>
        <td class="py-2 px-3 tabular-nums font-bold text-center">${Number(r.physicalStock) || 0}</td>
        <td class="py-2 px-3 tabular-nums font-bold text-center">${Number(r.variance) || 0}</td>
        <td class="py-2 px-3 tabular-nums font-bold text-center">${formatRupiah(r.valueImpact)}</td>
      </tr>
    `).join('') : `<tr><td colspan="7" class="py-6 text-center text-xs text-slate-400">Tidak ada data.</td></tr>`;

    footEl.innerHTML = `<tr><td colspan="3" class="py-2 px-3 text-right">Total</td><td class="py-2 px-3 tabular-nums text-center">${totSys}</td><td class="py-2 px-3 tabular-nums text-center">${totPhys}</td><td class="py-2 px-3 tabular-nums text-center">${totVar}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totImp)}</td></tr>`;
    countEl.textContent = `${rows.length} baris`;
  } else if (activeReportTab === 'stock') {
    headingEl.textContent = 'Sisa Stok';
    const rows = dedupeReportRows(state.medicines.filter(m =>
      !q || String(m.name).toLowerCase().includes(q) || String(m.sku).toLowerCase().includes(q) || String(m.category).toLowerCase().includes(q)
    ), m => m.id ? `id:${m.id}` : `sku:${m.sku}|name:${m.name}`);
    const totQty = rows.reduce((s, m) => s + (Number(m.stock) || 0), 0);
    const totBuy = rows.reduce((s, m) => s + ((Number(m.stock) || 0) * (Number(m.buyPrice) || 0)), 0);
    const totSell = rows.reduce((s, m) => s + ((Number(m.stock) || 0) * (Number(m.sellPrice) || 0)), 0);

    cardsEl.innerHTML = `
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Item</span><p class="text-base font-extrabold tabular-nums">${rows.length}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Unit</span><p class="text-base font-extrabold tabular-nums">${totQty}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Nilai Beli</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(totBuy)}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Nilai Jual</span><p class="text-base font-extrabold text-brand-600 tabular-nums">${formatRupiah(totSell)}</p></div>
    `;

    headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">SKU</th><th class="py-2 px-3 text-left col-med-name">Obat</th><th class="py-2 px-3 text-center">Golongan</th><th class="py-2 px-3 text-center">Stok</th><th class="py-2 px-3 text-center">Nilai Beli</th><th class="py-2 px-3 text-center">Nilai Jual</th></tr>`;
    bodyEl.innerHTML = rows.length ? rows.map(m => {
      const st = Number(m.stock) || 0;
      return `
        <tr>
          <td class="py-2 px-3 font-mono text-xs text-center">${escapeHtml(m.sku)}</td>
          <td class="py-2 px-3 font-semibold text-left col-med-name">${escapeHtml(m.name)}</td>
          <td class="py-2 px-3 text-xs text-center">${escapeHtml(m.category)}</td>
          <td class="py-2 px-3 tabular-nums font-bold text-center">
            <div>${st} ${escapeHtml(m.unit || 'Strip')}</div>
            ${formatDetailedStockSubHtml(m, st)}
          </td>
          <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(st * (Number(m.buyPrice) || 0))}</td>
          <td class="py-2 px-3 tabular-nums font-bold text-brand-700 dark:text-brand-400 text-center">${formatRupiah(st * (Number(m.sellPrice) || 0))}</td>
        </tr>
      `;
    }).join('') : `<tr><td colspan="6" class="py-6 text-center text-xs text-slate-400">Tidak ada data.</td></tr>`;

    footEl.innerHTML = `<tr><td colspan="3" class="py-2 px-3 text-right">Total</td><td class="py-2 px-3 tabular-nums text-center">${totQty}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totBuy)}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totSell)}</td></tr>`;
    countEl.textContent = `${rows.length} baris`;
  } else if (activeReportTab === 'finance') {
    headingEl.textContent = 'Laporan Keuangan (Omset, Laba Kotor & Laba Bersih)';
    const _isVoidRa = (st) => { const s = String(st || '').trim().toLowerCase(); return s === 'batal' || s === 'void' || s === 'dibatalkan' || s === 'cancelled' || s === 'canceled'; };
    const filteredTx = (state.transactions || []).filter(t => {
      if (!t || _isVoidRa(t.status)) return false;
      const okDate = isDateInRange(t.date, dateFrom, dateTo);
      const okYear = !yearFilter || String(t.date || '').startsWith(yearFilter);
      const okQ = !q || String(t.customer || '').toLowerCase().includes(q) || String(t.id || '').toLowerCase().includes(q);
      return okDate && okYear && okQ;
    });
    const filteredExp = (state.expenses || []).filter(e => {
      const okDate = isDateInRange(e.date, dateFrom, dateTo);
      const okYear = !yearFilter || String(e.date || '').startsWith(yearFilter);
      const okQ = !q || String(e.title || '').toLowerCase().includes(q) || String(e.category || '').toLowerCase().includes(q);
      return okDate && okYear && okQ;
    });

    const map = new Map();
    filteredTx.forEach(t => {
      const d = String(t.date || '').slice(0, 10);
      if (!d) return;
      if (!map.has(d)) map.set(d, { date: d, txCount: 0, omset: 0, hpp: 0, expense: 0 });
      const g = map.get(d);
      g.txCount += 1;
      g.omset += Number(t.total) || 0;
      g.hpp += Number(t.hppTotal) || 0;
    });
    (state.returns || []).forEach(ret => {
      if (!ret || _isVoidRa(ret.status) || (ret.type || 'Retur Penjualan') !== 'Retur Penjualan') return;
      const d = String(ret.date || '').slice(0, 10);
      if (!d || !isDateInRange(d, dateFrom, dateTo)) return;
      if (yearFilter && !d.startsWith(yearFilter)) return;
      if (q && !String(ret.medicineName || '').toLowerCase().includes(q) && !String(ret.refNo || '').toLowerCase().includes(q) && !String(ret.id || '').toLowerCase().includes(q)) return;
      if (!map.has(d)) map.set(d, { date: d, txCount: 0, omset: 0, hpp: 0, expense: 0 });
      const g = map.get(d);
      g.omset = Math.max(0, g.omset - (Number(ret.value) || 0));
      g.hpp = Math.max(0, g.hpp - getSalesReturnHpp(ret));
    });
    filteredExp.forEach(e => {
      const d = String(e.date || '');
      if (!d) return;
      if (!map.has(d)) map.set(d, { date: d, txCount: 0, omset: 0, hpp: 0, expense: 0 });
      const g = map.get(d);
      g.expense += Number(e.amount) || 0;
    });

    const groups = [...map.values()].sort((a, b) => b.date.localeCompare(a.date));
    const totOmset = groups.reduce((s, g) => s + g.omset, 0);
    const totHpp = groups.reduce((s, g) => s + g.hpp, 0);
    const totGross = totOmset - totHpp;
    const totExp = groups.reduce((s, g) => s + g.expense, 0);
    const totNet = totGross - totExp;

    cardsEl.innerHTML = `
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Omset</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(totOmset)}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Laba Kotor</span><p class="text-base font-extrabold text-brand-700 dark:text-brand-400 tabular-nums">${formatRupiah(totGross)}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Biaya Operasional</span><p class="text-base font-extrabold text-rose-600 tabular-nums">${formatRupiah(totExp)}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Laba Bersih</span><p class="text-base font-extrabold ${totNet >= 0 ? 'text-emerald-600' : 'text-rose-600'} tabular-nums">${formatRupiah(totNet)}</p></div>
    `;

    headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">Tanggal</th><th class="py-2 px-3 text-center">Omset</th><th class="py-2 px-3 text-center">HPP</th><th class="py-2 px-3 text-center">Laba Kotor</th><th class="py-2 px-3 text-center">Biaya Ops</th><th class="py-2 px-3 text-center">Laba Bersih</th></tr>`;
    bodyEl.innerHTML = groups.length ? groups.map(g => {
      const gross = g.omset - g.hpp;
      const net = gross - g.expense;
      return `
        <tr>
          <td class="py-2 px-3 font-bold tabular-nums text-center">${escapeHtml(formatDateDDMMYYYY(g.date))}</td>
          <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(g.omset)}</td>
          <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(g.hpp)}</td>
          <td class="py-2 px-3 tabular-nums font-semibold text-brand-700 dark:text-brand-400 text-center">${formatRupiah(gross)}</td>
          <td class="py-2 px-3 tabular-nums text-rose-600 text-center">${formatRupiah(g.expense)}</td>
          <td class="py-2 px-3 text-center tabular-nums font-extrabold ${net >= 0 ? 'text-emerald-600' : 'text-rose-600'}">${formatRupiah(net)}</td>
        </tr>
      `;
    }).join('') : `<tr><td colspan="6" class="py-6 text-center text-xs text-slate-400">Tidak ada data keuangan pada periode ini.</td></tr>`;

    footEl.innerHTML = `<tr><td class="py-2 px-3 text-center">Total</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totOmset)}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totHpp)}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totGross)}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totExp)}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totNet)}</td></tr>`;
    countEl.textContent = `${groups.length} hari`;
  } else if (activeReportTab === 'fefo_ed') {
    headingEl.textContent = 'Laporan Batch & Kedaluwarsa (FEFO)';
    const rows = (state.medicines || [])
      .filter(m => !q || String(m.name || '').toLowerCase().includes(q) || String(m.sku || '').toLowerCase().includes(q) || String(m.batch || '').toLowerCase().includes(q))
      .sort((a, b) => String(a.expiryDate || '9999-12-31').localeCompare(String(b.expiryDate || '9999-12-31')));
    const nowMs = Date.now();
    const expCount = rows.filter(m => m.expiryDate && new Date(m.expiryDate + 'T23:59:59').getTime() < nowMs).length;
    const nearCount = rows.filter(m => {
      if (!m.expiryDate) return false;
      const d = (new Date(m.expiryDate + 'T23:59:59').getTime() - nowMs) / 86400000;
      return d >= 0 && d <= 90;
    }).length;
    const totHppVal = rows.reduce((s, m) => s + ((Number(m.stock) || 0) * (Number(m.buyPrice) || 0)), 0);

    cardsEl.innerHTML = `
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Total Item</span><p class="text-base font-extrabold tabular-nums">${rows.length}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Dekat ED (&le;90 hr)</span><p class="text-base font-extrabold text-amber-600 tabular-nums">${nearCount}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Sudah ED</span><p class="text-base font-extrabold text-rose-600 tabular-nums">${expCount}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Nilai Stok (HPP)</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(totHppVal)}</p></div>
    `;
    headEl.innerHTML = `<tr><th class="py-2 px-3 text-left col-med-name">Obat</th><th class="py-2 px-3 text-center">No. Batch</th><th class="py-2 px-3 text-center">Tgl ED</th><th class="py-2 px-3 text-center">Status FEFO</th><th class="py-2 px-3 text-center">Stok</th><th class="py-2 px-3 text-center">Nilai HPP</th></tr>`;
    bodyEl.innerHTML = rows.length ? rows.map(m => {
      const st = Number(m.stock) || 0;
      const edRaw = String(m.expiryDate || '');
      let statusTxt = 'Aman';
      let badgeCls = 'bg-emerald-100 text-emerald-700';
      if (edRaw) {
        const diffD = Math.ceil((new Date(edRaw + 'T23:59:59').getTime() - nowMs) / 86400000);
        if (diffD < 0) { statusTxt = 'Kedaluwarsa'; badgeCls = 'bg-rose-100 text-rose-700'; }
        else if (diffD <= 90) { statusTxt = `Prioritas (${diffD} hr)`; badgeCls = 'bg-amber-100 text-amber-800'; }
      }
      return `
        <tr>
          <td class="py-2 px-3 text-left col-med-name"><div class="font-semibold">${escapeHtml(m.name)}</div><div class="font-mono text-[11px] text-slate-500">${escapeHtml(m.sku)}</div></td>
          <td class="py-2 px-3 font-mono text-xs text-center">${escapeHtml(m.batch || '-')}</td>
          <td class="py-2 px-3 text-xs tabular-nums font-semibold text-center">${escapeHtml(edRaw ? formatDateDDMMYYYY(edRaw) : '-')}</td>
          <td class="py-2 px-3 text-center"><span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${badgeCls}">${escapeHtml(statusTxt)}</span></td>
          <td class="py-2 px-3 tabular-nums font-bold text-center">${escapeHtml(formatDetailedStockText(m, st))}</td>
          <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(st * (Number(m.buyPrice) || 0))}</td>
        </tr>
      `;
    }).join('') : `<tr><td colspan="6" class="py-6 text-center text-xs text-slate-400">Tidak ada data batch/ED.</td></tr>`;
    footEl.innerHTML = `<tr><td colspan="5" class="py-2 px-3 text-right">Total Nilai HPP</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totHppVal)}</td></tr>`;
    countEl.textContent = `${rows.length} item`;
  } else if (activeReportTab === 'receiving_pbf') {
    headingEl.textContent = 'Laporan Penerimaan & Pembelian PBF';
    const rows = (state.receivings || []).filter(r =>
      isDateInRange(r.date, dateFrom, dateTo) &&
      (!yearFilter || String(r.date || '').startsWith(yearFilter)) &&
      (!q || String(r.supplier || r.supplierName || '').toLowerCase().includes(q) || String(r.invoiceNo || r.id || '').toLowerCase().includes(q))
    );
    const retSum = getPurchaseReturnsSummary(r =>
      isDateInRange(r.date, dateFrom, dateTo) &&
      (!yearFilter || String(r.date || '').startsWith(yearFilter)) &&
      (!q || String(r.medicineName || '').toLowerCase().includes(q) || String(r.refNo || '').toLowerCase().includes(q) || String(r.reason || '').toLowerCase().includes(q) || String(r.id || '').toLowerCase().includes(q))
    );
    const getRcvVal = (r) => Number(r.totalPurchaseValue !== undefined && r.totalPurchaseValue !== null ? r.totalPurchaseValue : (r.totalAmount || 0)) || 0;
    const totGross = rows.reduce((s, r) => s + getRcvVal(r), 0);
    const totNet = Math.max(0, totGross - retSum.totalValue);
    const totItems = rows.reduce((s, r) => s + ((r.items || []).length), 0);
    const retLabel = retSum.totalValue > 0 ? `-${formatRupiah(retSum.totalValue)}` : formatRupiah(0);
    setReportSummaryGridCols(cardsEl, 5);
    cardsEl.innerHTML = `
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Faktur Terima</span><p class="text-base font-extrabold tabular-nums">${rows.length.toLocaleString('id-ID')}</p><span class="text-[11px] text-slate-500">${totItems.toLocaleString('id-ID')} baris item</span></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Pembelian Kotor</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(totGross)}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Retur Pembelian</span><p class="text-base font-extrabold ${retSum.totalValue > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-200'} tabular-nums">${retLabel}</p><span class="text-[11px] text-slate-500">${retSum.count.toLocaleString('id-ID')} catatan retur</span></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Pembelian Bersih</span><p class="text-base font-extrabold text-brand-700 dark:text-brand-400 tabular-nums">${formatRupiah(totNet)}</p><span class="text-[11px] text-slate-500">Kotor − Retur</span></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Rata-rata Faktur</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(rows.length ? totGross / rows.length : 0)}</p><span class="text-[11px] text-slate-500">Nilai kotor / faktur</span></div>
    `;
    headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">Tanggal</th><th class="py-2 px-3 text-center">No. Faktur</th><th class="py-2 px-3 text-center">Distributor / PBF</th><th class="py-2 px-3 text-center">Item</th><th class="py-2 px-3 text-center">Total</th></tr>`;
    bodyEl.innerHTML = rows.length ? rows.map(r => `
      <tr>
        <td class="py-2 px-3 text-xs tabular-nums text-center">${escapeHtml(formatDateDDMMYYYY(r.date))}</td>
        <td class="py-2 px-3 font-mono text-xs font-semibold text-center">${escapeHtml(r.invoiceNo || r.id)}</td>
        <td class="py-2 px-3 font-semibold text-center">${escapeHtml(r.supplier || r.supplierName || '-')}</td>
        <td class="py-2 px-3 tabular-nums text-center">${(r.items || []).length}</td>
        <td class="py-2 px-3 tabular-nums font-bold text-center">${formatRupiah(getRcvVal(r))}</td>
      </tr>
    `).join('') : `<tr><td colspan="5" class="py-6 text-center text-xs text-slate-400">Tidak ada data penerimaan PBF.</td></tr>`;
    footEl.innerHTML = buildRecapSummaryFootHtml(5, 'Total Pembelian Kotor', totGross, 'Retur Pembelian', retSum.count, retSum.totalValue, 'Total Pembelian Bersih', totNet);
    countEl.textContent = `${rows.length.toLocaleString('id-ID')} faktur`;
  } else if (activeReportTab === 'returns_rep') {
    headingEl.textContent = 'Laporan Retur Obat';
    const _isVoidRaRet = (st) => { const s = String(st || '').trim().toLowerCase(); return s === 'batal' || s === 'void' || s === 'dibatalkan' || s === 'cancelled' || s === 'canceled'; };
    const rows = dedupeReportRows((state.returns || []).filter(r =>
      r && !_isVoidRaRet(r.status) &&
      isDateInRange(r.date, dateFrom, dateTo) &&
      (!yearFilter || String(r.date || '').startsWith(yearFilter)) &&
      (!q || String(r.medicineName || '').toLowerCase().includes(q) || String(r.reason || '').toLowerCase().includes(q))
    ), r => r.id ? `id:${r.id}` : `${r.date}|${r.type || ''}|${r.medicineName || ''}|${r.qty || 0}|${r.totalValue ?? r.value ?? 0}`);
    const totQty = Math.round(rows.reduce((s, r) => s + (Number(r.qty) || 0), 0) * 10) / 10;
    const totVal = rows.reduce((s, r) => s + (Number(r.totalValue ?? r.value) || 0), 0);
    cardsEl.innerHTML = `
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Catatan Retur</span><p class="text-base font-extrabold tabular-nums">${rows.length}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Total Qty</span><p class="text-base font-extrabold tabular-nums">${totQty}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Nilai Retur</span><p class="text-base font-extrabold text-rose-600 tabular-nums">${formatRupiah(totVal)}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Periode</span><p class="text-sm font-bold">${escapeHtml((dateFrom || dateTo) ? `${formatDateDDMMYYYY(dateFrom || '-')} s/d ${formatDateDDMMYYYY(dateTo || '-')}` : 'Semua')}</p></div>
    `;
    headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">Tanggal</th><th class="py-2 px-3 text-center">Jenis</th><th class="py-2 px-3 text-left col-med-name">Obat</th><th class="py-2 px-3 text-center">Qty</th><th class="py-2 px-3 text-center">Nilai</th><th class="py-2 px-3 text-center">Alasan</th></tr>`;
    bodyEl.innerHTML = rows.length ? rows.map(r => `
      <tr>
        <td class="py-2 px-3 text-xs tabular-nums text-center">${escapeHtml(formatDateDDMMYYYY(r.date))}</td>
        <td class="py-2 px-3 text-xs font-semibold text-center">${escapeHtml(r.type || '-')}</td>
        <td class="py-2 px-3 font-semibold text-left col-med-name">${escapeHtml(r.medicineName || '-')}</td>
        <td class="py-2 px-3 tabular-nums font-bold text-center">${Number(r.qty) || 0}</td>
        <td class="py-2 px-3 tabular-nums font-bold text-rose-600 text-center">${formatRupiah(r.totalValue ?? r.value ?? 0)}</td>
        <td class="py-2 px-3 text-xs text-slate-500 text-center">${escapeHtml(r.reason || '-')}</td>
      </tr>
    `).join('') : `<tr><td colspan="6" class="py-6 text-center text-xs text-slate-400">Tidak ada data retur obat.</td></tr>`;
    footEl.innerHTML = `<tr><td colspan="3" class="py-2 px-3 text-right">Total</td><td class="py-2 px-3 tabular-nums text-center">${totQty}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totVal)}</td><td class="text-center"></td></tr>`;
    countEl.textContent = `${rows.length} retur`;
  } else if (activeReportTab === 'prescriptions_rep') {
    headingEl.textContent = 'Laporan Pelayanan Resep & Racikan';
    const _isVoidRaRx = (st) => { const s = String(st || '').trim().toLowerCase(); return s === 'batal' || s === 'void' || s === 'dibatalkan' || s === 'cancelled' || s === 'canceled'; };
    const rxRows = dedupeReportRows((state.transactions || []).filter(t =>
      t && !_isVoidRaRx(t.status) &&
      t.prescription && t.prescription.isPrescription &&
      isDateInRange(t.date, dateFrom, dateTo) &&
      (!yearFilter || String(t.date || '').startsWith(yearFilter)) &&
      (!q || String(t.customer || '').toLowerCase().includes(q) || String(t.prescription.rxNo || '').toLowerCase().includes(q) || String(t.prescription.doctorName || t.prescription.doctor || '').toLowerCase().includes(q))
    ), t => t.id ? `id:${t.id}` : `${t.date}|${t.prescription?.rxNo || ''}|${t.customer || ''}|${t.total || 0}`);
    const totOmsetRx = rxRows.reduce((s, t) => s + (Number(t.total) || 0), 0);
    const totJasaRx = rxRows.reduce((s, t) => s + (Number(t.rxFee) || 0), 0);
    cardsEl.innerHTML = `
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Jumlah Resep</span><p class="text-base font-extrabold tabular-nums">${rxRows.length}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Jasa / Tuslah</span><p class="text-base font-extrabold text-brand-700 tabular-nums">${formatRupiah(totJasaRx)}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Total Nilai Resep</span><p class="text-base font-extrabold text-emerald-600 tabular-nums">${formatRupiah(totOmsetRx)}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Rata-rata / Resep</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(rxRows.length ? totOmsetRx / rxRows.length : 0)}</p></div>
    `;
    headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">Tanggal</th><th class="py-2 px-3 text-center">No. Resep</th><th class="py-2 px-3 text-center">Pasien</th><th class="py-2 px-3 text-center">Dokter</th><th class="py-2 px-3 text-center">Jasa</th><th class="py-2 px-3 text-center">Total</th></tr>`;
    bodyEl.innerHTML = rxRows.length ? rxRows.map(t => `
      <tr>
        <td class="py-2 px-3 text-xs tabular-nums whitespace-nowrap text-center">${escapeHtml(formatTxDateTime(t))}</td>
        <td class="py-2 px-3 font-mono text-xs font-semibold text-center">${escapeHtml(t.prescription?.rxNo || t.id)}</td>
        <td class="py-2 px-3 font-semibold text-center">${escapeHtml(t.customer || '-')}</td>
        <td class="py-2 px-3 text-xs text-center">${escapeHtml(t.prescription?.doctorName || t.prescription?.doctor || '-')}</td>
        <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(t.rxFee || 0)}</td>
        <td class="py-2 px-3 tabular-nums font-bold text-center">${formatRupiah(t.total || 0)}</td>
      </tr>
    `).join('') : `<tr><td colspan="6" class="py-6 text-center text-xs text-slate-400">Tidak ada data resep/racikan.</td></tr>`;
    footEl.innerHTML = `<tr><td colspan="4" class="py-2 px-3 text-right">Total</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totJasaRx)}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totOmsetRx)}</td></tr>`;
    countEl.textContent = `${rxRows.length} resep`;
  } else {
    const _isVoidRaPer = (st) => { const s = String(st || '').trim().toLowerCase(); return s === 'batal' || s === 'void' || s === 'dibatalkan' || s === 'cancelled' || s === 'canceled'; };
    const filteredTx = state.transactions.filter(t => {
      if (!t || _isVoidRaPer(t.status)) return false;
      const okDate = isDateInRange(t.date, dateFrom, dateTo);
      const okYear = !yearFilter || String(t.date || '').startsWith(yearFilter);
      const okQ = !q || String(t.customer || '').toLowerCase().includes(q) || String(t.id || '').toLowerCase().includes(q);
      return okDate && okYear && okQ;
    });

    const groupKeyFn = activeReportTab === 'daily'
      ? (d) => String(d || '').slice(0, 10)
      : activeReportTab === 'monthly'
        ? (d) => String(d || '').slice(0, 7)
        : (d) => String(d || '').slice(0, 4);

    const map = new Map();
    filteredTx.forEach(t => {
      const key = groupKeyFn(t.date);
      if (!key) return;
      if (!map.has(key)) map.set(key, { period: key, txCount: 0, omset: 0, hpp: 0 });
      const g = map.get(key);
      g.txCount += 1;
      g.omset += Number(t.total) || 0;
      g.hpp += Number(t.hppTotal) || 0;
    });
    (state.returns || []).forEach(ret => {
      if (!ret || _isVoidRaPer(ret.status) || (ret.type || 'Retur Penjualan') !== 'Retur Penjualan') return;
      if (!isDateInRange(ret.date, dateFrom, dateTo)) return;
      if (yearFilter && !String(ret.date || '').startsWith(yearFilter)) return;
      if (q && !String(ret.medicineName || '').toLowerCase().includes(q) && !String(ret.refNo || '').toLowerCase().includes(q) && !String(ret.id || '').toLowerCase().includes(q)) return;
      const key = groupKeyFn(ret.date);
      if (!key) return;
      if (!map.has(key)) map.set(key, { period: key, txCount: 0, omset: 0, hpp: 0 });
      const g = map.get(key);
      g.omset = Math.max(0, g.omset - (Number(ret.value) || 0));
      g.hpp = Math.max(0, g.hpp - getSalesReturnHpp(ret));
    });

    const groups = [...map.values()].sort((a, b) => b.period.localeCompare(a.period));
    const totTx = groups.reduce((s, g) => s + g.txCount, 0);
    const totOmset = groups.reduce((s, g) => s + g.omset, 0);
    const totHpp = groups.reduce((s, g) => s + g.hpp, 0);
    const totProfit = totOmset - totHpp;

    headingEl.textContent = activeReportTab === 'daily' ? 'Omset Harian' : activeReportTab === 'monthly' ? 'Omset Bulanan' : 'Omset Tahunan';
    cardsEl.innerHTML = `
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Periode</span><p class="text-base font-extrabold tabular-nums">${groups.length}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Transaksi</span><p class="text-base font-extrabold tabular-nums">${totTx}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Omset</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(totOmset)}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Laba</span><p class="text-base font-extrabold text-emerald-600 tabular-nums">${formatRupiah(totProfit)}</p></div>
    `;

    headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">Periode</th><th class="py-2 px-3 text-center">Transaksi</th><th class="py-2 px-3 text-center">Omset</th><th class="py-2 px-3 text-center">HPP</th><th class="py-2 px-3 text-center">Laba</th></tr>`;
    bodyEl.innerHTML = groups.length ? groups.map(g => {
      const pr = g.omset - g.hpp;
      return `
        <tr>
          <td class="py-2 px-3 font-bold tabular-nums text-center">${escapeHtml(formatDateDDMMYYYY(g.period))}</td>
          <td class="py-2 px-3 tabular-nums text-center">${g.txCount}</td>
          <td class="py-2 px-3 tabular-nums font-bold text-center">${formatRupiah(g.omset)}</td>
          <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(g.hpp)}</td>
          <td class="py-2 px-3 tabular-nums font-bold text-emerald-600 text-center">${formatRupiah(pr)}</td>
        </tr>
      `;
    }).join('') : `<tr><td colspan="5" class="py-6 text-center text-xs text-slate-400">Tidak ada data.</td></tr>`;

    footEl.innerHTML = `<tr><td class="py-2 px-3 text-center">Total</td><td class="py-2 px-3 tabular-nums text-center">${totTx}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totOmset)}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totHpp)}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totProfit)}</td></tr>`;
    countEl.textContent = `${groups.length} baris`;
  }
}
