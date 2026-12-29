// =========================================================================
// returns_summary_utils.js — Modul Ringkasan Retur Penjualan & Pembelian (v77)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function getNormalizedReturnType(ret) {
  return String(ret?.type || ret?.returnType || ret?.jenisRetur || 'Retur Penjualan').trim() || 'Retur Penjualan';
}

function getReturnsByType(typeName, filterFn) {
  const target = String(typeName || 'Retur Penjualan').trim();
  const list = Array.isArray(state?.returns) ? state.returns : [];
  return list.filter(ret => {
    if (!ret || getNormalizedReturnType(ret) !== target) return false;
    const stLow = String(ret.status || '').trim().toLowerCase();
    if (stLow === 'batal' || stLow === 'void' || stLow === 'dibatalkan' || stLow === 'cancelled' || stLow === 'canceled') return false;
    if (typeof filterFn === 'function' && !filterFn(ret)) return false;
    return true;
  });
}

function getSalesReturnHpp(ret) {
  if (!ret || getNormalizedReturnType(ret) !== 'Retur Penjualan') return 0;
  const baseQty = Math.max(0, Number(ret.qty) || 0);
  if (baseQty <= 0) return 0;
  const med = (state.medicines || []).find(m =>
    (ret.medicineId && String(m.id) === String(ret.medicineId)) ||
    (ret.sku && String(m.sku || '').toLowerCase() === String(ret.sku || '').toLowerCase()) ||
    (ret.medicineName && String(m.name || '').trim().toLowerCase() === String(ret.medicineName || '').trim().toLowerCase())
  );
  const unitBuy = Number(ret.buyPrice) || Number(med?.buyPrice) || 0;
  return baseQty * unitBuy;
}

function getSalesReturnsSummary(filterFn) {
  const rows = getReturnsByType('Retur Penjualan', filterFn);
  let totalValue = 0;
  let totalHpp = 0;
  rows.forEach(ret => {
    totalValue += Math.max(0, Number(ret.totalValue ?? ret.value) || 0);
    totalHpp += getSalesReturnHpp(ret);
  });
  return { count: rows.length, totalValue, totalHpp, rows };
}

function getPurchaseReturnsSummary(filterFn) {
  const rows = getReturnsByType('Retur Pembelian', filterFn);
  let totalValue = 0;
  let totalQty = 0;
  rows.forEach(ret => {
    totalValue += Math.max(0, Number(ret.totalValue ?? ret.value) || 0);
    totalQty += Math.max(0, Number(ret.qty) || 0);
  });
  return { count: rows.length, totalValue, totalQty, rows };
}

function formatReturnQtyLabel(ret) {
  const rawQty = Number(ret?.sourceQty);
  const srcUnit = String(ret?.sourceUnit || '').trim();
  const baseQty = Number(ret?.qty) || 0;
  const sellUnit = String(ret?.sellUnit || '').trim();
  if (srcUnit && Number.isFinite(rawQty) && rawQty > 0 && sellUnit && srcUnit.toLowerCase() !== sellUnit.toLowerCase()) {
    return `${rawQty.toLocaleString('id-ID')} ${srcUnit} (${baseQty.toLocaleString('id-ID')} ${sellUnit})`;
  }
  const unit = srcUnit || sellUnit || 'unit';
  const qtyShow = (Number.isFinite(rawQty) && rawQty > 0 && srcUnit) ? rawQty : baseQty;
  return `${qtyShow.toLocaleString('id-ID')} ${unit}`;
}
