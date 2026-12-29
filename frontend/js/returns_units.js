// =========================================================================
// returns_units.js — Modul Satuan, Batas Kuota (Fraksional) & Preview Retur (v204)
// =========================================================================

function populateReturnUnitSelect(selectEl, med, preferredMode = 'sell', hintEl = null) {
  if (!selectEl) return;
  if (!med) {
    selectEl.innerHTML = `<option value="sell">Strip</option>`;
    if (hintEl) {
      hintEl.textContent = '';
      hintEl.classList.add('hidden');
    }
    return;
  }
  const factor = getMedUnitFactor(med);
  const sellUnit = getMedSellUnitName(med);
  const purchaseUnit = getMedPurchaseUnitName(med);
  if (factor > 1 && purchaseUnit.toLowerCase() !== sellUnit.toLowerCase()) {
    selectEl.innerHTML =
      `<option value="sell">${escapeHtml(sellUnit)}</option>` +
      `<option value="purchase">${escapeHtml(purchaseUnit)} (&times;${factor})</option>`;
    selectEl.value = preferredMode === 'purchase' ? 'purchase' : 'sell';
    if (hintEl) {
      const isPurch = selectEl.value === 'purchase';
      hintEl.textContent = isPurch
        ? `1 ${purchaseUnit} = ${factor} ${sellUnit}`
        : `Satuan kecil (${sellUnit}) • 1 ${purchaseUnit} = ${factor} ${sellUnit}`;
      hintEl.classList.remove('hidden');
    }
  } else {
    selectEl.innerHTML = `<option value="sell">${escapeHtml(sellUnit)}</option>`;
    selectEl.value = 'sell';
    if (hintEl) {
      hintEl.textContent = '';
      hintEl.classList.add('hidden');
    }
  }
}

function updateReturnValuePreview() {
  const prevEl = document.getElementById('ret-value-preview');
  if (!prevEl) return;
  const returnType = document.getElementById('ret-type-select')?.value || 'Retur Penjualan';
  const refNo = (document.getElementById('ret-ref-select')?.value || '').trim();
  const medId = document.getElementById('ret-med-select')?.value || '';
  const unitMode = document.getElementById('ret-unit-select')?.value || 'sell';
  const med = (state.medicines || []).find(m => String(m.id) === String(medId));
  if (!refNo || !med) {
    prevEl.innerHTML = 'Pilih referensi struk/faktur &amp; obat untuk melihat estimasi nilai retur.';
    return;
  }
  const factor = getMedUnitFactor(med);
  const isPurch = unitMode === 'purchase' && factor > 1;
  const sellUnit = getMedSellUnitName(med);
  const rawQty = (typeof _parseReturnQty === 'function')
    ? _parseReturnQty(document.getElementById('ret-qty-input')?.value, isPurch)
    : Number(document.getElementById('ret-qty-input')?.value);
  if (!Number.isFinite(rawQty) || rawQty <= 0) {
    prevEl.innerHTML = 'Masukkan jumlah retur yang valid.';
    return;
  }
  const baseQty = Math.round((isPurch ? rawQty * factor : rawQty) * 10) / 10;
  const refInfo = (typeof resolveReturnRefItemInfo === 'function')
    ? resolveReturnRefItemInfo(returnType, refNo, med.id, med)
    : null;
  const estVal = (typeof computeReturnValue === 'function')
    ? computeReturnValue(med, returnType, baseQty, refInfo)
    : 0;
  const unitPriceShow = returnType === 'Retur Penjualan'
    ? (refInfo ? refInfo.unitSellPrice : (Number(med.sellPrice) || 0))
    : (refInfo ? refInfo.unitBuyPrice : (Number(med.buyPrice) || 0));
  const batchPart = refInfo && refInfo.batch && refInfo.batch !== '-'
    ? ` • Batch: <b class="font-mono">${escapeHtml(refInfo.batch)}</b>${refInfo.expiryDate ? ' (ED ' + escapeHtml(formatDateDDMMYYYY(refInfo.expiryDate)) + ')' : ''}`
    : '';
  const discPart = (returnType === 'Retur Penjualan' && refInfo && refInfo.discountApplied) ? ' <span class="text-amber-600">(incl. diskon nota)</span>' : '';
  const supPart = (returnType === 'Retur Pembelian' && refInfo && refInfo.supplierName) ? ` • PBF: <b>${escapeHtml(refInfo.supplierName)}</b>` : '';
  prevEl.innerHTML = `Estimasi Nilai Retur: <strong class="text-brand-600 dark:text-brand-400 tabular-nums">${formatRupiah(estVal)}</strong> <span class="text-[11px]">(${_retFmtDec1(baseQty)} ${escapeHtml(sellUnit)} × ${formatRupiah(unitPriceShow)})${discPart}${batchPart}${supPart}</span>`;
}
window.updateReturnValuePreview = updateReturnValuePreview;

