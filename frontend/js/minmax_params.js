// =========================================================================
// minmax_params.js — Modul Parameter Global Min-Max & SP Aktif (v72)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function getMinMaxGlobalParams() {
  const savedLt = Number(state?.settings?.minMaxLeadTimeDays);
  const savedSs = Number(state?.settings?.minMaxSafetyDays);
  const savedCy = Number(state?.settings?.minMaxCycleDays);
  const savedAvg = Number(state?.settings?.minMaxAvgDays);

  const leadTimeDays = Number.isFinite(savedLt) && savedLt >= 0 ? Math.min(365, Math.round(savedLt * 10) / 10) : 3;
  const safetyDays = Number.isFinite(savedSs) && savedSs >= 0 ? Math.min(365, Math.round(savedSs * 10) / 10) : 2;
  const cycleDays = Number.isFinite(savedCy) && savedCy >= 1 ? Math.min(365, Math.round(savedCy)) : 14;
  const avgDays = Number.isFinite(savedAvg) && savedAvg >= 1 ? Math.min(365, Math.round(savedAvg)) : 30;

  return { leadTimeDays, safetyDays, cycleDays, avgDays };
}
window.getMinMaxGlobalParams = getMinMaxGlobalParams;

let _minMaxInputsInitialized = false;
function syncMinMaxParamInputsFromSettings(forceReset = false) {
  const { leadTimeDays, safetyDays, cycleDays, avgDays } = getMinMaxGlobalParams();
  const shouldWrite = !_minMaxInputsInitialized || forceReset;

  const avgEl = document.getElementById('minmax-avgdays-input');
  const ltEl = document.getElementById('minmax-leadtime-input');
  const ssEl = document.getElementById('minmax-safety-input');
  const cyEl = document.getElementById('minmax-cycle-input');
  if (shouldWrite) {
    if (avgEl) avgEl.value = String(avgDays);
    if (ltEl) ltEl.value = String(leadTimeDays);
    if (ssEl) ssEl.value = String(safetyDays);
    if (cyEl) cyEl.value = String(cycleDays);
  }

  const dAvg = document.getElementById('def-avgdays-input');
  const dLt = document.getElementById('def-leadtime-input');
  const dSs = document.getElementById('def-safety-input');
  const dCy = document.getElementById('def-cycle-input');
  if (shouldWrite) {
    if (dAvg) dAvg.value = String(avgDays);
    if (dLt) dLt.value = String(leadTimeDays);
    if (dSs) dSs.value = String(safetyDays);
    if (dCy) dCy.value = String(cycleDays);
  }

  const defSalesEl = document.getElementById('def-sales-days');
  if (defSalesEl && shouldWrite) {
    if (![...defSalesEl.options].some(o => Number(o.value) === avgDays)) {
      const opt = document.createElement('option');
      opt.value = String(avgDays);
      opt.textContent = `Laku ${avgDays} hr`;
      defSalesEl.appendChild(opt);
    }
    defSalesEl.value = String(avgDays);
  }

  if (avgEl || ltEl || dAvg || dLt) {
    _minMaxInputsInitialized = true;
  }
}
window.syncMinMaxParamInputsFromSettings = syncMinMaxParamInputsFromSettings;

