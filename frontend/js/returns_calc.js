// =========================================================================
// returns_calc.js — Modul Kalkulasi Nilai, Referensi & Batch Stok Retur (v204)
// =========================================================================

function _retFmtDec1(val) {
  const r = Math.round((Number(val) || 0) * 10) / 10;
  return r.toLocaleString('id-ID', { maximumFractionDigits: 1 });
}
window._retFmtDec1 = _retFmtDec1;

function _parseReturnQty(rawVal, isPurchaseUnit) {
  const s = String(rawVal ?? '').trim().replace(',', '.');
  const n = Number.parseFloat(s);
  if (!Number.isFinite(n) || n <= 0) return NaN;
  if (isPurchaseUnit) {
    const iv = Math.round(n);
    return iv >= 1 ? iv : NaN;
  }
  const r1 = Math.round(n * 10) / 10;
  return r1 >= 0.1 ? r1 : NaN;
}
window._parseReturnQty = _parseReturnQty;

function resolveReturnRefItemInfo(returnType, refNo, medId, med = null) {
  const typeNorm = String(returnType || 'Retur Penjualan').trim();
  const isSales = typeNorm === 'Retur Penjualan';
  const refKey = String(refNo || '').trim();
  const medKey = String(medId || '').trim();
  const mRef = med || (Array.isArray(state?.medicines) ? state.medicines.find(m => String(m?.id || '') === medKey) : null) || null;
  const factor = (mRef && typeof getMedUnitFactor === 'function')
    ? Math.max(1, getMedUnitFactor(mRef))
    : Math.max(1, parseInt(mRef?.unitConversion, 10) || 1);

  const info = {
    found: false,
    unitSellPrice: Math.max(0, Number(mRef?.sellPrice) || 0),
    unitBuyPrice: Math.max(0, Number(mRef?.buyPrice) || 0),
    batch: String(mRef?.batch || '').trim(),
    expiryDate: String(mRef?.expiryDate || '').trim().slice(0, 10),
    supplierName: '',
    paymentMethod: '',
    hasRefPrice: false,
    discountApplied: false
  };
  if (!refKey || refKey === '-' || !medKey) return info;

  if (isSales) {
    const trx = (Array.isArray(state?.transactions) ? state.transactions : []).find(
      t => t && !_isReturnRecordVoid(t.status) && (String(t.id || '') === refKey || String(t.invoiceNo || '') === refKey)
    );
    if (!trx) return info;
    info.found = true;
    info.paymentMethod = String(trx.paymentMethod || 'Tunai').trim();
    const items = Array.isArray(trx.items) ? trx.items : [];
    const trxItemSubTotal = items.reduce((s, x) => {
      if (!x || x.isServiceFee) return s;
      const iq = Math.max(0, Number(x.qty) || 0);
      const ip = Math.max(0, Number(x.sellPrice) || 0);
      const isub = (Number.isFinite(Number(x.subtotal)) && Number(x.subtotal) > 0) ? Number(x.subtotal) : (iq * ip);
      return s + isub;
    }, 0);
    const trxSub = (Number.isFinite(Number(trx.subtotal)) && Number(trx.subtotal) > 0) ? Number(trx.subtotal) : trxItemSubTotal;
    const trxDisc = Math.max(0, Number(trx.discount) || 0);
    const discRatio = (trxSub > 0 && trxDisc > 0) ? Math.max(0, 1 - (Math.min(trxDisc, trxSub) / trxSub)) : 1;

    let sumBaseQty = 0;
    let sumNetVal = 0;
    let sumBuyVal = 0;
    let firstBatch = '';
    let firstEd = '';
    items.forEach(it => {
      if (!it || it.isServiceFee) return;
      if (String(it.id || it.medicineId || '') !== medKey) return;
      const q = Math.max(0, Number(it.qty) || 0);
      const isPurch = it.unitMode === 'purchase' && factor > 1;
      const baseQ = isPurch ? (q * factor) : q;
      if (baseQ <= 0) return;
      const lineGross = (Number.isFinite(Number(it.subtotal)) && Number(it.subtotal) > 0)
        ? Number(it.subtotal)
        : (q * Math.max(0, Number(it.sellPrice) || 0));
      const lineBuy = q * Math.max(0, Number(it.buyPrice) || 0);
      sumBaseQty += baseQ;
      sumNetVal += lineGross * discRatio;
      sumBuyVal += lineBuy;
      if (!firstBatch && String(it.batch || '').trim()) firstBatch = String(it.batch).trim();
      if (!firstEd && String(it.expiryDate || it.ed || '').trim()) firstEd = String(it.expiryDate || it.ed).trim().slice(0, 10);
    });
    if (sumBaseQty > 0) {
      info.unitSellPrice = sumNetVal / sumBaseQty;
      if (sumBuyVal > 0) info.unitBuyPrice = sumBuyVal / sumBaseQty;
      info.hasRefPrice = true;
      info.discountApplied = discRatio < 0.999999;
    }
    if (firstBatch) info.batch = firstBatch;
    if (firstEd) info.expiryDate = firstEd;
  } else {
    const rcv = (Array.isArray(state?.receivings) ? state.receivings : []).find(
      r => r && (String(r.id || '') === refKey || String(r.invoiceNo || '') === refKey || String(r.receiveNo || '') === refKey)
    );
    if (!rcv) return info;
    info.found = true;
    info.supplierName = String(rcv.supplier || rcv.supplierName || '').trim();
    const items = Array.isArray(rcv.items) ? rcv.items : [];
    let sumBaseQty = 0;
    let sumBuyVal = 0;
    let firstBatch = '';
    let firstEd = '';
    items.forEach(it => {
      if (!it) return;
      if (String(it.medicineId || it.id || '') !== medKey) return;
      const baseQ = Math.max(0, Number(it.qtyReceived ?? it.qty ?? 0) || 0);
      if (baseQ <= 0) return;
      const bp = Math.max(0, Number(it.buyPrice) || 0);
      sumBaseQty += baseQ;
      sumBuyVal += baseQ * bp;
      if (!firstBatch && String(it.batch || '').trim()) firstBatch = String(it.batch).trim();
      if (!firstEd && String(it.expiryDate || it.ed || '').trim()) firstEd = String(it.expiryDate || it.ed).trim().slice(0, 10);
    });
    if (sumBaseQty > 0 && sumBuyVal > 0) {
      info.unitBuyPrice = sumBuyVal / sumBaseQty;
      info.hasRefPrice = true;
    }
    if (firstBatch) info.batch = firstBatch;
    if (firstEd) info.expiryDate = firstEd;
  }
  return info;
}
window.resolveReturnRefItemInfo = resolveReturnRefItemInfo;

