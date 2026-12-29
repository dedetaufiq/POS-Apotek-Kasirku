// =========================================================================
// receiving_process.js — Modul Proses Simpan Penerimaan dari SP (v74)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function _syncRcvDateFromDisplay(hiddenId) {
  const dispEl = document.getElementById(hiddenId + '-display');
  const hidEl = document.getElementById(hiddenId);
  if (dispEl && hidEl) {
    const txt = String(dispEl.value || '').trim();
    if (!txt) {
      if (hiddenId.includes('due')) hidEl.value = '';
    } else if (typeof ddmmyyyyToISO === 'function') {
      const iso = ddmmyyyyToISO(txt);
      if (iso) hidEl.value = iso;
    }
  }
  return String(hidEl?.value || '').trim().slice(0, 10);
}
window._syncRcvDateFromDisplay = _syncRcvDateFromDisplay;

function handleSaveReceivingClick() {
  syncReceivingRowsFromDomInputs();
  const invEl = document.getElementById('rcv-invoice-input');
  const invoiceNo = (invEl?.value || '').trim();
  if (!invoiceNo) {
    if (invEl) {
      invEl.focus();
      invEl.classList.add('border-rose-500');
    }
    showToast('Nomor Faktur wajib diisi dan tidak boleh kosong.', 'error');
    return;
  }
  if (invEl) invEl.classList.remove('border-rose-500');
  const spId = document.getElementById('rcv-sp-select')?.value || '__MANUAL__';
  if (rcvActiveContextKey !== spId) {
    rcvActiveContextKey = spId;
    rcvActiveRows = buildReceivingRowsForContext(spId);
  }

  const sp = spId !== '__MANUAL__' ? (state.purchaseOrders || []).find(o => String(o.id) === String(spId)) : null;
  const rcvDate = _syncRcvDateFromDisplay('rcv-date-input') || getTodayISO();
  if (sp && sp.date && rcvDate && rcvDate < String(sp.date).slice(0, 10)) {
    showToast(`Tanggal penerimaan (${formatDateDDMMYYYY(rcvDate)}) tidak boleh lebih awal dari tanggal SP (${formatDateDDMMYYYY(sp.date)}).`, 'error');
    return;
  }

  const supEl = document.getElementById('rcv-supplier-input');
  const supplier = sp ? (String(sp.supplier || '').trim() || (supEl?.value || '').trim()) : (supEl?.value || '').trim();
  if (!sp && !supplier) {
    if (supEl) supEl.focus();
    showToast('Pilih Distributor / PBF terlebih dahulu untuk penerimaan manual.', 'error');
    return;
  }

  const payStatusVal = (document.getElementById('rcv-payment-status')?.value || 'Lunas') === 'Tempo' ? 'Tempo' : 'Lunas';
  if (payStatusVal === 'Tempo') {
    const dueDate = _syncRcvDateFromDisplay('rcv-due-date-input');
    if (dueDate && dueDate < rcvDate) {
      showToast(`Tanggal Jatuh Tempo (${formatDateDDMMYYYY(dueDate)}) tidak boleh lebih awal dari Tanggal Terima (${formatDateDDMMYYYY(rcvDate)}).`, 'error');
      return;
    }
  }

  const issues = findExceedingReceivingRows(spId, rcvActiveRows);
  if (issues.length) {
    const first = issues[0];
    if (first.notInSp) {
      showToast(`Jumlah penerimaan "${first.name}" (${first.entered}) melebihi jumlah SP (0 — item tidak ada di SP).`, 'error');
    } else {
      showToast(`Jumlah penerimaan "${first.name}" (${first.entered} ${first.unit}) tidak boleh melebihi jumlah SP (maks. ${first.maxAllowed} ${first.unit}).`, 'error');
    }
    return;
  }

  const activeLines = (rcvActiveRows || []).filter(row => (Math.max(0, parseInt(row.qtyToReceive, 10) || 0)) > 0);
  if (!activeLines.length) {
    showToast('Isi qty terima > 0 atau tambah item manual terlebih dahulu.', 'error');
    return;
  }

  const dupRcv = (state.receivings || []).find(r =>
    String(r?.invoiceNo || '').trim().toLowerCase() === invoiceNo.toLowerCase() &&
    String(r?.supplier || '').trim().toLowerCase() === String(supplier || '').trim().toLowerCase()
  );
  const confirmMsg = dupRcv
    ? `⚠️ PERINGATAN: No. Faktur "${invoiceNo}" dari "${supplier}" sudah pernah dicatat pada ${formatDateDDMMYYYY(dupRcv.date)} (${dupRcv.id}). Tetap simpan penerimaan ini?`
    : `Simpan penerimaan faktur "${invoiceNo}" (${activeLines.length} item) dari "${supplier || 'PBF'}" dan tambahkan stok ke sistem?`;

  if (typeof requestConfirmAction === 'function') {
    requestConfirmAction(
      dupRcv ? 'Peringatan Duplikat No. Faktur' : 'Konfirmasi Simpan Penerimaan',
      confirmMsg,
      () => processReceivingFromSp(),
      dupRcv ? 'warning' : 'primary'
    );
  } else {
    processReceivingFromSp();
  }
}

