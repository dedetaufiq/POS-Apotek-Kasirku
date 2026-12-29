// =========================================================================
// receiving_rows.js — Modul Input, Ringkasan & Tabel Item Penerimaan (v74)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function parseReceivingNumericValue(val, isInt = false) {
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return 0;
    return isInt ? Math.max(0, Math.floor(val)) : Math.max(0, val);
  }
  let raw = String(val ?? '').trim();
  if (!raw) return 0;
  // Normalize Indonesian formatted numbers if pasted/entered (e.g. "10.000" or "10,5")
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(raw)) {
    raw = raw.replace(/\./g, '').replace(',', '.');
  } else {
    raw = raw.replace(/,/g, '.');
  }
  const num = isInt ? parseInt(raw, 10) : parseFloat(raw);
  if (!Number.isFinite(num)) return 0;
  return isInt ? Math.max(0, Math.floor(num)) : Math.max(0, num);
}

function clampReceivingDiscountPct(val) {
  const n = parseReceivingNumericValue(val, false);
  return Math.round(Math.min(100, Math.max(0, n)) * 10) / 10;
}
window.clampReceivingDiscountPct = clampReceivingDiscountPct;

function syncReceivingNumericInputsToState() {
  const tbody = document.getElementById('rcv-items-tbody');
  if (!tbody || !Array.isArray(rcvActiveRows)) return;
  tbody.querySelectorAll('input[data-rcv-idx][data-rcv-field]').forEach(inp => {
    const idx = parseInt(inp.getAttribute('data-rcv-idx'), 10);
    const field = inp.getAttribute('data-rcv-field');
    if (!Number.isInteger(idx) || !rcvActiveRows[idx]) return;
    if (field === 'qtyToReceive') {
      rcvActiveRows[idx].qtyToReceive = parseReceivingNumericValue(inp.value, true);
    } else if (field === 'buyPrice') {
      rcvActiveRows[idx].buyPrice = parseReceivingNumericValue(inp.value, false);
    } else if (field === 'discountPct') {
      rcvActiveRows[idx].discountPct = clampReceivingDiscountPct(inp.value);
    }
  });
}

function refreshReceivingRowAndTotal(idx = -1) {
  syncReceivingNumericInputsToState();
  const rows = Array.isArray(rcvActiveRows) ? rcvActiveRows : [];
  let grandTotal = 0;
  rows.forEach((row, rIdx) => {
    const q = parseReceivingNumericValue(row.qtyToReceive, true);
    const b = parseReceivingNumericValue(row.buyPrice, false);
    const disc = clampReceivingDiscountPct(row.discountPct);
    const lineAmt = q * b * (1 - disc / 100);
    grandTotal += lineAmt;
    if (idx < 0 || rIdx === idx) {
      const subEl = document.getElementById(`rcv-row-subtotal-${rIdx}`);
      if (subEl) {
        subEl.textContent = formatRupiah(Math.round(lineAmt));
      }
      const discHintEl = document.getElementById(`rcv-row-disc-hint-${rIdx}`);
      if (discHintEl) {
        if (disc > 0 && q > 0 && b > 0) {
          discHintEl.textContent = `Net ${formatRupiah(Math.round(b * (1 - disc / 100)))}`;
          discHintEl.classList.remove('hidden');
        } else {
          discHintEl.textContent = '';
          discHintEl.classList.add('hidden');
        }
      }
    }
  });
  const totalEl = document.getElementById('rcv-total-amount-display');
  if (totalEl) {
    totalEl.textContent = formatRupiah(grandTotal);
  }
  if (typeof updateReceivingPartialSummary === 'function') {
    updateReceivingPartialSummary();
  }
}

function onReceivingRowUnitModeChange(idx, nextMode) {
  syncReceivingNumericInputsToState();
  const row = Array.isArray(rcvActiveRows) ? rcvActiveRows[idx] : null;
  if (!row) return;
  const prevMode = row.rcvUnitMode === 'purchase' ? 'purchase' : 'sell';
  const normalizedNext = nextMode === 'purchase' ? 'purchase' : 'sell';
  const medRef = (state.medicines || []).find(m => String(m.id) === String(row.medicineId));
  const fac = Math.max(1, Number(row.unitConversion) || (medRef ? getMedUnitFactor(medRef) : 1));
  if (prevMode !== normalizedNext && fac > 1) {
    const curBuy = parseReceivingNumericValue(row.buyPrice, false);
    if (normalizedNext === 'purchase') {
      row.buyPrice = Math.round(curBuy * fac);
    } else {
      row.buyPrice = Math.round(curBuy / fac);
    }
  }
  row.rcvUnitMode = normalizedNext;
  renderReceivingItemsTable();
}

