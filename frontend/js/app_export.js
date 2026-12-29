/**
 * =========================================================================
 * POS APOTEK KASIRKU — MODUL EKSPOR PDF & REKAP PENJUALAN (app_export.js)
 * =========================================================================
 */

/**
 * =========================================================================
 * PROFESIONAL PDF PRINT/EXPORT ENGINE & REKAP PENJUALAN HARIAN/BULANAN/TAHUNAN
 * =========================================================================
 */
function exportParetoAnalysisToPdf() {
  const periodMode = document.getElementById('pareto-period-select')?.value || 'all';
  const startIso = document.getElementById('pareto-date-from')?.value || '';
  const endIso = document.getElementById('pareto-date-to')?.value || '';
  const paretoSearch = String(document.getElementById('pareto-search-input')?.value || '').trim().toLowerCase();

  const allPareto = typeof getParetoRankedRows === 'function'
    ? getParetoRankedRows({ periodMode, startIso, endIso })
    : [];
  const rowsToExport = allPareto.filter(r => {
    if (!paretoSearch) return true;
    return String(r.name || '').toLowerCase().includes(paretoSearch) ||
      String(r.sku || '').toLowerCase().includes(paretoSearch) ||
      String(r.abcClass || '').toLowerCase() === paretoSearch;
  });

  const periodLabels = {
    all: 'Semua Periode',
    today: 'Hari Ini',
    '7d': '7 Hari Terakhir',
    '30d': '30 Hari Terakhir',
    this_month: 'Bulan Ini',
    custom: `${startIso ? formatDateDDMMYYYY(startIso) : 'Awal'} s/d ${endIso ? formatDateDDMMYYYY(endIso) : 'Akhir'}`
  };
  const periodLabel = periodLabels[periodMode] || 'Semua Periode';

  const totalNetVal = rowsToExport.reduce((s, r) => s + (Number(r.value) || 0), 0);
  const countA = rowsToExport.filter(r => r.abcClass === 'A').length;
  const countB = rowsToExport.filter(r => r.abcClass === 'B').length;
  const countC = rowsToExport.filter(r => r.abcClass === 'C').length;

  const medArr = Array.isArray(state?.medicines) ? state.medicines : [];
  const medBySku = new Map(medArr.map(m => [String(m.sku || '').trim().toLowerCase(), m]));

  const htmlDoc = buildStyledPdfDocumentHtml({
    title: 'Laporan Analisis Pareto (Klasifikasi ABC)',
    subtitle: paretoSearch
      ? `Filter pencarian: "${paretoSearch}" • Total ${rowsToExport.length} item obat`
      : `Total ${rowsToExport.length} item obat`,
    periodText: periodLabel,
    summaryCards: [
      { label: 'Total Penjualan Bersih', value: formatRupiah(totalNetVal), color: '#0f766e' },
      { label: 'Kelas A (≤ 80%)', value: `${countA} Obat`, color: '#059669' },
      { label: 'Kelas B (≤ 95%)', value: `${countB} Obat`, color: '#0284c7' },
      { label: 'Kelas C (> 95%)', value: `${countC} Obat`, color: '#475569' }
    ],
    headers: [
      { label: '#', align: 'center' },
      { label: 'SKU', align: 'center' },
      { label: 'Obat', align: 'left', bold: true },
      { label: 'Satuan', align: 'center' },
      { label: 'Qty Bersih', align: 'right' },
      { label: 'Nilai Bersih', align: 'right', bold: true },
      { label: 'Kumulatif', align: 'right' },
      { label: 'Kelas', align: 'center', bold: true }
    ],
    rows: rowsToExport.map(r => {
      const unitLbl = r.unit || (medBySku.get(String(r.sku || '').trim().toLowerCase()) ? getMedSellUnitName(medBySku.get(String(r.sku || '').trim().toLowerCase())) : 'Strip');
      const retSub = r.returnQty > 0
        ? `<div style="font-size:9px;color:#dc2626;margin-top:2px;">Retur: -${Number(r.returnQty).toLocaleString('id-ID')} ${escapeHtml(unitLbl)} (-${formatRupiah(r.returnValue)})</div>`
        : '';
      return [
        String(r.rank),
        escapeHtml(r.sku || '-'),
        `<div>${escapeHtml(r.name || '-')}</div>${retSub}`,
        escapeHtml(unitLbl),
        `${Number(r.qty || 0).toLocaleString('id-ID')} ${escapeHtml(unitLbl)}`,
        formatRupiah(Number(r.value) || 0),
        `${Number(r.cumPct || 0).toFixed(1)}%`,
        escapeHtml(r.abcClass || 'C')
      ];
    }),
    footerNote: 'Klasifikasi ABC dihitung berdasarkan nilai penjualan bersih kumulatif setelah dikurangi Retur Penjualan.'
  });

  openStyledPrintSheet(htmlDoc, `Analisis_Pareto_${getTodayISO()}`, 'portrait');
}

