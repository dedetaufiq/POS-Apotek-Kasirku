// =========================================================================
// so_row_actions.js — Modul Aksi Baris & Input Stock Opname (v73)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function updateSoRowVisualState(medId, rowEl, draft, variance) {
  if (!rowEl) return;
  const isChecked = Boolean(draft && (draft.checked || draft.adjusted));
  const isAdjusted = Boolean(draft && draft.adjusted);

  rowEl.className = isChecked
    ? 'bg-emerald-50/70 dark:bg-emerald-950/25 transition-colors'
    : 'transition-colors';

  const checkCol = rowEl.querySelector('.so-check-cell');
  if (checkCol) {
    checkCol.innerHTML = isChecked
      ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300" title="Obat sudah dihitung SO">✓ Sudah SO</span>`
      : `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">Belum</span>`;
  }

  const varCell = rowEl.querySelector('.so-var-cell');
  if (varCell) {
    const v1 = Math.round((Number(variance) || 0) * 10) / 10;
    const vTxt = v1.toLocaleString('id-ID', { maximumFractionDigits: 1 });
    varCell.textContent = v1 > 0 ? '+' + vTxt : vTxt;
    varCell.className = `so-var-cell py-2.5 px-2 tabular-nums font-bold ${v1 > 0 ? 'text-emerald-600' : v1 < 0 ? 'text-rose-600' : 'text-slate-500'} text-center`;
  }

  const badgeEl = rowEl.querySelector('.so-status-badge');
  if (badgeEl) {
    if (isAdjusted) {
      badgeEl.className = 'so-status-badge ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300';
      badgeEl.textContent = 'Tersesuaikan';
    } else if (isChecked) {
      badgeEl.className = 'so-status-badge ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300';
      badgeEl.textContent = 'Sudah Di-SO';
    } else {
      badgeEl.className = 'so-status-badge ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300';
      badgeEl.textContent = 'Belum SO';
    }
  }

  const markBtn = rowEl.querySelector('.so-mark-btn');
  if (markBtn) {
    markBtn.textContent = isChecked ? 'Tandai Ulang' : 'Tandai Sudah SO';
    markBtn.className = isChecked
      ? 'so-mark-btn px-2.5 py-1 rounded-lg text-xs font-semibold border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/40'
      : 'so-mark-btn px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white';
  }
}

// [v43] Modul Tabel Stock Opname dipindahkan ke stock_opname.js
function onSoPhysicalChange(medId, val, inputEl = null) {
  if (!isSoSessionActive()) {
    showToast('Klik tombol "Mulai SO" terlebih dahulu sebelum mengisi stok fisik.', 'error');
    return;
  }
  ensureSoSessionInitialized();
  const med = (state.medicines || []).find(m => String(m.id) === String(medId));
  const rawStr = String(val ?? '').trim().replace(',', '.');
  const parsed = Number.parseFloat(rawStr);
  const physStock = (Number.isFinite(parsed) && parsed > 0) ? Math.round(parsed * 10) / 10 : 0;
  const activeSoDate = getLockedOrSelectedSoDate();
  const pastMap = getCachedPastDateStockMap(activeSoDate);
  const prevRaw = soDraftMap[medId];
  const sysStock = med ? getSoDisplaySystemStock(med, prevRaw, activeSoDate, pastMap) : 0;
  const prev = prevRaw || { notes: '', adjusted: false, lastSystemStock: sysStock, lastAdjustedStock: sysStock };

  const updated = {
    ...prev,
    systemStock: sysStock,
    lastSystemStock: prev.adjusted ? (prev.lastSystemStock ?? sysStock) : sysStock,
    physicalStock: physStock,
    checked: true,
    userEdited: true,
    adjusted: Boolean(prev.adjusted)
  };
  soDraftMap[medId] = updated;

  const variance = physStock - sysStock;
  const rowEl = (inputEl && inputEl.closest('tr')) || document.querySelector(`#so-table-tbody tr[data-so-med-id="${CSS.escape(String(medId))}"]`);
  updateSoRowVisualState(medId, rowEl, updated, variance);

  const { checkedCount, totalCount } = getSoProgressCounts();
  syncSoSessionToolbarUI(checkedCount, totalCount);
  scheduleSoDraftSave();
}

