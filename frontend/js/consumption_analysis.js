// =========================================================================
// consumption_analysis.js — Modul Analisis Konsumsi & Order SP (v72)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function computeConsumptionAnalysisRows(searchQuery = '') {
  const leadMonths = Math.max(1, parseInt(document.getElementById('consumption-lead-months')?.value, 10) || 1);
  const bufferPct = Math.max(0, Number(document.getElementById('consumption-buffer-pct')?.value) || 0);
  const cq = String(searchQuery || '').trim().toLowerCase();

  const allMeds = Array.isArray(state?.medicines) ? state.medicines : [];
  const txArr = Array.isArray(state?.transactions) ? state.transactions : [];
  const retArr = Array.isArray(state?.returns) ? state.returns : [];

  const medById = new Map();
  const medBySku = new Map();
  const medByName = new Map();
  allMeds.forEach(m => {
    if (!m) return;
    if (m.id !== undefined && m.id !== null) medById.set(String(m.id), m);
    if (m.sku) medBySku.set(String(m.sku).trim().toLowerCase(), m);
    if (m.name) medByName.set(String(m.name).trim().toLowerCase(), m);
  });

  const resolveMed = (it) => {
    if (!it || it.isServiceFee) return null;
    const iid = String(it.id || it.medicineId || '');
    if (iid && medById.has(iid)) return medById.get(iid);
    const isku = String(it.sku || '').trim().toLowerCase();
    if (isku && medBySku.has(isku)) return medBySku.get(isku);
    const iname = String(it.name || it.medicineName || '').trim().toLowerCase();
    if (iname && medByName.has(iname)) return medByName.get(iname);
    return null;
  };

  const grossSoldMap = new Map();
  const saleDatesByMed = new Map();
  txArr.forEach(trx => {
    if (!Array.isArray(trx?.items)) return;
    const _st = String(trx?.status || '').trim().toLowerCase();
    if (_st === 'batal' || _st === 'void' || _st === 'dibatalkan' || _st === 'cancelled' || _st === 'canceled') return;
    const dStr = String(trx.date || '').replace('T', ' ').slice(0, 10);
    trx.items.forEach(it => {
      const med = resolveMed(it);
      if (!med) return;
      const mid = String(med.id);
      const factor = (String(it.unitMode || '').toLowerCase() === 'purchase') ? getMedUnitFactor(med) : 1;
      const qtyBase = Math.max(0, Number(it.qty) || 0) * factor;
      if (qtyBase <= 0) return;
      grossSoldMap.set(mid, (grossSoldMap.get(mid) || 0) + qtyBase);
      if (dStr) {
        const arr = saleDatesByMed.get(mid) || [];
        arr.push(dStr);
        saleDatesByMed.set(mid, arr);
      }
    });
  });

  const returnMap = new Map();
  retArr.forEach(ret => {
    if (!ret) return;
    const rtType = String(ret.type || ret.returnType || 'Retur Penjualan').trim().toLowerCase();
    if (rtType && !rtType.includes('jual')) return;
    const rtSt = String(ret.status || 'Selesai').trim().toLowerCase();
    if (rtSt === 'batal' || rtSt === 'void' || rtSt === 'dibatalkan' || rtSt === 'cancelled' || rtSt === 'canceled') return;
    const med = resolveMed(ret);
    if (!med) return;
    const mid = String(med.id);
    returnMap.set(mid, (returnMap.get(mid) || 0) + Math.max(0, Number(ret.qty) || 0));
  });

  const todayMs = new Date(getTodayISO() + 'T00:00:00').getTime();

  return allMeds
    .filter(m => !cq || String(m.name || '').toLowerCase().includes(cq) || String(m.sku || '').toLowerCase().includes(cq))
    .map(m => {
      const mid = String(m.id);
      const unitLbl = getMedSellUnitName(m);
      const curStock = Math.round(Math.max(0, typeof getEffectiveMedicineStock === 'function' ? getEffectiveMedicineStock(m) : (Number(m.stock) || 0)) * 10) / 10;
      const grossSold = grossSoldMap.get(mid) || 0;
      const retQty = returnMap.get(mid) || 0;
      const soldQty = Math.round(Math.max(0, grossSold - retQty) * 10) / 10;

      let spanMonths = 1;
      let activeDays = 30;
      const dates = saleDatesByMed.get(mid) || [];
      if (soldQty > 0 && dates.length > 0) {
        const sortedD = dates.slice().sort();
        const firstMs = new Date(sortedD[0] + 'T00:00:00').getTime();
        const lastMs = new Date(sortedD[sortedD.length - 1] + 'T00:00:00').getTime();
        const spanFromFirst = Number.isFinite(firstMs) && Number.isFinite(todayMs)
          ? Math.max(1, Math.round((todayMs - firstMs) / 86400000) + 1)
          : 30;
        const spanBetween = (Number.isFinite(firstMs) && Number.isFinite(lastMs))
          ? Math.round((lastMs - firstMs) / 86400000) + 1
          : 1;
        activeDays = Math.max(30, Math.max(spanFromFirst, spanBetween));
        spanMonths = Math.max(1, activeDays / 30);
      }

      const avgPerMonth = soldQty > 0 ? (soldQty / spanMonths) : 0;
      const baseNeed = avgPerMonth * leadMonths;
      const totalNeed = avgPerMonth > 0 ? Math.max(1, Math.ceil(baseNeed * (1 + bufferPct / 100) - 1e-9)) : 0;
      const orderPlan = totalNeed > curStock + 1e-6 ? Math.max(1, Math.ceil((totalNeed - curStock) - 1e-9)) : 0;

      return {
        med: m,
        id: m.id,
        sku: m.sku,
        name: m.name,
        unitLbl,
        soldQty,
        retQty,
        activeDays,
        spanMonths,
        avgPerMonth,
        totalNeed,
        curStock,
        orderPlan,
        leadMonths,
        bufferPct
      };
    });
}