function updateReceivingRowField(idx, field, val, shouldClamp = true) {
  if (!Array.isArray(rcvActiveRows) || !rcvActiveRows.length) {
    const fallbackSpId = document.getElementById('rcv-sp-select')?.value || '__MANUAL__';
    rcvActiveContextKey = fallbackSpId;
    rcvActiveRows = buildReceivingRowsForContext(fallbackSpId);
  }
  if (!Array.isArray(rcvActiveRows) || !rcvActiveRows[idx]) return;
  if (field === 'qtyToReceive') {
    const parsed = parseReceivingNumericValue(val, true);
    const spId = document.getElementById('rcv-sp-select')?.value || rcvActiveContextKey || '__MANUAL__';
    const row = rcvActiveRows[idx];
    if (spId && spId !== '__MANUAL__') {
      const sp = (state.purchaseOrders || []).find(o => String(o.id) === String(spId));
      const spItem = sp && Array.isArray(sp.items) ? sp.items.find(i => String(i.medicineId) === String(row.medicineId)) : null;
      const med = (state.medicines || []).find(m => String(m.id) === String(row.medicineId));
      if (!spItem || row.isManualExtra) {
        rcvActiveRows[idx].qtyToReceive = 0;
        renderReceivingItemsTable();
        showToast(`"${row.name}" tidak ada pada ${spId} dan tidak dapat diterima melebihi SP.`, 'error');
        return;
      }
      const maxAllowed = Math.floor(Math.min(
        getSpItemRemainingInReceivingUnit(spItem, med, row),
        getSpItemOrderedInReceivingUnit(spItem, med, row)
      ));
      if (parsed > maxAllowed && shouldClamp) {
        rcvActiveRows[idx].qtyToReceive = maxAllowed;
        renderReceivingItemsTable();
        showToast(`Jumlah terima "${row.name}" tidak boleh melebihi sisa/jumlah SP (maks. ${maxAllowed} ${row.rcvUnitMode === 'purchase' ? getMedPurchaseUnitName(med) : (spItem.unit || med?.unit || 'Strip')}).`, 'error');
        return;
      }
    }
    rcvActiveRows[idx].qtyToReceive = parsed;
  } else if (field === 'buyPrice') {
    rcvActiveRows[idx].buyPrice = parseReceivingNumericValue(val, false);
  } else if (field === 'discountPct') {
    const d = clampReceivingDiscountPct(val);
    rcvActiveRows[idx].discountPct = d;
    if (shouldClamp) {
      const inp = document.querySelector(`#rcv-items-tbody input[data-rcv-idx="${idx}"][data-rcv-field="discountPct"]`);
      if (inp && Number(inp.value) !== d) inp.value = String(d);
    }
  } else if (field === 'batch') {
    const cleanB = String(val || '').trim();
    rcvActiveRows[idx].batch = cleanB === '-' ? '' : cleanB;
  } else if (field === 'expiryDate') {
    rcvActiveRows[idx].expiryDate = normalizeExpiryIso(val);
  }
  refreshReceivingRowAndTotal(idx);
}

// [v181] Delegasi capture global pada document dihapus karena seluruh input baris penerimaan
// dan input manual sudah memiliki handler inline eksplisit (mencegah eksekusi & toast ganda).

function removeReceivingRow(idx) {
  syncReceivingNumericInputsToState();
  if (idx < 0 || idx >= rcvActiveRows.length) return;
  rcvActiveRows.splice(idx, 1);
  renderReceivingItemsTable();
}

function syncReceivingManualPanelVisibility(spId) {
  const panel = document.getElementById('rcv-manual-panel');
  if (!panel) return;
  const isManual = (spId || document.getElementById('rcv-sp-select')?.value || '__MANUAL__') === '__MANUAL__';
  panel.classList.toggle('hidden', !isManual);
}

