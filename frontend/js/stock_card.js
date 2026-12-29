// =========================================================================
// stock_card.js — Modul Kartu Stok (v41)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function renderStockCard() {
  const sel = document.getElementById('sc-medicine-select');
  if (!sel) return;
  const prev = sel.value;
  const topList = state.medicines.slice(0, 150);
  if (prev && !topList.some(m => String(m.id) === String(prev))) {
    const chosen = state.medicines.find(m => String(m.id) === String(prev));
    if (chosen) topList.unshift(chosen);
  }
  sel.innerHTML = `<option value="">-- Pilih Obat untuk Melihat Kartu Stok --</option>` + topList.map(m =>
    `<option value="${escapeHtml(m.id)}">${escapeHtml(m.sku)} — ${escapeHtml(m.name)}</option>`
  ).join('');
  if (prev && state.medicines.some(m => String(m.id) === String(prev))) {
    sel.value = prev;
  } else {
    sel.value = '';
  }

  const med = sel.value ? state.medicines.find(m => String(m.id) === String(sel.value)) : null;
  if (!med) {
    document.getElementById('sc-med-summary').innerHTML = '';
    document.getElementById('sc-tbody').innerHTML = `<tr><td colspan="9" class="py-8 text-center text-xs text-slate-400">Silakan cari atau pilih obat terlebih dahulu untuk menampilkan kartu stok.</td></tr>`;
    return;
  }

  const _fmtSc1 = (v) => (Math.round((Number(v) || 0) * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 });
  const allCardRows = computeStockCardRows(med);
  const movs = getFilteredStockCardRows(med, allCardRows);
  const cardCurrentStock = typeof getEffectiveMedicineStock === 'function'
    ? getEffectiveMedicineStock(med)
    : (allCardRows.length ? (Number(allCardRows[0].computedBalance) || 0) : (Number(med.stock) || 0));
  if (typeof reconcileMedicineBatchesToStock === 'function') {
    reconcileMedicineBatchesToStock(med, cardCurrentStock);
  }
  const totInFilt = movs.reduce((s, r) => s + Math.max(0, Number(r.qtyIn) || 0), 0);
  const totOutFilt = movs.reduce((s, r) => s + Math.max(0, Number(r.qtyOut) || 0), 0);

  document.getElementById('sc-med-summary').innerHTML = `
    <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
      <span class="text-[11px] text-slate-500">Obat Terpilih</span>
      <p class="text-sm font-extrabold truncate">${escapeHtml(med.name)}</p>
      <p class="text-[11px] font-mono text-slate-500 mt-0.5">${escapeHtml(med.sku || '-')} • ${escapeHtml(med.category || '-')}</p>
    </div>
    <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
      <span class="text-[11px] text-slate-500">Stok Saat Ini</span>
      <p class="text-base font-extrabold tabular-nums">${_fmtSc1(cardCurrentStock)} <span class="text-xs font-medium text-slate-500">${escapeHtml(med.unit || 'Unit')}</span></p>
      ${formatDetailedStockSubHtml(med, cardCurrentStock)}
      ${typeof formatMedicineBatchesBadgeHtml === 'function' ? formatMedicineBatchesBadgeHtml(med, cardCurrentStock) : ''}
    </div>
    <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
      <span class="text-[11px] text-slate-500">Masuk / Keluar (Filter)</span>
      <p class="text-sm font-extrabold tabular-nums mt-0.5"><span class="text-emerald-600">+${_fmtSc1(totInFilt)}</span> <span class="text-slate-400 mx-1">/</span> <span class="text-rose-600">-${_fmtSc1(totOutFilt)}</span></p>
    </div>
    <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
      <span class="text-[11px] text-slate-500">Riwayat Mutasi</span>
      <p class="text-base font-extrabold tabular-nums">${movs.length.toLocaleString('id-ID')}${movs.length !== allCardRows.length ? ` <span class="text-xs font-normal text-slate-400">/ ${allCardRows.length.toLocaleString('id-ID')}</span>` : ''}</p>
    </div>
  `;
  const tbody = document.getElementById('sc-tbody');
  if (!movs.length) {
    tbody.innerHTML = `<tr><td colspan="9" class="py-5 text-center text-xs text-slate-400">Belum ada mutasi.</td></tr>`;
  } else {
    tbody.innerHTML = movs.map(mv => `
      <tr>
        <td class="py-2 px-3 text-xs tabular-nums whitespace-nowrap text-center">${escapeHtml(formatDateDDMMYYYY(mv.date))}</td>
        <td class="py-2 px-3 font-mono text-xs whitespace-nowrap text-center">${escapeHtml(mv.ref)}</td>
        <td class="py-2 px-3 text-xs font-semibold text-center">${escapeHtml(mv.displayTxType || formatDetailedStockCardTxType(mv))}</td>
        <td class="py-2 px-3 text-xs font-medium text-slate-700 dark:text-slate-300 text-center">${escapeHtml(mv.displayStaff || '-')}</td>
        <td class="py-2 px-3 font-mono text-xs text-center">${escapeHtml(mv.displayBatch || '-')}</td>
        <td class="py-2 px-3 text-xs tabular-nums whitespace-nowrap text-center">${escapeHtml(formatDateDDMMYYYY(mv.displayEd))}</td>
        <td class="py-2 px-3 tabular-nums text-emerald-600 font-semibold text-center">${Number(mv.qtyIn) > 0 ? '+' + _fmtSc1(mv.qtyIn) : '-'}</td>
        <td class="py-2 px-3 tabular-nums text-rose-600 font-semibold text-center">${Number(mv.qtyOut) > 0 ? '-' + _fmtSc1(mv.qtyOut) : '-'}</td>
        <td class="py-2 px-3 tabular-nums font-bold text-center">${_fmtSc1(mv.computedBalance)}</td>
      </tr>
    `).join('');
  }
}

/**
 * =========================================================================
 * STOCK OPNAME (SO) — ALUR TERKENDALI (PILIH TANGGAL -> MULAI SO -> SO SELESAI)
 * =========================================================================
 */