async function applyUnifiedPlanningParams(source = 'minmax', overrides = null, opts = {}) {
  const cur = getMinMaxGlobalParams();
  let rawAvg = cur.avgDays;
  let rawLt = cur.leadTimeDays;
  let rawSs = cur.safetyDays;
  let rawCy = cur.cycleDays;

  if (source === 'defekta') {
    const dAvg = document.getElementById('def-avgdays-input');
    const dLt = document.getElementById('def-leadtime-input');
    const dSs = document.getElementById('def-safety-input');
    const dCy = document.getElementById('def-cycle-input');
    if (dAvg && dAvg.value !== '') rawAvg = Number(dAvg.value);
    if (dLt && dLt.value !== '') rawLt = Number(dLt.value);
    if (dSs && dSs.value !== '') rawSs = Number(dSs.value);
    if (dCy && dCy.value !== '') rawCy = Number(dCy.value);
  } else if (source === 'minmax') {
    const avgEl = document.getElementById('minmax-avgdays-input');
    const ltEl = document.getElementById('minmax-leadtime-input');
    const ssEl = document.getElementById('minmax-safety-input');
    const cyEl = document.getElementById('minmax-cycle-input');
    if (avgEl && avgEl.value !== '') rawAvg = Number(avgEl.value);
    if (ltEl && ltEl.value !== '') rawLt = Number(ltEl.value);
    if (ssEl && ssEl.value !== '') rawSs = Number(ssEl.value);
    if (cyEl && cyEl.value !== '') rawCy = Number(cyEl.value);
  }

  if (overrides && typeof overrides === 'object') {
    if (overrides.avgDays !== undefined && overrides.avgDays !== null && overrides.avgDays !== '') rawAvg = Number(overrides.avgDays);
    if (overrides.leadTimeDays !== undefined && overrides.leadTimeDays !== null && overrides.leadTimeDays !== '') rawLt = Number(overrides.leadTimeDays);
    if (overrides.safetyDays !== undefined && overrides.safetyDays !== null && overrides.safetyDays !== '') rawSs = Number(overrides.safetyDays);
    if (overrides.cycleDays !== undefined && overrides.cycleDays !== null && overrides.cycleDays !== '') rawCy = Number(overrides.cycleDays);
  }

  const avgDays = Number.isFinite(rawAvg) && rawAvg >= 1 ? Math.min(365, Math.round(rawAvg)) : cur.avgDays;
  const leadTimeDays = Number.isFinite(rawLt) && rawLt >= 0 ? Math.min(365, Math.round(rawLt * 10) / 10) : cur.leadTimeDays;
  const safetyDays = Number.isFinite(rawSs) && rawSs >= 0 ? Math.min(365, Math.round(rawSs * 10) / 10) : cur.safetyDays;
  const cycleDays = Number.isFinite(rawCy) && rawCy >= 1 ? Math.min(365, Math.round(rawCy)) : cur.cycleDays;

  if (state && state.settings) {
    state.settings.minMaxAvgDays = avgDays;
    state.settings.minMaxLeadTimeDays = leadTimeDays;
    state.settings.minMaxSafetyDays = safetyDays;
    state.settings.minMaxCycleDays = cycleDays;
  }

  // Sinkronkan semua input di Perencanaan & Stok + Defekta Obat
  syncMinMaxParamInputsFromSettings(true);

  if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches({ movements: false, pareto: true });
  if (typeof saveState === 'function') saveState();
  if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
    try { await window.ApotekSQLite.syncNow(); } catch (_) {}
  }

  // 1) Update Perencanaan & Stok (Min-Max)
  if (typeof renderParetoAndMinMax === 'function') {
    try { renderParetoAndMinMax(); } catch (_) {}
  }
  // 2) Update Analisis -> Pareto / ABC (selaraskan range_days)
  if (source !== 'pareto' && typeof window.syncParetoRangeDaysFromPlanning === 'function') {
    try { window.syncParetoRangeDaysFromPlanning(avgDays, typeof activeView !== 'undefined' && activeView === 'analysis'); } catch (_) {}
  }
  // 3) Update Defekta Obat
  if (typeof window.loadDefektaView === 'function') {
    if (source === 'defekta' || (typeof activeView !== 'undefined' && activeView === 'defekta')) {
      window.loadDefektaView();
    } else if (typeof markAllViewsDirty === 'function') {
      markAllViewsDirty(typeof activeView !== 'undefined' ? activeView : null);
    }
  }

  if (!opts.silent && typeof showToast === 'function') {
    showToast(`Parameter tersinkron: Rata-rata/Pareto ${avgDays} hr • LT ${leadTimeDays} hr • SS ${safetyDays} hr • Siklus ${cycleDays} hr.`, 'success');
  }
  return { avgDays, leadTimeDays, safetyDays, cycleDays };
}
window.applyUnifiedPlanningParams = applyUnifiedPlanningParams;

function applyMinMaxAnalysisParams() {
  return applyUnifiedPlanningParams('minmax');
}
window.applyMinMaxAnalysisParams = applyMinMaxAnalysisParams;

function applyDefektaPlanningParams() {
  return applyUnifiedPlanningParams('defekta');
}
window.applyDefektaPlanningParams = applyDefektaPlanningParams;

function getActiveSpInfoMap() {
  const map = new Map();
  const addInfo = (medId, sku, label, statusText, spId, isDraft) => {
    const keys = [];
    if (medId !== undefined && medId !== null && String(medId).trim()) keys.push('id:' + String(medId).trim());
    if (sku && String(sku).trim()) keys.push('sku:' + String(sku).trim().toLowerCase());
    keys.forEach(k => {
      const arr = map.get(k) || [];
      if (!arr.some(x => x.spId === spId && x.isDraft === isDraft)) {
        arr.push({ label, statusText, spId, isDraft });
        map.set(k, arr);
      }
    });
  };

  // 1. Cek di Draf SP (spDraftItems) yang sedang disusun
  if (Array.isArray(spDraftItems)) {
    spDraftItems.forEach(it => {
      if (!it) return;
      addInfo(it.medicineId ?? it.id, it.sku, 'Draf SP', 'Dalam Draf SP', 'DRAFT', true);
    });
  }

  // 2. Cek di Surat Pesanan (state.purchaseOrders) yang masih aktif / belum selesai diterima
  const poArr = Array.isArray(state?.purchaseOrders) ? state.purchaseOrders : [];
  poArr.forEach(sp => {
    if (!sp) return;
    const st = String(sp.status || '').trim();
    if (st === 'Selesai Diterima' || st === 'Dibatalkan') return;
    const spCode = String(sp.id || 'SP');
    (sp.items || []).forEach(it => {
      if (!it) return;
      const ordered = Number(it.qtyOrdered) || 0;
      const received = Number(it.qtyReceived) || 0;
      if (ordered > 0 && received >= ordered) return;
      addInfo(it.medicineId ?? it.id, it.sku, spCode, st || 'Menunggu Kedatangan', spCode, false);
    });
  });

  return map;
}