function updateReceivingPartialSummary() {
  const hintEl = document.getElementById('rcv-partial-hint');
  if (!hintEl) return;
  const spId = document.getElementById('rcv-sp-select')?.value || rcvActiveContextKey || '__MANUAL__';
  if (!spId || spId === '__MANUAL__') {
    hintEl.innerHTML = 'Mode <strong>Tanpa SP / Input Manual</strong>: tambahkan item obat lalu klik <strong>Simpan Penerimaan</strong>.';
    return;
  }
  const sp = (state.purchaseOrders || []).find(o => String(o.id) === String(spId));
  if (!sp) return;
  const rows = Array.isArray(rcvActiveRows) ? rcvActiveRows : [];
  let totalRem = 0;
  let totalRcvNow = 0;
  let activeItemCount = 0;
  rows.forEach(r => {
    const rem = Math.max(0, Number(r.remaining) || 0);
    const qNow = parseReceivingNumericValue(r.qtyToReceive, true);
    totalRem += rem;
    totalRcvNow += qNow;
    if (qNow > 0) activeItemCount += 1;
  });
  const willBePartial = totalRcvNow > 0 && totalRcvNow < totalRem;
  const modeBadge = totalRcvNow <= 0
    ? '<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">Belum ada qty terima</span>'
    : (willBePartial
        ? '<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300">Status SP: Diterima Sebagian</span>'
        : '<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300">Status SP: Selesai Diterima</span>');
  hintEl.innerHTML = `${modeBadge} <span class="ml-1">Terima sekarang: <strong>${totalRcvNow.toLocaleString('id-ID')}</strong> (${activeItemCount} item) dari sisa SP <strong>${totalRem.toLocaleString('id-ID')}</strong>.</span>`;
}

function syncReceivingSupplierLock(spIdOverride) {
  const spId = spIdOverride !== undefined
    ? String(spIdOverride || '__MANUAL__')
    : (document.getElementById('rcv-sp-select')?.value || '__MANUAL__');
  const supInp = document.getElementById('rcv-supplier-input');
  if (!supInp) return;
  if (spId !== '__MANUAL__') {
    const sp = (state.purchaseOrders || []).find(o => String(o.id) === String(spId));
    if (sp) {
      const spSup = String(sp.supplier || '').trim();
      if (spSup && supInp.tagName === 'SELECT' && ![...supInp.options].some(o => o.value === spSup)) {
        const opt = document.createElement('option');
        opt.value = spSup;
        opt.textContent = spSup;
        supInp.appendChild(opt);
      }
      supInp.value = spSup;
    }
    supInp.disabled = true;
    supInp.classList.add('opacity-75', 'cursor-not-allowed', 'bg-slate-100', 'dark:bg-slate-800/70');
    supInp.title = 'Distributor mengikuti Surat Pesanan (SP). Untuk mengubah distributor, ubah lewat menu Surat Pesanan.';
  } else {
    supInp.disabled = false;
    supInp.classList.remove('opacity-75', 'cursor-not-allowed', 'bg-slate-100', 'dark:bg-slate-800/70');
    supInp.title = 'Pilih Distributor / PBF untuk penerimaan manual tanpa SP';
  }
}
window.syncReceivingSupplierLock = syncReceivingSupplierLock;

function onReceivingSpSelectionChange() {
  const spId = document.getElementById('rcv-sp-select')?.value || '__MANUAL__';
  syncReceivingSupplierLock(spId);
  syncReceivingManualPanelVisibility(spId);
  rcvActiveContextKey = spId;
  rcvActiveRows = buildReceivingRowsForContext(spId);
  renderReceivingItemsTable();
}

