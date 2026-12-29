// =========================================================================
// prescription_recap.js — Modul Rekapitulasi & Edit Resep (v72)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function resetPrescriptionRecapFilter() {
  const fromEl = document.getElementById('rx-recap-date-from');
  const toEl = document.getElementById('rx-recap-date-to');
  const fromDispEl = document.getElementById('rx-recap-date-from-display');
  const toDispEl = document.getElementById('rx-recap-date-to-display');
  const qEl = document.getElementById('rx-recap-search');
  if (fromEl) fromEl.value = '';
  if (toEl) toEl.value = '';
  if (fromDispEl) fromDispEl.value = '';
  if (toDispEl) toDispEl.value = '';
  if (qEl) qEl.value = '';
  renderPrescriptionRecapView();
}

function openPrescriptionDetailModal(trxId) {
  const trx = (state.transactions || []).find(t => String(t.id) === String(trxId));
  const box = document.getElementById('rx-detail-content');
  const modal = document.getElementById('rx-detail-modal');
  if (!trx || !box || !modal) return;
  const rx = trx.prescription || {};
  const feeVal = Number(rx.rxFee ?? trx.rxFee) || 0;
  const itemsHtml = (trx.items || []).map(it => {
    const lineSub = (Number(it.qty) || 0) * (Number(it.sellPrice) || 0);
    const sText = it.signa && it.signa !== '-' ? it.signa : 'Belum diatur';
    return `
      <div class="rounded-xl border border-slate-200 dark:border-slate-800 p-2.5 flex items-start justify-between gap-3">
        <div>
          <p class="font-bold text-slate-900 dark:text-white">${escapeHtml(it.name)}</p>
          <p class="text-xs text-slate-500 tabular-nums">${it.qty} × ${formatRupiah(it.sellPrice)}</p>
          <p class="text-xs font-medium text-brand-700 dark:text-brand-300 mt-1">Signa: ${escapeHtml(sText)}</p>
        </div>
        <span class="font-bold tabular-nums text-xs">${formatRupiah(lineSub)}</span>
      </div>
    `;
  }).join('');

  box.innerHTML = `
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
      <div><span class="text-[11px] text-slate-500">No. Resep</span><p class="font-mono font-bold">${escapeHtml(rx.rxNo || '-')}</p></div>
      <div><span class="text-[11px] text-slate-500">No. Struk & Waktu</span><p class="font-semibold tabular-nums">${escapeHtml(trx.id)} • ${escapeHtml(formatTxDateTime(trx))}</p></div>
      <div><span class="text-[11px] text-slate-500">Dokter</span><p class="font-semibold">${escapeHtml(rx.doctorName || rx.doctor || '-')}</p></div>
      <div><span class="text-[11px] text-slate-500">Pasien</span><p class="font-semibold">${escapeHtml(rx.patientName || trx.customer || 'Umum')}</p></div>
      <div class="sm:col-span-2"><span class="text-[11px] text-slate-500">Alamat Pasien</span><p class="font-medium">${escapeHtml(rx.patientAddress || '-')}</p></div>
    </div>
    <div class="space-y-2">
      <p class="text-xs font-bold text-slate-700 dark:text-slate-200">Daftar Obat & Signa Per Item</p>
      ${itemsHtml || '<p class="text-xs text-slate-400">Tidak ada item obat.</p>'}
    </div>
    <div class="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-1 text-xs">
      <div class="flex justify-between"><span>Jasa Resep</span><span class="font-semibold tabular-nums">${formatRupiah(feeVal)}</span></div>
      <div class="flex justify-between"><span>Diskon</span><span class="font-semibold tabular-nums">${formatRupiah(Number(trx.discount) || 0)}</span></div>
      <div class="flex justify-between font-bold text-sm border-t border-slate-200 dark:border-slate-800 pt-1.5"><span>Total Transaksi</span><span class="text-brand-600 tabular-nums">${formatRupiah(Number(trx.total) || 0)}</span></div>
    </div>
  `;
  const etiketBtn = document.getElementById('rx-detail-print-etiket-btn');
  if (etiketBtn) {
    etiketBtn.onclick = () => {
      if (typeof printTransactionEtiket === 'function') printTransactionEtiket(trx.id);
    };
  }
  modal.classList.remove('hidden');
}

