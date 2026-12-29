// =========================================================================
// sp_save_jump.js — Modul Validasi, Simpan SP & Navigasi ke Penerimaan (v217)
// =========================================================================

function _validateSpDraftBeforeAction(isForPublish = true) {
  if (!Array.isArray(spDraftItems) || !spDraftItems.length) {
    showToast('Daftar item SP kosong.', 'error');
    return null;
  }
  const spType = document.getElementById('sp-type-select')?.value || 'SP Reguler';
  const needActive = isSpTypeRequiresActiveIngredient(spType);
  document.querySelectorAll('.sp-draft-active-input').forEach(inp => {
    const idx = parseInt(inp.getAttribute('data-draft-active-idx'), 10);
    if (!Number.isNaN(idx) && spDraftItems[idx]) {
      spDraftItems[idx].activeIngredient = String(inp.value || '').trim();
    }
  });
  document.querySelectorAll('.sp-draft-dosage-input').forEach(inp => {
    const idx = parseInt(inp.getAttribute('data-draft-dosage-idx'), 10);
    if (!Number.isNaN(idx) && spDraftItems[idx]) {
      spDraftItems[idx].dosageForm = String(inp.value || '').trim();
    }
  });

  if (spType.toLowerCase().includes('narkotika') && spDraftItems.length > 1) {
    showToast(`Sesuai ketentuan regulasi, 1 lembar SP Narkotika hanya boleh berisi maksimal 1 jenis obat narkotika (saat ini ${spDraftItems.length} item).`, 'error');
    return null;
  }

  if (needActive) {
    const missingActiveItem = spDraftItems.find(it => !String(it.activeIngredient || '').trim());
    if (missingActiveItem) {
      renderSpDraftTableOnly();
      showToast(`Untuk ${spType}, kolom Zat Aktif & Kekuatan wajib diisi pada "${missingActiveItem.name}".`, 'error');
      return null;
    }
    const missingDosageItem = spDraftItems.find(it => !String(it.dosageForm || '').trim());
    if (missingDosageItem) {
      renderSpDraftTableOnly();
      showToast(`Untuk ${spType}, kolom Bentuk Sediaan wajib diisi pada "${missingDosageItem.name}".`, 'error');
      return null;
    }
  }

  const rawSup = (document.getElementById('sp-supplier-select')?.value || '').trim();
  if (isForPublish && !rawSup) {
    const supSel = document.getElementById('sp-supplier-select');
    if (supSel) supSel.focus();
    showToast('Pilih Distributor / PBF terlebih dahulu sebelum menerbitkan SP.', 'error');
    return null;
  }

  const date = (typeof _syncSpDateFromDisplay === 'function' ? _syncSpDateFromDisplay('sp-date-input') : (document.getElementById('sp-date-input')?.value || '').trim()) || getTodayISO();
  const notes = (document.getElementById('sp-notes-input')?.value || '').trim();
  return { spType, needActive, supplier: rawSup || 'Umum', date, notes };
}
window._validateSpDraftBeforeAction = _validateSpDraftBeforeAction;

function handlePublishPurchaseOrderClick() {
  const checked = _validateSpDraftBeforeAction(true);
  if (!checked) return;
  const previewNo = getNextSpNumber(checked.spType);
  requestConfirmAction(
    'Konfirmasi Terbitkan SP',
    `Terbitkan ${checked.spType} (${previewNo}) ke "${checked.supplier}" berisi ${spDraftItems.length} item obat?`,
    () => executeSavePurchaseOrder(),
    'primary'
  );
}
window.handlePublishPurchaseOrderClick = handlePublishPurchaseOrderClick;

let _spSaveInFlight = false;
async function executeSavePurchaseOrder() {
  if (_spSaveInFlight) return;
  const checked = _validateSpDraftBeforeAction(true);
  if (!checked) return;
  _spSaveInFlight = true;
  const pubBtn = document.getElementById('sp-publish-btn');
  if (pubBtn) pubBtn.disabled = true;
  try {
    const { spType, needActive, supplier, date, notes } = checked;
    const id = getNextSpNumber(spType);
    const supObj = (state.suppliers || []).find(s => String(s?.name || '').trim().toLowerCase() === supplier.toLowerCase());

    state.purchaseOrders.unshift({
      id,
      spNo: id,
      timestamp: new Date().toISOString(),
      spType,
      date,
      supplierId: supObj?.id || '',
      supplier,
      apotekerName: state.settings.apotekerName || '-',
      siaNumber: state.settings.siaNumber || '-',
      sipaNumber: state.settings.sipaNumber || '-',
      notes,
      status: 'Menunggu Kedatangan',
      items: spDraftItems.map(i => ({
        ...i,
        qtyOrdered: Math.max(1, parseInt(i.qtyOrdered, 10) || 1),
        qtyReceived: 0,
        activeIngredient: needActive ? String(i.activeIngredient || '').trim() : '',
        dosageForm: needActive ? String(i.dosageForm || '').trim() : ''
      }))
    });

    spDraftItems = [];
    const notesEl = document.getElementById('sp-notes-input');
    if (notesEl) notesEl.value = '';
    refreshAllViews();
    try { await saveState(); } catch (_) {}
    if (typeof updateNotifBadge === 'function') updateNotifBadge(true);
    if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
    if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
    showToast(`${id} diterbitkan.`);
  } finally {
    _spSaveInFlight = false;
    if (pubBtn) pubBtn.disabled = false;
  }
}

function jumpToReceivingSp(spId) {
  switchView('receiving');
  if (typeof renderReceivingView === 'function') {
    renderReceivingView();
  }
  const sel = document.getElementById('rcv-sp-select');
  if (sel && spId) {
    const idKey = String(spId);
    if (![...sel.options].some(o => String(o.value) === idKey)) {
      const spObj = (state.purchaseOrders || []).find(o => String(o.id) === idKey);
      const opt = document.createElement('option');
      opt.value = idKey;
      opt.textContent = spObj ? `${spObj.id} — ${spObj.supplier}` : idKey;
      sel.appendChild(opt);
    }
    sel.value = idKey;
    if (typeof onReceivingSpSelectionChange === 'function') {
      onReceivingSpSelectionChange();
    }
  }
}