function syncReturnQtyLimitUI(clampAndToast = false) {
  const returnType = document.getElementById('ret-type-select')?.value || 'Retur Penjualan';
  const refNo = (document.getElementById('ret-ref-select')?.value || '').trim();
  const medId = document.getElementById('ret-med-select')?.value || '';
  const unitSel = document.getElementById('ret-unit-select');
  const qtyInp = document.getElementById('ret-qty-input');
  const hintEl = document.getElementById('ret-unit-hint');
  const med = (state.medicines || []).find(m => String(m.id) === String(medId));
  if (!med || !unitSel) {
    if (qtyInp) qtyInp.removeAttribute('max');
    updateReturnValuePreview();
    return;
  }

  const factor = getMedUnitFactor(med);
  const sellUnit = getMedSellUnitName(med);
  const purchaseUnit = getMedPurchaseUnitName(med);
  const hasMultiUnit = factor > 1 && purchaseUnit.toLowerCase() !== sellUnit.toLowerCase();
  const isPurch = hasMultiUnit && unitSel.value === 'purchase';
  const curUnitName = isPurch ? purchaseUnit : sellUnit;
  if (qtyInp) {
    qtyInp.min = isPurch ? '1' : '0.1';
    qtyInp.step = isPurch ? '1' : '0.1';
  }
  const quota = (typeof getReturnReferenceQuota === 'function' && refNo)
    ? getReturnReferenceQuota(returnType, refNo, med.id)
    : null;

  const parts = [];
  if (hasMultiUnit) {
    parts.push(`1 ${purchaseUnit} = ${factor} ${sellUnit}`);
  }
  let isExhausted = false;
  if (quota && quota.foundRef) {
    const maxInUnit = isPurch
      ? Math.floor((quota.remainingBase + 1e-9) / factor)
      : Math.round(quota.remainingBase * 10) / 10;
    if (qtyInp) {
      qtyInp.setAttribute('max', String(maxInUnit > 0 ? maxInUnit : 0));
      const curVal = _parseReturnQty(qtyInp.value, isPurch);
      if (Number.isFinite(curVal) && curVal > maxInUnit + 1e-6) {
        if (clampAndToast) {
          qtyInp.value = String(maxInUnit > 0 ? maxInUnit : (isPurch ? 1 : 0.1));
          if (typeof showToast === 'function') {
            if (quota.remainingBase <= 0) {
              showToast(`Seluruh qty "${med.name}" pada ${refNo} (${_retFmtDec1(quota.totalBase)} ${sellUnit}) sudah pernah diretur.`, 'error');
            } else if (maxInUnit <= 0 && isPurch) {
              showToast(`Sisa retur "${med.name}" tinggal ${_retFmtDec1(quota.remainingBase)} ${sellUnit} (kurang dari 1 ${purchaseUnit}). Ubah satuan ke ${sellUnit}.`, 'error');
            } else {
              showToast(`Jumlah retur "${med.name}" tidak boleh melebihi jumlah yang ${quota.refActionLabel} (maks. ${_retFmtDec1(maxInUnit)} ${curUnitName}).`, 'error');
            }
          }
        }
      }
    }
    if (quota.remainingBase <= 0) {
      isExhausted = true;
      parts.unshift(`Sisa retur: 0 ${sellUnit} (sudah diretur penuh)`);
    } else if (isPurch && maxInUnit <= 0) {
      isExhausted = true;
      parts.unshift(`Sisa maks. ${_retFmtDec1(quota.remainingBase)} ${sellUnit} — ubah satuan ke ${sellUnit}`);
    } else {
      parts.unshift(`Maks. retur: ${_retFmtDec1(maxInUnit)} ${curUnitName}${quota.alreadyReturnedBase > 0 ? ` (sudah diretur ${_retFmtDec1(quota.alreadyReturnedBase)} ${sellUnit})` : ''}`);
    }
  } else if (qtyInp) {
    qtyInp.removeAttribute('max');
  }

  if (hintEl) {
    if (parts.length) {
      hintEl.textContent = parts.join(' • ');
      hintEl.classList.remove('hidden');
      hintEl.classList.toggle('text-rose-600', isExhausted);
      hintEl.classList.toggle('font-semibold', isExhausted);
      hintEl.classList.toggle('text-slate-500', !isExhausted);
    } else {
      hintEl.textContent = '';
      hintEl.classList.add('hidden');
    }
  }
  updateReturnValuePreview();
}

function onReturnUnitChange() {
  syncReturnQtyLimitUI(true);
}

function onReturnQtyChange() {
  syncReturnQtyLimitUI(true);
}

function onReturnMedChange() {
  const medSel = document.getElementById('ret-med-select');
  const unitSel = document.getElementById('ret-unit-select');
  const hintEl = document.getElementById('ret-unit-hint');
  const qtyInp = document.getElementById('ret-qty-input');
  const medId = medSel?.value || '';
  const med = (state.medicines || []).find(m => String(m.id) === String(medId));
  const opt = medSel && medSel.selectedIndex >= 0 ? medSel.options[medSel.selectedIndex] : null;
  const defaultMode = opt?.getAttribute('data-default-unit-mode') || 'sell';
  populateReturnUnitSelect(unitSel, med, defaultMode, hintEl);
  if (qtyInp && (!qtyInp.value || Number(qtyInp.value) <= 0)) qtyInp.value = '1';
  syncReturnQtyLimitUI(false);
  if (med && qtyInp && qtyInp.max) {
    const mx = parseFloat(qtyInp.max);
    const cv = parseFloat(qtyInp.value) || 1;
    if (Number.isFinite(mx) && mx > 0 && cv > mx) {
      qtyInp.value = String(mx);
      updateReturnValuePreview();
    }
  }
}

