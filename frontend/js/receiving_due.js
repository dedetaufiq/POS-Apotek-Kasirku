// =========================================================================
// receiving_due.js — Modul Jatuh Tempo & Pembayaran Penerimaan (v74)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function resolveReceivingItemDisplayInfo(it, medRef = null, spItemRef = null) {
  const baseQty = Math.max(0, Number(it?.qtyReceived) || 0);
  const buyBase = Math.max(0, Number(it?.buyPrice) || 0);
  const rawBuy = Math.max(0, Number(it?.rawBuyPrice) || 0);
  const discountPct = Math.round(Math.min(100, Math.max(0, Number(it?.discountPct) || 0)) * 10) / 10;
  const discFactor = Math.max(0, 1 - discountPct / 100);
  const sellUnit = String(it?.sellUnit || medRef?.unit || 'Strip').trim() || 'Strip';
  const pUnitCandidate = String(
    (spItemRef?.unit && String(spItemRef.unit).trim().toLowerCase() !== sellUnit.toLowerCase() ? spItemRef.unit : '') ||
    (medRef ? getMedPurchaseUnitName(medRef) : '') ||
    'Box'
  ).trim() || 'Box';
  const conv = Math.max(1, parseInt(it?.unitConversion || spItemRef?.unitConversion || medRef?.unitConversion, 10) || 1);
  let srcUnit = String(it?.sourceUnit || '').trim();
  let srcQty = Math.max(0, Number(it?.sourceQty) || 0);

  const hasDistinctPurchaseUnit = conv > 1 && pUnitCandidate && pUnitCandidate.toLowerCase() !== sellUnit.toLowerCase();
  const rawNetCompare = rawBuy * discFactor;
  const priceIndicatesPurchase = conv > 1 && rawBuy > 0 && buyBase > 0 && (
    Math.abs(rawNetCompare - (buyBase * conv)) <= Math.max(2, buyBase * conv * 0.05) ||
    Math.abs(rawBuy - (buyBase * conv)) <= Math.max(2, buyBase * conv * 0.05)
  );
  const qtyIndicatesPurchase = conv > 1 && srcQty > 0 && baseQty > 0 && Math.abs(baseQty - (srcQty * conv)) < 1e-4;
  const explicitPurchaseUnit = conv > 1 && srcUnit && srcUnit.toLowerCase() !== sellUnit.toLowerCase();
  const exactBoxMultiple = hasDistinctPurchaseUnit && baseQty >= conv && baseQty % conv === 0;
  const inferredPurchaseFromEmpty = !srcUnit && hasDistinctPurchaseUnit && (
    (spItemRef && isSpItemOrderedInPurchaseUnit(spItemRef, medRef)) ||
    exactBoxMultiple
  );

  const isPurchaseUnit = hasDistinctPurchaseUnit && (explicitPurchaseUnit || priceIndicatesPurchase || qtyIndicatesPurchase || inferredPurchaseFromEmpty || exactBoxMultiple);
  if (isPurchaseUnit) {
    const finalUnit = explicitPurchaseUnit ? srcUnit : pUnitCandidate;
    const finalQty = (srcQty > 0 && Math.abs(baseQty - (srcQty * conv)) < 1e-4 && (explicitPurchaseUnit || priceIndicatesPurchase || inferredPurchaseFromEmpty))
      ? srcQty
      : +(baseQty / conv).toFixed(4);
    const grossFromBase = (buyBase > 0 && discFactor > 0) ? Math.round((buyBase * conv) / discFactor) : rawBuy;
    const finalUnitPrice = (rawBuy > 0 && (priceIndicatesPurchase || explicitPurchaseUnit || qtyIndicatesPurchase))
      ? rawBuy
      : grossFromBase;
    return {
      isPurchaseUnit: true,
      conv,
      sellUnit,
      displayUnit: finalUnit,
      displayQty: finalQty,
      baseQty,
      discountPct,
      unitPrice: finalUnitPrice,
      netUnitPrice: Math.round(finalUnitPrice * discFactor),
      subtotal: baseQty * buyBase
    };
  }

  const finalSellUnit = srcUnit || sellUnit;
  const finalSellQty = srcQty > 0 ? srcQty : baseQty;
  const finalSellPrice = rawBuy > 0 ? rawBuy : (discFactor > 0 ? Math.round(buyBase / discFactor) : buyBase);
  return {
    isPurchaseUnit: false,
    conv,
    sellUnit,
    displayUnit: finalSellUnit,
    displayQty: finalSellQty,
    baseQty,
    discountPct,
    unitPrice: finalSellPrice,
    netUnitPrice: Math.round(finalSellPrice * discFactor),
    subtotal: baseQty * buyBase
  };
}
window.resolveReceivingItemDisplayInfo = resolveReceivingItemDisplayInfo;

function formatReceivingItemUnitSummary(it, medRef = null, spItemRef = null) {
  if (typeof getReceivingItemUnitMeta === 'function') {
    const meta = getReceivingItemUnitMeta(it, medRef);
    if (meta.isPurchaseUnit && meta.displayUnit.toLowerCase() !== meta.sellUnit.toLowerCase() && meta.factor > 1) {
      return `${meta.qtyInDisplayUnit.toLocaleString('id-ID')} ${meta.displayUnit} (${meta.qtyBase.toLocaleString('id-ID')} ${meta.sellUnit})`;
    }
    return `${meta.qtyInDisplayUnit.toLocaleString('id-ID')} ${meta.displayUnit}`;
  }
  const info = resolveReceivingItemDisplayInfo(it, medRef, null);
  if (info.isPurchaseUnit && info.displayUnit.toLowerCase() !== info.sellUnit.toLowerCase() && info.conv > 1) {
    return `${info.displayQty.toLocaleString('id-ID')} ${info.displayUnit} (${info.baseQty.toLocaleString('id-ID')} ${info.sellUnit})`;
  }
  return `${info.displayQty.toLocaleString('id-ID')} ${info.displayUnit}`;
}

function addDaysToIsoDate(isoStr, days) {
  const base = String(isoStr || '').trim().slice(0, 10) || getTodayISO();
  const parts = base.split('-').map(Number);
  if (parts.length !== 3 || parts.some(n => Number.isNaN(n))) return base;
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + (Number(days) || 0)));
  return dt.toISOString().slice(0, 10);
}

