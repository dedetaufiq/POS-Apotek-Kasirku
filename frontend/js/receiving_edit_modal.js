// =========================================================================
// receiving_edit_modal.js — Modul Edit & Hapus Penerimaan Barang (v73)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function syncPurchaseOrderFromReceivings(spId) {
  if (!spId || spId === '__MANUAL__') return;
  const spKey = String(spId).trim();
  const sp = (state.purchaseOrders || []).find(o => String(o.id) === spKey);
  if (!sp) return;

  const linkedReceivings = (state.receivings || []).filter(r => String(r.spId || r.poId || '').trim() === spKey);
  const totalsByMedId = new Map();
  const totalsByName = new Map();

  linkedReceivings.forEach(r => {
    (r.items || []).forEach(it => {
      const qBase = Number(it.qtyReceived) || 0;
      const midKey = String(it.medicineId || '').trim();
      if (midKey) {
        totalsByMedId.set(midKey, (totalsByMedId.get(midKey) || 0) + qBase);
      }
      const nKey = String(it.name || '').trim().toLowerCase();
      if (nKey) {
        totalsByName.set(nKey, (totalsByName.get(nKey) || 0) + qBase);
      }
    });
  });

  let totalReceivedAll = 0;
  (sp.items || []).forEach(spItem => {
    const med = (state.medicines || []).find(m => String(m.id) === String(spItem.medicineId));
    const factor = typeof getEffectiveUnitFactorForSpItem === 'function' ? getEffectiveUnitFactorForSpItem(spItem, med) : getMedUnitFactor(med);
    const spInPurchase = isSpItemOrderedInPurchaseUnit(spItem, med);
    let sumBaseQty = 0;
    const spMidKey = String(spItem.medicineId || '').trim();
    if (spMidKey && totalsByMedId.has(spMidKey)) {
      sumBaseQty = totalsByMedId.get(spMidKey);
    } else {
      const nKey = String(spItem.name || '').trim().toLowerCase();
      sumBaseQty = totalsByName.get(nKey) || 0;
    }
    const sumInSpUnit = spInPurchase && factor > 1 ? Math.round((sumBaseQty / factor) * 10) / 10 : Math.round(sumBaseQty * 10) / 10;
    spItem.qtyReceived = Math.max(0, sumInSpUnit);
    totalReceivedAll += spItem.qtyReceived;
  });

  if (totalReceivedAll <= 0) {
    sp.status = 'Menunggu Kedatangan';
  } else {
    const allDone = (sp.items || []).every(i => (Number(i.qtyReceived) || 0) + 1e-6 >= (Number(i.qtyOrdered) || 0));
    sp.status = allDone ? 'Selesai Diterima' : 'Diterima Sebagian';
  }
}

function getReceivingItemUnitMeta(it, medRef) {
  const resolver = (typeof resolveReceivingItemDisplayInfo === 'function')
    ? resolveReceivingItemDisplayInfo
    : window.resolveReceivingItemDisplayInfo;
  const info = (typeof resolver === 'function')
    ? resolver(it, medRef, null)
    : {
        conv: Math.max(1, parseInt(it?.unitConversion || medRef?.unitConversion, 10) || 1),
        sellUnit: String(it?.sellUnit || medRef?.unit || 'Strip').trim() || 'Strip',
        displayUnit: String(it?.sourceUnit || it?.sellUnit || medRef?.unit || 'Strip').trim() || 'Strip',
        isPurchaseUnit: false,
        qtyBase: Math.max(0, Number(it?.qtyReceived) || 0),
        qtyInDisplayUnit: Math.max(0, Number(it?.sourceQty) || Number(it?.qtyReceived) || 0),
        unitPrice: Math.max(0, Number(it?.rawBuyPrice) || Number(it?.buyPrice) || 0)
      };
  return {
    factor: info.conv,
    sellUnit: info.sellUnit,
    displayUnit: info.displayUnit,
    isPurchaseUnit: info.isPurchaseUnit,
    qtyBase: info.baseQty,
    qtyInDisplayUnit: info.displayQty,
    discountPct: Math.round(Math.min(100, Math.max(0, Number(info.discountPct ?? it?.discountPct) || 0)) * 10) / 10,
    buyBase: Math.max(0, Number(it?.buyPrice) || 0),
    buyInDisplayUnit: info.unitPrice
  };
}

