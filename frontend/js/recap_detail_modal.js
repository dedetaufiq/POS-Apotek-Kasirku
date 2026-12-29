// =========================================================================
// recap_detail_modal.js — Modul Modal Detail Rekapitulasi (v73)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function closeRecapDetailModal() {
  document.getElementById('recap-detail-modal').classList.add('hidden');
}

function openRecapDetailModal(kind, idOrDate) {
  const titleEl = document.getElementById('recap-detail-title');
  const subEl = document.getElementById('recap-detail-subtitle');
  const bodyEl = document.getElementById('recap-detail-body');

  if (kind === 'sale') {
    const trx = (state.transactions || []).find(t => String(t.id) === String(idOrDate));
    if (!trx) return;
    titleEl.textContent = `Rincian Penjualan • ${trx.id}`;
    subEl.textContent = `${formatReceiptDateTime(trx)} • Pelanggan: ${trx.customer || 'Umum'} • Metode: ${trx.paymentMethod || 'Tunai'}`;
    const rowsHtml = (trx.items || []).map((it, idx) => `
      <tr>
        <td class="py-2 px-3 text-xs text-center">${idx + 1}</td>
        <td class="py-2 px-3 font-mono text-xs text-center">${escapeHtml(it.sku || '-')}</td>
        <td class="py-2 px-3 font-semibold text-left col-med-name">${escapeHtml(it.name)}</td>
        <td class="py-2 px-3 tabular-nums text-center">${(Math.round((Number(it.qty) || 0) * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 })}${it.unitLabel ? ' ' + escapeHtml(it.unitLabel) : ''}</td>
        <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(it.sellPrice)}</td>
        <td class="py-2 px-3 tabular-nums font-bold text-center">${formatRupiah((Number(it.qty) || 0) * (Number(it.sellPrice) || 0))}</td>
      </tr>
    `).join('');

    bodyEl.innerHTML = `
      <div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500">
              <th class="py-2 px-3 text-center">No</th>
              <th class="py-2 px-3 text-center">SKU</th>
              <th class="py-2 px-3 text-left col-med-name">Obat</th>
              <th class="py-2 px-3 text-center">Qty</th>
              <th class="py-2 px-3 text-center">Harga</th>
              <th class="py-2 px-3 text-center">Subtotal</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800 text-xs">${rowsHtml}</tbody>
        </table>
      </div>
      <div class="flex flex-wrap justify-between items-center gap-2 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl text-xs">
        <span>Diskon: <strong class="tabular-nums">${formatRupiah(trx.discount || 0)}</strong> • Bayar: <strong class="tabular-nums">${formatRupiah(trx.cashReceived || trx.total || 0)}</strong> • Kembali: <strong class="tabular-nums">${formatRupiah(trx.change || 0)}</strong></span>
        <span class="text-sm font-extrabold text-brand-600 tabular-nums">Total: ${formatRupiah(trx.total || 0)}</span>
      </div>
    `;
  } else if (kind === 'receiving') {
    const rcv = (state.receivings || []).find(r => String(r.id) === String(idOrDate));
    if (!rcv) return;
    titleEl.textContent = `Rincian Penerimaan • ${rcv.id}`;
    subEl.textContent = `Tanggal: ${formatDateDDMMYYYY(rcv.date)} • Faktur: ${rcv.invoiceNo || '-'} • PBF: ${rcv.supplier || '-'}`;

    if (Array.isArray(rcv.items) && rcv.items.length) {
      const rcvSpRef = String(rcv.spId || rcv.poId || '').trim();
      const linkedSp = (rcvSpRef && rcvSpRef !== '__MANUAL__')
        ? (state.purchaseOrders || []).find(o => String(o.id) === rcvSpRef)
        : null;
      const rowsHtml = rcv.items.map((it, idx) => {
        const medRef = (state.medicines || []).find(m => String(m.id) === String(it.medicineId));
        const editMeta = typeof getReceivingItemUnitMeta === 'function'
          ? getReceivingItemUnitMeta(it, medRef)
          : null;
        const dispInfo = typeof resolveReceivingItemDisplayInfo === 'function'
          ? resolveReceivingItemDisplayInfo(it, medRef, null)
          : null;
        const unitSummary = editMeta
          ? (editMeta.isPurchaseUnit && editMeta.displayUnit.toLowerCase() !== editMeta.sellUnit.toLowerCase() && editMeta.factor > 1
              ? `${editMeta.qtyInDisplayUnit.toLocaleString('id-ID')} ${editMeta.displayUnit} (${editMeta.qtyBase.toLocaleString('id-ID')} ${editMeta.sellUnit})`
              : `${editMeta.qtyInDisplayUnit.toLocaleString('id-ID')} ${editMeta.displayUnit}`)
          : (typeof formatReceivingItemUnitSummary === 'function'
              ? formatReceivingItemUnitSummary(it, medRef, null)
              : `${Number(it.qtyReceived) || 0} ${escapeHtml(it.sellUnit || medRef?.unit || 'Strip')}`);
        const displayUnitPrice = editMeta ? editMeta.buyInDisplayUnit : (dispInfo ? dispInfo.unitPrice : (Number(it.buyPrice) || 0));
        const itemDiscPct = Math.round(Math.min(100, Math.max(0, Number(editMeta?.discountPct ?? dispInfo?.discountPct ?? it.discountPct) || 0)) * 100) / 100;
        const lineSubtotal = dispInfo ? dispInfo.subtotal : ((Number(it.qtyReceived) || 0) * (Number(it.buyPrice) || 0));
        return `
        <tr>
          <td class="py-2 px-3 text-xs text-center">${idx + 1}</td>
          <td class="py-2 px-3 font-mono text-xs text-center">${escapeHtml(it.sku || '-')}</td>
          <td class="py-2 px-3 font-semibold text-left col-med-name">${escapeHtml(it.name)}</td>
          <td class="py-2 px-3 text-xs text-center">${escapeHtml(it.batch || '-')}</td>
          <td class="py-2 px-3 text-xs tabular-nums text-center">${escapeHtml(formatDateDDMMYYYY(it.expiryDate))}</td>
          <td class="py-2 px-3 tabular-nums font-bold text-center">${escapeHtml(unitSummary)}</td>
          <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(displayUnitPrice)}</td>
          <td class="py-2 px-3 tabular-nums text-center">${itemDiscPct > 0 ? `<span class="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300">${itemDiscPct}%</span>` : '-'}</td>
          <td class="py-2 px-3 tabular-nums font-bold text-right">${formatRupiah(Math.round(lineSubtotal))}</td>
        </tr>
      `;
      }).join('');

      const photoBarHtml = `
        <div class="flex flex-wrap items-center justify-between gap-2 mb-3 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-xs">
          <div class="flex flex-wrap items-center gap-3 text-slate-600 dark:text-slate-300">
            ${String(rcv.staff || '').trim() ? `<span>👤 Petugas: <strong class="text-slate-800 dark:text-white">${escapeHtml(rcv.staff)}</strong></span>` : ''}
            <span>🧾 Arsip Foto Faktur:</span>
            ${rcv.invoicePhoto
              ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">Tersimpan di PC</span>'
              : '<span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300">Belum ada foto</span>'}
          </div>
          <button type="button" onclick="openReceivingInvoicePhotoModal('${escapeJsAttr(rcv.id)}')" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold ${rcv.invoicePhoto ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-slate-100 text-slate-700 dark:text-slate-200'} transition">
            📷 ${(() => { const _pc = (typeof parseReceivingInvoicePhotos === 'function') ? parseReceivingInvoicePhotos(rcv.invoicePhoto).length : (rcv.invoicePhoto ? 1 : 0); return _pc > 1 ? `Lihat Foto Faktur (${_pc} Hal)` : (_pc === 1 ? 'Lihat Foto Faktur' : 'Unggah Foto Faktur'); })()}
          </button>
        </div>
      `;
      bodyEl.innerHTML = `
        ${photoBarHtml}
        <div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500">
                <th class="py-2 px-3 text-center">No</th>
                <th class="py-2 px-3 text-center">SKU</th>
                <th class="py-2 px-3 text-left col-med-name">Obat</th>
                <th class="py-2 px-3 text-center">Batch</th>
                <th class="py-2 px-3 text-center">ED</th>
                <th class="py-2 px-3 text-center">Qty / Satuan Asal</th>
                <th class="py-2 px-3 text-center">Harga Beli</th>
                <th class="py-2 px-3 text-center">Diskon</th>
                <th class="py-2 px-3 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800 text-xs">${rowsHtml}</tbody>
          </table>
        </div>
      `;
    } else {
      bodyEl.innerHTML = `
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4 text-xs space-y-1.5">
          <p><strong>No. Terima:</strong> ${escapeHtml(rcv.id)}</p>
          <p><strong>No. Faktur:</strong> ${escapeHtml(rcv.invoiceNo || '-')}</p>
          <p><strong>Distributor / PBF:</strong> ${escapeHtml(rcv.supplier || '-')}</p>
          <p><strong>Petugas Penerima:</strong> ${escapeHtml(rcv.staff || '-')}</p>
          <p><strong>Total Unit:</strong> ${Number(rcv.totalQtyReceived) || 0}</p>
          <p><strong>Total Nilai Beli:</strong> ${formatRupiah(rcv.totalPurchaseValue || 0)}</p>
        </div>
      `;
    }
  } else if (kind === 'so') {
    const list = (state.stockOpnames || []).filter(s =>
      String(s.date || '') === String(idOrDate || '') ||
      formatDateDDMMYYYY(s.date) === String(idOrDate || '')
    );
    const dispDate = list[0]?.date ? formatDateDDMMYYYY(list[0].date) : formatDateDDMMYYYY(idOrDate);
    titleEl.textContent = `Rincian Stock Opname • ${dispDate}`;
    subEl.textContent = `${list.length} catatan opname pada tanggal ini`;
    const rowsHtml = list.map((s, idx) => {
      const v = Number(s.variance) || 0;
      return `
        <tr>
          <td class="py-2 px-3 text-xs text-center">${idx + 1}</td>
          <td class="py-2 px-3 font-mono text-xs text-center">${escapeHtml(s.sku || '-')}</td>
          <td class="py-2 px-3 font-semibold text-left col-med-name">${escapeHtml(s.medicineName)}</td>
          <td class="py-2 px-3 tabular-nums text-center">${Number(s.systemStock) || 0}</td>
          <td class="py-2 px-3 tabular-nums font-bold text-center">${Number(s.physicalStock) || 0}</td>
          <td class="py-2 px-3 text-center tabular-nums font-bold ${v > 0 ? 'text-emerald-600' : v < 0 ? 'text-rose-600' : ''}">${v > 0 ? '+' + v : v}</td>
          <td class="py-2 px-3 text-xs text-center">${escapeHtml(s.notes || '-')}</td>
        </tr>
      `;
    }).join('');

    bodyEl.innerHTML = `
      <div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500">
              <th class="py-2 px-3 text-center">No</th>
              <th class="py-2 px-3 text-center">SKU</th>
              <th class="py-2 px-3 text-left col-med-name">Obat</th>
              <th class="py-2 px-3 text-center">Sistem</th>
              <th class="py-2 px-3 text-center">Fisik</th>
              <th class="py-2 px-3 text-center">Selisih</th>
              <th class="py-2 px-3 text-center">Catatan</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800 text-xs">${rowsHtml}</tbody>
        </table>
      </div>
    `;
  }

  document.getElementById('recap-detail-modal').classList.remove('hidden');
}
