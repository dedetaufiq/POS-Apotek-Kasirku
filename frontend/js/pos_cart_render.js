// =========================================================================
// pos_cart_render.js — Modul Perhitungan & Render Keranjang Kasir (v76)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function togglePosPrescriptionFields() {
  const enabled = Boolean(document.getElementById('pos-rx-toggle')?.checked);
  const box = document.getElementById('pos-rx-fields');
  if (box) box.classList.toggle('hidden', !enabled);
  if (!enabled) {
    const feeInp = document.getElementById('pos-rx-fee');
    if (feeInp) feeInp.value = '0';
  }
  renderCart();
}

function updateCartItemSigna(medId, val) {
  const item = cart.find(i => String(i.id) === String(medId));
  if (item) {
    item.signa = String(val || '');
  }
}

function getNextAutoRxNumber(dateStr, trxSeq) {
  const compactDate = String(dateStr || getTodayISO()).slice(0, 10).replace(/-/g, '');
  const prefix = `RX-${compactDate}-`;
  let maxSeq = 0;
  const existingSet = new Set();
  (state.transactions || []).forEach(t => {
    const candidates = [t?.rxNo, t?.prescription?.rxNo];
    candidates.forEach(code => {
      const s = String(code || '').trim();
      if (!s) return;
      existingSet.add(s);
      if (s.startsWith(prefix)) {
        const n = parseInt(s.slice(prefix.length), 10);
        if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
      }
    });
  });
  let seqNum = Math.max(maxSeq + 1, 1);
  let candidate = `${prefix}${String(seqNum).padStart(3, '0')}`;
  while (existingSet.has(candidate)) {
    seqNum += 1;
    candidate = `${prefix}${String(seqNum).padStart(3, '0')}`;
  }
  return candidate;
}

function getCartComputation() {
  const subtotal = cart.reduce((s, i) => s + Math.round((Number(i.qty) || 0) * (Number(i.sellPrice) || 0)), 0);
  const rxEnabled = Boolean(document.getElementById('pos-rx-toggle')?.checked);
  const rxDoctor = (document.getElementById('pos-rx-doctor')?.value || '').trim();
  const rxPatient = (document.getElementById('pos-rx-patient')?.value || '').trim();
  const rxAddress = (document.getElementById('pos-rx-address')?.value || '').trim();
  const rxFeeEl = document.getElementById('pos-rx-fee');
  const rawRxFeeNum = Number(rxFeeEl?.value);
  if (rxFeeEl && Number.isFinite(rawRxFeeNum) && rawRxFeeNum < 0) rxFeeEl.value = '0';
  const rxFee = rxEnabled ? Math.round(Math.max(0, Number.isFinite(rawRxFeeNum) ? rawRxFeeNum : 0)) : 0;
  const discEl = document.getElementById('pos-discount-input');
  const rawDiscNum = Number(discEl?.value);
  if (discEl && Number.isFinite(rawDiscNum) && rawDiscNum < 0) discEl.value = '0';
  const rawDiscount = Math.round(Math.max(0, Number.isFinite(rawDiscNum) ? rawDiscNum : 0));
  const discount = Math.min(rawDiscount, subtotal + rxFee);
  const grandTotal = Math.max(0, subtotal + rxFee - discount);
  const paymentMethod = document.getElementById('pos-payment-method')?.value || 'Tunai';
  const isPiutang = String(paymentMethod || '').trim().toLowerCase() === 'piutang';
  const isTunai = String(paymentMethod || '').trim().toLowerCase() === 'tunai';
  const cashEl = document.getElementById('pos-cash-input');
  const rawCashNum = Number(cashEl?.value);
  if (cashEl && Number.isFinite(rawCashNum) && rawCashNum < 0) cashEl.value = '0';
  const rawCashInput = Math.round(Math.max(0, Number.isFinite(rawCashNum) ? rawCashNum : 0));
  let cashReceived = rawCashInput;
  if (isPiutang) {
    cashReceived = Math.min(grandTotal, rawCashInput);
  } else if (!isTunai) {
    cashReceived = grandTotal;
  }
  const shortfall = (isTunai && cart.length > 0 && cashReceived < grandTotal) ? (grandTotal - cashReceived) : 0;
  const change = (isPiutang || shortfall > 0) ? 0 : Math.max(0, cashReceived - grandTotal);
  const remainingPiutang = isPiutang ? Math.max(0, grandTotal - cashReceived) : 0;
  const rawCustomer = (document.getElementById('pos-customer-name').value || '').trim();
  const customerPhone = (document.getElementById('pos-customer-phone')?.value || '').trim();
  const customer = rawCustomer || (rxEnabled && rxPatient ? rxPatient : 'Umum');
  return {
    subtotal,
    rxEnabled,
    rxDoctor,
    rxPatient: rxPatient || customer,
    rxAddress,
    rxFee,
    discount,
    grandTotal,
    paymentMethod,
    isPiutang,
    isTunai,
    shortfall,
    rawCashInput,
    cashReceived,
    change,
    remainingPiutang,
    customer,
    customerPhone
  };
}

