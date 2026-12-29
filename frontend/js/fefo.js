// =========================================================================
// fefo.js — Modul Penuh Batch & FEFO (v213)
// =========================================================================

function getFefoWarnDays() {
  return Math.max(7, Number(state?.settings?.edWarningDays) || 90);
}
window.getFefoWarnDays = getFefoWarnDays;

function _fmtFefoQty1(val) {
  const r = Math.round(Math.max(0, Number(val) || 0) * 10) / 10;
  return r.toLocaleString('id-ID', { maximumFractionDigits: 1 });
}

function populateFefoCategoryFilter() {
  const sel = document.getElementById('fefo-category-filter');
  if (!sel) return;
  const prev = sel.value;
  const catNames = Array.isArray(state?.categories) && state.categories.length
    ? state.categories.map(c => String(c?.name || '').trim()).filter(Boolean)
    : Array.from(new Set((state?.medicines || []).map(m => String(m?.category || '').trim()).filter(Boolean))).sort();
  sel.innerHTML = `<option value="">Semua Golongan</option>` + catNames.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
  if (prev && catNames.includes(prev)) sel.value = prev;
}
window.populateFefoCategoryFilter = populateFefoCategoryFilter;

function expandMedicineFefoBatchRows(medicines) {
  const list = Array.isArray(medicines) ? medicines : [];
  if (!list.length) return [];
  const todayMs = new Date(getTodayISO() + 'T00:00:00').getTime();
  const daysCache = new Map();
  const isIsoDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
  const _rQty = (typeof roundStockQty === 'function')
    ? roundStockQty
    : (v => { const r = Math.round((Number(v) || 0) * 10000) / 10000; return Math.abs(r) < 1e-9 ? 0 : r; });
  const getDaysForExp = (expStr) => {
    if (!isIsoDate(expStr)) return 999999;
    if (daysCache.has(expStr)) return daysCache.get(expStr);
    const t = new Date(expStr + 'T00:00:00').getTime();
    const val = Number.isFinite(t) ? Math.ceil((t - todayMs) / 86400000) : 999999;
    daysCache.set(expStr, val);
    return val;
  };

  const rows = [];
  let healedAny = false;
  for (let i = 0; i < list.length; i++) {
    const m = list[i];
    if (!m) continue;
    const rawMStock = _rQty(Math.max(0, Number(m.stock) || 0));
    const totalStock = _rQty(typeof getEffectiveMedicineStock === 'function'
      ? getEffectiveMedicineStock(m)
      : rawMStock);
    if (totalStock <= 1e-6) continue;

    const batchArr = Array.isArray(m.batches) ? m.batches : [];
    let batchSum = 0;
    const activeBatches = [];
    const prevPriceMap = new Map();
    for (let j = 0; j < batchArr.length; j++) {
      const bq = _rQty(Math.max(0, Number(batchArr[j]?.qty) || 0));
      const bNorm = normalizeBatchCode(batchArr[j]?.batch);
      const edNorm = normalizeExpiryIso(batchArr[j]?.expiryDate || batchArr[j]?.ed || '');
      const bp = Number(batchArr[j]?.buyPrice) || (Number(m.buyPrice) || 0);
      if (bp > 0) prevPriceMap.set(`${bNorm.toLowerCase()}||${edNorm}`, bp);
      if (bq > 1e-6) {
        batchSum = _rQty(batchSum + bq);
        activeBatches.push({
          batch: bNorm,
          expiryDate: edNorm,
          qty: bq,
          buyPrice: bp
        });
      }
    }

    const allActiveUnnamed = activeBatches.length > 0 && activeBatches.every(b => b.batch === '-');
    const hasAnyUnnamed = activeBatches.some(b => b.batch === '-');
    const sumMismatch = Math.abs(batchSum - totalStock) > 0.0001;
    const needCheckMovements = !activeBatches.length || sumMismatch || hasAnyUnnamed || activeBatches.length === 1;
    if (needCheckMovements) {
      const txBatches = computeBatchEdBalancesFromMovements(m);
      const txSum = _rQty(txBatches.reduce((acc, it) => acc + (Number(it.qty) || 0), 0));
      const txHasRealBatch = txBatches.some(it => normalizeBatchCode(it.batch) !== '-');
      const txExactMatch = txBatches.length > 0 && Math.abs(txSum - totalStock) <= 0.0001;

      const shouldAdoptTxExact = txExactMatch && (
        !activeBatches.length ||
        sumMismatch ||
        (allActiveUnnamed && txHasRealBatch) ||
        (hasAnyUnnamed && txHasRealBatch && txBatches.every(it => normalizeBatchCode(it.batch) !== '-')) ||
        (txBatches.length > activeBatches.length && txHasRealBatch)
      );
      const shouldAdoptTxPartial = !shouldAdoptTxExact && txHasRealBatch && (
        (allActiveUnnamed && txBatches.length > 0) ||
        (txBatches.length > 1 && txBatches.length > activeBatches.length)
      );

      const mapTxBatch = (it) => {
        const bc = normalizeBatchCode(it.batch);
        const ec = normalizeExpiryIso(it.expiryDate);
        const preservedBp = prevPriceMap.get(`${bc.toLowerCase()}||${ec}`) || (Number(m.buyPrice) || 0);
        return {
          batch: bc,
          expiryDate: ec,
          qty: _rQty(Number(it.qty) || 0),
          buyPrice: preservedBp
        };
      };

      if (shouldAdoptTxExact) {
        m.batches = txBatches.map(mapTxBatch);
        if (typeof syncMedicinePrimaryBatchFromList === 'function') syncMedicinePrimaryBatchFromList(m);
        healedAny = true;
      } else if (shouldAdoptTxPartial) {
        m.batches = txBatches.map(mapTxBatch);
        if (typeof reconcileMedicineBatchesToStock === 'function') reconcileMedicineBatchesToStock(m, totalStock);
        if (typeof syncMedicinePrimaryBatchFromList === 'function') syncMedicinePrimaryBatchFromList(m);
        healedAny = true;
      } else if ((!activeBatches.length || sumMismatch) && typeof reconcileMedicineBatchesToStock === 'function') {
        reconcileMedicineBatchesToStock(m, totalStock);
        if (typeof syncMedicinePrimaryBatchFromList === 'function') syncMedicinePrimaryBatchFromList(m);
        healedAny = true;
      }
    }

    const curBatches = Array.isArray(m.batches)
      ? m.batches.filter(b => _rQty(Number(b?.qty) || 0) > 1e-6)
      : [];
    const medUnit = String(m.unit || 'Strip').trim() || 'Strip';
    const medPurchUnit = String(m.purchaseUnit || 'Box').trim() || 'Box';
    const medConv = Math.max(1, parseInt(m.unitConversion, 10) || 1);
    const medCat = String(m.category || '-').trim() || '-';

    if (curBatches.length > 0) {
      for (let j = 0; j < curBatches.length; j++) {
        const b = curBatches[j];
        const bq = _rQty(Number(b?.qty) || 0);
        if (bq <= 1e-6) continue;
        const rawExp = normalizeExpiryIso(b.expiryDate || b.ed || '');
        const hasRealEd = isIsoDate(rawExp);
        const bp = Number(b?.buyPrice) > 0 ? Number(b.buyPrice) : (Number(m.buyPrice) || 0);
        rows.push({
          id: m.id,
          sku: m.sku || '-',
          name: m.name || '-',
          category: medCat,
          unit: medUnit,
          purchaseUnit: medPurchUnit,
          unitConversion: medConv,
          buyPrice: bp,
          hppValue: Math.round(bq * bp),
          batch: normalizeBatchCode(b.batch),
          expiryDate: hasRealEd ? rawExp : '',
          hasRealEd,
          stock: bq,
          daysLeft: hasRealEd ? getDaysForExp(rawExp) : 999999
        });
      }
    } else {
      const rawExp = normalizeExpiryIso(m.expiryDate || '');
      const hasRealEd = isIsoDate(rawExp);
      const bp = Number(m.buyPrice) || 0;
      rows.push({
        id: m.id,
        sku: m.sku || '-',
        name: m.name || '-',
        category: medCat,
        unit: medUnit,
        purchaseUnit: medPurchUnit,
        unitConversion: medConv,
        buyPrice: bp,
        hppValue: Math.round(totalStock * bp),
        batch: normalizeBatchCode(m.batch),
        expiryDate: hasRealEd ? rawExp : '',
        hasRealEd,
        stock: totalStock,
        daysLeft: hasRealEd ? getDaysForExp(rawExp) : 999999
      });
    }
  }
  if (healedAny && !window.__fefoHealPersistInFlight && typeof saveState === 'function') {
    window.__fefoHealPersistInFlight = true;
    setTimeout(() => {
      try {
        Promise.resolve(saveState()).finally(() => { window.__fefoHealPersistInFlight = false; });
      } catch (_) {
        window.__fefoHealPersistInFlight = false;
      }
    }, 350);
  }
  return rows.sort((a, b) => (a.daysLeft - b.daysLeft) || String(a.name || '').localeCompare(String(b.name || ''), 'id'));
}