function openEditRcvModal(rcvId) {
  const detailModal = document.getElementById('recap-detail-modal');
  if (detailModal && !detailModal.classList.contains('hidden')) {
    detailModal.classList.add('hidden');
  }
  const rcv = (state.receivings || []).find(r => String(r.id) === String(rcvId));
  if (!rcv) {
    if (typeof showToast === 'function') showToast('Data penerimaan tidak ditemukan.', 'error');
    return;
  }

  document.getElementById('edit-rcv-id').value = rcv.id;
  const editRcvDateEl = document.getElementById('edit-rcv-date');
  editRcvDateEl.value = rcv.date || getTodayISO();
  const editRcvDateDispEl = document.getElementById('edit-rcv-date-display');
  if (editRcvDateDispEl && typeof formatDateDDMMYYYY === 'function') {
    editRcvDateDispEl.value = formatDateDDMMYYYY(editRcvDateEl.value);
  }
  document.getElementById('edit-rcv-invoice').value = rcv.invoiceNo || '';
  const editRcvSupEl = document.getElementById('edit-rcv-supplier');
  const isManualRcvEdit = !rcv.spId || rcv.spId === '__MANUAL__' || rcv.spId === '-';
  editRcvSupEl.value = rcv.supplier || (isManualRcvEdit ? '' : '-');
  editRcvSupEl.disabled = !isManualRcvEdit;
  editRcvSupEl.readOnly = !isManualRcvEdit;
  editRcvSupEl.classList.toggle('opacity-75', !isManualRcvEdit);
  editRcvSupEl.classList.toggle('cursor-not-allowed', !isManualRcvEdit);
  editRcvSupEl.title = isManualRcvEdit
    ? 'Distributor dapat diubah karena penerimaan manual tanpa SP'
    : 'Distributor mengikuti Surat Pesanan (SP). Ubah distributor lewat menu Surat Pesanan.';
  const editRcvSpEl = document.getElementById('edit-rcv-spid');
  editRcvSpEl.value = rcv.spId || '-';
  editRcvSpEl.disabled = true;
  if (typeof populateReceivingStaffDropdown === 'function') {
    populateReceivingStaffDropdown('edit-rcv-staff', rcv.staff || '');
  }

  const editRcvDueEl = document.getElementById('edit-rcv-due-date');
  const editRcvDueDispEl = document.getElementById('edit-rcv-due-date-display');
  const rawDueIso = normalizeExpiryIso(rcv.dueDate || '');
  const validDueIso = /^\d{4}-\d{2}-\d{2}$/.test(rawDueIso) ? rawDueIso : '';
  if (editRcvDueEl) editRcvDueEl.value = validDueIso;
  if (editRcvDueDispEl) {
    editRcvDueDispEl.value = validDueIso
      ? (typeof isoToDDMMYYYY === 'function' ? isoToDDMMYYYY(validDueIso) : formatDateDDMMYYYY(validDueIso))
      : '';
  }
  const payBadgeEl = document.getElementById('edit-rcv-pay-status-badge');
  if (payBadgeEl) {
    const pStatus = String(rcv.paymentStatus || 'Lunas').trim() || 'Lunas';
    const isLunas = pStatus.toLowerCase() === 'lunas' || pStatus.toLowerCase() === 'tunai';
    payBadgeEl.textContent = pStatus;
    payBadgeEl.className = isLunas
      ? 'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
      : 'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300';
  }

  const linkedSp = (rcv.spId && rcv.spId !== '__MANUAL__')
    ? (state.purchaseOrders || []).find(o => String(o.id) === String(rcv.spId))
    : null;
  const hintEl = document.getElementById('edit-rcv-sp-date-hint');
  if (linkedSp && linkedSp.date) {
    editRcvDateEl.min = linkedSp.date;
    if (hintEl) {
      hintEl.textContent = `Tanggal SP: ${formatDateDDMMYYYY(linkedSp.date)} (Tanggal terima tidak boleh lebih awal dari tanggal SP)`;
      hintEl.classList.remove('hidden');
    }
  } else {
    editRcvDateEl.removeAttribute('min');
    if (hintEl) {
      hintEl.textContent = '';
      hintEl.classList.add('hidden');
    }
  }

  const itemsSec = document.getElementById('edit-rcv-items-section');
  const sumFields = document.getElementById('edit-rcv-summary-fields');

  if (Array.isArray(rcv.items) && rcv.items.length) {
    sumFields.classList.add('hidden');
    const rowsHtml = rcv.items.map((it, idx) => {
      const medRef = (state.medicines || []).find(m => String(m.id) === String(it.medicineId));
      const meta = getReceivingItemUnitMeta(it, medRef);
      const unitDisplay = meta.isPurchaseUnit
        ? `${escapeHtml(meta.displayUnit)} <span class="text-[10px] text-slate-400">(&times;${meta.factor})</span>`
        : escapeHtml(meta.displayUnit);

      let pesanDisplay = '-';
      let sisaDisplay = '-';
      if (linkedSp && Array.isArray(linkedSp.items)) {
        const spItem = linkedSp.items.find(i => String(i.medicineId) === String(it.medicineId)) ||
          linkedSp.items.find(i => String(i.name || '').trim().toLowerCase() === String(it.name || '').trim().toLowerCase());
        if (spItem) {
          const spInPurchase = isSpItemOrderedInPurchaseUnit(spItem, medRef);
          const orderedRaw = Number(spItem.qtyOrdered) || 0;
          const orderedBase = spInPurchase ? orderedRaw * meta.factor : orderedRaw;
          const otherRcvBase = (state.receivings || [])
            .filter(other => String(other.id) !== String(rcv.id) && String(other.spId || other.poId || '') === String(linkedSp.id))
            .reduce((acc, other) => {
              const found = (other.items || []).find(oi =>
                (oi.medicineId && String(oi.medicineId) === String(it.medicineId)) ||
                String(oi.name || '').trim().toLowerCase() === String(it.name || '').trim().toLowerCase()
              );
              return acc + (Number(found?.qtyReceived) || 0);
            }, 0);
          const remBeforeThisBase = Math.max(0, orderedBase - otherRcvBase);
          const orderedInItemUnit = meta.isPurchaseUnit ? +(orderedBase / meta.factor).toFixed(4) : orderedBase;
          const remInItemUnit = meta.isPurchaseUnit ? +(remBeforeThisBase / meta.factor).toFixed(4) : remBeforeThisBase;
          pesanDisplay = `${orderedInItemUnit.toLocaleString('id-ID')}`;
          sisaDisplay = `${remInItemUnit.toLocaleString('id-ID')}`;
        } else {
          pesanDisplay = '0';
          sisaDisplay = '0';
        }
      }

      const initDisc = Math.round(Math.min(100, Math.max(0, Number(meta.discountPct) || 0)) * 100) / 100;
      const initRowSubtotal = Math.round((Math.max(0, Number(meta.qtyInDisplayUnit) || 0)) * (Math.max(0, Number(meta.buyInDisplayUnit) || 0)) * (1 - initDisc / 100));
      const editBatchDisp = (String(it.batch || '').trim() === '-') ? '' : String(it.batch || '').trim();
      const editEdIso = normalizeExpiryIso(it.expiryDate || '');
      const editEdDisp = editEdIso ? (typeof isoToDDMMYYYY === 'function' ? isoToDDMMYYYY(editEdIso) : formatDateDDMMYYYY(editEdIso)) : '';
      return `
      <tr>
        <td class="py-2 px-2.5 font-semibold text-left col-med-name">${escapeHtml(it.name)}</td>
        <td class="py-2 px-2 tabular-nums text-slate-600 dark:text-slate-300 text-center">${pesanDisplay}</td>
        <td class="py-2 px-2 tabular-nums font-semibold text-amber-700 dark:text-amber-300 text-center">${sisaDisplay}</td>
        <td class="py-2 px-2 text-xs whitespace-nowrap text-center">${unitDisplay}</td>
        <td class="py-2 px-2 text-center">
          <input type="number" min="0" step="1" data-rcv-idx="${idx}" value="${meta.qtyInDisplayUnit}" oninput="refreshEditReceivingTotals(${idx})"
            class="edit-rcv-qty-input w-16 text-right rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-bold tabular-nums" />
        </td>
        <td class="py-2 px-2 text-center">
          <input type="number" min="0" data-rcv-buy-idx="${idx}" value="${meta.buyInDisplayUnit}" oninput="refreshEditReceivingTotals(${idx})"
            class="edit-rcv-buy-input w-24 text-right rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs tabular-nums" />
        </td>
        <td class="py-2 px-2 text-center whitespace-nowrap">
          <div class="inline-flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-1">
            <input type="number" min="0" max="100" step="0.1" data-rcv-disc-idx="${idx}" value="${initDisc}" oninput="refreshEditReceivingTotals(${idx})"
              class="edit-rcv-disc-input w-12 text-right bg-transparent text-xs tabular-nums focus:outline-none" />
            <span class="text-[11px] font-semibold text-slate-400 ml-0.5">%</span>
          </div>
        </td>
        <td class="py-2 px-2 text-center">
          <input type="text" data-rcv-batch-idx="${idx}" value="${escapeHtml(editBatchDisp)}" placeholder="Batch (-)"
            class="edit-rcv-batch-input w-24 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs" />
        </td>
        <td class="py-2 px-2">
          <span class="relative inline-flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1"><input type="text" inputmode="numeric" maxlength="10" placeholder="dd/mm/yyyy" title="Ketik dd/mm/yyyy atau mm/yy (otomatis akhir bulan)" data-ddmm-inline="1" data-rcv-ed-text-idx="${idx}" value="${escapeHtml(editEdDisp)}" data-init-iso="${escapeHtml(editEdIso)}" data-onchg="" oninput="onInlineDdmmInput(this)" onblur="onInlineDdmmChange(this)" class="w-[5.4rem] bg-transparent text-xs tabular-nums focus:outline-none" /><button type="button" onclick="openAdjacentDatePicker(this)" title="Pilih tanggal (dd/mm/yyyy)" class="ml-1 text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 shrink-0"><svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg></button><input type="date" style="position:absolute;opacity:0;pointer-events:none;width:1px;height:1px;" tabindex="-1" aria-hidden="true" data-rcv-ed-idx="${idx}" value="${escapeHtml(editEdIso)}" onchange="(function(el){const w=el.closest('span');const t=w?w.querySelector('input[data-ddmm-inline]'):null;if(t&&typeof isoToDDMMYYYY==='function')t.value=el.value?isoToDDMMYYYY(el.value):'';})(this)"
            class="edit-rcv-ed-input" /></span>
        </td>
        <td id="edit-rcv-row-subtotal-${idx}" class="py-2 px-2.5 text-right font-bold tabular-nums text-slate-800 dark:text-slate-100 whitespace-nowrap">
          ${formatRupiah(initRowSubtotal)}
        </td>
      </tr>
    `;
    }).join('');
    itemsSec.innerHTML = `
      <div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500">
              <th class="py-2 px-2.5 text-left col-med-name">Obat</th>
              <th class="py-2 px-2 text-center whitespace-nowrap">Pesan</th>
              <th class="py-2 px-2 text-center whitespace-nowrap">Sisa</th>
              <th class="py-2 px-2 text-center whitespace-nowrap">Satuan</th>
              <th class="py-2 px-2 text-center whitespace-nowrap">Qty Terima</th>
              <th class="py-2 px-2 text-center whitespace-nowrap">Harga Beli</th>
              <th class="py-2 px-2 text-center whitespace-nowrap">Diskon (%)</th>
              <th class="py-2 px-2 text-center whitespace-nowrap">Batch</th>
              <th class="py-2 px-2 text-center whitespace-nowrap">ED</th>
              <th class="py-2 px-2.5 text-right whitespace-nowrap">Jumlah</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800 text-xs">${rowsHtml}</tbody>
        </table>
      </div>
      <div class="flex items-center justify-end">
        <div class="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">
          <span class="text-slate-500 dark:text-slate-400">Total Penerimaan:</span>
          <strong id="edit-rcv-total-display" class="ml-1 text-sm font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">Rp 0</strong>
        </div>
      </div>
    `;
    if (typeof refreshEditReceivingTotals === 'function') {
      refreshEditReceivingTotals(-1);
    }
  } else {
    itemsSec.innerHTML = '';
    sumFields.classList.remove('hidden');
    document.getElementById('edit-rcv-qty').value = Number(rcv.totalQtyReceived) || 0;
    document.getElementById('edit-rcv-value').value = Number(rcv.totalPurchaseValue) || 0;
  }

  const hasItems = Array.isArray(rcv.items) && rcv.items.length > 0;
  const sumQtyEl = document.getElementById('edit-rcv-qty');
  const sumValEl = document.getElementById('edit-rcv-value');
  if (sumQtyEl) sumQtyEl.required = !hasItems;
  if (sumValEl) sumValEl.required = !hasItems;

  document.getElementById('recap-edit-rcv-modal').classList.remove('hidden');
}