function getActiveSpInfoForMedicine(med, spInfoMap) {
  const m = spInfoMap || getActiveSpInfoMap();
  const idKey = (med?.id !== undefined && med?.id !== null) ? ('id:' + String(med.id).trim()) : '';
  const skuKey = med?.sku ? ('sku:' + String(med.sku).trim().toLowerCase()) : '';
  const found = [];
  if (idKey && m.has(idKey)) found.push(...m.get(idKey));
  if (skuKey && m.has(skuKey)) {
    m.get(skuKey).forEach(x => {
      if (!found.some(y => y.spId === x.spId && y.isDraft === x.isDraft)) found.push(x);
    });
  }
  return found;
}

function reorderSingleMedicineToSp(medId, opts = null) {
  const m = (state?.medicines || []).find(x => String(x.id) === String(medId));
  if (!m) {
    if (!opts?.silent) showToast('Data obat tidak ditemukan.', 'error');
    return false;
  }
  const factor = getMedUnitFactor(m);
  const spUnit = factor > 1 ? getMedPurchaseUnitName(m) : getMedSellUnitName(m);
  let qtyInSpUnit = 0;
  if (opts && Number(opts.qtyPurchase) > 0 && factor > 1) {
    qtyInSpUnit = Math.max(1, Math.ceil(Number(opts.qtyPurchase) - 1e-9));
  } else if (opts && Number(opts.qtyBase) > 0) {
    const nb = Math.max(1, Math.ceil(Number(opts.qtyBase) - 1e-9));
    qtyInSpUnit = factor > 1 ? Math.max(1, Math.ceil(nb / factor - 1e-9)) : nb;
  } else {
    const stock = typeof getEffectiveMedicineStock === 'function' ? getEffectiveMedicineStock(m) : (Number(m.stock) || 0);
    const mm = getEffectiveMinMax(m);
    const minSt = Number(mm.minStock) || 0;
    const maxSt = Math.max(minSt, Number(mm.maxStock) || 0);
    const neededBase = Math.max(1, Math.ceil((maxSt > stock ? (maxSt - stock) : (minSt > 0 ? minSt : 1)) - 1e-9));
    qtyInSpUnit = factor > 1 ? Math.max(1, Math.ceil(neededBase / factor - 1e-9)) : neededBase;
  }

  const chosenBuyPrice = (opts && Number(opts.buyPrice) > 0) ? Number(opts.buyPrice) : (Number(m.buyPrice) || 0);
  if (!Array.isArray(spDraftItems)) spDraftItems = [];
  const existing = spDraftItems.find(i => String(i.medicineId) === String(m.id));
  if (existing) {
    existing.qtyOrdered = Math.max(Number(existing.qtyOrdered) || 0, qtyInSpUnit);
    if (chosenBuyPrice > 0) existing.defaultBuyPrice = chosenBuyPrice;
  } else {
    spDraftItems.push({
      medicineId: m.id,
      sku: m.sku,
      name: m.name,
      unit: spUnit,
      sellUnit: getMedSellUnitName(m),
      unitConversion: factor,
      qtyOrdered: qtyInSpUnit,
      qtyReceived: 0,
      defaultBuyPrice: chosenBuyPrice
    });
  }

  const supName = String(opts?.supplierName || '').trim();
  const forceSup = Boolean(opts?.forceSupplier);
  if (supName) {
    const supSel = document.getElementById('sp-supplier-select');
    if (supSel && (forceSup || !supSel.value)) {
      const hasOpt = Array.from(supSel.options || []).some(o => String(o.value || '').trim().toLowerCase() === supName.toLowerCase());
      if (!hasOpt) {
        const opt = document.createElement('option');
        opt.value = supName;
        opt.textContent = supName;
        supSel.appendChild(opt);
      }
      const matchedOpt = Array.from(supSel.options || []).find(o => String(o.value || '').trim().toLowerCase() === supName.toLowerCase());
      supSel.value = matchedOpt ? matchedOpt.value : supName;
      if (typeof populatePbfDatalist === 'function') populatePbfDatalist();
    }
  }

  if (!opts?.skipRender) {
    if (typeof renderParetoAndMinMax === 'function') renderParetoAndMinMax();
    if (typeof renderPurchaseOrdersView === 'function') renderPurchaseOrdersView();
    if (typeof window.__renderDefektaTablePage === 'function') window.__renderDefektaTablePage();
  }
  if (!opts?.silent) {
    showToast(`${m.name} (${qtyInSpUnit} ${spUnit}) masuk ke draf Surat Pesanan${supName ? ' — ' + supName : ''}.`, 'success');
  }
  return true;
}
