// =========================================================================
// returns_ref.js — Modul Referensi Transaksi Retur (v70)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function onReturnTypeChange() {
  const sEl = document.getElementById('ret-ref-search');
  if (sEl) sEl.value = '';
  const refSel = document.getElementById('ret-ref-select');
  if (refSel) refSel.value = '';
  renderReturnRefOptions();
  if (typeof updateReturnValuePreview === 'function') updateReturnValuePreview();
}
window.onReturnTypeChange = onReturnTypeChange;

function renderReturnRefOptions() {
  const type = document.getElementById('ret-type-select')?.value || 'Retur Penjualan';
  const refSel = document.getElementById('ret-ref-select');
  const medSel = document.getElementById('ret-med-select');
  const searchVal = String(document.getElementById('ret-ref-search')?.value || '').trim().toLowerCase();
  if (!refSel || !medSel) return;

  const prevRef = refSel.value || '';

  if (type === 'Retur Penjualan') {
    const activeTxs = (Array.isArray(state.transactions) ? state.transactions : []).filter(t => {
      if (!t) return false;
      const st = String(t.status || '').trim().toLowerCase();
      return !['batal', 'void', 'dibatalkan', 'cancelled', 'canceled'].includes(st);
    });
    const sortedTx = sortLatestFirst(activeTxs);
    const filteredTx = searchVal
      ? sortedTx.filter(t => {
          const hay = `${t.id || ''} ${t.date || ''} ${t.customer || ''} ${t.staffName || ''}`.toLowerCase();
          return hay.includes(searchVal);
        })
      : sortedTx;
    const recentTx = filteredTx.slice(0, 250);
    const labelPrefix = searchVal ? `Hasil Pencarian (${recentTx.length})` : `${recentTx.length} terbaru`;
    refSel.innerHTML = `<option value="">-- Pilih Struk Penjualan (${labelPrefix}) --</option>` +
      recentTx.map(t => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.id)} • ${escapeHtml(formatTxDateTime(t))} (${escapeHtml(t.customer || 'Umum')})</option>`).join('');
  } else {
    const sortedRcv = sortLatestFirst(state.receivings);
    const filteredRcv = searchVal
      ? sortedRcv.filter(r => {
          const hay = `${r.id || ''} ${r.invoiceNo || ''} ${r.spId || ''} ${r.date || ''} ${r.supplier || ''}`.toLowerCase();
          return hay.includes(searchVal);
        })
      : sortedRcv;
    const recentRcv = filteredRcv.slice(0, 250);
    const labelPrefix = searchVal ? `Hasil Pencarian (${recentRcv.length})` : `${recentRcv.length} terbaru`;
    refSel.innerHTML = `<option value="">-- Pilih Faktur Penerimaan (${labelPrefix}) --</option>` +
      recentRcv.map(r => `<option value="${escapeHtml(r.id)}">${escapeHtml(r.id)} / ${escapeHtml(r.invoiceNo || '-')} (${escapeHtml(r.supplier || '-')})</option>`).join('');
  }

  if (prevRef && [...refSel.options].some(o => o.value === prevRef)) {
    refSel.value = prevRef;
  } else {
    medSel.innerHTML = `<option value="">-- Pilih Struk / Faktur terlebih dahulu --</option>`;
    populateReturnUnitSelect(document.getElementById('ret-unit-select'), null, 'sell', document.getElementById('ret-unit-hint'));
  }
}

function onReturnRefChange() {
  const type = document.getElementById('ret-type-select')?.value || 'Retur Penjualan';
  const refVal = document.getElementById('ret-ref-select')?.value || '';
  const medSel = document.getElementById('ret-med-select');
  if (!medSel) return;

  if (!refVal) {
    medSel.innerHTML = `<option value="">-- Pilih Struk / Faktur terlebih dahulu --</option>`;
    populateReturnUnitSelect(document.getElementById('ret-unit-select'), null, 'sell', document.getElementById('ret-unit-hint'));
    if (typeof updateReturnValuePreview === 'function') updateReturnValuePreview();
    return;
  }

  const medById = new Map((state.medicines || []).map(m => [String(m.id), m]));
  const allowedOptions = [];

  if (type === 'Retur Penjualan') {
    const trx = (state.transactions || []).find(t => String(t.id) === String(refVal));
    const items = Array.isArray(trx?.items) ? trx.items : [];
    const seenIds = new Set();
    items.forEach(it => {
      if (!it || it.isServiceFee) return;
      const mid = String(it.id || it.medicineId || '');
      if (!mid || seenIds.has(mid)) return;
      seenIds.add(mid);
      const med = medById.get(mid);
      const labelName = med ? `${med.sku} — ${med.name}` : (it.name || mid);
      const curStock = med ? (Number(med.stock) || 0) : 0;
      const sUnit = med ? getMedSellUnitName(med) : 'Strip';
      const defaultMode = it.unitMode === 'purchase' ? 'purchase' : 'sell';
      const quota = typeof getReturnReferenceQuota === 'function'
        ? getReturnReferenceQuota(type, refVal, mid)
        : { totalBase: Number(it.qty) || 0, alreadyReturnedBase: 0, remainingBase: Number(it.qty) || 0 };
      const remTxt = quota.alreadyReturnedBase > 0 ? `, Sisa Retur: ${quota.remainingBase} ${sUnit}` : '';
      allowedOptions.push(`<option value="${escapeHtml(mid)}" data-default-unit-mode="${defaultMode}">${escapeHtml(labelName)} (Dibeli: ${quota.totalBase} ${escapeHtml(sUnit)}${escapeHtml(remTxt)}, Stok: ${curStock} ${escapeHtml(sUnit)})</option>`);
    });
  } else {
    const rcv = (state.receivings || []).find(r => String(r.id) === String(refVal));
    const items = Array.isArray(rcv?.items) ? rcv.items : [];
    const seenIds = new Set();
    items.forEach(it => {
      if (!it) return;
      const mid = String(it.medicineId || it.id || '');
      if (!mid || seenIds.has(mid)) return;
      seenIds.add(mid);
      const med = medById.get(mid);
      const labelName = med ? `${med.sku} — ${med.name}` : (it.name || mid);
      const curStock = med ? (Number(med.stock) || 0) : 0;
      const sUnit = med ? getMedSellUnitName(med) : 'Strip';
      const factor = med ? getMedUnitFactor(med) : 1;
      const pUnit = med ? getMedPurchaseUnitName(med) : '';
      const rawSrc = String(it.sourceUnit || '').trim();
      const defaultMode = (factor > 1 && pUnit && rawSrc.toLowerCase() === pUnit.toLowerCase()) ? 'purchase' : 'sell';
      const quota = typeof getReturnReferenceQuota === 'function'
        ? getReturnReferenceQuota(type, refVal, mid)
        : { totalBase: Number(it.qtyReceived ?? it.qty ?? 0) || 0, alreadyReturnedBase: 0, remainingBase: Number(it.qtyReceived ?? it.qty ?? 0) || 0 };
      const rcvSummary = (defaultMode === 'purchase' && factor > 1 && quota.totalBase % factor === 0)
        ? `${quota.totalBase / factor} ${pUnit} / ${quota.totalBase} ${sUnit}`
        : `${quota.totalBase} ${sUnit}`;
      const remTxt = quota.alreadyReturnedBase > 0 ? `, Sisa Retur: ${quota.remainingBase} ${sUnit}` : '';
      allowedOptions.push(`<option value="${escapeHtml(mid)}" data-default-unit-mode="${defaultMode}">${escapeHtml(labelName)} (Diterima: ${escapeHtml(rcvSummary)}${escapeHtml(remTxt)}, Stok: ${curStock} ${escapeHtml(sUnit)})</option>`);
    });
  }

  if (!allowedOptions.length) {
    medSel.innerHTML = `<option value="">-- Tidak ada obat pada referensi ini --</option>`;
    populateReturnUnitSelect(document.getElementById('ret-unit-select'), null, 'sell', document.getElementById('ret-unit-hint'));
    return;
  }
  medSel.innerHTML = allowedOptions.join('');
  onReturnMedChange();
}