function refreshEditReceivingTotals(targetIdx = -1) {
  const itemsSec = document.getElementById('edit-rcv-items-section');
  if (!itemsSec) return;
  const qtyInputs = itemsSec.querySelectorAll('.edit-rcv-qty-input');
  let grandTotal = 0;
  qtyInputs.forEach((qInp) => {
    const idx = parseInt(qInp.getAttribute('data-rcv-idx'), 10);
    if (!Number.isInteger(idx)) return;
    const bInp = itemsSec.querySelector(`.edit-rcv-buy-input[data-rcv-buy-idx="${idx}"]`);
    const dInp = itemsSec.querySelector(`.edit-rcv-disc-input[data-rcv-disc-idx="${idx}"]`);
    const qVal = parseReceivingNumericValue(qInp.value, true);
    const bVal = bInp ? parseReceivingNumericValue(bInp.value, false) : 0;
    const dVal = dInp ? Math.round(Math.min(100, Math.max(0, parseReceivingNumericValue(dInp.value, false))) * 100) / 100 : 0;
    const sub = qVal * bVal * (1 - dVal / 100);
    grandTotal += sub;
    if (targetIdx < 0 || targetIdx === idx) {
      const subEl = document.getElementById(`edit-rcv-row-subtotal-${idx}`);
      if (subEl) subEl.textContent = formatRupiah(Math.round(sub));
    }
  });
  const totalEl = document.getElementById('edit-rcv-total-display');
  if (totalEl) {
    totalEl.textContent = formatRupiah(grandTotal);
  }
}