function syncReceivingRowsFromDomInputs() {
  if (!Array.isArray(rcvActiveRows) || !rcvActiveRows.length) return;
  const tbody = document.getElementById('rcv-items-tbody');
  if (!tbody) return;
  const trs = tbody.querySelectorAll('tr');
  trs.forEach((tr, idx) => {
    if (!rcvActiveRows[idx]) return;
    const qtyInp = tr.querySelector('input[data-rcv-field="qtyToReceive"]') || tr.querySelectorAll('input[type="number"][min="0"]')[0] || null;
    if (qtyInp && qtyInp.value !== '') {
      rcvActiveRows[idx].qtyToReceive = Math.max(0, parseInt(qtyInp.value, 10) || 0);
    }
    const buyInp = tr.querySelector('input[data-rcv-field="buyPrice"]') || tr.querySelectorAll('input[type="number"][min="0"]')[1] || null;
    if (buyInp && buyInp.value !== '') {
      rcvActiveRows[idx].buyPrice = Math.max(0, Number(buyInp.value) || 0);
    }
    const discInp = tr.querySelector('input[data-rcv-field="discountPct"]');
    if (discInp) {
      rcvActiveRows[idx].discountPct = typeof clampReceivingDiscountPct === 'function'
        ? clampReceivingDiscountPct(discInp.value)
        : Math.min(100, Math.max(0, Number(discInp.value) || 0));
    }
    const batchInp = tr.querySelector('input[data-rcv-batch-input="1"], input[placeholder^="Batch"]');
    if (batchInp) {
      const rawB = String(batchInp.value || '').trim();
      rcvActiveRows[idx].batch = rawB === '-' ? '' : rawB;
    }
    const ddmmInp = tr.querySelector('input[data-ddmm-inline="1"]');
    const datePicker = tr.querySelector('input[type="date"]');
    if (ddmmInp) {
      const txt = ddmmInp.value.trim();
      if (!txt || txt === '-') {
        rcvActiveRows[idx].expiryDate = '';
        if (datePicker) datePicker.value = '';
      } else {
        const isoFromText = typeof expiryTextToISO === 'function'
          ? expiryTextToISO(txt)
          : (typeof ddmmyyyyToISO === 'function' ? ddmmyyyyToISO(txt) : '');
        if (isoFromText) {
          rcvActiveRows[idx].expiryDate = isoFromText;
          if (datePicker) datePicker.value = isoFromText;
        } else if (datePicker && datePicker.value) {
          rcvActiveRows[idx].expiryDate = normalizeExpiryIso(datePicker.value);
        } else {
          rcvActiveRows[idx].expiryDate = '';
        }
      }
    } else if (datePicker) {
      rcvActiveRows[idx].expiryDate = normalizeExpiryIso(datePicker.value);
    }
  });
}

