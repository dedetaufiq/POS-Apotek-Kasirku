// =========================================================================
// stock_card_calc.js — Modul Filter & Kalkulasi Saldo Kartu Stok (v74)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function _extractMovIdMs(mv) {
  const m = String(mv?.id || '').match(/^MOV-(\d{12,15})/);
  return m ? Number(m[1]) : NaN;
}

function matchStockCardTypeFilter(mv, typeFilter) {
  if (!typeFilter) return true;
  const qIn = Number(mv?.qtyIn) || 0;
  const qOut = Number(mv?.qtyOut) || 0;
  const refUp = String(mv?.ref || '').trim().toUpperCase();
  const txLabel = String(mv?.displayTxType || mv?.type || '').toLowerCase();
  const notesLow = String(mv?.notes || '').toLowerCase();
  const combined = `${refUp.toLowerCase()} ${txLabel} ${notesLow}`;
  const isMutasi = refUp.startsWith('MTK-') || refUp.startsWith('MTM-') || refUp.startsWith('BTL-MTK-') || refUp.startsWith('BTL-MTM-') || refUp.startsWith('HPS-MT') || combined.includes('mutasi keluar') || combined.includes('mutasi masuk');
  const isPemusnahan = refUp.startsWith('BAP-') || combined.includes('pemusnahan');
  const isReturn = refUp.startsWith('RET-') || combined.includes('retur');
  const isSo = refUp === 'SO' || refUp.startsWith('SO-') || combined.includes('hasil so') || combined.includes('stock opname');
  const isStokAwal = refUp === 'AWAL' || refUp.startsWith('OBT-') || combined.includes('obat baru') || combined.includes('stok awal') || combined.includes('input master');
  const isCancelOrEdit = combined.includes('hapus terima') || combined.includes('hapus penerimaan') || combined.includes('batal terima') || combined.includes('batal/hapus') || combined.includes('hapus rekap') || combined.includes('hapus resep') || combined.includes('koreksi edit') || combined.includes('edit data obat');
  if (typeFilter === 'masuk') return qIn > 0;
  if (typeFilter === 'keluar') return qOut > 0;
  if (typeFilter === 'penerimaan') {
    return qIn > 0 && !isMutasi && !isPemusnahan && !isSo && !isReturn && !isStokAwal && !isCancelOrEdit && !refUp.startsWith('TRX-');
  }
  if (typeFilter === 'penjualan') {
    return !isReturn && !isMutasi && !isPemusnahan && !isSo && !isCancelOrEdit && (refUp.startsWith('TRX-') || combined.includes('penjualan') || combined.includes('kasir'));
  }
  if (typeFilter === 'so') {
    return isSo;
  }
  if (typeFilter === 'retur') {
    return isReturn;
  }
  if (typeFilter === 'mutasi') {
    return isMutasi;
  }
  if (typeFilter === 'pemusnahan') {
    return isPemusnahan;
  }
  return true;
}

function getFilteredStockCardRows(med, precomputedRows = null) {
  const allRows = Array.isArray(precomputedRows) ? precomputedRows : computeStockCardRows(med);
  const fromVal = String(document.getElementById('sc-date-from')?.value || '').trim();
  const toVal = String(document.getElementById('sc-date-to')?.value || '').trim();
  const typeFilter = String(document.getElementById('sc-type-filter')?.value || '').trim();
  if (!fromVal && !toVal && !typeFilter) return allRows;
  return allRows.filter(mv => {
    if (fromVal || toVal) {
      const d = String(mv.date || '').slice(0, 10);
      if (!d) return false;
      if (fromVal && d < fromVal) return false;
      if (toVal && d > toVal) return false;
    }
    if (typeFilter && !matchStockCardTypeFilter(mv, typeFilter)) return false;
    return true;
  });
}

function onStockCardDateFilterChange() {
  const fVal = String(document.getElementById('sc-date-from')?.value || '').trim();
  const tVal = String(document.getElementById('sc-date-to')?.value || '').trim();
  if (fVal && tVal && fVal > tVal && typeof showToast === 'function') {
    showToast('Tanggal "Dari" lebih besar dari tanggal "Sampai".', 'error');
  }
  if (typeof window.resetStockCardPager === 'function') window.resetStockCardPager();
  if (typeof renderStockCard === 'function') renderStockCard();
}