function getApotekPdfLogoHtml(size = 44) {
  const sz = Math.max(24, Number(size) || 44);
  const logoData = String(state?.settings?.customLogo || '').trim();
  if (logoData.startsWith('data:image/')) {
    return `<img src="${escapeHtml(logoData)}" alt="Logo Apotek" style="width:${sz}px;height:${sz}px;object-fit:contain;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;padding:2px;flex-shrink:0;display:block;" />`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="${sz}" height="${sz}" style="width:${sz}px;height:${sz}px;border-radius:8px;flex-shrink:0;display:block;"><rect width="48" height="48" rx="10" fill="#0f766e"/><path d="M20 11h8v9h9v8h-9v9h-8v-9h-9v-8h9z" fill="#ffffff"/></svg>`;
}
window.getApotekPdfLogoHtml = getApotekPdfLogoHtml;

function buildStyledPdfDocumentHtml({ title, subtitle, periodText, summaryCards = [], headers = [], rows = [], footerNote = '' }) {
  const storeName = escapeHtml(state?.settings?.storeName || 'POS Apotek Kasirku');
  const storeAddr = escapeHtml(state?.settings?.storeAddress || '');
  const storePhone = escapeHtml(state?.settings?.storePhone || '');
  const apoteker = escapeHtml(state?.settings?.apotekerName || '-');
  const sia = escapeHtml(state?.settings?.siaNumber || '-');
  const sipa = escapeHtml(state?.settings?.sipaNumber || '-');
  const printedAt = new Date().toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' });

  const cardsHtml = summaryCards.length
    ? `<div style="display:grid;grid-template-columns:repeat(${Math.min(summaryCards.length, 4)},1fr);gap:10px;margin:14px 0;">
        ${summaryCards.map(c => `
          <div style="border:1px solid #cbd5e1;border-radius:10px;padding:10px 12px;background:#f8fafc;">
            <div style="font-size:10px;text-transform:uppercase;letter-spacing:.04em;color:#64748b;font-weight:700;">${escapeHtml(c.label)}</div>
            <div style="font-size:15px;font-weight:800;color:${/^#[0-9a-fA-F]{3,8}$/.test(String(c.color || '').trim()) ? String(c.color).trim() : '#0f172a'};margin-top:3px;">${escapeHtml(String(c.value))}</div>
          </div>
        `).join('')}
      </div>`
    : '';

  const thHtml = headers.map(h =>
    `<th class="text-left col-med-name" style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:7px 8px;font-size:10.5px;font-weight:700;text-align:${h.align || 'left'};">${escapeHtml(h.label)}</th>`
  ).join('');

  let trHtml = '';
  if (!rows.length) {
    trHtml = `<tr><td colspan="${headers.length}" style="border:1px solid #cbd5e1;padding:14px;text-align:center;font-size:11px;color:#64748b;">Tidak ada data untuk periode ini.</td></tr>`;
  } else {
    const MAX_SAFE_PDF_ROWS = 4000;
    const truncatedCount = rows.length > MAX_SAFE_PDF_ROWS ? (rows.length - MAX_SAFE_PDF_ROWS) : 0;
    const safeRows = truncatedCount > 0 ? rows.slice(0, MAX_SAFE_PDF_ROWS) : rows;
    if (truncatedCount > 0) {
      footerNote = `Menampilkan ${MAX_SAFE_PDF_ROWS.toLocaleString('id-ID')} baris pertama dari total ${rows.length.toLocaleString('id-ID')} baris agar PDF cepat & ringan.`;
    }
    const colAligns = headers.map(h => h.align || 'left');
    const colWeights = headers.map(h => h.bold ? 'font-weight:700;' : '');
    const rowParts = new Array(safeRows.length);
    for (let rIdx = 0; rIdx < safeRows.length; rIdx++) {
      const r = safeRows[rIdx];
      const bg = (rIdx & 1) === 1 ? '#f8fafc' : '#ffffff';
      let cells = '';
      for (let cIdx = 0; cIdx < r.length; cIdx++) {
        cells += `<td style="border:1px solid #cbd5e1;padding:5px 7px;font-size:10px;color:#1e293b;text-align:${colAligns[cIdx]};${colWeights[cIdx]}vertical-align:top;">${r[cIdx]}</td>`;
      }
      rowParts[rIdx] = `<tr style="background:${bg};">${cells}</tr>`;
    }
    trHtml = rowParts.join('');
  }

  const logoTag = getApotekPdfLogoHtml(46);

  return `
    <div style="font-family:'Segoe UI',Arial,sans-serif;color:#0f172a;padding:6px 4px;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2.5px solid #0f766e;padding-bottom:10px;margin-bottom:12px;">
        <div style="display:flex;align-items:center;gap:10px;">
          ${logoTag}
          <div>
            <div style="font-size:18px;font-weight:800;color:#0f766e;letter-spacing:-0.01em;">${storeName}</div>
            ${storeAddr ? `<div style="font-size:11px;color:#475569;margin-top:2px;">${storeAddr}${storePhone ? ' • Telp: ' + storePhone : ''}</div>` : ''}
            <div style="font-size:10px;color:#64748b;margin-top:2px;">Apoteker: ${apoteker} • SIA: ${sia} • SIPA: ${sipa}</div>
          </div>
        </div>
        <div style="text-align:right;">
          <div style="display:inline-block;background:#ccfbf1;color:#115e59;font-size:10px;font-weight:800;padding:3px 9px;border-radius:999px;text-transform:uppercase;letter-spacing:.04em;">Dokumen Laporan PDF</div>
          <div style="font-size:10px;color:#64748b;margin-top:5px;">Dicetak: ${escapeHtml(printedAt)}</div>
        </div>
      </div>

      <div style="margin-bottom:8px;">
        <div style="font-size:15px;font-weight:800;color:#0f172a;">${escapeHtml(title)}</div>
        ${subtitle ? `<div style="font-size:11.5px;color:#475569;margin-top:2px;">${escapeHtml(subtitle)}</div>` : ''}
        ${periodText ? `<div style="font-size:11px;font-weight:600;color:#0f766e;margin-top:2px;">Periode: ${escapeHtml(periodText)}</div>` : ''}
      </div>

      ${cardsHtml}

      <table style="width:100%;border-collapse:collapse;margin-top:8px;">
        <thead><tr>${thHtml}</tr></thead>
        <tbody>${trHtml}</tbody>
      </table>

      <div style="margin-top:18px;display:flex;justify-content:space-between;align-items:flex-end;font-size:10.5px;color:#475569;">
        <div>${footerNote ? escapeHtml(footerNote) : 'Dokumen ini dihasilkan secara otomatis oleh Sistem POS Apotek.'}</div>
        <div style="text-align:center;min-width:190px;">
          <div>${escapeHtml(formatTitimangsa(getTodayISO()))}</div>
          <div>Mengetahui,</div>
          <div style="height:44px;"></div>
          <div style="font-weight:700;color:#0f172a;border-top:1px solid #94a3b8;padding-top:3px;">${apoteker}</div>
          <div style="font-size:9.5px;">Apoteker Pengelola Apotek</div>
        </div>
      </div>
    </div>
  `;
}

