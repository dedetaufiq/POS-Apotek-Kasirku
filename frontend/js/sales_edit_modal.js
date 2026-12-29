// =========================================================================
// sales_edit_modal.js — Modul Edit & Hapus Transaksi Penjualan (v73)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function _safeSaleNum(val) {
  const n = Number(val);
  return (Number.isFinite(n) && n > 0) ? n : 0;
}

function _getSaleItemBaseQty(item, med) {
  if (typeof _getTxItemBaseQty === 'function') return _getTxItemBaseQty(item, med);
  const q = _safeSaleNum(item?.qty);
  if (!med || item?.unitMode !== 'purchase') return q;
  const factor = (typeof getMedUnitFactor === 'function')
    ? Math.max(1, getMedUnitFactor(med))
    : Math.max(1, _safeSaleNum(med.unitConversion) || 1);
  return q * factor;
}

function openEditSaleModal(trxId) {
  const trx = (state.transactions || []).find(t => String(t.id) === String(trxId));
  if (!trx) return;
  const _stLow = String(trx.status || '').trim().toLowerCase();
  if (['batal', 'void', 'dibatalkan', 'cancelled', 'canceled'].includes(_stLow)) {
    showToast(`Transaksi ${trx.id} berstatus Batal dan tidak dapat diedit.`, 'error');
    return;
  }

  document.getElementById('edit-sale-id').value = trx.id;
  document.getElementById('edit-sale-date').value = String(trx.date || getTodayISO()).slice(0, 10);
  document.getElementById('edit-sale-customer').value = trx.customer || 'Umum';
  const esPhoneEl = document.getElementById('edit-sale-customer-phone');
  if (esPhoneEl) esPhoneEl.value = trx.customerPhone || '';
  document.getElementById('edit-sale-method').value = trx.paymentMethod || 'Tunai';
  document.getElementById('edit-sale-discount').value = Number(trx.discount) || 0;
  document.getElementById('edit-sale-cash').value = Number(trx.cashReceived) || Number(trx.total) || 0;

  const itemsTbody = document.getElementById('edit-sale-items-tbody');
  itemsTbody.innerHTML = (trx.items || []).map((it, idx) => {
    const qty = Number(it.qty) || 0;
    const price = Number(it.sellPrice) || 0;
    return `
      <tr>
        <td class="py-2 px-3 font-semibold text-left col-med-name">${escapeHtml(it.name)}</td>
        <td class="py-2 px-3 text-center">
          <input type="number" min="0" step="any" data-sale-idx="${idx}" data-sale-price="${price}" value="${qty}" oninput="recalcEditSaleSummary()"
            class="edit-sale-qty-input w-20 text-right rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-bold tabular-nums" />
        </td>
        <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(price)}</td>
        <td id="edit-sale-sub-${idx}" class="py-2 px-3 tabular-nums font-bold text-center">${formatRupiah(qty * price)}</td>
      </tr>
    `;
  }).join('');

  recalcEditSaleSummary();
  document.getElementById('recap-edit-sale-modal').classList.remove('hidden');
}

function recalcEditSaleSummary() {
  let subtotal = 0;
  document.querySelectorAll('.edit-sale-qty-input').forEach(inp => {
    const idx = inp.getAttribute('data-sale-idx');
    const price = _safeSaleNum(inp.getAttribute('data-sale-price'));
    const qty = _safeSaleNum(inp.value);
    const sub = qty * price;
    subtotal += sub;
    const subEl = document.getElementById(`edit-sale-sub-${idx}`);
    if (subEl) subEl.textContent = formatRupiah(sub);
  });
  const disc = _safeSaleNum(document.getElementById('edit-sale-discount')?.value);
  const trxId = document.getElementById('edit-sale-id')?.value;
  const trx = trxId ? (state?.transactions || []).find(t => String(t.id) === String(trxId)) : null;
  const rxFee = _safeSaleNum(trx?.rxFee);
  const total = Math.max(0, subtotal - disc + rxFee);
  const prevEl = document.getElementById('edit-sale-total-preview');
  if (prevEl) prevEl.textContent = formatRupiah(total);
}