function applyEditRcvDueDays(days) {
  const baseDate = document.getElementById('edit-rcv-date')?.value || getTodayISO();
  const dueEl = document.getElementById('edit-rcv-due-date');
  const dueDispEl = document.getElementById('edit-rcv-due-date-display');
  const nextIso = (typeof addDaysToIsoDate === 'function') ? addDaysToIsoDate(baseDate, days) : baseDate;
  if (dueEl) dueEl.value = nextIso;
  if (dueDispEl) {
    dueDispEl.value = typeof isoToDDMMYYYY === 'function' ? isoToDDMMYYYY(nextIso) : formatDateDDMMYYYY(nextIso);
  }
}

function clearEditRcvDueDate() {
  const dueEl = document.getElementById('edit-rcv-due-date');
  const dueDispEl = document.getElementById('edit-rcv-due-date-display');
  if (dueEl) dueEl.value = '';
  if (dueDispEl) dueDispEl.value = '';
}

function closeEditRcvModal() {
  document.getElementById('recap-edit-rcv-modal').classList.add('hidden');
}

function validateEditReceivingDateAgainstSp(rcv, newDateVal) {
  const spRefId = String(rcv?.spId || rcv?.poId || '').trim();
  if (!rcv || !spRefId || spRefId === '__MANUAL__' || spRefId === '-') return true;
  const linkedSp = (state.purchaseOrders || []).find(o => String(o.id) === spRefId);
  if (linkedSp && linkedSp.date && newDateVal && String(newDateVal).slice(0, 10) < String(linkedSp.date).slice(0, 10)) {
    showToast(
      `Tanggal penerimaan (${formatDateDDMMYYYY(newDateVal)}) tidak boleh lebih awal dari tanggal SP (${formatDateDDMMYYYY(linkedSp.date)}).`,
      'error'
    );
    return false;
  }
  return true;
}