let _rcvProcessInFlight = false;
function processReceivingFromSp() {
  if (_rcvProcessInFlight) return;
  _rcvProcessInFlight = true;
  try {
  syncReceivingRowsFromDomInputs();
  const spId = document.getElementById('rcv-sp-select').value;
  const invEl = document.getElementById('rcv-invoice-input');
  const invoiceNo = (invEl?.value || '').trim();
  if (!invoiceNo) {
    if (invEl) {
      invEl.focus();
      invEl.classList.add('border-rose-500');
    }
    showToast('Nomor Faktur wajib diisi dan tidak boleh kosong.', 'error');
    return;
  }
  if (invEl) invEl.classList.remove('border-rose-500');
  const date = _syncRcvDateFromDisplay('rcv-date-input') || getTodayISO();
  let supplier = (document.getElementById('rcv-supplier-input')?.value || '').trim();
  const rcvStaff = (document.getElementById('rcv-staff-select')?.value || '').trim()
    || (typeof getActiveSessionStaffName === 'function' ? getActiveSessionStaffName() : '')
    || (state?.settings?.apotekerName || 'Admin');

  if (rcvActiveContextKey !== spId) {
    rcvActiveContextKey = spId;
    rcvActiveRows = buildReceivingRowsForContext(spId);
  }

  const sp = spId !== '__MANUAL__' ? (state.purchaseOrders || []).find(o => String(o.id) === String(spId)) : null;
  if (sp && sp.date && date && String(date) < String(sp.date).slice(0, 10)) {
    showToast(
      `Tanggal penerimaan (${formatDateDDMMYYYY(date)}) tidak boleh lebih awal dari tanggal SP (${formatDateDDMMYYYY(sp.date)}).`,
      'error'
    );
    return;
  }
  if (sp) {
    supplier = String(sp.supplier || '').trim() || supplier || 'Umum';
  } else if (!supplier) {
    showToast('Pilih Distributor / PBF terlebih dahulu untuk penerimaan manual.', 'error');
    return;
  }

  const issues = findExceedingReceivingRows(spId, rcvActiveRows);
  if (issues.length) {
    const first = issues[0];
    if (first.notInSp) {
      showToast(`Jumlah penerimaan "${first.name}" (${first.entered}) melebihi jumlah SP (0 — item tidak ada di SP).`, 'error');
    } else {
      showToast(`Jumlah penerimaan "${first.name}" (${first.entered} ${first.unit}) tidak boleh melebihi jumlah SP (maks. ${first.maxAllowed} ${first.unit}).`, 'error');
    }
    return;
  }

  const activeLines = (rcvActiveRows || []).filter(row => (Math.max(0, parseInt(row.qtyToReceive, 10) || 0)) > 0);
  if (!activeLines.length) {
    showToast('Isi qty terima > 0 atau tambah item manual.', 'error');
    return;
  }

  const snapMedicines = new Map((state.medicines || []).map(m => [m.id, { ...m, batches: Array.isArray(m.batches) ? m.batches.map(b => ({ ...b })) : m.batches }]));
  const snapMovementsLen = Array.isArray(state.stockMovements) ? state.stockMovements.length : 0;
  const snapPriceHistoryLen = Array.isArray(state.priceHistory) ? state.priceHistory.length : 0;
  const snapSpItems = sp && Array.isArray(sp.items) ? sp.items.map(i => ({ ...i })) : null;

  let totalQty = 0;
  let totalValue = 0;
  const receivedItems = [];

  try {
    activeLines.forEach(row => {
      const rawQty = Math.max(0, parseInt(row.qtyToReceive, 10) || 0);
      const rawBuyPrice = Math.max(0, Number(row.buyPrice) || 0);
      const discountPct = typeof clampReceivingDiscountPct === 'function'
        ? clampReceivingDiscountPct(row.discountPct)
        : Math.round(Math.min(100, Math.max(0, Number(row.discountPct) || 0)) * 10) / 10;
      const batch = normalizeBatchCode(row.batch);
      const expiryIso = normalizeExpiryIso(row.expiryDate);
      const expiryDate = expiryIso || '-';

      const med = (state.medicines || []).find(m => String(m.id) === String(row.medicineId));
      const spItemForUnit = (sp && !row.isManualExtra && Array.isArray(sp.items))
        ? sp.items.find(i => String(i.medicineId) === String(row.medicineId))
        : null;
      const factor = typeof getEffectiveUnitFactorForSpItem === 'function'
        ? getEffectiveUnitFactorForSpItem(spItemForUnit, med)
        : getMedUnitFactor(med);
      const isPurchaseUnit = (row.rcvUnitMode === 'purchase') && factor > 1;
      const qty = isPurchaseUnit ? rawQty * factor : rawQty;
      const grossBuyBase = isPurchaseUnit ? (rawBuyPrice / factor) : rawBuyPrice;
      const buyPrice = grossBuyBase * (1 - discountPct / 100);

      if (med) {
        // [v167] Tambahkan stok ke daftar batch SEBELUM menaikkan med.stock agar ensureMedicineBatches tidak membuat batch hantu '-'
        addMedicineBatchStock(med, qty, batch, expiryIso, buyPrice);
        const _rStkRp = (typeof roundStockQty === 'function') ? roundStockQty : (v => Math.round((Number(v) || 0) * 10000) / 10000);
        med.stock = _rStkRp((Number(med.stock) || 0) + qty);
        if (grossBuyBase > 0) {
          const prevGrossBuy = (Number(med.grossBuyPrice) > 0) ? Number(med.grossBuyPrice) : (Number(med.buyPrice) || 0);
          const prevSell = Number(med.sellPrice) || 0;
          med.buyPrice = buyPrice;
          med.grossBuyPrice = grossBuyBase;
          if (med.priceMode !== 'manual') {
            med.sellPrice = computeStandardSellPrice(grossBuyBase, med.category);
          }
          recordSellPriceHistory(med, prevGrossBuy, grossBuyBase, prevSell, med.sellPrice, `Penerimaan PBF (${invoiceNo})`, rcvStaff);
        }
        logStockMovement(med.id, invoiceNo, 'Masuk', `Terima ${supplier}`, qty, 0, med.stock, batch, expiryDate, { staffName: rcvStaff, supplier, date });
      }

      if (sp && !row.isManualExtra) {
        const spItem = (sp.items || []).find(i => String(i.medicineId) === String(row.medicineId));
        if (spItem) {
          const spInPurchase = isSpItemOrderedInPurchaseUnit(spItem, med);
          const receivedInSpUnit = spInPurchase
            ? (isPurchaseUnit ? rawQty : (factor > 1 ? Math.round((qty / factor) * 10) / 10 : qty))
            : qty;
          spItem.qtyReceived = Math.round(((Number(spItem.qtyReceived) || 0) + receivedInSpUnit) * 10) / 10;
        }
      }

      totalQty += qty;
      totalValue += qty * buyPrice;
      const sellUnitLabel = getMedSellUnitName(med);
      const purchaseUnitLabel = getMedPurchaseUnitName(med);
      const rawSpUnitLabel = String(spItemForUnit?.unit || '').trim();
      const sourceUnitLabel = isPurchaseUnit
        ? ((rawSpUnitLabel && rawSpUnitLabel.toLowerCase() !== sellUnitLabel.toLowerCase())
            ? rawSpUnitLabel
            : purchaseUnitLabel)
        : ((rawSpUnitLabel && rawSpUnitLabel.toLowerCase() !== purchaseUnitLabel.toLowerCase())
            ? rawSpUnitLabel
            : sellUnitLabel);
      const sourceQtyValue = rawQty;
      receivedItems.push({
        medicineId: row.medicineId,
        sku: row.sku || med?.sku || '',
        name: row.name || med?.name || 'Obat',
        sourceUnit: sourceUnitLabel,
        sourceQty: sourceQtyValue,
        unitConversion: factor,
        sellUnit: sellUnitLabel,
        rawBuyPrice,
        discountPct,
        qtyReceived: qty,
        buyPrice,
        batch,
        expiryDate
      });
    });

    if (totalQty <= 0) {
      throw new Error('Total qty tidak valid');
    }
  } catch (err) {
    state.medicines = (state.medicines || []).map(m => snapMedicines.get(m.id) || m);
    if (Array.isArray(state.stockMovements) && state.stockMovements.length > snapMovementsLen) {
      state.stockMovements.splice(0, state.stockMovements.length - snapMovementsLen);
    }
    if (Array.isArray(state.priceHistory) && state.priceHistory.length > snapPriceHistoryLen) {
      state.priceHistory.splice(0, state.priceHistory.length - snapPriceHistoryLen);
    }
    if (sp && snapSpItems) {
      sp.items = snapSpItems;
    }
    showToast('Gagal menyimpan penerimaan barang, perubahan dibatalkan.', 'error');
    return;
  }

  const rcvPrefix = 'RCV-' + date.replace(/-/g, '') + '-';
  let maxRcvSeq = 0;
  (Array.isArray(state?.receivings) ? state.receivings : []).forEach(r => {
    const idStr = String(r?.id || '').trim();
    if (idStr.startsWith(rcvPrefix)) {
      const num = parseInt(idStr.slice(rcvPrefix.length), 10);
      if (Number.isFinite(num) && num > maxRcvSeq) maxRcvSeq = num;
    }
  });
  const rcvId = `${rcvPrefix}${String(maxRcvSeq + 1).padStart(2, '0')}`;
  const resolvedSpId = (spId && spId !== '__MANUAL__') ? spId : '__MANUAL__';
  const resolvedSpType = resolvedSpId !== '__MANUAL__' ? (sp?.spType || '') : '';
  const payStatusVal = (document.getElementById('rcv-payment-status')?.value || 'Lunas') === 'Tempo' ? 'Tempo' : 'Lunas';
  const rawDueDateVal = _syncRcvDateFromDisplay('rcv-due-date-input');
  if (payStatusVal === 'Tempo' && rawDueDateVal && rawDueDateVal < date) {
    showToast(`Tanggal Jatuh Tempo (${formatDateDDMMYYYY(rawDueDateVal)}) tidak boleh lebih awal dari Tanggal Terima (${formatDateDDMMYYYY(date)}).`, 'error');
    return;
  }
  const dueDateVal = payStatusVal === 'Tempo' ? (rawDueDateVal || addDaysToIsoDate(date, 30)) : '';
  state.receivings.unshift({
    id: rcvId,
    timestamp: new Date().toISOString(),
    date,
    spId: resolvedSpId,
    poId: resolvedSpId !== '__MANUAL__' ? resolvedSpId : '',
    spType: resolvedSpType,
    invoiceNo,
    supplier,
    staff: rcvStaff,
    paymentStatus: payStatusVal,
    dueDate: dueDateVal,
    totalQtyReceived: totalQty,
    totalPurchaseValue: totalValue,
    items: receivedItems
  });

  if (sp && resolvedSpId !== '__MANUAL__') {
    if (typeof syncPurchaseOrderFromReceivings === 'function') {
      syncPurchaseOrderFromReceivings(resolvedSpId);
    } else {
      const allDone = (sp.items || []).every(i => (Number(i.qtyReceived) || 0) >= (Number(i.qtyOrdered) || 0));
      sp.status = allDone ? 'Selesai Diterima' : 'Diterima Sebagian';
    }
  }

  rcvActiveContextKey = null;
  rcvActiveRows = [];
  document.getElementById('rcv-invoice-input').value = '';
  if (spId === '__MANUAL__') {
    const supInp = document.getElementById('rcv-supplier-input');
    if (supInp) supInp.value = '';
  }
  const payStEl = document.getElementById('rcv-payment-status');
  if (payStEl) payStEl.value = 'Lunas';
  onReceivingDateOrPaymentChange();

  (async () => {
    try {
      invalidatePerfCaches();
      await saveState();
      if (window.ApotekSQLite && typeof window.ApotekSQLite.primeStateCache === 'function') {
        window.ApotekSQLite.primeStateCache(state);
      }
    } catch (_) {}
    refreshAllViews();
    if (typeof renderStockCard === 'function') renderStockCard();
    if (typeof updateNotifBadge === 'function') updateNotifBadge(true);
    if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
    if (typeof window.loadShiftsView === 'function') window.loadShiftsView();
    if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
  })();
  showToast(`${rcvId} tersimpan.`);
  } finally {
    _rcvProcessInFlight = false;
  }
}