function onSoNotesChange(medId, val, inputEl = null) {
  if (!isSoSessionActive()) return;
  ensureSoSessionInitialized();
  const med = (state.medicines || []).find(m => String(m.id) === String(medId));
  const activeSoDate = getLockedOrSelectedSoDate();
  const pastMap = getCachedPastDateStockMap(activeSoDate);
  const prevRaw = soDraftMap[medId];
  const sysStock = med ? Math.round(Math.max(0, Number(getSoDisplaySystemStock(med, prevRaw, activeSoDate, pastMap)) || 0) * 10) / 10 : 0;
  const prev = prevRaw || { physicalStock: sysStock, checked: false, userEdited: false, notes: '', adjusted: false, lastSystemStock: sysStock, lastAdjustedStock: sysStock };
  const hasNote = String(val || '').trim().length > 0;
  const updated = {
    ...prev,
    systemStock: (hasNote || prev.checked || prev.adjusted) ? sysStock : prev.systemStock,
    notes: val,
    checked: hasNote ? true : Boolean(prev.checked)
  };
  soDraftMap[medId] = updated;

  if (hasNote && !prev.checked) {
    const rowEl = (inputEl && inputEl.closest('tr')) || document.querySelector(`#so-table-tbody tr[data-so-med-id="${CSS.escape(String(medId))}"]`);
    const physStock = Math.round(Math.max(0, Number(updated.physicalStock) || 0) * 10) / 10;
    updateSoRowVisualState(medId, rowEl, updated, physStock - sysStock);
    const { checkedCount, totalCount } = getSoProgressCounts();
    syncSoSessionToolbarUI(checkedCount, totalCount);
  }
  scheduleSoDraftSave();
}

function markSingleSoChecked(medId, btnEl = null) {
  if (!isSoSessionActive()) {
    showToast('Klik tombol "Mulai SO" terlebih dahulu.', 'error');
    return;
  }
  ensureSoSessionInitialized();
  const med = (state.medicines || []).find(m => String(m.id) === String(medId));
  if (!med) return;
  const activeSoDate = getLockedOrSelectedSoDate();
  const pastMap = getCachedPastDateStockMap(activeSoDate);
  const prevRaw = soDraftMap[medId];
  const sysStock = Math.round(Math.max(0, Number(getSoDisplaySystemStock(med, prevRaw, activeSoDate, pastMap)) || 0) * 10) / 10;
  const prev = prevRaw || { physicalStock: sysStock, checked: false, userEdited: false, notes: '', adjusted: false, lastSystemStock: sysStock, lastAdjustedStock: sysStock };

  const physStock = Math.round(Math.max(0, Number(prev.physicalStock) || 0) * 10) / 10;
  const updated = {
    ...prev,
    systemStock: sysStock,
    lastSystemStock: prev.adjusted ? (prev.lastSystemStock ?? sysStock) : sysStock,
    physicalStock: physStock,
    checked: true,
    userEdited: true
  };
  soDraftMap[medId] = updated;

  const rowEl = (btnEl && btnEl.closest('tr')) || document.querySelector(`#so-table-tbody tr[data-so-med-id="${CSS.escape(String(medId))}"]`);
  updateSoRowVisualState(medId, rowEl, updated, physStock - sysStock);

  const { checkedCount, totalCount } = getSoProgressCounts();
  syncSoSessionToolbarUI(checkedCount, totalCount);
  scheduleSoDraftSave();
  showToast(`${med.name} ditandai sudah di-SO.`);
}

function generateNextUniqueSoId(dateIso) {
  const cleanDate = String(dateIso || getTodayISO()).slice(0, 10).replace(/-/g, '');
  const prefix = 'SO-' + cleanDate + '-';
  const existingIds = new Set();
  let maxSeq = 0;
  (Array.isArray(state.stockOpnames) ? state.stockOpnames : []).forEach(s => {
    const sid = String(s?.id || '').trim();
    if (!sid) return;
    existingIds.add(sid);
    if (sid.startsWith(prefix)) {
      const n = parseInt(sid.slice(prefix.length), 10);
      if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
    }
  });
  let seq = maxSeq + 1;
  let candidate = prefix + String(seq).padStart(2, '0');
  while (existingIds.has(candidate)) {
    seq += 1;
    candidate = prefix + String(seq).padStart(2, '0');
  }
  return candidate;
}