let _rcvEditSaveInFlight = false;
async function saveEditedReceivingData() {
  if (_rcvEditSaveInFlight) return;
  _rcvEditSaveInFlight = true;
  try {
  const rcvId = String(document.getElementById('edit-rcv-id')?.value || '').trim();
  const rcv = (state.receivings || []).find(r => String(r.id) === rcvId);
  if (!rcv) {
    if (typeof showToast === 'function') showToast('Data penerimaan tidak ditemukan saat menyimpan perubahan.', 'error');
    return;
  }

  const nextDate = (typeof _syncRcvDateFromDisplay === 'function' ? _syncRcvDateFromDisplay('edit-rcv-date') : (document.getElementById('edit-rcv-date')?.value || '').trim()) || rcv.date;
  if (!validateEditReceivingDateAgainstSp(rcv, nextDate)) {
    return;
  }

  const oldSpId = rcv.spId || '';
  const oldInvoiceNo = String(rcv.invoiceNo || '').trim();
  const nextInvoiceNo = (document.getElementById('edit-rcv-invoice').value || '').trim() || oldInvoiceNo;

  const editDueElPre = document.getElementById('edit-rcv-due-date');
  const editDueDispElPre = document.getElementById('edit-rcv-due-date-display');
  let validatedDue = rcv.dueDate || '';
  if (editDueElPre || editDueDispElPre) {
    const dueTxt = String(editDueDispElPre?.value || '').trim();
    if (!dueTxt) {
      validatedDue = '';
    } else if (typeof ddmmyyyyToISO === 'function') {
      const parsedDue = ddmmyyyyToISO(dueTxt);
      if (!parsedDue) {
        showToast('Format Tanggal Jatuh Tempo tidak valid. Gunakan dd/mm/yyyy.', 'error');
        return;
      }
      validatedDue = parsedDue;
    } else if (editDueElPre && editDueElPre.value) {
      validatedDue = String(editDueElPre.value).trim().slice(0, 10);
    }
    if (validatedDue && nextDate && validatedDue < nextDate) {
      showToast(`Tanggal Jatuh Tempo (${formatDateDDMMYYYY(validatedDue)}) tidak boleh lebih awal dari Tanggal Terima (${formatDateDDMMYYYY(nextDate)}).`, 'error');
      return;
    }
  }

  const qtyInputsPre = [...document.querySelectorAll('.edit-rcv-qty-input')];
  if (qtyInputsPre.length && Array.isArray(rcv.items)) {
    let preTotalQtyBase = 0;
    const netDeltaByMed = new Map();
    for (const inp of qtyInputsPre) {
      const idx = parseInt(inp.getAttribute('data-rcv-idx'), 10);
      const item = rcv.items[idx];
      if (!item) continue;
      const med = (state.medicines || []).find(m => String(m.id) === String(item.medicineId));
      const meta = getReceivingItemUnitMeta(item, med);
      const rawQtyInput = Math.max(0, parseInt(inp.value, 10) || 0);
      const newQtyBase = meta.isPurchaseUnit ? rawQtyInput * meta.factor : rawQtyInput;
      const oldQtyBase = Math.max(0, Number(item.qtyReceived) || 0);
      preTotalQtyBase += newQtyBase;
      const diffB = newQtyBase - oldQtyBase;
      const midKey = String(item.medicineId || '');
      if (midKey && diffB !== 0) {
        netDeltaByMed.set(midKey, (netDeltaByMed.get(midKey) || 0) + diffB);
      }
    }
    if (preTotalQtyBase <= 0) {
      showToast('Total qty penerimaan minimal 1. Gunakan tombol Hapus bila ingin menghapus faktur penerimaan.', 'error');
      return;
    }
    const _fmtE1 = (v) => (Math.round(Math.max(0, Number(v) || 0) * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 });
    for (const [midKey, deltaB] of netDeltaByMed.entries()) {
      if (deltaB < -1e-6) {
        const med = (state.medicines || []).find(m => String(m.id) === midKey);
        if (!med) continue;
        const avail = Math.max(0, typeof getEffectiveMedicineStock === 'function' ? getEffectiveMedicineStock(med) : (Number(med.stock) || 0));
        if (avail + deltaB < -1e-6) {
          showToast(`Edit ditolak: stok "${med.name}" tinggal ${_fmtE1(avail)} ${typeof getMedSellUnitName === 'function' ? getMedSellUnitName(med) : (med.unit || '')}, tidak cukup untuk pengurangan ${_fmtE1(Math.abs(deltaB))}.`, 'error');
          return;
        }
      }
    }
  }

  rcv.date = nextDate;
  rcv.invoiceNo = nextInvoiceNo;
  const editStaffVal = (document.getElementById('edit-rcv-staff')?.value || '').trim();
  if (editStaffVal) rcv.staff = editStaffVal;
  const effectiveEditStaff = String(rcv.staff || '').trim()
    || (typeof getActiveSessionStaffName === 'function' ? getActiveSessionStaffName() : '')
    || (state?.settings?.apotekerName || 'Admin');
  rcv.dueDate = validatedDue;
  // Distributor/PBF dikunci bila berdasarkan SP; hanya boleh diubah untuk penerimaan input manual (tanpa SP)
  const _spRefSave = String(rcv.spId || rcv.poId || '').trim();
  const isManualRcvSave = !_spRefSave || _spRefSave === '__MANUAL__' || _spRefSave === '-';
  if (isManualRcvSave) {
    const editedManualSup = (document.getElementById('edit-rcv-supplier')?.value || '').trim();
    if (editedManualSup) rcv.supplier = editedManualSup;
  } else {
    const spForSup = (state.purchaseOrders || []).find(o => String(o.id) === String(rcv.spId));
    if (spForSup && spForSup.supplier) rcv.supplier = String(spForSup.supplier).trim();
  }

  const qtyInputs = [...document.querySelectorAll('.edit-rcv-qty-input')];
  if (qtyInputs.length && Array.isArray(rcv.items)) {
    const linkedSp = (rcv.spId && rcv.spId !== '__MANUAL__')
      ? (state.purchaseOrders || []).find(o => String(o.id) === String(rcv.spId))
      : null;
    if (linkedSp && Array.isArray(linkedSp.items)) {
      for (const inp of qtyInputs) {
        const idx = parseInt(inp.getAttribute('data-rcv-idx'), 10);
        const item = rcv.items[idx];
        if (!item) continue;
        const rawQtyInput = Math.max(0, parseInt(inp.value, 10) || 0);
        const spItem = linkedSp.items.find(i => String(i.medicineId) === String(item.medicineId)) ||
          linkedSp.items.find(i => String(i.name || '').trim().toLowerCase() === String(item.name || '').trim().toLowerCase());
        const med = (state.medicines || []).find(m => String(m.id) === String(item.medicineId));
        const meta = getReceivingItemUnitMeta(item, med);
        if (!spItem) {
          if (rawQtyInput > 0) {
            showToast(`Jumlah penerimaan "${item.name}" (${rawQtyInput}) melebihi jumlah SP (item tidak ada di ${linkedSp.id}).`, 'error');
            return;
          }
          continue;
        }
        const spInPurchase = isSpItemOrderedInPurchaseUnit(spItem, med);
        const orderedRaw = Number(spItem.qtyOrdered) || 0;
        const orderedBase = spInPurchase ? orderedRaw * meta.factor : orderedRaw;
        const orderedInItemUnit = meta.isPurchaseUnit ? +(orderedBase / meta.factor).toFixed(4) : orderedBase;

        const otherRcvQtyBase = (state.receivings || [])
          .filter(other => String(other.id) !== String(rcv.id) && String(other.spId || other.poId || '') === String(linkedSp.id))
          .reduce((acc, other) => {
            const found = (other.items || []).find(oi =>
              (oi.medicineId && String(oi.medicineId) === String(item.medicineId)) ||
              String(oi.name || '').trim().toLowerCase() === String(item.name || '').trim().toLowerCase()
            );
            return acc + (Number(found?.qtyReceived) || 0);
          }, 0);
        const newQtyBase = meta.isPurchaseUnit ? rawQtyInput * meta.factor : rawQtyInput;
        const maxRemInItemUnit = meta.isPurchaseUnit
          ? +(Math.max(0, orderedBase - otherRcvQtyBase) / meta.factor).toFixed(4)
          : Math.max(0, orderedBase - otherRcvQtyBase);
        if (otherRcvQtyBase + newQtyBase > orderedBase + 1e-6 || rawQtyInput > orderedInItemUnit + 1e-6) {
          showToast(`Jumlah penerimaan "${item.name}" (${rawQtyInput} ${meta.displayUnit}) tidak boleh melebihi sisa/jumlah Surat Pesanan (maks. ${maxRemInItemUnit} ${meta.displayUnit}).`, 'error');
          return;
        }
      }
    }

    let totalQtyBase = 0;
    let totalVal = 0;
    qtyInputs.forEach(inp => {
      const idx = parseInt(inp.getAttribute('data-rcv-idx'), 10);
      const item = rcv.items[idx];
      if (!item) return;

      const med = (state.medicines || []).find(m => String(m.id) === String(item.medicineId));
      const meta = getReceivingItemUnitMeta(item, med);

      const rawQtyInput = Math.max(0, parseInt(inp.value, 10) || 0);
      const buyInp = document.querySelector(`.edit-rcv-buy-input[data-rcv-buy-idx="${idx}"]`);
      const discInp = document.querySelector(`.edit-rcv-disc-input[data-rcv-disc-idx="${idx}"]`);
      const batchInp = document.querySelector(`.edit-rcv-batch-input[data-rcv-batch-idx="${idx}"]`);
      const edTextInp = document.querySelector(`input[data-rcv-ed-text-idx="${idx}"]`);
      const edDateInp = document.querySelector(`input[type="date"].edit-rcv-ed-input[data-rcv-ed-idx="${idx}"]`);

      const rawBuyInput = buyInp ? Math.max(0, Number(buyInp.value) || 0) : meta.buyInDisplayUnit;
      const discPct = discInp
        ? Math.round(Math.min(100, Math.max(0, parseReceivingNumericValue(discInp.value, false))) * 10) / 10
        : (Number(meta.discountPct) || 0);
      const newBatch = normalizeBatchCode(batchInp ? batchInp.value : (item.batch || '-'));
      let newEd = normalizeExpiryIso(item.expiryDate || '');
      if (edTextInp) {
        const txtTrim = String(edTextInp.value || '').trim();
        if (!txtTrim || txtTrim === '-') {
          newEd = '';
        } else if (typeof expiryTextToISO === 'function' || typeof ddmmyyyyToISO === 'function') {
          const parsedIso = typeof expiryTextToISO === 'function' ? expiryTextToISO(txtTrim) : ddmmyyyyToISO(txtTrim);
          if (parsedIso) newEd = parsedIso;
          else if (edDateInp && edDateInp.value) newEd = normalizeExpiryIso(edDateInp.value);
          else newEd = '';
        } else if (edDateInp) {
          newEd = normalizeExpiryIso(edDateInp.value);
        }
      } else if (edDateInp) {
        newEd = normalizeExpiryIso(edDateInp.value);
      }
      const savedEd = newEd || '-';

      const newQtyBase = meta.isPurchaseUnit ? rawQtyInput * meta.factor : rawQtyInput;
      const newGrossBuyBase = meta.isPurchaseUnit ? (rawBuyInput / meta.factor) : rawBuyInput;
      const newBuyBase = newGrossBuyBase * (1 - discPct / 100);

      const oldQtyBase = Math.max(0, Number(item.qtyReceived) || 0);
      const oldBatch = normalizeBatchCode(item.batch || '-');
      const oldEd = normalizeExpiryIso(item.expiryDate || '');
      const diffBase = newQtyBase - oldQtyBase;
      const batchOrEdChanged = (oldBatch.toLowerCase() !== newBatch.toLowerCase()) || (oldEd !== newEd);

      item.sourceUnit = meta.displayUnit;
      item.sourceQty = rawQtyInput;
      item.unitConversion = meta.factor;
      item.sellUnit = meta.sellUnit;
      item.rawBuyPrice = rawBuyInput;
      item.discountPct = discPct;
      item.qtyReceived = newQtyBase;
      item.buyPrice = newBuyBase;
      item.batch = newBatch;
      item.expiryDate = savedEd;

      if (med) {
        ensureMedicineBatches(med);
        if (oldQtyBase > 0 && (diffBase !== 0 || batchOrEdChanged)) {
          const oldEntry = med.batches.find(
            b => normalizeBatchCode(b.batch).toLowerCase() === oldBatch.toLowerCase() &&
                 normalizeExpiryIso(b.expiryDate) === oldEd
          ) || med.batches.find(
            b => normalizeBatchCode(b.batch).toLowerCase() === oldBatch.toLowerCase()
          );
          if (oldEntry) {
            oldEntry.qty = Math.max(0, (Number(oldEntry.qty) || 0) - oldQtyBase);
          } else if (Array.isArray(med.batches) && med.batches.length > 0) {
            med.batches[0].qty = Math.max(0, (Number(med.batches[0].qty) || 0) - oldQtyBase);
          }
          med.batches = med.batches.filter(b => (Number(b.qty) || 0) > 0);
        }
        if (newQtyBase > 0 && (diffBase !== 0 || batchOrEdChanged)) {
          // [v167] Tambah langsung ke med.batches tanpa memanggil ensureMedicineBatches di tengah transaksi
          const bClean = normalizeBatchCode(newBatch);
          const edClean = normalizeExpiryIso(newEd);
          const targetEntry = med.batches.find(
            b => normalizeBatchCode(b.batch).toLowerCase() === bClean.toLowerCase() &&
                 normalizeExpiryIso(b.expiryDate) === edClean
          );
          if (targetEntry) {
            targetEntry.qty = (Number(targetEntry.qty) || 0) + newQtyBase;
            if (newBuyBase > 0) targetEntry.buyPrice = newBuyBase;
          } else {
            med.batches.push({
              batch: bClean,
              expiryDate: edClean,
              qty: newQtyBase,
              buyPrice: newBuyBase > 0 ? newBuyBase : (Number(med.buyPrice) || 0)
            });
          }
        }
        if (typeof syncMedicinePrimaryBatchFromList === 'function') {
          syncMedicinePrimaryBatchFromList(med);
        } else {
          if (newBatch) med.batch = newBatch;
          if (newEd) med.expiryDate = newEd;
        }

        if (diffBase !== 0) {
          const _rStkEd = (typeof roundStockQty === 'function') ? roundStockQty : (v => Math.round((Number(v) || 0) * 10000) / 10000);
          med.stock = _rStkEd(Math.max(0, (Number(med.stock) || 0) + diffBase));
          logStockMovement(
            med.id,
            rcv.invoiceNo || rcv.id,
            diffBase > 0 ? 'Masuk' : 'Keluar',
            `Edit terima ${rcv.id}`,
            diffBase > 0 ? diffBase : 0,
            diffBase < 0 ? Math.abs(diffBase) : 0,
            med.stock,
            newBatch,
            savedEd,
            { staffName: effectiveEditStaff, supplier: rcv.supplier, date: rcv.date }
          );
        }
        if (batchOrEdChanged && Array.isArray(state.stockMovements)) {
          const refCandidates = [oldInvoiceNo, String(rcv.invoiceNo || '').trim(), String(rcv.id || '').trim()].filter(Boolean);
          state.stockMovements.forEach(mv => {
            if (String(mv.medicineId || '') !== String(med.id || '')) return;
            const mvRef = String(mv.ref || '').trim();
            const mvNotes = String(mv.notes || '').toLowerCase();
            const matchesRcv = refCandidates.includes(mvRef) || (rcv.id && mvNotes.includes(String(rcv.id).toLowerCase()));
            if (matchesRcv) {
              mv.batch = newBatch;
              mv.expiryDate = savedEd;
            }
          });
        }
        if (newGrossBuyBase > 0) {
          const prevGrossBuy = (Number(med.grossBuyPrice) > 0) ? Number(med.grossBuyPrice) : (Number(med.buyPrice) || 0);
          const prevSell = Number(med.sellPrice) || 0;
          med.buyPrice = newBuyBase;
          med.grossBuyPrice = newGrossBuyBase;
          if (med.priceMode !== 'manual') {
            med.sellPrice = computeStandardSellPrice(newGrossBuyBase, med.category);
          }
          recordSellPriceHistory(med, prevGrossBuy, newGrossBuyBase, prevSell, med.sellPrice, `Penerimaan PBF (${rcv.invoiceNo || 'Edit'})`, effectiveEditStaff);
        }
      }

      totalQtyBase += newQtyBase;
      totalVal += newQtyBase * newBuyBase;
    });
    rcv.totalQtyReceived = totalQtyBase;
    rcv.totalPurchaseValue = totalVal;
  } else {
    rcv.totalQtyReceived = Math.max(0, parseInt(document.getElementById('edit-rcv-qty').value, 10) || 0);
    rcv.totalPurchaseValue = Math.max(0, Number(document.getElementById('edit-rcv-value').value) || 0);
  }

  // Rekonsiliasi paidAmount & paymentStatus agar Laporan Hutang PBF, Arus Kas & Neraca tetap sinkron
  const _newTotRcv = Math.max(0, Number(rcv.totalPurchaseValue) || 0);
  const _curPayLow = String(rcv.paymentStatus || 'Lunas').trim().toLowerCase();
  if (_curPayLow === 'lunas' || _curPayLow === 'tunai') {
    if (rcv.paidAmount !== null && rcv.paidAmount !== undefined && rcv.paidAmount !== '') {
      rcv.paidAmount = _newTotRcv;
    }
  } else if (rcv.paidAmount !== null && rcv.paidAmount !== undefined && rcv.paidAmount !== '') {
    const _clampedPaid = Math.max(0, Math.min(_newTotRcv, Number(rcv.paidAmount) || 0));
    rcv.paidAmount = _clampedPaid;
    if (_newTotRcv > 0 && _clampedPaid >= _newTotRcv) {
      rcv.paymentStatus = 'Lunas';
    } else if (_clampedPaid > 0) {
      rcv.paymentStatus = 'Sebagian';
    } else {
      rcv.paymentStatus = 'Tempo';
    }
  }

  if (oldSpId && oldSpId !== rcv.spId) {
    syncPurchaseOrderFromReceivings(oldSpId);
  }
  if (rcv.spId) {
    syncPurchaseOrderFromReceivings(rcv.spId);
  }

  if (rcv.spId && String(rcvActiveContextKey || '') === String(rcv.spId)) {
    rcvActiveContextKey = null;
    rcvActiveRows = [];
  }
  if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();
  closeEditRcvModal();
  if (typeof refreshAllViews === 'function') {
    refreshAllViews(false);
  }
  try {
    if (typeof saveState === 'function') {
      await saveState();
    }
    if (typeof updateNotifBadge === 'function') updateNotifBadge(true);
    if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
    if (typeof window.loadShiftsView === 'function') window.loadShiftsView();
    if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
  } catch (err) {
    console.error('Gagal menyimpan perubahan penerimaan:', err);
    if (typeof showToast === 'function') {
      showToast('Perubahan tersimpan di layar, namun gagal menyinkronkan ke penyimpanan.', 'error');
    }
  }
  showToast(`Penerimaan ${rcv.id} diperbarui${rcv.spId && rcv.spId !== '__MANUAL__' ? ' & SP ' + rcv.spId + ' disesuaikan' : ''}.`);
  } finally {
    _rcvEditSaveInFlight = false;
  }
}