let _isPdfExportBusy = false;

function triggerFastBrowserPrint(htmlContent) {
  const sheet = document.getElementById('print-report-sheet');
  if (!sheet) {
    window.print();
    return;
  }
  sheet.innerHTML = htmlContent;
  sheet.classList.remove('hidden');
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      try {
        window.print();
      } finally {
        setTimeout(() => {
          sheet.innerHTML = '';
          sheet.classList.add('hidden');
        }, 150);
      }
    });
  });
}

async function openStyledPrintSheet(htmlContent, suggestedFilename = '', orientation = 'portrait') {
  if (_isPdfExportBusy) {
    if (typeof showToast === 'function') showToast('Proses export PDF sebelumnya masih berjalan, mohon tunggu...', 'info');
    return 'busy';
  }
  _isPdfExportBusy = true;
  let shouldFallbackPrint = false;

  try {
    const cleanName = (suggestedFilename || `Laporan_Apotek_${getTodayISO()}`)
      .replace(/[^a-zA-Z0-9_\-]+/g, '_')
      .replace(/^_+|_+$/g, '') + '.pdf';

    showToast('Menyiapkan file PDF...', 'info');
    await new Promise(r => requestAnimationFrame(() => setTimeout(r, 10)));

    try {
      const resp = await fetch('/api/export-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          html: htmlContent,
          filename: cleanName,
          orientation
        })
      });
      const data = await resp.json().catch(() => null);
      if (resp.ok && data && data.ok) {
        if (data.cancelled) {
          showToast('Export PDF dibatalkan.', 'info');
          return 'cancelled';
        } else {
          showToast(`PDF berhasil disimpan & dibuka: ${data.filename || cleanName}`, 'success');
          return 'saved';
        }
      }
      if (resp.status === 403 && data && data.error) {
        showToast(data.error, 'error');
        return 'error';
      }
      shouldFallbackPrint = true;
    } catch (_) {
      shouldFallbackPrint = true;
    }
  } finally {
    _isPdfExportBusy = false;
  }

  if (shouldFallbackPrint) {
    triggerFastBrowserPrint(htmlContent);
    return 'fallback_print';
  }
  return 'error';
}

function _isVoidRecapStatus(st) {
  const s = String(st || '').trim().toLowerCase();
  return s === 'batal' || s === 'void' || s === 'dibatalkan' || s === 'cancelled' || s === 'canceled';
}

function aggregateSalesByPeriod(transactions, mode) {
  const map = new Map();
  (transactions || []).forEach(t => {
    if (!t || _isVoidRecapStatus(t.status)) return;
    const rawDate = String(t.date || '').trim().slice(0, 10);
    if (!rawDate) return;
    let key = rawDate;
    let label = rawDate;
    if (mode === 'monthly') {
      key = rawDate.slice(0, 7);
      const [y, m] = key.split('-');
      const monthNames = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
      const mIdx = parseInt(m, 10) - 1;
      label = (y && mIdx >= 0 && mIdx < 12) ? `${monthNames[mIdx]} ${y}` : key;
    } else if (mode === 'yearly') {
      key = rawDate.slice(0, 4);
      label = `Tahun ${key}`;
    }
    if (!map.has(key)) {
      map.set(key, { key, label, count: 0, itemsQty: 0, grossOmset: 0, retVal: 0, retCount: 0, omset: 0, grossHpp: 0, retHpp: 0, hpp: 0, profit: 0 });
    }
    const agg = map.get(key);
    const total = Number(t.total) || 0;
    const hpp = Number(t.hppTotal) || 0;
    const qty = Array.isArray(t.items) ? t.items.reduce((s, it) => {
      if (!it || it.isServiceFee) return s;
      const q = Number(it.qty) || 0;
      const med = (String(it.unitMode || '').toLowerCase() === 'purchase' && Array.isArray(state?.medicines))
        ? state.medicines.find(m => String(m.id) === String(it.id))
        : null;
      const fac = (String(it.unitMode || '').toLowerCase() === 'purchase' && med && typeof getMedUnitFactor === 'function')
        ? Math.max(1, getMedUnitFactor(med))
        : 1;
      return s + (q * fac);
    }, 0) : 0;
    agg.count += 1;
    agg.itemsQty += qty;
    agg.grossOmset += total;
    agg.grossHpp += hpp;
  });
  const _fromStrAgg = document.getElementById('recap-date-from')?.value || '';
  const _toStrAgg = document.getElementById('recap-date-to')?.value || '';
  (state.returns || []).forEach(ret => {
    if (!ret || _isVoidRecapStatus(ret.status)) return;
    const rt = String(ret?.type || ret?.returnType || ret?.jenisRetur || 'Retur Penjualan').trim() || 'Retur Penjualan';
    if (rt !== 'Retur Penjualan') return;
    const rawDate = String(ret.date || '').trim().slice(0, 10);
    if (!rawDate) return;
    if (typeof isDateInRange === 'function' && !isDateInRange(rawDate, _fromStrAgg, _toStrAgg)) return;
    let key = rawDate;
    let label = rawDate;
    if (mode === 'monthly') {
      key = rawDate.slice(0, 7);
      const [y, m] = key.split('-');
      const monthNames = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
      const mIdx = parseInt(m, 10) - 1;
      label = (y && mIdx >= 0 && mIdx < 12) ? `${monthNames[mIdx]} ${y}` : key;
    } else if (mode === 'yearly') {
      key = rawDate.slice(0, 4);
      label = `Tahun ${key}`;
    }
    if (!map.has(key)) {
      map.set(key, { key, label, count: 0, itemsQty: 0, grossOmset: 0, retVal: 0, retCount: 0, omset: 0, grossHpp: 0, retHpp: 0, hpp: 0, profit: 0 });
    }
    const agg = map.get(key);
    agg.retCount += 1;
    agg.retVal += Math.max(0, Number(ret.totalValue ?? ret.value) || 0);
    agg.retHpp += typeof getSalesReturnHpp === 'function' ? getSalesReturnHpp(ret) : 0;
  });
  map.forEach(agg => {
    agg.omset = Math.max(0, agg.grossOmset - agg.retVal);
    agg.hpp = Math.max(0, agg.grossHpp - agg.retHpp);
    agg.profit = agg.omset - agg.hpp;
  });
  return Array.from(map.values()).sort((a, b) => String(b.key).localeCompare(String(a.key)));
}

