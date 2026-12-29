// =========================================================================
// med_unit_format.js — Modul Konversi Satuan & Format Detail Stok Obat (v76)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function getMedUnitFactor(med) {
  const c = parseInt(med?.unitConversion, 10);
  return Number.isFinite(c) && c > 1 ? c : 1;
}

function getMedPurchaseUnitName(med) {
  const p = String(med?.purchaseUnit || '').trim();
  return p || 'Box';
}

function getMedSellUnitName(med) {
  const u = String(med?.unit || '').trim();
  return u || 'Strip';
}

function _fmtStockDec1(val) {
  const r = Math.round((Number(val) || 0) * 10) / 10;
  return r.toLocaleString('id-ID', { maximumFractionDigits: 1 });
}

function formatDetailedStockText(med, rawStock = null) {
  const stock = Math.round(Math.max(0, Number(rawStock !== null ? rawStock : med?.stock) || 0) * 10) / 10;
  const sellUnit = getMedSellUnitName(med);
  const factor = getMedUnitFactor(med);
  if (!med || factor <= 1) {
    return `${_fmtStockDec1(stock)} ${sellUnit}`;
  }
  const purchaseUnit = getMedPurchaseUnitName(med);
  const boxes = Math.floor((stock + 1e-9) / factor);
  const rem = Math.round(Math.max(0, stock - boxes * factor) * 10) / 10;
  if (boxes <= 0) {
    return `${_fmtStockDec1(stock)} ${sellUnit}`;
  }
  if (rem <= 0) {
    return `${_fmtStockDec1(stock)} ${sellUnit} (${boxes.toLocaleString('id-ID')} ${purchaseUnit})`;
  }
  return `${_fmtStockDec1(stock)} ${sellUnit} (${boxes.toLocaleString('id-ID')} ${purchaseUnit} + ${_fmtStockDec1(rem)} ${sellUnit})`;
}

function formatDetailedStockSubHtml(med, rawStock = null) {
  const resolvedStock = (rawStock !== null && rawStock !== undefined)
    ? rawStock
    : (typeof getEffectiveMedicineStock === 'function' ? getEffectiveMedicineStock(med) : med?.stock);
  const stock = Math.round(Math.max(0, Number(resolvedStock) || 0) * 10) / 10;
  const sellUnit = getMedSellUnitName(med);
  const factor = getMedUnitFactor(med);
  if (!med || factor <= 1) return '';
  const purchaseUnit = getMedPurchaseUnitName(med);
  const boxes = Math.floor((stock + 1e-9) / factor);
  const rem = Math.round(Math.max(0, stock - boxes * factor) * 10) / 10;
  const detail = rem <= 0
    ? `${boxes.toLocaleString('id-ID')} ${escapeHtml(purchaseUnit)}`
    : `${boxes.toLocaleString('id-ID')} ${escapeHtml(purchaseUnit)} + ${_fmtStockDec1(rem)} ${escapeHtml(sellUnit)}`;
  return `<div class="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">${detail}</div>`;
}
window.formatDetailedStockText = formatDetailedStockText;
window.formatDetailedStockSubHtml = formatDetailedStockSubHtml;

function getMedFefoBadgeHtml(med) {
  if (!med) return '';
  const batch = String(med.batch || '').trim();
  const edRaw = String(med.expiryDate || '').trim();
  if (!batch && !edRaw) return '';
  const edText = edRaw ? formatDateDDMMYYYY(edRaw) : '-';
  let isNear = false;
  let isExpired = false;
  if (edRaw) {
    const expMs = new Date(edRaw + 'T23:59:59').getTime();
    const nowMs = Date.now();
    if (!Number.isNaN(expMs)) {
      const diffDays = (expMs - nowMs) / 86400000;
      if (diffDays < 0) isExpired = true;
      else if (diffDays <= 90) isNear = true;
    }
  }
  const toneClass = isExpired
    ? 'text-rose-600 dark:text-rose-400 font-semibold'
    : (isNear ? 'text-amber-600 dark:text-amber-400 font-semibold' : 'text-slate-500 dark:text-slate-400');
  const statusTag = isExpired ? ' (ED Lewat!)' : (isNear ? ' (FEFO Prioritas)' : '');
  return `<p class="text-[11px] ${toneClass} mt-0.5 truncate">Batch: <span class="font-mono">${escapeHtml(batch || '-')}</span> • ED: <span class="tabular-nums">${escapeHtml(edText)}</span>${statusTag}</p>`;
}
