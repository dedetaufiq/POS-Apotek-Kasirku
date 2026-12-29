// =========================================================================
// returns_actions.js — Modul Proses, Edit, Hapus & Filter Retur (v204)
// =========================================================================

function validateReturnQuotaAgainstRef(returnType, refNo, med, rawQty, sourceUnit, baseQty, sellUnit, excludeReturnId = '', isPurchaseUnit = false) {
  if (!med) return { ok: false, error: 'Pilih obat terlebih dahulu.' };
  const minRaw = isPurchaseUnit ? 1 : 0.1;
  if (!Number.isFinite(rawQty) || rawQty < minRaw || !Number.isFinite(baseQty) || baseQty <= 0) {
    return { ok: false, error: isPurchaseUnit ? 'Jumlah retur satuan besar minimal 1.' : 'Jumlah retur minimal 0,1.' };
  }
  const refClean = String(refNo || '').trim();
  if (!refClean || refClean === '-') {
    return { ok: true };
  }
  if (typeof getReturnReferenceQuota !== 'function') return { ok: true };
  const quota = getReturnReferenceQuota(returnType, refClean, med.id, excludeReturnId);
  if (!quota.foundRef) return { ok: true };
  if (quota.totalBase <= 0) {
    return {
      ok: false,
      error: `"${med.name}" tidak ditemukan pada referensi ${refClean} dan tidak dapat diretur.`
    };
  }
  if (quota.remainingBase <= 0) {
    return {
      ok: false,
      error: `Seluruh jumlah "${med.name}" pada ${refClean} (${_retFmtDec1(quota.totalBase)} ${sellUnit}) sudah pernah diretur.`
    };
  }
  if (baseQty > quota.remainingBase + 1e-6) {
    const qtyDesc = (String(sourceUnit).toLowerCase() !== String(sellUnit).toLowerCase())
      ? `${_retFmtDec1(rawQty)} ${sourceUnit} = ${_retFmtDec1(baseQty)} ${sellUnit}`
      : `${_retFmtDec1(rawQty)} ${sourceUnit}`;
    const msg = quota.alreadyReturnedBase > 0
      ? `Jumlah retur "${med.name}" (${qtyDesc}) melebihi sisa yang dapat diretur pada ${refClean} (sisa maks. ${_retFmtDec1(quota.remainingBase)} ${sellUnit} dari ${_retFmtDec1(quota.totalBase)} ${sellUnit} ${quota.refActionLabel}).`
      : `Jumlah retur "${med.name}" (${qtyDesc}) tidak boleh melebihi jumlah yang ${quota.refActionLabel} pada ${refClean} (maks. ${_retFmtDec1(quota.remainingBase)} ${sellUnit}).`;
    return { ok: false, error: msg };
  }
  return { ok: true };
}

function confirmAndProcessReturnEntry() {
  const returnType = document.getElementById('ret-type-select')?.value || 'Retur Penjualan';
  if (returnType === 'Retur Penjualan' && typeof window.ensureShiftOpenForCart === 'function' && !window.ensureShiftOpenForCart('PC')) {
    return;
  }
  const refNo = (document.getElementById('ret-ref-select')?.value || '').trim();
  const medId = document.getElementById('ret-med-select')?.value;
  const unitMode = document.getElementById('ret-unit-select')?.value || 'sell';
  if (!refNo) {
    showToast('Pilih Referensi Struk / Faktur terlebih dahulu.', 'error');
    return;
  }
  const med = (state.medicines || []).find(m => String(m.id) === String(medId));
  if (!med) {
    showToast('Pilih obat terlebih dahulu.', 'error');
    return;
  }
  const factor = getMedUnitFactor(med);
  const isPurchaseUnit = (unitMode === 'purchase') && factor > 1;
  const parsedRaw = _parseReturnQty(document.getElementById('ret-qty-input')?.value, isPurchaseUnit);
  if (!Number.isFinite(parsedRaw)) {
    showToast(isPurchaseUnit ? 'Jumlah retur satuan besar minimal 1.' : 'Jumlah retur minimal 0,1.', 'error');
    return;
  }
  const sellUnit = getMedSellUnitName(med);
  const sourceUnit = isPurchaseUnit ? getMedPurchaseUnitName(med) : sellUnit;
  const baseQty = Math.round((isPurchaseUnit ? parsedRaw * factor : parsedRaw) * 10) / 10;

  const chk = validateReturnQuotaAgainstRef(returnType, refNo, med, parsedRaw, sourceUnit, baseQty, sellUnit, '', isPurchaseUnit);
  if (!chk.ok) {
    showToast(chk.error, 'error');
    return;
  }
  if (returnType === 'Retur Pembelian' && (Number(med.stock) || 0) + 1e-6 < baseQty) {
    showToast(`Stok ${med.name} tidak cukup untuk retur pembelian (${_retFmtDec1(parsedRaw)} ${sourceUnit} = ${_retFmtDec1(baseQty)} ${sellUnit}, stok: ${_retFmtDec1(med.stock)} ${sellUnit}).`, 'error');
    return;
  }
  const refInfo = resolveReturnRefItemInfo(returnType, refNo, med.id, med);
  const estVal = computeReturnValue(med, returnType, baseQty, refInfo);
  requestConfirmAction(
    'Konfirmasi Proses Retur',
    `Proses ${returnType.toLowerCase()} "${med.name}" sebanyak ${_retFmtDec1(parsedRaw)} ${sourceUnit} senilai ${formatRupiah(estVal)} (ref. ${refNo}) dan perbarui stok sistem?`,
    () => processReturnEntry()
  );
}
window.confirmAndProcessReturnEntry = confirmAndProcessReturnEntry;