function closePrescriptionDetailModal() {
  document.getElementById('rx-detail-modal')?.classList.add('hidden');
}

function openPrescriptionEditModal(trxId) {
  const trx = (state.transactions || []).find(t => String(t.id) === String(trxId));
  const modal = document.getElementById('rx-edit-modal');
  if (!trx || !modal) return;
  const rx = trx.prescription || {};
  document.getElementById('rx-edit-trx-id').value = trx.id;
  document.getElementById('rx-edit-no').value = rx.rxNo || '';
  document.getElementById('rx-edit-date').value = String(trx.date || getTodayISO()).slice(0, 10);
  document.getElementById('rx-edit-doctor').value = rx.doctorName && rx.doctorName !== '-' ? rx.doctorName : '';
  document.getElementById('rx-edit-patient').value = rx.patientName || trx.customer || '';
  document.getElementById('rx-edit-address').value = rx.patientAddress && rx.patientAddress !== '-' ? rx.patientAddress : '';
  document.getElementById('rx-edit-fee').value = String(Number(rx.rxFee ?? trx.rxFee) || 0);

  const itemsWrap = document.getElementById('rx-edit-items-list');
  const items = Array.isArray(trx.items) ? trx.items : [];
  itemsWrap.innerHTML = items.length ? items.map((it, idx) => {
    const curSigna = it.signa && it.signa !== '-' ? it.signa : '';
    return `
      <div class="rounded-xl border border-slate-200 dark:border-slate-800 p-2.5 space-y-1.5">
        <div class="flex justify-between items-center text-xs">
          <span class="font-bold">${escapeHtml(it.name)}</span>
          <span class="text-slate-500 tabular-nums">Qty: ${it.qty}</span>
        </div>
        <input type="text" data-rx-item-idx="${idx}" value="${escapeHtml(curSigna)}" placeholder="Signa / aturan pakai obat ini..."
          class="rx-edit-signa-input w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs" />
      </div>
    `;
  }).join('') : '<p class="text-xs text-slate-400">Tidak ada item obat.</p>';

  modal.classList.remove('hidden');
}

function closePrescriptionEditModal() {
  document.getElementById('rx-edit-modal')?.classList.add('hidden');
}

function _isVoidRxStatus(st) {
  const s = String(st || '').trim().toLowerCase();
  return s === 'batal' || s === 'void' || s === 'dibatalkan' || s === 'cancelled' || s === 'canceled';
}