function closeEditSaleModal() {
  document.getElementById('recap-edit-sale-modal').classList.add('hidden');
}

let _saleEditInFlight = false;
bindFormWithConfirmation('edit-sale-form', 'Konfirmasi Simpan Perubahan Penjualan', () => 'Simpan perubahan data transaksi penjualan ini?', async function (e) {
  e.preventDefault();
  if (_saleEditInFlight) return;
  const trxId = document.getElementById('edit-sale-id').value;
  const trx = (state.transactions || []).find(t => String(t.id) === String(trxId));
  if (!trx) return;
  _saleEditInFlight = true;
  try {
  const _stLowEdit = String(trx.status || '').trim().toLowerCase();
  if (['batal', 'void', 'dibatalkan', 'cancelled', 'canceled'].includes(_stLowEdit)) {
    showToast(`Transaksi ${trx.id} berstatus Batal dan tidak dapat diedit.`, 'error');
    return;
  }

  const qtyInputs = [...document.querySelectorAll('.edit-sale-qty-input')];
  const pendingChanges = [];
  const needDeltaByMed = new Map();
  let newSubtotal = 0;
  let newHpp = 0;

  for (const inp of qtyInputs) {
    const idx = parseInt(inp.getAttribute('data-sale-idx'), 10);
    if (!Number.isFinite(idx)) continue;
    const rawQtyStr = String(inp.value ?? '').trim();
    const parsedQty = rawQtyStr === '' ? 0 : Number(rawQtyStr);
    if (!Number.isFinite(parsedQty) || parsedQty < 0) {
      showToast('Qty item tidak valid.', 'error');
      return;
    }
    const newQty = parsedQty;
    const item = trx.items[idx];
    if (!item) continue;
    const oldQty = _safeSaleNum(item.qty);
    const med = !item.isServiceFee
      ? state.medicines.find(m => String(m.id) === String(item.id))
      : null;
    const oldBase = med ? _getSaleItemBaseQty({ ...item, qty: oldQty }, med) : oldQty;
    const newBase = med ? _getSaleItemBaseQty({ ...item, qty: newQty }, med) : newQty;
    const diffBase = newBase - oldBase;
    pendingChanges.push({ item, med, newQty, diffBase });
    if (med && diffBase !== 0) {
      const mKey = String(med.id);
      const prev = needDeltaByMed.get(mKey) || { med, diff: 0 };
      prev.diff += diffBase;
      needDeltaByMed.set(mKey, prev);
    }
    newSubtotal += newQty * _safeSaleNum(item.sellPrice);
    if (!item.isServiceFee) {
      newHpp += newQty * _safeSaleNum(item.buyPrice);
    }
  }

  for (const [, entry] of needDeltaByMed.entries()) {
    if (entry.diff > 0) {
      const avail = _safeSaleNum(entry.med.stock);
      if (avail < entry.diff) {
        showToast(`Stok ${entry.med.name || ''} tidak cukup untuk penambahan qty (butuh ${entry.diff}, tersedia ${avail}).`, 'error');
        return;
      }
    }
  }

  const rxFee = _safeSaleNum(trx.rxFee);
  const rawDiscVal = String(document.getElementById('edit-sale-discount')?.value ?? '').trim();
  const parsedDisc = rawDiscVal === '' ? 0 : Number(rawDiscVal);
  if (!Number.isFinite(parsedDisc) || parsedDisc < 0) {
    showToast('Nominal diskon tidak valid.', 'error');
    return;
  }
  const discount = parsedDisc;
  const total = Math.max(0, newSubtotal - discount + rxFee);
  const paymentMethod = document.getElementById('edit-sale-method').value || 'Tunai';
  const rawCash = document.getElementById('edit-sale-cash').value;
  let cashReceived = total;
  if (rawCash !== '' && rawCash !== null && rawCash !== undefined) {
    const parsedCash = Number(rawCash);
    if (!Number.isFinite(parsedCash) || parsedCash < 0) {
      showToast('Nominal bayar tidak valid.', 'error');
      return;
    }
    cashReceived = parsedCash;
  }
  if (paymentMethod === 'Tunai' && cashReceived < total) {
    showToast(`Jumlah bayar (${formatRupiah(cashReceived)}) kurang dari total (${formatRupiah(total)}).`, 'error');
    return;
  }

  const _rStkEdS = (typeof roundStockQty === 'function') ? roundStockQty : (v => Math.round((Number(v) || 0) * 10000) / 10000);
  pendingChanges.forEach(({ item, med, newQty, diffBase }) => {
    if (diffBase !== 0 && med) {
      const startBal = _safeSaleNum(med.stock);
      if (diffBase > 0) {
        const allocs = (typeof deductMedicineBatchStockFefo === 'function')
          ? deductMedicineBatchStockFefo(med, diffBase)
          : [];
        med.stock = _rStkEdS(Math.max(0, startBal - diffBase));
        if (allocs.length > 1) {
          let stepBal = startBal;
          allocs.forEach(al => {
            stepBal = _rStkEdS(Math.max(0, stepBal - al.qty));
            logStockMovement(med.id, trx.id, 'Keluar', `Edit rekap ${trx.id}`, 0, al.qty, stepBal, al.batch || '', al.expiryDate || '');
          });
        } else {
          const al = allocs[0] || { batch: item.batch || med.batch || '', expiryDate: item.expiryDate || med.expiryDate || '' };
          logStockMovement(med.id, trx.id, 'Keluar', `Edit rekap ${trx.id}`, 0, diffBase, med.stock, al.batch || '', al.expiryDate || '');
        }
      } else {
        const restoreQty = Math.abs(diffBase);
        const factor = (String(item.unitMode || '').toLowerCase() === 'purchase' && typeof getMedUnitFactor === 'function')
          ? Math.max(1, getMedUnitFactor(med))
          : 1;
        const unitBuy = (_safeSaleNum(item.buyPrice) > 0) ? (_safeSaleNum(item.buyPrice) / factor) : _safeSaleNum(med.buyPrice);
        if (typeof addMedicineBatchStock === 'function') {
          addMedicineBatchStock(med, restoreQty, item.batch || med.batch || '-', item.expiryDate || med.expiryDate || '', unitBuy);
        }
        med.stock = _rStkEdS(startBal + restoreQty);
        logStockMovement(med.id, trx.id, 'Masuk', `Edit rekap ${trx.id}`, restoreQty, 0, med.stock, item.batch || med.batch || '', item.expiryDate || med.expiryDate || '');
      }
    }
    item.qty = newQty;
    item.subtotal = newQty * _safeSaleNum(item.sellPrice);
  });

  trx.date = mergeDateWithTime(document.getElementById('edit-sale-date').value || trx.date, trx.date, trx.timestamp);
  trx.customer = (document.getElementById('edit-sale-customer').value || '').trim() || 'Umum';
  trx.customerPhone = (document.getElementById('edit-sale-customer-phone')?.value || '').trim();
  trx.paymentMethod = paymentMethod;
  trx.subtotal = newSubtotal;
  trx.discount = discount;
  trx.total = total;
  trx.hppTotal = newHpp;
  const _pmEditLow = String(paymentMethod || 'Tunai').trim().toLowerCase();
  const _isTempoEdit = _pmEditLow.includes('tempo') || _pmEditLow.includes('kredit') || _pmEditLow.includes('piutang');
  const effCash = _isTempoEdit ? Math.min(total, Math.max(0, cashReceived)) : (_pmEditLow === 'tunai' ? cashReceived : total);
  trx.cashReceived = effCash;
  trx.cashPaid = effCash;
  trx.change = _isTempoEdit ? 0 : Math.max(0, effCash - total);
  trx.changeAmount = trx.change;
  if (_isTempoEdit) {
    const _pClamped = Math.max(0, Math.min(total, effCash));
    trx.paidAmount = _pClamped;
    if (total > 0 && _pClamped >= total) {
      trx.status = 'Lunas';
      trx.paidDate = trx.paidDate || getTodayISO();
    } else if (_pClamped > 0) {
      trx.status = 'Sebagian';
      trx.paidDate = trx.paidDate || getTodayISO();
    } else {
      trx.status = 'Belum Lunas';
      trx.paidDate = '';
    }
  } else {
    trx.paidAmount = total;
    trx.status = 'Selesai';
    trx.paidDate = String(trx.date || getTodayISO()).slice(0, 10);
  }

  if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();
  closeEditSaleModal();
  refreshAllViews();
  try { await saveState(); } catch (_) {}
  if (typeof updateNotifBadge === 'function') updateNotifBadge(true);
  if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
  if (typeof window.loadShiftsView === 'function') window.loadShiftsView();
  if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
  showToast(`Penjualan ${trx.id} diperbarui, stok & keuangan disesuaikan.`);
  } finally {
    _saleEditInFlight = false;
  }
});