let _returnEntryInFlight = false;
async function processReturnEntry() {
  if (_returnEntryInFlight) return;
  _returnEntryInFlight = true;
  try {
  if (!Array.isArray(state.returns)) state.returns = [];
  const returnType = document.getElementById('ret-type-select')?.value || 'Retur Penjualan';
  if (returnType === 'Retur Penjualan' && typeof window.ensureShiftOpenForCart === 'function' && !window.ensureShiftOpenForCart('PC')) {
    return;
  }
  const refNo = (document.getElementById('ret-ref-select')?.value || '').trim();
  const medId = document.getElementById('ret-med-select')?.value;
  const unitMode = document.getElementById('ret-unit-select')?.value || 'sell';
  const reason = (document.getElementById('ret-reason-input')?.value || '').trim() || 'Retur obat';

  if (!refNo || refNo === '-') {
    showToast('Pilih Referensi Struk / Faktur terlebih dahulu.', 'error');
    return;
  }
  const med = (state.medicines || []).find(m => String(m.id) === String(medId));
  if (!med) {
    showToast('Pilih obat terlebih dahulu.', 'error');
    return;
  }
  const factor = getMedUnitFactor(med);
  const isPurchaseUnit = (unitMode === 'purchase') && factor > 1;
  const rawQty = _parseReturnQty(document.getElementById('ret-qty-input')?.value, isPurchaseUnit);
  if (!Number.isFinite(rawQty)) {
    showToast(isPurchaseUnit ? 'Jumlah retur satuan besar minimal 1.' : 'Jumlah retur minimal 0,1.', 'error');
    return;
  }

  const sellUnit = getMedSellUnitName(med);
  const sourceUnit = isPurchaseUnit ? getMedPurchaseUnitName(med) : sellUnit;
  const baseQty = Math.round((isPurchaseUnit ? rawQty * factor : rawQty) * 10) / 10;

  const quotaCheck = validateReturnQuotaAgainstRef(returnType, refNo, med, rawQty, sourceUnit, baseQty, sellUnit, '', isPurchaseUnit);
  if (!quotaCheck.ok) {
    showToast(quotaCheck.error, 'error');
    return;
  }

  if (returnType === 'Retur Pembelian' && (Number(med.stock) || 0) + 1e-6 < baseQty) {
    showToast(`Stok ${med.name} tidak cukup untuk retur pembelian (${_retFmtDec1(rawQty)} ${sourceUnit} = ${_retFmtDec1(baseQty)} ${sellUnit}, stok: ${_retFmtDec1(med.stock)} ${sellUnit}).`, 'error');
    return;
  }

  const refInfo = resolveReturnRefItemInfo(returnType, refNo, med.id, med);
  const retBatch = refInfo.batch || med.batch || '';
  const retEd = refInfo.expiryDate || med.expiryDate || '';
  const retBuyPrice = refInfo.unitBuyPrice || (Number(med?.buyPrice) || 0);
  const value = computeReturnValue(med, returnType, baseQty, refInfo);
  const retCashier = (typeof getActiveSessionStaffName === 'function' ? getActiveSessionStaffName() : '') || (state?.settings?.apotekerName || 'Admin/Kasir');
  const retSupplier = returnType === 'Retur Pembelian' ? (refInfo.supplierName || '') : '';

  const retPrefix = 'RET-' + getTodayISO().replace(/-/g, '') + '-';
  const existingRetIds = new Set();
  let maxRetSeq = 0;
  for (const r of state.returns) {
    const rid = String(r?.id || '').trim();
    if (!rid) continue;
    existingRetIds.add(rid);
    if (rid.startsWith(retPrefix)) {
      const n = parseInt(rid.slice(retPrefix.length), 10);
      if (Number.isFinite(n) && n > maxRetSeq) maxRetSeq = n;
    }
  }
  let nextRetSeq = Math.max(maxRetSeq + 1, 1);
  let retId = retPrefix + String(nextRetSeq).padStart(2, '0');
  while (existingRetIds.has(retId)) {
    nextRetSeq += 1;
    retId = retPrefix + String(nextRetSeq).padStart(2, '0');
  }

  applyReturnStockDelta(med, returnType, baseQty, retBatch, retEd, retBuyPrice);
  const unitNote = isPurchaseUnit ? ` [${_retFmtDec1(rawQty)} ${sourceUnit}]` : '';
  if (returnType === 'Retur Penjualan') {
    logStockMovement(med.id, retId, 'Masuk', `Retur Penjualan (${refNo})${unitNote}: ${reason}`, baseQty, 0, med.stock, retBatch, retEd);
  } else {
    logStockMovement(med.id, retId, 'Keluar', `Retur Pembelian (${refNo})${unitNote}: ${reason}`, 0, baseQty, med.stock, retBatch, retEd);
  }

  const nowRet = new Date();
  const actShiftRet = window.__activeEmployeeShift;
  const activeShiftIdRet = (actShiftRet && String(actShiftRet.status || 'open').toLowerCase() === 'open' && actShiftRet.id)
    ? String(actShiftRet.id).trim()
    : '';
  state.returns.unshift({
    id: retId,
    date: getLocalDateTimeSQL(nowRet),
    timestamp: nowRet.toISOString(),
    type: returnType,
    returnType,
    refNo,
    medicineId: med.id,
    sku: med.sku,
    medicineName: med.name,
    sourceUnit,
    sourceQty: rawQty,
    unitConversion: factor,
    sellUnit,
    qty: baseQty,
    buyPrice: retBuyPrice,
    value,
    reason,
    batch: retBatch,
    expiryDate: retEd,
    cashier: retCashier,
    supplierName: retSupplier,
    status: 'Selesai',
    shiftId: activeShiftIdRet
  });

  document.getElementById('ret-reason-input').value = '';
  document.getElementById('ret-qty-input').value = '1';
  refreshAllViews();
  if (typeof onReturnRefChange === 'function') onReturnRefChange();
  try { await saveState(); } catch (_) {}
  if (typeof updateNotifBadge === 'function') updateNotifBadge(true);
  if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
  if (typeof window.loadShiftsView === 'function') window.loadShiftsView();
  if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
  showToast(`${retId} diproses (${_retFmtDec1(rawQty)} ${sourceUnit} • ${formatRupiah(value)}).`);
  } finally {
    _returnEntryInFlight = false;
  }
}