let _rxEditInFlight = false;
async function submitPrescriptionEditForm(e) {
  e.preventDefault();
  if (_rxEditInFlight) return;
  const trxId = document.getElementById('rx-edit-trx-id').value;
  const trx = (state.transactions || []).find(t => String(t.id) === String(trxId));
  if (!trx) return;
  if (_isVoidRxStatus(trx.status)) {
    showToast(`Resep ${trx.id} berstatus Batal dan tidak dapat diedit.`, 'error');
    return;
  }
  _rxEditInFlight = true;
  try {

  const oldFee = Number(trx.prescription?.rxFee ?? trx.rxFee) || 0;
  const newFee = Math.max(0, Number(document.getElementById('rx-edit-fee').value) || 0);
  const newDate = String(document.getElementById('rx-edit-date').value || trx.date || getTodayISO()).slice(0, 10);
  const newDoctor = (document.getElementById('rx-edit-doctor').value || '').trim() || '-';
  const newPatient = (document.getElementById('rx-edit-patient').value || '').trim() || 'Umum';
  const newAddress = (document.getElementById('rx-edit-address').value || '').trim() || '-';

  const signaInputs = document.querySelectorAll('#rx-edit-items-list .rx-edit-signa-input');
  if (Array.isArray(trx.items)) {
    signaInputs.forEach(inp => {
      const idx = Number(inp.getAttribute('data-rx-item-idx'));
      if (!Number.isNaN(idx) && trx.items[idx]) {
        trx.items[idx].signa = (inp.value || '').trim() || '-';
      }
    });
  }

  const combinedSigna = (trx.items || [])
    .map(it => it.signa && it.signa !== '-' ? `${it.name}: ${it.signa}` : '')
    .filter(Boolean)
    .join(' | ') || '-';

  const resolvedRxNo = trx.prescription?.rxNo || trx.rxNo || getNextAutoRxNumber(newDate, 1);
  trx.date = mergeDateWithTime(newDate, trx.date, trx.timestamp);
  trx.customer = newPatient;
  trx.saleType = 'Resep';
  trx.rxNo = resolvedRxNo;
  trx.doctorName = newDoctor === '-' ? '' : newDoctor;
  trx.patientName = newPatient;
  trx.patientAddress = newAddress === '-' ? '' : newAddress;
  trx.rxSigna = combinedSigna;
  trx.rxStatus = trx.rxStatus || 'Ditebus';
  trx.rxFee = newFee;
  const _oldRxTotal = Math.max(0, Number(trx.total) || 0);
  trx.total = Math.max(0, _oldRxTotal - oldFee + newFee);
  const _pmLow = String(trx.paymentMethod || 'Tunai').trim().toLowerCase();
  const _isTempoSale = _pmLow.includes('tempo') || _pmLow.includes('kredit') || _pmLow.includes('piutang');
  if (!_isTempoSale && _pmLow !== 'tunai') {
    trx.cashReceived = trx.total;
    trx.cashPaid = trx.total;
    trx.change = 0;
    trx.changeAmount = 0;
  } else if (typeof trx.cashReceived === 'number' && trx.cashReceived > 0) {
    trx.change = Math.max(0, trx.cashReceived - trx.total);
    trx.changeAmount = trx.change;
  }
  if (trx.paidAmount !== null && trx.paidAmount !== undefined && trx.paidAmount !== '') {
    if (!_isTempoSale) {
      trx.paidAmount = trx.total;
    } else {
      const _pClamped = Math.max(0, Math.min(trx.total, Number(trx.paidAmount) || 0));
      trx.paidAmount = _pClamped;
      const _stCur = String(trx.status || '').trim().toLowerCase();
      if (!['batal', 'void', 'dibatalkan', 'cancelled', 'canceled'].includes(_stCur)) {
        if (trx.total > 0 && _pClamped >= trx.total) trx.status = 'Lunas';
        else if (_pClamped > 0) trx.status = 'Sebagian';
        else trx.status = 'Belum Lunas';
      }
    }
  }
  trx.prescription = {
    ...(trx.prescription || {}),
    isPrescription: true,
    rxNo: resolvedRxNo,
    doctorName: newDoctor,
    doctor: newDoctor,
    patientName: newPatient,
    patientAddress: newAddress,
    signa: combinedSigna,
    rxFee: newFee
  };

  if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();
  closePrescriptionEditModal();
  refreshAllViews();
  try { await saveState(); } catch (_) {}
  if (typeof updateNotifBadge === 'function') updateNotifBadge(true);
  if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
  if (typeof window.loadShiftsView === 'function') window.loadShiftsView();
  showToast(`Data resep ${trx.prescription.rxNo} diperbarui.`);
  } finally {
    _rxEditInFlight = false;
  }
}

