// =========================================================================
// import_commit.js — Modul Edit, Hapus & Simpan Komit Impor Obat (v215)
// =========================================================================

function editStagedImportRow(idx) {
  const row = Array.isArray(stagedImportRows) ? stagedImportRows[idx] : null;
  if (!row) return;

  const resolvedCat = resolveMatchedCategoryName(row.category);
  row.category = resolvedCat;

  if (typeof populateCategoryDropdowns === 'function') populateCategoryDropdowns();
  const formEl = document.getElementById('medicine-form');
  if (formEl) formEl.reset();

  // Tambahkan opsi golongan sementara di dropdown modal saja tanpa mencemari state.categories bila user klik Batal
  const catSel = document.getElementById('med-category');
  if (catSel && resolvedCat && !Array.from(catSel.options).some(o => String(o.value).toLowerCase() === resolvedCat.toLowerCase())) {
    const tmpOpt = document.createElement('option');
    tmpOpt.value = resolvedCat;
    tmpOpt.textContent = resolvedCat;
    catSel.appendChild(tmpOpt);
  }

  if (typeof setMedicineEditLockState === 'function') setMedicineEditLockState(false);
  document.getElementById('med-modal-title').textContent = 'Edit Obat (Pratinjau Import)';
  document.getElementById('med-edit-id').value = row.id || '';
  const stagedIdxEl = document.getElementById('med-edit-staged-idx');
  if (stagedIdxEl) stagedIdxEl.value = String(idx);

  document.getElementById('med-sku').value = row.sku || '';
  if (typeof window.refreshMedModalBarcodePreview === 'function') window.refreshMedModalBarcodePreview(row.sku || '', false);
  document.getElementById('med-name').value = row.name || '';
  if (catSel) catSel.value = resolvedCat;
  document.getElementById('med-unit').value = row.unit || 'Strip';
  document.getElementById('med-purchase-unit').value = row.purchaseUnit || 'Box';
  document.getElementById('med-unit-conv').value = Math.max(1, parseInt(row.unitConversion, 10) || 1);
  document.getElementById('med-stock').value = Math.round(Math.max(0, Number(row.stock) || 0) * 10) / 10;
  const minStockEl = document.getElementById('med-min-stock');
  if (minStockEl) minStockEl.value = Math.max(0, Number(row.minStock) || 10);
  const maxStockEl = document.getElementById('med-max-stock');
  if (maxStockEl) maxStockEl.value = Math.max(0, Number(row.maxStock) || 100);
  if (typeof updateMedicineModalMinMaxPreview === 'function') {
    updateMedicineModalMinMaxPreview(row);
  }
  document.getElementById('med-expiry').value = normalizeImportExpiryISO(row.expiryDate);
  if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('med-expiry');
  document.getElementById('med-buy-price').value = Math.max(0, Number(row.buyPrice) || 0);
  document.getElementById('med-price-mode').value = row.priceMode === 'manual' ? 'manual' : 'auto';
  document.getElementById('med-sell-price').value = Math.max(0, Number(row.sellPrice) || 0);
  document.getElementById('med-batch').value = (typeof normalizeImportBatchValue === 'function')
    ? normalizeImportBatchValue(row.batch)
    : ((row.batch && row.batch !== '-') ? row.batch : '');
  document.getElementById('med-notes').value = String(row.notes || '').trim();

  if (typeof onMedicinePricingInputChange === 'function') {
    onMedicinePricingInputChange(false);
  }

  document.getElementById('medicine-modal').classList.remove('hidden');
}

function removeStagedImportRow(idx) {
  if (!Array.isArray(stagedImportRows) || idx < 0 || idx >= stagedImportRows.length) return;
  const removed = stagedImportRows.splice(idx, 1)[0];
  renderImportPreviewTable();
  if (removed && typeof showToast === 'function') {
    showToast(`Item "${removed.name}" dihapus dari pratinjau.`);
  }
}

window.editStagedImportRow = editStagedImportRow;
window.removeStagedImportRow = removeStagedImportRow;

function handleImportSaveClick() {
  if (!Array.isArray(stagedImportRows) || !stagedImportRows.length) {
    previewImportRows();
  }
  if (!Array.isArray(stagedImportRows) || !stagedImportRows.length) {
    showToast('Tidak ada data pratinjau untuk disimpan.', 'error');
    return;
  }
  renderImportPreviewTable();
  const dupInfo = getStagedDuplicateNameAnalysis();
  if (dupInfo.hasDuplicates) {
    const sampleNames = dupInfo.duplicateLabels.slice(0, 3).join(', ');
    showToast(`Tidak bisa disimpan: ada nama obat yang sama (${sampleNames}).`, 'error');
    return;
  }
  const warnCnt = typeof getImportRowPriceWarning === 'function'
    ? stagedImportRows.filter(r => Boolean(getImportRowPriceWarning(r))).length
    : 0;
  const msg = warnCnt > 0
    ? `⚠️ PERHATIAN: Ada ${warnCnt.toLocaleString('id-ID')} dari ${stagedImportRows.length.toLocaleString('id-ID')} obat dengan harga jual Rp 0 atau di bawah harga beli (rugi). Tetap simpan seluruh ${stagedImportRows.length.toLocaleString('id-ID')} obat ke master stok?`
    : `Simpan seluruh ${stagedImportRows.length.toLocaleString('id-ID')} data obat hasil import ke daftar stok?`;
  if (typeof requestConfirmAction === 'function') {
    requestConfirmAction(
      'Konfirmasi Import Obat',
      msg,
      () => commitImportRows(),
      warnCnt > 0 ? 'warning' : 'primary'
    );
  } else {
    commitImportRows();
  }
}