(function attachEditReceivingSubmit() {
  const formEl = document.getElementById('edit-rcv-form');
  if (formEl) {
    formEl.addEventListener('submit', function (e) {
      e.preventDefault();
      const rcvId = document.getElementById('edit-rcv-id')?.value || '';
      const rcv = (state.receivings || []).find(r => String(r.id) === String(rcvId));
      const nextDate = (typeof _syncRcvDateFromDisplay === 'function' ? _syncRcvDateFromDisplay('edit-rcv-date') : (document.getElementById('edit-rcv-date')?.value || '').trim()) || rcv?.date || '';
      if (!validateEditReceivingDateAgainstSp(rcv, nextDate)) {
        return;
      }
      requestConfirmAction(
        'Konfirmasi Simpan Perubahan Penerimaan',
        'Simpan perubahan data penerimaan obat ini dan sesuaikan Surat Pesanan terkait?',
        () => saveEditedReceivingData()
      );
    });
  }
})();

let _rcvDeleteInFlight = false;
async function deleteReceivingRecord(rcvId) {
  if (_rcvDeleteInFlight) return;
  _rcvDeleteInFlight = true;
  try {
    const idKey = String(rcvId || '').trim();
    const idx = (state.receivings || []).findIndex(r => String(r.id) === idKey);
    if (idx === -1) return;
    const rcv = state.receivings[idx];
    const linkedSpId = String(rcv.spId || rcv.poId || '').trim();
    const _fmtD1 = (v) => (Math.round(Math.max(0, Number(v) || 0) * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 });

    if (Array.isArray(rcv.items) && rcv.items.length) {
      const needByMed = new Map();
      rcv.items.forEach(it => {
        const mid = String(it?.medicineId || '');
        const q = Math.max(0, Number(it?.qtyReceived) || 0);
        if (mid && q > 0) needByMed.set(mid, (needByMed.get(mid) || 0) + q);
      });
      for (const [mid, reqQty] of needByMed.entries()) {
        const med = (state.medicines || []).find(m => String(m.id) === mid);
        if (!med) continue;
        const avail = Math.max(0, typeof getEffectiveMedicineStock === 'function' ? getEffectiveMedicineStock(med) : (Number(med.stock) || 0));
        if (reqQty > avail + 1e-6) {
          showToast(`Penerimaan ${idKey} tidak bisa dihapus: stok "${med.name}" tinggal ${_fmtD1(avail)} ${typeof getMedSellUnitName === 'function' ? getMedSellUnitName(med) : (med.unit || '')}, butuh tarik balik ${_fmtD1(reqQty)}.`, 'error');
          return;
        }
      }
    }

    const _rStkRcv = (typeof roundStockQty === 'function') ? roundStockQty : (v => Math.round((Number(v) || 0) * 10000) / 10000);
    if (Array.isArray(rcv.items)) {
      rcv.items.forEach(it => {
        const med = (state.medicines || []).find(m => String(m.id) === String(it.medicineId));
        const q = Math.max(0, Number(it.qtyReceived) || 0);
        if (med && q > 0) {
          ensureMedicineBatches(med);
          const bTarget = med.batches.find(
            b => normalizeBatchCode(b.batch).toLowerCase() === normalizeBatchCode(it.batch).toLowerCase() &&
                 normalizeExpiryIso(b.expiryDate) === normalizeExpiryIso(it.expiryDate)
          );
          if (bTarget && (Number(bTarget.qty) || 0) >= q) {
            bTarget.qty = _rStkRcv(Math.max(0, (Number(bTarget.qty) || 0) - q));
            med.batches = med.batches.filter(b => (Number(b.qty) || 0) > 1e-6);
            syncMedicinePrimaryBatchFromList(med);
          } else {
            deductMedicineBatchStockFefo(med, q);
          }
          med.stock = _rStkRcv(Math.max(0, (Number(med.stock) || 0) - q));
          logStockMovement(med.id, rcv.id, 'Keluar', `Hapus terima ${rcv.id}`, 0, q, med.stock, it.batch || '', it.expiryDate || '', { supplier: rcv.supplier || '' });
        }
      });
    }

    state.receivings.splice(idx, 1);

    if (linkedSpId && linkedSpId !== '__MANUAL__') {
      syncPurchaseOrderFromReceivings(linkedSpId);
      if (String(rcvActiveContextKey || '') === linkedSpId) {
        rcvActiveContextKey = null;
        rcvActiveRows = [];
      }
    }

    if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();
    refreshAllViews();
    try { await saveState(); } catch (_) {}
    refreshAllViews();
    if (typeof updateNotifBadge === 'function') updateNotifBadge(true);
    if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
    if (typeof window.loadShiftsView === 'function') window.loadShiftsView();
    if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
    showToast(`Penerimaan ${idKey} dihapus, stok & keuangan dikembalikan${linkedSpId && linkedSpId !== '__MANUAL__' ? ' & status SP diperbarui' : ''}.`);
  } finally {
    _rcvDeleteInFlight = false;
  }
}
