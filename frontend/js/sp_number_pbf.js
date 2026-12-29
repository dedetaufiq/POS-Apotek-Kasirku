// =========================================================================
// sp_number_pbf.js — Modul Penomoran SP, Reorder & Pilihan PBF (v75)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function _syncSpDateFromDisplay(hiddenId) {
  const dispEl = document.getElementById(hiddenId + '-display');
  const hidEl = document.getElementById(hiddenId);
  if (dispEl && hidEl) {
    const txt = String(dispEl.value || '').trim();
    if (txt && typeof ddmmyyyyToISO === 'function') {
      const iso = ddmmyyyyToISO(txt);
      if (iso) hidEl.value = iso;
    }
  }
  return (hidEl?.value || '').trim();
}
window._syncSpDateFromDisplay = _syncSpDateFromDisplay;

function getNextSpNumber(spType = null) {
  const chosenType = spType || document.getElementById('sp-type-select')?.value || 'SP Reguler';
  const code = SP_TYPE_CODES[chosenType] || 'SP';
  const rawDate = _syncSpDateFromDisplay('sp-date-input') || getTodayISO();
  const dateCompact = rawDate.replace(/-/g, '');
  const prefix = `${code}-${dateCompact}-`;
  let maxSeq = 0;
  (Array.isArray(state?.purchaseOrders) ? state.purchaseOrders : []).forEach(sp => {
    const idStr = String(sp?.id || '').trim();
    if (idStr.startsWith(prefix)) {
      const tail = idStr.slice(prefix.length);
      const num = parseInt(tail, 10);
      if (Number.isFinite(num) && num > maxSeq) maxSeq = num;
    }
  });
  return `${prefix}${String(maxSeq + 1).padStart(2, '0')}`;
}

function isSpTypeRequiresActiveIngredient(spType) {
  const t = String(spType || 'SP Reguler').trim().toLowerCase();
  return t !== 'sp reguler';
}

function updateSpNumberPreview() {
  const spType = document.getElementById('sp-type-select')?.value || 'SP Reguler';
  const numEl = document.getElementById('sp-draft-number');
  if (numEl) numEl.textContent = getNextSpNumber(spType);
  const apoEl = document.getElementById('sp-apoteker-preview');
  const siaEl = document.getElementById('sp-sia-preview');
  const sipaEl = document.getElementById('sp-sipa-preview');
  if (apoEl) apoEl.textContent = state.settings.apotekerName || '-';
  if (siaEl) siaEl.textContent = state.settings.siaNumber || '-';
  if (sipaEl) sipaEl.textContent = state.settings.sipaNumber || '-';
  if (typeof renderSpDraftTableOnly === 'function') {
    renderSpDraftTableOnly();
  }
}

function renderSpMedicineOptions() {
  const sel = document.getElementById('sp-med-select');
  if (!sel) return;
  const prev = String(sel.value || '');
  const q = (document.getElementById('sp-med-search')?.value || '').toLowerCase().trim();
  const meds = Array.isArray(state.medicines) ? state.medicines : [];
  const list = meds.filter(m =>
    !q || String(m.name || '').toLowerCase().includes(q) || String(m.sku || '').toLowerCase().includes(q)
  );
  const MAX_OPTS = 150;
  const shown = list.slice(0, MAX_OPTS);
  if (prev && !shown.some(m => String(m.id) === prev)) {
    const prevMed = list.find(m => String(m.id) === prev);
    if (prevMed) shown.unshift(prevMed);
  }
  const _fmtStk = (v) => (Math.round(Math.max(0, Number(v) || 0) * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 });
  sel.innerHTML = shown.map(m =>
    `<option value="${escapeHtml(m.id)}">${escapeHtml(m.sku)} — ${escapeHtml(m.name)} (Stok: ${_fmtStk(m.stock)} ${escapeHtml(m.unit || '')})</option>`
  ).join('') + (list.length > MAX_OPTS ? `<option value="" disabled>— Menampilkan ${MAX_OPTS} dari ${list.length.toLocaleString('id-ID')} obat, ketik untuk menyaring —</option>` : '');
  if (prev && shown.some(m => String(m.id) === prev)) sel.value = prev;
}

function createSpFromReorderRecommendations() {
  if (typeof switchView === 'function') {
    switchView('orders');
  }
  quickFillLowStockToSpDraft();
}

