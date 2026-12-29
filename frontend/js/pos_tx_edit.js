// =========================================================================
// pos_tx_edit.js — Modul Edit & Hapus Transaksi Penjualan Kasir (v76)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function _getTxItemBaseQty(item, med) {
  const q = Math.max(0, Number(item?.qty) || 0);
  if (!med || item?.unitMode !== 'purchase') return q;
  const factor = (typeof getMedUnitFactor === 'function')
    ? Math.max(1, getMedUnitFactor(med))
    : Math.max(1, Number(med.unitConversion) || 1);
  return q * factor;
}

function openPosTxEditModal(trxId) {
  const trx = (state?.transactions || []).find(t => String(t.id) === String(trxId));
  if (!trx) return;
  const _stLow = String(trx.status || '').trim().toLowerCase();
  if (['batal', 'void', 'dibatalkan', 'cancelled', 'canceled'].includes(_stLow)) {
    if (typeof showToast === 'function') showToast(`Transaksi ${trx.id} berstatus Batal dan tidak dapat diedit.`, 'error');
    return;
  }
  document.getElementById('pos-edit-trx-id').value = trx.id;
  document.getElementById('pos-edit-trx-id-label').textContent = `No. Struk: ${trx.id}`;
  document.getElementById('pos-edit-customer').value = trx.customer || 'Umum';
  const posEditPhoneEl = document.getElementById('pos-edit-customer-phone');
  if (posEditPhoneEl) posEditPhoneEl.value = trx.customerPhone || '';
  document.getElementById('pos-edit-payment').value = trx.paymentMethod || 'Tunai';
  document.getElementById('pos-edit-discount').value = String(Number(trx.discount) || 0);
  document.getElementById('pos-edit-cash').value = String(Number(trx.cashReceived ?? trx.total) || 0);

  _posEditDraftItems = (trx.items || []).map(i => ({ ...i, qty: Number(i.qty) || 0, sellPrice: Number(i.sellPrice) || 0, buyPrice: Number(i.buyPrice) || 0 }));
  renderPosEditItemsTable();
  recalcPosEditSummary();
  document.getElementById('pos-tx-edit-modal')?.classList.remove('hidden');
}

function closePosTxEditModal() {
  document.getElementById('pos-tx-edit-modal')?.classList.add('hidden');
  _posEditDraftItems = [];
}

function renderPosEditItemsTable() {
  const tbody = document.getElementById('pos-edit-items-tbody');
  if (!tbody) return;
  if (!_posEditDraftItems.length) {
    tbody.innerHTML = `<tr><td colspan="4" class="py-5 text-center text-slate-400">Tidak ada item.</td></tr>`;
    return;
  }
  tbody.innerHTML = _posEditDraftItems.map((it, idx) => {
    const isPurch = String(it.unitMode || '').toLowerCase() === 'purchase';
    const qtyVal = isPurch ? Math.max(0, Math.round(Number(it.qty) || 0)) : Math.round((Number(it.qty) || 0) * 10) / 10;
    const sub = qtyVal * (Number(it.sellPrice) || 0);
    return `
      <tr>
        <td class="py-2 px-3 font-semibold text-left col-med-name">${escapeHtml(it.name)}</td>
        <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(it.sellPrice)}</td>
        <td class="py-2 px-3 text-center">
          <input type="number" min="0" step="${isPurch ? '1' : '0.1'}" data-pos-edit-idx="${idx}" value="${qtyVal}" oninput="syncPosEditQtyLive(${idx}, this.value)" onchange="updatePosEditItemQty(${idx}, this.value)"
            class="pos-edit-qty-input w-20 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-center text-xs tabular-nums" />
        </td>
        <td id="pos-edit-row-sub-${idx}" class="py-2 px-3 font-bold tabular-nums text-center">${formatRupiah(sub)}</td>
      </tr>
    `;
  }).join('');
}

