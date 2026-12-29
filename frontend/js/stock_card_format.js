// =========================================================================
// stock_card_format.js — Modul Log & Format Mutasi Kartu Stok (v74)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function logStockMovement(medicineId, ref, type, notes, qtyIn, qtyOut, balanceAfter, batch = '', expiryDate = '', extraMeta = {}) {
  const now = new Date();
  let activeStaff = String(extraMeta?.staffName || '').trim();
  if (!activeStaff) {
    activeStaff = getActiveCashierServiceStaff();
  }
  let supplierName = String(extraMeta?.supplier || '').trim();
  if (!supplierName && Number(qtyIn) > 0 && String(notes || '').startsWith('Terima ')) {
    supplierName = String(notes).replace(/^Terima\s+/i, '').trim();
  }
  const movDate = String(extraMeta?.date || getTodayISO()).trim() || getTodayISO();
  const movTs = (movDate === getTodayISO()) ? now.toISOString() : (movDate + 'T' + now.toTimeString().slice(0, 8));
  const medObjRef = Array.isArray(state?.medicines)
    ? state.medicines.find(m => String(m?.id || '') === String(medicineId || ''))
    : null;
  const resolvedMedName = String(extraMeta?.medicineName || medObjRef?.name || '').trim();
  const _rQtyLog = (typeof roundStockQty === 'function') ? roundStockQty : (v => Math.round((Number(v) || 0) * 10000) / 10000);
  state.stockMovements.push({
    id: 'MOV-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    date: movDate,
    timestamp: movTs,
    medicineId,
    medicineName: resolvedMedName,
    ref,
    type,
    notes,
    qtyIn: _rQtyLog(Math.max(0, Number(qtyIn) || 0)),
    qtyOut: _rQtyLog(Math.max(0, Number(qtyOut) || 0)),
    balanceAfter: _rQtyLog(Math.max(0, Number(balanceAfter) || 0)),
    batch: batch || '',
    expiryDate: expiryDate || '',
    supplier: supplierName,
    staffName: String(extraMeta?.staffName || activeStaff).trim()
  });
}

