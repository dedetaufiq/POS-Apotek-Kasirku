// =========================================================================
// batch_ed_utils.js — Modul Perhitungan Saldo Batch ED (v69)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function computeBatchEdBalancesFromMovements(med) {
  if (!med) return [];
  const rawMovs = (typeof getMovementsByMedicineId === 'function')
    ? getMovementsByMedicineId(med.id)
    : (Array.isArray(state.stockMovements)
        ? state.stockMovements.filter(mv => String(mv?.medicineId || '') === String(med.id || ''))
        : []);
  if (!rawMovs.length) return [];

  const chrono = rawMovs
    .map((mv, idx) => {
      const isAwal = String(mv?.ref || '').trim().toUpperCase() === 'AWAL';
      const tsRaw = String(mv?.timestamp || mv?.date || '');
      const tsMs = Date.parse(tsRaw);
      return { mv, idx, isAwal, tsRaw, tsMs: Number.isFinite(tsMs) ? tsMs : NaN };
    })
    .sort((a, b) => {
      if (a.isAwal && !b.isAwal) return -1;
      if (!a.isAwal && b.isAwal) return 1;
      if (Number.isFinite(a.tsMs) && Number.isFinite(b.tsMs) && a.tsMs !== b.tsMs) {
        return a.tsMs - b.tsMs;
      }
      const cmp = a.tsRaw.localeCompare(b.tsRaw);
      return cmp !== 0 ? cmp : (a.idx - b.idx);
    });

  const mapByKey = new Map();
  let unallocatedOut = 0;

  const getOrCreateBucket = (batchRaw, edRaw) => {
    const batchClean = normalizeBatchCode(batchRaw);
    const edClean = normalizeExpiryIso(edRaw);
    const key = `${batchClean.toLowerCase()}||${edClean}`;
    let cur = mapByKey.get(key);
    if (!cur) {
      cur = {
        batch: batchClean || '-',
        expiryDate: edClean,
        qty: 0
      };
      mapByKey.set(key, cur);
    }
    return cur;
  };

  chrono.forEach(item => {
    const mv = item.mv;
    const qIn = Math.max(0, Number(mv?.qtyIn) || 0);
    const qOut = Math.max(0, Number(mv?.qtyOut) || 0);
    const rawBatch = String(mv?.batch || '').trim();
    const rawEd = String(mv?.expiryDate || mv?.ed || '').trim();
    const hasExplicitBatch = Boolean(rawBatch && rawBatch !== '-' && rawBatch.toLowerCase() !== 'obat lainnya');

    const _rB = (typeof roundStockQty === 'function')
      ? roundStockQty
      : (v => { const r = Math.round((Number(v) || 0) * 10000) / 10000; return Math.abs(r) < 1e-9 ? 0 : r; });

    if (qIn > 0) {
      const resolved = (typeof resolveMovementBatchAndEd === 'function')
        ? resolveMovementBatchAndEd(mv, med)
        : { batch: rawBatch || '-', expiryDate: rawEd };
      const bucket = getOrCreateBucket(resolved.batch, resolved.expiryDate);
      bucket.qty = _rB(bucket.qty + qIn);
    }

    if (qOut > 0) {
      if (hasExplicitBatch) {
        const bCleanLow = normalizeBatchCode(rawBatch).toLowerCase();
        const edCleanOut = normalizeExpiryIso(rawEd);
        const exactKey = `${bCleanLow}||${edCleanOut}`;
        let remOut = _rB(qOut);
        const exactBucket = mapByKey.get(exactKey);
        if (exactBucket && exactBucket.qty > 1e-6) {
          const take = _rB(Math.min(exactBucket.qty, remOut));
          exactBucket.qty = _rB(Math.max(0, exactBucket.qty - take));
          remOut = _rB(Math.max(0, remOut - take));
        }
        if (remOut > 1e-6) {
          const sameBatchBuckets = Array.from(mapByKey.values())
            .filter(bk => bk.qty > 1e-6 && normalizeBatchCode(bk.batch).toLowerCase() === bCleanLow)
            .sort((a, b) => (normalizeExpiryIso(a.expiryDate) || '9999-12-31').localeCompare(normalizeExpiryIso(b.expiryDate) || '9999-12-31'));
          for (const bk of sameBatchBuckets) {
            if (remOut <= 1e-6) break;
            const take = _rB(Math.min(bk.qty, remOut));
            bk.qty = _rB(Math.max(0, bk.qty - take));
            remOut = _rB(Math.max(0, remOut - take));
          }
        }
        if (remOut > 1e-6) {
          unallocatedOut = _rB(unallocatedOut + remOut);
        }
      } else {
        unallocatedOut = _rB(unallocatedOut + qOut);
      }
    }
  });

  const _rBFinal = (typeof roundStockQty === 'function')
    ? roundStockQty
    : (v => { const r = Math.round((Number(v) || 0) * 10000) / 10000; return Math.abs(r) < 1e-9 ? 0 : r; });

  const entries = Array.from(mapByKey.values()).sort((a, b) => {
    const ea = normalizeExpiryIso(a.expiryDate) || '9999-12-31';
    const eb = normalizeExpiryIso(b.expiryDate) || '9999-12-31';
    const cmp = ea.localeCompare(eb);
    if (cmp !== 0) return cmp;
    return normalizeBatchCode(a.batch).localeCompare(normalizeBatchCode(b.batch));
  });

  if (unallocatedOut > 1e-6) {
    let rem = _rBFinal(unallocatedOut);
    for (let i = 0; i < entries.length && rem > 1e-6; i++) {
      const avail = _rBFinal(Math.max(0, Number(entries[i].qty) || 0));
      if (avail <= 1e-6) continue;
      const cut = _rBFinal(Math.min(avail, rem));
      entries[i].qty = _rBFinal(Math.max(0, avail - cut));
      rem = _rBFinal(Math.max(0, rem - cut));
    }
  }

  return entries.filter(entry => _rBFinal(Number(entry.qty) || 0) > 1e-6);
}