function syncEditReturnQtyLimitUI(clampAndToast = false) {
  const retId = document.getElementById('edit-ret-id')?.value || '';
  const returnType = document.getElementById('edit-ret-type')?.value || 'Retur Penjualan';
  const refNo = (document.getElementById('edit-ret-ref')?.value || '').trim();
  const medId = document.getElementById('edit-ret-med')?.value || '';
  const unitSel = document.getElementById('edit-ret-unit');
  const qtyInp = document.getElementById('edit-ret-qty');
  const hintEl = document.getElementById('edit-ret-qty-hint');
  const med = (state.medicines || []).find(m => String(m.id) === String(medId));
  if (!med || !unitSel) {
    if (qtyInp) qtyInp.removeAttribute('max');
    if (hintEl) { hintEl.textContent = ''; hintEl.classList.add('hidden'); }
    return;
  }

  const factor = getMedUnitFactor(med);
  const sellUnit = getMedSellUnitName(med);
  const purchaseUnit = getMedPurchaseUnitName(med);
  const hasMultiUnit = factor > 1 && purchaseUnit.toLowerCase() !== sellUnit.toLowerCase();
  const isPurch = hasMultiUnit && unitSel.value === 'purchase';
  const curUnitName = isPurch ? purchaseUnit : sellUnit;
  if (qtyInp) {
    qtyInp.min = isPurch ? '1' : '0.1';
    qtyInp.step = isPurch ? '1' : '0.1';
  }
  const quota = (typeof getReturnReferenceQuota === 'function' && refNo && refNo !== '-')
    ? getReturnReferenceQuota(returnType, refNo, med.id, retId)
    : null;

  if (quota && quota.foundRef) {
    const maxInUnit = isPurch
      ? Math.floor((quota.remainingBase + 1e-9) / factor)
      : Math.round(quota.remainingBase * 10) / 10;
    if (qtyInp) {
      qtyInp.setAttribute('max', String(Math.max(0, maxInUnit)));
      const curVal = _parseReturnQty(qtyInp.value, isPurch);
      if (clampAndToast && Number.isFinite(curVal) && curVal > maxInUnit + 1e-6) {
        qtyInp.value = String(maxInUnit > 0 ? maxInUnit : (isPurch ? 1 : 0.1));
        if (typeof showToast === 'function') {
          if (quota.remainingBase <= 0) {
            showToast(`"${med.name}" tidak memiliki sisa kuota retur pada ${refNo}.`, 'error');
          } else if (maxInUnit <= 0 && isPurch) {
            showToast(`Sisa kuota retur "${med.name}" tinggal ${_retFmtDec1(quota.remainingBase)} ${sellUnit}. Ubah satuan ke ${sellUnit}.`, 'error');
          } else {
            showToast(`Jumlah retur "${med.name}" tidak boleh melebihi jumlah yang ${quota.refActionLabel} (maks. ${_retFmtDec1(maxInUnit)} ${curUnitName}).`, 'error');
          }
        }
      }
    }
    if (hintEl) {
      hintEl.textContent = quota.remainingBase > 0
        ? `Batas maks. referensi ${refNo}: ${_retFmtDec1(maxInUnit)} ${curUnitName} (Total ${quota.refActionLabel}: ${_retFmtDec1(quota.totalBase)} ${sellUnit}${quota.alreadyReturnedBase > 0 ? `, retur lain: ${_retFmtDec1(quota.alreadyReturnedBase)} ${sellUnit}` : ''})`
        : `Tidak ada sisa kuota retur untuk obat ini pada ${refNo}.`;
      hintEl.classList.remove('hidden');
      hintEl.classList.toggle('text-rose-600', quota.remainingBase <= 0 || (isPurch && maxInUnit <= 0));
      hintEl.classList.toggle('text-slate-500', quota.remainingBase > 0 && !(isPurch && maxInUnit <= 0));
    }
  } else {
    if (qtyInp) qtyInp.removeAttribute('max');
    if (hintEl) { hintEl.textContent = ''; hintEl.classList.add('hidden'); }
  }
}

function populateEditReturnUnitOptions(preferredMode = null) {
  const medId = document.getElementById('edit-ret-med')?.value || '';
  const unitSel = document.getElementById('edit-ret-unit');
  const med = (state.medicines || []).find(m => String(m.id) === String(medId));
  const mode = preferredMode || unitSel?.value || 'sell';
  populateReturnUnitSelect(unitSel, med, mode, null);
  syncEditReturnQtyLimitUI(false);
}