function onReceivingDateOrPaymentChange() {
  const statusEl = document.getElementById('rcv-payment-status');
  const dueInp = document.getElementById('rcv-due-date-input');
  const dueDisp = document.getElementById('rcv-due-date-input-display');
  const dueBtn = document.querySelector('#rcv-due-date-wrap button[data-due-picker="1"]');
  const dueWrap = document.getElementById('rcv-due-date-wrap');
  const rcvDate = document.getElementById('rcv-date-input')?.value || getTodayISO();
  const isTempo = (statusEl?.value || 'Lunas') === 'Tempo';

  if (dueWrap) {
    dueWrap.classList.toggle('opacity-60', !isTempo);
  }
  if (dueDisp) {
    dueDisp.disabled = !isTempo;
  }
  if (dueBtn) {
    dueBtn.disabled = !isTempo;
  }
  if (isTempo && dueInp && !dueInp.value) {
    dueInp.value = addDaysToIsoDate(rcvDate, 30);
    if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('rcv-due-date-input');
  } else if (!isTempo) {
    if (dueInp) dueInp.value = '';
    if (dueDisp) dueDisp.value = '';
  }
}

function applyRcvDueDays(days) {
  const statusEl = document.getElementById('rcv-payment-status');
  if (statusEl && statusEl.value !== 'Tempo') {
    statusEl.value = 'Tempo';
  }
  const rcvDate = document.getElementById('rcv-date-input')?.value || getTodayISO();
  const dueInp = document.getElementById('rcv-due-date-input');
  if (dueInp) {
    dueInp.value = addDaysToIsoDate(rcvDate, days);
    if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('rcv-due-date-input');
  }
  onReceivingDateOrPaymentChange();
}

function getReceivingPaymentState(r) {
  const rawSt = String(r?.paymentStatus || 'Lunas').trim();
  const lowSt = rawSt.toLowerCase();
  const totalVal = Math.max(0, Number(r?.totalPurchaseValue) || 0);
  const hasPaid = r?.paidAmount !== null && r?.paidAmount !== undefined && r?.paidAmount !== '';
  const rawPaid = hasPaid ? Math.max(0, Number(r.paidAmount) || 0) : 0;
  if (lowSt === 'lunas' || lowSt === 'tunai') {
    return { isUnpaid: false, isPartial: false, totalVal, paidVal: totalVal, remVal: 0 };
  }
  const paidVal = totalVal > 0 ? Math.min(totalVal, rawPaid) : rawPaid;
  const remVal = Math.max(0, totalVal - paidVal);
  if (totalVal > 0 && remVal <= 0 && hasPaid && paidVal >= totalVal) {
    return { isUnpaid: false, isPartial: false, totalVal, paidVal: totalVal, remVal: 0 };
  }
  const isPartial = paidVal > 0 && remVal > 0;
  return { isUnpaid: true, isPartial, totalVal, paidVal, remVal };
}

function getReceivingDueBadge(r) {
  const st = getReceivingPaymentState(r);
  if (!st.isUnpaid) {
    return `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">Lunas</span>`;
  }
  const dueIso = String(r?.dueDate || '').trim().slice(0, 10);
  const todayIso = getTodayISO();
  const dueDisp = dueIso && typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(dueIso) : (dueIso || '-');
  const remHtml = st.isPartial
    ? `<div class="mt-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300 tabular-nums">Sisa: ${formatRupiah(st.remVal)}</div>`
    : '';
  if (dueIso && dueIso < todayIso) {
    return `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">${st.isPartial ? 'Cicilan • Lewat' : 'Lewat Tempo'}</span>${remHtml}<div class="mt-0.5 text-[10px] font-semibold text-rose-600 tabular-nums">${escapeHtml(dueDisp)}</div>`;
  }
  if (st.isPartial) {
    return `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300">Cicilan</span>${remHtml}<div class="mt-0.5 text-[10px] text-slate-500 tabular-nums">JT: ${escapeHtml(dueDisp)}</div>`;
  }
  return `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">Tempo</span><div class="mt-0.5 text-[10px] text-slate-500 tabular-nums">JT: ${escapeHtml(dueDisp)}</div>`;
}

function markReceivingAsPaid(rcvId) {
  const rcv = (state.receivings || []).find(item => String(item.id) === String(rcvId));
  if (!rcv) return;
  const st = getReceivingPaymentState(rcv);
  if (typeof window.rv2OpenApModalByData === 'function' && document.getElementById('rv2-ap-modal')) {
    window.rv2OpenApModalByData({
      id: rcv.id,
      invoice_no: rcv.invoiceNo || rcv.id,
      supplier: rcv.supplier || 'PBF',
      total: st.totalVal,
      paid: st.paidVal,
      remaining: st.remVal
    });
    return;
  }
  const amtDesc = st.isPartial
    ? `sisa ${formatRupiah(st.remVal)} (dari total ${formatRupiah(st.totalVal)})`
    : `senilai ${formatRupiah(st.totalVal)}`;
  requestConfirmAction(
    'Konfirmasi Pelunasan Faktur PBF',
    `Tandai faktur ${rcv.invoiceNo || rcv.id} (${rcv.supplier || 'PBF'}) ${amtDesc} sebagai LUNAS hari ini?`,
    async () => {
      try {
        const resp = await fetch('/api/reports/ap-payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: rcv.id,
            status: 'Lunas',
            paid_amount: st.totalVal,
            payment_method: 'Tunai',
            actor: (typeof getActiveSessionStaffName === 'function' ? getActiveSessionStaffName() : '') || 'Admin/Apoteker'
          })
        });
        const data = await resp.json();
        if (!resp.ok || !data.ok) throw new Error(data.error || 'Gagal melunasi faktur.');
        rcv.paymentStatus = data.status || 'Lunas';
        rcv.paidAmount = Number(data.paid_amount ?? st.totalVal);
        rcv.paidDate = data.paid_date || getTodayISO();
        if (window.ApotekSQLite && typeof window.ApotekSQLite.primeStateCache === 'function') {
          window.ApotekSQLite.primeStateCache(state);
        }
        renderReceivingView();
        if (typeof renderDashboard === 'function') renderDashboard();
        if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
        if (typeof window.loadShiftsView === 'function') window.loadShiftsView();
        showToast(`Faktur ${rcv.invoiceNo || rcv.id} ditandai Lunas.`);
      } catch (err) {
        showToast(err?.message || 'Gagal melunasi faktur PBF.', 'error');
      }
    }
  );
}