function computeReturnValue(med, returnType, baseQty, refInfo = null) {
  const qty = Math.max(0, Number(baseQty) || 0);
  const unitPrice = returnType === 'Retur Penjualan'
    ? (refInfo && Number.isFinite(Number(refInfo.unitSellPrice)) ? Number(refInfo.unitSellPrice) : (Number(med?.sellPrice) || 0))
    : (refInfo && Number.isFinite(Number(refInfo.unitBuyPrice)) ? Number(refInfo.unitBuyPrice) : (Number(med?.buyPrice) || 0));
  return Math.round(qty * unitPrice);
}

function deductMedicineBatchStockTargeted(med, qtyOut, targetBatch = '', targetEd = '') {
  if (!med || qtyOut <= 0) return [];
  if (typeof ensureMedicineBatches === 'function') ensureMedicineBatches(med);
  if (!Array.isArray(med.batches) || !med.batches.length) {
    return typeof deductMedicineBatchStockFefo === 'function' ? deductMedicineBatchStockFefo(med, qtyOut) : [];
  }
  const _rQty = (typeof roundStockQty === 'function') ? roundStockQty : (v => Math.round((Number(v) || 0) * 10000) / 10000);
  const bNorm = String(targetBatch || '').trim().toLowerCase();
  const eNorm = String(targetEd || '').trim().slice(0, 10);
  let rem = _rQty(qtyOut);
  const allocs = [];

  if (bNorm && bNorm !== '-') {
    const passMatchers = [
      b => String(b?.batch || '').trim().toLowerCase() === bNorm && (!eNorm || String(b?.expiryDate || '').trim().slice(0, 10) === eNorm),
      b => String(b?.batch || '').trim().toLowerCase() === bNorm
    ];
    for (const pred of passMatchers) {
      for (const b of med.batches) {
        if (rem <= 0) break;
        const avail = Math.max(0, Number(b.qty) || 0);
        if (avail <= 0 || !pred(b)) continue;
        const take = _rQty(Math.min(avail, rem));
        b.qty = _rQty(Math.max(0, avail - take));
        rem = _rQty(Math.max(0, rem - take));
        allocs.push({ batch: b.batch || '-', expiryDate: b.expiryDate || '', qty: take });
      }
      if (rem <= 0) break;
    }
    if (typeof syncMedicinePrimaryBatchFromList === 'function') syncMedicinePrimaryBatchFromList(med);
  }
  if (rem > 0 && typeof deductMedicineBatchStockFefo === 'function') {
    allocs.push(...deductMedicineBatchStockFefo(med, rem));
  }
  return allocs;
}

