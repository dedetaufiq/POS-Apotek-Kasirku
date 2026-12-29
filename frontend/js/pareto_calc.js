// =========================================================================
// pareto_calc.js — Modul Kalkulasi & Filter Pareto (v72)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function onParetoPeriodChange() {
  const mode = document.getElementById('pareto-period-select')?.value || 'all';
  const wrap = document.getElementById('pareto-custom-date-wrap');
  if (wrap) {
    wrap.classList.toggle('hidden', mode !== 'custom');
  }
  renderParetoAndMinMax();
}

function resetParetoDateFilter() {
  const fromEl = document.getElementById('pareto-date-from');
  const toEl = document.getElementById('pareto-date-to');
  const fromDisp = document.getElementById('pareto-date-from-display');
  const toDisp = document.getElementById('pareto-date-to-display');
  if (fromEl) fromEl.value = '';
  if (toEl) toEl.value = '';
  if (fromDisp) fromDisp.value = '';
  if (toDisp) toDisp.value = '';
  renderParetoAndMinMax();
}

function isDateInParetoPeriod(isoDateStr, periodMode, startIso, endIso) {
  if (!periodMode || periodMode === 'all') return true;
  const dStr = String(isoDateStr || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dStr)) return false;

  const todayStr = getTodayISO();
  if (periodMode === 'today') {
    return dStr === todayStr;
  }
  if (periodMode === 'this_month') {
    return dStr.slice(0, 7) === todayStr.slice(0, 7);
  }
  if (periodMode === '7d' || periodMode === '30d') {
    const days = periodMode === '7d' ? 6 : 29;
    const endMs = new Date(todayStr + 'T00:00:00').getTime();
    const startMs = endMs - days * 86400000;
    const curMs = new Date(dStr + 'T00:00:00').getTime();
    return curMs >= startMs && curMs <= endMs;
  }
  if (periodMode === 'custom') {
    if (startIso && dStr < startIso) return false;
    if (endIso && dStr > endIso) return false;
    return true;
  }
  return true;
}

function updateParetoSummaryBanner(rows, periodMode, startIso, endIso) {
  const infoEl = document.getElementById('pareto-summary-info');
  if (!infoEl) return;
  const list = Array.isArray(rows) ? rows : [];
  const activeItems = list.filter(r => (Number(r.value) || 0) > 0);
  const totalNet = activeItems.reduce((s, r) => s + (Number(r.value) || 0), 0);
  const totalRet = list.reduce((s, r) => s + (Number(r.returnValue) || 0), 0);
  const countA = activeItems.filter(r => r.abcClass === 'A').length;
  const countB = activeItems.filter(r => r.abcClass === 'B').length;
  const countC = activeItems.filter(r => r.abcClass === 'C').length;
  const periodLabels = {
    all: 'Semua Periode',
    today: 'Hari Ini',
    '7d': '7 Hari Terakhir',
    '30d': '30 Hari Terakhir',
    this_month: 'Bulan Ini',
    custom: `Rentang ${startIso ? formatDateDDMMYYYY(startIso) : 'Awal'} s.d. ${endIso ? formatDateDDMMYYYY(endIso) : 'Sekarang'}`
  };
  const pLbl = periodLabels[periodMode] || 'Semua Periode';
  const retText = totalRet > 0 ? ` • Potongan Retur: ${formatRupiah(totalRet)}` : '';
  infoEl.textContent = `Periode: ${pLbl} • Penjualan Bersih: ${formatRupiah(totalNet)}${retText} • Kelas A: ${countA}, B: ${countB}, C: ${countC}`;
}