function onPosPaymentMethodChange() {
  const pmEl = document.getElementById('pos-payment-method');
  const cashInp = document.getElementById('pos-cash-input');
  const isPiutang = String(pmEl?.value || '').trim().toLowerCase() === 'piutang';
  if (isPiutang && cashInp) {
    // Otomatis reset ke 0 agar sisa nominal tunai/Uang Pas tidak terbawa menjadi bayar lunas saat pilih Piutang
    cashInp.value = '0';
  }
  renderCart();
}
window.onPosPaymentMethodChange = onPosPaymentMethodChange;

window.syncCartPricesWithMedicines = syncCartPricesWithMedicines;
function syncCartPricesWithMedicines() {
  if (!Array.isArray(cart) || !cart.length || !Array.isArray(state?.medicines)) return;
  const medMap = new Map(state.medicines.map(m => [String(m.id), m]));
  cart.forEach(item => {
    if (!item || item.isServiceFee) return;
    const med = medMap.get(String(item.id));
    if (!med) return;
    const baseSell = Math.max(0, Number(med.sellPrice) || 0);
    const baseBuy = Math.max(0, Number(med.buyPrice) || 0);
    const factor = typeof getMedUnitFactor === 'function' ? Math.max(1, getMedUnitFactor(med)) : 1;
    const isPurch = item.unitMode === 'purchase' && factor > 1;
    item.sellPrice = isPurch ? (baseSell * factor) : baseSell;
    item.buyPrice = isPurch ? (baseBuy * factor) : baseBuy;
  });
}

