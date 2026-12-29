// =========================================================================
// pricing_markup_history.js — Modul Markup Kategori, PPN & Riwayat Harga (v77)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

let _phSeqCounter = 0;

function getCategoryMarkup(catName) {
  const key = String(catName || '').trim().toLowerCase();
  const found = (state.categories || []).find(c => String(c?.name || '').trim().toLowerCase() === key);
  const raw = found ? (Number(found.markup ?? found.markupPct) || 0) : 25;
  return Math.round(Math.max(0, raw) * 10) / 10;
}

function getActivePpnPct() {
  const raw = Number(state?.settings?.ppnPct) || 0;
  return Math.round(Math.min(100, Math.max(0, raw)) * 10) / 10;
}

// Rumus: (Harga Beli + PPN %) + Markup %
function computeStandardSellPrice(buyPrice, catName) {
  const baseBuy = Math.max(0, Number(buyPrice) || 0);
  const ppnPct = getActivePpnPct();
  const markupPct = getCategoryMarkup(catName);
  const afterPpn = baseBuy * (1 + ppnPct / 100);
  const rawSell = afterPpn * (1 + markupPct / 100);
  return applyPriceRounding(rawSell);
}

function recordSellPriceHistory(med, oldBuyPrice, newBuyPrice, oldSellPrice, newSellPrice, sourceLabel, staffOverride = '') {
  if (!med) return;
  const oSell = Math.round(Number(oldSellPrice) || 0);
  const nSell = Math.round(Number(newSellPrice) || 0);
  if (oSell === nSell) return;
  if (!Array.isArray(state.priceHistory)) state.priceHistory = [];
  const now = new Date();
  const pad = n => String(n).padStart(2, '0');
  const ts = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  const explicitStaff = String(staffOverride || '').trim();
  const staffName = explicitStaff
    || (typeof getActiveSessionStaffName === 'function' ? getActiveSessionStaffName() : '')
    || state?.settings?.apotekerName
    || 'Admin';
  _phSeqCounter += 1;
  state.priceHistory.unshift({
    id: `ph-${Date.now()}-${_phSeqCounter}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: ts,
    date: ts.slice(0, 10),
    medicineId: med.id || '',
    sku: med.sku || '-',
    medicineName: med.name || '-',
    category: med.category || '-',
    oldBuyPrice: Math.round(Number(oldBuyPrice) || 0),
    newBuyPrice: Math.round(Number(newBuyPrice) || 0),
    oldSellPrice: oSell,
    newSellPrice: nSell,
    diff: nSell - oSell,
    ppnPct: getActivePpnPct(),
    markupPct: getCategoryMarkup(med.category),
    source: sourceLabel || 'Perubahan Harga',
    staff: staffName
  });
  if (state.priceHistory.length > 5000) {
    state.priceHistory.length = 5000;
  }
}

function populateCategoryDropdowns() {
  const optionsHtml = state.categories.map(c => `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)}</option>`).join('');
  const medCat = document.getElementById('med-category');
  if (medCat) medCat.innerHTML = optionsHtml;

  const filterHtml = `<option value="">Semua Golongan</option>` + optionsHtml;
  ['pos-category-filter', 'inv-category-filter', 'fefo-category-filter'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      const prev = el.value;
      el.innerHTML = filterHtml;
      el.value = prev;
    }
  });
}