function applyReturnStockDelta(med, returnType, deltaBaseQty, batchOverride = '', edOverride = '', buyPriceOverride = null) {
  if (!med || !deltaBaseQty) return;
  const _rStk = (typeof roundStockQty === 'function') ? roundStockQty : (v => Math.round((Number(v) || 0) * 10000) / 10000);
  const signedDelta = (returnType === 'Retur Penjualan') ? Number(deltaBaseQty) : -Number(deltaBaseQty);
  const useBatch = String(batchOverride || '').trim() || String(med.batch || '').trim();
  const useEd = String(edOverride || '').trim().slice(0, 10) || String(med.expiryDate || '').trim().slice(0, 10);
  const useBuy = (buyPriceOverride !== null && Number.isFinite(Number(buyPriceOverride)) && Number(buyPriceOverride) > 0)
    ? Number(buyPriceOverride)
    : (Number(med.buyPrice) || 0);
  if (signedDelta > 0) {
    if (typeof addMedicineBatchStock === 'function') {
      addMedicineBatchStock(med, signedDelta, useBatch, useEd, useBuy);
    }
    med.stock = _rStk(Math.max(0, (Number(med.stock) || 0) + signedDelta));
  } else if (signedDelta < 0) {
    const decQty = Math.abs(signedDelta);
    deductMedicineBatchStockTargeted(med, decQty, useBatch, useEd);
    med.stock = _rStk(Math.max(0, (Number(med.stock) || 0) - decQty));
  }
}

function _isReturnRecordVoid(statusVal) {
  const st = String(statusVal || '').trim().toLowerCase();
  return st === 'batal' || st === 'void' || st === 'dibatalkan' || st === 'cancelled' || st === 'canceled';
}