function renderReceivingItemsTable() {
  syncReceivingManualPanelVisibility();
  const tbody = document.getElementById('rcv-items-tbody');
  if (!tbody) return;

  if (!Array.isArray(rcvActiveRows) || !rcvActiveRows.length) {
    tbody.innerHTML = `<tr><td colspan="10" class="py-5 text-center text-xs text-slate-400">Pilih SP atau gunakan "Tambah Item Obat Manual" di atas.</td></tr>`;
    refreshReceivingRowAndTotal(-1);
    return;
  }

  const activeSpId = document.getElementById('rcv-sp-select')?.value || rcvActiveContextKey || '__MANUAL__';
  const activeSpObj = (activeSpId && activeSpId !== '__MANUAL__')
    ? (state.purchaseOrders || []).find(o => String(o.id) === String(activeSpId))
    : null;

  tbody.innerHTML = rcvActiveRows.map((it, idx) => {
    const medRef = (state.medicines || []).find(m => String(m.id) === String(it.medicineId));
    if (activeSpObj && !it.isManualExtra) {
      const spItemRef = (activeSpObj.items || []).find(i => String(i.medicineId) === String(it.medicineId));
      if (spItemRef) {
        it.qtyOrdered = getSpItemOrderedInReceivingUnit(spItemRef, medRef, it);
        it.remaining = Math.max(0, getSpItemRemainingInReceivingUnit(spItemRef, medRef, it));
      }
    }
    const spItemForRow = activeSpObj && !it.isManualExtra ? (activeSpObj.items || []).find(i => String(i.medicineId) === String(it.medicineId)) : null;
    const facForRow = typeof getEffectiveUnitFactorForSpItem === 'function' ? getEffectiveUnitFactorForSpItem(spItemForRow, medRef) : getMedUnitFactor(medRef);
    const isPurchRow = (it.rcvUnitMode === 'purchase') && facForRow > 1;
    const rowQty = parseReceivingNumericValue(it.qtyToReceive, true);
    const rowBuy = parseReceivingNumericValue(it.buyPrice, false);
    const rowDisc = clampReceivingDiscountPct(it.discountPct);
    const rowLineNet = Math.round(rowQty * rowBuy * (1 - rowDisc / 100));
    const grossBaseForSell = isPurchRow ? (rowBuy / facForRow) : rowBuy;
    const isPriceManual = medRef && medRef.priceMode === 'manual';
    const curSell = medRef ? (Number(medRef.sellPrice) || 0) : 0;
    const projSell = medRef
      ? (isPriceManual ? curSell : computeStandardSellPrice(grossBaseForSell, medRef.category))
      : 0;
    const sellDiff = projSell - curSell;
    const badgeHtml = isPriceManual
      ? '<span class="ml-1.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300">Harga Manual</span>'
      : (sellDiff !== 0
          ? `<span class="ml-1.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${sellDiff > 0 ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300' : 'bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-300'}">Jual ${sellDiff > 0 ? '+' : ''}${formatRupiah(sellDiff)}</span>`
          : '');
    const rowBatchDisp = (String(it.batch || '').trim() === '-') ? '' : String(it.batch || '').trim();
    const rowEdIso = normalizeExpiryIso(it.expiryDate || '');
    const rowEdDisp = rowEdIso ? (typeof isoToDDMMYYYY === 'function' ? isoToDDMMYYYY(rowEdIso) : formatDateDDMMYYYY(rowEdIso)) : '';
    return `
    <tr>
      <td class="py-2 px-2.5 font-semibold text-left col-med-name">
        ${escapeHtml(it.name)}
        ${it.isManualExtra ? '<span class="ml-1.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">Manual</span>' : ''}
        ${badgeHtml}
      </td>
      <td class="py-2 px-2 tabular-nums text-center">${(Math.round((Number(it.qtyOrdered) || 0) * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 })}</td>
      <td class="py-2 px-2 tabular-nums font-semibold text-center">${(Math.round((Number(it.remaining) || 0) * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 })}</td>
      <td class="py-2 px-2 whitespace-nowrap text-center">
        ${(() => {
          const spItemForSel = spItemForRow;
          const fac = facForRow;
          const pUnit = escapeHtml(getMedPurchaseUnitName(medRef));
          const sUnit = escapeHtml(getMedSellUnitName(medRef));
          const mode = it.rcvUnitMode === 'purchase' ? 'purchase' : 'sell';
          if (spItemForSel || it.lockedToSpUnit) {
            const rawSpU = String(spItemForSel?.unit || '').trim();
            const isPurchaseMode = mode === 'purchase' && fac > 1;
            const spUnitText = isPurchaseMode
              ? ((rawSpU && rawSpU.toLowerCase() !== String(getMedSellUnitName(medRef)).toLowerCase())
                  ? escapeHtml(rawSpU)
                  : `${pUnit} (×${fac})`)
              : (rawSpU ? escapeHtml(rawSpU) : sUnit);
            return `<span class="inline-block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mr-1">${spUnitText}</span>`;
          }
          if (!medRef || fac <= 1) return `<span class="text-[11px] text-slate-500 mr-1">${sUnit}</span>`;
          return `<select onchange="onReceivingRowUnitModeChange(${idx}, this.value)" class="mr-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-1 text-[11px] font-semibold">
            <option value="sell" ${mode === 'sell' ? 'selected' : ''}>${sUnit}</option>
            <option value="purchase" ${mode === 'purchase' ? 'selected' : ''}>${pUnit} (×${fac})</option>
          </select>`;
        })()}
        <input type="number" min="0" data-rcv-idx="${idx}" data-rcv-field="qtyToReceive" value="${rowQty}" oninput="updateReceivingRowField(${idx}, 'qtyToReceive', this.value, false)" onchange="updateReceivingRowField(${idx}, 'qtyToReceive', this.value, true)"
          class="w-16 text-right rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-bold tabular-nums" />
      </td>
      <td class="py-2 px-2 text-center">
        <input type="number" min="0" data-rcv-idx="${idx}" data-rcv-field="buyPrice" value="${rowBuy}" oninput="updateReceivingRowField(${idx}, 'buyPrice', this.value, false)" onchange="updateReceivingRowField(${idx}, 'buyPrice', this.value, true)"
          class="w-24 text-right rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs tabular-nums" />
      </td>
      <td class="py-2 px-2 text-center whitespace-nowrap">
        <div class="inline-flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-1">
          <input type="number" min="0" max="100" step="0.1" data-rcv-idx="${idx}" data-rcv-field="discountPct" value="${rowDisc}" oninput="updateReceivingRowField(${idx}, 'discountPct', this.value, false)" onchange="updateReceivingRowField(${idx}, 'discountPct', this.value, true)"
            class="w-12 text-right bg-transparent text-xs tabular-nums focus:outline-none" />
          <span class="text-[11px] font-semibold text-slate-400 ml-0.5">%</span>
        </div>
      </td>
      <td class="py-2 px-2 text-center">
        <input type="text" data-rcv-batch-input="1" value="${escapeHtml(rowBatchDisp)}" oninput="updateReceivingRowField(${idx}, 'batch', this.value)" placeholder="Batch (-)"
          class="w-24 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs" />
      </td>
      <td class="py-2 px-2">
        <span class="relative inline-flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1"><input type="text" inputmode="numeric" maxlength="10" placeholder="dd/mm/yyyy" title="Ketik dd/mm/yyyy atau mm/yy (otomatis akhir bulan)" data-ddmm-inline="1" value="${escapeHtml(rowEdDisp)}" data-init-iso="${escapeHtml(rowEdIso)}" data-onchg="updateReceivingRowField(${idx}, &apos;expiryDate&apos;, this.value)" oninput="onInlineDdmmInput(this)" onblur="onInlineDdmmChange(this)" class="w-[5.4rem] bg-transparent text-xs tabular-nums focus:outline-none" /><button type="button" onclick="openAdjacentDatePicker(this)" title="Pilih tanggal (dd/mm/yyyy)" class="ml-1 text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 shrink-0"><svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg></button><input type="date" style="position:absolute;opacity:0;pointer-events:none;width:1px;height:1px;" tabindex="-1" aria-hidden="true" value="${escapeHtml(rowEdIso)}" onchange="(function(el){const w=el.closest('span');const t=w?w.querySelector('input[data-ddmm-inline]'):null;if(t&&typeof isoToDDMMYYYY==='function')t.value=el.value?isoToDDMMYYYY(el.value):'';updateReceivingRowField(${idx}, 'expiryDate', el.value);})(this)" /></span>
      </td>
      <td class="py-2 px-2.5 text-right tabular-nums whitespace-nowrap">
        <div id="rcv-row-subtotal-${idx}" class="font-bold text-slate-800 dark:text-slate-100">${formatRupiah(rowLineNet)}</div>
        <div id="rcv-row-disc-hint-${idx}" class="text-[10px] text-emerald-600 dark:text-emerald-400 ${rowDisc > 0 && rowQty > 0 && rowBuy > 0 ? '' : 'hidden'}">${rowDisc > 0 && rowQty > 0 && rowBuy > 0 ? 'Net ' + formatRupiah(Math.round(rowBuy * (1 - rowDisc / 100))) : ''}</div>
      </td>
      <td class="py-2 px-2 text-center">
        ${iconActionBtn('Hapus Baris', 'text-rose-600', `removeReceivingRow(${idx})`, ICON_DELETE)}
      </td>
    </tr>
  `;
  }).join('');
  refreshReceivingRowAndTotal(-1);
}
