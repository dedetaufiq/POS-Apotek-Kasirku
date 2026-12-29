// =========================================================================
// suppliers.js — Modul Penuh Data Supplier / PBF (v219)
// =========================================================================

function getFilteredSuppliersList() {
  const q = (document.getElementById('pbf-search-input')?.value || '').toLowerCase().trim();
  const all = Array.isArray(state.suppliers) ? state.suppliers : [];
  if (!q) return all;
  return all.filter(s =>
    String(s?.name || '').toLowerCase().includes(q) ||
    String(s?.licenseNo || '').toLowerCase().includes(q) ||
    String(s?.contactPerson || '').toLowerCase().includes(q) ||
    String(s?.phone || '').toLowerCase().includes(q) ||
    String(s?.address || '').toLowerCase().includes(q) ||
    String(s?.notes || '').toLowerCase().includes(q)
  );
}
window.getFilteredSuppliersList = getFilteredSuppliersList;

function getSupplierActivityStats(supplierName) {
  const key = String(supplierName || '').trim().toLowerCase();
  if (!key) return { spCount: 0, rcvCount: 0, unpaidTotal: 0 };
  const spCount = (state.purchaseOrders || []).filter(sp => String(sp?.supplier || '').trim().toLowerCase() === key).length;
  let rcvCount = 0;
  let unpaidTotal = 0;
  (state.receivings || []).forEach(r => {
    if (String(r?.supplier || '').trim().toLowerCase() !== key) return;
    rcvCount += 1;
    const paySt = typeof getReceivingPaymentState === 'function'
      ? getReceivingPaymentState(r)
      : (() => {
          const stLow = String(r?.paymentStatus || 'Lunas').trim().toLowerCase();
          if (stLow === 'lunas' || stLow === 'tunai') return { isUnpaid: false, remVal: 0 };
          const tot = Math.max(0, Number(r?.totalPurchaseValue) || 0);
          const paid = (r?.paidAmount !== null && r?.paidAmount !== undefined && r?.paidAmount !== '') ? Math.max(0, Number(r.paidAmount) || 0) : 0;
          return { isUnpaid: tot > paid, remVal: Math.max(0, tot - paid) };
        })();
    if (paySt.isUnpaid && paySt.remVal > 0) unpaidTotal += paySt.remVal;
  });
  return { spCount, rcvCount, unpaidTotal };
}
window.getSupplierActivityStats = getSupplierActivityStats;

function renderSuppliersSummaryBar(filteredList) {
  const sumEl = document.getElementById('pbf-list-summary');
  if (!sumEl) return;
  const allCount = (state.suppliers || []).length;
  let totalUnpaidAll = 0;
  filteredList.forEach(s => {
    totalUnpaidAll += getSupplierActivityStats(s?.name).unpaidTotal;
  });
  sumEl.innerHTML = `${filteredList.length.toLocaleString('id-ID')} dari ${allCount.toLocaleString('id-ID')} PBF` +
    (totalUnpaidAll > 0 ? ` • Hutang Belum Lunas: <b class="text-rose-600 dark:text-rose-400">${formatRupiah(Math.round(totalUnpaidAll))}</b>` : ' • Hutang PBF: Rp 0');
}
window.renderSuppliersSummaryBar = renderSuppliersSummaryBar;

