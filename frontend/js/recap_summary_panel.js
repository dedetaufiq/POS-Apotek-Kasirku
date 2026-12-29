// =========================================================================
// recap_summary_panel.js — Modul Grid Ringkasan & Panel Retur Rekap (v77)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function setRecapSummaryGridCols(cardsEl, cols) {
  if (!cardsEl) return;
  cardsEl.className = cols === 5
    ? 'grid grid-cols-2 lg:grid-cols-5 gap-2.5'
    : 'grid grid-cols-1 sm:grid-cols-3 gap-2.5';
}

function setReportSummaryGridCols(cardsEl, cols) {
  if (!cardsEl) return;
  cardsEl.className = cols === 5
    ? 'grid grid-cols-2 lg:grid-cols-5 gap-2.5'
    : 'grid grid-cols-2 lg:grid-cols-4 gap-2.5';
}

function buildRecapSummaryFootHtml(colSpan, rowsLabel, grossVal, retLabel, retCount, retVal, netLabel, netVal) {
  const retText = retVal > 0 ? `-${formatRupiah(retVal)}` : formatRupiah(0);
  const retSub = retCount > 0 ? ` (${retCount.toLocaleString('id-ID')} retur)` : '';
  return `
    <tr>
      <td colspan="${colSpan}" class="py-2.5 px-3">
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
          <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-slate-600 dark:text-slate-300">
            <span>${rowsLabel}: <strong class="text-slate-900 dark:text-white">${formatRupiah(grossVal)}</strong></span>
            <span class="text-slate-400">−</span>
            <span>${retLabel}${retSub}: <strong class="${retVal > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-200'}">${retText}</strong></span>
            <span class="text-slate-400">=</span>
            <span>${netLabel}: <strong class="text-emerald-600 dark:text-emerald-400">${formatRupiah(netVal)}</strong></span>
          </div>
          ${retVal > 0 ? `<span class="text-[11px] font-medium text-rose-600 dark:text-rose-400">Rincian retur tampil di bawah tabel</span>` : ''}
        </div>
      </td>
    </tr>
  `;
}

function renderRecapReturnsPanel(retType, rows, grossVal, retVal, netVal) {
  const panel = document.getElementById('recap-returns-panel');
  if (!panel) return;
  if (!Array.isArray(rows) || !rows.length) {
    panel.classList.add('hidden');
    panel.innerHTML = '';
    return;
  }
  const isSales = retType === 'Retur Penjualan';
  const label = isSales ? 'Retur Penjualan' : 'Retur Pembelian';
  const netLabel = isSales ? 'Omset Bersih' : 'Nilai Beli Bersih';
  const bodyHtml = rows.map(r => {
    const val = Math.max(0, Number(r.totalValue ?? r.value) || 0);
    const dt = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(r.date) : (r.date || '-');
    return `
      <tr>
        <td class="py-1.5 px-3 text-xs tabular-nums text-center">${escapeHtml(dt)}</td>
        <td class="py-1.5 px-3 font-mono text-xs font-semibold text-center">${escapeHtml(r.id || r.returnNo || '-')}</td>
        <td class="py-1.5 px-3 font-mono text-xs text-center">${escapeHtml(r.refNo || '-')}</td>
        <td class="py-1.5 px-3 font-semibold text-left">${escapeHtml(r.medicineName || '-')}</td>
        <td class="py-1.5 px-3 text-xs tabular-nums text-center">${escapeHtml(formatReturnQtyLabel(r))}</td>
        <td class="py-1.5 px-3 text-xs text-slate-500 dark:text-slate-400 text-left">${escapeHtml(r.reason || '-')}</td>
        <td class="py-1.5 px-3 font-bold tabular-nums text-rose-600 dark:text-rose-400 text-right">-${formatRupiah(val)}</td>
      </tr>
    `;
  }).join('');
  panel.innerHTML = `
    <div class="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20 overflow-hidden">
      <div class="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-rose-200/80 dark:border-rose-900/50 bg-rose-50/80 dark:bg-rose-950/40">
        <div class="flex items-center gap-2">
          <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300">${rows.length.toLocaleString('id-ID')} Retur</span>
          <h3 class="text-xs font-bold text-rose-800 dark:text-rose-200">Rincian ${label} pada Periode Ini</h3>
        </div>
        <div class="text-[11px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
          Kotor: <span class="font-bold text-slate-800 dark:text-slate-100">${formatRupiah(grossVal)}</span>
          − Retur: <span class="font-bold text-rose-600 dark:text-rose-400">${formatRupiah(retVal)}</span>
          = ${netLabel}: <span class="font-bold text-emerald-600 dark:text-emerald-400">${formatRupiah(netVal)}</span>
        </div>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead class="bg-white/70 dark:bg-slate-900/50 border-b border-rose-200/70 dark:border-rose-900/40 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            <tr>
              <th class="py-1.5 px-3 text-center">Tanggal</th>
              <th class="py-1.5 px-3 text-center">No. Retur</th>
              <th class="py-1.5 px-3 text-center">Referensi</th>
              <th class="py-1.5 px-3 text-left">Obat</th>
              <th class="py-1.5 px-3 text-center">Qty</th>
              <th class="py-1.5 px-3 text-left">Alasan</th>
              <th class="py-1.5 px-3 text-right">Nilai Retur</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-rose-100 dark:divide-rose-900/30 text-xs">${bodyHtml}</tbody>
        </table>
      </div>
    </div>
  `;
  panel.classList.remove('hidden');
}

function clearRecapExtraPanels() {
  const footEl = document.getElementById('recap-table-foot');
  if (footEl) footEl.innerHTML = '';
  const panel = document.getElementById('recap-returns-panel');
  if (panel) {
    panel.classList.add('hidden');
    panel.innerHTML = '';
  }
}