let _rxDeleteInFlight = false;
async function deletePrescriptionRecord(trxId) {
  if (_rxDeleteInFlight) return;
  if (typeof getActiveSessionRole === 'function' && getActiveSessionRole() === 'cashier') {
    showToast('Akses ditolak. Hapus data resep hanya untuk Admin/Apoteker.', 'error');
    return;
  }
  _rxDeleteInFlight = true;
  try {
  const idx = (state.transactions || []).findIndex(t => String(t.id) === String(trxId));
  if (idx === -1) return;
  const target = state.transactions[idx];
  const rxLabel = target?.prescription?.rxNo || trxId;
  const _stLow = String(target?.status || '').trim().toLowerCase();
  const _isAlreadyVoid = (_stLow === 'batal' || _stLow === 'void' || _stLow === 'dibatalkan' || _stLow === 'cancelled' || _stLow === 'canceled');

  const medSnaps = new Map();
  if (target && !_isAlreadyVoid && Array.isArray(target.items)) {
    target.items.forEach(it => {
      if (!it || it.isServiceFee) return;
      const med = (state.medicines || []).find(m => String(m.id) === String(it.id) || String(m.sku) === String(it.sku));
      if (!med) return;
      const midKey = String(med.id);
      if (!medSnaps.has(midKey)) {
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

  if (target && !_isAlreadyVoid && Array.isArray(target.items)) {
    target.items.forEach(it => {
      if (it.isServiceFee) return;
      const med = (state.medicines || []).find(m => String(m.id) === String(it.id) || String(m.sku) === String(it.sku));
      if (!med) return;
      const rawQ = Math.max(0, Number(it.qty) || 0);
      const factor = (it.unitMode === 'purchase')
        ? Math.max(1, (typeof getMedUnitFactor === 'function' ? getMedUnitFactor(med) : Number(med.unitConversion) || 1))
        : 1;
      const restoreBase = rawQ * factor;
      if (restoreBase > 0) {
        const rawBp = Number(it.buyPrice);
        const unitBuy = (Number.isFinite(rawBp) && rawBp > 0) ? (rawBp / factor) : (Number(med.buyPrice) || 0);
        if (typeof addMedicineBatchStock === 'function') {
          addMedicineBatchStock(med, restoreBase, it.batch || med.batch || '-', it.expiryDate || med.expiryDate || '', unitBuy);
        }
        const _rStk = (typeof roundStockQty === 'function') ? roundStockQty : (v => Math.round((Number(v) || 0) * 10000) / 10000);
        med.stock = _rStk(Math.max(0, Number(med.stock) || 0) + restoreBase);
        logStockMovement(med.id, target.id, 'Masuk', `Hapus resep ${rxLabel}`, restoreBase, 0, med.stock, it.batch || med.batch || '', it.expiryDate || med.expiryDate || '');
      }
    });
  }
  state.transactions.splice(idx, 1);
  if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();

  if (window.ApotekSQLite && typeof window.ApotekSQLite.clearLastRejectedError === 'function') {
    window.ApotekSQLite.clearLastRejectedError();
  }
  let rxDelFailMsg = '';
  try {
    await saveState();
    if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
      await window.ApotekSQLite.syncNow({ skipRescan: true });
    }
    const dbSt = (window.ApotekSQLite && typeof window.ApotekSQLite.getStatus === 'function')
      ? window.ApotekSQLite.getStatus()
      : null;
    if (dbSt && dbSt.lastRejectedError) {
      rxDelFailMsg = dbSt.lastRejectedError.message || 'Penghapusan resep ditolak oleh server.';
    } else if (dbSt && (!dbSt.online || dbSt.hasPending || dbSt.saved === false || dbSt.lastError)) {
      rxDelFailMsg = dbSt.lastError || 'Gagal menghapus resep di database SQLite.';
    }
  } catch (rxDelErr) {
    rxDelFailMsg = String(rxDelErr?.message || 'Gagal menghapus resep di database SQLite.');
  }

  if (rxDelFailMsg) {
    state.transactions.splice(idx, 0, target);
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
    refreshAllViews();
    showToast(rxDelFailMsg, 'error');
    return;
  }

  refreshAllViews();
  if (typeof updateNotifBadge === 'function') updateNotifBadge(true);
  if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
  if (typeof window.loadShiftsView === 'function') window.loadShiftsView();
  if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
  showToast(`Resep ${rxLabel} dihapus, stok & keuangan dikembalikan.`);
  } finally {
    _rxDeleteInFlight = false;
  }
}

function renderPrescriptionRecapView() {
  const tbody = document.getElementById('rx-recap-tbody');
  const cardsEl = document.getElementById('rx-recap-summary-cards');
  if (!tbody || !cardsEl) return;

  const fromStr = document.getElementById('rx-recap-date-from')?.value || '';
  const toStr = document.getElementById('rx-recap-date-to')?.value || '';
  const q = (document.getElementById('rx-recap-search')?.value || '').toLowerCase().trim();

  const rxRows = (state.transactions || []).filter(t => {
    if (!t || _isVoidRxStatus(t.status)) return false;
    const isRx = Boolean(t.prescription && t.prescription.isPrescription);
    if (!isRx) return false;
    if (!isDateInRange(t.date, fromStr, toStr)) return false;
    if (!q) return true;
    const rxNo = String(t.prescription.rxNo || '').toLowerCase();
    const doc = String(t.prescription.doctorName || '').toLowerCase();
    const pat = String(t.prescription.patientName || t.customer || '').toLowerCase();
    const addr = String(t.prescription.patientAddress || '').toLowerCase();
    const staff = String(t.staffName || t.prescription.staffName || '').toLowerCase();
    const itemsText = (t.items || []).map(i => `${String(i.name || '')} ${String(i.signa || '')}`).join(' ').toLowerCase();
    return rxNo.includes(q) || doc.includes(q) || pat.includes(q) || addr.includes(q) || staff.includes(q) || itemsText.includes(q);
  });

  const totalOmset = rxRows.reduce((s, t) => s + (Number(t.total) || 0), 0);
  const totalFee = rxRows.reduce((s, t) => s + (Number(t.prescription?.rxFee ?? t.rxFee) || 0), 0);

  cardsEl.innerHTML = `
    <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
      <span class="text-xs text-slate-500">Jumlah Resep Terlayani</span>
      <p class="text-base font-extrabold tabular-nums">${rxRows.length}</p>
    </div>
    <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
      <span class="text-xs text-slate-500">Total Jasa Resep</span>
      <p class="text-base font-extrabold text-brand-600 tabular-nums">${formatRupiah(totalFee)}</p>
    </div>
    <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
      <span class="text-xs text-slate-500">Total Nilai Resep</span>
      <p class="text-base font-extrabold tabular-nums">${formatRupiah(totalOmset)}</p>
    </div>
  `;

  if (!rxRows.length) {
    tbody.innerHTML = `<tr><td colspan="9" class="py-6 text-center text-xs text-slate-400">Belum ada data rekap pelayanan resep.</td></tr>`;
    return;
  }

  tbody.innerHTML = rxRows.map(t => {
    const rx = t.prescription || {};
    const patientName = rx.patientName || t.customer || 'Umum';
    const patientAddr = rx.patientAddress && rx.patientAddress !== '-' ? `<div class="text-[11px] text-slate-500 mt-0.5">${escapeHtml(rx.patientAddress)}</div>` : '';
    const itemsDetailHtml = (t.items || []).map(i => {
      const sText = i.signa && i.signa !== '-' ? ` — <span class="text-brand-700 dark:text-brand-300 font-medium">${escapeHtml(i.signa)}</span>` : '';
      return `<div>${escapeHtml(i.name)} (${i.qty})${sText}</div>`;
    }).join('') || '-';
    const feeVal = Number(rx.rxFee ?? t.rxFee) || 0;
    const safeId = typeof escapeJsAttr === 'function' ? escapeJsAttr(t.id) : escapeHtml(t.id);
    const safeNo = typeof escapeJsAttr === 'function' ? escapeJsAttr(rx.rxNo || t.id) : escapeHtml(rx.rxNo || t.id);

    const _isCashierRx = (typeof getActiveSessionRole === 'function' && getActiveSessionRole() === 'cashier');
    const actionsHtml = [
      iconActionBtn('Cetak Etiket Obat', 'text-emerald-600', `printTransactionEtiket('${safeId}')`, ICON_RECEIPT),
      iconActionBtn('Rincian', 'text-sky-600', `openPrescriptionDetailModal('${safeId}')`, ICON_DETAIL),
      iconActionBtn('Edit', 'text-amber-600', `openPrescriptionEditModal('${safeId}')`, ICON_EDIT),
      _isCashierRx ? '' : iconActionBtn('Hapus', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus Resep', 'Hapus data resep ${safeNo}?', () => deletePrescriptionRecord('${safeId}'), 'danger')`, ICON_DELETE)
    ].join('');

    return `
      <tr>
        <td class="py-2 px-3 tabular-nums whitespace-nowrap text-center">${escapeHtml(formatTxDateTime(t))}</td>
        <td class="py-2 px-3 font-mono font-semibold whitespace-nowrap text-center">${escapeHtml(rx.rxNo || '-')}</td>
        <td class="py-2 px-3 text-center">${escapeHtml(rx.doctorName || rx.doctor || '-')}</td>
        <td class="py-2 px-3 text-center"><div class="font-semibold">${escapeHtml(patientName)}</div>${patientAddr}</td>
        <td class="py-2 px-3 text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap text-center">${escapeHtml(t.staffName || rx.staffName || state?.settings?.apotekerName || '-')}</td>
        <td class="py-2 px-3 space-y-0.5 text-center">${itemsDetailHtml}</td>
        <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(feeVal)}</td>
        <td class="py-2 px-3 font-bold tabular-nums text-center">${formatRupiah(Number(t.total) || 0)}</td>
        <td class="py-2 px-3 whitespace-nowrap text-center"><div class="inline-flex items-center gap-1">${actionsHtml}</div></td>
      </tr>
    `;
  }).join('');
}
