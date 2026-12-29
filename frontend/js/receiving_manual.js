// =========================================================================
// receiving_manual.js — Modul Item Manual & Konversi Satuan Penerimaan (v74)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function isSpItemOrderedInPurchaseUnit(it, med) {
  const factor = Math.max(1, parseInt(it?.unitConversion || med?.unitConversion, 10) || 1);
  if (factor <= 1) return false;
  const pUnit = getMedPurchaseUnitName(med).toLowerCase();
  const sUnit = getMedSellUnitName(med).toLowerCase();
  const spUnit = String(it?.unit || '').trim().toLowerCase();
  if (!spUnit) return true;
  return spUnit === pUnit && spUnit !== sUnit;
}

function buildReceivingRowsForContext(spId) {
  if (spId === '__MANUAL__') {
    return [];
  }
  const sp = (state.purchaseOrders || []).find(o => String(o.id) === String(spId));
  if (!sp) return [];
  return (sp.items || []).map(it => {
    const med = (state.medicines || []).find(m => String(m.id) === String(it.medicineId));
    const factor = typeof getEffectiveUnitFactorForSpItem === 'function' ? getEffectiveUnitFactorForSpItem(it, med) : getMedUnitFactor(med);
    const usePurchaseMode = factor > 1 ? true : (isSpItemOrderedInPurchaseUnit(it, med) && getMedUnitFactor(med) > 1);
    const rcvUnitMode = usePurchaseMode ? 'purchase' : 'sell';
    const tempRow = { rcvUnitMode };
    const orderedInUnit = getSpItemOrderedInReceivingUnit(it, med, tempRow);
    const remainingInUnit = Math.max(0, getSpItemRemainingInReceivingUnit(it, med, tempRow));
    const medGross = (Number(med?.grossBuyPrice) > 0) ? Number(med.grossBuyPrice) : (Number(med?.buyPrice) || 0);
    const baseBuy = Number(it.defaultBuyPrice ?? medGross) || 0;
    return {
      medicineId: it.medicineId,
      sku: it.sku || med?.sku || '',
      name: it.name || med?.name || 'Obat',
      qtyOrdered: orderedInUnit,
      remaining: remainingInUnit,
      qtyToReceive: remainingInUnit,
      rcvUnitMode,
      lockedToSpUnit: true,
      buyPrice: usePurchaseMode ? Math.round(baseBuy * factor) : baseBuy,
      discountPct: 0,
      batch: '',
      expiryDate: '',
      isManualExtra: false
    };
  });
}

function renderReceivingManualOptions() {
  const sel = document.getElementById('rcv-manual-med-select');
  if (!sel) return;
  const prev = String(sel.value || '');
  const q = (document.getElementById('rcv-manual-search')?.value || '').toLowerCase().trim();
  const meds = Array.isArray(state.medicines) ? state.medicines : [];
  const list = meds.filter(m =>
    !q || String(m.name || '').toLowerCase().includes(q) || String(m.sku || '').toLowerCase().includes(q)
  );
  const MAX_OPTS = 150;
  const shown = list.slice(0, MAX_OPTS);
  if (prev && !shown.some(m => String(m.id) === prev)) {
    const prevMed = list.find(m => String(m.id) === prev);
    if (prevMed) shown.unshift(prevMed);
  }
  const _fmtStk = (v) => (Math.round(Math.max(0, Number(v) || 0) * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 });
  sel.innerHTML = shown.map(m => {
    const bTxt = (m.batch && m.batch !== '-') ? ` • Batch: ${m.batch}` : '';
    const eTxt = m.expiryDate ? ` • ED: ${formatDateDDMMYYYY(m.expiryDate)}` : '';
    return `<option value="${escapeHtml(m.id)}">${escapeHtml(m.sku)} — ${escapeHtml(m.name)} (Stok: ${_fmtStk(m.stock)} ${escapeHtml(m.unit || '')}${bTxt}${eTxt})</option>`;
  }).join('') + (list.length > MAX_OPTS ? `<option value="" disabled>— Menampilkan ${MAX_OPTS} dari ${list.length.toLocaleString('id-ID')} obat, ketik untuk menyaring —</option>` : '');
  if (prev && shown.some(m => String(m.id) === prev)) {
    sel.value = prev;
  } else if (shown.length) {
    sel.value = shown[0].id;
    onReceivingManualMedChange();
  }
}