function renderCart() {
  syncCartPricesWithMedicines();
  const totalQty = Math.round(cart.reduce((s, i) => s + (Number(i.qty) || 0), 0) * 10) / 10;
  document.getElementById('nav-cart-badge').textContent = totalQty.toLocaleString('id-ID', { maximumFractionDigits: 1 });

  const listEl = document.getElementById('pos-cart-list');
  if (!cart.length) {
    listEl.innerHTML = `<div class="py-6 text-center text-xs text-slate-400">Keranjang kosong.</div>`;
  } else {
    listEl.innerHTML = cart.map(item => {
      const lineTotal = (Number(item.qty) || 0) * (Number(item.sellPrice) || 0);
      const rxActive = Boolean(document.getElementById('pos-rx-toggle')?.checked);
      const signaInputHtml = rxActive ? `
        <div class="mt-2">
          <input type="text" value="${escapeHtml(item.signa || '')}" oninput="updateCartItemSigna('${escapeJsAttr(item.id)}', this.value)"
            placeholder="Signa / aturan pakai obat ini (mis. 3x1 tab sesudah makan)..."
            class="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 text-[11px] focus:outline-none focus:ring-2 focus:ring-brand-500" />
        </div>
      ` : (item.signa ? `<p class="text-[11px] text-brand-700 dark:text-brand-300 mt-0.5">Signa: ${escapeHtml(item.signa)}</p>` : '');
      return `
        <div class="rounded-xl border border-slate-200 dark:border-slate-800 p-2.5 space-y-1">
          <div class="flex items-center justify-between gap-2">
            <div class="min-w-0 flex-1">
              <p class="text-xs font-bold text-slate-900 dark:text-white truncate">${escapeHtml(item.name)}</p>
              <p class="text-[11px] text-slate-500 tabular-nums">${formatRupiah(item.sellPrice)} / ${escapeHtml(item.unitLabel || getMedSellUnitName(state.medicines.find(m => String(m.id) === String(item.id))))} × ${Number(item.qty || 0).toLocaleString('id-ID', { maximumFractionDigits: 1 })} = <span class="font-semibold">${formatRupiah(Math.round(lineTotal))}</span></p>
              ${(() => {
                const medObj = state.medicines.find(m => String(m.id) === String(item.id));
                return medObj ? getMedFefoBadgeHtml(medObj) : '';
              })()}
            </div>
            <div class="flex items-center gap-1 shrink-0">
              ${(() => {
                const medObj = state.medicines.find(m => String(m.id) === String(item.id));
                const fac = getMedUnitFactor(medObj);
                if (!medObj || fac <= 1) return `<span class="text-[11px] font-semibold text-slate-500 px-1">${escapeHtml(item.unitLabel || medObj?.unit || 'Strip')}</span>`;
                const pUnit = escapeHtml(getMedPurchaseUnitName(medObj));
                const sUnit = escapeHtml(getMedSellUnitName(medObj));
                const curMode = item.unitMode === 'purchase' ? 'purchase' : 'sell';
                return `<select onchange="setCartItemUnitMode('${escapeJsAttr(item.id)}', this.value)" class="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-1 text-[11px] font-semibold">
                  <option value="sell" ${curMode === 'sell' ? 'selected' : ''}>${sUnit} (1x)</option>
                  <option value="purchase" ${curMode === 'purchase' ? 'selected' : ''}>${pUnit} (${fac} ${sUnit})</option>
                </select>`;
              })()}
              <button type="button" onclick="adjustCartItemQty('${escapeJsAttr(item.id)}', -1)" title="Kurangi qty" class="w-6 h-7 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold leading-none">−</button>
              <input type="number" min="${item.unitMode === 'purchase' ? '1' : '0.1'}" step="${item.unitMode === 'purchase' ? '1' : '0.1'}" value="${item.qty}" onchange="updateCartQtyDirect('${escapeJsAttr(item.id)}', this.value)"
                class="w-12 text-center rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1 py-1 text-xs font-bold tabular-nums" />
              <button type="button" onclick="adjustCartItemQty('${escapeJsAttr(item.id)}', 1)" title="Tambah qty" class="w-6 h-7 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold leading-none">+</button>
              ${iconActionBtn('Hapus', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus Item', 'Hapus ${escapeJsAttr(item.name)} dari keranjang?', () => removeCartItem('${escapeJsAttr(item.id)}'), 'danger')`, ICON_DELETE)}
            </div>
          </div>
          ${signaInputHtml}
        </div>
      `;
    }).join('');
  }

  const comp = getCartComputation();
  document.getElementById('pos-subtotal').textContent = formatRupiah(comp.subtotal);
  document.getElementById('pos-grand-total').textContent = formatRupiah(comp.grandTotal);
  const cashLbl = document.getElementById('pos-cash-label');
  const chgLbl = document.getElementById('pos-change-label');
  const chgEl = document.getElementById('pos-change');
  const quickRow = document.getElementById('pos-quick-cash-row');
  const checkoutBtn = document.getElementById('pos-checkout-btn');
  const cashInpEl = document.getElementById('pos-cash-input');
  if (cashLbl) {
    cashLbl.textContent = comp.isPiutang ? 'DP / Bayar (Opsional)' : (comp.isTunai ? 'Bayar' : 'Nominal Non-Tunai (Otomatis)');
  }
  if (cashInpEl) {
    const isNonCashAuto = !comp.isTunai && !comp.isPiutang;
    cashInpEl.disabled = isNonCashAuto;
    cashInpEl.classList.toggle('opacity-60', isNonCashAuto);
    if (isNonCashAuto) cashInpEl.value = String(comp.grandTotal);
  }
  if (chgLbl) {
    chgLbl.textContent = comp.isPiutang ? 'Sisa Piutang' : (comp.shortfall > 0 ? 'Kurang Bayar' : 'Kembali');
  }
  if (quickRow) quickRow.classList.toggle('hidden', !comp.isTunai);
  if (chgEl) {
    const isWarn = Boolean((comp.isPiutang && comp.remainingPiutang > 0) || comp.shortfall > 0);
    chgEl.textContent = comp.isPiutang
      ? formatRupiah(comp.remainingPiutang)
      : (comp.shortfall > 0 ? `Kurang ${formatRupiah(comp.shortfall)}` : formatRupiah(comp.change));
    chgEl.classList.toggle('text-rose-600', isWarn);
    chgEl.classList.toggle('dark:text-rose-400', isWarn);
  }
  if (checkoutBtn) {
    checkoutBtn.innerHTML = comp.isPiutang
      ? 'Simpan Piutang <span class="text-[11px] font-mono opacity-80 ml-1">[Enter]</span>'
      : 'Bayar <span class="text-[11px] font-mono opacity-80 ml-1">[Enter]</span>';
  }
  if (typeof window.syncActiveMultiCartSlot === 'function') {
    window.syncActiveMultiCartSlot();
  }
}
