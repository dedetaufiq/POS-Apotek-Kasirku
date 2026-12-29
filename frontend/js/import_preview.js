// =========================================================================
// import_preview.js — Modul Preview, Duplikasi & Tabel Staging Impor (v215)
// =========================================================================

function _fmtImpStock1(v) {
  const r = Math.round(Math.max(0, Number(v) || 0) * 10) / 10;
  return r.toLocaleString('id-ID', { maximumFractionDigits: 1 });
}

function handleImportCsvFile(event) {
  const inp = event?.target;
  const file = inp?.files?.[0];
  if (!file) return;
  const fname = String(file.name || '').toLowerCase();

  if (fname.endsWith('.xlsx')) {
    const reader = new FileReader();
    reader.onload = async function (e) {
      try {
        if (typeof startBusy === 'function') startBusy('Membaca file Excel (.xlsx)...');
        const b64 = arrayBufferToBase64(e.target?.result);
        const resp = await fetch('/api/parse-import-xlsx', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contentBase64: b64 })
        });
        const data = await resp.json().catch(function () { return null; });
        if (!resp.ok || !data || !data.ok) {
          throw new Error((data && data.error) || ('HTTP ' + resp.status));
        }
        const rows2d = Array.isArray(data.rows) ? data.rows : [];
        importedRawSpreadsheetText = rows2d
          .map(r => (Array.isArray(r) ? r.map(formatCsvCellForTextarea).join(',') : ''))
          .filter(Boolean)
          .join('\n');
        previewImportRows();
      } catch (err) {
        if (typeof showToast === 'function') {
          showToast('Gagal membaca file Excel: ' + (err && err.message ? err.message : err), 'error');
        }
      } finally {
        if (inp) inp.value = '';
        if (typeof stopBusy === 'function') stopBusy();
      }
    };
    reader.onerror = function () {
      if (inp) inp.value = '';
      if (typeof showToast === 'function') showToast('Gagal membaca file dari disk.', 'error');
    };
    reader.readAsArrayBuffer(file);
    return;
  }

  if (fname.endsWith('.csv') || fname.endsWith('.txt')) {
    const reader = new FileReader();
    reader.onload = function (e) {
      try {
        importedRawSpreadsheetText = String(e.target?.result || '');
        previewImportRows();
      } catch (err) {
        if (typeof showToast === 'function') {
          showToast('Gagal membaca file CSV: ' + (err && err.message ? err.message : err), 'error');
        }
      } finally {
        if (inp) inp.value = '';
      }
    };
    reader.onerror = function () {
      if (inp) inp.value = '';
      if (typeof showToast === 'function') showToast('Gagal membaca file CSV.', 'error');
    };
    reader.readAsText(file, 'utf-8');
    return;
  }

  if (inp) inp.value = '';
  if (fname.endsWith('.xls')) {
    if (typeof showToast === 'function') {
      showToast('Simpan file Excel sebagai .xlsx (Excel Workbook) atau .csv terlebih dahulu agar dapat diimpor.', 'error');
    }
    return;
  }

  if (typeof showToast === 'function') {
    showToast('Format file tidak didukung. Gunakan file Excel (.xlsx) atau CSV (.csv).', 'error');
  }
}