function _parsePosEditQtyForItem(item, val) {
  const parsed = Number.parseFloat(String(val ?? '').trim().replace(',', '.'));
  if (!Number.isFinite(parsed) || parsed <= 0) return 0;
  return String(item?.unitMode || '').toLowerCase() === 'purchase'
    ? Math.max(0, Math.round(parsed))
    : Math.round(parsed * 10) / 10;
}

function syncPosEditQtyLive(idx, val) {
  const it = _posEditDraftItems[idx];
  if (!it) return;
  const n = _parsePosEditQtyForItem(it, val);
  it.qty = n;
  it.subtotal = Math.round(n * (Number(it.sellPrice) || 0));
  const subEl = document.getElementById(`pos-edit-row-sub-${idx}`);
  if (subEl) subEl.textContent = formatRupiah(it.subtotal);
  recalcPosEditSummary();
}

function updatePosEditItemQty(idx, val) {
  if (!_posEditDraftItems[idx]) return;
  const n = _parsePosEditQtyForItem(_posEditDraftItems[idx], val);
  _posEditDraftItems[idx].qty = n;
  _posEditDraftItems[idx].subtotal = Math.round(n * (Number(_posEditDraftItems[idx].sellPrice) || 0));
  renderPosEditItemsTable();
  recalcPosEditSummary();
}

function getPosEditNewTotal() {
  const subtotal = _posEditDraftItems.reduce((s, i) => s + ((Number(i.qty) || 0) * (Number(i.sellPrice) || 0)), 0);
  const discount = Math.max(0, Number(document.getElementById('pos-edit-discount')?.value) || 0);
  const trxId = document.getElementById('pos-edit-trx-id')?.value;
  const trx = trxId ? (state?.transactions || []).find(t => String(t.id) === String(trxId)) : null;
  const rxFee = Math.max(0, Number(trx?.rxFee) || 0);
  return Math.max(0, subtotal - discount + rxFee);
}

function _isPosEditPiutangMethod() {
  const pm = String(document.getElementById('pos-edit-payment')?.value || 'Tunai').trim().toLowerCase();
  return pm.includes('tempo') || pm.includes('kredit') || pm.includes('piutang');
}

function enforcePosEditCashMin() {
  const newTotal = getPosEditNewTotal();
  const cashInp = document.getElementById('pos-edit-cash');
  if (!cashInp) return;
  const isPiu = _isPosEditPiutangMethod();
  cashInp.min = isPiu ? '0' : String(newTotal);
  const raw = String(cashInp.value ?? '').trim();
  const cashVal = raw === '' ? 0 : Math.max(0, Number(raw) || 0);
  if (!isPiu && cashVal < newTotal) {
    cashInp.value = String(newTotal);
  }
  recalcPosEditSummary();
}

function recalcPosEditSummary() {
  const newTotal = getPosEditNewTotal();
  const cashInp = document.getElementById('pos-edit-cash');
  const isPiu = _isPosEditPiutangMethod();
  if (cashInp) cashInp.min = isPiu ? '0' : String(newTotal);
  const raw = String(cashInp?.value ?? '').trim();
  const cashVal = raw === '' ? 0 : Math.max(0, Number(raw) || 0);
  const isInsufficient = (!isPiu) && (cashVal < newTotal);
  const changeVal = isPiu ? 0 : Math.max(0, cashVal - newTotal);
  const remPiu = isPiu ? Math.max(0, newTotal - Math.min(newTotal, cashVal)) : 0;

  if (cashInp) {
    cashInp.classList.toggle('border-rose-500', isInsufficient);
    cashInp.classList.toggle('ring-2', isInsufficient);
    cashInp.classList.toggle('ring-rose-500/30', isInsufficient);
  }

  const totEl = document.getElementById('pos-edit-new-total');
  const chgEl = document.getElementById('pos-edit-change');
  const chgLblEl = document.getElementById('pos-edit-change-label');
  if (totEl) totEl.textContent = formatRupiah(newTotal);
  if (chgLblEl) chgLblEl.textContent = isPiu ? 'Sisa Piutang:' : (isInsufficient ? 'Kurang:' : 'Kembali:');
  if (chgEl) {
    if (isPiu) {
      chgEl.textContent = formatRupiah(remPiu);
      chgEl.classList.toggle('text-rose-600', remPiu > 0);
    } else {
      chgEl.textContent = isInsufficient ? formatRupiah(newTotal - cashVal) : formatRupiah(changeVal);
      chgEl.classList.toggle('text-rose-600', isInsufficient);
    }
  }
}