function openApDueFromDashboard() {
  if (typeof switchView === 'function') switchView('receiving');
  const filt = document.getElementById('rcv-pay-filter');
  if (filt) filt.value = 'Tempo';
  renderReceivingView();
}

function resetReceivingDateFilter() {
  ['rcv-search-input', 'rcv-date-from', 'rcv-date-to'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  const pf = document.getElementById('rcv-pay-filter');
  if (pf) pf.value = 'all';
  if (window.__rcvHistoryPager) window.__rcvHistoryPager.page = 1;
  renderReceivingView();
}

function renderReceivingView() {
  const dateInp = document.getElementById('rcv-date-input');
  if (dateInp && !dateInp.value) dateInp.value = getTodayISO();
  if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('rcv-date-input');
  onReceivingDateOrPaymentChange();

  populatePbfDatalist();
  if (typeof populateReceivingStaffDropdown === 'function') populateReceivingStaffDropdown('rcv-staff-select');
  renderReceivingManualOptions();

  const sel = document.getElementById('rcv-sp-select');
  const prevSp = sel.value;
  const openSp = state.purchaseOrders.filter(sp => sp.status !== 'Selesai Diterima' && sp.status !== 'Dibatalkan');
  sel.innerHTML = `<option value="__MANUAL__">Tanpa SP / Input Manual</option>` +
    openSp.map(sp => `<option value="${escapeHtml(sp.id)}">${escapeHtml(sp.id)} — ${escapeHtml(sp.supplier)}</option>`).join('');

  if (prevSp && [...sel.options].some(o => o.value === prevSp)) {
    sel.value = prevSp;
  }

  const currentSpVal = sel.value || '__MANUAL__';
  if (rcvActiveContextKey !== currentSpVal) {
    rcvActiveContextKey = currentSpVal;
    rcvActiveRows = buildReceivingRowsForContext(currentSpVal);
  }

  if (typeof syncReceivingSupplierLock === 'function') {
    syncReceivingSupplierLock(currentSpVal);
  }

  renderReceivingItemsTable();

  const getReceivingOrderTypeInfo = (r) => {
    const spId = String(r?.spId || r?.poId || '').trim();
    if (!spId || spId === '__MANUAL__' || spId === '-') {
      return { label: 'Tanpa SP (Manual)', sub: '', badgeClass: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' };
    }
    const linkedSp = (state.purchaseOrders || []).find(o => String(o.id) === spId);
    const noteMatch = String(r?.notes || '').match(/\[SPTYPE:([^\]]+)\]/i);
    const rawType = String(r?.spType || linkedSp?.spType || (noteMatch ? noteMatch[1] : '') || '').trim();
    let label = rawType ? (rawType.toUpperCase().startsWith('SP') ? rawType : `SP ${rawType}`) : 'Berdasarkan SP';
    const lower = rawType.toLowerCase();
    let badgeClass = 'bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300';
    if (lower.includes('narkotika')) {
      badgeClass = 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300';
    } else if (lower.includes('psikotropika')) {
      badgeClass = 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300';
    } else if (lower.includes('prekursor') || lower.includes('oot')) {
      badgeClass = 'bg-purple-100 text-purple-700 dark:bg-purple-950/70 dark:text-purple-300';
    }
    return { label, sub: spId, badgeClass };
  };

  const histTbody = document.getElementById('rcv-history-tbody');
  const allReceivings = Array.isArray(state.receivings) ? state.receivings : [];
  const todayIsoRcv = getTodayISO();
  let unpaidSumAll = 0;
  let unpaidCountAll = 0;
  allReceivings.forEach(item => {
    const pStLow = String(item?.paymentStatus || 'Lunas').trim().toLowerCase();
    if (pStLow === 'lunas' || pStLow === 'tunai') return;
    const totVal = Math.max(0, Number(item?.totalPurchaseValue) || 0);
    const paidVal = (item?.paidAmount !== null && item?.paidAmount !== undefined && item?.paidAmount !== '')
      ? Math.max(0, Number(item.paidAmount) || 0)
      : 0;
    const remVal = Math.max(0, totVal - paidVal);
    if (remVal > 0) {
      unpaidSumAll += remVal;
      unpaidCountAll += 1;
    }
  });
  const apSumEl = document.getElementById('rcv-ap-summary-text');
  if (apSumEl) {
    apSumEl.textContent = `Total Hutang PBF Belum Lunas: ${formatRupiah(unpaidSumAll)} (${unpaidCountAll} faktur)`;
  }

  const rcvQ = String(document.getElementById('rcv-search-input')?.value || '').toLowerCase().trim();
  const payFilter = document.getElementById('rcv-pay-filter')?.value || 'all';
  const rcvDateFrom = String(document.getElementById('rcv-date-from')?.value || '').trim().slice(0, 10);
  const rcvDateTo = String(document.getElementById('rcv-date-to')?.value || '').trim().slice(0, 10);
  if (rcvDateFrom && rcvDateTo && rcvDateFrom > rcvDateTo && typeof showToast === 'function') {
    showToast('Tanggal "Dari" lebih besar dari tanggal "Sampai".', 'error');
  }
  const filteredReceivings = allReceivings.filter(item => {
    if (rcvDateFrom || rcvDateTo) {
      const d = String(item?.date || '').trim().slice(0, 10);
      if (!d) return false;
      if (rcvDateFrom && d < rcvDateFrom) return false;
      if (rcvDateTo && d > rcvDateTo) return false;
    }
    if (rcvQ) {
      const matchHdr =
        String(item?.id || '').toLowerCase().includes(rcvQ) ||
        String(item?.invoiceNo || '').toLowerCase().includes(rcvQ) ||
        String(item?.supplier || '').toLowerCase().includes(rcvQ) ||
        String(item?.spId || item?.poId || '').toLowerCase().includes(rcvQ) ||
        String(item?.staff || '').toLowerCase().includes(rcvQ);
      const matchIt = Array.isArray(item?.items) && item.items.some(it =>
        String(it?.name || '').toLowerCase().includes(rcvQ) ||
        String(it?.sku || '').toLowerCase().includes(rcvQ) ||
        String(it?.batch || '').toLowerCase().includes(rcvQ)
      );
      if (!matchHdr && !matchIt) return false;
    }
    const paySt = getReceivingPaymentState(item);
    if (payFilter === 'all') return true;
    if (payFilter === 'Tempo') return paySt.isUnpaid;
    if (payFilter === 'Overdue') return paySt.isUnpaid && String(item?.dueDate || '').slice(0, 10) !== '' && String(item?.dueDate || '').slice(0, 10) < todayIsoRcv;
    if (payFilter === 'Lunas') return !paySt.isUnpaid;
    return true;
  });

  const sortedReceivings = (typeof sortLatestFirst === 'function')
    ? sortLatestFirst(filteredReceivings)
    : [...filteredReceivings].reverse();
  const rcvFilterKey = `${rcvQ}|${payFilter}|${rcvDateFrom}|${rcvDateTo}|${sortedReceivings.length}`;
  const rcvPagerState = window.__rcvHistoryPager || (window.__rcvHistoryPager = { page: 1, pageSize: 20, lastFilter: '' });
  if (rcvPagerState.lastFilter !== rcvFilterKey) {
    rcvPagerState.lastFilter = rcvFilterKey;
    rcvPagerState.page = 1;
  }
  const totalRcv = sortedReceivings.length;
  const totalRcvPages = Math.max(1, Math.ceil(totalRcv / rcvPagerState.pageSize));
  if (rcvPagerState.page > totalRcvPages) rcvPagerState.page = totalRcvPages;
  if (rcvPagerState.page < 1) rcvPagerState.page = 1;
  const startRcvIdx = (rcvPagerState.page - 1) * rcvPagerState.pageSize;
  const pageReceivings = sortedReceivings.slice(startRcvIdx, startRcvIdx + rcvPagerState.pageSize);

  if (!totalRcv) {
    histTbody.innerHTML = `<tr><td colspan="8" class="py-6 text-center text-xs text-slate-400">Belum ada penerimaan yang sesuai filter.</td></tr>`;
  } else {
    histTbody.innerHTML = pageReceivings.map(r => {
      const orderType = getReceivingOrderTypeInfo(r);
      return `
      <tr>
        <td class="py-2 pr-2 text-center">
          <div class="font-mono text-xs font-bold">${escapeHtml(r.id)}</div>
          ${String(r.staff || '').trim() ? `<div class="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">${escapeHtml(r.staff)}</div>` : ''}
        </td>
        <td class="py-2 px-2 text-xs tabular-nums text-center">${escapeHtml(formatDateDDMMYYYY(r.date))}</td>
        <td class="py-2 px-2 font-mono text-xs text-center">${escapeHtml(r.invoiceNo || '-')}</td>
        <td class="py-2 px-2 font-semibold text-center">${escapeHtml(r.supplier || '-')}</td>
        <td class="py-2 px-2 text-center">
          <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${orderType.badgeClass}">${escapeHtml(orderType.label)}</span>
          ${orderType.sub ? `<div class="mt-0.5 font-mono text-[10px] text-slate-500 dark:text-slate-400">${escapeHtml(orderType.sub)}</div>` : ''}
        </td>
        <td class="py-2 px-2 text-center whitespace-nowrap">${getReceivingDueBadge(r)}</td>
        <td class="py-2 px-2 tabular-nums font-bold text-emerald-700 dark:text-emerald-400 text-center">${formatRupiah(r.totalPurchaseValue)}</td>
        <td class="py-2 pl-2 whitespace-nowrap space-x-1 text-center">
          ${getReceivingPaymentState(r).isUnpaid ? `<button type="button" onclick="markReceivingAsPaid('${escapeJsAttr(r.id)}')" class="px-2 py-1 rounded-lg text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white">Lunasi</button>` : ''}
          ${(() => { const _pCnt = parseReceivingInvoicePhotos(r.invoicePhoto).length; return iconActionBtn(_pCnt > 1 ? `Lihat Foto Faktur (${_pCnt} Hal)` : (_pCnt === 1 ? 'Lihat Foto Faktur' : 'Unggah / Lihat Foto Faktur'), _pCnt > 0 ? 'text-emerald-600' : 'text-slate-400', `openReceivingInvoicePhotoModal('${escapeJsAttr(r.id)}')`, typeof ICON_INVOICE_PHOTO !== 'undefined' ? ICON_INVOICE_PHOTO : ICON_RECEIPT); })()}
          ${renderReceivingSpActionBtn(r)}
          ${iconActionBtn('Rincian', 'text-sky-600', `openRecapDetailModal('receiving', '${escapeJsAttr(r.id)}')`, ICON_DETAIL)}
          ${iconActionBtn('Edit', 'text-amber-600', `requestConfirmAction('Konfirmasi Edit Penerimaan', 'Ubah data penerimaan ${escapeJsAttr(r.id)}?', () => openEditRcvModal('${escapeJsAttr(r.id)}'), 'warning')`, ICON_EDIT)}
          ${iconActionBtn('Hapus', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus Penerimaan', 'Hapus data penerimaan ${escapeJsAttr(r.id)}?', () => deleteReceivingRecord('${escapeJsAttr(r.id)}'), 'danger')`, ICON_DELETE)}
        </td>
      </tr>
    `;
    }).join('');
  }

  if (histTbody) {
    const tbl = histTbody.closest('table');
    const anchor = (tbl && tbl.parentElement) ? tbl.parentElement : histTbody.parentElement;
    if (anchor) {
      let pagerEl = document.getElementById('rcv-history-pager');
      if (!pagerEl) {
        pagerEl = document.createElement('div');
        pagerEl.id = 'rcv-history-pager';
        pagerEl.className = 'w-full flex flex-wrap items-center justify-between gap-2 pt-3 mt-2 border-t border-slate-200/70 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300';
        anchor.insertAdjacentElement('afterend', pagerEl);
      }
      if (!totalRcv) {
        pagerEl.innerHTML = '';
      } else {
        const fromNum = startRcvIdx + 1;
        const toNum = Math.min(totalRcv, startRcvIdx + pageReceivings.length);
        pagerEl.innerHTML = `
          <div class="flex items-center gap-2">
            <span>Menampilkan <b>${fromNum.toLocaleString('id-ID')}–${toNum.toLocaleString('id-ID')}</b> dari <b>${totalRcv.toLocaleString('id-ID')}</b> riwayat</span>
            <select id="rcv-history-page-size" class="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-semibold">
              ${[10, 20, 50, 100].map(sz => `<option value="${sz}" ${sz === rcvPagerState.pageSize ? 'selected' : ''}>${sz} / hal</option>`).join('')}
            </select>
          </div>
          <div class="flex items-center gap-1.5">
            <button type="button" data-rcv-nav="first" ${rcvPagerState.page <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">« Awal</button>
            <button type="button" data-rcv-nav="prev" ${rcvPagerState.page <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">‹ Sebelumnya</button>
            <span class="px-2 font-bold tabular-nums">Hal ${rcvPagerState.page.toLocaleString('id-ID')} / ${totalRcvPages.toLocaleString('id-ID')}</span>
            <button type="button" data-rcv-nav="next" ${rcvPagerState.page >= totalRcvPages ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">Berikutnya ›</button>
            <button type="button" data-rcv-nav="last" ${rcvPagerState.page >= totalRcvPages ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">Akhir »</button>
          </div>
        `;
        const selSize = pagerEl.querySelector('#rcv-history-page-size');
        if (selSize) {
          selSize.onchange = () => {
            rcvPagerState.pageSize = Number(selSize.value) || 20;
            rcvPagerState.page = 1;
            renderReceivingView();
          };
        }
        pagerEl.querySelectorAll('[data-rcv-nav]').forEach(btn => {
          btn.onclick = () => {
            const act = btn.getAttribute('data-rcv-nav');
            if (act === 'first') rcvPagerState.page = 1;
            if (act === 'prev') rcvPagerState.page = Math.max(1, rcvPagerState.page - 1);
            if (act === 'next') rcvPagerState.page = Math.min(totalRcvPages, rcvPagerState.page + 1);
            if (act === 'last') rcvPagerState.page = totalRcvPages;
            renderReceivingView();
          };
        });
      }
    }
  }
}

function getReceivingLinkedSpId(r) {
  const raw = String(r?.spId || r?.poId || '').trim();
  if (!raw || raw === '__MANUAL__' || raw === '-') return '';
  return raw;
}
window.getReceivingLinkedSpId = getReceivingLinkedSpId;

function openReceivingLinkedSp(rcvId) {
  const rcv = (state.receivings || []).find(r => String(r.id) === String(rcvId));
  if (!rcv) {
    if (typeof showToast === 'function') showToast('Data penerimaan tidak ditemukan.', 'error');
    return;
  }
  const spId = getReceivingLinkedSpId(rcv);
  if (!spId) {
    if (typeof showToast === 'function') showToast('Penerimaan ini merupakan input manual (Tanpa SP).', 'info');
    return;
  }
  const sp = (state.purchaseOrders || []).find(o => String(o.id) === spId);
  if (!sp) {
    if (typeof showToast === 'function') showToast(`Data Surat Pesanan ${spId} tidak ditemukan.`, 'error');
    return;
  }
  if (typeof openSpDetailModal === 'function') {
    openSpDetailModal(sp.id);
  } else if (typeof printSavedSpPdf === 'function') {
    printSavedSpPdf(sp.id);
  }
}
window.openReceivingLinkedSp = openReceivingLinkedSp;

function renderReceivingSpActionBtn(r) {
  const spId = getReceivingLinkedSpId(r);
  const spIcon = typeof ICON_DOCX !== 'undefined' ? ICON_DOCX : ICON_RECEIPT;
  const linkedSp = spId ? (state.purchaseOrders || []).find(o => String(o.id) === spId) : null;
  if (!spId || !linkedSp) {
    const tip = spId ? `SP ${spId} tidak ditemukan` : 'Tanpa SP (Input Manual)';
    return `<button type="button" disabled title="${escapeHtml(tip)}" aria-label="${escapeHtml(tip)}" class="inline-flex items-center justify-center p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-300 dark:text-slate-600 cursor-not-allowed">${spIcon}</button>`;
  }
  return iconActionBtn(
    `Lihat / Cetak SP (${spId})`,
    'text-indigo-600',
    `openReceivingLinkedSp('${escapeJsAttr(r.id)}')`,
    spIcon
  );
}
window.renderReceivingSpActionBtn = renderReceivingSpActionBtn;

function openReceivingInvoicePhotoModal(rcvId) {
  const modal = document.getElementById('rcv-invoice-photo-modal');
  if (!modal) return;
  const rcv = (state.receivings || []).find(r => String(r.id) === String(rcvId));
  if (!rcv) {
    if (typeof showToast === 'function') showToast('Data penerimaan tidak ditemukan.', 'error');
    return;
  }
  const idInp = document.getElementById('rcv-inv-photo-rcvid');
  const titleEl = document.getElementById('rcv-inv-photo-title');
  const subEl = document.getElementById('rcv-inv-photo-sub');
  const imgEl = document.getElementById('rcv-inv-photo-img');
  const emptyEl = document.getElementById('rcv-inv-photo-empty');
  const dlEl = document.getElementById('rcv-inv-photo-download');
  if (idInp) idInp.value = String(rcv.id || '');
  if (titleEl) titleEl.textContent = `Foto Faktur • ${rcv.invoiceNo || rcv.id}`;
  if (subEl) {
    const dtTxt = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(rcv.date) : (rcv.date || '-');
    subEl.textContent = `No. Terima: ${rcv.id} • Tanggal: ${dtTxt} • PBF: ${rcv.supplier || '-'} • Nilai: ${formatRupiah(rcv.totalPurchaseValue || 0)}`;
  }
  const photoList = parseReceivingInvoicePhotos(rcv.invoicePhoto);
  window.__pcInvPhotoList = photoList;
  window.__pcInvPhotoIdx = 0;
  renderPcReceivingInvoicePhotoPage(0);
  modal.classList.remove('hidden');
}
window.openReceivingInvoicePhotoModal = openReceivingInvoicePhotoModal;

function parseReceivingInvoicePhotos(rawVal) {
  if (Array.isArray(rawVal)) {
    return rawVal.map(s => String(s || '').trim()).filter(Boolean);
  }
  return String(rawVal || '').split('|').map(s => s.trim()).filter(Boolean);
}
window.parseReceivingInvoicePhotos = parseReceivingInvoicePhotos;

function renderPcReceivingInvoicePhotoPage(pageIdx) {
  const list = Array.isArray(window.__pcInvPhotoList) ? window.__pcInvPhotoList : [];
  const imgEl = document.getElementById('rcv-inv-photo-img');
  const emptyEl = document.getElementById('rcv-inv-photo-empty');
  const dlEl = document.getElementById('rcv-inv-photo-download');
  const navEl = document.getElementById('rcv-inv-photo-nav');
  const prevBtn = document.getElementById('rcv-inv-photo-prev');
  const nextBtn = document.getElementById('rcv-inv-photo-next');
  const pageLbl = document.getElementById('rcv-inv-photo-page-lbl');
  const thumbsEl = document.getElementById('rcv-inv-photo-thumbs');
  const appendWrap = document.getElementById('rcv-inv-photo-append-wrap');

  if (appendWrap) {
    appendWrap.classList.toggle('hidden', list.length === 0 || list.length >= 5);
  }
  const toolsEl = document.getElementById('rcv-inv-photo-tools');
  _pcInvPhotoResetState(false);

  if (!list.length) {
    if (navEl) navEl.classList.add('hidden');
    if (toolsEl) toolsEl.classList.add('hidden');
    if (imgEl) { imgEl.src = ''; imgEl.classList.add('hidden'); }
    if (emptyEl) emptyEl.classList.remove('hidden');
    if (dlEl) dlEl.classList.add('hidden');
    return;
  }

  const idx = Math.max(0, Math.min(list.length - 1, Number(pageIdx) || 0));
  window.__pcInvPhotoIdx = idx;
  const photoName = list[idx];

  if (navEl) {
    navEl.classList.toggle('hidden', list.length <= 1);
  }
  if (toolsEl) toolsEl.classList.remove('hidden');
  if (prevBtn) prevBtn.disabled = idx <= 0;
  if (nextBtn) nextBtn.disabled = idx >= list.length - 1;
  if (pageLbl) pageLbl.textContent = `Hal ${idx + 1} / ${list.length}`;
  if (thumbsEl) {
    thumbsEl.innerHTML = list.map((fn, i) => `
      <button type="button" onclick="renderPcReceivingInvoicePhotoPage(${i})"
        class="px-2 py-1 rounded-lg text-[11px] font-bold border transition ${i === idx ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-100'}">
        Hal ${i + 1}
      </button>
    `).join('');
  }

  const photoUrl = `/api/receiving/invoice-photo?file=${encodeURIComponent(photoName)}&t=${Date.now()}`;
  if (imgEl) {
    imgEl.onerror = () => {
      imgEl.classList.add('hidden');
      if (toolsEl) toolsEl.classList.add('hidden');
      if (emptyEl) emptyEl.classList.remove('hidden');
      if (dlEl) dlEl.classList.add('hidden');
    };
    imgEl.onload = () => {
      imgEl.classList.remove('hidden');
      if (emptyEl) emptyEl.classList.add('hidden');
      if (toolsEl) toolsEl.classList.remove('hidden');
      _pcInvPhotoApplyTransform();
    };
    imgEl.src = photoUrl;
    imgEl.classList.remove('hidden');
  }
  if (emptyEl) emptyEl.classList.add('hidden');
  if (dlEl) {
    dlEl.href = `/api/receiving/invoice-photo?file=${encodeURIComponent(photoName)}`;
    dlEl.setAttribute('download', photoName);
    dlEl.textContent = list.length > 1 ? `⬇ Unduh Hal ${idx + 1}` : '⬇ Unduh JPG';
    dlEl.classList.remove('hidden');
  }
  _pcInvPhotoEnsureStageBound();
  _pcInvPhotoApplyTransform();
}
window.renderPcReceivingInvoicePhotoPage = renderPcReceivingInvoicePhotoPage;

const _pcPhotoView = {
  scale: 1, min: 1, max: 5, tx: 0, ty: 0, rot: 0,
  dragging: false, startX: 0, startY: 0, origTx: 0, origTy: 0,
  bound: false
};

function _pcInvPhotoComputeMetrics() {
  const stage = document.getElementById('rcv-inv-photo-body');
  const imgEl = document.getElementById('rcv-inv-photo-img');
  if (!stage || !imgEl) return { rotFit: 1, maxX: 0, maxY: 0 };
  const stRect = stage.getBoundingClientRect();
  const stageW = Math.max(120, stRect.width - 24);
  const stageH = Math.max(120, stRect.height - 24);
  const baseW = Math.max(1, imgEl.offsetWidth || imgEl.naturalWidth || 1);
  const baseH = Math.max(1, imgEl.offsetHeight || imgEl.naturalHeight || 1);
  const normRot = ((_pcPhotoView.rot % 360) + 360) % 360;
  const isSideways = (normRot === 90 || normRot === 270);
  const visW = isSideways ? baseH : baseW;
  const visH = isSideways ? baseW : baseH;
  // Saat diputar 90°/270°, skala dasar otomatis menyesuaikan agar foto utuh tidak terpotong di 100%
  const rotFit = isSideways ? Math.min(1, stageW / visW, stageH / visH) : 1;
  const effScale = _pcPhotoView.scale * rotFit;
  const dispW = visW * effScale;
  const dispH = visH * effScale;
  const maxX = Math.max(0, (dispW - stageW) / 2 + 48);
  const maxY = Math.max(0, (dispH - stageH) / 2 + 48);
  return { rotFit, maxX, maxY, effScale };
}

function _pcInvPhotoApplyTransform() {
  const stage = document.getElementById('rcv-inv-photo-body');
  const imgEl = document.getElementById('rcv-inv-photo-img');
  const pctEl = document.getElementById('rcv-inv-photo-zoom-pct');
  if (!imgEl) return;
  const m = _pcInvPhotoComputeMetrics();
  if (_pcPhotoView.scale <= 1.001) {
    _pcPhotoView.tx = 0;
    _pcPhotoView.ty = 0;
  } else {
    _pcPhotoView.tx = Math.max(-m.maxX, Math.min(m.maxX, _pcPhotoView.tx));
    _pcPhotoView.ty = Math.max(-m.maxY, Math.min(m.maxY, _pcPhotoView.ty));
  }
  imgEl.style.transform = `translate3d(${_pcPhotoView.tx}px, ${_pcPhotoView.ty}px, 0) scale(${m.effScale}) rotate(${_pcPhotoView.rot}deg)`;
  if (pctEl) pctEl.textContent = `${Math.round(_pcPhotoView.scale * 100)}%`;
  if (stage) {
    if (_pcPhotoView.dragging) stage.style.cursor = 'grabbing';
    else if (_pcPhotoView.scale > 1.01) stage.style.cursor = 'grab';
    else stage.style.cursor = 'zoom-in';
  }
}

function _pcInvPhotoResetState(applyNow = true) {
  _pcPhotoView.scale = 1;
  _pcPhotoView.tx = 0;
  _pcPhotoView.ty = 0;
  _pcPhotoView.rot = 0;
  _pcPhotoView.dragging = false;
  if (applyNow) _pcInvPhotoApplyTransform();
}

function pcInvoicePhotoResetView() {
  _pcInvPhotoResetState(true);
}
window.pcInvoicePhotoResetView = pcInvoicePhotoResetView;

function pcInvoicePhotoZoomTo(nextScale, focalClientX = null, focalClientY = null) {
  const imgEl = document.getElementById('rcv-inv-photo-img');
  const stage = document.getElementById('rcv-inv-photo-body');
  if (!imgEl || imgEl.classList.contains('hidden')) return;
  const prevScale = _pcPhotoView.scale || 1;
  const clamped = Math.max(_pcPhotoView.min, Math.min(_pcPhotoView.max, nextScale));
  if (stage && focalClientX !== null && focalClientY !== null && prevScale > 0) {
    const rect = stage.getBoundingClientRect();
    const cx = focalClientX - (rect.left + rect.width / 2);
    const cy = focalClientY - (rect.top + rect.height / 2);
    const ratio = clamped / prevScale;
    _pcPhotoView.tx = cx - (cx - _pcPhotoView.tx) * ratio;
    _pcPhotoView.ty = cy - (cy - _pcPhotoView.ty) * ratio;
  }
  _pcPhotoView.scale = clamped;
  _pcInvPhotoApplyTransform();
}

function pcInvoicePhotoZoomStep(delta) {
  pcInvoicePhotoZoomTo((_pcPhotoView.scale || 1) + (Number(delta) || 0));
}
window.pcInvoicePhotoZoomStep = pcInvoicePhotoZoomStep;

function pcInvoicePhotoRotate(deltaDeg) {
  const imgEl = document.getElementById('rcv-inv-photo-img');
  if (!imgEl || imgEl.classList.contains('hidden')) return;
  _pcPhotoView.rot = (_pcPhotoView.rot + (Number(deltaDeg) || 90)) % 360;
  _pcPhotoView.tx = 0;
  _pcPhotoView.ty = 0;
  _pcInvPhotoApplyTransform();
}
window.pcInvoicePhotoRotate = pcInvoicePhotoRotate;

function _pcInvPhotoEnsureStageBound() {
  if (_pcPhotoView.bound) return;
  const stage = document.getElementById('rcv-inv-photo-body');
  if (!stage) return;
  _pcPhotoView.bound = true;

  stage.addEventListener('wheel', (ev) => {
    const imgEl = document.getElementById('rcv-inv-photo-img');
    if (!imgEl || imgEl.classList.contains('hidden')) return;
    ev.preventDefault();
    const step = ev.deltaY < 0 ? 0.3 : -0.3;
    pcInvoicePhotoZoomTo(_pcPhotoView.scale + step, ev.clientX, ev.clientY);
  }, { passive: false });

  stage.addEventListener('mousedown', (ev) => {
    const imgEl = document.getElementById('rcv-inv-photo-img');
    if (!imgEl || imgEl.classList.contains('hidden')) return;
    if (ev.button !== 0) return;
    if (_pcPhotoView.scale <= 1.01) return;
    ev.preventDefault();
    _pcPhotoView.dragging = true;
    _pcPhotoView.startX = ev.clientX;
    _pcPhotoView.startY = ev.clientY;
    _pcPhotoView.origTx = _pcPhotoView.tx;
    _pcPhotoView.origTy = _pcPhotoView.ty;
    stage.style.cursor = 'grabbing';
  });

  window.addEventListener('mousemove', (ev) => {
    if (!_pcPhotoView.dragging) return;
    _pcPhotoView.tx = _pcPhotoView.origTx + (ev.clientX - _pcPhotoView.startX);
    _pcPhotoView.ty = _pcPhotoView.origTy + (ev.clientY - _pcPhotoView.startY);
    _pcInvPhotoApplyTransform();
  });

  window.addEventListener('mouseup', () => {
    if (!_pcPhotoView.dragging) return;
    _pcPhotoView.dragging = false;
    _pcInvPhotoApplyTransform();
  });

  stage.addEventListener('dblclick', (ev) => {
    const imgEl = document.getElementById('rcv-inv-photo-img');
    if (!imgEl || imgEl.classList.contains('hidden')) return;
    if (_pcPhotoView.scale > 1.2) {
      _pcPhotoView.scale = 1;
      _pcPhotoView.tx = 0;
      _pcPhotoView.ty = 0;
      _pcInvPhotoApplyTransform();
    } else {
      pcInvoicePhotoZoomTo(2.4, ev.clientX, ev.clientY);
    }
  });

  window.addEventListener('resize', () => {
    const modal = document.getElementById('rcv-invoice-photo-modal');
    if (modal && !modal.classList.contains('hidden')) {
      _pcInvPhotoApplyTransform();
    }
  });

  document.addEventListener('keydown', (ev) => {
    const modal = document.getElementById('rcv-invoice-photo-modal');
    if (!modal || modal.classList.contains('hidden')) return;
    const tag = String(document.activeElement?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (ev.key === '+' || ev.key === '=') { ev.preventDefault(); pcInvoicePhotoZoomStep(0.35); }
    else if (ev.key === '-' || ev.key === '_') { ev.preventDefault(); pcInvoicePhotoZoomStep(-0.35); }
    else if (ev.key === '0') { ev.preventDefault(); pcInvoicePhotoResetView(); }
    else if (ev.key === 'r' || ev.key === 'R') { ev.preventDefault(); pcInvoicePhotoRotate(90); }
    else if (ev.key === 'l' || ev.key === 'L') { ev.preventDefault(); pcInvoicePhotoRotate(-90); }
    else if (ev.key === 'ArrowLeft') { ev.preventDefault(); stepReceivingInvoicePhotoPage(-1); }
    else if (ev.key === 'ArrowRight') { ev.preventDefault(); stepReceivingInvoicePhotoPage(1); }
    else if (ev.key === 'Escape') { ev.preventDefault(); closeReceivingInvoicePhotoModal(); }
  });
}

function stepReceivingInvoicePhotoPage(delta) {
  const list = Array.isArray(window.__pcInvPhotoList) ? window.__pcInvPhotoList : [];
  if (list.length <= 1) return;
  const next = (Number(window.__pcInvPhotoIdx) || 0) + (Number(delta) || 0);
  if (next >= 0 && next < list.length) renderPcReceivingInvoicePhotoPage(next);
}
window.stepReceivingInvoicePhotoPage = stepReceivingInvoicePhotoPage;

function closeReceivingInvoicePhotoModal() {
  _pcPhotoView.dragging = false;
  document.getElementById('rcv-invoice-photo-modal')?.classList.add('hidden');
}
window.closeReceivingInvoicePhotoModal = closeReceivingInvoicePhotoModal;

function toggleInvoicePhotoZoom() {
  if (_pcPhotoView.scale > 1.2) {
    pcInvoicePhotoZoomTo(1);
  } else {
    pcInvoicePhotoZoomTo(2.4);
  }
}
window.toggleInvoicePhotoZoom = toggleInvoicePhotoZoom;

async function _compressPcInvoicePhotoFile(file) {
  return new Promise((resolve, reject) => {
    const objUrl = (window.URL && URL.createObjectURL) ? URL.createObjectURL(file) : null;
    const finish = (srcUrl) => {
      const img = new Image();
      img.onerror = () => { if (objUrl) try { URL.revokeObjectURL(objUrl); } catch (_) {} reject(new Error('File bukan gambar yang valid.')); };
      img.onload = () => {
        try {
          const maxDim = 1600;
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > maxDim || h > maxDim) {
            const ratio = Math.min(maxDim / w, maxDim / h);
            w = Math.max(1, Math.round(w * ratio));
            h = Math.max(1, Math.round(h * ratio));
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          const out = canvas.toDataURL('image/jpeg', 0.82);
          if (objUrl) try { URL.revokeObjectURL(objUrl); } catch (_) {}
          resolve(out);
        } catch (e) {
          if (objUrl) try { URL.revokeObjectURL(objUrl); } catch (_) {}
          reject(e);
        }
      };
      img.src = srcUrl;
    };
    if (objUrl) {
      finish(objUrl);
    } else {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      reader.onload = () => finish(reader.result);
      reader.readAsDataURL(file);
    }
  });
}

async function uploadReceivingInvoicePhotoFromPc(inputEl, mode = 'replace') {
  const files = inputEl?.files ? Array.from(inputEl.files) : [];
  if (!files.length) return;
  const rcvId = String(document.getElementById('rcv-inv-photo-rcvid')?.value || '').trim();
  const rcv = (state.receivings || []).find(r => String(r.id) === rcvId);
  if (!rcv) return;
  const existingCnt = parseReceivingInvoicePhotos(rcv.invoicePhoto).length;
  const maxAdd = mode === 'append' ? Math.max(0, 5 - existingCnt) : 5;
  if (maxAdd <= 0) {
    if (typeof showToast === 'function') showToast('Maksimal 5 halaman foto faktur per penerimaan.', 'error');
    if (inputEl) inputEl.value = '';
    return;
  }
  const picked = files.slice(0, maxAdd);
  try {
    const dataUrls = [];
    for (const f of picked) {
      dataUrls.push(await _compressPcInvoicePhotoFile(f));
    }
    const resp = await fetch('/api/receiving/upload-invoice-photo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rcvId: rcv.id, invoiceNo: rcv.invoiceNo || '', mode, photoDataUrls: dataUrls })
    });
    const res = await resp.json().catch(() => ({}));
    if (!resp.ok || !res.ok) throw new Error(res.error || `HTTP ${resp.status}`);
    rcv.invoicePhoto = String(res.invoicePhoto || '').trim();
    if (typeof saveState === 'function') await saveState();
    openReceivingInvoicePhotoModal(rcv.id);
    if (mode === 'append') {
      const totNow = parseReceivingInvoicePhotos(rcv.invoicePhoto).length;
      if (totNow > 0) renderPcReceivingInvoicePhotoPage(totNow - 1);
    }
    if (typeof renderReceivingView === 'function') renderReceivingView();
    if (typeof showToast === 'function') {
      const cntNow = parseReceivingInvoicePhotos(rcv.invoicePhoto).length;
      showToast(`Foto faktur tersimpan di PC (${cntNow} halaman).`);
    }
  } catch (err) {
    if (typeof showToast === 'function') showToast(err?.message || 'Gagal mengunggah foto faktur.', 'error');
  } finally {
    if (inputEl) inputEl.value = '';
  }
}
window.uploadReceivingInvoicePhotoFromPc = uploadReceivingInvoicePhotoFromPc;

async function openInvoicePhotosFolder() {
  try {
    const resp = await fetch('/api/open-invoice-photos-folder', { cache: 'no-store' });
    const data = await resp.json().catch(() => ({}));
    if (data && data.ok) {
      if (typeof showToast === 'function') {
        showToast(data.opened ? `Folder rekap foto dibuka: ${data.path}` : `Lokasi folder foto faktur: ${data.path}`);
      }
    }
  } catch (_) {}
}
window.openInvoicePhotosFolder = openInvoicePhotosFolder;