async function exportActiveRecapToPdf() {
  if (typeof activeRecapTab !== 'undefined' && activeRecapTab === 'prescription') {
    if (typeof exportPrescriptionRecapToPdf === 'function') return exportPrescriptionRecapToPdf();
    return;
  }
  if (_isPdfExportBusy) {
    if (typeof showToast === 'function') showToast('Proses export PDF sebelumnya masih berjalan, mohon tunggu...', 'info');
    return;
  }

  const fromStr = document.getElementById('recap-date-from')?.value || '';
  const toStr = document.getElementById('recap-date-to')?.value || '';
  if (!validateExportDateRange(fromStr, toStr, 'Export PDF Rekapan')) {
    return;
  }

  _isPdfExportBusy = true;
  showToast('Menyiapkan & membuat file PDF dari database...', 'info');

  try {
    const resp = await fetch('/api/export-recap-pdf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tab: activeRecapTab || 'sales',
        dateFrom: fromStr,
        dateTo: toStr,
        maxRows: 5000
      })
    });
    const data = await resp.json().catch(() => null);
    if (resp.ok && data && data.ok) {
      if (data.cancelled) {
        showToast('Export PDF dibatalkan.', 'info');
      } else {
        showToast(`PDF berhasil dibuat & dibuka: ${data.filename || 'Laporan.pdf'}`, 'success');
      }
    } else {
      showToast(data?.error || 'Gagal membuat PDF rekapan.', 'error');
    }
  } catch (err) {
    showToast('Terjadi kesalahan saat export PDF rekapan.', 'error');
  } finally {
    _isPdfExportBusy = false;
  }
}

function exportSoDetailToPdf(soDate) {
  const list = (state.stockOpnames || []).filter(s =>
    String(s.date || '') === String(soDate || '') ||
    formatDateDDMMYYYY(s.date) === String(soDate || '')
  );
  const totalVar = list.reduce((s, x) => s + (Number(x.variance) || 0), 0);
  const totalImp = list.reduce((s, x) => s + (Number(x.valueImpact) || 0), 0);
  const html = buildStyledPdfDocumentHtml({
    title: 'BERITA ACARA & RINCIAN STOCK OPNAME',
    subtitle: `Detail hasil pemeriksaan stok fisik obat pada tanggal ${formatDateDDMMYYYY(soDate)}`,
    periodText: formatDateDDMMYYYY(soDate),
    summaryCards: [
      { label: 'Total Obat Diperiksa', value: list.length.toLocaleString('id-ID') },
      { label: 'Total Selisih Unit', value: totalVar > 0 ? `+${totalVar}` : String(totalVar) },
      { label: 'Total Dampak Nilai', value: formatRupiah(totalImp), color: '#0f766e' }
    ],
    headers: [
      { label: 'No', align: 'center' },
      { label: 'SKU' },
      { label: 'Nama Obat', bold: true },
      { label: 'Stok Sistem', align: 'right' },
      { label: 'Stok Fisik', align: 'right', bold: true },
      { label: 'Selisih', align: 'right', bold: true },
      { label: 'Catatan' }
    ],
    rows: list.map((s, idx) => {
      const v = Number(s.variance) || 0;
      return [
        idx + 1,
        escapeHtml(s.sku || '-'),
        escapeHtml(s.medicineName || '-'),
        (Number(s.systemStock) || 0).toLocaleString('id-ID'),
        (Number(s.physicalStock) || 0).toLocaleString('id-ID'),
        v > 0 ? `+${v}` : String(v),
        escapeHtml(s.notes || '-')
      ];
    })
  });
  openStyledPrintSheet(html, `Rincian_Stock_Opname_${soDate}`, 'portrait');
}

