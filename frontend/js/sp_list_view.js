// =========================================================================
// sp_list_view.js — Modul Daftar, Filter, Duplikat & Detail Surat Pesanan (v217)
// =========================================================================

function _fmtSpQty1(v) {
  const r = Math.round(Math.max(0, Number(v) || 0) * 10) / 10;
  return r.toLocaleString('id-ID', { maximumFractionDigits: 1 });
}

function resetSpListDateFilter() {
  ['sp-list-search', 'sp-list-status-filter', 'sp-list-type-filter', 'sp-list-date-from', 'sp-list-date-to'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  if (window.__spListPager) window.__spListPager.page = 1;
  renderPurchaseOrdersView();
}

function duplicateSpToDraft(spId) {
  const idKey = String(spId || '').trim();
  const sp = (state.purchaseOrders || []).find(o => String(o.id) === idKey);
  if (!sp) return;
  const doDup = () => {
    const typeSel = document.getElementById('sp-type-select');
    if (typeSel) typeSel.value = sp.spType || 'SP Reguler';
    populatePbfDatalist();
    const supSel = document.getElementById('sp-supplier-select');
    if (supSel && sp.supplier) {
      const supVal = String(sp.supplier).trim();
      if (!Array.from(supSel.options).some(o => String(o.value).trim().toLowerCase() === supVal.toLowerCase())) {
        const opt = document.createElement('option');
        opt.value = supVal;
        opt.textContent = supVal;
        supSel.appendChild(opt);
      }
      const matchOpt = Array.from(supSel.options).find(o => String(o.value).trim().toLowerCase() === supVal.toLowerCase());
      supSel.value = matchOpt ? matchOpt.value : supVal;
      populatePbfDatalist();
    }
    const notesEl = document.getElementById('sp-notes-input');
    if (notesEl) notesEl.value = sp.notes || '';
    spDraftItems = (Array.isArray(sp.items) ? sp.items : []).map(it => ({
      ...it,
      qtyOrdered: Math.max(1, parseInt(it.qtyOrdered, 10) || 1),
      qtyReceived: 0
    }));
    renderPurchaseOrdersView();
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
    showToast(`Item dari ${sp.id} (${spDraftItems.length} item) disalin ke Draf SP.`, 'success');
  };
  if (Array.isArray(spDraftItems) && spDraftItems.length > 0) {
    requestConfirmAction(
      'Timpa Draf SP Saat Ini?',
      `Draf SP saat ini berisi ${spDraftItems.length} item. Ganti draf dengan salinan dari ${sp.id}?`,
      doDup,
      'warning'
    );
  } else {
    doDup();
  }
}
window.duplicateSpToDraft = duplicateSpToDraft;

function renderPurchaseOrdersView() {
  const dateInp = document.getElementById('sp-date-input');
  if (dateInp && !dateInp.value) dateInp.value = getTodayISO();
  if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('sp-date-input');

  updateSpNumberPreview();
  populatePbfDatalist();
  renderSpMedicineOptions();

  renderSpDraftTableOnly();

  const totalUnits = spDraftItems.reduce((s, i) => s + (Number(i.qtyOrdered) || 0), 0);
  const draftTotEl = document.getElementById('sp-draft-total');
  if (draftTotEl) draftTotEl.textContent = `${spDraftItems.length} item • ${_fmtSpQty1(totalUnits)} unit`;
  const clearDraftBtn = document.getElementById('sp-clear-draft-btn');
  if (clearDraftBtn) clearDraftBtn.classList.toggle('hidden', spDraftItems.length === 0);

  const q = String(document.getElementById('sp-list-search')?.value || '').toLowerCase().trim();
  const statusFilter = document.getElementById('sp-list-status-filter')?.value || '';
  const typeFilter = document.getElementById('sp-list-type-filter')?.value || '';
  const spDateFrom = String(document.getElementById('sp-list-date-from')?.value || '').trim().slice(0, 10);
  const spDateTo = String(document.getElementById('sp-list-date-to')?.value || '').trim().slice(0, 10);
  if (spDateFrom && spDateTo && spDateFrom > spDateTo && typeof showToast === 'function') {
    showToast('Tanggal "Dari" lebih besar dari tanggal "Sampai".', 'error');
  }

  const rawFilteredOrders = (state.purchaseOrders || []).filter(sp => {
    if (typeFilter && (sp.spType || 'SP Reguler') !== typeFilter) return false;
    if (statusFilter && String(sp.status || '') !== statusFilter) return false;
    if (spDateFrom || spDateTo) {
      const d = String(sp?.date || '').trim().slice(0, 10);
      if (!d) return false;
      if (spDateFrom && d < spDateFrom) return false;
      if (spDateTo && d > spDateTo) return false;
    }
    if (q) {
      const matchHdr =
        String(sp.id || '').toLowerCase().includes(q) ||
        String(sp.supplier || '').toLowerCase().includes(q) ||
        String(sp.spType || '').toLowerCase().includes(q) ||
        String(sp.notes || '').toLowerCase().includes(q);
      const matchItem = Array.isArray(sp.items) && sp.items.some(it =>
        String(it?.name || '').toLowerCase().includes(q) ||
        String(it?.sku || '').toLowerCase().includes(q)
      );
      if (!matchHdr && !matchItem) return false;
    }
    return true;
  });
  const sortedOrders = (typeof sortLatestFirst === 'function')
    ? sortLatestFirst(rawFilteredOrders)
    : [...rawFilteredOrders].reverse();
  const spFilterKey = `${q}|${statusFilter}|${typeFilter}|${spDateFrom}|${spDateTo}|${sortedOrders.length}`;
  const spPagerState = window.__spListPager || (window.__spListPager = { page: 1, pageSize: 20, lastFilter: '' });
  if (spPagerState.lastFilter !== spFilterKey) {
    spPagerState.lastFilter = spFilterKey;
    spPagerState.page = 1;
  }
  const totalSp = sortedOrders.length;
  const totalSpPages = Math.max(1, Math.ceil(totalSp / spPagerState.pageSize));
  if (spPagerState.page > totalSpPages) spPagerState.page = totalSpPages;
  if (spPagerState.page < 1) spPagerState.page = 1;
  const startSpIdx = (spPagerState.page - 1) * spPagerState.pageSize;
  const pageOrders = sortedOrders.slice(startSpIdx, startSpIdx + spPagerState.pageSize);

  const ICON_DUPLICATE = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"/></svg>`;

  const listTbody = document.getElementById('sp-list-tbody');
  if (!totalSp) {
    listTbody.innerHTML = `<tr><td colspan="7" class="py-6 text-center text-xs text-slate-400">Belum ada SP sesuai filter.</td></tr>`;
  } else {
    listTbody.innerHTML = pageOrders.map(sp => {
      const ordered = (sp.items || []).reduce((s, i) => s + (Number(i.qtyOrdered) || 0), 0);
      const received = (sp.items || []).reduce((s, i) => s + (Number(i.qtyReceived) || 0), 0);
      const statusClass = sp.status === 'Selesai Diterima'
        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
        : sp.status === 'Diterima Sebagian'
          ? 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
          : sp.status === 'Dibatalkan'
            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
            : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300';
      const safeIdJs = escapeJsAttr(sp.id);

      return `
        <tr>
          <td class="py-2 pr-2 font-mono text-xs font-bold text-center">${escapeHtml(sp.id)}</td>
          <td class="py-2 px-2 text-xs font-semibold text-center">${escapeHtml(sp.spType || 'SP Reguler')}</td>
          <td class="py-2 px-2 text-xs tabular-nums text-center">${escapeHtml(formatDateDDMMYYYY(sp.date))}</td>
          <td class="py-2 px-2 font-semibold text-center">${escapeHtml(sp.supplier)}</td>
          <td class="py-2 px-2 tabular-nums text-xs font-semibold text-center">${_fmtSpQty1(received)}/${_fmtSpQty1(ordered)}</td>
          <td class="py-2 px-2 text-center"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${statusClass}">${escapeHtml(sp.status)}</span></td>
          <td class="py-2 pl-2 whitespace-nowrap space-x-1 text-center">
            ${iconActionBtn('Rincian', 'text-sky-600', `openSpDetailModal('${safeIdJs}')`, ICON_DETAIL)}
            ${iconActionBtn('Duplikat ke Draf SP', 'text-teal-600', `duplicateSpToDraft('${safeIdJs}')`, ICON_DUPLICATE)}
            ${iconActionBtn('Edit', 'text-amber-600', `requestConfirmAction('Konfirmasi Edit SP', 'Ubah data Surat Pesanan ${safeIdJs}?', () => openEditSpModal('${safeIdJs}'), 'warning')`, ICON_EDIT)}
            ${iconActionBtn('Cetak / PDF SP', 'text-indigo-600', `printSavedSpPdf('${safeIdJs}')`, ICON_DOCX)}
            ${sp.status !== 'Selesai Diterima' && sp.status !== 'Dibatalkan' ? iconActionBtn('Terima', 'text-emerald-600', `jumpToReceivingSp('${safeIdJs}')`, ICON_RECEIVE) : ''}
            ${iconActionBtn('Hapus', 'text-rose-600', `confirmOrBlockDeletePurchaseOrder('${safeIdJs}')`, ICON_DELETE)}
          </td>
        </tr>
      `;
    }).join('');
  }

  if (listTbody) {
    const tbl = listTbody.closest('table');
    const anchor = (tbl && tbl.parentElement) ? tbl.parentElement : listTbody.parentElement;
    if (anchor) {
      let pagerEl = document.getElementById('sp-list-pager');
      if (!pagerEl) {
        pagerEl = document.createElement('div');
        pagerEl.id = 'sp-list-pager';
        pagerEl.className = 'w-full flex flex-wrap items-center justify-between gap-2 pt-3 mt-2 border-t border-slate-200/70 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300';
        anchor.insertAdjacentElement('afterend', pagerEl);
      }
      if (!totalSp) {
        pagerEl.innerHTML = '';
      } else {
        const fromNum = startSpIdx + 1;
        const toNum = Math.min(totalSp, startSpIdx + pageOrders.length);
        pagerEl.innerHTML = `
          <div class="flex items-center gap-2">
            <span>Menampilkan <b>${fromNum.toLocaleString('id-ID')}–${toNum.toLocaleString('id-ID')}</b> dari <b>${totalSp.toLocaleString('id-ID')}</b> SP</span>
            <select id="sp-list-page-size" class="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-semibold">
              ${[10, 20, 50, 100].map(sz => `<option value="${sz}" ${sz === spPagerState.pageSize ? 'selected' : ''}>${sz} / hal</option>`).join('')}
            </select>
          </div>
          <div class="flex items-center gap-1.5">
            <button type="button" data-sp-nav="first" ${spPagerState.page <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">« Awal</button>
            <button type="button" data-sp-nav="prev" ${spPagerState.page <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">‹ Sebelumnya</button>
            <span class="px-2 font-bold tabular-nums">Hal ${spPagerState.page.toLocaleString('id-ID')} / ${totalSpPages.toLocaleString('id-ID')}</span>
            <button type="button" data-sp-nav="next" ${spPagerState.page >= totalSpPages ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">Berikutnya ›</button>
            <button type="button" data-sp-nav="last" ${spPagerState.page >= totalSpPages ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">Akhir »</button>
          </div>
        `;
        const selSize = pagerEl.querySelector('#sp-list-page-size');
        if (selSize) {
          selSize.onchange = () => {
            spPagerState.pageSize = Number(selSize.value) || 20;
            spPagerState.page = 1;
            renderPurchaseOrdersView();
          };
        }
        pagerEl.querySelectorAll('[data-sp-nav]').forEach(btn => {
          btn.onclick = () => {
            const act = btn.getAttribute('data-sp-nav');
            if (act === 'first') spPagerState.page = 1;
            if (act === 'prev') spPagerState.page = Math.max(1, spPagerState.page - 1);
            if (act === 'next') spPagerState.page = Math.min(totalSpPages, spPagerState.page + 1);
            if (act === 'last') spPagerState.page = totalSpPages;
            renderPurchaseOrdersView();
          };
        });
      }
    }
  }
}

function openSpDetailModal(spId) {
  const idKey = String(spId || '').trim();
  const sp = (state.purchaseOrders || []).find(o => String(o.id) === idKey);
  if (!sp) return;
  const needActive = typeof isSpTypeRequiresActiveIngredient === 'function' && isSpTypeRequiresActiveIngredient(sp.spType || 'SP Reguler');

  const rowsHtml = (sp.items || []).map((it, idx) => `
    <tr>
      <td class="py-2 px-3 text-xs text-center">${idx + 1}</td>
      <td class="py-2 px-3 font-mono text-xs text-center">${escapeHtml(it.sku || '-')}</td>
      <td class="py-2 px-3 font-semibold text-left col-med-name">${escapeHtml(it.name || '-')}</td>
      ${needActive ? `<td class="py-2 px-3 text-xs text-center">${escapeHtml(it.activeIngredient || '-')}</td><td class="py-2 px-3 text-xs text-center">${escapeHtml(it.dosageForm || '-')}</td>` : ''}
      <td class="py-2 px-3 text-xs text-center">${escapeHtml(it.unit || 'Strip')}</td>
      <td class="py-2 px-3 font-bold tabular-nums text-center">${_fmtSpQty1(it.qtyOrdered)}</td>
      <td class="py-2 px-3 tabular-nums text-center">${_fmtSpQty1(it.qtyReceived)}</td>
    </tr>
  `).join('');

  document.getElementById('recap-detail-title').textContent = `Rincian Surat Pesanan • ${sp.id}`;
  document.getElementById('recap-detail-subtitle').textContent = `${sp.spType || 'SP Reguler'} • PBF: ${sp.supplier} • Tanggal: ${formatDateDDMMYYYY(sp.date)} • Status: ${sp.status || '-'}`;
  document.getElementById('recap-detail-body').innerHTML = `
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl">
      <div><span class="text-slate-500">Apoteker:</span> <strong>${escapeHtml(sp.apotekerName || state.settings.apotekerName || '-')}</strong></div>
      <div><span class="text-slate-500">SIA:</span> <strong class="font-mono">${escapeHtml(sp.siaNumber || state.settings.siaNumber || '-')}</strong></div>
      <div><span class="text-slate-500">SIPA:</span> <strong class="font-mono">${escapeHtml(sp.sipaNumber || state.settings.sipaNumber || '-')}</strong></div>
      ${String(sp.notes || '').trim() ? `<div class="sm:col-span-3 pt-1 border-t border-slate-200/70 dark:border-slate-700"><span class="text-slate-500">Catatan:</span> ${escapeHtml(sp.notes)}</div>` : ''}
    </div>
    <div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
      <table class="w-full text-left border-collapse">
        <thead>
          <tr class="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500">
            <th class="py-2 px-3 text-center">No</th>
            <th class="py-2 px-3 text-center">SKU</th>
            <th class="py-2 px-3 text-left col-med-name">Obat</th>
            ${needActive ? `<th class="py-2 px-3 text-center">Zat Aktif &amp; Kekuatan</th><th class="py-2 px-3 text-center">Bentuk Sediaan</th>` : ''}
            <th class="py-2 px-3 text-center">Satuan</th>
            <th class="py-2 px-3 text-center">Qty Pesan</th>
            <th class="py-2 px-3 text-center">Diterima</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 dark:divide-slate-800 text-xs">${rowsHtml}</tbody>
      </table>
    </div>
    <div class="flex justify-end gap-2 pt-2">
      <button type="button" onclick="duplicateSpToDraft('${escapeJsAttr(sp.id)}'); closeRecapDetailModal();" class="px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200">
        Duplikat ke Draf SP
      </button>
      <button type="button" onclick="printSavedSpPdf('${escapeJsAttr(sp.id)}')" class="px-3.5 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white">
        Cetak / Simpan PDF SP
      </button>
    </div>
  `;
  document.getElementById('recap-detail-modal').classList.remove('hidden');
}