function openEditReturnModal(retId) {
  const ret = (state.returns || []).find(r => String(r.id) === String(retId));
  if (!ret) return;

  document.getElementById('edit-ret-id').value = ret.id;
  document.getElementById('edit-ret-code-label').textContent = `No. Retur: ${ret.id}`;
  const retDateIso = String(ret.date || getTodayISO()).slice(0, 10);
  document.getElementById('edit-ret-date').value = retDateIso;
  const editDateDisp = document.getElementById('edit-ret-date-display');
  if (editDateDisp && typeof formatDateDDMMYYYY === 'function') {
    editDateDisp.value = formatDateDDMMYYYY(retDateIso);
  }
  document.getElementById('edit-ret-type').value = ret.type || ret.returnType || 'Retur Penjualan';
  document.getElementById('edit-ret-ref').value = ret.refNo || '-';

  const medSel = document.getElementById('edit-ret-med');
  medSel.innerHTML = (state.medicines || []).map(m =>
    `<option value="${escapeHtml(m.id)}">${escapeHtml(m.sku)} — ${escapeHtml(m.name)} (Stok: ${_retFmtDec1(m.stock)} ${escapeHtml(getMedSellUnitName(m))})</option>`
  ).join('');
  if (ret.medicineId && (state.medicines || []).some(m => String(m.id) === String(ret.medicineId))) {
    medSel.value = String(ret.medicineId);
  } else if (state.medicines && state.medicines.length) {
    medSel.value = String(state.medicines[0].id);
  }

  const med = (state.medicines || []).find(m => String(m.id) === String(medSel.value));
  const factor = med ? getMedUnitFactor(med) : 1;
  const sellUnit = med ? getMedSellUnitName(med) : 'Strip';
  const purchaseUnit = med ? getMedPurchaseUnitName(med) : '';
  const rawSrc = String(ret.sourceUnit || '').trim();
  const isPurchase = (
    factor > 1 &&
    purchaseUnit &&
    rawSrc.toLowerCase() === purchaseUnit.toLowerCase() &&
    rawSrc.toLowerCase() !== sellUnit.toLowerCase()
  );
  populateEditReturnUnitOptions(isPurchase ? 'purchase' : 'sell');

  const displayQty = isPurchase
    ? Math.max(1, Math.round(Number(ret.sourceQty) || ((Number(ret.qty) || 1) / factor) || 1))
    : Math.max(0.1, Math.round((Number(ret.qty) || 0.1) * 10) / 10);

  document.getElementById('edit-ret-qty').value = String(displayQty);
  document.getElementById('edit-ret-reason').value = ret.reason || '';
  if (typeof syncEditReturnQtyLimitUI === 'function') syncEditReturnQtyLimitUI(false);

  document.getElementById('return-edit-modal').classList.remove('hidden');
}

