// =========================================================================
// pos_checkout.js — Modul Konfirmasi Pembayaran & Proses Checkout (v76)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function _collectExpiredCartItems(targetCart) {
  const out = [];
  if (typeof getMedEarliestActiveExpiry !== 'function' || typeof isExpiredDate !== 'function') return out;
  const meds = Array.isArray(state?.medicines) ? state.medicines : [];
  for (const item of (targetCart || [])) {
    if (!item || item.isServiceFee) continue;
    const med = meds.find(m => String(m.id) === String(item.id));
    if (!med) continue;
    const earliestEd = getMedEarliestActiveExpiry(med);
    if (earliestEd && isExpiredDate(earliestEd)) {
      const edText = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(earliestEd) : earliestEd;
      out.push({ name: item.name || med.name || '-', ed: earliestEd, edText });
    }
  }
  return out;
}

function openPaymentConfirmationModal(options = {}) {
  const opts = (options && typeof options === 'object') ? options : {};
  if (typeof window.ensureShiftOpenForCart === 'function' && !window.ensureShiftOpenForCart('PC')) {
    return;
  }
  if (!cart.length) {
    showToast('Keranjang kosong.', 'error');
    return;
  }
  const neededByMed = new Map();
  for (const item of cart) {
    if (item.isServiceFee) continue;
    const med = (state.medicines || []).find(m => String(m.id) === String(item.id));
    const neededBase = getCartItemBaseQty(item, med);
    const prevNeed = neededByMed.get(String(item.id)) || { med, name: item.name, needed: 0 };
    prevNeed.needed += neededBase;
    neededByMed.set(String(item.id), prevNeed);
  }
  const _fmtChk1 = (v) => (Math.round(Math.max(0, Number(v) || 0) * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 });
  for (const [, entry] of neededByMed.entries()) {
    const med = entry.med;
    const avail = med ? Math.max(0, Number(med.stock) || 0) : 0;
    if (!med || entry.needed > avail + 1e-6) {
      showToast(`Stok ${entry.name} kurang (butuh ${_fmtChk1(entry.needed)} ${getMedSellUnitName(med)}, tersedia ${_fmtChk1(avail)}).`, 'error');
      return;
    }
  }
  const comp = getCartComputation();
  if (comp.isPiutang && comp.grandTotal > 0 && comp.rawCashInput >= comp.grandTotal) {
    showToast('Transaksi Piutang: nominal DP harus lebih kecil dari Total (isi 0 jika belum bayar). Jika bayar lunas, ubah metode ke Tunai / Non-Tunai.', 'error');
    const cashInp = document.getElementById('pos-cash-input');
    if (cashInp && typeof cashInp.focus === 'function') {
      cashInp.focus();
      if (typeof cashInp.select === 'function') cashInp.select();
    }
    return;
  }
  if (comp.paymentMethod === 'Tunai' && comp.cashReceived < comp.grandTotal) {
    showToast('Uang diterima kurang.', 'error');
    const cashInp = document.getElementById('pos-cash-input');
    if (cashInp && typeof cashInp.focus === 'function') {
      cashInp.focus();
      if (typeof cashInp.select === 'function') cashInp.select();
    }
    return;
  }

  const expiredInCart = _collectExpiredCartItems(cart);
  if (!opts.allowExpired && expiredInCart.length > 0 && typeof requestConfirmAction === 'function') {
    const sample = expiredInCart.slice(0, 3).map(x => `${x.name} (ED ${x.edText})`).join(', ');
    requestConfirmAction(
      'Peringatan Obat Kadaluwarsa (ED)',
      `Terdapat ${expiredInCart.length} obat lewat ED di keranjang: ${sample}. Tetap lanjutkan ke konfirmasi pembayaran?`,
      () => openPaymentConfirmationModal({ allowExpired: true }),
      'danger'
    );
    return;
  }
  window.__posAllowExpiredCheckout = Boolean(opts.allowExpired);

  document.getElementById('payment-confirm-summary').innerHTML = `
    <div class="flex justify-between"><span>Pelanggan:</span><span class="font-bold">${escapeHtml(comp.customer)}</span></div>
    <div class="flex justify-between"><span>Metode:</span><span class="font-bold">${escapeHtml(comp.paymentMethod)}</span></div>
    <div class="flex justify-between font-extrabold text-sm border-t border-slate-200 dark:border-slate-700 pt-1.5"><span>Total:</span><span class="text-brand-600 tabular-nums">${formatRupiah(comp.grandTotal)}</span></div>
    ${String(comp.paymentMethod || '').trim().toLowerCase() === 'piutang'
      ? `<div class="flex justify-between text-xs"><span>DP / Bayar:</span><span class="tabular-nums font-bold">${formatRupiah(comp.cashReceived)}</span></div>
         <div class="flex justify-between text-xs"><span>Sisa Piutang:</span><span class="tabular-nums font-bold text-rose-600">${formatRupiah(Math.max(0, comp.grandTotal - comp.cashReceived))}</span></div>`
      : `<div class="flex justify-between text-xs"><span>Kembali:</span><span class="tabular-nums font-bold">${formatRupiah(comp.change)}</span></div>`}
  `;
  document.getElementById('payment-confirm-modal').classList.remove('hidden');
  setTimeout(() => {
    const okBtn = document.getElementById('payment-confirm-ok-btn');
    if (okBtn) okBtn.focus();
  }, 15);
}