function getParetoRankedRows(opts = {}) {
  const txArr = Array.isArray(state?.transactions) ? state.transactions : [];
  const retArr = Array.isArray(state?.returns) ? state.returns : [];
  const medArr = Array.isArray(state?.medicines) ? state.medicines : [];

  const periodMode = opts.periodMode || document.getElementById('pareto-period-select')?.value || 'all';
  const startIso = opts.startIso ?? (document.getElementById('pareto-date-from')?.value || '');
  const endIso = opts.endIso ?? (document.getElementById('pareto-date-to')?.value || '');

  const cacheKey = `${txArr.length}|${retArr.length}|${medArr.length}|${periodMode}|${startIso}|${endIso}`;
  if (_paretoCache && _paretoCacheKey === cacheKey) {
    return _paretoCache;
  }

  const medById = new Map();
  const medBySku = new Map();
  const medByName = new Map();
  medArr.forEach(m => {
    if (m.id !== undefined && m.id !== null) medById.set(String(m.id), m);
    if (m.sku) medBySku.set(String(m.sku).trim().toLowerCase(), m);
    if (m.name) medByName.set(String(m.name).trim().toLowerCase(), m);
  });

  const resolveMed = (idVal, skuVal, nameVal) => {
    if (idVal !== undefined && idVal !== null && medById.has(String(idVal))) return medById.get(String(idVal));
    const sKey = String(skuVal || '').trim().toLowerCase();
    if (sKey && medBySku.has(sKey)) return medBySku.get(sKey);
    const nKey = String(nameVal || '').trim().toLowerCase();
    if (nKey && medByName.has(nKey)) return medByName.get(nKey);
    return null;
  };

  const salesMap = new Map();
  medArr.forEach(m => {
    salesMap.set(String(m.id), {
      sku: m.sku,
      name: m.name,
      unit: getMedSellUnitName(m),
      grossQty: 0,
      grossValue: 0,
      returnQty: 0,
      returnValue: 0,
      qty: 0,
      value: 0
    });
  });

  txArr.forEach(trx => {
    const _stVoid = String(trx?.status || '').trim().toLowerCase();
    if (_stVoid === 'batal' || _stVoid === 'void' || _stVoid === 'dibatalkan' || _stVoid === 'cancelled' || _stVoid === 'canceled') return;
    if (!isDateInParetoPeriod(trx?.date, periodMode, startIso, endIso)) return;
    (trx.items || []).forEach(it => {
      if (!it || it.isServiceFee) return;
      const medMatch = resolveMed(it.id ?? it.medicineId, it.sku, it.name);
      const key = medMatch ? String(medMatch.id) : String(it.id ?? it.medicineId ?? it.sku ?? it.name ?? '');
      if (!key) return;

      const factor = (String(it.unitMode || '').toLowerCase() === 'purchase' && medMatch) ? getMedUnitFactor(medMatch) : 1;
      const rawQty = Number(it.qty) || 0;
      const baseQty = rawQty * factor;
      const lineTotal = rawQty * (Number(it.sellPrice) || 0);

      const entry = salesMap.get(key) || {
        sku: medMatch?.sku || it.sku || '-',
        name: medMatch?.name || it.name || 'Obat',
        unit: medMatch ? getMedSellUnitName(medMatch) : (it.unit || 'Strip'),
        grossQty: 0,
        grossValue: 0,
        returnQty: 0,
        returnValue: 0,
        qty: 0,
        value: 0
      };
      entry.grossQty += baseQty;
      entry.grossValue += lineTotal;
      entry.qty += baseQty;
      entry.value += lineTotal;
      salesMap.set(key, entry);
    });
  });

  retArr.forEach(ret => {
    if (!ret) return;
    const rtType = String(ret.type || ret.returnType || 'Retur Penjualan').trim().toLowerCase();
    if (rtType && !rtType.includes('jual')) return;
    const rtSt = String(ret.status || 'Selesai').trim().toLowerCase();
    if (rtSt === 'batal' || rtSt === 'void' || rtSt === 'dibatalkan' || rtSt === 'cancelled' || rtSt === 'canceled') return;
    if (!isDateInParetoPeriod(ret?.date, periodMode, startIso, endIso)) return;
    const medMatch = resolveMed(ret.medicineId ?? ret.id, ret.sku, ret.medicineName ?? ret.name);
    const key = medMatch ? String(medMatch.id) : String(ret.medicineId ?? ret.id ?? ret.sku ?? ret.medicineName ?? '');
    if (!key) return;

    const retBaseQty = Math.max(0, Number(ret.qty) || 0);
    const retVal = (Number(ret.value) > 0)
      ? Number(ret.value)
      : retBaseQty * (Number(medMatch?.sellPrice) || 0);

    const entry = salesMap.get(key) || {
      sku: medMatch?.sku || ret.sku || '-',
      name: medMatch?.name || ret.medicineName || 'Obat',
      unit: medMatch ? getMedSellUnitName(medMatch) : (ret.sellUnit || 'Strip'),
      grossQty: 0,
      grossValue: 0,
      returnQty: 0,
      returnValue: 0,
      qty: 0,
      value: 0
    };
    entry.returnQty += retBaseQty;
    entry.returnValue += retVal;
    entry.qty = Math.max(0, entry.grossQty - entry.returnQty);
    entry.value = Math.max(0, entry.grossValue - entry.returnValue);
    salesMap.set(key, entry);
  });

  const ranked = [...salesMap.values()].sort((a, b) => (b.value - a.value) || (b.qty - a.qty));
  const grandVal = ranked.reduce((s, r) => s + r.value, 0);
  let running = 0;

  const outRows = ranked.map((r, idx) => {
    running += r.value;
    const cumPct = grandVal > 0 ? (running / grandVal) * 100 : 0;
    const abcClass = r.value <= 0 ? 'C' : (cumPct <= 80 ? 'A' : cumPct <= 95 ? 'B' : 'C');
    const badge = abcClass === 'A'
      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
      : abcClass === 'B'
        ? 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';

    return {
      rank: idx + 1,
      sku: r.sku,
      name: r.name,
      unit: r.unit || 'Strip',
      grossQty: r.grossQty,
      grossValue: r.grossValue,
      returnQty: r.returnQty,
      returnValue: r.returnValue,
      qty: r.qty,
      value: r.value,
      cumPct,
      abcClass,
      badge
    };
  });

  _paretoCache = outRows;
  _paretoCacheKey = cacheKey;
  return outRows;
}