function orderSingleConsumptionItemToSp(medId, customBaseQty = 0) {
  const m = (state?.medicines || []).find(x => String(x.id) === String(medId));
  if (!m) {
    showToast('Data obat tidak ditemukan.', 'error');
    return;
  }
  let neededBase = Math.max(0, Number(customBaseQty) || 0);
  if (neededBase <= 0) {
    const rows = computeConsumptionAnalysisRows('');
    const found = rows.find(r => String(r.id) === String(m.id));
    neededBase = found && found.orderPlan > 0 ? found.orderPlan : 1;
  }
  const factor = getMedUnitFactor(m);
  const spUnit = factor > 1 ? getMedPurchaseUnitName(m) : getMedSellUnitName(m);
  const qtyInSpUnit = factor > 1 ? Math.max(1, Math.ceil(neededBase / factor - 1e-9)) : Math.max(1, Math.ceil(neededBase - 1e-9));

  if (!Array.isArray(spDraftItems)) spDraftItems = [];
  const existing = spDraftItems.find(i => String(i.medicineId) === String(m.id));
  if (existing) {
    existing.qtyOrdered = Math.max(Number(existing.qtyOrdered) || 0, qtyInSpUnit);
  } else {
    spDraftItems.push({
      medicineId: m.id,
      sku: m.sku,
      name: m.name,
      unit: spUnit,
      sellUnit: getMedSellUnitName(m),
      unitConversion: factor,
      activeIngredient: '',
      dosageForm: '',
      qtyOrdered: qtyInSpUnit,
      qtyReceived: 0,
      defaultBuyPrice: Number(m.buyPrice) || 0
    });
  }

  if (typeof renderParetoAndMinMax === 'function') {
    renderParetoAndMinMax();
  }
  if (typeof renderPurchaseOrdersView === 'function') {
    renderPurchaseOrdersView();
  }
  showToast(`${m.name} (${qtyInSpUnit} ${spUnit}) masuk ke draf Surat Pesanan.`, 'success');
}

function createSpFromConsumptionPlan() {
  const rows = computeConsumptionAnalysisRows('');
  const candidates = rows.filter(r => r.orderPlan > 0);
  if (!candidates.length) {
    showToast('Tidak ada obat dengan rencana pengadaan > 0.', 'info');
    return;
  }
  const spMap = typeof getActiveSpInfoMap === 'function' ? getActiveSpInfoMap() : null;
  let skippedActive = 0;
  const toOrder = candidates.filter(r => {
    if (spMap && typeof getActiveSpInfoForMedicine === 'function') {
      const hasActive = getActiveSpInfoForMedicine(r.med, spMap).some(x => !x.isDraft);
      if (hasActive) {
        skippedActive += 1;
        return false;
      }
    }
    return true;
  });
  if (!toOrder.length) {
    showToast(`Seluruh ${skippedActive} obat rencana pengadaan sudah ada di SP Aktif.`, 'info');
    return;
  }
  const doFill = () => {
    if (!Array.isArray(spDraftItems)) spDraftItems = [];
    let added = 0;
    toOrder.forEach(r => {
      const m = r.med;
      const factor = getMedUnitFactor(m);
      const spUnit = factor > 1 ? getMedPurchaseUnitName(m) : getMedSellUnitName(m);
      const qtyInSpUnit = factor > 1 ? Math.max(1, Math.ceil(r.orderPlan / factor - 1e-9)) : Math.max(1, Math.ceil(r.orderPlan - 1e-9));
      const existing = spDraftItems.find(i => String(i.medicineId) === String(m.id));
      if (existing) {
        existing.qtyOrdered = Math.max(Number(existing.qtyOrdered) || 0, qtyInSpUnit);
      } else {
        spDraftItems.push({
          medicineId: m.id,
          sku: m.sku,
          name: m.name,
          unit: spUnit,
          sellUnit: getMedSellUnitName(m),
          unitConversion: factor,
          activeIngredient: '',
          dosageForm: '',
          qtyOrdered: qtyInSpUnit,
          qtyReceived: 0,
          defaultBuyPrice: Number(m.buyPrice) || 0
        });
      }
      added += 1;
    });
    if (typeof renderParetoAndMinMax === 'function') renderParetoAndMinMax();
    if (typeof renderPurchaseOrdersView === 'function') renderPurchaseOrdersView();
    showToast(
      `${added} obat dari rencana pengadaan masuk ke draf SP` + (skippedActive > 0 ? ` (${skippedActive} dilewati karena sudah ada di SP Aktif).` : '.'),
      'success'
    );
  };
  const msg = `Masukkan ${toOrder.length.toLocaleString('id-ID')} obat dari rencana pengadaan ke Draf Surat Pesanan` + (skippedActive > 0 ? ` (${skippedActive} item sudah di SP Aktif akan dilewati)` : '') + `?`;
  if (typeof requestConfirmAction === 'function') {
    requestConfirmAction('Konfirmasi Buat Draf SP', msg, doFill, 'primary');
  } else {
    doFill();
  }
}