function quickFillLowStockToSpDraft() {
  let added = 0;
  let skippedActiveSp = 0;
  const spMap = (typeof getActiveSpInfoMap === 'function') ? getActiveSpInfoMap() : null;
  (state.medicines || []).forEach(m => {
    const stock = typeof getEffectiveMedicineStock === 'function' ? getEffectiveMedicineStock(m) : (Number(m.stock) || 0);
    const mm = getEffectiveMinMax(m);
    const minSt = Number(mm.minStock) || 0;
    const maxSt = Math.max(minSt, Number(mm.maxStock) || 0);
    const isLow = stock <= 0 || (minSt > 0 && stock <= minSt);
    if (!isLow) return;
    if (spDraftItems.some(i => String(i.medicineId) === String(m.id))) return;
    if (spMap && typeof getActiveSpInfoForMedicine === 'function') {
      const existingActive = getActiveSpInfoForMedicine(m, spMap).filter(x => !x.isDraft);
      if (existingActive.length > 0) {
        skippedActiveSp += 1;
        return;
      }
    }
    const factor = getMedUnitFactor(m);
    const spUnit = factor > 1 ? getMedPurchaseUnitName(m) : getMedSellUnitName(m);
    const neededBase = Math.max(1, Math.ceil((Math.max(maxSt, minSt, 1) - Math.max(0, stock)) - 1e-9));
    const qtyInSpUnit = factor > 1 ? Math.max(1, Math.ceil((neededBase / factor) - 1e-9)) : neededBase;
    spDraftItems.push({
      medicineId: m.id,
      sku: m.sku,
      name: m.name,
      unit: spUnit,
      sellUnit: getMedSellUnitName(m),
      unitConversion: factor,
      activeIngredient: '',
      dosageForm: '',
      qtyOrdered: qtyInSpUnit,
      qtyReceived: 0,
      defaultBuyPrice: Number(m.buyPrice) || 0
    });
    added += 1;
  });
  if (!added) {
    showToast(
      skippedActiveSp > 0
        ? `Semua obat menipis (${skippedActiveSp} item) sudah ada di SP Aktif.`
        : 'Tidak ada stok menipis yang perlu ditambahkan.',
      'info'
    );
    return;
  }
  renderPurchaseOrdersView();
  showToast(
    `${added} obat menipis ditambahkan ke draf SP` + (skippedActiveSp > 0 ? ` (${skippedActiveSp} dilewati karena sudah ada di SP Aktif).` : '.'),
    'success'
  );
}

function getSelectedSpSupplier() {
  const sel = document.getElementById('sp-supplier-select');
  return (sel?.value || '').trim() || 'Umum';
}

function populatePbfDatalist() {
  const sel = document.getElementById('sp-supplier-select');
  const infoEl = document.getElementById('sp-pbf-detail-info');

  const registeredSuppliers = Array.isArray(state.suppliers) ? state.suppliers : [];
  const allNames = new Set(registeredSuppliers.map(s => String(s.name || '').trim()).filter(Boolean));
  (state.purchaseOrders || []).forEach(sp => {
    const n = String(sp.supplier || '').trim();
    if (n && n !== 'Umum') allNames.add(n);
  });
  (state.receivings || []).forEach(r => {
    const n = String(r.supplier || '').trim();
    if (n && n !== 'Umum') allNames.add(n);
  });

  const optionsList = [...allNames].map(name => {
    const found = registeredSuppliers.find(s => String(s.name || '').trim().toLowerCase() === name.toLowerCase());
    return { name, licenseNo: found?.licenseNo || '' };
  });

  const buildOptionsHtml = (placeholderLabel, extraValue = '') => {
    const list = [...optionsList];
    const extraClean = String(extraValue || '').trim();
    if (extraClean && !list.some(o => o.name.toLowerCase() === extraClean.toLowerCase())) {
      list.unshift({ name: extraClean, licenseNo: '' });
    }
    return `<option value="">${placeholderLabel} (${list.length}) --</option>` +
      list.map(o => `<option value="${escapeHtml(o.name)}">${escapeHtml(o.name)}${o.licenseNo ? ' (' + escapeHtml(o.licenseNo) + ')' : ''}</option>`).join('');
  };

  if (sel) {
    const currentVal = (sel.value || '').trim();
    sel.innerHTML = buildOptionsHtml('-- Pilih PBF', currentVal);
    const matched = optionsList.find(o => o.name.toLowerCase() === currentVal.toLowerCase());
    sel.value = matched ? matched.name : currentVal;
  }

  const editSpSel = document.getElementById('edit-sp-supplier');
  if (editSpSel) {
    const curEditVal = (editSpSel.value || '').trim();
    editSpSel.innerHTML = buildOptionsHtml('-- Pilih Distributor / PBF', curEditVal);
    if (curEditVal) editSpSel.value = curEditVal;
  }

  const rcvSupSel = document.getElementById('rcv-supplier-input');
  if (rcvSupSel && rcvSupSel.tagName === 'SELECT') {
    const curRcvVal = (rcvSupSel.value || '').trim();
    rcvSupSel.innerHTML = buildOptionsHtml('-- Pilih Distributor / PBF', curRcvVal);
    if (curRcvVal) rcvSupSel.value = curRcvVal;
  }

  if (infoEl) {
    const currentName = (sel?.value || '').trim();
    const found = registeredSuppliers.find(s => String(s.name || '').trim().toLowerCase() === currentName.toLowerCase());
    if (found) {
      const parts = [found.licenseNo ? `Izin: ${found.licenseNo}` : '', found.contactPerson ? `Kontak: ${found.contactPerson}` : '', found.phone ? `Telp: ${found.phone}` : ''].filter(Boolean);
      infoEl.textContent = parts.join(' • ') || found.address || '';
    } else {
      infoEl.textContent = '';
    }
  }
}

function onSpSupplierSelectChange() {
  populatePbfDatalist();
}

function selectSupplierForSp(pbfName) {
  switchView('orders');
  populatePbfDatalist();
  const sel = document.getElementById('sp-supplier-select');
  if (sel) sel.value = pbfName || '';
  populatePbfDatalist();
  showToast(`PBF "${pbfName}" dipilih untuk Surat Pesanan.`);
}
