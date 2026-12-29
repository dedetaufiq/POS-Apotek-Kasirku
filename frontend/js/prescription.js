// =========================================================================
// prescription.js — Modul Penuh Resep, Racikan & Cetak Etiket Obat (v203)
// =========================================================================

function _rxFmtDec1(n) {
  const v = Math.round((Number(n) || 0) * 10) / 10;
  if (Math.abs(v - Math.round(v)) < 1e-9) return String(Math.round(v));
  return v.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

function filterRxMedicineSelect(keepIdOverride) {
  const sel = document.getElementById('rx-med-select');
  if (!sel) return;
  const q = String(document.getElementById('rx-med-search')?.value || '').trim().toLowerCase();
  const prev = keepIdOverride !== undefined ? String(keepIdOverride || '') : String(sel.value || '');
  const allMeds = Array.isArray(state?.medicines) ? state.medicines : [];
  const list = q
    ? allMeds.filter(m =>
        String(m?.name || '').toLowerCase().includes(q) ||
        String(m?.sku || '').toLowerCase().includes(q) ||
        String(m?.id || '') === prev
      )
    : allMeds;
  if (!list.length) {
    sel.innerHTML = `<option value="">-- Obat tidak ditemukan --</option>`;
    return;
  }
  sel.innerHTML = list.map(m => {
    const stkDisp = _rxFmtDec1(Number(m.stock) || 0);
    return `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)} (${escapeHtml(m.sku || '-')}) — Stok: ${stkDisp} ${escapeHtml(m.unit || '')} • ${formatRupiah(m.sellPrice)}</option>`;
  }).join('');
  if (prev && list.some(m => String(m.id) === prev)) {
    sel.value = prev;
  }
}
window.filterRxMedicineSelect = filterRxMedicineSelect;

function renderPrescriptionView() {
  filterRxMedicineSelect();
  onRxMedSelectChange();
  renderPrescriptionDraft();
}

function getDefaultRxConvFactor(med) {
  if (!med) return 1;
  const u = String(med.unit || '').toLowerCase();
  if (u.includes('strip') || u.includes('blister')) return 10;
  if (u.includes('box') || u.includes('dus') || u.includes('kotak')) return 100;
  return 1;
}

function onRxMedSelectChange() {
  const medId = document.getElementById('rx-med-select')?.value;
  const med = (state.medicines || []).find(m => String(m.id) === String(medId));
  const convEl = document.getElementById('rx-conv-factor');
  if (convEl) convEl.value = String(getDefaultRxConvFactor(med));
  const strEl = document.getElementById('rx-strength-mg');
  if (strEl && med && typeof window.rxExtractStrengthMg === 'function') {
    const detected = window.rxExtractStrengthMg(med.name);
    if (detected !== null && detected >= 0.1) {
      strEl.value = String(detected);
    }
  }
  calcRxNeededUnits();
}

function updateRxConversionHint() {
  const medId = document.getElementById('rx-med-select')?.value;
  const med = (state.medicines || []).find(m => String(m.id) === String(medId));
  const unitLabel = (med && med.unit) ? med.unit : 'unit';
  const tablets = Math.max(1, Number(document.getElementById('rx-units-needed')?.value) || 1);
  const conv = Math.max(1, Number(document.getElementById('rx-conv-factor')?.value) || 1);
  const stockQty = (typeof window.rxCalcStockQty === 'function')
    ? window.rxCalcStockQty(tablets, conv)
    : Math.max(0.1, Math.round((tablets / conv) * 10) / 10);
  const hintEl = document.getElementById('rx-conv-hint');
  if (hintEl) {
    const qtyDisp = _rxFmtDec1(stockQty);
    if (conv > 1) {
      hintEl.textContent = `Potong stok: ${qtyDisp} ${unitLabel} (${tablets} tab ÷ ${conv})`;
    } else {
      hintEl.textContent = `Potong stok: ${qtyDisp} ${unitLabel}`;
    }
  }
}

function calcRxNeededUnits() {
  const packs = Math.max(1, parseInt(document.getElementById('rx-pack-qty')?.value, 10) || 1);
  const dosePerPack = Math.max(0.1, Number(document.getElementById('rx-dose-per-pack')?.value) || 0.1);
  const strengthMg = Math.max(0.1, Number(document.getElementById('rx-strength-mg')?.value) || 0.1);
  const needed = Math.max(1, Math.ceil((packs * dosePerPack) / strengthMg));
  const out = document.getElementById('rx-units-needed');
  if (out) out.value = String(needed);
  updateRxConversionHint();
}

function onRxPackQtyChange() {
  const packs = Math.max(1, parseInt(document.getElementById('rx-pack-qty')?.value, 10) || 1);
  calcRxNeededUnits();
  if (Array.isArray(rxDraftItems) && rxDraftItems.length) {
    rxDraftItems.forEach(it => {
      const dose = Number(it.dosePerPack) || 0;
      const str = Number(it.strengthMg) || 0;
      const conv = Math.max(1, Number(it.convFactor) || 1);
      if (dose > 0 && str > 0) {
        it.tabletsNeeded = Math.max(1, Math.ceil((packs * dose) / str));
        it.qty = (typeof window.rxCalcStockQty === 'function')
          ? window.rxCalcStockQty(it.tabletsNeeded, conv)
          : Math.max(0.1, Math.round((it.tabletsNeeded / conv) * 10) / 10);
      }
    });
  }
  renderPrescriptionDraft();
}
window.onRxPackQtyChange = onRxPackQtyChange;

function addPrescriptionIngredient() {
  const medId = document.getElementById('rx-med-select')?.value;
  const med = (state.medicines || []).find(m => String(m.id) === String(medId));
  if (!med) {
    showToast('Pilih bahan obat terlebih dahulu.', 'error');
    return;
  }
  const dosePerPack = Math.max(0.1, Math.round((Number(document.getElementById('rx-dose-per-pack')?.value) || 0.1) * 10) / 10);
  const strengthMg = Math.max(0.1, Math.round((Number(document.getElementById('rx-strength-mg')?.value) || 0.1) * 10) / 10);
  const unitsNeeded = Math.max(1, parseInt(document.getElementById('rx-units-needed')?.value, 10) || 1);
  const convFactor = Math.max(1, Number(document.getElementById('rx-conv-factor')?.value) || 1);
  const stockQty = (typeof window.rxCalcStockQty === 'function')
    ? window.rxCalcStockQty(unitsNeeded, convFactor)
    : Math.max(0.1, Math.round((unitsNeeded / convFactor) * 10) / 10);
  const availStock = Math.max(0, Number(med.stock) || 0);
  const alreadyDraft = rxDraftItems
    .filter(x => String(x.id) === String(med.id))
    .reduce((s, x) => s + (Number(x.qty) || 0), 0);
  if (Math.round((alreadyDraft + stockQty) * 10) / 10 > availStock + 1e-6) {
    showToast(`Stok "${med.name}" tidak mencukupi (tersedia ${_rxFmtDec1(availStock)} ${med.unit || ''}, dibutuhkan ${_rxFmtDec1(alreadyDraft + stockQty)}).`, 'error');
    return;
  }
  rxDraftItems.push({
    id: med.id,
    sku: med.sku,
    name: med.name,
    unit: med.unit || 'unit',
    dosePerPack,
    strengthMg,
    tabletsNeeded: unitsNeeded,
    convFactor,
    qty: stockQty,
    expiryDate: med.expiryDate || '',
    buyPrice: Number(med.buyPrice) || 0,
    sellPrice: Number(med.sellPrice) || 0
  });
  renderPrescriptionDraft();
}

function removeRxIngredient(idx) {
  rxDraftItems.splice(idx, 1);
  renderPrescriptionDraft();
}

function clearPrescriptionDraft() {
  rxDraftItems = [];
  renderPrescriptionDraft();
}

function renderPrescriptionDraft() {
  const tbody = document.getElementById('rx-items-tbody');
  const sumBox = document.getElementById('rx-summary-box');
  if (!tbody || !sumBox) return;

  if (!rxDraftItems.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="py-5 text-center text-xs text-slate-400">Belum ada bahan racikan.</td></tr>`;
  } else {
    tbody.innerHTML = rxDraftItems.map((it, idx) => {
      const sub = Math.round((Number(it.qty) || 0) * (Number(it.sellPrice) || 0));
      const convNote = (it.convFactor && it.convFactor > 1)
        ? `<div class="text-[10px] font-normal text-slate-500">${it.tabletsNeeded} tab ÷ ${it.convFactor}</div>`
        : '';
      return `
        <tr>
          <td class="py-2 px-3 font-semibold text-left col-med-name">${escapeHtml(it.name)}</td>
          <td class="py-2 px-3 tabular-nums text-xs text-center">${_rxFmtDec1(it.dosePerPack)} mg</td>
          <td class="py-2 px-3 tabular-nums font-bold text-center">${_rxFmtDec1(it.qty)} ${escapeHtml(it.unit || '')}${convNote}</td>
          <td class="py-2 px-3 tabular-nums font-bold text-center">${formatRupiah(sub)}</td>
          <td class="py-2 px-3 text-center">${iconActionBtn('Hapus', 'text-rose-600', `removeRxIngredient(${idx})`, ICON_DELETE)}</td>
        </tr>
      `;
    }).join('');
  }

  const packs = Math.max(1, parseInt(document.getElementById('rx-pack-qty')?.value, 10) || 1);
  const tuslah = Math.max(0, Number(document.getElementById('rx-tuslah-fee')?.value) || 0);
  const embalase = Math.max(0, Number(document.getElementById('rx-embalase-fee')?.value) || 0);
  const medTotal = rxDraftItems.reduce((s, i) => s + Math.round((Number(i.qty) || 0) * (Number(i.sellPrice) || 0)), 0);
  const serviceTotal = tuslah + embalase;
  const grandTotal = medTotal + serviceTotal;

  sumBox.innerHTML = `
    <div class="flex justify-between"><span>Biaya Bahan Obat:</span><span class="font-semibold tabular-nums">${formatRupiah(medTotal)}</span></div>
    <div class="flex justify-between"><span>Jasa Resep / Tuslah + Embalase (${packs} bks):</span><span class="font-semibold tabular-nums">${formatRupiah(serviceTotal)}</span></div>
    <div class="flex justify-between text-sm font-extrabold border-t border-slate-200 dark:border-slate-700 pt-1"><span>Total Resep:</span><span class="text-brand-600 tabular-nums">${formatRupiah(grandTotal)}</span></div>
  `;
}

function sendPrescriptionToCart() {
  if (typeof window.ensureShiftOpenForCart === 'function' && !window.ensureShiftOpenForCart('PC')) {
    return;
  }
  if (!rxDraftItems.length) {
    showToast('Tambahkan minimal 1 bahan obat.', 'error');
    return;
  }
  const patient = (document.getElementById('rx-patient-name')?.value || '').trim();
  const docName = (document.getElementById('rx-doctor-ref')?.value || '').trim();
  const rxSigna = (document.getElementById('rx-signa-input')?.value || '').trim();
  const packs = Math.max(1, parseInt(document.getElementById('rx-pack-qty')?.value, 10) || 1);
  const tuslah = Math.max(0, Number(document.getElementById('rx-tuslah-fee')?.value) || 0);
  const embalase = Math.max(0, Number(document.getElementById('rx-embalase-fee')?.value) || 0);

  const reqByMed = new Map();
  for (const it of rxDraftItems) {
    const med = (state.medicines || []).find(m => String(m.id) === String(it.id));
    if (!med) continue;
    const key = String(med.id);
    const reqQty = Math.max(0.1, Math.round((Number(it.qty) || 0.1) * 10) / 10);
    reqByMed.set(key, Math.round(((reqByMed.get(key) || 0) + reqQty) * 10) / 10);
  }
  for (const [medKey, addBaseQty] of reqByMed.entries()) {
    const med = (state.medicines || []).find(m => String(m.id) === medKey);
    if (!med) continue;
    const availStock = Math.max(0, Number(med.stock) || 0);
    const inCartBase = (cart || []).reduce((acc, c) => {
      if (!c || c.isServiceFee || String(c.id) !== medKey) return acc;
      const baseQ = (typeof getCartItemBaseQty === 'function')
        ? getCartItemBaseQty(c, med)
        : ((c.unitMode === 'purchase' && typeof getMedUnitFactor === 'function')
            ? (Number(c.qty) || 0) * getMedUnitFactor(med)
            : (Number(c.qty) || 0));
      return acc + Math.max(0, Number(baseQ) || 0);
    }, 0);
    const nextTotalQty = Math.round((inCartBase + addBaseQty) * 10) / 10;
    if (nextTotalQty > availStock + 1e-6) {
      showToast(`Stok "${med.name}" tidak cukup untuk racikan (tersedia ${_rxFmtDec1(availStock)}, dibutuhkan ${_rxFmtDec1(nextTotalQty)}).`, 'error');
      return;
    }
  }

  const signaDefault = rxSigna || `Racikan ${packs} bks`;
  rxDraftItems.forEach(it => {
    const med = (state.medicines || []).find(m => String(m.id) === String(it.id));
    if (!med) return;
    const reqQty = Math.max(0.1, Math.round((Number(it.qty) || 0.1) * 10) / 10);
    const sellUnitLabel = (typeof getMedSellUnitName === 'function') ? getMedSellUnitName(med) : (med.unit || 'Strip');
    const existingSell = cart.find(c => String(c.id) === String(med.id) && !c.isServiceFee && c.unitMode !== 'purchase');
    if (existingSell) {
      existingSell.qty = Math.round(((Number(existingSell.qty) || 0) + reqQty) * 10) / 10;
      if (!existingSell.signa) existingSell.signa = signaDefault;
      if (!existingSell.unitLabel) existingSell.unitLabel = sellUnitLabel;
    } else {
      cart.push({
        id: med.id,
        sku: med.sku,
        name: `${med.name} (Racik)`,
        unitMode: 'sell',
        unitLabel: sellUnitLabel,
        buyPrice: Number(med.buyPrice) || 0,
        sellPrice: Number(med.sellPrice) || 0,
        qty: reqQty,
        signa: signaDefault,
        isServiceFee: false
      });
    }
  });

  if (patient) {
    const custInp = document.getElementById('pos-customer-name');
    if (custInp) custInp.value = patient;
  }

  // Selalu aktifkan mode Resep Dokter di Kasir & kirim Tuslah+Embalase ke Jasa Resep (anti dobel biaya)
  const rxToggle = document.getElementById('pos-rx-toggle');
  if (rxToggle) {
    rxToggle.checked = true;
    document.getElementById('pos-rx-fields')?.classList.remove('hidden');
  }
  const rxPatInp = document.getElementById('pos-rx-patient');
  const rxDocInp = document.getElementById('pos-rx-doctor');
  const rxFeeInp = document.getElementById('pos-rx-fee');
  if (rxPatInp && patient) rxPatInp.value = patient;
  if (rxDocInp && docName) rxDocInp.value = docName;
  const feeSum = tuslah + embalase;
  if (rxFeeInp && feeSum > 0) {
    const curFee = Math.max(0, Number(rxFeeInp.value) || 0);
    rxFeeInp.value = String(curFee + feeSum);
  }

  rxDraftItems = [];
  switchView('pos');
  renderCart();
  showToast('Resep & racikan dikirim ke keranjang kasir (Mode Resep aktif).');
}

// =========================================================================
// CETAK ETIKET OBAT (PDF / PRINT DENGAN LOGO APOTEK)
// =========================================================================

function _inferEtiketIsExternal(nameText, signaText) {
  const blob = `${nameText || ''} ${signaText || ''}`.toLowerCase();
  return /(salep|krim|cream|gel\b|oles|tetes mata|tetes telinga|tetes hidung|obat luar|lotion|bedak|suppositoria|ovula|inhaler|spray|kumur|gargle|shampo|plester|koyo|kompres)/i.test(blob);
}

function buildPrescriptionEtiketHtml({ rxNo, dateStr, patientName, doctorName, cards = [] }) {
  const sObj = state?.settings || {};
  const storeName = escapeHtml(sObj.storeName || 'POS Apotek Kasirku');
  const storeAddr = escapeHtml(sObj.storeAddress || '');
  const storePhone = escapeHtml(sObj.storePhone || '');
  const apoteker = escapeHtml(sObj.apotekerName || '-');
  const sia = escapeHtml(sObj.siaNumber || '-');
  const sipa = escapeHtml(sObj.sipaNumber || '-');
  const logoHtml = (typeof getApotekPdfLogoHtml === 'function')
    ? getApotekPdfLogoHtml(34)
    : ((sObj.customLogo && String(sObj.customLogo).startsWith('data:image/'))
      ? `<img src="${escapeHtml(sObj.customLogo)}" alt="Logo" style="width:34px;height:34px;object-fit:contain;border-radius:6px;border:1px solid #cbd5e1;background:#fff;padding:2px;flex-shrink:0;" />`
      : '');
  const dispDate = (typeof formatDateDDMMYYYY === 'function' && dateStr)
    ? formatDateDDMMYYYY(dateStr)
    : (dateStr || '-');

  const cardsHtml = cards.map(c => {
    const isBlue = c.etiketType === 'biru';
    const borderCol = isBlue ? '#1d4ed8' : '#0f766e';
    const bgTint = isBlue ? '#eff6ff' : '#ffffff';
    const badgeBg = isBlue ? '#1d4ed8' : '#0f766e';
    const badgeTxt = isBlue ? 'OBAT LUAR' : 'OBAT DALAM';
    const edLine = c.expiryDate ? `ED: ${escapeHtml(typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(c.expiryDate) : c.expiryDate)}` : '';
    const compLine = c.composition
      ? `<div style="font-size:8.5px;color:#475569;margin-top:2px;line-height:1.3;">${escapeHtml(c.composition)}</div>`
      : '';
    return `
      <div style="border:1.8px solid ${borderCol};border-radius:8px;background:${bgTint};padding:8px 10px;page-break-inside:avoid;break-inside:avoid;display:flex;flex-direction:column;justify-content:space-between;min-height:168px;">
        <div>
          <div style="display:flex;align-items:center;gap:7px;border-bottom:1.5px solid ${borderCol};padding-bottom:5px;margin-bottom:6px;">
            ${logoHtml}
            <div style="min-width:0;flex:1;">
              <div style="font-size:11px;font-weight:800;color:${borderCol};text-transform:uppercase;line-height:1.15;">${storeName}</div>
              ${storeAddr ? `<div style="font-size:8px;color:#475569;line-height:1.2;margin-top:1px;">${storeAddr}${storePhone ? ' • Telp: ' + storePhone : ''}</div>` : ''}
              <div style="font-size:7.8px;color:#334155;margin-top:1px;">Apoteker: <b>${apoteker}</b> • SIPA: ${sipa}</div>
            </div>
            <div style="background:${badgeBg};color:#ffffff;font-size:7.5px;font-weight:800;padding:2px 6px;border-radius:4px;white-space:nowrap;letter-spacing:.03em;">${badgeTxt}</div>
          </div>

          <div style="display:flex;justify-content:space-between;font-size:8.5px;color:#334155;margin-bottom:4px;">
            <span>No: <b style="font-family:monospace;">${escapeHtml(rxNo || '-')}</b></span>
            <span>Tgl: <b>${escapeHtml(dispDate)}</b></span>
          </div>
          <div style="font-size:9.5px;color:#0f172a;margin-bottom:5px;">
            <span>Pasien: <b>${escapeHtml(patientName || 'Umum')}</b></span>
            ${doctorName && doctorName !== '-' ? `<span style="margin-left:8px;font-size:8.5px;color:#475569;">Dokter: ${escapeHtml(doctorName)}</span>` : ''}
          </div>

          <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;padding:6px 8px;margin-bottom:6px;">
            <div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;">
              <div style="font-size:10.5px;font-weight:800;color:#0f172a;">${escapeHtml(c.medTitle || '-')}</div>
              ${c.qtyLabel ? `<div style="font-size:9px;font-weight:700;color:#334155;white-space:nowrap;">${escapeHtml(c.qtyLabel)}</div>` : ''}
            </div>
            ${compLine}
            <div style="margin-top:5px;padding-top:4px;border-top:1px dashed #cbd5e1;text-align:center;">
              <div style="font-size:8px;text-transform:uppercase;letter-spacing:.05em;color:#64748b;font-weight:700;">Aturan Pakai</div>
              <div style="font-size:12px;font-weight:800;color:${borderCol};margin-top:1px;">${escapeHtml(c.signa || 'Sesuai petunjuk dokter / apoteker')}</div>
            </div>
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;font-size:7.8px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:3px;">
          <span>${isBlue ? 'HANYA UNTUK PEMAKAIAN LUAR' : 'Semoga Lekas Sembuh • Simpan di tempat sejuk'}</span>
          <span>${edLine || ('SIA: ' + sia)}</span>
        </div>
      </div>
    `;
  }).join('');

  return `
    <div style="font-family:'Segoe UI',Arial,sans-serif;color:#0f172a;padding:4px;">
      <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;">
        ${cardsHtml}
      </div>
    </div>
  `;
}
window.buildPrescriptionEtiketHtml = buildPrescriptionEtiketHtml;

function printDraftPrescriptionEtiket() {
  if (!Array.isArray(rxDraftItems) || !rxDraftItems.length) {
    showToast('Tambahkan minimal 1 bahan obat untuk mencetak etiket.', 'error');
    return;
  }
  const patient = (document.getElementById('rx-patient-name')?.value || '').trim() || 'Umum';
  const doctor = (document.getElementById('rx-doctor-ref')?.value || '').trim() || '-';
  const signa = (document.getElementById('rx-signa-input')?.value || '').trim() || 'Sesuai petunjuk dokter / apoteker';
  const etiketType = (document.getElementById('rx-etiket-type')?.value || 'putih') === 'biru' ? 'biru' : 'putih';
  const packs = Math.max(1, parseInt(document.getElementById('rx-pack-qty')?.value, 10) || 1);
  const todayIso = typeof getTodayISO === 'function' ? getTodayISO() : new Date().toISOString().slice(0, 10);
  const rxNo = (typeof getNextAutoRxNumber === 'function') ? getNextAutoRxNumber(todayIso) : `RX-${todayIso.replace(/-/g, '')}-001`;

  const compText = rxDraftItems.map(it => `${it.name} ${_rxFmtDec1(it.dosePerPack)} mg`).join(' + ');
  let nearestEd = '';
  rxDraftItems.forEach(it => {
    const ed = String(it.expiryDate || '').trim().slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(ed) && (!nearestEd || ed < nearestEd)) nearestEd = ed;
  });

  const html = buildPrescriptionEtiketHtml({
    rxNo,
    dateStr: todayIso,
    patientName: patient,
    doctorName: doctor,
    cards: [{
      medTitle: `OBAT RACIKAN (${packs} Bungkus / Kapsul)`,
      qtyLabel: `${packs} bks`,
      composition: `Komposisi: ${compText}`,
      signa,
      expiryDate: nearestEd,
      etiketType
    }]
  });

  if (typeof openStyledPrintSheet === 'function') {
    openStyledPrintSheet(html, `Etiket_Racikan_${rxNo}`, 'portrait');
  } else if (typeof triggerFastBrowserPrint === 'function') {
    triggerFastBrowserPrint(html);
  }
}
window.printDraftPrescriptionEtiket = printDraftPrescriptionEtiket;

function printTransactionEtiket(trxId) {
  const trx = (state.transactions || []).find(t => String(t.id) === String(trxId));
  if (!trx) {
    showToast('Data transaksi resep tidak ditemukan.', 'error');
    return;
  }
  const rx = trx.prescription || {};
  const rxNo = rx.rxNo || trx.rxNo || trx.id;
  const dateStr = String(trx.date || getTodayISO()).slice(0, 10);
  const patientName = rx.patientName || trx.patientName || trx.customer || 'Umum';
  const doctorName = rx.doctorName || rx.doctor || trx.doctorName || '-';
  const medItems = (trx.items || []).filter(it => it && !it.isServiceFee);
  if (!medItems.length) {
    showToast('Tidak ada item obat pada resep ini untuk dicetak etiketnya.', 'error');
    return;
  }

  const allRacik = medItems.length > 1 && medItems.every(it => /\(racik\)/i.test(String(it.name || '')));
  let cards = [];
  if (allRacik) {
    const firstSigna = medItems.map(i => String(i.signa || '').trim()).find(s => s && s !== '-') || 'Sesuai petunjuk dokter / apoteker';
    const compNames = medItems.map(i => String(i.name || '').replace(/\s*\(Racik\)\s*/ig, '').trim()).join(' + ');
    let nearestEd = '';
    medItems.forEach(i => {
      const ed = String(i.expiryDate || '').trim().slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(ed) && (!nearestEd || ed < nearestEd)) nearestEd = ed;
    });
    cards.push({
      medTitle: 'OBAT RACIKAN',
      qtyLabel: `${medItems.length} bahan`,
      composition: `Komposisi: ${compNames}`,
      signa: firstSigna,
      expiryDate: nearestEd,
      etiketType: _inferEtiketIsExternal(compNames, firstSigna) ? 'biru' : 'putih'
    });
  } else {
    cards = medItems.map(it => {
      const medRef = (state.medicines || []).find(m => String(m.id) === String(it.id) || String(m.sku) === String(it.sku));
      const unitLbl = it.unitLabel || (medRef ? (it.unitMode === 'purchase' ? getMedPurchaseUnitName(medRef) : getMedSellUnitName(medRef)) : 'Unit');
      const sigTxt = (it.signa && it.signa !== '-') ? it.signa : 'Sesuai petunjuk dokter / apoteker';
      const edVal = String(it.expiryDate || medRef?.expiryDate || '').trim().slice(0, 10);
      return {
        medTitle: String(it.name || '-'),
        qtyLabel: `${_rxFmtDec1(it.qty)} ${unitLbl}`,
        composition: '',
        signa: sigTxt,
        expiryDate: edVal,
        etiketType: _inferEtiketIsExternal(it.name, sigTxt) ? 'biru' : 'putih'
      };
    });
  }

  const html = buildPrescriptionEtiketHtml({ rxNo, dateStr, patientName, doctorName, cards });
  const safeCode = String(rxNo || trx.id).replace(/[^a-zA-Z0-9_-]/g, '_');
  if (typeof openStyledPrintSheet === 'function') {
    openStyledPrintSheet(html, `Etiket_Obat_${safeCode}`, 'portrait');
  } else if (typeof triggerFastBrowserPrint === 'function') {
    triggerFastBrowserPrint(html);
  }
}
window.printTransactionEtiket = printTransactionEtiket;
