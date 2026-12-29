// =========================================================================
// inventory_crud.js — Modul Tabel Inventaris, Modal & CRUD Master Obat (v208)
// =========================================================================

function _invFmtStock1(val) {
  const r = Math.round(Math.max(0, Number(val) || 0) * 10) / 10;
  return r.toLocaleString('id-ID', { maximumFractionDigits: 1 });
}

function _invMatchesMedicineQuery(m, q) {
  if (!q) return true;
  if (
    String(m.name || '').toLowerCase().includes(q) ||
    String(m.sku || '').toLowerCase().includes(q) ||
    String(m.category || '').toLowerCase().includes(q) ||
    String(m.batch || '').toLowerCase().includes(q) ||
    String(m.activeIngredient || '').toLowerCase().includes(q) ||
    String(m.notes || '').toLowerCase().includes(q)
  ) return true;
  if (Array.isArray(m.batches) && m.batches.some(b => (Number(b?.qty) || 0) > 0 && String(b?.batch || '').toLowerCase().includes(q))) {
    return true;
  }
  return false;
}
window._invMatchesMedicineQuery = _invMatchesMedicineQuery;

function _invSortMedicines(arr, sortMode) {
  if (!sortMode || sortMode === 'default') return arr;
  const copy = [...arr];
  const getEd = (m) => {
    const ed = (typeof getMedEarliestActiveExpiry === 'function')
      ? getMedEarliestActiveExpiry(m)
      : String(m?.expiryDate || '').trim().slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(ed) ? ed : '9999-12-31';
  };
  if (sortMode === 'name_asc') {
    copy.sort((a, b) => String(a?.name || '').localeCompare(String(b?.name || ''), 'id'));
  } else if (sortMode === 'stock_asc') {
    copy.sort((a, b) => (Number(a?.stock) || 0) - (Number(b?.stock) || 0));
  } else if (sortMode === 'stock_desc') {
    copy.sort((a, b) => (Number(b?.stock) || 0) - (Number(a?.stock) || 0));
  } else if (sortMode === 'ed_asc') {
    copy.sort((a, b) => getEd(a).localeCompare(getEd(b)) || String(a?.name || '').localeCompare(String(b?.name || ''), 'id'));
  } else if (sortMode === 'value_desc') {
    copy.sort((a, b) => ((Number(b?.stock) || 0) * (Number(b?.buyPrice) || 0)) - ((Number(a?.stock) || 0) * (Number(a?.buyPrice) || 0)));
  }
  return copy;
}
window._invSortMedicines = _invSortMedicines;

function resetInventoryFilters() {
  const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  setV('inv-search', '');
  setV('inv-category-filter', '');
  setV('inv-status-filter', '');
  setV('inv-pricemode-filter', '');
  setV('inv-sort-select', 'default');
  if (typeof window.renderInventoryTable === 'function') window.renderInventoryTable();
}
window.resetInventoryFilters = resetInventoryFilters;