function getReturnReferenceQuota(returnType, refNo, medId, excludeReturnId = '') {
  const typeNorm = String(returnType || 'Retur Penjualan').trim();
  const isSales = typeNorm === 'Retur Penjualan';
  const refKey = String(refNo || '').trim();
  const medKey = String(medId || '').trim();
  const exclKey = String(excludeReturnId || '').trim();
  const res = {
    foundRef: false,
    refActionLabel: isSales ? 'dibeli' : 'diterima',
    totalBase: 0,
    alreadyReturnedBase: 0,
    remainingBase: 0,
    refMatchIds: []
  };
  if (!refKey || refKey === '-' || !medKey) return res;

  const med = (Array.isArray(state?.medicines) ? state.medicines : []).find(m => String(m?.id || '') === medKey) || null;
  const factor = (med && typeof getMedUnitFactor === 'function')
    ? Math.max(1, getMedUnitFactor(med))
    : Math.max(1, parseInt(med?.unitConversion, 10) || 1);

  if (isSales) {
    const trx = (Array.isArray(state?.transactions) ? state.transactions : []).find(
      t => t && !_isReturnRecordVoid(t.status) && (String(t.id || '') === refKey || String(t.invoiceNo || '') === refKey)
    );
    if (!trx) return res;
    res.foundRef = true;
    res.refMatchIds = Array.from(new Set([String(trx.id || ''), String(trx.invoiceNo || ''), refKey].filter(Boolean)));
    const items = Array.isArray(trx.items) ? trx.items : [];
    items.forEach(it => {
      if (!it || it.isServiceFee) return;
      const itemMedId = String(it.id || it.medicineId || '');
      if (itemMedId !== medKey) return;
      const q = Math.max(0, Number(it.qty) || 0);
      const baseQ = (it.unitMode === 'purchase' && factor > 1) ? (q * factor) : q;
      res.totalBase += baseQ;
    });
  } else {
    const rcv = (Array.isArray(state?.receivings) ? state.receivings : []).find(
      r => r && (String(r.id || '') === refKey || String(r.invoiceNo || '') === refKey || String(r.receiveNo || '') === refKey)
    );
    if (!rcv) return res;
    res.foundRef = true;
    res.refMatchIds = Array.from(new Set([String(rcv.id || ''), String(rcv.invoiceNo || ''), String(rcv.receiveNo || ''), refKey].filter(Boolean)));
    const items = Array.isArray(rcv.items) ? rcv.items : [];
    items.forEach(it => {
      if (!it) return;
      const itemMedId = String(it.medicineId || it.id || '');
      if (itemMedId !== medKey) return;
      const q = Math.max(0, Number(it.qtyReceived ?? it.qty ?? 0) || 0);
      res.totalBase += q;
    });
  }

  const refSet = new Set(res.refMatchIds.map(s => s.toLowerCase()));
  const allReturns = Array.isArray(state?.returns) ? state.returns : [];
  allReturns.forEach(r => {
    if (!r || _isReturnRecordVoid(r.status)) return;
    if (exclKey && String(r.id || '') === exclKey) return;
    const rType = String(r.type || r.returnType || 'Retur Penjualan').trim();
    if (rType !== typeNorm) return;
    if (String(r.medicineId || '') !== medKey) return;
    const rRef = String(r.refNo || '').trim().toLowerCase();
    if (!rRef || !refSet.has(rRef)) return;
    res.alreadyReturnedBase += Math.max(0, Number(r.qty) || 0);
  });

  const _r = (typeof roundStockQty === 'function') ? roundStockQty : (v => Math.round((Number(v) || 0) * 10000) / 10000);
  res.totalBase = _r(Math.max(0, res.totalBase));
  res.alreadyReturnedBase = _r(Math.max(0, res.alreadyReturnedBase));
  res.remainingBase = _r(Math.max(0, res.totalBase - res.alreadyReturnedBase));
  return res;
}
window.getReturnReferenceQuota = getReturnReferenceQuota;

function formatReturnQtyWithUnit(r, medRef = null) {
  const baseQty = Math.round(Math.max(0, Number(r?.qty) || 0) * 10) / 10;
  const sellUnit = String(r?.sellUnit || medRef?.unit || 'Strip').trim() || 'Strip';
  const srcUnit = String(r?.sourceUnit || '').trim();
  const srcQty = Math.round(Math.max(0, Number(r?.sourceQty) || 0) * 10) / 10;
  const conv = Math.max(1, parseInt(r?.unitConversion || medRef?.unitConversion, 10) || 1);
  if (srcUnit && srcUnit.toLowerCase() !== sellUnit.toLowerCase() && conv > 1 && srcQty > 0) {
    return `${_retFmtDec1(srcQty)} ${srcUnit} (${_retFmtDec1(baseQty)} ${sellUnit})`;
  }
  return `${_retFmtDec1(baseQty)} ${sellUnit}`;
}