function resetStockCardDateFilter() {
  const fEl = document.getElementById('sc-date-from');
  const tEl = document.getElementById('sc-date-to');
  const fDisp = document.getElementById('sc-date-from-display');
  const tDisp = document.getElementById('sc-date-to-display');
  const typeEl = document.getElementById('sc-type-filter');
  if (fEl) fEl.value = '';
  if (tEl) tEl.value = '';
  if (fDisp) fDisp.value = '';
  if (tDisp) tDisp.value = '';
  if (typeEl) typeEl.value = '';
  if (typeof window.resetStockCardPager === 'function') window.resetStockCardPager();
  if (typeof renderStockCard === 'function') renderStockCard();
}

function computeStockCardRows(med) {
  const currentStock = Number(med?.stock) || 0;
  const rawMovs = getMovementsByMedicineId(med.id);
  if (!rawMovs.length) return [];

  const chrono = rawMovs
    .map((mv, idx) => {
      const isAwal = String(mv?.ref || '').trim().toUpperCase() === 'AWAL';
      const tsRaw = String(mv?.timestamp || mv?.date || '');
      const tsMs = Date.parse(tsRaw);
      return { mv, idx, isAwal, tsRaw, tsMs: Number.isFinite(tsMs) ? tsMs : NaN };
    })
    .sort((a, b) => {
      if (a.isAwal && !b.isAwal) return -1;
      if (!a.isAwal && b.isAwal) return 1;
      if (Number.isFinite(a.tsMs) && Number.isFinite(b.tsMs) && a.tsMs !== b.tsMs) {
        return a.tsMs - b.tsMs;
      }
      const cmp = a.tsRaw.localeCompare(b.tsRaw);
      if (cmp !== 0) return cmp;
      const idMsA = _extractMovIdMs(a.mv);
      const idMsB = _extractMovIdMs(b.mv);
      if (Number.isFinite(idMsA) && Number.isFinite(idMsB) && idMsA !== idMsB) {
        return idMsA - idMsB;
      }
      return a.idx - b.idx;
    });

  let runningBal = 0;
  const forwardRows = chrono.map((item, i) => {
    const mv = item.mv;
    const qIn = Number(mv.qtyIn) || 0;
    const qOut = Number(mv.qtyOut) || 0;
    const refUpper = String(mv.ref || '').trim().toUpperCase();
    const recBal = Number(mv.balanceAfter);

    const isMutasiAnchor = /^(BTL-)?MT[KM]-/.test(refUpper);
    if (i === 0) {
      if (refUpper === 'AWAL' || isMutasiAnchor || (qIn - qOut < 0)) {
        runningBal = (Number.isFinite(recBal) && recBal >= 0) ? recBal : Math.max(0, qIn - qOut);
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

    const batchEd = resolveMovementBatchAndEd(mv, med);
    const distStaff = resolveMovementDistributorAndStaff(mv);
    return {
      ...mv,
      _orderIdx: item.idx,
      computedBalance: runningBal,
      displayTxType: formatDetailedStockCardTxType(mv),
      displayBatch: batchEd.batch,
      displayEd: batchEd.expiryDate,
      displayDistributor: distStaff.distributor,
      displayStaff: distStaff.staff
    };
  });

  // Pastikan saldo berjalan tidak pernah minus & bebas float drift
  const _rBal = (typeof roundStockQty === 'function')
    ? roundStockQty
    : (v => { const r = Math.round((Number(v) || 0) * 10000) / 10000; return Math.abs(r) < 1e-9 ? 0 : r; });
  forwardRows.forEach(r => {
    r.computedBalance = Math.max(0, _rBal(Number(r.computedBalance) || 0));
  });

  const reversedRows = forwardRows.reverse();
  if (med && med.id !== undefined && reversedRows.length > 0) {
    const list = Array.isArray(state?.stockMovements) ? state.stockMovements : [];
    if (_effStockCacheMovArr !== list || _effStockCacheMovLen !== list.length) {
      _effStockCache.clear();
      _effStockCacheMovArr = list;
      _effStockCacheMovLen = list.length;
    }
    _effStockCache.set(String(med.id), Math.max(0, Number(reversedRows[0].computedBalance) || 0));
  }
  return reversedRows;
}

function computeEffectiveStockFromMovements(rawMovs) {
  if (!Array.isArray(rawMovs) || !rawMovs.length) return 0;
  const chrono = rawMovs
    .map((mv, idx) => {
      const isAwal = String(mv?.ref || '').trim().toUpperCase() === 'AWAL';
      const tsRaw = String(mv?.timestamp || mv?.date || '');
      const tsMs = Date.parse(tsRaw);
      return { mv, idx, isAwal, tsRaw, tsMs: Number.isFinite(tsMs) ? tsMs : NaN };
    })
    .sort((a, b) => {
      if (a.isAwal && !b.isAwal) return -1;
      if (!a.isAwal && b.isAwal) return 1;
      if (Number.isFinite(a.tsMs) && Number.isFinite(b.tsMs) && a.tsMs !== b.tsMs) {
        return a.tsMs - b.tsMs;
      }
      const cmp = a.tsRaw.localeCompare(b.tsRaw);
      if (cmp !== 0) return cmp;
      const idMsA = _extractMovIdMs(a.mv);
      const idMsB = _extractMovIdMs(b.mv);
      if (Number.isFinite(idMsA) && Number.isFinite(idMsB) && idMsA !== idMsB) {
        return idMsA - idMsB;
      }
      return a.idx - b.idx;
    });

  let runningBal = 0;
  for (let i = 0; i < chrono.length; i++) {
    const mv = chrono[i].mv;
    const qIn = Number(mv.qtyIn) || 0;
    const qOut = Number(mv.qtyOut) || 0;
    const refUpper = String(mv.ref || '').trim().toUpperCase();
    const recBal = Number(mv.balanceAfter);

    const isMutasiAnchor = /^(BTL-)?MT[KM]-/.test(refUpper);
    if (i === 0) {
      if (refUpper === 'AWAL' || isMutasiAnchor || (qIn - qOut < 0)) {
        runningBal = (Number.isFinite(recBal) && recBal >= 0) ? recBal : Math.max(0, qIn - qOut);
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
  }
  const _rClean = (typeof roundStockQty === 'function')
    ? roundStockQty
    : (v => { const r = Math.round((Number(v) || 0) * 10000) / 10000; return Math.abs(r) < 1e-9 ? 0 : r; });
  return Math.max(0, _rClean(runningBal));
}

function getEffectiveMedicineStock(med) {
  if (!med) return 0;
  const list = Array.isArray(state?.stockMovements) ? state.stockMovements : [];
  if (_effStockCacheMovArr !== list || _effStockCacheMovLen !== list.length) {
    _effStockCache.clear();
    _effStockCacheMovArr = list;
    _effStockCacheMovLen = list.length;
  }
  const medIdKey = med.id !== undefined && med.id !== null ? String(med.id) : '';
  if (medIdKey && _effStockCache.has(medIdKey)) {
    const cachedBal = _effStockCache.get(medIdKey);
    if (Number(med.stock) !== cachedBal) {
      med.stock = cachedBal;
    }
    return cachedBal;
  }
  const rawMovs = (typeof getMovementsByMedicineId === 'function') ? getMovementsByMedicineId(med.id) : [];
  if (!rawMovs || !rawMovs.length) {
    const fallbackBal = Math.max(0, Number(med.stock) || 0);
    if (medIdKey) _effStockCache.set(medIdKey, fallbackBal);
    return fallbackBal;
  }
  const latestBal = computeEffectiveStockFromMovements(rawMovs);
  if (medIdKey) _effStockCache.set(medIdKey, latestBal);
  if (Number(med.stock) !== latestBal) {
    med.stock = latestBal;
  }
  return latestBal;
}