function getFilteredFefoRows(preExpanded = null) {
  const expanded = Array.isArray(preExpanded) ? preExpanded : expandMedicineFefoBatchRows(state.medicines);
  const q = (document.getElementById('fefo-search-input')?.value || '').toLowerCase().trim();
  const cat = String(document.getElementById('fefo-category-filter')?.value || '').trim();
  const filter = document.getElementById('fefo-filter-select')?.value || 'all';
  const warnDays = getFefoWarnDays();
  const warnUpper = Math.max(180, warnDays * 2);

  return expanded.filter(item => {
    if (cat && String(item.category || '').toLowerCase() !== cat.toLowerCase()) return false;
    if (q) {
      const matchQ = String(item.name || '').toLowerCase().includes(q)
        || String(item.sku || '').toLowerCase().includes(q)
        || String(item.batch || '').toLowerCase().includes(q)
        || String(item.category || '').toLowerCase().includes(q);
      if (!matchQ) return false;
    }
    if (filter === 'expired') return item.hasRealEd && item.daysLeft < 0;
    if (filter === 'critical') return item.hasRealEd && item.daysLeft >= 0 && item.daysLeft <= warnDays;
    if (filter === 'critical_all') return item.hasRealEd && item.daysLeft <= warnDays;
    if (filter === 'warning') return item.hasRealEd && item.daysLeft > warnDays && item.daysLeft <= warnUpper;
    if (filter === 'safe') return item.hasRealEd && item.daysLeft > warnUpper;
    if (filter === 'no_ed') return !item.hasRealEd;
    if (filter === 'no_batch') return !item.batch || item.batch === '-';
    return true;
  });
}
window.getFilteredFefoRows = getFilteredFefoRows;