function closeEditReturnModal() {
  document.getElementById('return-edit-modal').classList.add('hidden');
}

let _returnEditInFlight = false;
bindFormWithConfirmation(
  'edit-return-form',
  'Konfirmasi Simpan Perubahan Retur',
  () => 'Simpan perubahan item retur obat ini dan sesuaikan stok sistem?',
  async function (e) {
    e.preventDefault();
    if (_returnEditInFlight) return;
    _returnEditInFlight = true;
    try {
    const retId = document.getElementById('edit-ret-id').value;
    const ret = (state.returns || []).find(r => String(r.id) === String(retId));
    if (!ret) return;

    const oldType = ret.type || ret.returnType || 'Retur Penjualan';
    const oldBaseQty = Math.round(Math.max(0, Number(ret.qty) || 0) * 10) / 10;
    const oldMed = (state.medicines || []).find(m => String(m.id) === String(ret.medicineId));
    const oldBatch = String(ret.batch || '').trim();
    const oldEd = String(ret.expiryDate || '').trim().slice(0, 10);
    const oldBuy = Number(ret.buyPrice) || (Number(oldMed?.buyPrice) || 0);

    const newType = document.getElementById('edit-ret-type').value || 'Retur Penjualan';
    const newRef = (document.getElementById('edit-ret-ref').value || '').trim() || '-';
    const newMedId = document.getElementById('edit-ret-med').value;
    const newUnitMode = document.getElementById('edit-ret-unit')?.value || 'sell';
    const newReason = (document.getElementById('edit-ret-reason').value || '').trim() || 'Retur obat';
    const newDate = String(document.getElementById('edit-ret-date').value || ret.date || getTodayISO()).slice(0, 10);

    const newMed = (state.medicines || []).find(m => String(m.id) === String(newMedId));
    if (!newMed) {
      showToast('Obat tidak ditemukan.', 'error');
      return;
    }

    const factor = getMedUnitFactor(newMed);
    const isPurchaseUnit = (newUnitMode === 'purchase') && factor > 1;
    const newRawQty = _parseReturnQty(document.getElementById('edit-ret-qty').value, isPurchaseUnit);
    if (!Number.isFinite(newRawQty)) {
      showToast(isPurchaseUnit ? 'Jumlah retur satuan besar minimal 1.' : 'Jumlah retur minimal 0,1.', 'error');
      return;
    }
    const sellUnit = getMedSellUnitName(newMed);
    const sourceUnit = isPurchaseUnit ? getMedPurchaseUnitName(newMed) : sellUnit;
    const newBaseQty = Math.round((isPurchaseUnit ? newRawQty * factor : newRawQty) * 10) / 10;

    const editQuotaCheck = validateReturnQuotaAgainstRef(newType, newRef, newMed, newRawQty, sourceUnit, newBaseQty, sellUnit, ret.id, isPurchaseUnit);
    if (!editQuotaCheck.ok) {
      showToast(editQuotaCheck.error, 'error');
      return;
    }

    if (oldMed && oldBaseQty > 0 && oldType === 'Retur Penjualan') {
      const sameMedAdd = (String(oldMed.id) === String(newMed.id) && newType === 'Retur Penjualan') ? newBaseQty : 0;
      const sameMedSub = (String(oldMed.id) === String(newMed.id) && newType === 'Retur Pembelian') ? newBaseQty : 0;
      const projectedOldMed = (Number(oldMed.stock) || 0) - oldBaseQty + sameMedAdd - sameMedSub;
      if (projectedOldMed < -1e-6) {
        showToast(`Stok ${oldMed.name} tidak mencukupi untuk koreksi retur (tersedia: ${_retFmtDec1(oldMed.stock)} ${getMedSellUnitName(oldMed)}).`, 'error');
        return;
      }
    }

    const refInfo = resolveReturnRefItemInfo(newType, newRef, newMed.id, newMed);
    const newBatch = refInfo.batch || (String(oldMed?.id) === String(newMed.id) ? oldBatch : '') || newMed.batch || '';
    const newEd = refInfo.expiryDate || (String(oldMed?.id) === String(newMed.id) ? oldEd : '') || newMed.expiryDate || '';
    const newBuyPrice = refInfo.unitBuyPrice || (Number(newMed?.buyPrice) || 0);

    if (oldMed && oldBaseQty > 0) {
      applyReturnStockDelta(oldMed, oldType, -oldBaseQty, oldBatch, oldEd, oldBuy);
    }

    if (newType === 'Retur Pembelian' && (Number(newMed.stock) || 0) + 1e-6 < newBaseQty) {
      if (oldMed && oldBaseQty > 0) {
        applyReturnStockDelta(oldMed, oldType, oldBaseQty, oldBatch, oldEd, oldBuy);
      }
      showToast(`Stok ${newMed.name} tidak cukup untuk retur pembelian (${_retFmtDec1(newRawQty)} ${sourceUnit} = ${_retFmtDec1(newBaseQty)} ${sellUnit}).`, 'error');
      return;
    }

    applyReturnStockDelta(newMed, newType, newBaseQty, newBatch, newEd, newBuyPrice);

    if (oldMed && String(oldMed.id) === String(newMed.id)) {
      const netDelta = Math.round(((newType === 'Retur Penjualan' ? newBaseQty : -newBaseQty) - (oldType === 'Retur Penjualan' ? oldBaseQty : -oldBaseQty)) * 10) / 10;
      if (Math.abs(netDelta) > 1e-6) {
        logStockMovement(
          newMed.id,
          ret.id,
          netDelta > 0 ? 'Masuk' : 'Keluar',
          `Edit ${ret.id}: ${newReason}`,
          netDelta > 0 ? netDelta : 0,
          netDelta < 0 ? Math.abs(netDelta) : 0,
          newMed.stock,
          newBatch,
          newEd
        );
      }
    } else {
      if (oldMed && oldBaseQty > 0) {
        logStockMovement(
          oldMed.id,
          ret.id,
          oldType === 'Retur Penjualan' ? 'Keluar' : 'Masuk',
          `Batal edit ${ret.id}`,
          oldType === 'Retur Penjualan' ? 0 : oldBaseQty,
          oldType === 'Retur Penjualan' ? oldBaseQty : 0,
          oldMed.stock,
          oldBatch || oldMed.batch || '',
          oldEd || oldMed.expiryDate || ''
        );
      }
      logStockMovement(
        newMed.id,
        ret.id,
        newType === 'Retur Penjualan' ? 'Masuk' : 'Keluar',
        `Edit ${ret.id}: ${newReason}`,
        newType === 'Retur Penjualan' ? newBaseQty : 0,
        newType === 'Retur Penjualan' ? 0 : newBaseQty,
        newMed.stock,
        newBatch,
        newEd
      );
    }

    ret.date = mergeDateWithTime(newDate, ret.date, ret.timestamp);
    ret.type = newType;
    ret.returnType = newType;
    ret.refNo = newRef;
    ret.medicineId = newMed.id;
    ret.sku = newMed.sku;
    ret.medicineName = newMed.name;
    ret.sourceUnit = sourceUnit;
    ret.sourceQty = newRawQty;
    ret.unitConversion = factor;
    ret.sellUnit = sellUnit;
    ret.qty = newBaseQty;
    ret.buyPrice = newBuyPrice;
    ret.value = computeReturnValue(newMed, newType, newBaseQty, refInfo);
    ret.reason = newReason;
    ret.batch = newBatch;
    ret.expiryDate = newEd;
    ret.cashier = ret.cashier || (typeof getActiveSessionStaffName === 'function' ? getActiveSessionStaffName() : '') || (state?.settings?.apotekerName || 'Admin/Kasir');
    ret.supplierName = newType === 'Retur Pembelian' ? (refInfo.supplierName || ret.supplierName || '') : '';
    ret.status = ret.status || 'Selesai';

    if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();
    closeEditReturnModal();
    refreshAllViews();
    try { await saveState(); } catch (_) {}
    if (typeof updateNotifBadge === 'function') updateNotifBadge(true);
    if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
    if (typeof window.loadShiftsView === 'function') window.loadShiftsView();
    if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
    showToast(`${ret.id} diperbarui & stok/keuangan disesuaikan.`);
    } finally {
      _returnEditInFlight = false;
    }
  }
);

