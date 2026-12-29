// =========================================================================
// pricing_rules.js — Modul Aturan & Simulasi Harga Jual (v214)
// =========================================================================

function _clampPpn1Dec(rawVal) {
  const n = Number(String(rawVal ?? '').trim().replace(',', '.'));
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.round(Math.min(100, n) * 10) / 10;
}

function updateHargaJualSimulation() {
  const ppnInput = document.getElementById('hj-ppn-input');
  const rStepEl = document.getElementById('hj-rounding-step');
  const rModeEl = document.getElementById('hj-rounding-mode');
  const buyInput = document.getElementById('hj-sim-buy');
  const catSel = document.getElementById('hj-sim-category');
  const resEl = document.getElementById('hj-sim-result');
  const brkEl = document.getElementById('hj-sim-breakdown');
  if (!resEl || !brkEl) return;

  const ppnPct = _clampPpn1Dec(ppnInput ? ppnInput.value : getActivePpnPct());
  const stepVal = rStepEl ? rStepEl.value : (state?.settings?.priceRoundingStep ?? '500');
  const modeVal = rModeEl ? rModeEl.value : (state?.settings?.priceRoundingMode || 'ceil');
  const buyVal = Math.max(0, Number(buyInput?.value) || 0);
  const catName = catSel?.value || '';
  const mkPct = getCategoryMarkup(catName);
  const afterPpn = buyVal * (1 + ppnPct / 100);
  const finalSell = applyPriceRoundingWithOptions(afterPpn * (1 + mkPct / 100), stepVal, modeVal);

  const ppnDisp = ppnPct.toLocaleString('id-ID', { maximumFractionDigits: 1 });
  const mkDisp = mkPct.toLocaleString('id-ID', { maximumFractionDigits: 1 });
  resEl.textContent = formatRupiah(finalSell);
  brkEl.textContent = `Beli+PPN ${ppnDisp}%: ${formatRupiah(Math.round(afterPpn))} • Mk ${mkDisp}%`;
}

let _pricingRulesSaveInFlight = false;
async function savePricingRulesSetting() {
  if (_pricingRulesSaveInFlight) return;
  _pricingRulesSaveInFlight = true;
  try {
  const ppnInput = document.getElementById('hj-ppn-input');
  const rStepEl = document.getElementById('hj-rounding-step');
  const rModeEl = document.getElementById('hj-rounding-mode');
  const newPpn = ppnInput ? _clampPpn1Dec(ppnInput.value) : getActivePpnPct();
  if (ppnInput) ppnInput.value = String(newPpn);
  const newStep = rStepEl ? String(rStepEl.value ?? '500') : String(state?.settings?.priceRoundingStep ?? '500');
  const newMode = rModeEl ? String(rModeEl.value || 'ceil') : String(state?.settings?.priceRoundingMode || 'ceil');

  state.settings = state.settings || {};
  state.settings.ppnPct = newPpn;
  state.settings.priceRoundingStep = newStep;
  state.settings.priceRoundingMode = newMode;
  if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();
  renderCategoriesTable();
  try { await saveState(); } catch (_) {}
  if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
  const ppnDisp = newPpn.toLocaleString('id-ID', { maximumFractionDigits: 1 });
  showToast(`Pengaturan PPN ${ppnDisp}% & pembulatan harga jual disimpan.`);
  } finally {
    _pricingRulesSaveInFlight = false;
  }
}

function confirmRecalculateAllSellPrices() {
  const ppnInput = document.getElementById('hj-ppn-input');
  const rStepEl = document.getElementById('hj-rounding-step');
  const rModeEl = document.getElementById('hj-rounding-mode');
  const targetPpn = ppnInput ? _clampPpn1Dec(ppnInput.value) : getActivePpnPct();
  if (ppnInput) ppnInput.value = String(targetPpn);
  const targetStep = rStepEl ? String(rStepEl.value ?? '500') : String(state?.settings?.priceRoundingStep ?? '500');
  const targetMode = rModeEl ? String(rModeEl.value || 'ceil') : String(state?.settings?.priceRoundingMode || 'ceil');
  const autoCount = (state.medicines || []).filter(m => String(m?.priceMode || 'auto').trim().toLowerCase() !== 'manual').length;
  if (!autoCount) {
    showToast('Tidak ada obat dengan mode harga otomatis.', 'error');
    return;
  }
  const stepLabel = Number(targetStep) > 0 ? `Kelipatan Rp ${Number(targetStep).toLocaleString('id-ID')} (${targetMode === 'round' ? 'Terdekat' : 'Ke Atas'})` : 'Tanpa Pembulatan';
  const ppnDisp = targetPpn.toLocaleString('id-ID', { maximumFractionDigits: 1 });
  requestConfirmAction(
    'Terapkan Tarif PPN, Markup & Pembulatan',
    `Hitung ulang harga jual untuk ${autoCount.toLocaleString('id-ID')} obat mode otomatis menggunakan rumus (Harga Beli + PPN ${ppnDisp}%) + Markup Golongan dengan ${stepLabel}?`,
    () => recalculateAllAutoSellPrices(targetPpn, targetStep, targetMode),
    'warning'
  );
}

let _recalcPricesInFlight = false;
async function recalculateAllAutoSellPrices(targetPpn, targetStep, targetMode) {
  if (_recalcPricesInFlight) return;
  _recalcPricesInFlight = true;
  try {
    state.settings = state.settings || {};
    state.settings.ppnPct = _clampPpn1Dec(targetPpn);
    if (targetStep !== undefined) state.settings.priceRoundingStep = String(targetStep);
    if (targetMode !== undefined) state.settings.priceRoundingMode = String(targetMode || 'ceil');
    let changedCount = 0;
    (state.medicines || []).forEach(med => {
      if (!med || String(med.priceMode || 'auto').trim().toLowerCase() === 'manual') return;
      const baseBuyForSell = (Number(med.grossBuyPrice) > 0) ? Number(med.grossBuyPrice) : Math.max(0, Number(med.buyPrice) || 0);
      const oldSell = Math.round(Number(med.sellPrice) || 0);
      const newSell = computeStandardSellPrice(baseBuyForSell, med.category);
      if (oldSell !== newSell) {
        recordSellPriceHistory(med, baseBuyForSell, baseBuyForSell, oldSell, newSell, 'Update Tarif PPN/Markup');
        med.sellPrice = newSell;
        changedCount += 1;
      }
    });
    if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();
    refreshAllViews();
    try { await saveState(); } catch (_) {}
    if (typeof updateNotifBadge === 'function') updateNotifBadge(true);
    if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
    if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
    const ppnDisp = state.settings.ppnPct.toLocaleString('id-ID', { maximumFractionDigits: 1 });
    showToast(changedCount > 0
      ? `Harga jual ${changedCount.toLocaleString('id-ID')} obat diperbarui & dicatat di riwayat.`
      : `Aturan PPN ${ppnDisp}% & pembulatan disimpan (tidak ada selisih harga baru).`);
  } finally {
    _recalcPricesInFlight = false;
  }
}