function onReceivingManualMedChange() {
  const medId = document.getElementById('rcv-manual-med-select')?.value;
  const med = (state.medicines || []).find(m => String(m.id) === String(medId));
  if (!med) return;
  const buyInp = document.getElementById('rcv-manual-buy');
  const discInp = document.getElementById('rcv-manual-discount');
  const batchInp = document.getElementById('rcv-manual-batch');
  const edInp = document.getElementById('rcv-manual-ed');
  const defBuy = (Number(med.grossBuyPrice) > 0) ? Number(med.grossBuyPrice) : (Number(med.buyPrice) || 0);
  if (buyInp) buyInp.value = String(defBuy);
  if (discInp) discInp.value = '0';
  if (batchInp) batchInp.value = '';
  if (edInp) {
    edInp.value = '';
    if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('rcv-manual-ed');
  }
  updateReceivingManualPreview();
}

function updateReceivingManualPreview() {
  const prevEl = document.getElementById('rcv-manual-subtotal-preview');
  if (!prevEl) return;
  const qty = parseReceivingNumericValue(document.getElementById('rcv-manual-qty')?.value, true);
  const buy = parseReceivingNumericValue(document.getElementById('rcv-manual-buy')?.value, false);
  const disc = typeof clampReceivingDiscountPct === 'function'
    ? clampReceivingDiscountPct(document.getElementById('rcv-manual-discount')?.value)
    : Math.min(100, Math.max(0, Number(document.getElementById('rcv-manual-discount')?.value) || 0));
  prevEl.textContent = formatRupiah(Math.round(qty * buy * (1 - disc / 100)));
}

function addManualItemToReceiving() {
  syncReceivingNumericInputsToState();
  const medId = document.getElementById('rcv-manual-med-select')?.value;
  const med = (state.medicines || []).find(m => String(m.id) === String(medId));
  if (!med) {
    showToast('Pilih obat terlebih dahulu.', 'error');
    return;
  }
  const qty = Math.max(1, parseInt(document.getElementById('rcv-manual-qty')?.value, 10) || 1);
  const buyPrice = Math.max(0, Number(document.getElementById('rcv-manual-buy')?.value) || 0);
  const discountPct = typeof clampReceivingDiscountPct === 'function'
    ? clampReceivingDiscountPct(document.getElementById('rcv-manual-discount')?.value)
    : Math.round(Math.min(100, Math.max(0, Number(document.getElementById('rcv-manual-discount')?.value) || 0)) * 10) / 10;
  const rawManualBatch = (document.getElementById('rcv-manual-batch')?.value || '').trim();
  const batch = rawManualBatch === '-' ? '' : rawManualBatch;
  const edDispTxt = (document.getElementById('rcv-manual-ed-display')?.value || '').trim();
  const edIsoFromDisp = (edDispTxt && typeof expiryTextToISO === 'function') ? expiryTextToISO(edDispTxt) : '';
  const expiryDate = normalizeExpiryIso(edIsoFromDisp || document.getElementById('rcv-manual-ed')?.value || '');

  const spId = document.getElementById('rcv-sp-select')?.value || '__MANUAL__';
  if (rcvActiveContextKey !== spId) {
    rcvActiveContextKey = spId;
    rcvActiveRows = buildReceivingRowsForContext(spId);
  }

  const existingIdx = rcvActiveRows.findIndex(r =>
    String(r.medicineId) === String(med.id) &&
    r.isManualExtra &&
    (r.rcvUnitMode || 'sell') === 'sell' &&
    String(r.batch || '').trim().toLowerCase() === batch.toLowerCase() &&
    normalizeExpiryIso(r.expiryDate || '') === expiryDate
  );
  if (existingIdx !== -1) {
    rcvActiveRows[existingIdx].qtyToReceive += qty;
    rcvActiveRows[existingIdx].buyPrice = buyPrice;
    rcvActiveRows[existingIdx].discountPct = discountPct;
  } else {
    const baseUnitLabel = (typeof getMedSellUnitName === 'function') ? getMedSellUnitName(med) : (med.unit || 'Strip');
    const convFactor = (typeof getMedUnitFactor === 'function') ? getMedUnitFactor(med) : (Math.max(1, parseInt(med.unitConversion, 10) || 1));
    rcvActiveRows.push({
      medicineId: med.id,
      sku: med.sku,
      name: med.name,
      rcvUnitMode: 'sell',
      sourceUnit: baseUnitLabel,
      sourceQty: qty,
      unitConversion: convFactor,
      sellUnit: baseUnitLabel,
      rawBuyPrice: buyPrice,
      discountPct,
      qtyOrdered: 0,
      remaining: 0,
      qtyToReceive: qty,
      buyPrice,
      batch,
      expiryDate,
      isManualExtra: true
    });
  }

  const batchInp = document.getElementById('rcv-manual-batch');
  const edInp = document.getElementById('rcv-manual-ed');
  const edDispInp = document.getElementById('rcv-manual-ed-display');
  if (batchInp) batchInp.value = '';
  if (edInp) edInp.value = '';
  if (edDispInp) edDispInp.value = '';

  renderReceivingItemsTable();
  showToast(`${med.name} ditambahkan ke daftar penerimaan.`);
}