let _posTxEditInFlight = false;
async function saveEditedTransaction(event) {
  event.preventDefault();
  if (_posTxEditInFlight) return;
  _posTxEditInFlight = true;
  try {
  const trxId = document.getElementById('pos-edit-trx-id')?.value;
  const idx = (state?.transactions || []).findIndex(t => String(t.id) === String(trxId));
  if (idx === -1) return;

  const trx = state.transactions[idx];
  const _stLowSave = String(trx.status || '').trim().toLowerCase();
  if (['batal', 'void', 'dibatalkan', 'cancelled', 'canceled'].includes(_stLowSave)) {
    if (typeof showToast === 'function') showToast(`Transaksi ${trx.id} berstatus Batal dan tidak dapat diedit.`, 'error');
    return;
  }
  document.querySelectorAll('.pos-edit-qty-input').forEach(inp => {
    const rIdx = parseInt(inp.getAttribute('data-pos-edit-idx'), 10);
    if (!Number.isNaN(rIdx) && _posEditDraftItems[rIdx]) {
      const n = _parsePosEditQtyForItem(_posEditDraftItems[rIdx], inp.value);
      _posEditDraftItems[rIdx].qty = n;
      _posEditDraftItems[rIdx].subtotal = Math.round(n * (Number(_posEditDraftItems[rIdx].sellPrice) || 0));
    }
  });
  const oldItems = Array.isArray(trx.items) ? trx.items : [];
  const newItems = _posEditDraftItems
    .filter(i => (Number(i.qty) || 0) > 0)
    .map(i => {
      const q1 = _parsePosEditQtyForItem(i, i.qty);
      return { ...i, qty: q1, subtotal: Math.round(q1 * (Number(i.sellPrice) || 0)) };
    });
  if (!newItems.length) {
    if (typeof showToast === 'function') showToast('Minimal harus tersisa 1 item. Gunakan tombol Hapus jika ingin membatalkan seluruh transaksi.', 'error');
    return;
  }
  const rawRxFee = Number(trx.rxFee);
  const rxFee = (Number.isFinite(rawRxFee) && rawRxFee > 0) ? Math.round(rawRxFee) : 0;
  const rawDiscStr = String(document.getElementById('pos-edit-discount')?.value ?? '').trim();
  const parsedDisc = rawDiscStr === '' ? 0 : Number(rawDiscStr);
  if (!Number.isFinite(parsedDisc) || parsedDisc < 0) {
    if (typeof showToast === 'function') showToast('Nominal diskon tidak valid.', 'error');
    return;
  }
  const subtotal = Math.round(newItems.reduce((s, i) => {
    const q = Number(i.qty);
    const sp = Number(i.sellPrice);
    return s + (((Number.isFinite(q) && q > 0) ? q : 0) * ((Number.isFinite(sp) && sp > 0) ? sp : 0));
  }, 0));
  const discount = Math.min(Math.round(parsedDisc), subtotal + rxFee);
  const newTotal = Math.max(0, subtotal - discount + rxFee);
  const rawCashInput = document.getElementById('pos-edit-cash')?.value;
  let cashVal = newTotal;
  if (rawCashInput !== '' && rawCashInput !== null && rawCashInput !== undefined) {
    const parsedCash = Number(rawCashInput);
    if (!Number.isFinite(parsedCash) || parsedCash < 0) {
      if (typeof showToast === 'function') showToast('Nominal bayar tidak valid.', 'error');
      return;
    }
    cashVal = parsedCash;
  }

  const _editPmCheck = String(document.getElementById('pos-edit-payment')?.value || trx.paymentMethod || 'Tunai').trim().toLowerCase();
  const _isEditPiutang = _editPmCheck.includes('tempo') || _editPmCheck.includes('kredit') || _editPmCheck.includes('piutang');
  if (!_isEditPiutang && cashVal < newTotal) {
    recalcPosEditSummary();
    if (typeof showToast === 'function') {
      showToast(`Jumlah Bayar (${formatRupiah(cashVal)}) tidak boleh lebih kecil dari Total Baru (${formatRupiah(newTotal)}).`, 'error');
    }
    return;
  }

  // Hitung delta stok per obat terlebih dahulu (sebelum mutasi agar atomik)
  const oldQtyMap = new Map();
  oldItems.forEach(o => {
    if (o.isServiceFee) return;
    const med = state.medicines.find(m => String(m.id) === String(o.id));
    const key = String(o.id);
    oldQtyMap.set(key, (oldQtyMap.get(key) || 0) + _getTxItemBaseQty(o, med));
  });
  const newQtyMap = new Map();
  newItems.forEach(n => {
    if (n.isServiceFee) return;
    const med = state.medicines.find(m => String(m.id) === String(n.id));
    const key = String(n.id);
    newQtyMap.set(key, (newQtyMap.get(key) || 0) + _getTxItemBaseQty(n, med));
  });

  const allMedIds = new Set([...oldQtyMap.keys(), ...newQtyMap.keys()]);
  const _fmtEd1 = (v) => (Math.round(Math.max(0, Number(v) || 0) * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 });
  for (const medId of allMedIds) {
    const diff = (newQtyMap.get(medId) || 0) - (oldQtyMap.get(medId) || 0);
    if (diff > 1e-6) {
      const med = state.medicines.find(m => String(m.id) === String(medId));
      const avail = med ? Math.max(0, Number(med.stock) || 0) : 0;
      if (!med || diff > avail + 1e-6) {
        if (typeof showToast === 'function') {
          showToast(`Stok ${med?.name || medId} tidak cukup untuk koreksi (butuh tambahan ${_fmtEd1(diff)}, tersedia ${_fmtEd1(avail)}).`, 'error');
        }
        return;
      }
    }
  }

  const oldMetaMap = new Map();
  oldItems.forEach(o => {
    if (o.isServiceFee) return;
    const key = String(o.id);
    const prev = oldMetaMap.get(key) || { batch: '', expiryDate: '', buyPrice: 0, unitMode: 'sell' };
    oldMetaMap.set(key, {
      batch: prev.batch || String(o.batch || '').trim(),
      expiryDate: prev.expiryDate || String(o.expiryDate || o.ed || '').trim(),
      buyPrice: prev.buyPrice || (Number.isFinite(Number(o.buyPrice)) ? Number(o.buyPrice) : 0),
      unitMode: prev.unitMode === 'purchase' ? 'purchase' : (o.unitMode === 'purchase' ? 'purchase' : 'sell')
    });
  });
  const newMetaMap = new Map();
  newItems.forEach(n => {
    if (n.isServiceFee) return;
    const key = String(n.id);
    const prev = newMetaMap.get(key) || { batch: '', expiryDate: '', buyPrice: 0, unitMode: 'sell' };
    newMetaMap.set(key, {
      batch: prev.batch || String(n.batch || '').trim(),
      expiryDate: prev.expiryDate || String(n.expiryDate || n.ed || '').trim(),
      buyPrice: prev.buyPrice || (Number.isFinite(Number(n.buyPrice)) ? Number(n.buyPrice) : 0),
      unitMode: prev.unitMode === 'purchase' ? 'purchase' : (n.unitMode === 'purchase' ? 'purchase' : 'sell')
    });
  });

  allMedIds.forEach(medId => {
    const med = state.medicines.find(m => String(m.id) === String(medId));
    const oldQ = oldQtyMap.get(medId) || 0;
    const newQ = newQtyMap.get(medId) || 0;
    const diff = newQ - oldQ;
    if (med && diff !== 0) {
      const startBal = Math.max(0, Number(med.stock) || 0);
      const nMeta = newMetaMap.get(medId) || {};
      const oMeta = oldMetaMap.get(medId) || {};
      const corrBatch = nMeta.batch || oMeta.batch || String(med.batch || '').trim() || '-';
      const corrEd = nMeta.expiryDate || oMeta.expiryDate || String(med.expiryDate || '').trim() || '';
      if (diff > 0) {
        const allocs = (typeof deductMedicineBatchStockFefo === 'function')
          ? deductMedicineBatchStockFefo(med, diff)
          : [];
        const _rStk = (typeof roundStockQty === 'function') ? roundStockQty : (v => Math.round((Number(v) || 0) * 10000) / 10000);
        med.stock = _rStk(Math.max(0, startBal - diff));
        if (allocs.length > 1) {
          let stepBal = startBal;
          allocs.forEach(al => {
            stepBal = _rStk(Math.max(0, stepBal - al.qty));
            logStockMovement(med.id, trxId, 'Keluar', `Koreksi edit transaksi ${trxId}`, 0, al.qty, stepBal, al.batch || '', al.expiryDate || '');
          });
        } else {
          const al = allocs[0] || { batch: corrBatch, expiryDate: corrEd };
          logStockMovement(med.id, trxId, 'Keluar', `Koreksi edit transaksi ${trxId}`, 0, diff, med.stock, al.batch || '', al.expiryDate || '');
        }
      } else {
        const restoreQty = Math.abs(diff);
        const refMode = nMeta.unitMode || oMeta.unitMode || 'sell';
        const refBuy = Number(nMeta.buyPrice || oMeta.buyPrice || 0);
        const factor = (refMode === 'purchase' && typeof getMedUnitFactor === 'function')
          ? Math.max(1, getMedUnitFactor(med))
          : 1;
        const unitBuy = (Number.isFinite(refBuy) && refBuy > 0) ? (refBuy / factor) : (Number(med.buyPrice) || 0);
        if (typeof addMedicineBatchStock === 'function') {
          addMedicineBatchStock(med, restoreQty, corrBatch, corrEd, unitBuy);
        }
        const _rStk = (typeof roundStockQty === 'function') ? roundStockQty : (v => Math.round((Number(v) || 0) * 10000) / 10000);
        med.stock = _rStk(startBal + restoreQty);
        logStockMovement(med.id, trxId, 'Masuk', `Koreksi edit transaksi ${trxId}`, restoreQty, 0, med.stock, corrBatch, corrEd);
      }
    }
  });

  const newHpp = newItems.reduce((s, i) => {
    if (!i || i.isServiceFee) return s;
    const q = Number(i.qty);
    const bp = Number(i.buyPrice);
    return s + (((Number.isFinite(q) && q > 0) ? q : 0) * ((Number.isFinite(bp) && bp > 0) ? bp : 0));
  }, 0);
  const nextPaymentMethod = String(document.getElementById('pos-edit-payment')?.value || trx.paymentMethod || 'Tunai');
  const _pmPosLow = nextPaymentMethod.trim().toLowerCase();
  const _isTempoPos = _pmPosLow.includes('tempo') || _pmPosLow.includes('kredit') || _pmPosLow.includes('piutang');
  const cashReceived = _isTempoPos ? Math.min(newTotal, Math.max(0, cashVal)) : (_pmPosLow === 'tunai' ? cashVal : newTotal);
  const change = _isTempoPos ? 0 : Math.max(0, cashReceived - newTotal);
  let nextPaidAmount = newTotal;
  let nextStatus = 'Selesai';
  let nextPaidDate = trx.paidDate || '';
  if (_isTempoPos) {
    const _pClamped = Math.max(0, Math.min(newTotal, cashReceived));
    nextPaidAmount = _pClamped;
    if (newTotal > 0 && _pClamped >= newTotal) {
      nextStatus = 'Lunas';
      nextPaidDate = nextPaidDate || getTodayISO();
    } else if (_pClamped > 0) {
      nextStatus = 'Sebagian';
      nextPaidDate = nextPaidDate || getTodayISO();
    } else {
      nextStatus = 'Belum Lunas';
      nextPaidDate = '';
    }
  } else {
    nextPaidAmount = newTotal;
    nextStatus = 'Selesai';
    nextPaidDate = String(trx.date || getTodayISO()).slice(0, 10);
  }

  state.transactions[idx] = {
    ...trx,
    customer: String(document.getElementById('pos-edit-customer')?.value || '').trim() || 'Umum',
    customerPhone: String(document.getElementById('pos-edit-customer-phone')?.value || '').trim(),
    paymentMethod: nextPaymentMethod,
    status: nextStatus,
    paidAmount: nextPaidAmount,
    paidDate: nextPaidDate,
    subtotal,
    discount,
    total: newTotal,
    hppTotal: newHpp,
    cashReceived,
    cashPaid: cashReceived,
    change,
    changeAmount: change,
    items: newItems
  };

  if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();
  closePosTxEditModal();
  refreshAllViews(false);
  renderPosSalesHistoryModal();
  updatePosTodayTxBadge();
  try { await saveState(); } catch (_) {}
  if (typeof updateNotifBadge === 'function') updateNotifBadge(true);
  if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
  if (typeof window.loadShiftsView === 'function') window.loadShiftsView();
  if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
  showToast(`Transaksi ${trxId} diperbarui, stok & keuangan disesuaikan.`);
  } finally {
    _posTxEditInFlight = false;
  }
}