function markVisibleSoPageChecked() {
  if (!isSoSessionActive()) {
    showToast('Klik tombol "Mulai SO" terlebih dahulu.', 'error');
    return;
  }
  const rows = document.querySelectorAll('#so-table-tbody tr[data-so-med-id]');
  if (!rows.length) {
    showToast('Tidak ada obat pada halaman ini.', 'info');
    return;
  }
  ensureSoSessionInitialized();
  const activeSoDate = getLockedOrSelectedSoDate();
  const pastMap = getCachedPastDateStockMap(activeSoDate);
  let newlyMarked = 0;
  rows.forEach(tr => {
    const medId = tr.getAttribute('data-so-med-id');
    if (!medId) return;
    const med = (state.medicines || []).find(m => String(m.id) === String(medId));
    if (!med) return;
    const prevRaw = soDraftMap[med.id];
    const sysStock = Math.round(Math.max(0, Number(getSoDisplaySystemStock(med, prevRaw, activeSoDate, pastMap)) || 0) * 10) / 10;
    const prev = prevRaw || { physicalStock: sysStock, checked: false, userEdited: false, notes: '', adjusted: false, lastSystemStock: sysStock, lastAdjustedStock: sysStock };
    const physStock = Math.round(Math.max(0, Number(prev.physicalStock) || 0) * 10) / 10;
    if (!prev.checked && !prev.adjusted) newlyMarked += 1;
    const updated = {
      ...prev,
      systemStock: sysStock,
      lastSystemStock: prev.adjusted ? (prev.lastSystemStock ?? sysStock) : sysStock,
      physicalStock: physStock,
      checked: true,
      userEdited: true
    };
    soDraftMap[med.id] = updated;
    updateSoRowVisualState(med.id, tr, updated, Math.round((physStock - sysStock) * 10) / 10);
  });
  const { checkedCount, totalCount } = getSoProgressCounts();
  syncSoSessionToolbarUI(checkedCount, totalCount);
  scheduleSoDraftSave();
  showToast(newlyMarked > 0 ? `${newlyMarked} obat pada halaman ini ditandai sudah di-SO.` : 'Semua obat pada halaman ini sudah ditandai SO.');
}
window.markVisibleSoPageChecked = markVisibleSoPageChecked;

function recordSoHistory(med, sysStock, physStock, notes, date, startDate = '', finishDate = '', startedAt = '', finishedAt = '', explicitSoId = '', officerOverride = '') {
  const effFinish = String(finishDate || date || getTodayISO()).slice(0, 10);
  const effStart = String(startDate || date || effFinish).slice(0, 10);
  const s1 = Math.round(Math.max(0, Number(sysStock) || 0) * 10) / 10;
  const p1 = Math.round(Math.max(0, Number(physStock) || 0) * 10) / 10;
  const variance = Math.round((p1 - s1) * 10) / 10;
  const buyPrice = Number(med.buyPrice) || 0;
  const soId = String(explicitSoId || '').trim() || generateNextUniqueSoId(effFinish);
  const officerName = String(officerOverride || '').trim()
    || (typeof getActiveSessionStaffName === 'function' ? getActiveSessionStaffName() : '')
    || (typeof getActiveCashierServiceStaff === 'function' ? getActiveCashierServiceStaff() : '')
    || (state?.settings?.apotekerName || 'Apoteker');
  state.stockOpnames.unshift({
    id: soId,
    date: effFinish,
    startDate: effStart,
    finishDate: effFinish,
    startedAt: String(startedAt || ''),
    finishedAt: String(finishedAt || ''),
    medicineId: med.id,
    sku: med.sku,
    medicineName: med.name,
    systemStock: s1,
    physicalStock: p1,
    variance,
    buyPrice,
    valueImpact: Math.round(variance * buyPrice),
    notes: notes || (Math.abs(variance) < 1e-6 ? 'Sesuai' : 'Penyesuaian SO'),
    officer: officerName,
    status: 'Tersesuaikan'
  });
}