function getEffectiveUnitFactorForSpItem(spItem, med) {
  const medFac = getMedUnitFactor(med);
  if (medFac > 1) return medFac;
  const spFac = parseInt(spItem?.unitConversion, 10);
  return Number.isFinite(spFac) && spFac > 1 ? spFac : 1;
}

function roundConvertedQty(val) {
  const n = Number(val) || 0;
  return Math.round(n * 10) / 10;
}

function getSpItemOrderedInReceivingUnit(spItem, med, row) {
  const ordered = Number(spItem?.qtyOrdered) || 0;
  const factor = getEffectiveUnitFactorForSpItem(spItem, med);
  const spInPurchase = factor > 1 ? true : isSpItemOrderedInPurchaseUnit(spItem, med);
  const isPurchaseUnit = (row?.rcvUnitMode === 'purchase') && factor > 1;
  if (spInPurchase && !isPurchaseUnit) {
    return roundConvertedQty(ordered * factor);
  }
  if (!spInPurchase && isPurchaseUnit) {
    return factor > 1 ? roundConvertedQty(ordered / factor) : roundConvertedQty(ordered);
  }
  return roundConvertedQty(ordered);
}

function getSpItemRemainingInReceivingUnit(spItem, med, row) {
  const ordered = Number(spItem?.qtyOrdered) || 0;
  const received = Number(spItem?.qtyReceived) || 0;
  const remSpUnit = Math.max(0, ordered - received);
  const factor = getEffectiveUnitFactorForSpItem(spItem, med);
  const spInPurchase = factor > 1 ? true : isSpItemOrderedInPurchaseUnit(spItem, med);
  const isPurchaseUnit = (row?.rcvUnitMode === 'purchase') && factor > 1;
  if (spInPurchase && !isPurchaseUnit) {
    return roundConvertedQty(remSpUnit * factor);
  }
  if (!spInPurchase && isPurchaseUnit) {
    return factor > 1 ? roundConvertedQty(remSpUnit / factor) : roundConvertedQty(remSpUnit);
  }
  return roundConvertedQty(remSpUnit);
}

function findExceedingReceivingRows(spId, rows) {
  if (!spId || spId === '__MANUAL__') return [];
  const sp = (state.purchaseOrders || []).find(o => String(o.id) === String(spId));
  if (!sp || !Array.isArray(sp.items)) return [];

  const issues = [];
  (rows || []).forEach(row => {
    const rawQty = Math.max(0, parseInt(row?.qtyToReceive, 10) || 0);
    if (rawQty <= 0) return;

    const spItem = sp.items.find(i => String(i.medicineId) === String(row.medicineId));
    const med = (state.medicines || []).find(m => String(m.id) === String(row.medicineId));

    if (!spItem || row.isManualExtra) {
      issues.push({
        name: row.name || med?.name || 'Obat',
        entered: rawQty,
        maxAllowed: 0,
        unit: row?.rcvUnitMode === 'purchase' ? getMedPurchaseUnitName(med) : (med?.unit || 'Strip'),
        notInSp: true
      });
      return;
    }

    const orderedInUnit = getSpItemOrderedInReceivingUnit(spItem, med, row);
    const remInUnit = getSpItemRemainingInReceivingUnit(spItem, med, row);
    const unitLabel = row?.rcvUnitMode === 'purchase'
      ? getMedPurchaseUnitName(med)
      : (spItem.unit || med?.unit || 'Strip');

    if (rawQty > remInUnit + 1e-6 || rawQty > orderedInUnit + 1e-6) {
      issues.push({
        name: row.name || spItem.name || med?.name || 'Obat',
        entered: rawQty,
        maxAllowed: Math.min(remInUnit, orderedInUnit),
        orderedQty: orderedInUnit,
        unit: unitLabel,
        notInSp: false
      });
    }
  });
  return issues;
}
