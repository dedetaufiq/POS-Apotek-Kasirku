// =========================================================================
// minmax_formula.js — Modul Rumus & Preview Min-Max Obat O(1) Cached (v206)
// =========================================================================

let _mmSalesIndexCache = null;
let _mmSalesIndexKey = '';

window.invalidateMinMaxCache = function () {
  _mmSalesIndexCache = null;
  _mmSalesIndexKey = '';
};

function _getMinMaxSalesIndex(avgDays) {
  const txArr = Array.isArray(state?.transactions) ? state.transactions : [];
  const retArr = Array.isArray(state?.returns) ? state.returns : [];
  const rcvArr = Array.isArray(state?.receivings) ? state.receivings : [];
  const medArr = Array.isArray(state?.medicines) ? state.medicines : [];
  const topTxId = txArr.length ? String(txArr[0]?.id || '') : '';
  const topRetId = retArr.length ? String(retArr[0]?.id || '') : '';
  const key = `${avgDays}|${txArr.length}|${topTxId}|${retArr.length}|${topRetId}|${rcvArr.length}|${medArr.length}`;
  if (_mmSalesIndexCache && _mmSalesIndexKey === key) {
    return _mmSalesIndexCache;
  }

  let refEndIso = '';
  for (let i = 0; i < txArr.length; i++) {
    const d = String(txArr[i]?.date || '').slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(d) && d > refEndIso) refEndIso = d;
  }
  for (let i = 0; i < rcvArr.length; i++) {
    const d = String(rcvArr[i]?.date || '').slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(d) && d > refEndIso) refEndIso = d;
  }
  if (!refEndIso) refEndIso = typeof getTodayISO === 'function' ? getTodayISO() : new Date().toISOString().slice(0, 10);

  const refDateObj = new Date(refEndIso + 'T00:00:00');
  const startObj = new Date(refDateObj.getTime() - Math.max(0, avgDays - 1) * 86400000);
  const p2 = n => String(n).padStart(2, '0');
  const windowStartIso = `${startObj.getFullYear()}-${p2(startObj.getMonth() + 1)}-${p2(startObj.getDate())}`;

  // Map lookup obat agar 1x scan transaksi & retur langsung terpetakan ke medId kanonik
  const medById = new Map();
  const medBySku = new Map();
  const medByName = new Map();
  for (let i = 0; i < medArr.length; i++) {
    const m = medArr[i];
    if (!m) continue;
    const mid = String(m.id || '');
    if (mid) medById.set(mid, m);
    const sKey = String(m.sku || '').trim().toLowerCase();
    if (sKey && !medBySku.has(sKey)) medBySku.set(sKey, m);
    const nKey = String(m.name || '').trim().toLowerCase();
    if (nKey && !medByName.has(nKey)) medByName.set(nKey, m);
  }

  const resolveMed = (it) => {
    const iid = String(it.id || it.medicineId || '');
    if (iid && medById.has(iid)) return medById.get(iid);
    const isku = String(it.sku || '').trim().toLowerCase();
    if (isku && medBySku.has(isku)) return medBySku.get(isku);
    const iname = String(it.name || it.medicineName || '').trim().toLowerCase();
    if (iname && medByName.has(iname)) return medByName.get(iname);
    return null;
  };

  const statsByMedId = new Map(); // medId -> { grossSold, returnQty, txCount }
  const getBucket = (mid) => {
    let b = statsByMedId.get(mid);
    if (!b) {
      b = { grossSold: 0, returnQty: 0, txCount: 0 };
      statsByMedId.set(mid, b);
    }
    return b;
  };

  for (let i = 0; i < txArr.length; i++) {
    const trx = txArr[i];
    if (!trx) continue;
    const _stVoid = String(trx.status || '').trim().toLowerCase();
    if (_stVoid === 'batal' || _stVoid === 'void' || _stVoid === 'dibatalkan' || _stVoid === 'cancelled' || _stVoid === 'canceled') continue;
    const dStr = String(trx.date || '').slice(0, 10);
    if (!dStr || dStr < windowStartIso || dStr > refEndIso) continue;
    const items = trx.items;
    if (!Array.isArray(items) || !items.length) continue;
    const seenInTx = new Set();
    for (let j = 0; j < items.length; j++) {
      const it = items[j];
      if (!it || it.isServiceFee) continue;
      const med = resolveMed(it);
      if (!med) continue;
      const mid = String(med.id || '');
      if (!mid) continue;
      const factor = (String(it.unitMode || '').toLowerCase() === 'purchase') ? getMedUnitFactor(med) : 1;
      const qtyAdd = Math.max(0, Number(it.qty) || 0) * factor;
      if (qtyAdd > 0) {
        const b = getBucket(mid);
        b.grossSold += qtyAdd;
        if (!seenInTx.has(mid)) {
          seenInTx.add(mid);
          b.txCount += 1;
        }
      }
    }
  }

  for (let i = 0; i < retArr.length; i++) {
    const ret = retArr[i];
    if (!ret) continue;
    const rtType = String(ret.type || ret.returnType || 'Retur Penjualan').trim().toLowerCase();
    if (rtType && !rtType.includes('jual')) continue;
    const rtSt = String(ret.status || 'Selesai').trim().toLowerCase();
    if (rtSt === 'batal' || rtSt === 'void' || rtSt === 'dibatalkan' || rtSt === 'cancelled' || rtSt === 'canceled') continue;
    const dStr = String(ret.date || '').slice(0, 10);
    if (!dStr || dStr < windowStartIso || dStr > refEndIso) continue;
    const med = resolveMed(ret);
    if (!med) continue;
    const mid = String(med.id || '');
    if (!mid) continue;
    const rQty = Math.max(0, Number(ret.qty) || 0);
    if (rQty > 0) {
      getBucket(mid).returnQty += rQty;
    }
  }

  _mmSalesIndexCache = { statsByMedId, windowStartIso, refEndIso };
  _mmSalesIndexKey = key;
  return _mmSalesIndexCache;
}

