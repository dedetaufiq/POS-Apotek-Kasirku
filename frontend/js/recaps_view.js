// =========================================================================
// recaps_view.js — Modul Rekapitulasi Penjualan & Hapus SO (v72)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function _parseSoMovTsMs(mv) {
  const raw = String(mv?.timestamp || mv?.date || '').trim();
  const ms = Date.parse(raw);
  if (Number.isFinite(ms)) return ms;
  const mId = String(mv?.id || '').match(/^MOV-(\d{12,15})/);
  return mId ? Number(mId[1]) : NaN;
}

function _recalcInMemoryMovementBalances(affectedMedIds) {
  if (!Array.isArray(state.stockMovements) || !affectedMedIds || !affectedMedIds.size) return;
  const _rStk = (typeof roundStockQty === 'function')
    ? roundStockQty
    : (v => { const r = Math.round((Number(v) || 0) * 10000) / 10000; return Math.abs(r) < 1e-9 ? 0 : r; });

  affectedMedIds.forEach(mid => {
    const med = (state.medicines || []).find(m => String(m.id) === String(mid));
    const curMedStock = med ? Math.max(0, Number(med.stock) || 0) : null;
    const medMovs = [];
    for (let idx = 0; idx < state.stockMovements.length; idx++) {
      const mv = state.stockMovements[idx];
      if (!mv || String(mv.medicineId || '') !== String(mid)) continue;
      const isAwal = String(mv.ref || mv.refNo || '').trim().toUpperCase() === 'AWAL';
      const tsRaw = String(mv.timestamp || mv.date || '');
      const tsMs = Date.parse(tsRaw);
      const idMatch = String(mv.id || '').match(/^MOV-(\d{12,15})/);
      const idMs = idMatch ? Number(idMatch[1]) : NaN;
      medMovs.push({ mv, idx, isAwal, tsRaw, tsMs: Number.isFinite(tsMs) ? tsMs : NaN, idMs });
    }
    if (!medMovs.length) return;

    medMovs.sort((a, b) => {
      if (a.isAwal && !b.isAwal) return -1;
      if (!a.isAwal && b.isAwal) return 1;
      if (Number.isFinite(a.tsMs) && Number.isFinite(b.tsMs) && a.tsMs !== b.tsMs) return a.tsMs - b.tsMs;
      const cmp = a.tsRaw.localeCompare(b.tsRaw);
      if (cmp !== 0) return cmp;
      if (Number.isFinite(a.idMs) && Number.isFinite(b.idMs) && a.idMs !== b.idMs) return a.idMs - b.idMs;
      return a.idx - b.idx;
    });

    const firstMv = medMovs[0].mv;
    const firstRef = String(firstMv.ref || firstMv.refNo || '').trim().toUpperCase();
    const firstQIn = Number(firstMv.qtyIn) || 0;
    const firstQOut = Number(firstMv.qtyOut) || 0;
    const firstIsMut = /^(BTL-)?MT[KM]-/.test(firstRef);
    let anchoredFirstBal = null;
    if (curMedStock !== null && firstRef !== 'AWAL' && (firstIsMut || (firstQIn - firstQOut < 0))) {
      let netAfter = 0;
      for (let k = 1; k < medMovs.length; k++) {
        netAfter += (Number(medMovs[k].mv.qtyIn) || 0) - (Number(medMovs[k].mv.qtyOut) || 0);
      }
      anchoredFirstBal = Math.max(0, _rStk(curMedStock - netAfter));
    }

    let runningBal = 0;
    for (let i = 0; i < medMovs.length; i++) {
      const mv = medMovs[i].mv;
      const qIn = Number(mv.qtyIn) || 0;
      const qOut = Number(mv.qtyOut) || 0;
      const refUpper = String(mv.ref || mv.refNo || '').trim().toUpperCase();
      const recBal = Number(mv.balanceAfter);
      if (i === 0) {
        if (anchoredFirstBal !== null) {
          runningBal = anchoredFirstBal;
        } else if (refUpper === 'AWAL') {
          runningBal = Number.isFinite(recBal) ? recBal : (qIn - qOut);
        } else if (Number.isFinite(recBal) && recBal > 0 && qIn === 0 && qOut === 0) {
          runningBal = recBal;
        } else {
          runningBal = qIn - qOut;
        }
      } else {
        if (refUpper === 'AWAL' && Number.isFinite(recBal) && qIn === 0 && qOut === 0) {
          runningBal = recBal;
        } else {
          runningBal = runningBal + qIn - qOut;
        }
      }
      const nextBal = Math.max(0, _rStk(runningBal));
      mv.balanceAfter = nextBal;
    }
  });
}