function renderInventoryTable() {
  const q = (document.getElementById('inv-search')?.value || '').toLowerCase().trim();
  const cat = document.getElementById('inv-category-filter')?.value || '';
  const statusFilter = document.getElementById('inv-status-filter')?.value || '';
  const priceModeFilter = document.getElementById('inv-pricemode-filter')?.value || '';
  const sortMode = document.getElementById('inv-sort-select')?.value || 'default';

  const filtered = _invSortMedicines((state.medicines || []).filter(m => {
    const st = getStockStatus(m).label;
    const pMode = m.priceMode === 'manual' ? 'manual' : 'auto';
    const matchQ = _invMatchesMedicineQuery(m, q);
    const matchCat = !cat || m.category === cat;
    const matchSt = !statusFilter || st === statusFilter;
    const matchPm = !priceModeFilter || pMode === priceModeFilter;
    return matchQ && matchCat && matchSt && matchPm;
  }), sortMode);

  const sumEl = document.getElementById('inv-filter-summary');
  if (sumEl) {
    const totVal = filtered.reduce((s, m) => s + (Math.max(0, Number(m?.stock) || 0) * Math.max(0, Number(m?.buyPrice) || 0)), 0);
    sumEl.innerHTML = `Menampilkan <b>${filtered.length.toLocaleString('id-ID')}</b> dari <b>${(state.medicines || []).length.toLocaleString('id-ID')}</b> obat • Nilai Stok (HPP): <b class="text-slate-700 dark:text-slate-200">${formatRupiah(Math.round(totVal))}</b>`;
  }

  const tbody = document.getElementById('inventory-tbody');
  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="10" class="py-6 text-center text-xs text-slate-400">Tidak ada obat.</td></tr>`;
    return;
  }

  const ICON_STOCK_CARD = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"/></svg>`;
  const ICON_BARCODE = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" d="M3 5v14M7 5v14M10 5v14M14 5v14M17 5v14M21 5v14"/></svg>`;

  tbody.innerHTML = filtered.map(rawM => {
    const effStock = typeof getEffectiveMedicineStock === 'function' ? getEffectiveMedicineStock(rawM) : (Number(rawM.stock) || 0);
    if (typeof reconcileMedicineBatchesToStock === 'function') {
      reconcileMedicineBatchesToStock(rawM, effStock);
    }
    const m = { ...rawM, stock: effStock, batches: Array.isArray(rawM.batches) ? rawM.batches : rawM.batches };
    const st = getStockStatus(m);
    const isManual = String(m.priceMode || '').toLowerCase() === 'manual';
    const modeBadge = isManual
      ? `<span class="inline-block mt-0.5 px-1.5 py-0.2 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">Manual</span>`
      : `<span class="inline-block mt-0.5 px-1.5 py-0.2 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">Otomatis</span>`;
    const dispEd = (typeof getMedEarliestActiveExpiry === 'function' ? getMedEarliestActiveExpiry(m) : '') || m.expiryDate || '';
    const activeBatchCnt = Array.isArray(m.batches) ? m.batches.filter(b => (Number(b?.qty) || 0) > 0).length : 0;
    const batchSub = activeBatchCnt > 1 ? `<div class="text-[10px] text-slate-400">${activeBatchCnt} batch</div>` : '';
    const safeIdJs = escapeJsAttr(m.id);
    const safeNameJs = escapeJsAttr(m.name);
    const safeSkuJs = escapeJsAttr(m.sku);
    return `
      <tr>
        <td class="py-2.5 pr-2 font-mono text-xs font-semibold text-center">${escapeHtml(m.sku)}</td>
        <td class="py-2.5 px-2 font-semibold text-slate-900 dark:text-white text-left col-med-name">
          <div>${escapeHtml(m.name)}</div>
          ${String(m.notes || '').trim() ? `<div class="text-[11px] font-normal text-slate-500 dark:text-slate-400 mt-0.5">${escapeHtml(String(m.notes).trim())}</div>` : ''}
        </td>
        <td class="py-2.5 px-2 text-xs text-center">${escapeHtml(m.category || '-')}</td>
        <td class="py-2.5 px-2 text-xs text-center">
          <div>${escapeHtml(m.unit || 'Strip')}</div>
          ${getMedUnitFactor(m) > 1 ? `<div class="text-[10px] text-slate-400">1 ${escapeHtml(getMedPurchaseUnitName(m))} = ${getMedUnitFactor(m)} ${escapeHtml(m.unit || 'Strip')}</div>` : ''}
        </td>
        <td class="py-2.5 px-2 font-bold tabular-nums text-center">
          <div>${_invFmtStock1(effStock)} <span class="text-[11px] font-semibold text-slate-500 dark:text-slate-400">${escapeHtml(m.unit || 'Strip')}</span></div>
          ${formatDetailedStockSubHtml(m, effStock)}
        </td>
        <td class="py-2.5 px-2 tabular-nums text-xs text-center">${formatRupiah(m.buyPrice)}</td>
        <td class="py-2.5 px-2 tabular-nums text-center">
          <div class="font-bold text-brand-700 dark:text-brand-400">${formatRupiah(m.sellPrice)}</div>
          <div>${modeBadge}</div>
        </td>
        <td class="py-2.5 px-2 text-xs tabular-nums text-center"><div>${escapeHtml(formatDateDDMMYYYY(dispEd))}</div>${batchSub}</td>
        <td class="py-2.5 px-2 text-center"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${st.badgeClass}">${escapeHtml(st.label)}</span></td>
        <td class="py-2.5 pl-2 whitespace-nowrap space-x-1 text-center">
          ${iconActionBtn('Barcode SKU', 'text-slate-600 dark:text-slate-300', `openBarcodePrintModal('${safeIdJs}')`, ICON_BARCODE)}
          ${iconActionBtn('Kartu Stok', 'text-emerald-600', `openMedicineStockCard('${safeIdJs}')`, ICON_STOCK_CARD)}
          ${iconActionBtn('Edit', 'text-sky-600', `requestConfirmAction('Konfirmasi Ubah Obat', 'Buka form ubah/edit untuk ${safeNameJs} (${safeSkuJs})?', () => openMedicineModal('${safeIdJs}'), 'warning')`, ICON_EDIT)}
          ${iconActionBtn('Hapus', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus Obat', 'Hapus obat ${safeNameJs} (${safeSkuJs})?', () => deleteMedicine('${safeIdJs}'), 'danger')`, ICON_DELETE)}
        </td>
      </tr>
    `;
  }).join('');
}

function setMedicineEditLockState(isLocked) {
  const skuEl = document.getElementById('med-sku');
  const stockEl = document.getElementById('med-stock');
  const locked = Boolean(isLocked);

  if (skuEl) {
    skuEl.readOnly = true;
    skuEl.setAttribute('readonly', 'readonly');
    skuEl.classList.add('cursor-not-allowed');
  }
  if (stockEl) {
    stockEl.readOnly = locked;
    stockEl.disabled = locked;
    stockEl.classList.toggle('opacity-70', locked);
    stockEl.classList.toggle('cursor-not-allowed', locked);
  }
}

function openMedicineModal(medId = null) {
  populateCategoryDropdowns();
  document.getElementById('medicine-form').reset();
  const stagedIdxEl = document.getElementById('med-edit-staged-idx');
  if (stagedIdxEl) stagedIdxEl.value = '';

  if (medId) {
    const med = (state.medicines || []).find(m => String(m.id) === String(medId));
    if (!med) return;
    document.getElementById('med-modal-title').textContent = 'Edit Obat';
    document.getElementById('med-edit-id').value = med.id;
    document.getElementById('med-sku').value = med.sku || '';
    if (typeof window.refreshMedModalBarcodePreview === 'function') window.refreshMedModalBarcodePreview(med.sku || '', true);
    document.getElementById('med-name').value = med.name || '';
    document.getElementById('med-category').value = med.category || state.categories[0]?.name || '';
    document.getElementById('med-unit').value = med.unit || 'Strip';
    document.getElementById('med-purchase-unit').value = med.purchaseUnit || 'Box';
    document.getElementById('med-unit-conv').value = Math.max(1, parseInt(med.unitConversion, 10) || 1);
    document.getElementById('med-stock').value = Math.round(Math.max(0, Number(med.stock) || 0) * 10) / 10;
    updateMedicineModalMinMaxPreview(med);
    document.getElementById('med-expiry').value = med.expiryDate || '';
    if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('med-expiry');
    document.getElementById('med-buy-price').value = Number(med.buyPrice) || 0;
    document.getElementById('med-price-mode').value = med.priceMode || 'auto';
    document.getElementById('med-sell-price').value = Number(med.sellPrice) || 0;
    document.getElementById('med-batch').value = (med.batch && med.batch !== '-') ? med.batch : '';
    document.getElementById('med-notes').value = med.notes || '';
    setMedicineEditLockState(true);
    onMedicinePricingInputChange(false);
  } else {
    setMedicineEditLockState(false);
    document.getElementById('med-modal-title').textContent = 'Tambah Obat';
    document.getElementById('med-edit-id').value = '';
    if (typeof window.refreshMedModalBarcodePreview === 'function') window.refreshMedModalBarcodePreview('', false);
    document.getElementById('med-sku').value = generateNextSku();
    document.getElementById('med-category').value = state.categories[0]?.name || 'Obat Bebas';
    document.getElementById('med-unit').value = 'Strip';
    document.getElementById('med-purchase-unit').value = 'Box';
    document.getElementById('med-unit-conv').value = 1;
    document.getElementById('med-price-mode').value = 'auto';
    updateMedicineModalMinMaxPreview(null);
    if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('med-expiry');
    onMedicinePricingInputChange(true);
  }

  if (typeof checkManualMedicineDuplicateName === 'function') {
    checkManualMedicineDuplicateName();
  }
  document.getElementById('medicine-modal').classList.remove('hidden');
}

function normalizeMedicineNameKey(rawName) {
  return String(rawName || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

function findDuplicateMedicineByName(rawName, excludeMedId = '') {
  const targetKey = normalizeMedicineNameKey(rawName);
  if (!targetKey) return null;
  return (state.medicines || []).find(m =>
    String(m.id || '') !== String(excludeMedId || '') &&
    normalizeMedicineNameKey(m.name) === targetKey
  ) || null;
}

function checkManualMedicineDuplicateName() {
  const nameInp = document.getElementById('med-name');
  const warnEl = document.getElementById('med-name-dup-warn');
  if (!nameInp || !warnEl) return null;

  const stagedRaw = document.getElementById('med-edit-staged-idx')?.value;
  const isStagedEdit = stagedRaw !== undefined && stagedRaw !== '';
  const editId = document.getElementById('med-edit-id')?.value || '';
  const val = (nameInp.value || '').trim();

  if (isStagedEdit || !val) {
    warnEl.textContent = '';
    warnEl.classList.add('hidden');
    nameInp.classList.remove('border-rose-500', 'dark:border-rose-500', 'focus:ring-rose-500');
    return null;
  }

  const dupMed = findDuplicateMedicineByName(val, editId);
  if (dupMed) {
    warnEl.textContent = `Nama obat "${dupMed.name}" (${dupMed.sku || '-'}) sudah ada di aplikasi dan tidak boleh sama.`;
    warnEl.classList.remove('hidden');
    nameInp.classList.add('border-rose-500', 'dark:border-rose-500', 'focus:ring-rose-500');
    return dupMed;
  } else {
    warnEl.textContent = '';
    warnEl.classList.add('hidden');
    nameInp.classList.remove('border-rose-500', 'dark:border-rose-500', 'focus:ring-rose-500');
    return null;
  }
}

function closeMedicineModal() {
  document.getElementById('medicine-modal').classList.add('hidden');
}

function _resolveMedicineEffectiveGrossBuy(editId, inputBuyPrice) {
  const cleanBuy = Math.max(0, Number(inputBuyPrice) || 0);
  if (!editId) return cleanBuy;
  const existingItem = (state.medicines || []).find(m => String(m.id) === String(editId));
  if (!existingItem) return cleanBuy;
  const curNet = Math.max(0, Number(existingItem.buyPrice) || 0);
  const curGross = Math.max(0, Number(existingItem.grossBuyPrice) || 0);
  if (Math.abs(cleanBuy - curNet) < 0.001 && curGross > 0) {
    return curGross;
  }
  return cleanBuy;
}

function onMedicinePricingInputChange(forceAutoCalc) {
  const mode = document.getElementById('med-price-mode').value;
  const editId = document.getElementById('med-edit-id')?.value || '';
  const buyPrice = Math.max(0, Number(document.getElementById('med-buy-price').value) || 0);
  const effectiveGrossBuy = _resolveMedicineEffectiveGrossBuy(editId, buyPrice);
  const catVal = document.getElementById('med-category').value;
  const sellInput = document.getElementById('med-sell-price');
  const hintEl = document.getElementById('med-sell-formula-hint');
  const ppnPct = getActivePpnPct();
  const mkPct = getCategoryMarkup(catVal);

  if (mode === 'auto') {
    sellInput.readOnly = true;
    sellInput.classList.add('opacity-80');
    sellInput.classList.remove('border-rose-500', 'ring-2', 'ring-rose-500/30');
    sellInput.value = computeStandardSellPrice(effectiveGrossBuy, catVal);
    if (hintEl) {
      const grossNote = (effectiveGrossBuy > buyPrice + 0.001 && typeof formatRupiah === 'function')
        ? ` (dari Harga Asli ${formatRupiah(effectiveGrossBuy)})`
        : '';
      hintEl.textContent = `PPN ${ppnPct}% + Markup ${mkPct}%${grossNote}`;
      hintEl.className = 'text-[10px] text-slate-500 mt-0.5 tabular-nums';
    }
  } else {
    sellInput.readOnly = false;
    sellInput.classList.remove('opacity-80');
    if (forceAutoCalc && (!Number(sellInput.value) || Number(sellInput.value) === 0)) {
      sellInput.value = effectiveGrossBuy;
    }
    const sellVal = Math.max(0, Number(sellInput.value) || 0);
    const isLoss = buyPrice > 0 && sellVal < buyPrice;
    sellInput.classList.toggle('border-rose-500', isLoss);
    sellInput.classList.toggle('ring-2', isLoss);
    sellInput.classList.toggle('ring-rose-500/30', isLoss);
    if (hintEl) {
      if (isLoss) {
        hintEl.textContent = `⚠️ Harga jual di bawah harga beli (rugi ${formatRupiah(Math.round(buyPrice - sellVal))})`;
        hintEl.className = 'text-[10px] font-bold text-rose-600 dark:text-rose-400 mt-0.5 tabular-nums';
      } else {
        hintEl.textContent = 'Harga manual';
        hintEl.className = 'text-[10px] text-slate-500 mt-0.5 tabular-nums';
      }
    }
  }
}

(function attachMedicineFormSubmitWithDuplicateGuard() {
  const form = document.getElementById('medicine-form');
  if (!form) return;
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (typeof form.reportValidity === 'function' && !form.reportValidity()) return;

    const stagedRaw = document.getElementById('med-edit-staged-idx')?.value;
    const isStagedEdit = stagedRaw !== undefined && stagedRaw !== '';
    const editId = document.getElementById('med-edit-id')?.value || '';
    const nameVal = (document.getElementById('med-name')?.value || '').trim();

    if (!isStagedEdit && nameVal) {
      const dupMed = findDuplicateMedicineByName(nameVal, editId);
      if (dupMed) {
        checkManualMedicineDuplicateName();
        const nameInp = document.getElementById('med-name');
        if (nameInp) nameInp.focus();
        showToast(`Nama obat "${dupMed.name}" sudah ada di aplikasi, tidak boleh sama, dan tidak bisa disimpan.`, 'error');
        return;
      }
    }

    const mode = document.getElementById('med-price-mode')?.value || 'auto';
    const buyVal = Math.max(0, Number(document.getElementById('med-buy-price')?.value) || 0);
    const sellVal = Math.max(0, Number(document.getElementById('med-sell-price')?.value) || 0);
    const isLossManual = mode === 'manual' && buyVal > 0 && sellVal < buyVal;

    const baseMsg = isStagedEdit
      ? 'Simpan perubahan item obat di pratinjau import?'
      : (editId ? 'Simpan perubahan data obat ini?' : 'Simpan obat baru ke daftar stok?');
    const msg = isLossManual
      ? `⚠️ PERINGATAN: Harga jual (${formatRupiah(sellVal)}) lebih rendah dari harga beli (${formatRupiah(buyVal)}). Tetap simpan obat ini?`
      : baseMsg;
    requestConfirmAction('Konfirmasi Simpan Obat', msg, () => handleSaveMedicineFormSubmit(e), isLossManual ? 'warning' : 'primary');
  });
})();

let _medSaveInFlight = false;
async function handleSaveMedicineFormSubmit(e) {
  if (e && typeof e.preventDefault === 'function') e.preventDefault();
  if (_medSaveInFlight) return;
  _medSaveInFlight = true;
  try {
  const stagedRaw = document.getElementById('med-edit-staged-idx')?.value;
  const isStagedEdit = stagedRaw !== undefined && stagedRaw !== '';
  const stagedIdx = isStagedEdit ? parseInt(stagedRaw, 10) : -1;
  const editId = document.getElementById('med-edit-id').value;
  const reserved = new Set();
  (state.medicines || []).forEach(m => {
    if (m && String(m.id) !== String(editId) && m.sku) reserved.add(String(m.sku).trim().toUpperCase());
  });
  if (isStagedEdit && Array.isArray(stagedImportRows)) {
    stagedImportRows.forEach((r, idx) => {
      if (idx !== stagedIdx && r && r.sku) reserved.add(String(r.sku).trim().toUpperCase());
    });
  }

  const existingMedForLock = (!isStagedEdit && editId)
    ? (state.medicines || []).find(m => String(m.id) === String(editId))
    : null;
  const prevStagedRowForSku = (isStagedEdit && Array.isArray(stagedImportRows) && stagedIdx >= 0 && stagedIdx < stagedImportRows.length)
    ? stagedImportRows[stagedIdx]
    : null;
  const existingStagedSku = prevStagedRowForSku ? String(prevStagedRowForSku.sku || '').trim().toUpperCase() : '';
  let rawSku = existingMedForLock
    ? String(existingMedForLock.sku || '').trim().toUpperCase()
    : ((existingStagedSku && !reserved.has(existingStagedSku)) ? existingStagedSku : generateNextSku(reserved));
  if (!rawSku || (!existingMedForLock && reserved.has(rawSku))) {
    rawSku = generateNextSku(reserved);
  }

  const name = (document.getElementById('med-name').value || '').trim();
  if (!name) return;

  if (!isStagedEdit) {
    const dupMed = findDuplicateMedicineByName(name, editId);
    if (dupMed) {
      checkManualMedicineDuplicateName();
      showToast(`Nama obat "${dupMed.name}" sudah ada di aplikasi, tidak boleh sama, dan tidak bisa disimpan.`, 'error');
      return;
    }
  }

  // Sinkronkan input tanggal ED dd/mm/yyyy apabila user menekan Enter sebelum blur
  const edDispTxt = (document.getElementById('med-expiry-display')?.value || '').trim();
  const edHiddenEl = document.getElementById('med-expiry');
  if (edDispTxt && typeof ddmmyyyyToISO === 'function') {
    const parsedEd = ddmmyyyyToISO(edDispTxt);
    if (parsedEd && edHiddenEl) edHiddenEl.value = parsedEd;
  } else if (!edDispTxt && edHiddenEl) {
    edHiddenEl.value = '';
  }

  const existingItem = editId ? (state.medicines || []).find(m => String(m.id) === String(editId)) : null;
  const buyPrice = Math.max(0, Number(document.getElementById('med-buy-price').value) || 0);
  const effectiveGrossBuy = _resolveMedicineEffectiveGrossBuy(editId, buyPrice);
  const priceMode = document.getElementById('med-price-mode').value;
  const category = document.getElementById('med-category').value;
  let sellPrice = Math.max(0, Number(document.getElementById('med-sell-price').value) || 0);
  if (priceMode === 'auto') {
    sellPrice = computeStandardSellPrice(effectiveGrossBuy, category);
  }

  const _rStkDec = (v) => {
    const n = Number(String(v ?? '').trim().replace(',', '.'));
    if (!Number.isFinite(n) || n <= 0) return 0;
    return Math.round(n * 10) / 10;
  };
  const resolvedStock = existingMedForLock
    ? _rStkDec(existingMedForLock.stock)
    : _rStkDec(document.getElementById('med-stock')?.value);

  const payload = {
    id: editId || ('med-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6)),
    sku: rawSku,
    name,
    category,
    unit: (document.getElementById('med-unit').value || '').trim() || 'Strip',
    purchaseUnit: (document.getElementById('med-purchase-unit')?.value || '').trim() || 'Box',
    unitConversion: Math.max(1, parseInt(document.getElementById('med-unit-conv')?.value, 10) || 1),
    stock: resolvedStock,
    minStock: isStagedEdit
      ? (Number(stagedImportRows?.[stagedIdx]?.minStock) || 0)
      : (Number(existingItem?.minStock) || 0),
    maxStock: isStagedEdit
      ? (Number(stagedImportRows?.[stagedIdx]?.maxStock) || 0)
      : (Number(existingItem?.maxStock) || 0),
    buyPrice,
    grossBuyPrice: effectiveGrossBuy,
    sellPrice,
    priceMode,
    batch: (document.getElementById('med-batch').value || '').trim(),
    expiryDate: (document.getElementById('med-expiry').value || '').trim(),
    notes: (document.getElementById('med-notes').value || '').trim()
  };

  if (isStagedEdit && Array.isArray(stagedImportRows) && stagedIdx >= 0 && stagedIdx < stagedImportRows.length) {
    const prevStaged = stagedImportRows[stagedIdx] || {};
    stagedImportRows[stagedIdx] = {
      ...prevStaged,
      ...payload,
      id: prevStaged.id || payload.id
    };
    const stagedIdxEl = document.getElementById('med-edit-staged-idx');
    if (stagedIdxEl) stagedIdxEl.value = '';
    closeMedicineModal();
    if (typeof renderImportPreviewTable === 'function') renderImportPreviewTable();
    showToast(`Data pratinjau "${payload.name}" diperbarui.`);
    return;
  } else if (editId) {
    const idx = state.medicines.findIndex(m => String(m.id) === String(editId));
    if (idx !== -1) {
      const prevMed = state.medicines[idx];
      const prevStock = _rStkDec(prevMed.stock);
      const nextStock = _rStkDec(payload.stock);
      const stockDiff = Math.round((nextStock - prevStock) * 10) / 10;
      const buyPriceChanged = Math.abs(payload.buyPrice - (Number(prevMed.buyPrice) || 0)) > 1e-6;
      const prevBatchesCopy = Array.isArray(prevMed.batches)
        ? prevMed.batches.filter(b => (Number(b?.qty) || 0) > 0).map(b => ({
            ...b,
            buyPrice: buyPriceChanged ? payload.buyPrice : (Number(b.buyPrice) > 0 ? Number(b.buyPrice) : payload.buyPrice)
          }))
        : [];
      const newBatchNorm = (typeof normalizeBatchCode === 'function') ? normalizeBatchCode(payload.batch) : (payload.batch || '-');
      const newEdNorm = (typeof normalizeExpiryIso === 'function') ? normalizeExpiryIso(payload.expiryDate) : (payload.expiryDate || '');
      const oldBatchNorm = (typeof normalizeBatchCode === 'function') ? normalizeBatchCode(prevMed.batch) : (prevMed.batch || '-');
      const oldEdNorm = (typeof normalizeExpiryIso === 'function') ? normalizeExpiryIso(prevMed.expiryDate) : (prevMed.expiryDate || '');
      const batchOrEdEdited = (newBatchNorm.toLowerCase() !== oldBatchNorm.toLowerCase()) || (newEdNorm !== oldEdNorm);

      if (nextStock <= 0) {
        payload.batches = [];
      } else if (!prevBatchesCopy.length) {
        payload.batches = [{
          batch: newBatchNorm,
          expiryDate: newEdNorm,
          qty: nextStock,
          buyPrice: payload.buyPrice
        }];
      } else {
        payload.batches = prevBatchesCopy;
        if (batchOrEdEdited) {
          if (payload.batches.length === 1) {
            payload.batches[0].batch = newBatchNorm;
            payload.batches[0].expiryDate = newEdNorm;
            payload.batches[0].qty = nextStock;
          } else {
            const matchIdx = payload.batches.findIndex(
              b => ((typeof normalizeBatchCode === 'function' ? normalizeBatchCode(b.batch) : String(b.batch || '-')).toLowerCase() === oldBatchNorm.toLowerCase()) &&
                   ((typeof normalizeExpiryIso === 'function' ? normalizeExpiryIso(b.expiryDate) : String(b.expiryDate || '')) === oldEdNorm)
            );
            const targetIdx = matchIdx >= 0 ? matchIdx : 0;
            payload.batches[targetIdx].batch = newBatchNorm;
            payload.batches[targetIdx].expiryDate = newEdNorm;
          }
        }
        if (stockDiff > 0) {
          payload.stock = prevStock;
          if (typeof addMedicineBatchStock === 'function') {
            addMedicineBatchStock(payload, stockDiff, newBatchNorm, newEdNorm, payload.buyPrice);
          }
          payload.stock = nextStock;
        } else if (stockDiff < 0) {
          payload.stock = prevStock;
          if (typeof deductMedicineBatchStockFefo === 'function') {
            deductMedicineBatchStockFefo(payload, Math.abs(stockDiff));
          }
          payload.stock = nextStock;
        }
        if (typeof ensureMedicineBatches === 'function') ensureMedicineBatches(payload);
        if (typeof syncMedicinePrimaryBatchFromList === 'function') syncMedicinePrimaryBatchFromList(payload);
      }
      if (batchOrEdEdited && Array.isArray(state.stockMovements) && payload.batches.length <= 1) {
        state.stockMovements.forEach(mv => {
          if (String(mv?.medicineId || '') !== String(payload.id || '')) return;
          const mvB = (typeof normalizeBatchCode === 'function') ? normalizeBatchCode(mv.batch) : String(mv.batch || '-');
          if (mvB === '-' && newBatchNorm !== '-') {
            mv.batch = newBatchNorm;
            if (!mv.expiryDate && newEdNorm) mv.expiryDate = newEdNorm;
          }
        });
      }
      recordSellPriceHistory(payload, prevMed.buyPrice, payload.buyPrice, prevMed.sellPrice, payload.sellPrice, 'Edit Obat');
      state.medicines[idx] = payload;
      if (Math.abs(stockDiff) > 1e-6) {
        logStockMovement(
          payload.id,
          payload.sku || 'EDIT-OBAT',
          stockDiff > 0 ? 'Masuk' : 'Keluar',
          `Edit Data Obat (${_invFmtStock1(prevStock)} -> ${_invFmtStock1(nextStock)})`,
          stockDiff > 0 ? stockDiff : 0,
          stockDiff < 0 ? Math.abs(stockDiff) : 0,
          nextStock,
          payload.batch || '',
          payload.expiryDate || ''
        );
      }
    }
    showToast('Obat diperbarui.');
  } else {
    if ((Number(payload.stock) || 0) > 0 && typeof ensureMedicineBatches === 'function') {
      ensureMedicineBatches(payload);
    }
    state.medicines.unshift(payload);
    if ((Number(payload.stock) || 0) > 0) {
      logStockMovement(
        payload.id,
        payload.sku,
        'Masuk',
        'Obat baru',
        payload.stock,
        0,
        payload.stock,
        payload.batch || '',
        payload.expiryDate || ''
      );
    }
    showToast('Obat ditambahkan.');
  }

  if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();
  closeMedicineModal();
  if (typeof refreshAllViews === 'function') {
    refreshAllViews(false);
  }
  try {
    if (typeof saveState === 'function') {
      await saveState();
    }
    if (typeof updateNotifBadge === 'function') updateNotifBadge(true);
    if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
    if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
  } catch (err) {
    console.error('Gagal menyimpan data obat:', err);
    if (typeof showToast === 'function') {
      showToast('Gagal menyimpan data obat ke SQLite.', 'error');
    }
  }
  } finally {
    _medSaveInFlight = false;
  }
}

let _medDeleteInFlight = false;
async function deleteMedicine(medId) {
  if (_medDeleteInFlight) return;
  _medDeleteInFlight = true;
  try {
    const idKey = String(medId || '');
    const med = (state.medicines || []).find(m => String(m.id) === idKey);
    if (!med) return;
    state.medicines = (state.medicines || []).filter(m => String(m.id) !== idKey);

    // Bersihkan referensi yatim di keranjang kasir & draft racikan bila ada
    if (typeof cart !== 'undefined' && Array.isArray(cart)) {
      const prevLen = cart.length;
      cart = cart.filter(c => c.isServiceFee || String(c.id) !== idKey);
      if (cart.length !== prevLen && typeof renderCart === 'function') renderCart();
    }
    if (typeof rxDraftItems !== 'undefined' && Array.isArray(rxDraftItems)) {
      const prevRxLen = rxDraftItems.length;
      rxDraftItems = rxDraftItems.filter(r => String(r.id) !== idKey);
      if (rxDraftItems.length !== prevRxLen && typeof renderPrescriptionDraft === 'function') renderPrescriptionDraft();
    }

    if (typeof soDraftMap === 'object' && soDraftMap && idKey in soDraftMap) {
      delete soDraftMap[idKey];
    }
    if (state.liveSoSession && typeof state.liveSoSession.items === 'object' && state.liveSoSession.items && idKey in state.liveSoSession.items) {
      delete state.liveSoSession.items[idKey];
    }
    refreshAllViews();
    try { await saveState(); } catch (_) {}
    if (typeof updateNotifBadge === 'function') updateNotifBadge(true);
    if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
    if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
    showToast(`${med.name} dihapus.`);
  } finally {
    _medDeleteInFlight = false;
  }
}