function exportPrescriptionRecapToPdf() {
  const fromStr = document.getElementById('rx-recap-date-from')?.value || '';
  const toStr = document.getElementById('rx-recap-date-to')?.value || '';
  if (!validateExportDateRange(fromStr, toStr, 'Export PDF Rekap Resep')) {
    return;
  }
  const q = (document.getElementById('rx-recap-search')?.value || '').toLowerCase().trim();
  const periodText = (fromStr || toStr) ? `${fromStr ? formatDateDDMMYYYY(fromStr) : 'Awal'} s/d ${toStr ? formatDateDDMMYYYY(toStr) : 'Sekarang'}` : 'Semua Periode';

  const rxRows = (state.transactions || []).filter(t => {
    const isRx = Boolean(t.prescription && t.prescription.isPrescription);
    if (!isRx) return false;
    if (!isDateInRange(t.date, fromStr, toStr)) return false;
    if (!q) return true;
    const rxNo = String(t.prescription.rxNo || '').toLowerCase();
    const doc = String(t.prescription.doctorName || '').toLowerCase();
    const pat = String(t.prescription.patientName || t.customer || '').toLowerCase();
    const staff = String(t.staffName || t.prescription.staffName || '').toLowerCase();
    return rxNo.includes(q) || doc.includes(q) || pat.includes(q) || staff.includes(q);
  });

  const totalOmset = rxRows.reduce((s, t) => s + (Number(t.total) || 0), 0);
  const totalFee = rxRows.reduce((s, t) => s + (Number(t.prescription?.rxFee ?? t.rxFee) || 0), 0);

  const html = buildStyledPdfDocumentHtml({
    title: 'REKAPITULASI PELAYANAN RESEP DOKTER',
    subtitle: 'Catatan pelayanan resep, dokter penulis resep, pasien, dan petugas apotek',
    periodText,
    summaryCards: [
      { label: 'Jumlah Resep', value: rxRows.length.toLocaleString('id-ID') },
      { label: 'Total Jasa Resep', value: formatRupiah(totalFee), color: '#0f766e' },
      { label: 'Total Nilai Resep', value: formatRupiah(totalOmset), color: '#059669' }
    ],
    headers: [
      { label: 'No', align: 'center' },
      { label: 'Tanggal' },
      { label: 'No. Resep', bold: true },
      { label: 'Dokter' },
      { label: 'Pasien' },
      { label: 'Petugas' },
      { label: 'Obat & Signa' },
      { label: 'Total', align: 'right', bold: true }
    ],
    rows: rxRows.map((t, idx) => {
      const rx = t.prescription || {};
      const itemsStr = (t.items || []).map(i => `${escapeHtml(i.name)} (${i.qty})${i.signa && i.signa !== '-' ? ' [' + escapeHtml(i.signa) + ']' : ''}`).join('<br>');
      return [
        idx + 1,
        escapeHtml(formatDateDDMMYYYY(t.date)),
        escapeHtml(rx.rxNo || '-'),
        escapeHtml(rx.doctorName || '-'),
        escapeHtml(rx.patientName || t.customer || 'Umum'),
        escapeHtml(t.staffName || rx.staffName || state?.settings?.apotekerName || '-'),
        itemsStr || '-',
        formatRupiah(t.total)
      ];
    })
  });
  openStyledPrintSheet(html, `Rekap_Resep_${getTodayISO()}`, 'landscape');
}

function printStockCardPdf() {
  const sel = document.getElementById('sc-medicine-select');
  const med = sel?.value ? (state.medicines || []).find(m => String(m.id) === String(sel.value)) : null;
  if (!med) {
    showToast('Pilih obat pada Kartu Stok terlebih dahulu.', 'error');
    return;
  }
  const fromVal = String(document.getElementById('sc-date-from')?.value || '').trim();
  const toVal = String(document.getElementById('sc-date-to')?.value || '').trim();
  if (!validateExportDateRange(fromVal, toVal, 'Cetak PDF Kartu Stok')) {
    return;
  }
  const _fmt1 = (v) => (Math.round((Number(v) || 0) * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 });
  const allCardRows = computeStockCardRows(med);
  const movs = getFilteredStockCardRows(med, allCardRows);
  if (!movs.length) {
    showToast('Tidak ada data mutasi Kartu Stok untuk dicetak.', 'error');
    return;
  }
  const typeSel = document.getElementById('sc-type-filter');
  const typeVal = String(typeSel?.value || '').trim();
  const typeLabel = typeVal && typeSel ? (typeSel.options[typeSel.selectedIndex]?.text || typeVal) : '';
  const latestCardStock = allCardRows.length
    ? (Number(allCardRows[0].computedBalance) || 0)
    : (Number(med.stock) || 0);
  const basePeriod = (fromVal || toVal)
    ? `${fromVal ? formatDateDDMMYYYY(fromVal) : 'Awal'} s/d ${toVal ? formatDateDDMMYYYY(toVal) : 'Sekarang'}`
    : `Per Tanggal ${formatDateDDMMYYYY(getTodayISO())}`;
  const periodLabel = typeLabel ? `${basePeriod} • Filter: ${typeLabel}` : basePeriod;
  const totalIn = movs.reduce((s, m) => s + (Number(m.qtyIn) || 0), 0);
  const totalOut = movs.reduce((s, m) => s + (Number(m.qtyOut) || 0), 0);

  const html = buildStyledPdfDocumentHtml({
    title: `KARTU STOK OBAT: ${med.name}`,
    subtitle: `SKU: ${med.sku || '-'} • Golongan: ${med.category || '-'} • Satuan: ${med.unit || 'Unit'}`,
    periodText: periodLabel,
    summaryCards: [
      { label: 'Stok Akhir (Kartu Stok)', value: `${_fmt1(latestCardStock)} ${med.unit || ''}`, color: '#0f766e' },
      { label: 'Total Masuk', value: `+${_fmt1(totalIn)}`, color: '#059669' },
      { label: 'Total Keluar', value: `-${_fmt1(totalOut)}`, color: '#e11d48' },
      { label: 'Jumlah Mutasi', value: movs.length.toLocaleString('id-ID') }
    ],
    headers: [
      { label: 'No', align: 'center' },
      { label: 'Tanggal' },
      { label: 'No. Ref' },
      { label: 'Jenis Transaksi' },
      { label: 'Petugas' },
      { label: 'Batch' },
      { label: 'ED' },
      { label: 'Masuk', align: 'right' },
      { label: 'Keluar', align: 'right' },
      { label: 'Saldo', align: 'right', bold: true }
    ],
    rows: movs.map((mv, idx) => [
      idx + 1,
      escapeHtml(formatDateDDMMYYYY(mv.date)),
      escapeHtml(mv.ref || '-'),
      escapeHtml(mv.displayTxType || formatDetailedStockCardTxType(mv)),
      escapeHtml(mv.displayStaff || '-'),
      escapeHtml(mv.displayBatch || '-'),
      escapeHtml(formatDateDDMMYYYY(mv.displayEd)),
      Number(mv.qtyIn) > 0 ? `+${_fmt1(mv.qtyIn)}` : '-',
      Number(mv.qtyOut) > 0 ? `-${_fmt1(mv.qtyOut)}` : '-',
      _fmt1(mv.computedBalance)
    ])
  });
  openStyledPrintSheet(html, `Kartu_Stok_${med.sku || med.name}_${getTodayISO()}`, 'landscape');
}