function renderSuppliersView() {
  const tbody = document.getElementById('suppliers-tbody');
  if (!tbody) return;
  const list = getFilteredSuppliersList();
  renderSuppliersSummaryBar(list);

  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="py-6 text-center text-xs text-slate-400">Belum ada data Distributor / PBF.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map(s => {
    const st = getSupplierActivityStats(s.name);
    const safeIdJs = escapeJsAttr(s.id);
    const safeNameJs = escapeJsAttr(s.name);
    const unpaidSub = st.unpaidTotal > 0
      ? `<div class="text-[10px] font-semibold text-rose-600 dark:text-rose-400 tabular-nums mt-0.5">${formatRupiah(Math.round(st.unpaidTotal))}</div>`
      : '';
    return `
      <tr>
        <td class="py-2.5 pr-2 text-left col-med-name">
          <p class="font-bold text-slate-900 dark:text-white">${escapeHtml(s.name)}</p>
          ${s.notes ? `<p class="text-[11px] text-slate-500">${escapeHtml(s.notes)}</p>` : ''}
        </td>
        <td class="py-2.5 px-2 font-mono text-xs text-center">${escapeHtml(s.licenseNo || '-')}</td>
        <td class="py-2.5 px-2 text-xs text-center">
          <p class="font-semibold">${escapeHtml(s.contactPerson || '-')}</p>
          <p class="text-slate-500 tabular-nums">${escapeHtml(s.phone || '-')}</p>
        </td>
        <td class="py-2.5 px-2 text-xs text-slate-600 dark:text-slate-300 text-center">${escapeHtml(s.address || '-')}</td>
        <td class="py-2.5 px-2 tabular-nums text-center">
          <div class="font-bold">${st.spCount.toLocaleString('id-ID')}</div>
          ${unpaidSub}
        </td>
        <td class="py-2.5 pl-2 whitespace-nowrap space-x-1 text-center">
          <button type="button" onclick="selectSupplierForSp('${safeNameJs}')" class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800 hover:bg-brand-100">Buat SP</button>
          ${iconActionBtn('Edit PBF', 'text-amber-600', `openEditSupplierModal('${safeIdJs}')`, ICON_EDIT)}
          ${iconActionBtn('Hapus PBF', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus PBF', 'Hapus distributor/PBF ${safeNameJs}?', () => deleteSupplier('${safeIdJs}'), 'danger')`, ICON_DELETE)}
        </td>
      </tr>
    `;
  }).join('');
}

function resetSupplierForm() {
  const form = document.getElementById('supplier-form');
  if (form) form.reset();
  const idEl = document.getElementById('pbf-edit-id');
  const titleEl = document.getElementById('pbf-form-title');
  if (idEl) idEl.value = '';
  if (titleEl) titleEl.textContent = 'Tambah Distributor / PBF';
}

function openEditSupplierModal(pbfId) {
  const s = (state.suppliers || []).find(item => String(item.id) === String(pbfId));
  if (!s) return;
  switchView('suppliers');
  document.getElementById('pbf-form-title').textContent = 'Edit Distributor / PBF';
  document.getElementById('pbf-edit-id').value = s.id;
  document.getElementById('pbf-name-input').value = s.name || '';
  document.getElementById('pbf-license-input').value = s.licenseNo || '';
  document.getElementById('pbf-phone-input').value = s.phone || '';
  document.getElementById('pbf-contact-input').value = s.contactPerson || '';
  document.getElementById('pbf-address-input').value = s.address || '';
  document.getElementById('pbf-notes-input').value = s.notes || '';
  document.getElementById('pbf-name-input').focus();
}

let _supplierSaveInFlight = false;
bindFormWithConfirmation(
  'supplier-form',
  'Konfirmasi Simpan Distributor / PBF',
  () => document.getElementById('pbf-edit-id').value ? 'Simpan perubahan data Distributor / PBF ini?' : 'Simpan Distributor / PBF baru ke daftar?',
  async function (e) {
    e.preventDefault();
    if (_supplierSaveInFlight) return;
    const editId = String(document.getElementById('pbf-edit-id').value || '').trim();
    const name = (document.getElementById('pbf-name-input').value || '').trim();
    if (!name) return;

    if (!Array.isArray(state.suppliers)) state.suppliers = [];
    const duplicatePbf = state.suppliers.find(item =>
      String(item.name || '').trim().toLowerCase() === name.toLowerCase() &&
      (!editId || String(item.id) !== editId)
    );
    if (duplicatePbf) {
      showToast(`Distributor / PBF "${duplicatePbf.name}" sudah terdaftar.`, 'error');
      return;
    }

    _supplierSaveInFlight = true;
    try {
      const payload = {
        id: editId || ('pbf-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5)),
        name,
        licenseNo: (document.getElementById('pbf-license-input').value || '').trim(),
        phone: (document.getElementById('pbf-phone-input').value || '').trim(),
        contactPerson: (document.getElementById('pbf-contact-input').value || '').trim(),
        address: (document.getElementById('pbf-address-input').value || '').trim(),
        notes: (document.getElementById('pbf-notes-input').value || '').trim()
      };

      if (editId) {
        const idx = state.suppliers.findIndex(item => String(item.id) === editId);
        if (idx !== -1) {
          const oldName = String(state.suppliers[idx].name || '').trim();
          state.suppliers[idx] = payload;
          if (oldName && oldName.toLowerCase() !== name.toLowerCase()) {
            const oldLow = oldName.toLowerCase();
            (state.purchaseOrders || []).forEach(sp => {
              if (String(sp.supplier || '').trim().toLowerCase() === oldLow) sp.supplier = name;
            });
            (state.receivings || []).forEach(rcv => {
              if (String(rcv.supplier || '').trim().toLowerCase() === oldLow) rcv.supplier = name;
            });
            (state.returns || []).forEach(rt => {
              if (String(rt.supplierName || '').trim().toLowerCase() === oldLow) rt.supplierName = name;
            });
            (state.stockMovements || []).forEach(mv => {
              if (String(mv.supplier || '').trim().toLowerCase() === oldLow) mv.supplier = name;
            });
          }
        }
        showToast('Data PBF diperbarui.');
      } else {
        state.suppliers.unshift(payload);
        showToast('Distributor / PBF ditambahkan.');
      }

      resetSupplierForm();
      refreshAllViews();
      try { await saveState(); } catch (_) {}
      if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
    } finally {
      _supplierSaveInFlight = false;
    }
  }
);

let _supplierDeleteInFlight = false;
async function deleteSupplier(pbfId) {
  if (_supplierDeleteInFlight) return;
  const idKey = String(pbfId || '').trim();
  const target = (state.suppliers || []).find(item => String(item.id) === idKey);
  if (!target) return;
  const targetName = String(target.name || '').trim().toLowerCase();
  const linkedSpCount = (state.purchaseOrders || []).filter(sp =>
    String(sp.supplier || '').trim().toLowerCase() === targetName
  ).length;
  const linkedRcvCount = (state.receivings || []).filter(rcv =>
    String(rcv.supplier || '').trim().toLowerCase() === targetName
  ).length;
  const linkedRetCount = (state.returns || []).filter(rt =>
    String(rt.supplierName || '').trim().toLowerCase() === targetName
  ).length;
  if (linkedSpCount > 0 || linkedRcvCount > 0 || linkedRetCount > 0) {
    const parts = [];
    if (linkedSpCount > 0) parts.push(`${linkedSpCount} SP`);
    if (linkedRcvCount > 0) parts.push(`${linkedRcvCount} penerimaan`);
    if (linkedRetCount > 0) parts.push(`${linkedRetCount} retur`);
    showToast(`PBF "${target.name}" tidak dapat dihapus karena masih tercatat pada ${parts.join(', ')}.`, 'error');
    return;
  }

  _supplierDeleteInFlight = true;
  try {
    state.suppliers = (state.suppliers || []).filter(item => String(item.id) !== idKey);
    const curEditId = String(document.getElementById('pbf-edit-id')?.value || '').trim();
    if (curEditId && curEditId === idKey) resetSupplierForm();
    refreshAllViews();
    try { await saveState(); } catch (_) {}
    if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
    showToast(`Distributor / PBF "${target.name}" dihapus.`);
  } finally {
    _supplierDeleteInFlight = false;
  }
}
