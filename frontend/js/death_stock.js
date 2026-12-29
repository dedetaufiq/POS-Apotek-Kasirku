// =========================================================================
// death_stock.js — Modul Analisis Stok Mati / Death Stock (v72)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function computeDeathStockRows(searchQuery = '', minIdleDays = 90) {
  const dq = String(searchQuery || '').trim().toLowerCase();
  const threshold = Math.max(1, parseInt(minIdleDays, 10) || 90);
  const allMeds = Array.isArray(state?.medicines) ? state.medicines : [];
  const txArr = Array.isArray(state?.transactions) ? state.transactions : [];

  const medById = new Map();
  const medBySku = new Map();
  const medByName = new Map();
  allMeds.forEach(m => {
    if (!m) return;
    if (m.id !== undefined && m.id !== null) medById.set(String(m.id), String(m.id));
    if (m.sku) medBySku.set(String(m.sku).trim().toLowerCase(), String(m.id));
    if (m.name) medByName.set(String(m.name).trim().toLowerCase(), String(m.id));
  });

  const resolveMedId = (it) => {
    if (!it || it.isServiceFee || (Number(it.qty) || 0) <= 0) return '';
    const iid = String(it.id || it.medicineId || '');
    if (iid && medById.has(iid)) return medById.get(iid);
    const isku = String(it.sku || '').trim().toLowerCase();
    if (isku && medBySku.has(isku)) return medBySku.get(isku);
    const iname = String(it.name || it.medicineName || '').trim().toLowerCase();
    if (iname && medByName.has(iname)) return medByName.get(iname);
    return iid;
  };

  const lastSaleMap = new Map();
  txArr.forEach(trx => {
    const _st = String(trx?.status || '').trim().toLowerCase();
    if (_st === 'batal' || _st === 'void' || _st === 'dibatalkan' || _st === 'cancelled' || _st === 'canceled') return;
    const dStr = String(trx?.date || '').replace('T', ' ').slice(0, 10);
    if (!dStr) return;
    (trx?.items || []).forEach(it => {
      const mid = resolveMedId(it);
      if (!mid) return;
      const prev = lastSaleMap.get(mid);
      if (!prev || dStr > prev) {
        lastSaleMap.set(mid, dStr);
      }
    });
  });

  const todayIso = typeof getTodayISO === 'function' ? getTodayISO() : new Date().toISOString().slice(0, 10);
  const todayMs = new Date(todayIso + 'T00:00:00').getTime();

  return allMeds
    .filter(m => {
      const effStk = typeof getEffectiveMedicineStock === 'function' ? getEffectiveMedicineStock(m) : (Number(m.stock) || 0);
      return effStk > 0;
    })
    .filter(m => !dq || String(m.name || '').toLowerCase().includes(dq) || String(m.sku || '').toLowerCase().includes(dq))
    .map(m => {
      const mid = String(m.id);
      const lastSaleDate = lastSaleMap.get(mid) || '';
      const hasSaleRecord = Boolean(lastSaleDate);
      let idleDays = threshold + 30;
      if (hasSaleRecord) {
        const saleMs = new Date(lastSaleDate + 'T00:00:00').getTime();
        if (Number.isFinite(saleMs) && Number.isFinite(todayMs)) {
          idleDays = Math.max(0, Math.round((todayMs - saleMs) / 86400000));
        }
      }
      const stockQty = Math.round(Math.max(0, typeof getEffectiveMedicineStock === 'function' ? getEffectiveMedicineStock(m) : (Number(m.stock) || 0)) * 10) / 10;
      const unitLbl = typeof getMedSellUnitName === 'function' ? getMedSellUnitName(m) : (m.sellUnit || m.unit || 'Strip');
      const unitCost = Number(m.buyPrice ?? m.costPrice ?? 0) || 0;
      const deadValue = stockQty * unitCost;
      return {
        med: m,
        id: m.id,
        sku: m.sku,
        name: m.name,
        unitLbl,
        stockQty,
        lastSaleDate,
        hasSaleRecord,
        idleDays,
        deadValue
      };
    })
    .filter(r => r.idleDays >= threshold)
    .sort((a, b) => (b.idleDays - a.idleDays) || (b.deadValue - a.deadValue));
}