function exportStockCardToExcel() {
  const sel = document.getElementById('sc-medicine-select');
  const med = sel?.value ? (state.medicines || []).find(m => String(m.id) === String(sel.value)) : null;
  if (!med) {
    showToast('Pilih obat pada Kartu Stok terlebih dahulu.', 'error');
    return;
  }
  const fromVal = String(document.getElementById('sc-date-from')?.value || '').trim();
  const toVal = String(document.getElementById('sc-date-to')?.value || '').trim();
  if (!validateExportDateRange(fromVal, toVal, 'Export Excel Kartu Stok')) {
    return;
  }
  const _fmt1 = (v) => (Math.round((Number(v) || 0) * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 });
  const allCardRows = computeStockCardRows(med);
  const movs = getFilteredStockCardRows(med, allCardRows);
  if (!movs.length) {
    showToast('Tidak ada data mutasi Kartu Stok untuk diekspor.', 'error');
    return;
  }
  const typeSel = document.getElementById('sc-type-filter');
  const typeVal = String(typeSel?.value || '').trim();
  const typeLabel = typeVal && typeSel ? (typeSel.options[typeSel.selectedIndex]?.text || typeVal) : 'Semua Jenis Mutasi';
  const latestCardStock = allCardRows.length ? (Number(allCardRows[0].computedBalance) || 0) : (Number(med.stock) || 0);
  const totalIn = movs.reduce((s, m) => s + (Number(m.qtyIn) || 0), 0);
  const totalOut = movs.reduce((s, m) => s + (Number(m.qtyOut) || 0), 0);
  const periodStr = (fromVal || toVal)
    ? `${fromVal ? formatDateDDMMYYYY(fromVal) : 'Awal'} s/d ${toVal ? formatDateDDMMYYYY(toVal) : 'Sekarang'}`
    : `Per Tanggal ${formatDateDDMMYYYY(getTodayISO())}`;

  const headerHtml = buildExcelBrandHeaderHtml(`Kartu Stok Obat: ${med.name} (${med.sku || '-'})`);
  const metaHtml = `<p style="font-family:Arial,sans-serif;font-size:11px;margin:0 0 8px 0;color:#334155;">Golongan: <b>${escapeHtml(med.category || '-')}</b> | Satuan: <b>${escapeHtml(med.unit || 'Unit')}</b> | Periode: <b>${escapeHtml(periodStr)}</b> | Filter: <b>${escapeHtml(typeLabel)}</b> | Stok Akhir: <b>${_fmt1(latestCardStock)} ${escapeHtml(med.unit || '')}</b></p>`;
  const rowsHtml = movs.map((mv, idx) => `
    <tr>
      <td class="text-center">${idx + 1}</td>
      <td class="text-center">${escapeHtml(formatDateDDMMYYYY(mv.date))}</td>
      <td class="text-center">${escapeHtml(mv.ref || '-')}</td>
      <td>${escapeHtml(mv.displayTxType || formatDetailedStockCardTxType(mv))}</td>
      <td class="text-center">${escapeHtml(mv.displayStaff || '-')}</td>
      <td class="text-center">${escapeHtml(mv.displayBatch || '-')}</td>
      <td class="text-center">${escapeHtml(formatDateDDMMYYYY(mv.displayEd))}</td>
      <td class="text-right">${Number(mv.qtyIn) > 0 ? '+' + _fmt1(mv.qtyIn) : '-'}</td>
      <td class="text-right">${Number(mv.qtyOut) > 0 ? '-' + _fmt1(mv.qtyOut) : '-'}</td>
      <td class="text-right"><b>${_fmt1(mv.computedBalance)}</b></td>
    </tr>
  `).join('');
  const totalRowHtml = `<tr style="background:#f1f5f9;font-weight:bold;"><td colspan="7" class="text-right">TOTAL MUTASI (${movs.length} baris)</td><td class="text-right">+${_fmt1(totalIn)}</td><td class="text-right">-${_fmt1(totalOut)}</td><td class="text-right">${_fmt1(latestCardStock)}</td></tr>`;
  const sigHtml = buildExcelSignatureFooterHtml();
  const htmlDoc = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="UTF-8" />${EXCEL_HTML_STYLE}</head><body>${headerHtml}${metaHtml}<table border="1"><thead><tr><th>No</th><th>Tanggal</th><th>No. Ref</th><th>Jenis Transaksi</th><th>Petugas</th><th>No. Batch</th><th>Tanggal ED</th><th>Masuk</th><th>Keluar</th><th>Saldo</th></tr></thead><tbody>${rowsHtml}${totalRowHtml}</tbody></table>${sigHtml}</body></html>`;
  const safeCode = String(med.sku || med.name || 'obat').replace(/[^a-zA-Z0-9_-]+/g, '_');
  const blob = new Blob(['﻿' + htmlDoc], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  saveExportBlob(blob, `Kartu_Stok_${safeCode}_${getTodayISO()}.xls`);
}
window.exportStockCardToExcel = exportStockCardToExcel;

let _isPickingBackupFolder = false;
async function pickBackupFolder() {
  if (_isPickingBackupFolder) return;
  _isPickingBackupFolder = true;
  const bdirEl = document.getElementById('set-backup-dir');
  const currentDir = String(bdirEl?.value || '').trim();
  try {
    const res = await fetch('/api/pick-folder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ initialDir: currentDir })
    });
    const data = await res.json();
    if (res.ok && data && data.ok && data.path) {
      if (bdirEl) bdirEl.value = String(data.path).trim();
      showToast('Folder backup dipilih.');
    } else if (res.ok && data && data.ok && !data.path) {
      // User cancelled dialog -> do nothing
    } else {
      showToast(data?.error || 'Gagal membuka pemilih folder.', 'error');
    }
  } catch (err) {
    showToast(err?.message || 'Gagal membuka pemilih folder.', 'error');
  } finally {
    _isPickingBackupFolder = false;
  }
}
window.pickBackupFolder = pickBackupFolder;


window.addEventListener('DOMContentLoaded', function () {
  const prevRenderRecaps = window.renderRecapsView;
  window.renderRecapsView = function () {
    if (activeRecapTab === 'sales-daily' || activeRecapTab === 'sales-monthly' || activeRecapTab === 'sales-yearly') {
      const mainPanel = document.getElementById('recap-main-panel');
      const rxPanel = document.getElementById('recap-prescription-panel');
      if (mainPanel) mainPanel.classList.remove('hidden');
      if (rxPanel) rxPanel.classList.add('hidden');
      document.querySelectorAll('.recap-tab-btn').forEach(btn => {
        const active = btn.getAttribute('data-recap-tab') === activeRecapTab;
        btn.className = `recap-tab-btn px-3 py-1.5 rounded-xl text-xs font-semibold transition ${active ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`;
      });
      const fromStr = document.getElementById('recap-date-from')?.value || '';
      const toStr = document.getElementById('recap-date-to')?.value || '';
      const cardsEl = document.getElementById('recap-summary-cards');
      const headEl = document.getElementById('recap-table-head');
      const bodyEl = document.getElementById('recap-table-body');
      if (!cardsEl || !headEl || !bodyEl) return;

      const footEl = document.getElementById('recap-table-foot');
      const rows = (state.transactions || []).filter(t => t && !_isVoidRecapStatus(t.status) && isDateInRange(t.date, fromStr, toStr));
      const mode = activeRecapTab === 'sales-daily' ? 'daily' : activeRecapTab === 'sales-monthly' ? 'monthly' : 'yearly';
      const periodLabel = mode === 'daily' ? 'Tanggal' : mode === 'monthly' ? 'Bulan' : 'Tahun';
      const groups = aggregateSalesByPeriod(rows, mode);
      const retSum = typeof getSalesReturnsSummary === 'function'
        ? getSalesReturnsSummary(r => isDateInRange(r.date, fromStr, toStr))
        : { count: 0, totalValue: 0, rows: [] };
      const totalGross = groups.reduce((s, g) => s + g.grossOmset, 0);
      const totalRet = groups.reduce((s, g) => s + g.retVal, 0);
      const totalRetCnt = groups.reduce((s, g) => s + g.retCount, 0);
      const totalOmset = groups.reduce((s, g) => s + g.omset, 0);
      const totalLaba = groups.reduce((s, g) => s + g.profit, 0);
      const retLabel = totalRet > 0 ? `-${formatRupiah(totalRet)}` : formatRupiah(0);

      if (typeof setRecapSummaryGridCols === 'function') setRecapSummaryGridCols(cardsEl, 5);
      cardsEl.innerHTML = `
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Total ${periodLabel}</span><p class="text-base font-extrabold tabular-nums">${groups.length.toLocaleString('id-ID')}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Penjualan Kotor</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(totalGross)}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Retur Penjualan</span><p class="text-base font-extrabold ${totalRet > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-200'} tabular-nums">${retLabel}</p><span class="text-[11px] text-slate-500">${totalRetCnt.toLocaleString('id-ID')} catatan retur</span></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Omset Bersih</span><p class="text-base font-extrabold text-brand-700 dark:text-brand-400 tabular-nums">${formatRupiah(totalOmset)}</p><span class="text-[11px] text-slate-500">Kotor − Retur</span></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Total Laba</span><p class="text-base font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">${formatRupiah(totalLaba)}</p><span class="text-[11px] text-slate-500">Koreksi HPP retur</span></div>
      `;

      headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">${periodLabel}</th><th class="py-2 px-3 text-center">Trx</th><th class="py-2 px-3 text-center">Item</th><th class="py-2 px-3 text-center">Kotor</th><th class="py-2 px-3 text-center">Retur</th><th class="py-2 px-3 text-center">Omset Bersih</th><th class="py-2 px-3 text-center">HPP</th><th class="py-2 px-3 text-center">Laba Kotor</th></tr>`;
      if (!groups.length) {
        bodyEl.innerHTML = `<tr><td colspan="8" class="py-6 text-center text-xs text-slate-400">Tidak ada data penjualan pada periode ini.</td></tr>`;
      } else {
        bodyEl.innerHTML = groups.map(g => {
          const lbl = (mode === 'daily' && typeof formatDateDDMMYYYY === 'function') ? formatDateDDMMYYYY(g.label) : g.label;
          return `
            <tr>
              <td class="py-2 px-3 text-xs font-bold tabular-nums text-center">${escapeHtml(lbl)}</td>
              <td class="py-2 px-3 tabular-nums text-center">${g.count.toLocaleString('id-ID')}</td>
              <td class="py-2 px-3 tabular-nums text-center">${g.itemsQty.toLocaleString('id-ID')}</td>
              <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(g.grossOmset)}</td>
              <td class="py-2 px-3 tabular-nums font-semibold ${g.retVal > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-400'} text-center">${g.retVal > 0 ? '-' + formatRupiah(g.retVal) : formatRupiah(0)}</td>
              <td class="py-2 px-3 font-bold tabular-nums text-center">${formatRupiah(g.omset)}</td>
              <td class="py-2 px-3 tabular-nums text-slate-500 text-center">${formatRupiah(g.hpp)}</td>
              <td class="py-2 px-3 font-bold text-emerald-600 dark:text-emerald-400 tabular-nums text-center">${formatRupiah(g.profit)}</td>
            </tr>
          `;
        }).join('');
      }
      if (footEl) {
        footEl.innerHTML = (groups.length || totalRetCnt) && typeof buildRecapSummaryFootHtml === 'function'
          ? buildRecapSummaryFootHtml(8, 'Total Penjualan Kotor', totalGross, 'Retur Penjualan', totalRetCnt, totalRet, 'Omset Bersih', totalOmset)
          : '';
      }
      if (typeof renderRecapReturnsPanel === 'function') {
        renderRecapReturnsPanel('Retur Penjualan', retSum.rows || [], totalGross, totalRet, totalOmset);
      }
      return;
    }
    if (typeof prevRenderRecaps === 'function') {
      prevRenderRecaps();
    }
  };
});


