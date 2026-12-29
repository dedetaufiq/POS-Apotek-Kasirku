// =========================================================================
// utils_format.js — Modul Utilitas Format (v55)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function formatBytesHuman(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

// [v174] Helper pembulatan presisi stok & finansial (cegah float drift 0.30000000000000004)
function roundStockQty(val, decimals = 4) {
  const n = Number(val);
  if (!Number.isFinite(n)) return 0;
  const factor = Math.pow(10, Math.max(0, Math.min(6, Number(decimals) || 4)));
  const r = Math.round((n + Number.EPSILON) * factor) / factor;
  return Math.abs(r) < 1e-9 ? 0 : r;
}

function roundMoney(val) {
  const n = Number(val);
  if (!Number.isFinite(n)) return 0;
  const r = Math.round((n + Number.EPSILON) * 100) / 100;
  return Math.abs(r) < 1e-9 ? 0 : r;
}

window.roundStockQty = roundStockQty;
window.roundMoney = roundMoney;