function inspectSoDateDeletionImpact(dateStr) {
  const target = String(dateStr || '').trim();
  const targetIso = target.slice(0, 10);
  const allSo = Array.isArray(state.stockOpnames) ? state.stockOpnames : [];
  const toDelete = allSo.filter(s => {
    const dRaw = String(s?.date || '').trim();
    const dIso = dRaw.slice(0, 10);
    const dFmt = formatDateDDMMYYYY(dIso);
    return dRaw === target || dIso === targetIso || dFmt === target;
  });
  const delSoIds = new Set(toDelete.map(s => String(s?.id || '')).filter(Boolean));
  const medIds = new Set(toDelete.map(s => String(s?.medicineId || '')).filter(Boolean));
  const soDates = toDelete.map(s => String(s?.finishDate || s?.date || '').slice(0, 10)).filter(Boolean).sort();
  const soDateCutoff = soDates.length ? soDates[soDates.length - 1] : targetIso;

  let soCutoffMs = NaN;
  toDelete.forEach(s => {
    const fMs = Date.parse(String(s?.finishedAt || ''));
    if (Number.isFinite(fMs) && (!Number.isFinite(soCutoffMs) || fMs > soCutoffMs)) soCutoffMs = fMs;
  });
  const movs = Array.isArray(state.stockMovements) ? state.stockMovements : [];
  if (!Number.isFinite(soCutoffMs) && delSoIds.size) {
    movs.forEach(mv => {
      if (!mv || !delSoIds.has(String(mv.ref || mv.refNo || ''))) return;
      const ms = _parseSoMovTsMs(mv);
      if (Number.isFinite(ms) && (!Number.isFinite(soCutoffMs) || ms > soCutoffMs)) soCutoffMs = ms;
    });
  }

  let subsequentMovCount = 0;
  const subsequentMedSet = new Set();
  const subsequentRefSet = new Set();
  movs.forEach(mv => {
    if (!mv) return;
    const mid = String(mv.medicineId || '');
    if (!medIds.has(mid)) return;
    const refStr = String(mv.ref || mv.refNo || '').trim();
    if (delSoIds.has(refStr)) return;
    const mvDate = String(mv.date || '').slice(0, 10);
    let isAfter = false;
    if (mvDate && soDateCutoff && mvDate > soDateCutoff) {
      isAfter = true;
    } else if (mvDate === soDateCutoff && Number.isFinite(soCutoffMs)) {
      const mMs = _parseSoMovTsMs(mv);
      if (Number.isFinite(mMs) && mMs > soCutoffMs) isAfter = true;
    }
    if (isAfter) {
      subsequentMovCount += 1;
      subsequentMedSet.add(mid);
      if (refStr) subsequentRefSet.add(refStr);
    }
  });

  const netImpact = toDelete.reduce((s, r) => s + (Number(r?.valueImpact) || 0), 0);
  const pnlAffected = Boolean(state?.settings?.pnlIncludeSoVariance) && Math.abs(netImpact) > 1e-6;
  return {
    toDelete,
    itemCount: toDelete.length,
    subsequentMovCount,
    subsequentMedCount: subsequentMedSet.size,
    subsequentDocCount: subsequentRefSet.size || subsequentMovCount,
    pnlAffected,
    netImpact
  };
}
window.inspectSoDateDeletionImpact = inspectSoDateDeletionImpact;

