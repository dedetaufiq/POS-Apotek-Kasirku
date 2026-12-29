// =========================================================================
// batch_normalize.js — Modul Normalisasi & Rekonsiliasi Batch Obat (v167)
// =========================================================================

function normalizeBatchCode(batch) {
  const b = String(batch || '').trim();
  if (!b || b === '-' || b.toLowerCase() === 'obat lainnya' || b.toLowerCase() === 'null' || b.toLowerCase() === 'none') return '-';
  return b;
}

function normalizeExpiryIso(ed) {
  const s = String(ed || '').trim();
  if (!s || s === '-' || s.toLowerCase() === 'null' || s.toLowerCase() === 'none') return '';
  return s.slice(0, 10);
}

function ensureMedicineBatches(med) {
  if (!med) return [];
  if (!Array.isArray(med.batches)) {
    med.batches = [];
  }

  const _rN = (typeof roundStockQty === 'function')
    ? roundStockQty
    : (v => { const r = Math.round((Number(v) || 0) * 10000) / 10000; return Math.abs(r) < 1e-9 ? 0 : r; });

  // Gabungkan entri duplikat dengan (batch, expiryDate) yang sama (case-insensitive)
  const mergedMap = new Map();
  for (let i = 0; i < med.batches.length; i++) {
    const raw = med.batches[i];
    const qty = _rN(Math.max(0, Number(raw?.qty) || 0));
    if (qty <= 1e-6) continue;
    const bCode = normalizeBatchCode(raw?.batch);
    const edIso = normalizeExpiryIso(raw?.expiryDate || raw?.ed || '');
    const bp = Number(raw?.buyPrice) || (Number(med.buyPrice) || 0);
    const k = `${bCode.toLowerCase()}||${edIso}`;
    const existing = mergedMap.get(k);
    if (existing) {
      existing.qty = _rN(existing.qty + qty);
      if (bp > 0) existing.buyPrice = bp;
    } else {
      mergedMap.set(k, { batch: bCode, expiryDate: edIso, qty, buyPrice: bp });
    }
  }
  med.batches = Array.from(mergedMap.values());

  const totalStock = _rN(Math.max(0, Number(med.stock) || 0));
  if (totalStock <= 1e-6) {
    med.batches = [];
    return med.batches;
  }

  let batchSum = _rN(med.batches.reduce((acc, b) => acc + (Number(b.qty) || 0), 0));
  if (!med.batches.length) {
    const txBatches = (typeof computeBatchEdBalancesFromMovements === 'function')
      ? computeBatchEdBalancesFromMovements(med)
      : [];
    const txSum = _rN(txBatches.reduce((acc, it) => acc + (Number(it?.qty) || 0), 0));
    if (txBatches.length > 0 && Math.abs(txSum - totalStock) <= 0.0001) {
      med.batches = txBatches.map(it => ({
        batch: normalizeBatchCode(it.batch),
        expiryDate: normalizeExpiryIso(it.expiryDate),
        qty: _rN(Number(it.qty) || 0),
        buyPrice: Number(med.buyPrice) || 0
      }));
      return med.batches;
    }
    med.batches.push({
      batch: normalizeBatchCode(med.batch),
      expiryDate: normalizeExpiryIso(med.expiryDate),
      qty: totalStock,
      buyPrice: Number(med.buyPrice) || 0
    });
  } else if (batchSum > totalStock + 1e-6) {
    // [v167] Pangkas kelebihan qty mulai dari batch kosong/generik ('-') terlebih dahulu,
    // baru kemudian dari batch dengan ED terjauh agar nomor batch asli tidak pernah terhapus!
    let excess = _rN(batchSum - totalStock);
    const trimOrder = med.batches
      .map((b, idx) => ({
        idx,
        isGeneric: normalizeBatchCode(b.batch) === '-',
        hasEd: Boolean(normalizeExpiryIso(b.expiryDate)),
        edKey: normalizeExpiryIso(b.expiryDate) || '9999-12-31'
      }))
      .sort((a, b) => {
        if (a.isGeneric !== b.isGeneric) return a.isGeneric ? -1 : 1;
        if (a.hasEd !== b.hasEd) return a.hasEd ? 1 : -1;
        return b.edKey.localeCompare(a.edKey);
      });
    for (let i = 0; i < trimOrder.length && excess > 1e-6; i++) {
      const target = med.batches[trimOrder[i].idx];
      const curQty = _rN(Math.max(0, Number(target.qty) || 0));
      const cut = _rN(Math.min(curQty, excess));
      target.qty = _rN(Math.max(0, curQty - cut));
      excess = _rN(Math.max(0, excess - cut));
    }
    med.batches = med.batches.filter(b => _rN(Number(b.qty) || 0) > 1e-6);
  } else if (totalStock > batchSum + 1e-6) {
    const diff = _rN(totalStock - batchSum);
    const genericIdx = med.batches.findIndex(b => normalizeBatchCode(b.batch) === '-' && !normalizeExpiryIso(b.expiryDate));
    if (genericIdx >= 0) {
      med.batches[genericIdx].qty = _rN(med.batches[genericIdx].qty + diff);
    } else {
      med.batches.push({
        batch: '-',
        expiryDate: '',
        qty: diff,
        buyPrice: Number(med.buyPrice) || 0
      });
    }
  }
  return med.batches;
}

function reconcileMedicineBatchesToStock(med, targetStock) {
  if (!med) return [];
  const eff = Math.max(0, Number(targetStock) || 0);
  med.stock = eff;
  return ensureMedicineBatches(med);
}