function closePaymentConfirmModal() {
  window.__posAllowExpiredCheckout = false;
  document.getElementById('payment-confirm-modal').classList.add('hidden');
}

let _posCheckoutInFlight = false;
async function confirmAndProcessCheckout(options = {}) {
  const opts = (options && typeof options === 'object') ? options : {};
  const suppressReceiptModal = Boolean(opts.suppressReceiptModal);
  const allowExpPre = Boolean(opts.allowExpired || (opts.source !== 'remote' && window.__posAllowExpiredCheckout));
  closePaymentConfirmModal();
  if (_posCheckoutInFlight) return { ok: false, code: 'IN_FLIGHT', error: 'Transaksi sedang diproses.' };
  _posCheckoutInFlight = true;
  try {
  if (!opts.skipShiftGuard && typeof window.ensureShiftOpenForCart === 'function' && !window.ensureShiftOpenForCart(opts.source || 'PC')) {
    return { ok: false, code: 'SHIFT_REQUIRED', error: 'Wajib buka shift terlebih dahulu sebelum memproses transaksi.' };
  }
  if (!Array.isArray(cart) || !cart.length) {
    showToast('Keranjang kosong.', 'error');
    return { ok: false, code: 'EMPTY_CART', error: 'Keranjang kosong.' };
  }
  if (typeof syncCartPricesWithMedicines === 'function') {
    syncCartPricesWithMedicines();
  }
  const neededByMed = new Map();
  for (const item of cart) {
    if (!item || item.isServiceFee) continue;
    const med = (state.medicines || []).find(m => String(m.id) === String(item.id));
    const neededBase = getCartItemBaseQty(item, med);
    const key = String(item.id);
    const prevNeed = neededByMed.get(key) || { med, name: item.name || '-', needed: 0 };
    prevNeed.needed += neededBase;
    neededByMed.set(key, prevNeed);
  }
  const _fmtChk2 = (v) => (Math.round(Math.max(0, Number(v) || 0) * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 });
  for (const [, entry] of neededByMed.entries()) {
    const med = entry.med;
    const avail = med ? Math.max(0, Number(med.stock) || 0) : 0;
    if (!med || entry.needed > avail + 1e-6) {
      const msg = `Stok ${entry.name} kurang (butuh ${_fmtChk2(entry.needed)} ${getMedSellUnitName(med)}, tersedia ${_fmtChk2(avail)}).`;
      showToast(msg, 'error');
      return { ok: false, code: 'INSUFFICIENT_STOCK', error: msg };
    }
  }
  const comp = getCartComputation();
  if (comp.isPiutang && comp.grandTotal > 0 && comp.rawCashInput >= comp.grandTotal) {
    const msg = 'Transaksi Piutang: nominal DP harus lebih kecil dari Total (isi 0 jika belum bayar). Jika bayar lunas, ubah metode ke Tunai / Non-Tunai.';
    showToast(msg, 'error');
    return { ok: false, code: 'INVALID_PIUTANG_DP', error: msg };
  }
  if (comp.paymentMethod === 'Tunai' && comp.cashReceived < comp.grandTotal) {
    const msg = 'Uang diterima kurang.';
    showToast(msg, 'error');
    return { ok: false, code: 'INSUFFICIENT_PAYMENT', error: msg };
  }
  const allowExpFinal = allowExpPre;
  window.__posAllowExpiredCheckout = false;
  const expiredAtCommit = _collectExpiredCartItems(cart);
  if (!allowExpFinal && expiredAtCommit.length > 0) {
    const sample = expiredAtCommit.slice(0, 3).map(x => `${x.name} (ED ${x.edText})`).join(', ');
    const msg = `Transaksi ditolak: obat sudah kadaluwarsa (${sample}).`;
    showToast(msg, 'error');
    return { ok: false, code: 'EXPIRED_ITEM', error: msg };
  }
  const hppTotal = Math.round(cart.reduce((s, i) => {
    if (!i || i.isServiceFee) return s;
    const q = Number(i.qty);
    const bp = Number(i.buyPrice);
    const safeQ = (Number.isFinite(q) && q > 0) ? q : 0;
    const safeBp = (Number.isFinite(bp) && bp > 0) ? bp : 0;
    return s + (safeQ * safeBp);
  }, 0));
  const now = new Date();
  const dateStr = getTodayISO();
  const trxPrefix = 'TRX-' + dateStr.replace(/-/g, '') + '-';
  const existingTrxIds = new Set();
  let maxTrxSeq = 0;
  for (const t of (state.transactions || [])) {
    const tid = String(t?.id || '');
    if (!tid) continue;
    existingTrxIds.add(tid);
    if (tid.startsWith(trxPrefix)) {
      const n = parseInt(tid.slice(trxPrefix.length), 10);
      if (Number.isFinite(n) && n > maxTrxSeq) maxTrxSeq = n;
    }
  }
  let nextTrxSeq = Math.max(maxTrxSeq + 1, 1);
  let trxId = trxPrefix + String(nextTrxSeq).padStart(3, '0');
  while (existingTrxIds.has(trxId)) {
    nextTrxSeq += 1;
    trxId = trxPrefix + String(nextTrxSeq).padStart(3, '0');
  }

  const autoRxNo = comp.rxEnabled ? getNextAutoRxNumber(dateStr, state.transactions.length + 1) : '';
  const mappedItems = cart.map(i => {
    const medRef = (!i.isServiceFee && Array.isArray(state.medicines))
      ? state.medicines.find(m => String(m.id) === String(i.id))
      : null;
    const resolvedBatch = String(i.batch || medRef?.batch || '').trim();
    const resolvedEd = String(i.expiryDate || medRef?.expiryDate || '').trim();
    return {
      ...i,
      batch: resolvedBatch,
      expiryDate: resolvedEd,
      signa: comp.rxEnabled ? (String(i.signa || '').trim() || '-') : (String(i.signa || '').trim())
    };
  });
  const combinedSigna = mappedItems
    .map(it => it.signa && it.signa !== '-' ? `${it.name}: ${it.signa}` : '')
    .filter(Boolean)
    .join(' | ') || '-';

  const rxMeta = comp.rxEnabled ? {
    isPrescription: true,
    rxNo: autoRxNo,
    doctorName: comp.rxDoctor || '-',
    doctor: comp.rxDoctor || '-',
    patientName: comp.rxPatient || comp.customer,
    patientAddress: comp.rxAddress || '-',
    signa: combinedSigna,
    rxFee: comp.rxFee || 0
  } : {
    isPrescription: false,
    rxNo: '',
    doctorName: '',
    patientName: '',
    patientAddress: '',
    signa: '',
    rxFee: 0
  };

  const serviceStaff = (document.getElementById('pos-service-staff')?.value || '').trim() || getStaffOptionsList()[0] || 'Petugas Apotek';
  const isPiutangTrx = String(comp.paymentMethod || '').trim().toLowerCase() === 'piutang';
  const piutangPaid = isPiutangTrx ? Math.max(0, Math.min(comp.grandTotal, Number(comp.cashReceived) || 0)) : null;
  const piutangStatus = isPiutangTrx
    ? (comp.grandTotal > 0 && piutangPaid >= comp.grandTotal ? 'Lunas' : (piutangPaid > 0 ? 'Sebagian' : 'Belum Lunas'))
    : 'Selesai';
  const trx = {
    id: trxId,
    date: getLocalDateTimeSQL(now),
    timestamp: now.toISOString(),
    customer: comp.customer,
    customerPhone: comp.customerPhone || '',
    staffName: serviceStaff,
    cashier: serviceStaff,
    shift: (window.__activeEmployeeShiftName || ''),
    paymentMethod: comp.paymentMethod,
    status: piutangStatus,
    ...(isPiutangTrx ? { paidAmount: piutangPaid, paidDate: piutangPaid > 0 ? dateStr : '' } : {}),
    saleType: comp.rxEnabled ? 'Resep' : 'Bebas',
    discount: comp.discount,
    rxFee: comp.rxFee || 0,
    rxNo: comp.rxEnabled ? (rxMeta.rxNo || '') : '',
    doctorName: comp.rxEnabled ? (comp.rxDoctor || '') : '',
    patientName: comp.rxEnabled ? (rxMeta.patientName || comp.customer || '') : '',
    patientAddress: comp.rxEnabled ? (comp.rxAddress || '') : '',
    rxSigna: comp.rxEnabled ? (rxMeta.signa || '') : '',
    rxStatus: comp.rxEnabled ? 'Ditebus' : '',
    prescription: rxMeta,
    subtotal: comp.subtotal,
    total: comp.grandTotal,
    hppTotal,
    cashReceived: comp.cashReceived,
    cashPaid: comp.cashReceived,
    change: comp.change,
    changeAmount: comp.change,
    items: mappedItems
  };

  // Snapshot memori sebelum mutasi agar bisa rollback atomik bila SQLite menolak/gagal commit
  const medRollbackSnaps = new Map();
  for (const item of cart) {
    if (!item || item.isServiceFee) continue;
    const midKey = String(item.id);
    if (medRollbackSnaps.has(midKey)) continue;
    const med = state.medicines.find(m => String(m.id) === midKey);
    if (med) {
      medRollbackSnaps.set(midKey, {
        med,
        stock: med.stock,
        batch: med.batch,
        expiryDate: med.expiryDate,
        batches: Array.isArray(med.batches) ? med.batches.map(b => ({ ...b })) : med.batches
      });
    }
  }
  const prevMovLen = Array.isArray(state.stockMovements) ? state.stockMovements.length : 0;

  let actualFefoHpp = 0;
  let usedFefoHpp = false;
  cart.forEach((item, cartIdx) => {
    if (item.isServiceFee) return;
    const med = state.medicines.find(m => String(m.id) === String(item.id));
    if (med) {
      const deductedBase = getCartItemBaseQty(item, med);
      const startBal = Number(med.stock) || 0;
      const fefoAllocs = deductMedicineBatchStockFefo(med, deductedBase, {
        preferNonExpired: true,
        allowExpired: allowExpFinal
      });
      const _rStk = (typeof roundStockQty === 'function') ? roundStockQty : (v => Math.round((Number(v) || 0) * 10000) / 10000);
      med.stock = _rStk(Math.max(0, startBal - deductedBase));
      const firstAl = fefoAllocs[0] || { batch: med.batch || '', expiryDate: med.expiryDate || '', buyPrice: Number(med.buyPrice) || 0 };
      if (fefoAllocs.length > 0) {
        usedFefoHpp = true;
        let lineHpp = 0;
        fefoAllocs.forEach(al => {
          const alBp = (Number.isFinite(Number(al.buyPrice)) && Number(al.buyPrice) > 0)
            ? Number(al.buyPrice)
            : (Number(med.buyPrice) || 0);
          lineHpp += (Number(al.qty) || 0) * alBp;
        });
        actualFefoHpp += lineHpp;
        if (mappedItems[cartIdx] && deductedBase > 0) {
          const effUnitBuyBase = lineHpp / deductedBase;
          const facItem = (String(item.unitMode || '').toLowerCase() === 'purchase' && typeof getMedUnitFactor === 'function')
            ? Math.max(1, getMedUnitFactor(med))
            : 1;
          mappedItems[cartIdx].buyPrice = Math.round(effUnitBuyBase * facItem);
        }
      } else {
        const safeQ = Math.max(0, Number(item.qty) || 0);
        const safeBp = Math.max(0, Number(item.buyPrice) || 0);
        actualFefoHpp += safeQ * safeBp;
      }
      if (mappedItems[cartIdx]) {
        if (firstAl.batch && firstAl.batch !== '-') mappedItems[cartIdx].batch = firstAl.batch;
        if (firstAl.expiryDate) mappedItems[cartIdx].expiryDate = firstAl.expiryDate;
        mappedItems[cartIdx].subtotal = Math.round((Number(item.qty) || 0) * (Number(item.sellPrice) || 0));
      }
      const itemSigna = comp.rxEnabled && item.signa ? ` [${item.signa}]` : '';
      const noteSuffix = comp.rxEnabled ? ` (Resep ${rxMeta.rxNo}${itemSigna})` : '';
      if (fefoAllocs.length > 1) {
        let stepBal = startBal;
        fefoAllocs.forEach(al => {
          stepBal = _rStk(Math.max(0, stepBal - al.qty));
          logStockMovement(med.id, trxId, 'Keluar', `Kasir ${trx.customer}${noteSuffix}`, 0, al.qty, stepBal, al.batch || '', al.expiryDate || '');
        });
      } else {
        logStockMovement(med.id, trxId, 'Keluar', `Kasir ${trx.customer}${noteSuffix}`, 0, deductedBase, med.stock, firstAl.batch || '', firstAl.expiryDate || '');
      }
    } else {
      const safeQ = Math.max(0, Number(item.qty) || 0);
      const safeBp = Math.max(0, Number(item.buyPrice) || 0);
      actualFefoHpp += safeQ * safeBp;
    }
  });
  if (usedFefoHpp && Number.isFinite(actualFefoHpp)) {
    trx.hppTotal = Math.round(actualFefoHpp);
  }

  state.transactions.unshift(trx);
  window.state = state;
  if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();

  if (window.ApotekSQLite && typeof window.ApotekSQLite.clearLastRejectedError === 'function') {
    window.ApotekSQLite.clearLastRejectedError();
  }
  let saveFailedMsg = '';
  try {
    await saveState();
    if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
      await window.ApotekSQLite.syncNow({ skipRescan: true });
    }
    const dbSt = (window.ApotekSQLite && typeof window.ApotekSQLite.getStatus === 'function')
      ? window.ApotekSQLite.getStatus()
      : null;
    if (dbSt && dbSt.lastRejectedError) {
      saveFailedMsg = dbSt.lastRejectedError.message || 'Transaksi ditolak oleh database SQLite.';
    } else if (dbSt && (!dbSt.online || dbSt.hasPending || dbSt.saved === false || dbSt.lastError)) {
      saveFailedMsg = dbSt.lastError || (!dbSt.online ? 'Koneksi ke database SQLite terputus.' : 'Transaksi gagal tersimpan ke database SQLite.');
    }
  } catch (saveErr) {
    saveFailedMsg = String(saveErr?.message || 'Gagal menyimpan transaksi ke database SQLite.');
  }

  if (saveFailedMsg) {
    state.transactions.shift();
    if (Array.isArray(state.stockMovements) && state.stockMovements.length > prevMovLen) {
      state.stockMovements.length = prevMovLen;
    }
    for (const snap of medRollbackSnaps.values()) {
      snap.med.stock = snap.stock;
      snap.med.batch = snap.batch;
      snap.med.expiryDate = snap.expiryDate;
      snap.med.batches = snap.batches;
    }
    if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();
    if (window.ApotekSQLite && typeof window.ApotekSQLite.discardPendingAndPrimeCache === 'function') {
      try { window.ApotekSQLite.discardPendingAndPrimeCache(state); } catch (_) {}
    } else if (window.ApotekSQLite && typeof window.ApotekSQLite.primeStateCache === 'function') {
      try { window.ApotekSQLite.primeStateCache(state); } catch (_) {}
    }
    refreshAllViews();
    showToast(`Transaksi dibatalkan (gagal simpan SQLite): ${saveFailedMsg}`, 'error');
    return { ok: false, code: 'DB_SAVE_FAILED', error: saveFailedMsg };
  }

  const pmResetEl = document.getElementById('pos-payment-method');
  if (pmResetEl && String(pmResetEl.value || '').trim().toLowerCase() === 'piutang') {
    pmResetEl.value = 'Tunai';
  }
  clearCart();
  document.getElementById('pos-customer-name').value = '';
  const custPhoneEl = document.getElementById('pos-customer-phone');
  if (custPhoneEl) custPhoneEl.value = '';
  if (typeof window.clearPosCustomerAllergyBanner === 'function') window.clearPosCustomerAllergyBanner();
  const rxToggle = document.getElementById('pos-rx-toggle');
  if (rxToggle) {
    rxToggle.checked = false;
    const docEl = document.getElementById('pos-rx-doctor');
    const patEl = document.getElementById('pos-rx-patient');
    const addrEl = document.getElementById('pos-rx-address');
    const feeEl = document.getElementById('pos-rx-fee');
    if (docEl) docEl.value = '';
    if (patEl) patEl.value = '';
    if (addrEl) addrEl.value = '';
    if (feeEl) feeEl.value = '0';
    document.getElementById('pos-rx-fields')?.classList.add('hidden');
  }
  updatePosTodayTxBadge();
  refreshAllViews();
  if (typeof renderDashboard === 'function') renderDashboard();
  if (typeof renderPosCatalog === 'function') renderPosCatalog();
  if (typeof renderCart === 'function') renderCart();
  if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
  if (typeof window.loadShiftsView === 'function') window.loadShiftsView();
  if (!suppressReceiptModal) {
    openReceiptModal(trxId);
  }
  showToast(comp.rxEnabled ? `Transaksi resep ${rxMeta.rxNo} (${trxId}) tersimpan.` : `Transaksi ${trxId} tersimpan.`);
  return { ok: true, trxId, total: comp.grandTotal, change: comp.change };
  } finally {
    _posCheckoutInFlight = false;
  }
}