function confirmDeleteSoByDate(dateStr, displayDateLabel = '') {
  const target = String(dateStr || '').trim();
  const disp = displayDateLabel || formatDateDDMMYYYY(target.slice(0, 10)) || target;
  const info = inspectSoDateDeletionImpact(target);
  if (!info.itemCount) {
    showToast(`Data SO tanggal ${disp} tidak ditemukan.`, 'info');
    return;
  }

  const lines = [];
  if (info.subsequentMovCount > 0) {
    lines.push(
      `⚠️ PERHATIAN: Sudah ada ${info.subsequentDocCount.toLocaleString('id-ID')} transaksi/mutasi baru setelah SO tanggal ${disp} (memengaruhi ${info.subsequentMedCount.toLocaleString('id-ID')} obat).`
    );
    lines.push(
      `Jika dihapus (${info.itemCount.toLocaleString('id-ID')} item SO), stok & batch akan dikembalikan ke batch asal SO dan saldo berjalan Kartu Stok akan dihitung ulang otomatis.`
    );
  } else {
    lines.push(
      `Hapus seluruh catatan Stock Opname tanggal ${disp} (${info.itemCount.toLocaleString('id-ID')} item)? Stok & batch obat akan dikembalikan ke kondisi sebelum SO.`
    );
  }
  if (info.pnlAffected) {
    lines.push(`Catatan: Opsi "Sertakan Selisih SO di Laba/Rugi" sedang aktif — Laba Bersih periode tersebut juga akan menyesuaikan.`);
  }

  requestConfirmAction(
    info.subsequentMovCount > 0 ? 'Konfirmasi Hapus SO (Ada Transaksi Baru)' : 'Hapus Stock Opname per Tanggal',
    lines.join(' '),
    () => deleteSoByDate(target),
    'danger'
  );
}
window.confirmDeleteSoByDate = confirmDeleteSoByDate;

