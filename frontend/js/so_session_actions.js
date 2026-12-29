// =========================================================================
// so_session_actions.js — Modul Finalisasi, Batal & Cetak Kertas Kerja SO (v73)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function handleFinishStockOpnameClick() {
  if (!isSoSessionActive()) {
    showToast('Belum ada sesi Stock Opname yang dimulai.', 'error');
    return;
  }
  ensureSoSessionInitialized();
  const date = getLockedOrSelectedSoDate();
  const dispDate = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(date) : date;
  const { checkedCount, totalCount } = getSoProgressCounts();
  if (checkedCount < 1) {
    showToast('Minimal 1 obat harus dihitung/ditandai SO terlebih dahulu sebelum klik "SO Selesai".', 'error');
    return;
  }
  const uncheckedCount = Math.max(0, totalCount - checkedCount);

  if (uncheckedCount > 0) {
    requestConfirmAction(
      'Belum Semua Obat Di-SO',
      `Masih ada ${uncheckedCount.toLocaleString('id-ID')} dari ${totalCount.toLocaleString('id-ID')} obat yang belum di-SO pada tanggal ${dispDate}. Tetap selesaikan SO dan sesuaikan stok sekarang?`,
      () => finalizeStockOpnameSession()
    );
    return;
  }

  requestConfirmAction(
    'Selesaikan Stock Opname',
    `Semua ${totalCount.toLocaleString('id-ID')} obat telah di-SO untuk tanggal ${dispDate}. Simpan hasil Stock Opname, sesuaikan stok sistem, dan buka kembali kunci tanggal?`,
    () => finalizeStockOpnameSession()
  );
}

let _soFinalizeInFlight = false;
async function finalizeStockOpnameSession() {
  if (_soFinalizeInFlight) return;
  if (!isSoSessionActive()) return;
  _soFinalizeInFlight = true;
  try {
  const { checkedCount: preCheckedCount } = getSoProgressCounts();
  if (preCheckedCount < 1) {
    showToast('Minimal 1 obat harus dihitung/ditandai SO terlebih dahulu sebelum menyelesaikan sesi.', 'error');
    return;
  }
  if (_soDraftSaveTimer) {
    clearTimeout(_soDraftSaveTimer);
    _soDraftSaveTimer = null;
  }

  const startDate = String(getLockedOrSelectedSoDate() || getTodayISO()).slice(0, 10);
  const startedAtIso = String((state.liveSoSession && state.liveSoSession.startedAt) || '');
  const finishedAtIso = new Date().toISOString();
  const finishDate = getTodayISO();
  const dispStart = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(startDate) : startDate;
  const dispFinish = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(finishDate) : finishDate;
  const periodNote = startDate === finishDate
    ? `SO ${dispFinish}`
    : `SO ${dispStart} s.d. ${dispFinish}`;
  const soOfficer = (typeof getActiveSessionStaffName === 'function' ? getActiveSessionStaffName() : '')
    || (typeof getActiveCashierServiceStaff === 'function' ? getActiveCashierServiceStaff() : '')
    || (state?.settings?.apotekerName || 'Apoteker');
  let adjustedCount = 0;
  let checkedTotal = 0;

  state.medicines.forEach(med => {
    const draft = soDraftMap[med.id];
    if (!draft) return;
    const isChecked = Boolean(draft.checked || draft.userEdited || draft.adjusted);
    if (!isChecked) return;
    checkedTotal += 1;

    const effSys = typeof getEffectiveMedicineStock === 'function' ? getEffectiveMedicineStock(med) : (Number(med.stock) || 0);
    const sysStock = Math.round(Math.max(0, Number(effSys) || 0) * 10) / 10;
    const rawPhys = Number(String(draft.physicalStock ?? '').trim().replace(',', '.'));
    const physStock = Number.isFinite(rawPhys) && rawPhys > 0 ? Math.round(rawPhys * 10) / 10 : 0;
    const variance = Math.round((physStock - sysStock) * 10) / 10;
    const varTxt = variance.toLocaleString('id-ID', { maximumFractionDigits: 1 });

    if (!draft.adjusted) {
      const soRefId = (typeof generateNextUniqueSoId === 'function')
        ? generateNextUniqueSoId(finishDate)
        : ('SO-' + finishDate.replace(/-/g, '') + '-' + String(state.stockOpnames.length + 1).padStart(2, '0'));
      const soNoteText = draft.notes
        ? `Hasil ${periodNote} (${draft.notes})`
        : (Math.abs(variance) < 1e-6 ? `Hasil ${periodNote} (Stok Sesuai)` : `Hasil ${periodNote} (${variance > 0 ? '+' + varTxt : varTxt})`);
      applySoBatchAdjustment(med, physStock, soRefId, soNoteText, finishDate, soOfficer);
      recordSoHistory(med, sysStock, physStock, draft.notes, finishDate, startDate, finishDate, startedAtIso, finishedAtIso, soRefId, soOfficer);
      adjustedCount += 1;
    }
  });

  state.liveSoSession = {
    started: false,
    startedAt: '',
    date: finishDate,
    items: {}
  };
  soDraftMap = state.liveSoSession.items;
  _soPastMapCache = { date: '', movLen: -1, medLen: -1, map: null };

  if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();
  refreshAllViews();
  try { await saveState(); } catch (_) {}
  if (typeof updateNotifBadge === 'function') updateNotifBadge(true);
  if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
  if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
  const rangeLabel = startDate === finishDate ? dispFinish : `${dispStart} s.d. ${dispFinish}`;
  showToast(`SO (${rangeLabel}) selesai (${checkedTotal} obat diperiksa, ${adjustedCount} dicatat ke Kartu Stok per ${dispFinish}). Kunci tanggal dibuka.`);
  } finally {
    _soFinalizeInFlight = false;
  }
}

