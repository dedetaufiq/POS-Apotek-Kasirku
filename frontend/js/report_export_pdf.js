// =========================================================================
// report_export_pdf.js — Modul Ekspor Laporan Aktif ke PDF (v71)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function exportActiveReportToPdf() {
  const dateFrom = document.getElementById('rep-date-from')?.value || '';
  const dateTo = document.getElementById('rep-date-to')?.value || '';
  const yearFilter = document.getElementById('rep-year-filter')?.value || '';
  if (activeReportTab !== 'stock' && activeReportTab !== 'fefo_ed') {
    if (!validateExportDateRange(dateFrom, dateTo, 'Export PDF Laporan', { yearFilter })) {
      return;
    }
  }
  const q = (document.getElementById('rep-search-filter')?.value || '').toLowerCase().trim();
  const periodText = (dateFrom || dateTo)
    ? `${dateFrom ? formatDateDDMMYYYY(dateFrom) : 'Awal'} s/d ${dateTo ? formatDateDDMMYYYY(dateTo) : 'Sekarang'}`
    : (yearFilter ? `Tahun ${yearFilter}` : 'Semua Periode');

  if (activeReportTab === 'so') {
    const rows = (state.stockOpnames || []).filter(s =>
      isDateInRange(s.date, dateFrom, dateTo) &&
      (!yearFilter || String(s.date || '').startsWith(yearFilter)) &&
      (!q || String(s.medicineName || '').toLowerCase().includes(q) || String(s.sku || '').toLowerCase().includes(q))
    );
    const totSys = rows.reduce((a, r) => a + (Number(r.systemStock) || 0), 0);
    const totPhys = rows.reduce((a, r) => a + (Number(r.physicalStock) || 0), 0);
    const totImp = rows.reduce((a, r) => a + (Number(r.valueImpact) || 0), 0);
    const html = buildStyledPdfDocumentHtml({
      title: 'LAPORAN HASIL STOCK OPNAME',
      subtitle: 'Rekapitulasi penyesuaian stok fisik terhadap stok sistem',
      periodText,
      summaryCards: [
        { label: 'Total Item', value: rows.length.toLocaleString('id-ID') },
        { label: 'Stok Sistem', value: totSys.toLocaleString('id-ID') },
        { label: 'Stok Fisik', value: totPhys.toLocaleString('id-ID') },
        { label: 'Dampak Nilai', value: formatRupiah(totImp), color: '#0f766e' }
      ],
      headers: [
        { label: 'No', align: 'center' },
        { label: 'Tanggal' },
        { label: 'SKU' },
        { label: 'Nama Obat', bold: true },
        { label: 'Sistem', align: 'right' },
        { label: 'Fisik', align: 'right', bold: true },
        { label: 'Selisih', align: 'right', bold: true },
        { label: 'Dampak Nilai', align: 'right', bold: true }
      ],
      rows: rows.map((r, i) => [
        i + 1,
        escapeHtml(formatDateDDMMYYYY(r.date)),
        escapeHtml(r.sku || '-'),
        escapeHtml(r.medicineName || '-'),
        (Number(r.systemStock) || 0).toLocaleString('id-ID'),
        (Number(r.physicalStock) || 0).toLocaleString('id-ID'),
        (Number(r.variance) || 0).toLocaleString('id-ID'),
        formatRupiah(r.valueImpact)
      ])
    });
    openStyledPrintSheet(html, `Laporan_Hasil_SO_${getTodayISO()}`, 'portrait');
    return;
  }

  if (activeReportTab === 'stock') {
    const rows = (state.medicines || []).filter(m =>
      !q || String(m.name || '').toLowerCase().includes(q) || String(m.sku || '').toLowerCase().includes(q) || String(m.category || '').toLowerCase().includes(q)
    );
    const totQty = rows.reduce((s, m) => s + (Number(m.stock) || 0), 0);
    const totBuy = rows.reduce((s, m) => s + ((Number(m.stock) || 0) * (Number(m.buyPrice) || 0)), 0);
    const totSell = rows.reduce((s, m) => s + ((Number(m.stock) || 0) * (Number(m.sellPrice) || 0)), 0);
    const html = buildStyledPdfDocumentHtml({
      title: 'LAPORAN SISA STOK & NILAI PERSEDIAAN',
      subtitle: 'Daftar stok akhir seluruh obat beserta valuasi nilai beli dan jual',
      periodText: `Per Tanggal ${formatDateDDMMYYYY(getTodayISO())}`,
      summaryCards: [
        { label: 'Total Item', value: rows.length.toLocaleString('id-ID') },
        { label: 'Total Unit', value: totQty.toLocaleString('id-ID') },
        { label: 'Nilai Beli', value: formatRupiah(totBuy) },
        { label: 'Nilai Jual', value: formatRupiah(totSell), color: '#0f766e' }
      ],
      headers: [
        { label: 'No', align: 'center' },
        { label: 'SKU' },
        { label: 'Nama Obat', bold: true },
        { label: 'Golongan' },
        { label: 'Stok', align: 'right', bold: true },
        { label: 'Nilai Beli', align: 'right' },
        { label: 'Nilai Jual', align: 'right', bold: true }
      ],
      rows: rows.map((m, i) => {
        const st = Number(m.stock) || 0;
        return [
          i + 1,
          escapeHtml(m.sku || '-'),
          escapeHtml(m.name || '-'),
          escapeHtml(m.category || '-'),
          st.toLocaleString('id-ID'),
          formatRupiah(st * (Number(m.buyPrice) || 0)),
          formatRupiah(st * (Number(m.sellPrice) || 0))
        ];
      })
    });
    openStyledPrintSheet(html, `Laporan_Sisa_Stok_${getTodayISO()}`, 'portrait');
    return;
  }

  const _isVoidPdf = (st) => { const s = String(st || '').trim().toLowerCase(); return s === 'batal' || s === 'void' || s === 'dibatalkan' || s === 'cancelled' || s === 'canceled'; };
  if (activeReportTab === 'finance') {
    const filteredTx = (state.transactions || []).filter(t =>
      t && !_isVoidPdf(t.status) &&
      isDateInRange(t.date, dateFrom, dateTo) &&
      (!yearFilter || String(t.date || '').startsWith(yearFilter)) &&
      (!q || String(t.customer || '').toLowerCase().includes(q) || String(t.id || '').toLowerCase().includes(q))
    );
    const filteredExp = (state.expenses || []).filter(e =>
      isDateInRange(e.date, dateFrom, dateTo) &&
      (!yearFilter || String(e.date || '').startsWith(yearFilter)) &&
      (!q || String(e.title || '').toLowerCase().includes(q) || String(e.category || '').toLowerCase().includes(q))
    );
    const map = new Map();
    filteredTx.forEach(t => {
      const d = String(t.date || '').slice(0, 10);
      if (!d) return;
      if (!map.has(d)) map.set(d, { date: d, omset: 0, hpp: 0, expense: 0 });
      const g = map.get(d);
      g.omset += Number(t.total) || 0;
      g.hpp += Number(t.hppTotal) || 0;
    });
    (state.returns || []).forEach(ret => {
      if (!ret || _isVoidPdf(ret.status) || (ret.type || 'Retur Penjualan') !== 'Retur Penjualan') return;
      const d = String(ret.date || '').slice(0, 10);
      if (!d || !isDateInRange(d, dateFrom, dateTo)) return;
      if (yearFilter && !d.startsWith(yearFilter)) return;
      if (q && !String(ret.medicineName || '').toLowerCase().includes(q) && !String(ret.refNo || '').toLowerCase().includes(q) && !String(ret.id || '').toLowerCase().includes(q)) return;
      if (!map.has(d)) map.set(d, { date: d, omset: 0, hpp: 0, expense: 0 });
      const g = map.get(d);
      g.omset = Math.max(0, g.omset - (Number(ret.value) || 0));
      g.hpp = Math.max(0, g.hpp - getSalesReturnHpp(ret));
    });
    filteredExp.forEach(e => {
      const d = String(e.date || '');
      if (!d) return;
      if (!map.has(d)) map.set(d, { date: d, omset: 0, hpp: 0, expense: 0 });
      const g = map.get(d);
      g.expense += Number(e.amount) || 0;
    });
    const groups = [...map.values()].sort((a, b) => b.date.localeCompare(a.date));
    const totOmset = groups.reduce((s, g) => s + g.omset, 0);
    const totHpp = groups.reduce((s, g) => s + g.hpp, 0);
    const totGross = totOmset - totHpp;
    const totExp = groups.reduce((s, g) => s + g.expense, 0);
    const totNet = totGross - totExp;

    const html = buildStyledPdfDocumentHtml({
      title: 'LAPORAN KEUANGAN APOTEK (LABA RUGI)',
      subtitle: 'Rekapitulasi omset, HPP, laba kotor, biaya operasional, dan laba bersih',
      periodText,
      summaryCards: [
        { label: 'Omset', value: formatRupiah(totOmset), color: '#0f766e' },
        { label: 'Laba Kotor', value: formatRupiah(totGross), color: '#0284c7' },
        { label: 'Biaya Ops', value: formatRupiah(totExp), color: '#dc2626' },
        { label: 'Laba Bersih', value: formatRupiah(totNet), color: '#059669' }
      ],
      headers: [
        { label: 'No', align: 'center' },
        { label: 'Tanggal', bold: true },
        { label: 'Omset', align: 'right' },
        { label: 'HPP', align: 'right' },
        { label: 'Laba Kotor', align: 'right', bold: true },
        { label: 'Biaya Ops', align: 'right' },
        { label: 'Laba Bersih', align: 'right', bold: true }
      ],
      rows: groups.map((g, i) => {
        const gr = g.omset - g.hpp;
        const nt = gr - g.expense;
        return [
          i + 1,
          escapeHtml(formatDateDDMMYYYY(g.date)),
          formatRupiah(g.omset),
          formatRupiah(g.hpp),
          formatRupiah(gr),
          formatRupiah(g.expense),
          formatRupiah(nt)
        ];
      })
    });
    openStyledPrintSheet(html, `Laporan_Keuangan_${getTodayISO()}`, 'landscape');
    return;
  }

  if (activeReportTab === 'fefo_ed') {
    const rows = (typeof expandMedicineFefoBatchRows === 'function' ? expandMedicineFefoBatchRows(state.medicines) : (state.medicines || []))
      .filter(m => !q || String(m.name || '').toLowerCase().includes(q) || String(m.sku || '').toLowerCase().includes(q) || String(m.batch || '').toLowerCase().includes(q))
      .sort((a, b) => String(a.expiryDate || '9999-12-31').localeCompare(String(b.expiryDate || '9999-12-31')));
    const nowMs = Date.now();
    const expCount = rows.filter(m => m.expiryDate && new Date(m.expiryDate + 'T23:59:59').getTime() < nowMs).length;
    const nearCount = rows.filter(m => {
      if (!m.expiryDate) return false;
      const d = (new Date(m.expiryDate + 'T23:59:59').getTime() - nowMs) / 86400000;
      return d >= 0 && d <= 90;
    }).length;
    const totHppVal = rows.reduce((s, m) => s + ((Number(m.stock) || 0) * (Number(m.buyPrice) || 0)), 0);
    const html = buildStyledPdfDocumentHtml({
      title: 'LAPORAN BATCH & KEDALUWARSA (FEFO)',
      subtitle: 'Pemantauan nomor batch dan tanggal kedaluwarsa obat berdasarkan urutan FEFO',
      periodText: `Per Tanggal ${formatDateDDMMYYYY(getTodayISO())}`,
      summaryCards: [
        { label: 'Total Batch/Item', value: rows.length.toLocaleString('id-ID') },
        { label: 'Dekat ED (<=90 hr)', value: nearCount.toLocaleString('id-ID'), color: '#d97706' },
        { label: 'Sudah ED', value: expCount.toLocaleString('id-ID'), color: '#dc2626' },
        { label: 'Nilai Stok (HPP)', value: formatRupiah(totHppVal), color: '#0f766e' }
      ],
      headers: [
        { label: 'No', align: 'center' },
        { label: 'SKU' },
        { label: 'Nama Obat', bold: true },
        { label: 'No. Batch' },
        { label: 'Tgl ED' },
        { label: 'Status' },
        { label: 'Stok', align: 'right', bold: true },
        { label: 'Nilai HPP', align: 'right' }
      ],
      rows: rows.map((m, i) => {
        const st = Number(m.stock) || 0;
        const edRaw = String(m.expiryDate || '');
        let statusTxt = 'Aman';
        if (edRaw) {
          const diffD = Math.ceil((new Date(edRaw + 'T23:59:59').getTime() - nowMs) / 86400000);
          if (diffD < 0) statusTxt = 'Kedaluwarsa';
          else if (diffD <= 90) statusTxt = `Prioritas (${diffD} hr)`;
        }
        return [
          i + 1,
          escapeHtml(m.sku || '-'),
          escapeHtml(m.name || '-'),
          escapeHtml(m.batch || '-'),
          escapeHtml(edRaw ? formatDateDDMMYYYY(edRaw) : '-'),
          escapeHtml(statusTxt),
          st.toLocaleString('id-ID'),
          formatRupiah(st * (Number(m.buyPrice) || 0))
        ];
      })
    });
    openStyledPrintSheet(html, `Laporan_Batch_ED_${getTodayISO()}`, 'landscape');
    return;
  }

  if (activeReportTab === 'receiving_pbf') {
    const rows = (state.receivings || []).filter(r =>
      isDateInRange(r.date, dateFrom, dateTo) &&
      (!yearFilter || String(r.date || '').startsWith(yearFilter)) &&
      (!q || String(r.supplier || r.supplierName || '').toLowerCase().includes(q) || String(r.invoiceNo || r.id || '').toLowerCase().includes(q))
    );
    const retSum = getPurchaseReturnsSummary(r =>
      isDateInRange(r.date, dateFrom, dateTo) &&
      (!yearFilter || String(r.date || '').startsWith(yearFilter)) &&
      (!q || String(r.medicineName || '').toLowerCase().includes(q) || String(r.refNo || '').toLowerCase().includes(q) || String(r.reason || '').toLowerCase().includes(q) || String(r.id || '').toLowerCase().includes(q))
    );
    const getRcvVal = (r) => Number(r.totalPurchaseValue !== undefined && r.totalPurchaseValue !== null ? r.totalPurchaseValue : (r.totalAmount || 0)) || 0;
    const totGross = rows.reduce((s, r) => s + getRcvVal(r), 0);
    const totNet = Math.max(0, totGross - retSum.totalValue);
    const totItems = rows.reduce((s, r) => s + ((r.items || []).length), 0);
    const html = buildStyledPdfDocumentHtml({
      title: 'LAPORAN PENERIMAAN & PEMBELIAN PBF',
      subtitle: 'Rekapitulasi faktur penerimaan barang dari distributor / PBF (sudah diperhitungkan Retur Pembelian)',
      periodText,
      summaryCards: [
        { label: 'Faktur Terima', value: rows.length.toLocaleString('id-ID') },
        { label: 'Pembelian Kotor', value: formatRupiah(totGross) },
        { label: 'Retur Pembelian', value: retSum.totalValue > 0 ? `-${formatRupiah(retSum.totalValue)}` : formatRupiah(0), color: retSum.totalValue > 0 ? '#dc2626' : '#334155' },
        { label: 'Pembelian Bersih', value: formatRupiah(totNet), color: '#0f766e' }
      ],
      footerNote: `Baris item faktur: ${totItems.toLocaleString('id-ID')} • Catatan Retur Pembelian: ${retSum.count.toLocaleString('id-ID')} (${formatRupiah(retSum.totalValue)}).`, 
      headers: [
        { label: 'No', align: 'center' },
        { label: 'Tanggal' },
        { label: 'No. Faktur', bold: true },
        { label: 'Distributor / PBF', bold: true },
        { label: 'Item', align: 'right' },
        { label: 'Total Pembelian', align: 'right', bold: true }
      ],
      rows: rows.map((r, i) => [
        i + 1,
        escapeHtml(formatDateDDMMYYYY(r.date)),
        escapeHtml(r.invoiceNo || r.id || '-'),
        escapeHtml(r.supplier || r.supplierName || '-'),
        ((r.items || []).length).toLocaleString('id-ID'),
        formatRupiah(getRcvVal(r))
      ])
    });
    openStyledPrintSheet(html, `Laporan_Pembelian_PBF_${getTodayISO()}`, 'portrait');
    return;
  }

  if (activeReportTab === 'returns_rep') {
    const rows = (state.returns || []).filter(r =>
      r && !_isVoidPdf(r.status) &&
      isDateInRange(r.date, dateFrom, dateTo) &&
      (!yearFilter || String(r.date || '').startsWith(yearFilter)) &&
      (!q || String(r.medicineName || '').toLowerCase().includes(q) || String(r.reason || '').toLowerCase().includes(q))
    );
    const totQty = rows.reduce((s, r) => s + (Number(r.qty) || 0), 0);
    const totVal = rows.reduce((s, r) => s + (Number(r.totalValue ?? r.value) || 0), 0);
    const html = buildStyledPdfDocumentHtml({
      title: 'LAPORAN RETUR OBAT',
      subtitle: 'Rekapitulasi retur penjualan dan retur pembelian obat',
      periodText,
      summaryCards: [
        { label: 'Catatan Retur', value: rows.length.toLocaleString('id-ID') },
        { label: 'Total Qty', value: totQty.toLocaleString('id-ID') },
        { label: 'Nilai Retur', value: formatRupiah(totVal), color: '#dc2626' }
      ],
      headers: [
        { label: 'No', align: 'center' },
        { label: 'Tanggal' },
        { label: 'Jenis' },
        { label: 'Nama Obat', bold: true },
        { label: 'Qty', align: 'right', bold: true },
        { label: 'Nilai', align: 'right', bold: true },
        { label: 'Alasan' }
      ],
      rows: rows.map((r, i) => [
        i + 1,
        escapeHtml(formatDateDDMMYYYY(r.date)),
        escapeHtml(r.type || '-'),
        escapeHtml(r.medicineName || '-'),
        (Number(r.qty) || 0).toLocaleString('id-ID'),
        formatRupiah(r.totalValue ?? r.value ?? 0),
        escapeHtml(r.reason || '-')
      ])
    });
    openStyledPrintSheet(html, `Laporan_Retur_Obat_${getTodayISO()}`, 'landscape');
    return;
  }

  if (activeReportTab === 'prescriptions_rep') {
    const rxRows = (state.transactions || []).filter(t =>
      t.prescription && t.prescription.isPrescription &&
      isDateInRange(t.date, dateFrom, dateTo) &&
      (!yearFilter || String(t.date || '').startsWith(yearFilter)) &&
      (!q || String(t.customer || '').toLowerCase().includes(q) || String(t.prescription.rxNo || '').toLowerCase().includes(q) || String(t.prescription.doctor || t.prescription.doctorName || '').toLowerCase().includes(q))
    );
    const totOmsetRx = rxRows.reduce((s, t) => s + (Number(t.total) || 0), 0);
    const totJasaRx = rxRows.reduce((s, t) => s + (Number(t.rxFee ?? t.prescription?.rxFee) || 0), 0);
    const html = buildStyledPdfDocumentHtml({
      title: 'LAPORAN PELAYANAN RESEP & RACIKAN',
      subtitle: 'Rekapitulasi transaksi resep dokter, pasien, tuslah/embalase, dan total nilai',
      periodText,
      summaryCards: [
        { label: 'Jumlah Resep', value: rxRows.length.toLocaleString('id-ID') },
        { label: 'Jasa / Tuslah', value: formatRupiah(totJasaRx), color: '#0f766e' },
        { label: 'Total Nilai Resep', value: formatRupiah(totOmsetRx), color: '#059669' },
        { label: 'Rata-rata / Resep', value: formatRupiah(rxRows.length ? totOmsetRx / rxRows.length : 0) }
      ],
      headers: [
        { label: 'No', align: 'center' },
        { label: 'Tanggal' },
        { label: 'No. Resep', bold: true },
        { label: 'Pasien', bold: true },
        { label: 'Dokter' },
        { label: 'Jasa', align: 'right' },
        { label: 'Total', align: 'right', bold: true }
      ],
      rows: rxRows.map((t, i) => [
        i + 1,
        escapeHtml(formatTxDateTime(t)),
        escapeHtml(t.prescription?.rxNo || t.id || '-'),
        escapeHtml(t.prescription?.patientName || t.customer || '-'),
        escapeHtml(t.prescription?.doctor || t.prescription?.doctorName || '-'),
        formatRupiah(t.rxFee ?? t.prescription?.rxFee ?? 0),
        formatRupiah(t.total || 0)
      ])
    });
    openStyledPrintSheet(html, `Laporan_Resep_Racikan_${getTodayISO()}`, 'landscape');
    return;
  }

  const filteredTx = (state.transactions || []).filter(t =>
    t && !_isVoidPdf(t.status) &&
    isDateInRange(t.date, dateFrom, dateTo) &&
    (!yearFilter || String(t.date || '').startsWith(yearFilter)) &&
    (!q || String(t.customer || '').toLowerCase().includes(q) || String(t.id || '').toLowerCase().includes(q))
  );
  const groupKeyFn = activeReportTab === 'daily'
    ? (d) => String(d || '').slice(0, 10)
    : activeReportTab === 'monthly'
      ? (d) => String(d || '').slice(0, 7)
      : (d) => String(d || '').slice(0, 4);
  const map = new Map();
  filteredTx.forEach(t => {
    const key = groupKeyFn(t.date);
    if (!key) return;
    if (!map.has(key)) map.set(key, { period: key, txCount: 0, omset: 0, hpp: 0 });
    const g = map.get(key);
    g.txCount += 1;
    g.omset += Number(t.total) || 0;
    g.hpp += Number(t.hppTotal) || 0;
  });
  (state.returns || []).forEach(ret => {
    if (!ret || _isVoidPdf(ret.status) || (ret.type || 'Retur Penjualan') !== 'Retur Penjualan') return;
    if (!isDateInRange(ret.date, dateFrom, dateTo)) return;
    if (yearFilter && !String(ret.date || '').startsWith(yearFilter)) return;
    if (q && !String(ret.medicineName || '').toLowerCase().includes(q) && !String(ret.refNo || '').toLowerCase().includes(q) && !String(ret.id || '').toLowerCase().includes(q)) return;
    const key = groupKeyFn(ret.date);
    if (!key) return;
    if (!map.has(key)) map.set(key, { period: key, txCount: 0, omset: 0, hpp: 0 });
    const g = map.get(key);
    g.omset = Math.max(0, g.omset - (Number(ret.value) || 0));
    g.hpp = Math.max(0, g.hpp - getSalesReturnHpp(ret));
  });
  const groups = [...map.values()].sort((a, b) => b.period.localeCompare(a.period));
  const totTx = groups.reduce((s, g) => s + g.txCount, 0);
  const totOmset = groups.reduce((s, g) => s + g.omset, 0);
  const totHpp = groups.reduce((s, g) => s + g.hpp, 0);
  const totProfit = totOmset - totHpp;
  const modeTitle = activeReportTab === 'daily' ? 'OMSET HARIAN' : activeReportTab === 'monthly' ? 'OMSET BULANAN' : 'OMSET TAHUNAN';

  const html = buildStyledPdfDocumentHtml({
    title: `LAPORAN ${modeTitle}`,
    subtitle: `Rekapitulasi transaksi, omset, HPP, dan laba (${modeTitle.toLowerCase()})`,
    periodText,
    summaryCards: [
      { label: 'Jumlah Periode', value: groups.length.toLocaleString('id-ID') },
      { label: 'Total Transaksi', value: totTx.toLocaleString('id-ID') },
      { label: 'Total Omset', value: formatRupiah(totOmset), color: '#0f766e' },
      { label: 'Total Laba', value: formatRupiah(totProfit), color: '#059669' }
    ],
    headers: [
      { label: 'No', align: 'center' },
      { label: 'Periode', bold: true },
      { label: 'Transaksi', align: 'right' },
      { label: 'Omset', align: 'right', bold: true },
      { label: 'HPP', align: 'right' },
      { label: 'Laba', align: 'right', bold: true }
    ],
    rows: groups.map((g, i) => [
      i + 1,
      escapeHtml(formatDateDDMMYYYY(g.period)),
      g.txCount.toLocaleString('id-ID'),
      formatRupiah(g.omset),
      formatRupiah(g.hpp),
      formatRupiah(g.omset - g.hpp)
    ])
  });
  openStyledPrintSheet(html, `Laporan_${modeTitle}_${getTodayISO()}`, 'portrait');
}
