// =========================================================================
// sp_edit_modal.js — Modul Modal Edit Item Surat Pesanan (v75)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function renderEditSpMedicineOptions() {
  const sel = document.getElementById('edit-sp-med-select');
  if (!sel) return;
  const prev = String(sel.value || '');
  const q = (document.getElementById('edit-sp-med-search')?.value || '').toLowerCase().trim();
  const list = (state.medicines || []).filter(m =>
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

function isEditSpItemReceived(spId, item) {
  const itemRec = Number(item?.qtyReceived) || 0;
  if (itemRec > 0) return true;
  const linkedReceivings = (state.receivings || []).filter(r => String(r.spId || r.poId || '').trim() === String(spId || '').trim());
  return linkedReceivings.some(r => {
    if (Array.isArray(r.items) && r.items.length) {
      return r.items.some(rit => {
        const sameMed = (item.medicineId && rit.medicineId && String(rit.medicineId) === String(item.medicineId)) ||
                        (item.id && rit.id && String(rit.id) === String(item.id)) ||
                        (item.sku && rit.sku && String(rit.sku).trim().toLowerCase() === String(item.sku).trim().toLowerCase());
        return sameMed && (Number(rit.qtyReceived) || 0) > 0;
      });
    }
    return false;
  });
}

function syncEditSpDraftQuantitiesFromInputs() {
  document.querySelectorAll('.edit-sp-qty-input').forEach(inp => {
    const idx = parseInt(inp.getAttribute('data-sp-item-idx'), 10);
    if (!Number.isNaN(idx) && editSpDraftItems[idx]) {
      const rawRec = Math.max(0, Number(editSpDraftItems[idx].qtyReceived) || 0);
      const minQty = Math.max(1, Math.ceil(rawRec - 1e-9));
      editSpDraftItems[idx].qtyOrdered = Math.max(minQty, parseInt(inp.value, 10) || minQty);
    }
  });
  document.querySelectorAll('.edit-sp-active-input').forEach(inp => {
    const idx = parseInt(inp.getAttribute('data-sp-item-idx'), 10);
    if (!Number.isNaN(idx) && editSpDraftItems[idx]) {
      editSpDraftItems[idx].activeIngredient = String(inp.value || '').trim();
    }
  });
  document.querySelectorAll('.edit-sp-dosage-input').forEach(inp => {
    const idx = parseInt(inp.getAttribute('data-sp-item-idx'), 10);
    if (!Number.isNaN(idx) && editSpDraftItems[idx]) {
      editSpDraftItems[idx].dosageForm = String(inp.value || '').trim();
    }
  });
}

function removeItemFromEditSpModal(idx) {
  const spId = document.getElementById('edit-sp-id')?.value || '';
  const item = editSpDraftItems[idx];
  if (!item) return;
  if (isEditSpItemReceived(spId, item)) {
    showToast(`Obat "${item.name}" sudah ada yang diterima (${Number(item.qtyReceived) || 0}) sehingga tidak boleh dihapus.`, 'error');
    return;
  }
  syncEditSpDraftQuantitiesFromInputs();
  editSpDraftItems.splice(idx, 1);
  renderEditSpItemsTable();
  showToast(`${item.name} dihapus dari daftar item SP.`);
}

function renderEditSpItemsTable() {
  const thead = document.getElementById('edit-sp-items-thead');
  const tbody = document.getElementById('edit-sp-items-tbody');
  if (!tbody) return;
  const spId = document.getElementById('edit-sp-id')?.value || '';
  const spType = document.getElementById('edit-sp-type')?.value || 'SP Reguler';
  const needActive = isSpTypeRequiresActiveIngredient(spType);
  if (thead) {
    thead.innerHTML = needActive
      ? `<tr class="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500">
          <th class="py-2 px-3 text-center">SKU</th>
          <th class="py-2 px-3 text-left col-med-name">Obat</th>
          <th class="py-2 px-3 text-center">Zat Aktif &amp; Kekuatan <span class="text-rose-600">*</span></th>
          <th class="py-2 px-3 text-center">Bentuk Sediaan <span class="text-rose-600">*</span></th>
          <th class="py-2 px-3 text-center">Satuan</th>
          <th class="py-2 px-3 text-center">Qty Pesan</th>
          <th class="py-2 px-3 text-center">Diterima</th>
          <th class="py-2 px-3 text-center">Aksi</th>
        </tr>`
      : `<tr class="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500">
          <th class="py-2 px-3 text-center">SKU</th>
          <th class="py-2 px-3 text-left col-med-name">Obat</th>
          <th class="py-2 px-3 text-center">Satuan</th>
          <th class="py-2 px-3 text-center">Qty Pesan</th>
          <th class="py-2 px-3 text-center">Diterima</th>
          <th class="py-2 px-3 text-center">Aksi</th>
        </tr>`;
  }
  if (!editSpDraftItems.length) {
    tbody.innerHTML = `<tr><td colspan="${needActive ? 8 : 6}" class="py-4 text-center text-xs text-slate-400">Belum ada item obat di SP ini.</td></tr>`;
    return;
  }
  tbody.innerHTML = editSpDraftItems.map((it, idx) => {
    const recQty = Math.round((Number(it.qtyReceived) || 0) * 10) / 10;
    const locked = isEditSpItemReceived(spId, it);
    const minOrd = Math.max(1, Math.ceil(recQty - 1e-9));
    const curOrd = Math.max(minOrd, Number(it.qtyOrdered) || minOrd);
    const activeCells = needActive
      ? `<td class="py-2 px-3 text-center">
          <input type="text" data-sp-item-idx="${idx}" value="${escapeHtml(it.activeIngredient || '')}"
            placeholder="Zat aktif & kekuatan..."
            class="edit-sp-active-input w-40 max-w-full rounded-lg border ${String(it.activeIngredient || '').trim() ? 'border-slate-300 dark:border-slate-700' : 'border-rose-400 dark:border-rose-600'} bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs" />
        </td>
        <td class="py-2 px-3 text-center">
          <input type="text" data-sp-item-idx="${idx}" value="${escapeHtml(it.dosageForm || '')}"
            placeholder="Bentuk sediaan..."
            class="edit-sp-dosage-input w-36 max-w-full rounded-lg border ${String(it.dosageForm || '').trim() ? 'border-slate-300 dark:border-slate-700' : 'border-rose-400 dark:border-rose-600'} bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs" />
        </td>`
      : '';
    const actionBtn = locked
      ? `<button type="button" disabled title="Sudah ada yang diterima (${recQty}), tidak boleh dihapus"
           class="inline-flex items-center justify-center p-1.5 rounded-lg text-slate-300 dark:text-slate-600 bg-slate-100 dark:bg-slate-800/60 cursor-not-allowed">
           <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
         </button>`
      : `<button type="button" onclick="removeItemFromEditSpModal(${idx})" title="Hapus obat dari SP"
           class="inline-flex items-center justify-center p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40">
           <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
         </button>`;
    return `
    <tr>
      <td class="py-2 px-3 font-mono text-xs text-center">${escapeHtml(it.sku)}</td>
      <td class="py-2 px-3 font-semibold text-left col-med-name">${escapeHtml(it.name)}</td>
      ${activeCells}
      <td class="py-2 px-3 text-xs text-center">${escapeHtml(it.unit || 'Strip')}</td>
      <td class="py-2 px-3 text-center">
        <input type="number" min="${minOrd}" data-sp-item-idx="${idx}" value="${curOrd}"
          class="edit-sp-qty-input w-20 text-right rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-bold tabular-nums" />
      </td>
      <td class="py-2 px-3 tabular-nums text-xs text-center">${recQty}</td>
      <td class="py-2 px-3 text-center">${actionBtn}</td>
    </tr>
  `;
  }).join('');
}

function addItemToEditSpModal() {
  const spId = document.getElementById('edit-sp-id')?.value || '';
  const sp = (state.purchaseOrders || []).find(o => String(o.id) === String(spId));
  const medId = document.getElementById('edit-sp-med-select')?.value;
  const qty = Math.max(1, parseInt(document.getElementById('edit-sp-med-qty')?.value, 10) || 1);
  const med = (state.medicines || []).find(m => String(m.id) === String(medId));
  if (!med) {
    showToast('Pilih obat terlebih dahulu.', 'error');
    return;
  }

  syncEditSpDraftQuantitiesFromInputs();
  if (sp) {
    const origItems = Array.isArray(sp.items) ? sp.items : [];
    for (const origIt of origItems) {
      if (isEditSpItemReceived(sp.id, origIt)) {
        const stillExists = editSpDraftItems.some(d =>
          (origIt.medicineId && d.medicineId === origIt.medicineId) ||
          (origIt.sku && d.sku && String(d.sku).trim() === String(origIt.sku).trim())
        );
        if (!stillExists) {
          showToast(`Item "${origIt.name}" sudah ada yang diterima dan tidak boleh dihapus.`, 'error');
          return;
        }
      }
    }
  }

  const factor = getMedUnitFactor(med);
  const spUnit = factor > 1 ? getMedPurchaseUnitName(med) : getMedSellUnitName(med);
  const existing = editSpDraftItems.find(i => String(i.medicineId) === String(med.id));
  if (existing) {
    existing.qtyOrdered = (Number(existing.qtyOrdered) || 0) + qty;
  } else {
    editSpDraftItems.push({
      medicineId: med.id,
      sku: med.sku,
      name: med.name,
      unit: spUnit,
      sellUnit: getMedSellUnitName(med),
      unitConversion: factor,
      activeIngredient: '',
      dosageForm: '',
      qtyOrdered: qty,
      qtyReceived: 0,
      defaultBuyPrice: Number(med.buyPrice) || 0
    });
  }
  renderEditSpItemsTable();
  showToast(`${med.name} ditambahkan ke daftar item SP.`);
}

function openEditSpModal(spId) {
  const sp = (state.purchaseOrders || []).find(o => String(o.id) === String(spId));
  if (!sp) return;
  document.getElementById('edit-sp-id').value = sp.id;
  document.getElementById('edit-sp-code-label').textContent = `No. SP: ${sp.id}`;
  const editSpTypeEl = document.getElementById('edit-sp-type');
  if (editSpTypeEl) {
    editSpTypeEl.value = sp.spType || 'SP Reguler';
    editSpTypeEl.disabled = true;
  }
  document.getElementById('edit-sp-date').value = sp.date || getTodayISO();
  if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('edit-sp-date');
  populatePbfDatalist();
  const editSpSupEl = document.getElementById('edit-sp-supplier');
  if (editSpSupEl) {
    const supVal = String(sp.supplier || '').trim();
    if (supVal && ![...editSpSupEl.options].some(o => o.value === supVal)) {
      const opt = document.createElement('option');
      opt.value = supVal;
      opt.textContent = supVal;
      editSpSupEl.appendChild(opt);
    }
    editSpSupEl.value = supVal;
  }
  document.getElementById('edit-sp-status').value = sp.status || 'Menunggu Kedatangan';
  document.getElementById('edit-sp-notes').value = sp.notes || '';

  const searchInp = document.getElementById('edit-sp-med-search');
  const qtyInp = document.getElementById('edit-sp-med-qty');
  if (searchInp) searchInp.value = '';
  if (qtyInp) qtyInp.value = '10';
  renderEditSpMedicineOptions();

  editSpDraftItems = (sp.items || []).map(it => ({ ...it }));
  renderEditSpItemsTable();

  document.getElementById('sp-edit-modal').classList.remove('hidden');
}

function closeEditSpModal() {
  document.getElementById('sp-edit-modal').classList.add('hidden');
}