// =========================================================================
// EXPORT REKAP PENJUALAN KE EXCEL (.xlsx) — Menggunakan Endpoint Backend
// =========================================================================
let _isExcelExportBusy = false;
async function exportActiveRecapToExcel() {
  if (_isExcelExportBusy) {
    if (typeof showToast === 'function') showToast('Proses export Excel sebelumnya masih berjalan, mohon tunggu...', 'info');
    return;
  }
  const mode = typeof activeRecapTab !== 'undefined' ? activeRecapTab : 'sales';
  const isRx = mode === 'prescription';
  const fromStr = document.getElementById(isRx ? 'rx-recap-date-from' : 'recap-date-from')?.value || '';
  const toStr = document.getElementById(isRx ? 'rx-recap-date-to' : 'recap-date-to')?.value || '';
  const qStr = isRx ? (document.getElementById('rx-recap-search')?.value || '').trim() : '';

  if (typeof validateExportDateRange === 'function' && !validateExportDateRange(fromStr, toStr, isRx ? 'Export Excel Rekap Resep' : 'Export Excel Rekapan')) {
    return;
  }

  _isExcelExportBusy = true;
  if (typeof showToast === 'function') showToast('Menyiapkan file Excel (.xlsx)...', 'info');
  try {
    const resp = await fetch('/api/export-recap-excel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tab: mode,
        from: fromStr,
        to: toStr,
        q: qStr
      })
    });
    const contentType = String(resp.headers.get('Content-Type') || '').toLowerCase();
    if (!resp.ok) {
      const errData = await resp.json().catch(() => ({}));
      if (typeof showToast === 'function') {
        showToast(errData.error || 'Gagal membuat file Excel rekapan.', 'error');
      }
      return;
    }
    if (contentType.includes('application/json')) {
      const data = await resp.json().catch(() => null);
      if (data && data.ok) {
        if (typeof showToast === 'function') {
          if (data.cancelled) {
            showToast('Export Excel dibatalkan.', 'info');
          } else if (data.savedPath) {
            showToast(`File Excel berhasil disimpan di: ${data.savedPath}`, 'success');
          } else {
            showToast(`File Excel berhasil disimpan: ${data.filename || 'Rekap.xlsx'}`, 'success');
          }
        }
      } else if (typeof showToast === 'function') {
        showToast(data?.error || 'Gagal menyimpan file Excel rekapan.', 'error');
      }
      return;
    }
    const blob = await resp.blob();
    const dispo = resp.headers.get('Content-Disposition') || '';
    const match = dispo.match(/filename="?([^";]+)"?/i);
    const filename = match ? match[1] : `Rekap_${mode}_${fromStr || 'awal'}_sd_${toStr || 'akhir'}.xlsx`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    if (typeof showToast === 'function') showToast(`File Excel berhasil diunduh: ${filename}`, 'success');
  } catch (err) {
    console.error('exportActiveRecapToExcel error:', err);
    if (typeof showToast === 'function') showToast('Terjadi kesalahan saat export Excel rekapan.', 'error');
  } finally {
    _isExcelExportBusy = false;
  }
}