let _importCommitInFlight = false;
async function commitImportRows() {
  if (_importCommitInFlight) return;
  if (!Array.isArray(stagedImportRows) || !stagedImportRows.length) {
    previewImportRows();
  }
  if (!Array.isArray(stagedImportRows) || !stagedImportRows.length) {
    showToast('Tidak ada data pratinjau untuk disimpan.', 'error');
    return;
  }
  renderImportPreviewTable();
  const dupInfo = getStagedDuplicateNameAnalysis();
  if (dupInfo.hasDuplicates) {
    const sampleNames = dupInfo.duplicateLabels.slice(0, 3).join(', ');
    showToast(`Tidak bisa disimpan: ada nama obat yang sama (${sampleNames}).`, 'error');
    return;
  }

  _importCommitInFlight = true;
  const saveBtn = document.getElementById('import-save-btn');
  if (saveBtn) saveBtn.disabled = true;
  try {
    if (!Array.isArray(state.categories)) state.categories = [];
    if (!Array.isArray(state.medicines)) state.medicines = [];

    const existingCatMap = new Map(
      state.categories.map(c => [String(c?.name || '').trim().toLowerCase(), String(c?.name || '').trim()])
    );
    const reservedSkus = new Set(
      state.medicines.map(m => String(m?.sku || '').trim().toUpperCase()).filter(Boolean)
    );
    let nextSeqFallback = getNextAutoSkuNumber(false);

    const autoSell = Boolean(document.getElementById('import-auto-sell-price')?.checked);
    const rowsToSave = stagedImportRows.map((r, i) => {
      const cleanName = String(r.name || '').trim();
      const catName = resolveMatchedCategoryName(r.category);
      const catKey = catName.toLowerCase();
      if (catName && !existingCatMap.has(catKey)) {
        existingCatMap.set(catKey, catName);
        state.categories.push({
          id: `cat-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          name: catName,
          markup: 25,
          markupPct: 25
        });
      }
      const finalCat = existingCatMap.get(catKey) || catName;
      const unit = String(r.unit || '').trim() || 'Strip';
      const purchaseUnit = String(r.purchaseUnit || '').trim() || 'Box';
      const unitConversion = Math.max(1, parseInt(r.unitConversion, 10) || 1);
      const stock = Math.round(Math.max(0, Number(r.stock) || 0) * 10) / 10;
      const buyPrice = Math.max(0, Math.round(Number(r.buyPrice) || 0));
      let sellPrice = Math.max(0, Math.round(Number(r.sellPrice) || 0));
      let priceMode = r.priceMode === 'manual' && sellPrice > 0 ? 'manual' : 'auto';
      if (sellPrice <= 0) {
        sellPrice = autoSell ? computeAutoSellPrice(buyPrice, finalCat) : 0;
        priceMode = 'auto';
      }
      const expiryDate = normalizeImportExpiryISO(r.expiryDate);
      const batch = (typeof normalizeImportBatchValue === 'function')
        ? normalizeImportBatchValue(r.batch)
        : String(r.batch || '').trim();
      let sku = String(r.sku || '').trim().toUpperCase();
      if (!sku || reservedSkus.has(sku)) {
        do {
          sku = `OBT-${String(nextSeqFallback++).padStart(4, '0')}`;
        } while (reservedSkus.has(sku));
      }
      reservedSkus.add(sku);

      return {
        id: r.id || `med-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        sku,
        name: cleanName,
        category: finalCat,
        unit,
        purchaseUnit,
        unitConversion,
        stock,
        minStock: Math.max(0, Number(r.minStock) || 10),
        maxStock: Math.max(50, Math.round(stock * 2)),
        buyPrice,
        grossBuyPrice: buyPrice,
        sellPrice,
        priceMode,
        batch,
        expiryDate,
        notes: String(r.notes || '').trim()
      };
    }).filter(item => item.name.length > 0);

    if (!rowsToSave.length) {
      showToast('Tidak ada baris obat valid untuk disimpan.', 'error');
      return;
    }

    for (let i = rowsToSave.length - 1; i >= 0; i--) {
      const medObj = rowsToSave[i];
      if (typeof ensureMedicineBatches === 'function') ensureMedicineBatches(medObj);
      if (typeof syncMedicinePrimaryBatchFromList === 'function') syncMedicinePrimaryBatchFromList(medObj);
      state.medicines.unshift(medObj);
      if ((Number(medObj.stock) || 0) > 0 && typeof logStockMovement === 'function') {
        logStockMovement(
          medObj.id,
          medObj.sku,
          'Masuk',
          'Import Obat Massal',
          Number(medObj.stock) || 0,
          0,
          Number(medObj.stock) || 0,
          (medObj.batch && medObj.batch !== '-') ? medObj.batch : '',
          medObj.expiryDate || ''
        );
      }
    }

    const savedCount = rowsToSave.length;
    stagedImportRows = [];
    importedRawSpreadsheetText = '';
    const fileInp = document.getElementById('import-csv-file');
    const sEl = document.getElementById('import-preview-search');
    const fEl = document.getElementById('import-preview-filter');
    if (fileInp) fileInp.value = '';
    if (sEl) sEl.value = '';
    if (fEl) fEl.value = 'all';
    renderImportPreviewTable();

    if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();
    refreshAllViews(false);
    try { await saveState(); } catch (_) {}
    if (typeof updateNotifBadge === 'function') updateNotifBadge(true);
    if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
    if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
    showToast(`${savedCount.toLocaleString('id-ID')} data obat berhasil diimport.`);
  } finally {
    _importCommitInFlight = false;
    if (typeof syncImportDuplicateValidationUI === 'function') syncImportDuplicateValidationUI();
  }
}
