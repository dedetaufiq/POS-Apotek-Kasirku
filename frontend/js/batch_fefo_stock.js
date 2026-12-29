// =========================================================================
// batch_fefo_stock.js — Modul Sinkronisasi Batch & Pengurangan Stok FEFO (v76)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function syncMedicinePrimaryBatchFromList(med) {
  if (!med || !Array.isArray(med.batches)) return;
  med.batches = med.batches.filter(b => (Number(b.qty) || 0) > 0);
  med.batches.sort((a, b) => {
    const ea = normalizeExpiryIso(a.expiryDate) || '9999-12-31';
    const eb = normalizeExpiryIso(b.expiryDate) || '9999-12-31';
    const cmp = ea.localeCompare(eb);
    if (cmp !== 0) return cmp;
    const ba = normalizeBatchCode(a.batch).toLowerCase();
    const bb = normalizeBatchCode(b.batch).toLowerCase();
    if (ba === 'obat lainnya' && bb !== 'obat lainnya') return 1;
    if (bb === 'obat lainnya' && ba !== 'obat lainnya') return -1;
    return ba.localeCompare(bb);
  });
  if (med.batches.length) {
    const nearest = med.batches[0];
    med.batch = normalizeBatchCode(nearest.batch);
    med.expiryDate = normalizeExpiryIso(nearest.expiryDate);
  } else {
    med.batch = '-';
    med.expiryDate = '';
  }
}

function addMedicineBatchStock(med, qtyIn, batch, expiryDate, buyPrice = null) {
  if (!med || qtyIn <= 0) return;
  ensureMedicineBatches(med);
  const bClean = normalizeBatchCode(batch);
  const edClean = normalizeExpiryIso(expiryDate);
  const existing = med.batches.find(
    b => normalizeBatchCode(b.batch).toLowerCase() === bClean.toLowerCase() &&
         normalizeExpiryIso(b.expiryDate) === edClean
  );
  const _rQty = (typeof roundStockQty === 'function') ? roundStockQty : (v => Math.round((Number(v) || 0) * 10000) / 10000);
  if (existing) {
    existing.qty = _rQty((Number(existing.qty) || 0) + qtyIn);
    if (buyPrice !== null && Number.isFinite(Number(buyPrice)) && Number(buyPrice) > 0) {
      existing.buyPrice = Number(buyPrice);
    }
  } else {
    med.batches.push({
      batch: bClean,
      expiryDate: edClean,
      qty: qtyIn,
      buyPrice: buyPrice !== null ? Number(buyPrice) : (Number(med.buyPrice) || 0)
    });
  }
  syncMedicinePrimaryBatchFromList(med);
}

function deductMedicineBatchStockFefo(med, qtyOut, options = {}) {
  if (!med || qtyOut <= 0) return [];
  ensureMedicineBatches(med);
  syncMedicinePrimaryBatchFromList(med);
  const opts = (options && typeof options === 'object') ? options : {};
  const preferNonExpired = opts.preferNonExpired !== false;
  const allowExpiredFallback = opts.allowExpired !== false;
  const _isExp = (ed) => Boolean(ed && typeof isExpiredDate === 'function' && isExpiredDate(ed));
  const _rQty = (typeof roundStockQty === 'function') ? roundStockQty : (v => Math.round((Number(v) || 0) * 10000) / 10000);
  const fallbackBuy = Math.max(0, Number(med.buyPrice) || 0);

  let orderedBatches = med.batches;
  if (preferNonExpired) {
    const validFirst = [];
    const expiredLater = [];
    for (const b of med.batches) {
      const edNorm = normalizeExpiryIso(b?.expiryDate);
      if (_isExp(edNorm)) expiredLater.push(b);
      else validFirst.push(b);
    }
    orderedBatches = allowExpiredFallback ? validFirst.concat(expiredLater) : validFirst;
  }

  let rem = _rQty(qtyOut);
  const allocations = [];
  for (const b of orderedBatches) {
    if (rem <= 1e-9) break;
    const avail = Math.max(0, Number(b.qty) || 0);
    if (avail <= 1e-9) continue;
    const take = _rQty(Math.min(avail, rem));
    b.qty = _rQty(Math.max(0, avail - take));
    rem = _rQty(Math.max(0, rem - take));
    const bBuy = (Number.isFinite(Number(b.buyPrice)) && Number(b.buyPrice) > 0) ? Number(b.buyPrice) : fallbackBuy;
    allocations.push({
      batch: normalizeBatchCode(b.batch),
      expiryDate: normalizeExpiryIso(b.expiryDate),
      qty: take,
      buyPrice: bBuy
    });
  }
  if (rem > 1e-6) {
    allocations.push({
      batch: '-',
      expiryDate: '',
      qty: rem,
      buyPrice: fallbackBuy
    });
  }
  syncMedicinePrimaryBatchFromList(med);
  return allocations;
}

function getSoOrderedBatchesNoEdFirst(med) {
  const list = (Array.isArray(med?.batches) ? med.batches : []).filter(b => (Number(b.qty) || 0) > 0);
  return list.slice().sort((a, b) => {
    const ea = normalizeExpiryIso(a.expiryDate);
    const eb = normalizeExpiryIso(b.expiryDate);
    const aNoEd = !ea;
    const bNoEd = !eb;
    if (aNoEd && !bNoEd) return -1;
    if (!aNoEd && bNoEd) return 1;
    const cmp = (ea || '9999-12-31').localeCompare(eb || '9999-12-31');
    if (cmp !== 0) return cmp;
    const ba = normalizeBatchCode(a.batch).toLowerCase();
    const bb = normalizeBatchCode(b.batch).toLowerCase();
    if (ba === '-' && bb !== '-') return 1;
    if (bb === '-' && ba !== '-') return -1;
    return ba.localeCompare(bb);
  });
}

