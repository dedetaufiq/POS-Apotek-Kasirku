// =========================================================================
// pos_receipt_modal.js — Modul Modal Struk Penjualan & Badge Hari Ini (v76)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function openReceiptModal(trxId, fallbackTrx) {
  let trx = null;
  if (trxId && typeof trxId === 'object') {
    trx = trxId;
  } else {
    const idStr = String(trxId || '');
    trx = (Array.isArray(state.transactions) ? state.transactions.find(t => String(t.id) === idStr) : null) || fallbackTrx || null;
  }
  if (!trx) return false;

  const itemsArr = Array.isArray(trx.items) ? trx.items : [];
  const itemsSub = itemsArr.reduce((acc, i) => {
    const iq = Number(i.qty) || 0;
    const ip = Number(i.sellPrice) || 0;
    const isub = (Number.isFinite(Number(i.subtotal)) && Number(i.subtotal) > 0) ? Number(i.subtotal) : (iq * ip);
    return acc + isub;
  }, 0);
  const subtotalVal = (Number.isFinite(Number(trx.subtotal)) && Number(trx.subtotal) > 0) ? Number(trx.subtotal) : itemsSub;
  const rxObj = (trx.prescription && typeof trx.prescription === 'object') ? trx.prescription : null;
  const isRx = Boolean(rxObj && rxObj.isPrescription);
  const rxFeeVal = Number(trx.rxFee ?? rxObj?.rxFee ?? 0) || 0;
  const discountVal = Number(trx.discount) || 0;
  const totalVal = Number(trx.total) || Math.max(0, subtotalVal + rxFeeVal - discountVal);
  const cashVal = Number(trx.cashReceived ?? trx.cashPaid ?? totalVal) || 0;
  const changeVal = Number(trx.change ?? trx.changeAmount ?? Math.max(0, cashVal - totalVal)) || 0;

  const itemsRows = itemsArr.map(i => {
    const iq = Math.round((Number(i.qty) || 0) * 10) / 10;
    const iqTxt = iq.toLocaleString('id-ID', { maximumFractionDigits: 1 });
    const ip = Number(i.sellPrice) || 0;
    const isub = (Number.isFinite(Number(i.subtotal)) && Number(i.subtotal) > 0) ? Number(i.subtotal) : Math.round(iq * ip);
    const sigTxt = String(i.signa || '').trim();
    return `
    <div class="flex justify-between gap-2">
      <div>
        <p class="font-semibold">${escapeHtml(i.name || '-')}</p>
        <p class="text-[11px] text-slate-500 tabular-nums">${iqTxt} x ${formatRupiah(ip)}</p>
        ${sigTxt && sigTxt !== '-' ? `<p class="text-[11px] text-brand-700 dark:text-brand-300 font-medium">Signa: ${escapeHtml(sigTxt)}</p>` : ''}
      </div>
      <span class="font-semibold tabular-nums whitespace-nowrap">${formatRupiah(isub)}</span>
    </div>
  `;
  }).join('');

  const sObj = state?.settings || {};
  const addrRaw = String(sObj.storeAddress || '').trim();
  const cityRaw = String(sObj.storeCity || '').trim();
  const addrLine = (addrRaw && cityRaw && !addrRaw.toLowerCase().includes(cityRaw.toLowerCase()))
    ? `${addrRaw}, ${cityRaw}`
    : (addrRaw || cityRaw);
  const legalParts = [];
  if (sObj.siaNumber && String(sObj.siaNumber).trim() && String(sObj.siaNumber).trim() !== '-') {
    legalParts.push(`SIA: ${String(sObj.siaNumber).trim()}`);
  }
  if (sObj.sipaNumber && String(sObj.sipaNumber).trim() && String(sObj.sipaNumber).trim() !== '-') {
    legalParts.push(`SIPA: ${String(sObj.sipaNumber).trim()}`);
  }
  const legalLine = legalParts.join(' • ');

  const rcptLogo = (sObj.customLogo && String(sObj.customLogo).startsWith('data:image/'))
    ? `<img src="${escapeHtml(sObj.customLogo)}" alt="Logo" class="w-10 h-10 object-contain mx-auto mb-1.5 rounded-lg" />`
    : '';
  document.getElementById('receipt-content').innerHTML = `
    <div class="text-center border-b border-dashed border-slate-300 dark:border-slate-700 pb-2.5">
      ${rcptLogo}
      <p class="text-sm font-extrabold uppercase">${escapeHtml(sObj.storeName || 'POS Apotek Kasirku')}</p>
      ${addrLine ? `<p class="text-[11px] text-slate-500">${escapeHtml(addrLine)}</p>` : ''}
      ${legalLine ? `<p class="text-[10px] text-slate-500 mt-0.5">${escapeHtml(legalLine)}</p>` : ''}
    </div>
    <div class="space-y-1 text-[11px] border-b border-dashed border-slate-300 dark:border-slate-700 pb-2">
      <div class="flex justify-between gap-2"><span>No. Struk:</span><span class="font-mono font-semibold text-right">${escapeHtml(trx.id)}</span></div>
      <div class="flex justify-between gap-2"><span>Tanggal & Jam:</span><span class="tabular-nums font-medium text-right">${escapeHtml(formatReceiptDateTime(trx))}</span></div>
      <div class="flex justify-between gap-2"><span>Pelanggan:</span><span class="text-right">${escapeHtml(trx.customer || 'Umum')}</span></div>
      ${trx.customerPhone ? `<div class="flex justify-between gap-2"><span>No. HP/WA:</span><span class="text-right">${escapeHtml(trx.customerPhone)}</span></div>` : ''}
      <div class="flex justify-between gap-2"><span>Petugas:</span><span class="text-right">${escapeHtml(trx.staffName || trx.cashier || sObj.apotekerName || '-')}</span></div>
      ${isRx ? `
        <div class="flex justify-between gap-2"><span>No. Resep:</span><span class="font-mono font-semibold text-right">${escapeHtml(rxObj.rxNo || '-')}</span></div>
        <div class="flex justify-between gap-2"><span>Dokter:</span><span class="text-right">${escapeHtml(rxObj.doctorName || rxObj.doctor || '-')}</span></div>
        <div class="flex justify-between gap-2"><span>Pasien:</span><span class="text-right">${escapeHtml(rxObj.patientName || trx.customer || '-')}</span></div>
        ${rxObj.patientAddress && rxObj.patientAddress !== '-' ? `<div class="flex justify-between gap-2"><span>Alamat Pasien:</span><span class="text-right">${escapeHtml(rxObj.patientAddress)}</span></div>` : ''}
      ` : ''}
      <div class="flex justify-between gap-2"><span>Metode:</span><span class="text-right">${escapeHtml(trx.paymentMethod || 'Tunai')}</span></div>
    </div>
    <div class="space-y-2 border-b border-dashed border-slate-300 dark:border-slate-700 pb-2">${itemsRows}</div>
    <div class="space-y-1 text-xs">
      <div class="flex justify-between"><span>Subtotal</span><span class="tabular-nums">${formatRupiah(subtotalVal)}</span></div>
      ${rxFeeVal > 0 ? `<div class="flex justify-between"><span>Jasa Resep</span><span class="tabular-nums">${formatRupiah(rxFeeVal)}</span></div>` : ''}
      <div class="flex justify-between"><span>Diskon</span><span class="tabular-nums">${formatRupiah(discountVal)}</span></div>
      <div class="flex justify-between font-bold text-sm"><span>Total</span><span class="tabular-nums">${formatRupiah(totalVal)}</span></div>
      ${String(trx.paymentMethod || '').trim().toLowerCase() === 'piutang'
        ? `<div class="flex justify-between"><span>DP / Bayar</span><span class="tabular-nums">${formatRupiah(cashVal)}</span></div>
           <div class="flex justify-between font-semibold text-rose-600 dark:text-rose-400"><span>Sisa Piutang</span><span class="tabular-nums">${formatRupiah(Math.max(0, totalVal - cashVal))}</span></div>`
        : `<div class="flex justify-between"><span>Bayar</span><span class="tabular-nums">${formatRupiah(cashVal)}</span></div>
           <div class="flex justify-between"><span>Kembali</span><span class="tabular-nums">${formatRupiah(changeVal)}</span></div>`}
    </div>
    <p class="text-center text-[11px] text-slate-500 pt-2 border-t border-dashed border-slate-300 dark:border-slate-700">${escapeHtml(sObj.receiptFooter || '')}</p>
  `;

  const presetSel = document.getElementById('receipt-paper-preset');
  if (presetSel) {
    const savedSize = sObj.receiptPaperSize || '80mm';
    presetSel.value = ['standard', '58mm', '80mm'].includes(savedSize) ? savedSize : '80mm';
  }
  const etiketBtn = document.getElementById('receipt-etiket-btn');
  if (etiketBtn) {
    const showEtiket = isRx && typeof window.printTransactionEtiket === 'function';
    etiketBtn.classList.toggle('hidden', !showEtiket);
    etiketBtn.onclick = showEtiket ? () => window.printTransactionEtiket(trx.id) : null;
  }
  document.getElementById('receipt-modal').classList.remove('hidden');
  setTimeout(() => {
    const closeBtn = document.getElementById('receipt-close-btn');
    if (closeBtn && typeof closeBtn.focus === 'function') closeBtn.focus();
  }, 15);
  return true;
}

function updatePosTodayTxBadge() {
  const el = document.getElementById('pos-today-tx-badge');
  if (!el) return;
  const today = getTodayISO();
  const count = (state?.transactions || []).filter(t => {
    if (!t) return false;
    const st = String(t.status || '').trim().toLowerCase();
    if (['batal', 'void', 'dibatalkan', 'cancelled', 'canceled'].includes(st)) return false;
    return String(t.date || '').slice(0, 10) === today;
  }).length;
  el.textContent = `${count} trx hari ini`;
}