let _soDeleteInFlight = false;
async function deleteSoByDate(dateStr) {
  if (_soDeleteInFlight) return;
  _soDeleteInFlight = true;
  try {
  const target = String(dateStr || '').trim();
  const allSo = Array.isArray(state.stockOpnames) ? state.stockOpnames : [];
  const toDelete = [];
  const remaining = [];
  const targetIso = target.slice(0, 10);
  allSo.forEach(s => {
    const dRaw = String(s?.date || '').trim();
    const dIso = dRaw.slice(0, 10);
    const dFmt = formatDateDDMMYYYY(dIso);
    if (dRaw === target || dIso === targetIso || dFmt === target) toDelete.push(s);
    else remaining.push(s);
  });
  if (!toDelete.length) {
    showToast(`Data SO tanggal ${formatDateDDMMYYYY(target)} tidak ditemukan.`, 'info');
    return;
  }

  const _rStkSo = (typeof roundStockQty === 'function')
    ? roundStockQty
    : (v => { const r = Math.round((Number(v) || 0) * 10000) / 10000; return Math.abs(r) < 1e-9 ? 0 : r; });
  const _fmt1 = (v) => (Math.round((Number(v) || 0) * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 });

  const reverseByMed = new Map();
  const affectedMedIds = new Set();
  toDelete.forEach(s => {
    const mid = String(s?.medicineId || '');
    if (!mid) return;
    affectedMedIds.add(mid);
    const v = Number(s?.variance);
    const variance = Number.isFinite(v) ? v : ((Number(s?.physicalStock) || 0) - (Number(s?.systemStock) || 0));
    if (Math.abs(variance) > 1e-6) {
      reverseByMed.set(mid, _rStkSo((reverseByMed.get(mid) || 0) - variance));
    }
  });
  for (const [mid, revDelta] of reverseByMed.entries()) {
    if (revDelta < -1e-6) {
      const med = (state.medicines || []).find(m => String(m.id) === mid);
      if (med) {
        const avail = Math.max(0, Number(med.stock) || 0);
        if (avail + revDelta < -1e-6) {
          showToast(`SO tidak bisa dihapus: stok "${med.name}" tinggal ${_fmt1(avail)}, butuh penarikan balik ${_fmt1(Math.abs(revDelta))}.`, 'error');
          return;
        }
      }
    }
  }

  // Kumpulkan mutasi asli SO per obat agar pengembalian batch & ED tepat ke batch asalnya
  const delSoIds = new Set(toDelete.map(s => String(s?.id || '')).filter(Boolean));
  const soMovsByMed = new Map();
  if (delSoIds.size && Array.isArray(state.stockMovements)) {
    state.stockMovements.forEach(mv => {
      if (!mv || !delSoIds.has(String(mv.ref || mv.refNo || ''))) return;
      const mid = String(mv.medicineId || '');
      if (!mid) return;
      affectedMedIds.add(mid);
      if (!soMovsByMed.has(mid)) soMovsByMed.set(mid, []);
      soMovsByMed.get(mid).push(mv);
    });
  }

  reverseByMed.forEach((revDelta, mid) => {
    const med = (state.medicines || []).find(m => String(m.id) === mid);
    if (!med || Math.abs(revDelta) <= 1e-6) return;
    const soMovs = soMovsByMed.get(mid) || [];
    let appliedNet = 0;

    // 1. Kembalikan / tarik balik persis pada batch & ED yang dulu diubah SO
    soMovs.forEach(mv => {
      const qOut = Math.max(0, Number(mv.qtyOut) || 0);
      const qIn = Math.max(0, Number(mv.qtyIn) || 0);
      const mvBatch = String(mv.batch || '').trim();
      const mvEd = String(mv.expiryDate || '').trim().slice(0, 10);
      if (qOut > 1e-6) {
        if (typeof addMedicineBatchStock === 'function') {
          addMedicineBatchStock(med, qOut, mvBatch || med.batch || '-', mvEd || med.expiryDate || '', Number(med.buyPrice) || 0);
        }
        appliedNet = _rStkSo(appliedNet + qOut);
      }
      if (qIn > 1e-6) {
        if (typeof deductMedicineBatchStockTargeted === 'function') {
          deductMedicineBatchStockTargeted(med, qIn, mvBatch, mvEd);
        } else if (typeof deductMedicineBatchStockFefo === 'function') {
          deductMedicineBatchStockFefo(med, qIn);
        }
        appliedNet = _rStkSo(appliedNet - qIn);
      }
    });

    // 2. Jika ada sisa delta (mis. data SO lama tanpa mutasi di memori), terapkan fallback
    const residual = _rStkSo(revDelta - appliedNet);
    if (residual > 1e-6) {
      if (typeof addMedicineBatchStock === 'function') {
        addMedicineBatchStock(med, residual, med.batch || '-', med.expiryDate || '', Number(med.buyPrice) || 0);
      }
    } else if (residual < -1e-6) {
      if (typeof deductMedicineBatchStockFefo === 'function') {
        deductMedicineBatchStockFefo(med, Math.abs(residual));
      }
    }

    med.stock = _rStkSo(Math.max(0, (Number(med.stock) || 0) + revDelta));
    if (typeof syncMedicinePrimaryBatchFromList === 'function') syncMedicinePrimaryBatchFromList(med);
  });

  if (delSoIds.size && Array.isArray(state.stockMovements)) {
    state.stockMovements = state.stockMovements.filter(mv => !delSoIds.has(String(mv?.ref || mv?.refNo || '')));
  }
  state.stockOpnames = remaining;

  // Hitung ulang saldo berjalan di memori agar langsung sinkron dengan SQLite & Kartu Stok
  _recalcInMemoryMovementBalances(affectedMedIds);

  if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();
  if (typeof markAllViewsDirty === 'function') markAllViewsDirty();
  refreshAllViews();
  try { await saveState(); } catch (_) {}
  if (typeof updateNotifBadge === 'function') updateNotifBadge(true);
  if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
  if (typeof window.loadShiftsView === 'function') window.loadShiftsView();
  if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
  showToast(`SO tanggal ${formatDateDDMMYYYY(targetIso)} (${toDelete.length} item) dihapus, batch asal dipulihkan & saldo Kartu Stok dihitung ulang.`);
  } finally {
    _soDeleteInFlight = false;
  }
}

function formatSalesRecapDateTime(trx) {
  return formatTxDateTime(trx);
}