function applySoBatchAdjustment(med, targetPhysStock, soRefId, soNoteText, soDate, officerName = '') {
  const _rQty = (typeof roundStockQty === 'function')
    ? roundStockQty
    : (v => { const r = Math.round((Number(v) || 0) * 10000) / 10000; return Math.abs(r) < 1e-9 ? 0 : r; });
  const prevStock = _rQty(Math.max(0, Number(med.stock) || 0));
  const rawPhys = Number(String(targetPhysStock ?? '').trim().replace(',', '.'));
  const physStock = Number.isFinite(rawPhys) && rawPhys > 0 ? Math.round(rawPhys * 10) / 10 : 0;
  const variance = _rQty(physStock - prevStock);
  const movMeta = { date: soDate, ...(officerName ? { staffName: officerName } : {}) };

  ensureMedicineBatches(med);
  const ordered = getSoOrderedBatchesNoEdFirst(med);

  if (variance < -1e-6) {
    let rem = _rQty(Math.abs(variance));
    const allocs = [];
    for (const b of ordered) {
      if (rem <= 1e-6) break;
      const avail = _rQty(Math.max(0, Number(b.qty) || 0));
      if (avail <= 0) continue;
      const take = _rQty(Math.min(avail, rem));
      b.qty = _rQty(Math.max(0, avail - take));
      rem = _rQty(Math.max(0, rem - take));
      allocs.push({
        batch: normalizeBatchCode(b.batch),
        expiryDate: normalizeExpiryIso(b.expiryDate),
        qty: take
      });
    }
    if (rem > 1e-6) {
      allocs.push({
        batch: '-',
        expiryDate: '',
        qty: rem
      });
    }
    syncMedicinePrimaryBatchFromList(med);
    med.stock = physStock;
    let runningStock = prevStock;
    allocs.forEach(al => {
      const outQ = _rQty(Math.max(0, Number(al.qty) || 0));
      if (outQ <= 0) return;
      runningStock = _rQty(Math.max(0, runningStock - outQ));
      logStockMovement(
        med.id,
        soRefId,
        'Keluar',
        soNoteText,
        0,
        outQ,
        runningStock,
        normalizeBatchCode(al.batch),
        normalizeExpiryIso(al.expiryDate),
        movMeta
      );
    });
  } else if (variance > 1e-6) {
    const targetBatchEntry = ordered.length > 0 ? ordered[0] : null;
    const targetBatch = targetBatchEntry
      ? normalizeBatchCode(targetBatchEntry.batch)
      : normalizeBatchCode(med.batch);
    const targetEd = targetBatchEntry
      ? normalizeExpiryIso(targetBatchEntry.expiryDate)
      : '';

    if (targetBatchEntry) {
      targetBatchEntry.qty = _rQty((Number(targetBatchEntry.qty) || 0) + variance);
      syncMedicinePrimaryBatchFromList(med);
    } else {
      addMedicineBatchStock(med, variance, targetBatch, targetEd, Number(med.buyPrice) || 0);
    }
    med.stock = physStock;
    logStockMovement(
      med.id,
      soRefId,
      'Masuk',
      soNoteText,
      variance,
      0,
      physStock,
      targetBatch,
      targetEd,
      movMeta
    );
  } else {
    med.stock = physStock;
    const firstEntry = ordered.length > 0 ? ordered[0] : null;
    const bLbl = firstEntry ? normalizeBatchCode(firstEntry.batch) : normalizeBatchCode(med.batch);
    const edLbl = firstEntry ? normalizeExpiryIso(firstEntry.expiryDate) : '';
    logStockMovement(
      med.id,
      soRefId,
      'Penyesuaian SO',
      soNoteText,
      0,
      0,
      physStock,
      bLbl,
      edLbl,
      movMeta
    );
  }
}

function formatMedicineBatchesBadgeHtml(med, expectedStock = null) {
  if (med && expectedStock !== null && expectedStock !== undefined) {
    reconcileMedicineBatchesToStock(med, expectedStock);
  }
  const list = Array.isArray(med?.batches) ? med.batches.filter(b => (Number(b.qty) || 0) > 0) : [];
  if (list.length <= 1) return '';
  const chips = list.slice(0, 4).map(b => {
    const bLbl = escapeHtml(normalizeBatchCode(b.batch));
    const edClean = normalizeExpiryIso(b.expiryDate);
    const edLbl = edClean ? ` (ED ${escapeHtml(formatDateDDMMYYYY(edClean))})` : '';
    const bQtyDisp = (Math.round((Number(b.qty) || 0) * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 });
    return `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-700/70 text-[10px] font-mono">Batch <strong>${bLbl}</strong>${edLbl}: <strong>${bQtyDisp}</strong></span>`;
  }).join(' ');
  const extra = list.length > 4 ? ` <span class="text-[10px] text-slate-400">+${list.length - 4} batch</span>` : '';
  return `<div class="mt-1.5 flex flex-wrap gap-1">${chips}${extra}</div>`;
}