let _saleDeleteInFlight = false;
async function deleteSaleRecord(trxId) {
  if (_saleDeleteInFlight) return;
  const idx = (state.transactions || []).findIndex(t => String(t.id) === String(trxId));
  if (idx === -1) return;
  _saleDeleteInFlight = true;
  try {
    const trx = state.transactions[idx];
    const stLow = String(trx?.status || '').trim().toLowerCase();
    const isAlreadyVoid = (stLow === 'batal' || stLow === 'void' || stLow === 'dibatalkan' || stLow === 'cancelled' || stLow === 'canceled');
    const _rStkS = (typeof roundStockQty === 'function') ? roundStockQty : (v => Math.round((Number(v) || 0) * 10000) / 10000);

    if (!isAlreadyVoid) (trx.items || []).forEach(item => {
      if (item.isServiceFee) return;
      const med = (state.medicines || []).find(m => String(m.id) === String(item.id));
      const restoreBase = med ? _getSaleItemBaseQty(item, med) : (Number(item.qty) || 0);
      if (med && restoreBase > 0) {
        const factor = (String(item.unitMode || '').toLowerCase() === 'purchase' && typeof getMedUnitFactor === 'function')
          ? Math.max(1, getMedUnitFactor(med))
          : 1;
        const unitBuy = (_safeSaleNum(item.buyPrice) > 0) ? (_safeSaleNum(item.buyPrice) / factor) : _safeSaleNum(med.buyPrice);
        if (typeof addMedicineBatchStock === 'function') {
          addMedicineBatchStock(med, restoreBase, item.batch || med.batch || '-', item.expiryDate || med.expiryDate || '', unitBuy);
        }
        med.stock = _rStkS(_safeSaleNum(med.stock) + restoreBase);
        logStockMovement(med.id, trx.id, 'Masuk', `Hapus rekap ${trx.id}`, restoreBase, 0, med.stock, item.batch || med.batch || '', item.expiryDate || med.expiryDate || '');
      }
    });

    state.transactions.splice(idx, 1);
    if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();
    refreshAllViews();
    try { await saveState(); } catch (_) {}
    if (typeof updateNotifBadge === 'function') updateNotifBadge(true);
    if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
    if (typeof window.loadShiftsView === 'function') window.loadShiftsView();
    if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
    showToast(`Penjualan ${trxId} dihapus, stok & keuangan dikembalikan.`);
  } finally {
    _saleDeleteInFlight = false;
  }
}