function renderRecapsView() {
  document.querySelectorAll('.recap-tab-btn').forEach(btn => {
    const active = btn.getAttribute('data-recap-tab') === activeRecapTab;
    btn.className = `recap-tab-btn px-3 py-1.5 rounded-xl text-xs font-semibold transition ${active ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`;
  });

  const mainPanel = document.getElementById('recap-main-panel');
  const rxPanel = document.getElementById('recap-prescription-panel');
  if (activeRecapTab === 'prescription') {
    if (mainPanel) mainPanel.classList.add('hidden');
    if (rxPanel) rxPanel.classList.remove('hidden');
    if (typeof clearRecapExtraPanels === 'function') clearRecapExtraPanels();
    if (typeof renderPrescriptionRecapView === 'function') renderPrescriptionRecapView();
    return;
  }
  if (mainPanel) mainPanel.classList.remove('hidden');
  if (rxPanel) rxPanel.classList.add('hidden');

  const fromStr = document.getElementById('recap-date-from').value;
  const toStr = document.getElementById('recap-date-to').value;
  const cardsEl = document.getElementById('recap-summary-cards');
  const headEl = document.getElementById('recap-table-head');
  const bodyEl = document.getElementById('recap-table-body');
  const footEl = document.getElementById('recap-table-foot');

  if (activeRecapTab === 'sales') {
    const _isVoidRecap = (st) => {
      const low = String(st || '').trim().toLowerCase();
      return low === 'batal' || low === 'void' || low === 'dibatalkan' || low === 'cancelled' || low === 'canceled';
    };
    const rows = (state.transactions || []).filter(t => t && !_isVoidRecap(t.status) && isDateInRange(t.date, fromStr, toStr));
    const retSum = getSalesReturnsSummary(r => isDateInRange(r.date, fromStr, toStr));
    const grossOmset = rows.reduce((s, t) => s + (Number(t.total) || 0), 0);
    const grossHpp = rows.reduce((s, t) => s + (Number(t.hppTotal) || 0), 0);
    const omset = Math.max(0, grossOmset - retSum.totalValue);
    const hpp = Math.max(0, grossHpp - retSum.totalHpp);
    const retLabel = retSum.totalValue > 0 ? `-${formatRupiah(retSum.totalValue)}` : formatRupiah(0);

    setRecapSummaryGridCols(cardsEl, 5);
    cardsEl.innerHTML = `
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Transaksi</span><p class="text-base font-extrabold tabular-nums">${rows.length.toLocaleString('id-ID')}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Penjualan Kotor</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(grossOmset)}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Retur Penjualan</span><p class="text-base font-extrabold ${retSum.totalValue > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-200'} tabular-nums">${retLabel}</p><span class="text-[11px] text-slate-500">${retSum.count.toLocaleString('id-ID')} catatan retur</span></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Omset Bersih</span><p class="text-base font-extrabold text-brand-700 dark:text-brand-400 tabular-nums">${formatRupiah(omset)}</p><span class="text-[11px] text-slate-500">Kotor − Retur</span></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Laba</span><p class="text-base font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">${formatRupiah(omset - hpp)}</p><span class="text-[11px] text-slate-500">Koreksi HPP retur</span></div>
    `;

    headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">Tanggal</th><th class="py-2 px-3 text-center">Struk</th><th class="py-2 px-3 text-center">Pelanggan</th><th class="py-2 px-3 text-center">Petugas</th><th class="py-2 px-3 text-center">Metode</th><th class="py-2 px-3 text-center">Total</th><th class="py-2 px-3 text-center">Aksi</th></tr>`;
    if (!rows.length) {
      bodyEl.innerHTML = `<tr><td colspan="7" class="py-6 text-center text-xs text-slate-400">Tidak ada data.</td></tr>`;
    } else {
      bodyEl.innerHTML = rows.map(t => `
        <tr>
          <td class="py-2 px-3 text-xs tabular-nums text-center">${escapeHtml(formatSalesRecapDateTime(t))}</td>
          <td class="py-2 px-3 font-mono text-xs font-semibold text-center">${escapeHtml(t.id)}</td>
          <td class="py-2 px-3 font-semibold text-center">${escapeHtml(t.customer || 'Umum')}</td>
          <td class="py-2 px-3 text-xs font-medium text-slate-700 dark:text-slate-300 text-center">${escapeHtml(t.staffName || state?.settings?.apotekerName || '-')}</td>
          <td class="py-2 px-3 text-xs text-center">${escapeHtml(t.paymentMethod || 'Tunai')}</td>
          <td class="py-2 px-3 font-bold tabular-nums text-center">${formatRupiah(t.total)}</td>
          <td class="py-2 px-3 whitespace-nowrap space-x-1 text-center">
            ${iconActionBtn('Rincian', 'text-sky-600', `openRecapDetailModal('sale', '${escapeJsAttr(t.id)}')`, ICON_DETAIL)}
            ${iconActionBtn('Edit', 'text-amber-600', `requestConfirmAction('Konfirmasi Edit Penjualan', 'Ubah data transaksi ${escapeJsAttr(t.id)}?', () => openEditSaleModal('${escapeJsAttr(t.id)}'), 'warning')`, ICON_EDIT)}
            ${iconActionBtn('Struk', 'text-indigo-600', `openReceiptModal('${escapeJsAttr(t.id)}')`, ICON_RECEIPT)}
            ${iconActionBtn('Hapus', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus Penjualan', 'Hapus transaksi ${escapeJsAttr(t.id)} dan kembalikan stok?', () => deleteSaleRecord('${escapeJsAttr(t.id)}'), 'danger')`, ICON_DELETE)}
          </td>
        </tr>
      `).join('');
    }
    if (footEl) {
      footEl.innerHTML = (rows.length || retSum.count)
        ? buildRecapSummaryFootHtml(7, 'Total Rincian Tabel', grossOmset, 'Retur Penjualan', retSum.count, retSum.totalValue, 'Omset Bersih', omset)
        : '';
    }
    renderRecapReturnsPanel('Retur Penjualan', retSum.rows, grossOmset, retSum.totalValue, omset);
  } else if (activeRecapTab === 'receiving') {
    const rows = state.receivings.filter(r => isDateInRange(r.date, fromStr, toStr));
    const units = rows.reduce((s, r) => s + (Number(r.totalQtyReceived) || 0), 0);
    const grossVal = rows.reduce((s, r) => s + (Number(r.totalPurchaseValue) || 0), 0);
    const retSum = getPurchaseReturnsSummary(r => isDateInRange(r.date, fromStr, toStr));
    const netVal = Math.max(0, grossVal - retSum.totalValue);
    const retLabel = retSum.totalValue > 0 ? `-${formatRupiah(retSum.totalValue)}` : formatRupiah(0);

    setRecapSummaryGridCols(cardsEl, 5);
    cardsEl.innerHTML = `
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Faktur</span><p class="text-base font-extrabold tabular-nums">${rows.length.toLocaleString('id-ID')}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Unit Masuk</span><p class="text-base font-extrabold tabular-nums">${units.toLocaleString('id-ID')}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Pembelian Kotor</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(grossVal)}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Retur Pembelian</span><p class="text-base font-extrabold ${retSum.totalValue > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-200'} tabular-nums">${retLabel}</p><span class="text-[11px] text-slate-500">${retSum.count.toLocaleString('id-ID')} catatan retur</span></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Nilai Beli Bersih</span><p class="text-base font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">${formatRupiah(netVal)}</p><span class="text-[11px] text-slate-500">Kotor − Retur</span></div>
    `;

    headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">Tanggal</th><th class="py-2 px-3 text-center">No. Terima</th><th class="py-2 px-3 text-center">Faktur</th><th class="py-2 px-3 text-center">PBF</th><th class="py-2 px-3 text-center">Unit</th><th class="py-2 px-3 text-center">Nilai</th><th class="py-2 px-3 text-center">Aksi</th></tr>`;
    if (!rows.length) {
      bodyEl.innerHTML = `<tr><td colspan="7" class="py-6 text-center text-xs text-slate-400">Tidak ada data.</td></tr>`;
    } else {
      bodyEl.innerHTML = rows.map(r => `
        <tr>
          <td class="py-2 px-3 text-xs tabular-nums text-center">${escapeHtml(formatDateDDMMYYYY(r.date))}</td>
          <td class="py-2 px-3 font-mono text-xs font-bold text-center">${escapeHtml(r.id)}</td>
          <td class="py-2 px-3 font-mono text-xs text-center">${escapeHtml(r.invoiceNo || '-')}</td>
          <td class="py-2 px-3 font-semibold text-center">${escapeHtml(r.supplier || '-')}</td>
          <td class="py-2 px-3 tabular-nums text-center">${Number(r.totalQtyReceived) || 0}</td>
          <td class="py-2 px-3 tabular-nums font-bold text-center">${formatRupiah(r.totalPurchaseValue)}</td>
          <td class="py-2 px-3 whitespace-nowrap space-x-1 text-center">
            ${iconActionBtn(r.invoicePhoto ? 'Lihat Foto Faktur' : 'Unggah / Lihat Foto Faktur', r.invoicePhoto ? 'text-emerald-600' : 'text-slate-400', `openReceivingInvoicePhotoModal('${escapeJsAttr(r.id)}')`, typeof ICON_INVOICE_PHOTO !== 'undefined' ? ICON_INVOICE_PHOTO : ICON_RECEIPT)}
            ${typeof renderReceivingSpActionBtn === 'function' ? renderReceivingSpActionBtn(r) : ''}
            ${iconActionBtn('Rincian', 'text-sky-600', `openRecapDetailModal('receiving', '${escapeJsAttr(r.id)}')`, ICON_DETAIL)}
            ${iconActionBtn('Edit', 'text-amber-600', `requestConfirmAction('Konfirmasi Edit Penerimaan', 'Ubah data penerimaan ${escapeJsAttr(r.id)}?', () => openEditRcvModal('${escapeJsAttr(r.id)}'), 'warning')`, ICON_EDIT)}
            ${iconActionBtn('Hapus', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus Penerimaan', 'Hapus data penerimaan ${escapeJsAttr(r.id)}?', () => deleteReceivingRecord('${escapeJsAttr(r.id)}'), 'danger')`, ICON_DELETE)}
          </td>
        </tr>
      `).join('');
    }
    if (footEl) {
      footEl.innerHTML = (rows.length || retSum.count)
        ? buildRecapSummaryFootHtml(7, 'Total Rincian Faktur', grossVal, 'Retur Pembelian', retSum.count, retSum.totalValue, 'Nilai Beli Bersih', netVal)
        : '';
    }
    renderRecapReturnsPanel('Retur Pembelian', retSum.rows, grossVal, retSum.totalValue, netVal);
  } else {
    setRecapSummaryGridCols(cardsEl, 3);
    clearRecapExtraPanels();
    const filteredSo = state.stockOpnames.filter(s => isDateInRange(s.date, fromStr, toStr));
    const byDate = new Map();
    filteredSo.forEach(s => {
      if (!byDate.has(s.date)) byDate.set(s.date, { date: s.date, count: 0, variance: 0, impact: 0 });
      const g = byDate.get(s.date);
      g.count += 1;
      g.variance += Number(s.variance) || 0;
      g.impact += Number(s.valueImpact) || 0;
    });
    const groups = [...byDate.values()];
    const totalVar = groups.reduce((s, g) => s + g.variance, 0);
    const totalImp = groups.reduce((s, g) => s + g.impact, 0);

    cardsEl.innerHTML = `
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Tanggal SO</span><p class="text-base font-extrabold tabular-nums">${groups.length}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Selisih</span><p class="text-base font-extrabold tabular-nums">${totalVar > 0 ? '+' + totalVar : totalVar}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Dampak Nilai</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(totalImp)}</p></div>
    `;

    headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">Tanggal</th><th class="py-2 px-3 text-center">Item</th><th class="py-2 px-3 text-center">Selisih</th><th class="py-2 px-3 text-center">Dampak Nilai</th><th class="py-2 px-3 text-center">Aksi</th></tr>`;
    if (!groups.length) {
      bodyEl.innerHTML = `<tr><td colspan="5" class="py-6 text-center text-xs text-slate-400">Tidak ada data.</td></tr>`;
    } else {
      bodyEl.innerHTML = groups.map(g => `
        <tr>
          <td class="py-2 px-3 text-xs font-bold tabular-nums text-center">${escapeHtml(formatDateDDMMYYYY(g.date))}</td>
          <td class="py-2 px-3 tabular-nums text-center">${g.count}</td>
          <td class="py-2 px-3 tabular-nums font-bold text-center">${g.variance > 0 ? '+' + g.variance : g.variance}</td>
          <td class="py-2 px-3 tabular-nums font-bold text-center">${formatRupiah(g.impact)}</td>
          <td class="py-2 px-3 whitespace-nowrap space-x-1 text-center">
            ${iconActionBtn('Rincian', 'text-sky-600', `openRecapDetailModal('so', '${escapeJsAttr(String(g.date || ''))}')`, ICON_DETAIL)}
            ${iconActionBtn('Export PDF Rincian SO', 'text-emerald-600', `exportSoDetailToPdf('${escapeJsAttr(String(g.date || ''))}')`, ICON_PDF)}
            ${iconActionBtn('Hapus', 'text-rose-600', `confirmDeleteSoByDate('${escapeJsAttr(String(g.date || ''))}', '${escapeJsAttr(formatDateDDMMYYYY(g.date))}')`, ICON_DELETE)}
          </td>
        </tr>
      `).join('');
    }
  }
}