function resolveMovementBatchAndEd(mv, med) {
  let b = String(mv?.batch || '').trim();
  let ed = String(mv?.expiryDate || mv?.ed || '').trim();

  const isReceiving =
    String(mv?.notes || '').toLowerCase().includes('terima') ||
    String(mv?.type || '').toLowerCase().includes('terima') ||
    String(mv?.ref || '').toUpperCase().startsWith('FKT') ||
    String(mv?.ref || '').toUpperCase().startsWith('RCV');

  const explicitDashBatch = b === '-';
  const explicitDashEd = ed === '-';
  if (explicitDashEd) ed = '';
  const isEmptyBatch = !b || b === '-' || b.toLowerCase() === 'obat lainnya';

  let matchedExplicitReceivingItem = false;
  if ((isEmptyBatch || !ed) && Array.isArray(state.receivings)) {
    const _findMedInRcv = (rcv) => {
      const items = Array.isArray(rcv?.items) ? rcv.items : [];
      return items.find(it =>
        String(it.medicineId || it.id || '') === String(med?.id || '') ||
        (med?.sku && String(it.sku || '').trim().toLowerCase() === String(med.sku).trim().toLowerCase())
      );
    };
    const mvRefStr = String(mv?.ref || '').trim();
    const mvDateStr = String(mv?.date || '').trim().slice(0, 10);
    let chosenItem = null;
    if (mvRefStr) {
      for (const rcv of state.receivings) {
        const matchRef = (String(rcv.invoiceNo || '').trim() === mvRefStr || String(rcv.id || '').trim() === mvRefStr);
        if (!matchRef) continue;
        const it = _findMedInRcv(rcv);
        if (it) { chosenItem = it; matchedExplicitReceivingItem = true; break; }
      }
    }
    if (!chosenItem && isReceiving && mvDateStr) {
      for (const rcv of state.receivings) {
        if (String(rcv.date || '').trim().slice(0, 10) !== mvDateStr) continue;
        const it = _findMedInRcv(rcv);
        if (it) { chosenItem = it; break; }
      }
    }
    if (chosenItem) {
      const fb = String(chosenItem.batch || '').trim();
      if (isEmptyBatch && fb && fb !== '-' && fb.toLowerCase() !== 'obat lainnya') b = fb;
      const fed = String(chosenItem.expiryDate || chosenItem.ed || '').trim();
      if (!ed && fed && fed !== '-') ed = fed;
    }
  }

  if (((!b || b === '-' || b.toLowerCase() === 'obat lainnya') || !ed) && Array.isArray(state.transactions)) {
    const refStr = String(mv?.ref || '').trim();
    const foundTrx = refStr
      ? state.transactions.find(t =>
          String(t.id || '').trim() === refStr ||
          String(t.ref || '').trim() === refStr ||
          String(t.invoiceNo || '').trim() === refStr
        )
      : null;
    const trxItems = Array.isArray(foundTrx?.items) ? foundTrx.items : [];
    const matchedTrxItem = trxItems.find(it =>
      !it.isServiceFee &&
      (String(it.id || it.medicineId || '') === String(med?.id || '') ||
       (med?.sku && String(it.sku || '').trim().toLowerCase() === String(med.sku).trim().toLowerCase()) ||
       (med?.name && String(it.name || '').trim().toLowerCase() === String(med.name).trim().toLowerCase()))
    );
    if (matchedTrxItem) {
      const tb = String(matchedTrxItem.batch || '').trim();
      if ((!b || b === '-' || b.toLowerCase() === 'obat lainnya') && tb && tb !== '-' && tb.toLowerCase() !== 'obat lainnya') b = tb;
      if (!ed && (matchedTrxItem.expiryDate || matchedTrxItem.ed)) ed = String(matchedTrxItem.expiryDate || matchedTrxItem.ed).trim();
    }
  }

  const skipMedFallbackForReceiving = isReceiving && (matchedExplicitReceivingItem || explicitDashBatch || explicitDashEd);
  const medBatchFallback = String(med?.batch || '').trim();
  if (!skipMedFallbackForReceiving && (!b || b === '-' || b.toLowerCase() === 'obat lainnya') && medBatchFallback && medBatchFallback !== '-' && medBatchFallback.toLowerCase() !== 'obat lainnya') {
    b = medBatchFallback;
  }
  if (!skipMedFallbackForReceiving && !ed && med?.expiryDate && String(med.expiryDate).trim() !== '-') {
    ed = String(med.expiryDate).trim();
  }

  const cleanBatch = (!b || b.toLowerCase() === 'obat lainnya') ? '-' : b;
  const cleanEd = (!ed || ed === '-') ? '' : ed;

  return {
    batch: cleanBatch,
    expiryDate: cleanEd
  };
}

function resolveMovementDistributorAndStaff(mv) {
  const qIn = Number(mv?.qtyIn) || 0;
  const notesStr = String(mv?.notes || '').trim();
  const refStr = String(mv?.ref || '').trim();

  let distributor = String(mv?.supplier || '').trim();
  if (!distributor && qIn > 0) {
    if (/^Terima\s+/i.test(notesStr)) {
      distributor = notesStr.replace(/^Terima\s+/i, '').trim();
    } else if (Array.isArray(state.receivings)) {
      const foundRcv = state.receivings.find(r =>
        (refStr && (String(r.invoiceNo || '').trim() === refStr || String(r.id || '').trim() === refStr)) ||
        (notesStr && notesStr.includes(String(r.id || '')))
      );
      if (foundRcv && foundRcv.supplier) {
        distributor = String(foundRcv.supplier).trim();
      }
    }
  }

  let staff = String(mv?.staffName || '').trim();
  if (!staff && refStr && Array.isArray(state.transactions)) {
    const foundTrx = state.transactions.find(t => String(t.id || '').trim() === refStr);
    if (foundTrx && (foundTrx.staffName || foundTrx.cashier)) {
      staff = String(foundTrx.staffName || foundTrx.cashier).trim();
    }
  }
  if (!staff && refStr && Array.isArray(state.receivings)) {
    const foundRcvStaff = state.receivings.find(r =>
      String(r.invoiceNo || '').trim() === refStr || String(r.id || '').trim() === refStr
    );
    if (foundRcvStaff && foundRcvStaff.staff) {
      staff = String(foundRcvStaff.staff).trim();
    }
  }
  if (!staff && refStr && Array.isArray(state.returns)) {
    const foundRet = state.returns.find(r => String(r.id || '').trim() === refStr || String(r.returnNo || '').trim() === refStr);
    if (foundRet && foundRet.cashier) {
      staff = String(foundRet.cashier).trim();
    }
  }
  if (!staff && refStr && Array.isArray(state.stockOpnames)) {
    const foundSo = state.stockOpnames.find(s => String(s.id || '').trim() === refStr);
    if (foundSo && foundSo.officer) {
      staff = String(foundSo.officer).trim();
    }
  }

  return {
    distributor: qIn > 0 ? (distributor || '-') : '-',
    staff: staff || '-'
  };
}


