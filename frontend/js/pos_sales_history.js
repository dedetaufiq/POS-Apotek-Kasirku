// =========================================================================
// pos_sales_history.js — Modul Riwayat & Detail Transaksi Penjualan Kasir (v76)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function openPosSalesHistoryModal() {
  const modal = document.getElementById('pos-sales-history-modal');
  if (!modal) return;
  modal.classList.remove('hidden');
  renderPosSalesHistoryModal();
  setTimeout(() => {
    document.getElementById('pos-history-search')?.focus();
  }, 30);
}

function closePosSalesHistoryModal() {
  document.getElementById('pos-sales-history-modal')?.classList.add('hidden');
}

function renderPosSalesHistoryModal() {
  const tbody = document.getElementById('pos-history-tbody');
  if (!tbody) return;
  const q = String(document.getElementById('pos-history-search')?.value || '').trim().toLowerCase();
  const scope = String(document.getElementById('pos-history-scope')?.value || 'today');
  const today = getTodayISO();

  let list = [...(state?.transactions || [])];
  if (scope === 'today') {
    list = list.filter(t => String(t.date || '').slice(0, 10) === today);
  }
  if (q) {
    list = list.filter(t => {
      const idMatch = String(t.id || '').toLowerCase().includes(q);
      const custMatch = String(t.customer || '').toLowerCase().includes(q);
      const phoneMatch = String(t.customerPhone || '').toLowerCase().includes(q);
      const itemMatch = Array.isArray(t.items) && t.items.some(it => String(it.name || '').toLowerCase().includes(q));
      return idMatch || custMatch || phoneMatch || itemMatch;
    });
  }
  list = list.slice(0, 50);

  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="py-8 text-center text-xs text-slate-400">Belum ada transaksi yang sesuai.</td></tr>`;
    return;
  }

  const _isCashierHist = (typeof getActiveSessionRole === 'function' && getActiveSessionRole() === 'cashier');
  tbody.innerHTML = list.map(t => {
    const timeStr = typeof formatTxDateTime === 'function' ? formatTxDateTime(t) : (formatDateDDMMYYYY(t.date || '') || '-');
    const safeId = escapeHtml(t.id);
    const safeIdJs = escapeJsAttr(t.id);
    const stLow = String(t.status || 'Selesai').trim().toLowerCase();
    const isVoid = ['batal', 'void', 'dibatalkan', 'cancelled', 'canceled'].includes(stLow);
    const stBadge = isVoid
      ? `<div class="mt-0.5"><span class="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">Batal</span></div>`
      : ((stLow === 'belum lunas' || stLow === 'sebagian')
        ? `<div class="mt-0.5"><span class="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-700">${escapeHtml(t.status)}</span></div>`
        : '');
    return `
      <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40 ${isVoid ? 'opacity-60' : ''}">
        <td class="py-2.5 px-3 font-mono text-xs font-bold text-slate-800 dark:text-slate-100 text-center whitespace-nowrap">${safeId}${stBadge}</td>
        <td class="py-2.5 px-3 text-xs text-slate-500 tabular-nums text-center whitespace-nowrap">${escapeHtml(timeStr)}</td>
        <td class="py-2.5 px-3 font-medium text-center">${escapeHtml(t.customer || 'Umum')}${t.customerPhone ? `<div class="text-[10px] font-normal text-slate-500">${escapeHtml(t.customerPhone)}</div>` : ''}</td>
        <td class="py-2.5 px-3 text-xs text-center whitespace-nowrap"><span class="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-semibold">${escapeHtml(t.paymentMethod || 'Tunai')}</span></td>
        <td class="py-2.5 px-3 font-bold tabular-nums text-center whitespace-nowrap">${formatRupiah(t.total)}</td>
        <td class="py-2.5 px-3 whitespace-nowrap text-center">
          <div class="inline-flex items-center gap-1">
            <button type="button" onclick="openReceiptModal('${safeIdJs}')" class="px-2 py-1 rounded-lg text-[11px] font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60">Struk</button>
            <button type="button" onclick="openPosTxDetailModal('${safeIdJs}')" class="px-2 py-1 rounded-lg text-[11px] font-bold bg-sky-50 hover:bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/60">Rincian</button>
            <button type="button" ${isVoid ? 'disabled' : `onclick="openPosTxEditModal('${safeIdJs}')"`} class="px-2 py-1 rounded-lg text-[11px] font-bold ${isVoid ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-amber-50 hover:bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60'}">Edit</button>
            ${_isCashierHist ? '' : `<button type="button" onclick="confirmDeletePosTransaction('${safeIdJs}')" class="px-2 py-1 rounded-lg text-[11px] font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border border-rose-200/70 dark:border-rose-800/60">Hapus</button>`}
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function openPosTxDetailModal(trxId) {
  const trx = (state?.transactions || []).find(t => String(t.id) === String(trxId));
  if (!trx) return;
  const modal = document.getElementById('pos-tx-detail-modal');
  const subEl = document.getElementById('pos-detail-subtitle');
  const bodyEl = document.getElementById('pos-detail-body');
  if (!modal || !subEl || !bodyEl) return;

  subEl.textContent = `${trx.id} • ${formatReceiptDateTime(trx)}`;
  const itemsHtml = (trx.items || []).map(i => {
    const qty = Number(i.qty) || 0;
    const price = Number(i.sellPrice) || 0;
    return `
      <div class="flex items-center justify-between gap-2 py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-none">
        <div>
          <p class="font-bold text-slate-900 dark:text-white">${escapeHtml(i.name)}</p>
          <p class="text-[11px] text-slate-500 tabular-nums">${qty} x ${formatRupiah(price)}${i.signa && i.signa !== '-' ? ' • Signa: ' + escapeHtml(i.signa) : ''}</p>
        </div>
        <span class="font-bold tabular-nums">${formatRupiah(qty * price)}</span>
      </div>
    `;
  }).join('') || `<p class="text-slate-400">Tidak ada rincian item.</p>`;

  const rxFeeVal = Number(trx.rxFee ?? trx.prescription?.rxFee ?? 0) || 0;
  bodyEl.innerHTML = `
    <div class="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
      <div><span class="text-slate-500">Pelanggan:</span> <strong>${escapeHtml(trx.customer || 'Umum')}</strong>${trx.customerPhone ? ` <span class="text-[11px] text-slate-500">(${escapeHtml(trx.customerPhone)})</span>` : ''}</div>
      <div><span class="text-slate-500">Metode &amp; Status:</span> <strong>${escapeHtml(trx.paymentMethod || 'Tunai')}</strong> <span class="text-[10px] text-slate-500">(${escapeHtml(trx.status || 'Selesai')})</span></div>
      <div><span class="text-slate-500">Petugas:</span> <strong>${escapeHtml(trx.staffName || '-')}</strong></div>
      <div><span class="text-slate-500">Diskon:</span> <strong class="tabular-nums">${formatRupiah(trx.discount || 0)}</strong>${rxFeeVal > 0 ? ` • <span class="text-slate-500">Jasa Resep:</span> <strong class="tabular-nums">${formatRupiah(rxFeeVal)}</strong>` : ''}</div>
    </div>
    <div class="rounded-xl border border-slate-200 dark:border-slate-800 p-3">${itemsHtml}</div>
    <div class="rounded-xl bg-brand-50/70 dark:bg-brand-950/30 border border-brand-200/70 dark:border-brand-800/60 p-3 space-y-1">
      <div class="flex justify-between font-extrabold text-sm"><span>Total Transaksi</span><span class="text-brand-700 dark:text-brand-300 tabular-nums">${formatRupiah(trx.total)}</span></div>
      <div class="flex justify-between text-[11px] text-slate-600 dark:text-slate-300 tabular-nums"><span>Dibayar: ${formatRupiah(trx.cashReceived ?? trx.total)}</span><span>Kembali: ${formatRupiah(trx.change ?? 0)}</span></div>
    </div>
  `;

  const rcptBtn = document.getElementById('pos-detail-receipt-btn');
  const editBtn = document.getElementById('pos-detail-edit-btn');
  if (rcptBtn) rcptBtn.onclick = () => openReceiptModal(trx.id);
  if (editBtn) editBtn.onclick = () => {
    closePosTxDetailModal();
    openPosTxEditModal(trx.id);
  };

  modal.classList.remove('hidden');
}

function closePosTxDetailModal() {
  document.getElementById('pos-tx-detail-modal')?.classList.add('hidden');
}
