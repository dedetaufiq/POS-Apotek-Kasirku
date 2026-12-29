// =========================================================================
// prescription_utils.js — Helper Konversi Resep & Racikan (v203)
// =========================================================================
window.rxCalcStockQty = function (tablets, convFactor) {
  const tab = Math.max(0.1, Number(tablets) || 1);
  const conv = Math.max(1, Number(convFactor) || 1);
  const raw = Math.round((tab / conv) * 10) / 10;
  return Math.max(0.1, raw);
};

window.rxExtractStrengthMg = function (medName) {
  const s = String(medName || '').trim();
  if (!s) return null;
  const mMg = s.match(/(\d+(?:[.,]\d+)?)\s*mg/i);
  if (mMg) {
    const v = parseFloat(mMg[1].replace(',', '.'));
    if (Number.isFinite(v) && v >= 0.1) return Math.round(v * 10) / 10;
  }
  const mG = s.match(/(\d+(?:[.,]\d+)?)\s*(?:gr|gram|g)/i);
  if (mG) {
    const v = parseFloat(mG[1].replace(',', '.')) * 1000;
    if (Number.isFinite(v) && v >= 0.1) return Math.round(v * 10) / 10;
  }
  return null;
};