function confirmDeletePosTransaction(trxId) {
  if (typeof getActiveSessionRole === 'function' && getActiveSessionRole() === 'cashier') {
    showToast('Akses ditolak. Hapus transaksi penjualan hanya untuk Admin/Apoteker.', 'error');
    return;
  }
  requestConfirmAction(
    'Hapus Transaksi Penjualan',
    `Hapus transaksi ${trxId}? Stok obat terkait akan dikembalikan otomatis.`,
    () => deletePosTransaction(trxId),
    'danger'
  );
}

let _posTxDeleteInFlight = false;
async function deletePosTransaction(trxId) {
  if (_posTxDeleteInFlight) return;
  if (typeof getActiveSessionRole === 'function' && getActiveSessionRole() === 'cashier') {
    showToast('Akses ditolak. Hapus transaksi penjualan hanya untuk Admin/Apoteker.', 'error');
    return;
  }
  _posTxDeleteInFlight = true;
  try {
  const idx = (state?.transactions || []).findIndex(t => String(t.id) === String(trxId));
  if (idx === -1) return;
  const trx = state.transactions[idx];
  const stLow = String(trx?.status || '').trim().toLowerCase();
  const isAlreadyVoid = (stLow === 'batal' || stLow === 'void' || stLow === 'dibatalkan' || stLow === 'cancelled' || stLow === 'canceled');

  const medSnaps = new Map();
  if (!isAlreadyVoid) {
    (trx.items || []).forEach(it => {
      if (!it || it.isServiceFee) return;
      const midKey = String(it.id);
      if (medSnaps.has(midKey)) return;
      const med = (state.medicines || []).find(m => String(m.id) === midKey);
      if (med) {
        medSnaps.set(midKey, {
          med,
          stock: med.stock,
          batch: med.batch,
          expiryDate: med.expiryDate,
          batches: Array.isArray(med.batches) ? med.batches.map(b => ({ ...b })) : med.batches
        });
      }
    });
  }
  const prevMovLen = Array.isArray(state.stockMovements) ? state.stockMovements.length : 0;

  if (!isAlreadyVoid) (trx.items || []).forEach(it => {
    if (it.isServiceFee) return;
    const med = state.medicines.find(m => String(m.id) === String(it.id));
    if (med) {
      const restoreQty = _getTxItemBaseQty(it, med);
      const factor = (it.unitMode === 'purchase' && typeof getMedUnitFactor === 'function')
        ? Math.max(1, getMedUnitFactor(med))
        : 1;
      const rawBp = Number(it.buyPrice);
      const unitBuy = (Number.isFinite(rawBp) && rawBp > 0) ? (rawBp / factor) : (Number(med.buyPrice) || 0);
      if (restoreQty > 0 && typeof addMedicineBatchStock === 'function') {
        addMedicineBatchStock(med, restoreQty, it.batch || med.batch || '-', it.expiryDate || med.expiryDate || '', unitBuy);
      }
      const _rStk = (typeof roundStockQty === 'function') ? roundStockQty : (v => Math.round((Number(v) || 0) * 10000) / 10000);
      med.stock = _rStk(Math.max(0, Number(med.stock) || 0) + restoreQty);
      logStockMovement(med.id, trxId, 'Masuk', `Batal/Hapus transaksi ${trxId}`, restoreQty, 0, med.stock, it.batch || med.batch || '', it.expiryDate || med.expiryDate || '');
    }
  });

  state.transactions.splice(idx, 1);
  if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();

  if (window.ApotekSQLite && typeof window.ApotekSQLite.clearLastRejectedError === 'function') {
    window.ApotekSQLite.clearLastRejectedError();
  }
  let delFailedMsg = '';
  try {
    await saveState();
    if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
      await window.ApotekSQLite.syncNow({ skipRescan: true });
    }
    const dbSt = (window.ApotekSQLite && typeof window.ApotekSQLite.getStatus === 'function')
      ? window.ApotekSQLite.getStatus()
      : null;
    if (dbSt && dbSt.lastRejectedError) {
      delFailedMsg = dbSt.lastRejectedError.message || 'Penghapusan transaksi ditolak oleh server.';
    } else if (dbSt && (!dbSt.online || dbSt.hasPending || dbSt.saved === false || dbSt.lastError)) {
      delFailedMsg = dbSt.lastError || 'Gagal menghapus transaksi di database SQLite.';
    }
  } catch (errDel) {
    delFailedMsg = String(errDel?.message || 'Gagal menghapus transaksi di database SQLite.');
  }

  if (delFailedMsg) {
    state.transactions.splice(idx, 0, trx);
    if (Array.isArray(state.stockMovements) && state.stockMovements.length > prevMovLen) {
      state.stockMovements.length = prevMovLen;
    }
    for (const snap of medSnaps.values()) {
      snap.med.stock = snap.stock;
      snap.med.batch = snap.batch;
      snap.med.expiryDate = snap.expiryDate;
      snap.med.batches = snap.batches;
    }
    if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();
    if (window.ApotekSQLite && typeof window.ApotekSQLite.discardPendingAndPrimeCache === 'function') {
      try { window.ApotekSQLite.discardPendingAndPrimeCache(state); } catch (_) {}
    }
    refreshAllViews(false);
    renderPosSalesHistoryModal();
    updatePosTodayTxBadge();
    showToast(delFailedMsg, 'error');
    return;
  }

  refreshAllViews(false);
  renderPosSalesHistoryModal();
  updatePosTodayTxBadge();
  if (typeof updateNotifBadge === 'function') updateNotifBadge(true);
  if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
  if (typeof window.loadShiftsView === 'function') window.loadShiftsView();
  if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
  showToast(`Transaksi ${trxId} dihapus, stok & keuangan dikembalikan.`);
  } finally {
    _posTxDeleteInFlight = false;
  }
}