function cancelStockOpnameSession() {
  if (!isSoSessionActive()) return;
  const date = getLockedOrSelectedSoDate();
  const dispDate = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(date) : date;
  requestConfirmAction(
    'Batalkan Sesi Stock Opname',
    `Batalkan sesi Stock Opname tanggal ${dispDate}? Draft hitungan fisik yang belum difinalisasi akan dihapus dan kunci tanggal akan dibuka tanpa mengubah stok.`,
    async () => {
      if (_soDraftSaveTimer) {
        clearTimeout(_soDraftSaveTimer);
        _soDraftSaveTimer = null;
      }
      state.liveSoSession = { started: false, startedAt: '', date, items: {} };
      soDraftMap = state.liveSoSession.items;
      _soPastMapCache = { date: '', movLen: -1, medLen: -1, map: null };
      renderStockOpnameTable();
      try { await saveState(); } catch (_) {}
      if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
      showToast(`Sesi SO tanggal ${dispDate} dibatalkan. Kunci tanggal dibuka.`);
    },
    'danger'
  );
}

function printStockOpnameWorksheet() {
  const activeSoDate = getLockedOrSelectedSoDate();
  const dispDate = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(activeSoDate) : activeSoDate;
  const q = (document.getElementById('so-search-input')?.value || '').toLowerCase().trim();
  const meds = (Array.isArray(state.medicines) ? state.medicines : []).filter(m =>
    !q
    || String(m.name || '').toLowerCase().includes(q)
    || String(m.sku || '').toLowerCase().includes(q)
    || String(m.category || '').toLowerCase().includes(q)
    || String(m.batch || '').toLowerCase().includes(q)
  );
  const pastMap = getCachedPastDateStockMap(activeSoDate);
  const storeName = escapeHtml(state?.settings?.storeName || 'POS Apotek Kasirku');
  const storeAddr = escapeHtml(state?.settings?.storeAddress || '');
  const apaName = escapeHtml(state?.settings?.apotekerName || 'Apoteker Penanggung Jawab');

  const rowsHtml = meds.map((m, idx) => {
    const sysStock = getSoSystemStockForDate(m, activeSoDate, pastMap);
    const bg = (idx & 1) === 1 ? '#f8fafc' : '#ffffff';
    return `<tr style="background:${bg};">
      <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:center;">${idx + 1}</td>
      <td style="border:1px solid #cbd5e1;padding:5px 7px;font-family:monospace;">${escapeHtml(m.sku || '')}</td>
      <td style="border:1px solid #cbd5e1;padding:5px 7px;font-weight:600;">${escapeHtml(m.name || '')}</td>
      <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:center;">${escapeHtml(m.unit || 'Strip')}</td>
      <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:right;">${(Math.round((Number(sysStock) || 0) * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 })}</td>
      <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:right;"></td>
      <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:right;"></td>
      <td style="border:1px solid #cbd5e1;padding:5px 7px;"></td>
    </tr>`;
  }).join('');

  const html = `
    <div style="font-family:'Segoe UI',Arial,sans-serif;color:#0f172a;font-size:11.5px;padding:4px;">
      <div style="display:flex;align-items:center;gap:12px;border-bottom:2px solid #0f766e;padding-bottom:8px;margin-bottom:12px;">
        ${typeof getApotekPdfLogoHtml === 'function' ? getApotekPdfLogoHtml(46) : ''}
        <div style="flex:1;">
          <div style="font-size:16px;font-weight:800;color:#0f766e;">LEMBAR KERJA STOCK OPNAME OBAT</div>
          <div style="font-size:11px;color:#475569;margin-top:2px;">${storeName}${storeAddr ? ' — ' + storeAddr : ''} | Tanggal SO: <b>${escapeHtml(dispDate)}</b> | Total Item: <b>${meds.length.toLocaleString('id-ID')}</b></div>
        </div>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:10.5px;">
        <thead>
          <tr>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 7px;width:36px;text-align:center;">No</th>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 7px;width:90px;text-align:left;">SKU</th>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 7px;text-align:left;">Nama Obat</th>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 7px;width:65px;text-align:center;">Satuan</th>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 7px;width:72px;text-align:right;">Stok Sist.</th>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 7px;width:78px;text-align:right;">Hitung Fisik</th>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 7px;width:70px;text-align:right;">Selisih</th>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 7px;width:140px;text-align:left;">Catatan</th>
          </tr>
        </thead>
        <tbody>${rowsHtml || '<tr><td colspan="8" style="border:1px solid #cbd5e1;padding:12px;text-align:center;color:#64748b;">Tidak ada data obat</td></tr>'}</tbody>
      </table>
      <div style="margin-top:26px;display:flex;justify-content:space-between;font-size:11px;color:#334155;">
        <div style="width:42%;text-align:center;">Petugas Pelaksana SO,<br><br><br><br>( _______________________ )</div>
        <div style="width:42%;text-align:center;">Apoteker Penanggung Jawab,<br><br><br><br><b>${apaName}</b></div>
      </div>
    </div>
  `;

  if (typeof openStyledPrintSheet === 'function') {
    openStyledPrintSheet(html, `Form_Stock_Opname_${activeSoDate}`, 'portrait');
  } else if (typeof triggerFastBrowserPrint === 'function') {
    triggerFastBrowserPrint(html);
  }
}