function renderFefoSummaryCards(allExpanded, filteredRows) {
  const box = document.getElementById('fefo-summary-cards');
  if (!box) return;
  const warnDays = getFefoWarnDays();
  const warnUpper = Math.max(180, warnDays * 2);
  let cntExpired = 0;
  let cntCrit = 0;
  let cntWarn = 0;
  let riskHpp = 0;
  for (let i = 0; i < allExpanded.length; i++) {
    const it = allExpanded[i];
    if (!it.hasRealEd) continue;
    if (it.daysLeft < 0) {
      cntExpired += 1;
      riskHpp += (Number(it.hppValue) || 0);
    } else if (it.daysLeft <= warnDays) {
      cntCrit += 1;
      riskHpp += (Number(it.hppValue) || 0);
    } else if (it.daysLeft <= warnUpper) {
      cntWarn += 1;
    }
  }
  const filtHpp = filteredRows.reduce((s, x) => s + (Number(x.hppValue) || 0), 0);
  box.innerHTML = `
    <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-2.5">
      <div class="text-[11px] text-slate-500">Batch Aktif (Filter)</div>
      <div class="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">${filteredRows.length.toLocaleString('id-ID')} <span class="text-[11px] font-normal text-slate-400">/ ${allExpanded.length.toLocaleString('id-ID')}</span></div>
    </div>
    <div onclick="document.getElementById('fefo-filter-select').value='expired'; renderFefoView();" title="Klik untuk filter batch Sudah ED" class="cursor-pointer rounded-xl bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 hover:border-rose-400 p-2.5 transition">
      <div class="text-[11px] text-rose-700 dark:text-rose-400">Sudah ED (Kadaluwarsa)</div>
      <div class="text-sm font-extrabold text-rose-700 dark:text-rose-300 tabular-nums">${cntExpired.toLocaleString('id-ID')} batch</div>
    </div>
    <div onclick="document.getElementById('fefo-filter-select').value='critical'; renderFefoView();" title="Klik untuk filter batch Kritis" class="cursor-pointer rounded-xl bg-orange-50/80 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-900/50 hover:border-orange-400 p-2.5 transition">
      <div class="text-[11px] text-orange-700 dark:text-orange-400">Kritis (0–${warnDays} hr)</div>
      <div class="text-sm font-extrabold text-orange-700 dark:text-orange-300 tabular-nums">${cntCrit.toLocaleString('id-ID')} batch</div>
    </div>
    <div onclick="document.getElementById('fefo-filter-select').value='warning'; renderFefoView();" title="Klik untuk filter batch Waspada" class="cursor-pointer rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 hover:border-amber-400 p-2.5 transition">
      <div class="text-[11px] text-amber-700 dark:text-amber-400">Waspada (${warnDays + 1}–${warnUpper} hr)</div>
      <div class="text-sm font-extrabold text-amber-700 dark:text-amber-300 tabular-nums">${cntWarn.toLocaleString('id-ID')} batch</div>
    </div>
    <div class="rounded-xl bg-sky-50/80 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900/50 p-2.5">
      <div class="text-[11px] text-sky-700 dark:text-sky-400">Nilai HPP Berisiko / Filter</div>
      <div class="text-sm font-extrabold text-sky-700 dark:text-sky-300 tabular-nums">${formatRupiah(riskHpp)}</div>
      <div class="text-[10px] text-slate-500 tabular-nums">Filter: ${formatRupiah(filtHpp)}</div>
    </div>
  `;
}
window.renderFefoSummaryCards = renderFefoSummaryCards;