function computeFormulaMinMaxForMedicine(med) {
  const { leadTimeDays, safetyDays, cycleDays, avgDays } = getMinMaxGlobalParams();
  const medId = String(med?.id || '');
  const idx = _getMinMaxSalesIndex(avgDays);
  const b = medId ? idx.statsByMedId.get(medId) : null;

  const grossSold = b ? b.grossSold : 0;
  const returnQty = b ? b.returnQty : 0;
  const txCount = b ? b.txCount : 0;
  const totalSold = Math.max(0, grossSold - returnQty);
  const hasSales = totalSold > 0;
  const activeDays = avgDays;

  if (!hasSales) {
    const curMin = Math.max(0, Number(med?.minStock) || 0);
    const curMax = Math.max(0, Number(med?.maxStock) || 0);
    const fallbackMin = curMin > 0 ? Math.ceil(curMin) : 0;
    const fallbackMax = curMax > 0 ? Math.ceil(curMax) : (fallbackMin > 0 ? fallbackMin * 2 : 0);
    return {
      isComplete: false,
      minStock: fallbackMin,
      maxStock: fallbackMax,
      safetyStock: 0,
      safetyDays,
      avgDailySales: 0,
      leadTimeDays,
      cycleDays,
      avgDays,
      activeDays,
      totalSold: 0,
      missingNote: `Belum ada penjualan bersih dalam ${avgDays} hari terakhir.`
    };
  }

  // Rumus seragam (identik 100% dengan Defekta Obat backend):
  // Avg = NetSold / avgDays
  // Min = ceil(Avg * (LT + SS))
  // Maks = max(Min + 1, ceil(Avg * (LT + SS + Siklus)))
  const avgDailySales = totalSold / avgDays;
  const safetyStock = safetyDays > 0 ? Math.max(1, Math.ceil(avgDailySales * safetyDays - 1e-9)) : 0;
  const minStock = Math.max(1, Math.ceil(avgDailySales * (leadTimeDays + safetyDays) - 1e-9));
  const maxStock = Math.max(minStock + 1, Math.ceil(avgDailySales * (leadTimeDays + safetyDays + cycleDays) - 1e-9));

  const missingNote = txCount < 2 ? `Basis ${avgDays} hr (${txCount} transaksi).` : '';
  return {
    isComplete: txCount >= 2,
    minStock,
    maxStock,
    safetyStock,
    safetyDays,
    avgDailySales,
    leadTimeDays,
    cycleDays,
    avgDays,
    activeDays,
    totalSold,
    missingNote
  };
}

function updateMedicineModalMinMaxPreview(med) {
  const box = document.getElementById('med-minmax-auto-preview');
  if (!box) return;
  if (!med) {
    box.textContent = 'Otomatis dihitung dari rata-rata penjualan, Lead Time, Safety Stock & Siklus Order';
    return;
  }
  const calc = computeFormulaMinMaxForMedicine(med);
  if (calc.minStock > 0 || calc.maxStock > 0) {
    box.innerHTML = `Min: <strong class="mx-1 tabular-nums">${calc.minStock}</strong> • Maks: <strong class="mx-1 tabular-nums">${calc.maxStock}</strong>${calc.missingNote ? ` <span class="text-amber-600 dark:text-amber-400 ml-1">(${escapeHtml(calc.missingNote)})</span>` : ''}`;
  } else {
    box.innerHTML = `<span class="text-amber-600 dark:text-amber-400">${escapeHtml(calc.missingNote || 'Data perhitungan masih kurang.')}</span>`;
  }
}

function getEffectiveMinMax(med) {
  const calc = computeFormulaMinMaxForMedicine(med);
  return {
    minStock: calc.minStock,
    maxStock: calc.maxStock,
    safetyStock: calc.safetyStock,
    safetyDays: calc.safetyDays,
    isComplete: calc.isComplete,
    missingNote: calc.missingNote,
    avgDailySales: calc.avgDailySales,
    leadTimeDays: calc.leadTimeDays,
    cycleDays: calc.cycleDays,
    avgDays: calc.avgDays
  };
}