function previewImportRows() {
  const tbody = document.getElementById('import-preview-tbody');
  const autoSell = Boolean(document.getElementById('import-auto-sell-price')?.checked);
  if (!tbody) return;

  const raw = String(importedRawSpreadsheetText || '').replace(/^\uFEFF/, '').trim();
  if (!raw) {
    stagedImportRows = [];
    renderImportPreviewTable();
    tbody.innerHTML = `<tr><td colspan="10" class="py-5 text-center text-rose-500">Pilih file Excel (.xlsx / .csv) atau klik Contoh terlebih dahulu.</td></tr>`;
    return;
  }

  const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const firstLine = lines[0].toLowerCase();
  const delimiter = lines[0].includes(';') && !lines[0].includes(',') ? ';' : ',';
  const hasHeader = (
    firstLine.includes('nama') ||
    firstLine.includes('golongan') ||
    firstLine.includes('satuan') ||
    firstLine.includes('stok_awal') ||
    firstLine.includes('stok') ||
    firstLine.includes('harga_beli') ||
    firstLine.includes('harga_jual') ||
    firstLine.includes('catatan')
  );
  const dataLines = hasHeader ? lines.slice(1) : lines;

  // Hitung urutan SKU hanya dari master state.medicines agar klik Pratinjau ulang tidak melompatkan nomor SKU
  let nextSkuSeq = getNextAutoSkuNumber(false);
  const reservedSkus = new Set(
    (Array.isArray(state?.medicines) ? state.medicines : [])
      .map(m => String(m?.sku || '').trim().toUpperCase())
      .filter(Boolean)
  );
  const parsedRows = [];

  for (let idx = 0; idx < dataLines.length; idx++) {
    const cols = parseImportCsvLine(dataLines[idx], delimiter);
    const name = String(cols[0] || '').trim();
    if (!name) continue;

    const category = resolveMatchedCategoryName(cols[1]);
    const unit = String(cols[2] || '').trim() || 'Strip';
    const purchaseUnit = String(cols[3] || '').trim() || 'Box';
    const unitConversion = Math.max(1, parseInt(String(cols[4] ?? 1).replace(/[^\d-]/g, ''), 10) || 1);
    const stock = typeof parseImportStockNumber === 'function'
      ? parseImportStockNumber(cols[5])
      : Math.max(0, Number(String(cols[5] ?? 0).replace(',', '.')) || 0);
    const expiryDate = normalizeImportExpiryISO(cols[6]);
    const batch = (typeof normalizeImportBatchValue === 'function')
      ? normalizeImportBatchValue(cols[7])
      : String(cols[7] || '').trim();
    const buyPrice = typeof parseImportMoneyNumber === 'function'
      ? parseImportMoneyNumber(cols[8])
      : Math.max(0, Number(String(cols[8] ?? 0).replace(/[^\d.-]/g, '')) || 0);

    const rawSellStr = String(cols[9] ?? '').trim();
    const parsedSellNum = rawSellStr !== ''
      ? (typeof parseImportMoneyNumber === 'function' ? parseImportMoneyNumber(rawSellStr) : (Number(rawSellStr.replace(/[^\d.-]/g, '')) || 0))
      : 0;
    let sellPrice = Math.max(0, parsedSellNum);
    let priceMode = 'manual';
    if (sellPrice <= 0) {
      sellPrice = autoSell ? computeAutoSellPrice(buyPrice, category) : 0;
      priceMode = 'auto';
    }
    const notes = String(cols[10] ?? '').trim();

    let sku = `OBT-${String(nextSkuSeq++).padStart(4, '0')}`;
    while (reservedSkus.has(sku.toUpperCase())) {
      sku = `OBT-${String(nextSkuSeq++).padStart(4, '0')}`;
    }
    reservedSkus.add(sku.toUpperCase());

    parsedRows.push({
      id: `med-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      sku,
      name,
      category,
      unit,
      purchaseUnit,
      unitConversion,
      stock,
      minStock: 10,
      maxStock: Math.max(50, Math.round(stock * 2)),
      buyPrice,
      grossBuyPrice: buyPrice,
      sellPrice,
      priceMode,
      batch,
      expiryDate,
      notes
    });
  }

  stagedImportRows = parsedRows;
  const sEl = document.getElementById('import-preview-search');
  const fEl = document.getElementById('import-preview-filter');
  if (sEl) sEl.value = '';
  if (fEl) fEl.value = 'all';
  renderImportPreviewTable();

  if (stagedImportRows.length) {
    showToast(`${stagedImportRows.length.toLocaleString('id-ID')} baris obat siap dipratinjau.`);
  }
}

function onImportAutoSellToggle() {
  if (!Array.isArray(stagedImportRows) || !stagedImportRows.length) return;
  const autoSell = Boolean(document.getElementById('import-auto-sell-price')?.checked);
  stagedImportRows.forEach(r => {
    if (!r || r.priceMode === 'manual') return;
    r.sellPrice = autoSell ? computeAutoSellPrice(r.buyPrice, r.category) : 0;
  });
  renderImportPreviewTable();
}
window.onImportAutoSellToggle = onImportAutoSellToggle;

function changeStagedImportCategory(idx, newCat) {
  const row = Array.isArray(stagedImportRows) ? stagedImportRows[idx] : null;
  if (!row) return;
  row.category = resolveMatchedCategoryName(newCat);
  const autoSell = Boolean(document.getElementById('import-auto-sell-price')?.checked);
  // Jangan menimpa harga jual manual dari file Excel saat mengganti golongan
  if (row.priceMode !== 'manual') {
    row.sellPrice = autoSell ? computeAutoSellPrice(row.buyPrice, row.category) : 0;
    row.priceMode = 'auto';
  }
  renderImportPreviewTable();
}

function normalizeMedNameKey(name) {
  return String(name || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

function getStagedDuplicateNameAnalysis() {
  const rows = Array.isArray(stagedImportRows) ? stagedImportRows : [];
  const existingMedNames = new Set(
    (Array.isArray(state?.medicines) ? state.medicines : [])
      .map(m => normalizeMedNameKey(m?.name))
      .filter(Boolean)
  );
  const stagedCounts = new Map();
  rows.forEach(r => {
    const key = normalizeMedNameKey(r?.name);
    if (key) {
      stagedCounts.set(key, (stagedCounts.get(key) || 0) + 1);
    }
  });

  const duplicateIndices = new Set();
  const reasonsByIndex = new Map();
  const duplicateLabels = new Set();

  rows.forEach((r, idx) => {
    const rawName = String(r?.name || '').trim();
    const key = normalizeMedNameKey(rawName);
    if (!key) return;
    const reasons = [];
    if ((stagedCounts.get(key) || 0) > 1) {
      reasons.push('Duplikat di pratinjau');
    }
    if (existingMedNames.has(key)) {
      reasons.push('Sudah ada di stok');
    }
    if (reasons.length) {
      duplicateIndices.add(idx);
      reasonsByIndex.set(idx, reasons.join(' & '));
      duplicateLabels.add(rawName);
    }
  });

  return {
    hasDuplicates: duplicateIndices.size > 0,
    duplicateIndices,
    reasonsByIndex,
    duplicateLabels: Array.from(duplicateLabels)
  };
}

function getImportRowPriceWarning(r) {
  const buy = Math.max(0, Number(r?.buyPrice) || 0);
  const sell = Math.max(0, Number(r?.sellPrice) || 0);
  if (sell <= 0) return { type: 'zero', label: 'Harga Rp 0' };
  if (buy > 0 && sell < buy) return { type: 'loss', label: `Rugi ${formatRupiah(Math.round(buy - sell))}` };
  return null;
}
window.getImportRowPriceWarning = getImportRowPriceWarning;

function syncImportDuplicateValidationUI(analysis) {
  const warnEl = document.getElementById('import-duplicate-warning');
  const saveBtn = document.getElementById('import-save-btn');
  const remDupBtn = document.getElementById('import-remove-dups-btn');
  const clearBtn = document.getElementById('import-clear-btn');
  const sumBar = document.getElementById('import-summary-bar');
  const sumText = document.getElementById('import-summary-text');
  const rows = Array.isArray(stagedImportRows) ? stagedImportRows : [];
  const info = analysis || getStagedDuplicateNameAnalysis();

  if (warnEl) {
    if (info.hasDuplicates) {
      const sampleNames = info.duplicateLabels.slice(0, 4).map(n => `"${escapeHtml(n)}"`).join(', ');
      const extra = info.duplicateLabels.length > 4 ? ` (+${info.duplicateLabels.length - 4} lainnya)` : '';
      warnEl.innerHTML = `Ditemukan <b>${info.duplicateIndices.size.toLocaleString('id-ID')}</b> baris nama obat yang sama (${sampleNames}${extra}). Edit nama, hapus satu per satu, atau klik <b>Hapus Semua Duplikat</b> agar dapat disimpan.`;
      warnEl.classList.remove('hidden');
    } else {
      warnEl.textContent = '';
      warnEl.classList.add('hidden');
    }
  }

  if (remDupBtn) remDupBtn.classList.toggle('hidden', !info.hasDuplicates);
  if (clearBtn) clearBtn.classList.toggle('hidden', rows.length === 0);

  if (sumBar && sumText) {
    if (!rows.length) {
      sumBar.classList.add('hidden');
    } else {
      const warnCnt = rows.filter(r => Boolean(getImportRowPriceWarning(r))).length;
      const totHpp = rows.reduce((s, r) => s + (Math.max(0, Number(r?.stock) || 0) * Math.max(0, Number(r?.buyPrice) || 0)), 0);
      const validCnt = Math.max(0, rows.length - info.duplicateIndices.size);
      sumBar.classList.remove('hidden');
      sumText.innerHTML = `Total: <b>${rows.length.toLocaleString('id-ID')}</b> • Valid: <b class="text-emerald-600">${validCnt.toLocaleString('id-ID')}</b>`
        + (info.duplicateIndices.size > 0 ? ` • Duplikat: <b class="text-rose-600">${info.duplicateIndices.size.toLocaleString('id-ID')}</b>` : '')
        + (warnCnt > 0 ? ` • Harga Rugi/0: <b class="text-amber-600">${warnCnt.toLocaleString('id-ID')}</b>` : '')
        + ` • Est. Nilai HPP: <b>${formatRupiah(Math.round(totHpp))}</b>`;
    }
  }

  if (saveBtn) {
    if (info.hasDuplicates || !rows.length) {
      saveBtn.disabled = true;
      saveBtn.title = info.hasDuplicates
        ? 'Tidak bisa disimpan karena ada nama obat yang sama'
        : 'Belum ada data pratinjau';
      saveBtn.classList.add('opacity-50', 'cursor-not-allowed');
    } else {
      saveBtn.disabled = false;
      saveBtn.removeAttribute('title');
      saveBtn.classList.remove('opacity-50', 'cursor-not-allowed');
    }
  }
}

function removeAllStagedDuplicateRows() {
  if (!Array.isArray(stagedImportRows) || !stagedImportRows.length) return;
  const existingNames = new Set(
    (Array.isArray(state?.medicines) ? state.medicines : [])
      .map(m => normalizeMedNameKey(m?.name))
      .filter(Boolean)
  );
  const seenInFile = new Set();
  const kept = [];
  let removed = 0;
  stagedImportRows.forEach(r => {
    const key = normalizeMedNameKey(r?.name);
    if (!key || existingNames.has(key) || seenInFile.has(key)) {
      removed += 1;
      return;
    }
    seenInFile.add(key);
    kept.push(r);
  });
  stagedImportRows = kept;
  renderImportPreviewTable();
  if (typeof showToast === 'function') {
    showToast(`${removed.toLocaleString('id-ID')} baris duplikat dihapus; tersisa ${kept.length.toLocaleString('id-ID')} baris valid.`);
  }
}
window.removeAllStagedDuplicateRows = removeAllStagedDuplicateRows;

function clearStagedImportRows() {
  stagedImportRows = [];
  importedRawSpreadsheetText = '';
  const fileInp = document.getElementById('import-csv-file');
  const sEl = document.getElementById('import-preview-search');
  const fEl = document.getElementById('import-preview-filter');
  if (fileInp) fileInp.value = '';
  if (sEl) sEl.value = '';
  if (fEl) fEl.value = 'all';
  renderImportPreviewTable();
  if (typeof showToast === 'function') showToast('Pratinjau import dibersihkan.');
}
window.clearStagedImportRows = clearStagedImportRows;

function renderImportPreviewTable() {
  const tbody = document.getElementById('import-preview-tbody');
  if (!tbody) return;

  if (!Array.isArray(stagedImportRows) || !stagedImportRows.length) {
    tbody.innerHTML = `<tr><td colspan="10" class="py-5 text-center text-slate-400">Tidak ada baris obat pada pratinjau.</td></tr>`;
    syncImportDuplicateValidationUI({ hasDuplicates: false, duplicateIndices: new Set(), reasonsByIndex: new Map(), duplicateLabels: [] });
    return;
  }

  const catChoices = getCategoryOptionChoices();
  const dupInfo = getStagedDuplicateNameAnalysis();
  const q = String(document.getElementById('import-preview-search')?.value || '').toLowerCase().trim();
  const fMode = String(document.getElementById('import-preview-filter')?.value || 'all');

  const indexedRows = stagedImportRows
    .map((row, idx) => ({ row, idx }))
    .filter(({ row, idx }) => {
      if (fMode === 'dup' && !dupInfo.duplicateIndices.has(idx)) return false;
      if (fMode === 'warn' && !getImportRowPriceWarning(row)) return false;
      if (!q) return true;
      return (
        String(row.name || '').toLowerCase().includes(q) ||
        String(row.sku || '').toLowerCase().includes(q) ||
        String(row.category || '').toLowerCase().includes(q) ||
        String(row.batch || '').toLowerCase().includes(q)
      );
    });

  if (!indexedRows.length) {
    tbody.innerHTML = `<tr><td colspan="10" class="py-5 text-center text-slate-400">Tidak ada baris pratinjau yang cocok dengan filter.</td></tr>`;
    syncImportDuplicateValidationUI(dupInfo);
    return;
  }

  tbody.innerHTML = indexedRows.map(({ row: r, idx }) => {
    const currentCat = resolveMatchedCategoryName(r.category);
    const optionsList = catChoices.includes(currentCat) ? catChoices : [currentCat, ...catChoices];
    const selectHtml = `<select onchange="changeStagedImportCategory(${idx}, this.value)" class="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs text-slate-800 dark:text-slate-100">${
      optionsList.map(opt => `<option value="${escapeHtml(opt)}"${opt === currentCat ? ' selected' : ''}>${escapeHtml(opt)}</option>`).join('')
    }</select>`;

    const factor = Math.max(1, parseInt(r.unitConversion, 10) || 1);
    const pUnit = String(r.purchaseUnit || 'Box').trim() || 'Box';
    const sUnit = String(r.unit || 'Strip').trim() || 'Strip';
    const sellBadge = r.priceMode === 'auto'
      ? `<span class="ml-1 text-[10px] font-normal text-emerald-600 dark:text-emerald-400">(auto)</span>`
      : '';
    const priceWarn = getImportRowPriceWarning(r);
    const priceWarnHtml = priceWarn
      ? `<div class="mt-0.5"><span class="inline-block px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">⚠️ ${escapeHtml(priceWarn.label)}</span></div>`
      : '';

    const isDup = dupInfo.duplicateIndices.has(idx);
    const dupReason = dupInfo.reasonsByIndex.get(idx) || 'Nama obat sama';
    const rowClass = isDup
      ? 'bg-rose-50/90 dark:bg-rose-950/35 text-rose-950 dark:text-rose-100'
      : '';
    const nameBadgeHtml = isDup
      ? `<div class="mt-1"><span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-900/70 text-rose-700 dark:text-rose-200 border border-rose-300 dark:border-rose-700">${escapeHtml(dupReason)}</span></div>`
      : '';

    const noteSubHtml = String(r.notes || '').trim()
      ? `<div class="text-[11px] font-normal text-slate-500 dark:text-slate-400 mt-0.5">${escapeHtml(String(r.notes).trim())}</div>`
      : '';
    return `
    <tr class="${rowClass}">
      <td class="py-2 px-3 font-mono text-xs font-semibold text-center">${escapeHtml(r.sku)}</td>
      <td class="py-2 px-3 font-semibold ${isDup ? 'text-rose-700 dark:text-rose-300' : ''} text-left col-med-name">${escapeHtml(r.name)}${noteSubHtml}${nameBadgeHtml}</td>
      <td class="py-2 px-3 text-center">${selectHtml}</td>
      <td class="py-2 px-3 text-center">${escapeHtml(sUnit)}</td>
      <td class="py-2 px-3 tabular-nums text-center">${escapeHtml(pUnit)} <span class="text-slate-400">(isi ${factor})</span></td>
      <td class="py-2 px-3 tabular-nums text-center">${_fmtImpStock1(r.stock)} ${escapeHtml(sUnit)}</td>
      <td class="py-2 px-3 tabular-nums text-center">
        <div>${escapeHtml(formatDateDDMMYYYY(r.expiryDate))}</div>
        <div class="text-[11px] text-slate-400">${escapeHtml(r.batch || '-')}</div>
      </td>
      <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(r.buyPrice)}</td>
      <td class="py-2 px-3 tabular-nums font-semibold text-center"><div>${formatRupiah(r.sellPrice)}${sellBadge}</div>${priceWarnHtml}</td>
      <td class="py-2 px-3 whitespace-nowrap text-center">
        <div class="inline-flex items-center gap-1.5">
          <button type="button" onclick="editStagedImportRow(${idx})" class="px-2 py-1 rounded-lg text-[11px] font-semibold border border-sky-300 dark:border-sky-700 text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/40">
            Edit
          </button>
          <button type="button" onclick="removeStagedImportRow(${idx})" class="px-2 py-1 rounded-lg text-[11px] font-semibold border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40">
            Hapus
          </button>
        </div>
      </td>
    </tr>
  `;
  }).join('');

  syncImportDuplicateValidationUI(dupInfo);
}