let _returnDeleteInFlight = false;
async function deleteReturnItem(retId) {
  if (_returnDeleteInFlight) return;
  _returnDeleteInFlight = true;
  try {
  if (!Array.isArray(state.returns)) state.returns = [];
  const idx = state.returns.findIndex(r => String(r.id) === String(retId));
  if (idx === -1) return;
  const ret = state.returns[idx];

  const med = (state.medicines || []).find(m => String(m.id) === String(ret.medicineId));
  const qty = Math.round(Math.max(0, Number(ret.qty) || 0) * 10) / 10;
  const type = ret.type || ret.returnType || 'Retur Penjualan';
  const retBatch = String(ret.batch || '').trim() || String(med?.batch || '').trim();
  const retEd = String(ret.expiryDate || '').trim().slice(0, 10) || String(med?.expiryDate || '').trim().slice(0, 10);
  const retBuy = Number(ret.buyPrice) || (Number(med?.buyPrice) || 0);

  if (med && qty > 0 && type === 'Retur Penjualan' && (Number(med.stock) || 0) + 1e-6 < qty) {
    showToast(`Stok ${med.name} tidak mencukupi untuk menghapus retur penjualan (butuh ${_retFmtDec1(qty)} ${getMedSellUnitName(med)}, tersedia ${_retFmtDec1(med.stock)}).`, 'error');
    return;
  }

  if (med && qty > 0) {
    applyReturnStockDelta(med, type, -qty, retBatch, retEd, retBuy);
    logStockMovement(
      med.id,
      ret.id,
      type === 'Retur Penjualan' ? 'Keluar' : 'Masuk',
      `Hapus ${ret.id}`,
      type === 'Retur Penjualan' ? 0 : qty,
      type === 'Retur Penjualan' ? qty : 0,
      med.stock,
      retBatch,
      retEd
    );
  }

  state.returns.splice(idx, 1);
  if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();
  refreshAllViews();
  try { await saveState(); } catch (_) {}
  if (typeof updateNotifBadge === 'function') updateNotifBadge(true);
  if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
  if (typeof window.loadShiftsView === 'function') window.loadShiftsView();
  if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
  showToast(`${retId} dihapus, stok & keuangan dikembalikan.`);
  } finally {
    _returnDeleteInFlight = false;
  }
}

function resetReturnsDateFilter() {
  const f = document.getElementById('ret-date-from');
  const t = document.getElementById('ret-date-to');
  const qEl = document.getElementById('ret-history-search');
  const typeEl = document.getElementById('ret-history-type-filter');
  if (f) f.value = '';
  if (t) t.value = '';
  if (qEl) qEl.value = '';
  if (typeEl) typeEl.value = '';
  renderReturnsView();
}