function formatDetailedStockCardTxType(mv) {
  if (!mv) return '-';
  const qIn = Number(mv.qtyIn) || 0;
  const qOut = Number(mv.qtyOut) || 0;
  const rawType = String(mv.type || '').trim();
  const rawNotes = String(mv.notes || '').trim();
  const refStr = String(mv.ref || '').trim();
  const refUpper = refStr.toUpperCase();
  const combinedLow = (rawType + ' ' + rawNotes + ' ' + refStr).toLowerCase();

  const isSo =
    refUpper === 'SO' ||
    refUpper.startsWith('SO-') ||
    combinedLow.includes('stock opname') ||
    combinedLow.includes('hasil so') ||
    combinedLow.includes('opname');

  const isReturn =
    refUpper.startsWith('RET') ||
    combinedLow.includes('retur');

  const isCancelOrDelete =
    combinedLow.includes('hapus terima') ||
    combinedLow.includes('hapus penerimaan') ||
    combinedLow.includes('batal terima') ||
    combinedLow.includes('batal penerimaan') ||
    combinedLow.includes('batal/hapus') ||
    combinedLow.includes('hapus rekap') ||
    combinedLow.includes('hapus resep');

  const isEditData =
    combinedLow.includes('edit data obat') ||
    combinedLow.includes('edit obat') ||
    combinedLow.includes('edit terima') ||
    combinedLow.includes('edit penerimaan') ||
    combinedLow.includes('edit rekap') ||
    combinedLow.includes('koreksi edit transaksi') ||
    combinedLow.includes('edit ret-');

  if (isCancelOrDelete) {
    if (rawNotes && /^hapus\s*terima/i.test(rawNotes)) {
      return rawNotes.replace(/^hapus\s*terima\s*/i, 'Hapus Penerimaan - ').trim();
    }
    return rawNotes || `Pembatalan / Hapus (${refStr || '-'})`;
  }

  if (isEditData) {
    return rawNotes || `${rawType || 'Edit Data'} (${refStr || '-'})`;
  }

  if (refUpper.startsWith('BTL-MTK-')) {
    const cleanNote = rawNotes.replace(/^batal\s+(mutasi\s+keluar\s+)?/i, '').trim();
    return cleanNote ? `Batal Mutasi Keluar - ${cleanNote}` : `Batal Mutasi Keluar (${refStr})`;
  }
  if (refUpper.startsWith('BTL-MTM-')) {
    const cleanNote = rawNotes.replace(/^batal\s+(mutasi\s+masuk\s+)?/i, '').trim();
    return cleanNote ? `Batal Mutasi Masuk - ${cleanNote}` : `Batal Mutasi Masuk (${refStr})`;
  }
  if (refUpper.startsWith('MTK-')) {
    const cleanNote = rawNotes.replace(/^mutasi\s+keluar[:\-\s]*/i, '').trim();
    return cleanNote ? `Mutasi Keluar ${cleanNote}` : `Mutasi Keluar (${refStr})`;
  }
  if (refUpper.startsWith('MTM-')) {
    const cleanNote = rawNotes.replace(/^mutasi\s+masuk[:\-\s]*/i, '').trim();
    return cleanNote ? `Mutasi Masuk ${cleanNote}` : `Mutasi Masuk (${refStr})`;
  }
  if (combinedLow.includes('mutasi keluar') || combinedLow.includes('mutasi masuk')) {
    return rawNotes || `${rawType || 'Mutasi'} (${refStr || '-'})`;
  }

  if (refUpper.startsWith('BAP-') || combinedLow.includes('pemusnahan')) {
    const cleanNote = rawNotes.replace(/^pemusnahan\s*(obat)?[:\-\s]*/i, '').trim();
    return cleanNote ? `Pemusnahan Obat - ${cleanNote}` : `Pemusnahan Obat (${refStr || 'BAP'})`;
  }

  if (isSo) {
    if (rawNotes && /^hasil\s*so/i.test(rawNotes)) return rawNotes;
    const cleanNote = rawNotes.replace(/^(masuk|keluar|hasil\s*so|stock\s*opname|so)[:\-\s]*/i, '').trim();
    return cleanNote ? `Hasil SO (${cleanNote})` : 'Hasil SO';
  }

  if (qOut > 0 || rawType.toLowerCase() === 'keluar') {
    if (isSo) {
      const cleanNote = rawNotes.replace(/^(keluar|hasil\s*so|stock\s*opname|so)[:\-\s]*/i, '').trim();
      return cleanNote ? `Hasil SO (${cleanNote})` : 'Hasil SO';
    }
    if (isReturn) {
      const cleanNote = rawNotes.replace(/^(keluar|retur(an)?)[:\-\s]*/i, '').trim();
      return cleanNote ? `Retur (${cleanNote})` : 'Retur Keluar';
    }
    let custName = '';
    const linkedTrx = (state.transactions || []).find(t => String(t.id || '').trim() === refStr);
    if (linkedTrx) {
      custName = String(linkedTrx.customer || linkedTrx.customerName || linkedTrx.patientName || '').trim();
    }
    if (!custName && rawNotes) {
      let n = rawNotes.replace(/^(kasir|penjualan|jual)[:\-\s]+/i, '').trim();
      n = n.replace(/\s*\(Resep\b.*$/i, '').trim();
      if (n && n.toLowerCase() !== 'keluar' && n.toLowerCase() !== 'penjualan') {
        custName = n;
      }
    }
    let isResepSale = false;
    if (linkedTrx) {
      const sType = String(linkedTrx.saleType || linkedTrx.type || '').toLowerCase();
      isResepSale = Boolean(
        sType.includes('resep') ||
        sType.includes('racik') ||
        linkedTrx.isPrescription ||
        (linkedTrx.prescription && (linkedTrx.prescription.rxNo || linkedTrx.prescription.doctor || linkedTrx.prescription.patientName))
      );
    }
    if (!isResepSale && rawNotes && /\bresep\b/i.test(rawNotes)) {
      isResepSale = true;
    }
    const saleTypeTag = isResepSale ? ' (Resep)' : ' (Regular)';
    if (custName) return `Penjualan - ${custName}${saleTypeTag}`;
    if (refUpper.startsWith('TRX-')) return `Penjualan - Pelanggan Umum${saleTypeTag}`;
    return `Penjualan${saleTypeTag}`;
  }

  if (qIn > 0 || rawType.toLowerCase() === 'masuk') {
    if (isSo) {
      const cleanNote = rawNotes.replace(/^(masuk|hasil\s*so|stock\s*opname|so)[:\-\s]*/i, '').trim();
      return cleanNote ? `Hasil SO (${cleanNote})` : 'Hasil SO';
    }
    if (isReturn) {
      const cleanNote = rawNotes.replace(/^(masuk|returan|retur)[:\-\s]*/i, '').trim();
      return cleanNote ? `Returan (${cleanNote})` : 'Returan';
    }
    let supName = String(mv.supplier || '').trim();
    if (!supName) {
      const linkedRcv = (state.receivings || []).find(r =>
        String(r.id || '').trim() === refStr ||
        (r.invoiceNo && String(r.invoiceNo || '').trim() === refStr) ||
        (rawNotes && rawNotes.includes(String(r.id || '')))
      );
      if (linkedRcv) {
        supName = String(linkedRcv.supplier || linkedRcv.supplierName || '').trim();
      }
    }
    if (!supName && rawNotes) {
      let n = rawNotes.replace(/^(terima|penerimaan|masuk)[:\-\s]+/i, '').trim();
      if (n && n.toLowerCase() !== 'masuk' && n.toLowerCase() !== 'penerimaan') {
        supName = n;
      }
    }
    if (!supName && (refUpper.startsWith('OBT-') || combinedLow.includes('stok awal') || combinedLow.includes('input obat') || combinedLow.includes('tambah obat'))) {
      return 'Stok Awal / Input Master Obat';
    }
    return supName ? `Penerimaan - ${supName}` : 'Penerimaan';
  }

  if (isSo) {
    return rawNotes ? `Hasil SO (${rawNotes})` : 'Hasil SO';
  }
  if (isReturn) {
    return rawNotes ? `Returan (${rawNotes})` : 'Returan';
  }
  return rawNotes ? `${rawType || 'Mutasi'} (${rawNotes})` : (rawType || 'Mutasi');
}