function resetFefoFilters() {
  const sEl = document.getElementById('fefo-search-input');
  const cEl = document.getElementById('fefo-category-filter');
  const fEl = document.getElementById('fefo-filter-select');
  if (sEl) sEl.value = '';
  if (cEl) cEl.value = '';
  if (fEl) fEl.value = 'all';
  if (typeof window.resetFefoPager === 'function') window.resetFefoPager();
  if (typeof renderFefoView === 'function') renderFefoView();
}
window.resetFefoFilters = resetFefoFilters;

function formatFefoRowMeta(r) {
  const warnDays = getFefoWarnDays();
  const warnUpper = Math.max(180, warnDays * 2);
  const validEd = Boolean(r.hasRealEd && /^\d{4}-\d{2}-\d{2}$/.test(String(r.expiryDate || '')));
  const isExpired = validEd && r.daysLeft < 0;
  const isCrit = validEd && r.daysLeft >= 0 && r.daysLeft <= warnDays;
  const isWarn = validEd && r.daysLeft > warnDays && r.daysLeft <= warnUpper;
  const badgeClass = !validEd
    ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
    : isExpired
      ? 'bg-rose-600 text-white dark:bg-rose-700 dark:text-white'
      : isCrit
        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
        : isWarn
          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300';
  const priorityLabel = !validEd
    ? 'Tanpa ED'
    : isExpired ? 'Sudah ED' : isCrit ? 'Kritis (FEFO)' : isWarn ? 'Waspada' : 'Aman';
  const edDisplay = validEd ? formatDateDDMMYYYY(r.expiryDate) : '-';
  const daysDisplay = !validEd
    ? '-'
    : isExpired
      ? `Lewat ${Math.abs(r.daysLeft).toLocaleString('id-ID')} hr`
      : (r.daysLeft === 0 ? 'Hari ini' : `${r.daysLeft.toLocaleString('id-ID')} hr`);
  const daysClass = isExpired
    ? 'text-rose-600 dark:text-rose-400'
    : (isCrit ? 'text-orange-600 dark:text-orange-400' : (isWarn ? 'text-amber-600 dark:text-amber-400' : 'text-slate-700 dark:text-slate-200'));
  return { validEd, isExpired, isCrit, isWarn, badgeClass, priorityLabel, edDisplay, daysDisplay, daysClass };
}
window.formatFefoRowMeta = formatFefoRowMeta;

