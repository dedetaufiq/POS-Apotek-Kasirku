// =========================================================================
// sp_draft_table.js — Modul Draft Item & Input Surat Pesanan Baru (v75)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function renderSpDraftTableOnly() {
  const spType = document.getElementById('sp-type-select')?.value || 'SP Reguler';
  const needActive = isSpTypeRequiresActiveIngredient(spType);
  const draftThead = document.getElementById('sp-draft-thead');
  const draftTbody = document.getElementById('sp-draft-tbody');
  if (!draftTbody) return;

  if (draftThead) {
    draftThead.innerHTML = needActive
      ? `<tr class="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500">
          <th class="py-2 px-3 text-center">SKU</th>
          <th class="py-2 px-3 text-left col-med-name">Obat</th>
          <th class="py-2 px-3 text-center">Zat Aktif &amp; Kekuatan <span class="text-rose-600">*</span></th>
          <th class="py-2 px-3 text-center">Bentuk Sediaan <span class="text-rose-600">*</span></th>
          <th class="py-2 px-3 text-center">Satuan</th>
          <th class="py-2 px-3 text-center">Qty</th>
          <th class="py-2 px-3 text-center">Aksi</th>
        </tr>`
      : `<tr class="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500">
          <th class="py-2 px-3 text-center">SKU</th>
          <th class="py-2 px-3 text-left col-med-name">Obat</th>
          <th class="py-2 px-3 text-center">Satuan</th>
          <th class="py-2 px-3 text-center">Qty</th>
          <th class="py-2 px-3 text-center">Aksi</th>
        </tr>`;
  }

  if (!spDraftItems.length) {
    draftTbody.innerHTML = `<tr><td colspan="${needActive ? 7 : 5}" class="py-5 text-center text-xs text-slate-400">Belum ada item.</td></tr>`;
    return;
  }

  draftTbody.innerHTML = spDraftItems.map((it, idx) => {
    const activeCell = needActive
      ? `<td class="py-2 px-3 text-center">
          <input type="text" data-draft-active-idx="${idx}" value="${escapeHtml(it.activeIngredient || '')}"
            placeholder="Wajib isi zat aktif & kekuatan..."
            oninput="updateSpDraftActiveIngredient(${idx}, this.value)"
            onchange="updateSpDraftActiveIngredient(${idx}, this.value)"
            class="sp-draft-active-input w-48 max-w-full rounded-lg border ${String(it.activeIngredient || '').trim() ? 'border-slate-300 dark:border-slate-700' : 'border-rose-400 dark:border-rose-600'} bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs" />
        </td>
        <td class="py-2 px-3 text-center">
          <input type="text" data-draft-dosage-idx="${idx}" value="${escapeHtml(it.dosageForm || '')}"
            placeholder="Wajib isi bentuk sediaan..."
            oninput="updateSpDraftDosageForm(${idx}, this.value)"
            onchange="updateSpDraftDosageForm(${idx}, this.value)"
            class="sp-draft-dosage-input w-40 max-w-full rounded-lg border ${String(it.dosageForm || '').trim() ? 'border-slate-300 dark:border-slate-700' : 'border-rose-400 dark:border-rose-600'} bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs" />
        </td>`
      : '';
    return `
      <tr>
        <td class="py-2 px-3 font-mono text-xs text-center">${escapeHtml(it.sku)}</td>
        <td class="py-2 px-3 font-semibold text-left col-med-name">${escapeHtml(it.name)}</td>
        ${activeCell}
        <td class="py-2 px-3 text-xs text-center">${escapeHtml(it.unit || 'Strip')}</td>
        <td class="py-2 px-3 text-center">
          <input type="number" min="1" value="${it.qtyOrdered}" onchange="updateSpDraftQty(${idx}, this.value)"
            class="w-20 text-right rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-bold tabular-nums" />
        </td>
        <td class="py-2 px-3 text-center">${iconActionBtn('Hapus', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus Item SP', 'Hapus ${escapeJsAttr(it.name)} dari draf SP?', () => removeSpDraftItem(${idx}), 'danger')`, ICON_DELETE)}</td>
      </tr>
    `;
  }).join('');
}

function addSpDraftItem() {
  const medId = document.getElementById('sp-med-select').value;
  const qty = Math.max(1, parseInt(document.getElementById('sp-qty-input').value, 10) || 1);
  const med = (state.medicines || []).find(m => String(m.id) === String(medId));
  if (!med) {
    showToast('Pilih obat terlebih dahulu.', 'error');
    return;
  }

  const factor = getMedUnitFactor(med);
  const spUnit = factor > 1 ? getMedPurchaseUnitName(med) : getMedSellUnitName(med);
  const existing = spDraftItems.find(i => String(i.medicineId) === String(med.id));
  if (existing) {
    existing.qtyOrdered += qty;
  } else {
    spDraftItems.push({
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
  renderPurchaseOrdersView();
}

function updateSpDraftActiveIngredient(idx, val) {
  if (!spDraftItems[idx]) return;
  spDraftItems[idx].activeIngredient = String(val || '').trim();
  const inp = document.querySelector(`.sp-draft-active-input[data-draft-active-idx="${idx}"]`);
  if (inp) {
    if (spDraftItems[idx].activeIngredient) {
      inp.classList.remove('border-rose-400', 'dark:border-rose-600');
      inp.classList.add('border-slate-300', 'dark:border-slate-700');
    } else {
      inp.classList.remove('border-slate-300', 'dark:border-slate-700');
      inp.classList.add('border-rose-400', 'dark:border-rose-600');
    }
  }
}

function updateSpDraftDosageForm(idx, val) {
  if (!spDraftItems[idx]) return;
  spDraftItems[idx].dosageForm = String(val || '').trim();
  const inp = document.querySelector(`.sp-draft-dosage-input[data-draft-dosage-idx="${idx}"]`);
  if (inp) {
    if (spDraftItems[idx].dosageForm) {
      inp.classList.remove('border-rose-400', 'dark:border-rose-600');
      inp.classList.add('border-slate-300', 'dark:border-slate-700');
    } else {
      inp.classList.remove('border-slate-300', 'dark:border-slate-700');
      inp.classList.add('border-rose-400', 'dark:border-rose-600');
    }
  }
}

function updateSpDraftQty(idx, val) {
  if (!spDraftItems[idx]) return;
  spDraftItems[idx].qtyOrdered = Math.max(1, parseInt(val, 10) || 1);
  renderPurchaseOrdersView();
}

function removeSpDraftItem(idx) {
  spDraftItems.splice(idx, 1);
  renderPurchaseOrdersView();
}

function clearSpDraftItems() {
  if (!Array.isArray(spDraftItems) || !spDraftItems.length) return;
  requestConfirmAction(
    'Bersihkan Draf SP',
    `Hapus seluruh ${spDraftItems.length} item obat dari draf Surat Pesanan?`,
    () => {
      spDraftItems = [];
      renderPurchaseOrdersView();
      if (typeof window.__renderDefektaTablePage === 'function') window.__renderDefektaTablePage();
      showToast('Draf Surat Pesanan dibersihkan.');
    },
    'danger'
  );
}
window.clearSpDraftItems = clearSpDraftItems;