function renderFefoView() {
  const tbody = document.getElementById('fefo-tbody');
  if (!tbody) return;
  populateFefoCategoryFilter();
  const allExpanded = expandMedicineFefoBatchRows(state.medicines);
  const rows = getFilteredFefoRows(allExpanded);
  renderFefoSummaryCards(allExpanded, rows);

  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="9" class="py-6 text-center text-xs text-slate-400">Tidak ada data batch pada filter ini.</td></tr>`;
    return;
  }

  tbody.innerHTML = rows.map(r => {
    const meta = formatFefoRowMeta(r);
    const safeIdJs = escapeJsAttr(r.id);
    return `
      <tr>
        <td class="py-2 pr-2 font-mono text-xs text-center">${escapeHtml(r.sku)}</td>
        <td class="py-2 px-2 font-semibold text-left col-med-name">
          <div>${escapeHtml(r.name)}</div>
          <div class="text-[10px] font-normal text-slate-400">${escapeHtml(r.category || '-')}</div>
        </td>
        <td class="py-2 px-2 font-mono text-xs text-center">${escapeHtml(r.batch || '-')}</td>
        <td class="py-2 px-2 text-xs tabular-nums text-center">${escapeHtml(meta.edDisplay)}</td>
        <td class="py-2 px-2 tabular-nums font-bold ${meta.daysClass} text-center whitespace-nowrap">${escapeHtml(meta.daysDisplay)}</td>
        <td class="py-2 px-2 tabular-nums font-bold text-center whitespace-nowrap">${_fmtFefoQty1(r.stock)} <span class="text-[10px] font-normal text-slate-500">${escapeHtml(r.unit || '')}</span></td>
        <td class="py-2 px-2 tabular-nums text-xs font-semibold text-right whitespace-nowrap">${formatRupiah(r.hppValue || 0)}</td>
        <td class="py-2 px-2 text-center"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${meta.badgeClass}">${escapeHtml(meta.priorityLabel)}</span></td>
        <td class="py-2 pl-2 text-center whitespace-nowrap">
          <div class="inline-flex items-center gap-1">
            <button type="button" onclick="openMedicineStockCard('${safeIdJs}')" title="Lihat Kartu Stok" class="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">Kartu</button>
            <button type="button" onclick="openMedicineModal('${safeIdJs}')" title="Edit Master Obat" class="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-sky-50 hover:bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300">Edit</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function printFefoPdf() {
  const allExpanded = expandMedicineFefoBatchRows(state.medicines);
  const rows = getFilteredFefoRows(allExpanded);
  if (!rows.length) {
    showToast('Tidak ada data Batch & FEFO pada filter ini untuk dicetak.', 'error');
    return;
  }
  const fSel = document.getElementById('fefo-filter-select');
  const fLabel = fSel ? (fSel.options[fSel.selectedIndex]?.text || 'Semua Batch') : 'Semua Batch';
  const catVal = String(document.getElementById('fefo-category-filter')?.value || '').trim();
  const warnDays = getFefoWarnDays();
  const cntExpired = rows.filter(r => r.hasRealEd && r.daysLeft < 0).length;
  const cntCrit = rows.filter(r => r.hasRealEd && r.daysLeft >= 0 && r.daysLeft <= warnDays).length;
  const totHpp = rows.reduce((s, r) => s + (Number(r.hppValue) || 0), 0);

  const html = buildStyledPdfDocumentHtml({
    title: 'MONITORING BATCH & KADALUWARSA (FEFO)',
    subtitle: `Filter: ${fLabel}${catVal ? ' • Golongan: ' + catVal : ''} • Urutan First Expired First Out`,
    periodText: `Per Tanggal ${formatDateDDMMYYYY(getTodayISO())}`,
    summaryCards: [
      { label: 'Total Batch', value: rows.length.toLocaleString('id-ID') },
      { label: 'Sudah ED', value: cntExpired.toLocaleString('id-ID'), color: '#dc2626' },
      { label: `Kritis (0–${warnDays} hr)`, value: cntCrit.toLocaleString('id-ID'), color: '#d97706' },
      { label: 'Total Nilai HPP', value: formatRupiah(totHpp), color: '#0f766e' }
    ],
    headers: [
      { label: 'No', align: 'center' },
      { label: 'SKU' },
      { label: 'Nama Obat', bold: true },
      { label: 'Golongan' },
      { label: 'Batch' },
      { label: 'Tanggal ED' },
      { label: 'Sisa Hari', align: 'center' },
      { label: 'Stok', align: 'right', bold: true },
      { label: 'Nilai HPP', align: 'right' },
      { label: 'Prioritas', align: 'center' }
    ],
    rows: rows.map((r, i) => {
      const meta = formatFefoRowMeta(r);
      return [
        i + 1,
        escapeHtml(r.sku || '-'),
        escapeHtml(r.name || '-'),
        escapeHtml(r.category || '-'),
        escapeHtml(r.batch || '-'),
        escapeHtml(meta.edDisplay),
        escapeHtml(meta.daysDisplay),
        `${_fmtFefoQty1(r.stock)} ${escapeHtml(r.unit || '')}`,
        formatRupiah(r.hppValue || 0),
        escapeHtml(meta.priorityLabel)
      ];
    })
  });
  openStyledPrintSheet(html, `Monitoring_Batch_FEFO_${getTodayISO()}`, 'landscape');
}
window.printFefoPdf = printFefoPdf;

function exportFefoToExcel() {
  const allExpanded = expandMedicineFefoBatchRows(state.medicines);
  const rows = getFilteredFefoRows(allExpanded);
  if (!rows.length) {
    showToast('Tidak ada data Batch & FEFO pada filter ini untuk diekspor.', 'error');
    return;
  }
  const fSel = document.getElementById('fefo-filter-select');
  const fLabel = fSel ? (fSel.options[fSel.selectedIndex]?.text || 'Semua Batch') : 'Semua Batch';
  const catVal = String(document.getElementById('fefo-category-filter')?.value || '').trim();
  const totQty = rows.reduce((s, r) => s + (Number(r.stock) || 0), 0);
  const totHpp = rows.reduce((s, r) => s + (Number(r.hppValue) || 0), 0);

  const headerHtml = buildExcelBrandHeaderHtml('Monitoring Batch & Kadaluwarsa (FEFO)');
  const metaHtml = `<p style="font-family:Arial,sans-serif;font-size:11px;margin:0 0 8px 0;color:#334155;">Per Tanggal: <b>${escapeHtml(formatDateDDMMYYYY(getTodayISO()))}</b> | Filter: <b>${escapeHtml(fLabel)}</b>${catVal ? ` | Golongan: <b>${escapeHtml(catVal)}</b>` : ''} | Total Batch: <b>${rows.length.toLocaleString('id-ID')}</b></p>`;
  const rowsHtml = rows.map((r, i) => {
    const meta = formatFefoRowMeta(r);
    return `
      <tr>
        <td class="text-center">${i + 1}</td>
        <td class="text-center">${escapeHtml(r.sku || '-')}</td>
        <td>${escapeHtml(r.name || '-')}</td>
        <td class="text-center">${escapeHtml(r.category || '-')}</td>
        <td class="text-center">${escapeHtml(r.batch || '-')}</td>
        <td class="text-center">${escapeHtml(meta.edDisplay)}</td>
        <td class="text-center">${escapeHtml(meta.daysDisplay)}</td>
        <td class="text-right">${_fmtFefoQty1(r.stock)}</td>
        <td class="text-center">${escapeHtml(r.unit || '')}</td>
        <td class="text-right">${Math.round(Number(r.hppValue) || 0)}</td>
        <td class="text-center">${escapeHtml(meta.priorityLabel)}</td>
      </tr>
    `;
  }).join('');
  const totalRow = `<tr style="background:#f1f5f9;font-weight:bold;"><td colspan="7" class="text-right">TOTAL (${rows.length.toLocaleString('id-ID')} batch)</td><td class="text-right">${_fmtFefoQty1(totQty)}</td><td></td><td class="text-right">${Math.round(totHpp)}</td><td></td></tr>`;
  const sigHtml = buildExcelSignatureFooterHtml();
  const htmlDoc = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="UTF-8" />${EXCEL_HTML_STYLE}</head><body>${headerHtml}${metaHtml}<table border="1"><thead><tr><th>No</th><th>SKU</th><th>Nama Obat</th><th>Golongan</th><th>No. Batch</th><th>Tanggal ED</th><th>Sisa Hari</th><th>Stok</th><th>Satuan</th><th>Nilai HPP (Rp)</th><th>Prioritas FEFO</th></tr></thead><tbody>${rowsHtml}${totalRow}</tbody></table>${sigHtml}</body></html>`;
  const blob = new Blob(['\uFEFF' + htmlDoc], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  saveExportBlob(blob, `Batch_FEFO_${getTodayISO()}.xls`);
}
window.exportFefoToExcel = exportFefoToExcel;
