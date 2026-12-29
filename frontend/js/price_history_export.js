// =========================================================================
// price_history_export.js — Modul Ekspor Riwayat Harga (v214)
// =========================================================================

function exportPriceHistoryToExcel() {
  const df = String(document.getElementById('ph-date-from')?.value || '').trim().slice(0, 10);
  const dt = String(document.getElementById('ph-date-to')?.value || '').trim().slice(0, 10);
  if ((df || dt) && typeof validateExportDateRange === 'function' && !validateExportDateRange(df, dt, 'Export Excel Riwayat Harga')) {
    return;
  }
  const allRows = getFilteredPriceHistory();
  if (!allRows.length) {
    showToast('Tidak ada data riwayat perubahan harga untuk diekspor.', 'error');
    return;
  }
  const cutoffDate = typeof getDaysFromNowISO === 'function' ? getDaysFromNowISO(-MAX_EXPORT_RANGE_DAYS) : (() => { const d = new Date(Date.now() - (MAX_EXPORT_RANGE_DAYS * 86400000)); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); })();
  const rows = (df || dt) ? allRows : allRows.filter(h => String(h.date || h.timestamp || '').slice(0, 10) >= cutoffDate);
  if (rows.length < allRows.length) {
    showExportRangeWarning(
      `Data riwayat perubahan harga melebihi rentang 1 tahun (${allRows.length.toLocaleString('id-ID')} baris). Hanya ${rows.length.toLocaleString('id-ID')} data dalam 1 tahun terakhir yang diekspor.`
    );
    if (!rows.length) return;
  }
  const fmtDt = (h) => typeof formatPriceHistoryDateTime === 'function' ? formatPriceHistoryDateTime(h.timestamp, h.date) : formatDateDDMMYYYY(h.timestamp || h.date);
  const upCount = rows.filter(r => (Number(r.diff) || 0) > 0).length;
  const downCount = rows.filter(r => (Number(r.diff) || 0) < 0).length;
  const periodStr = (df || dt)
    ? `${df ? formatDateDDMMYYYY(df) : 'Awal'} s/d ${dt ? formatDateDDMMYYYY(dt) : 'Sekarang'}`
    : `Per Tanggal ${formatDateDDMMYYYY(getTodayISO())}`;

  const trHtml = rows.map((h, i) => `
    <tr>
      <td class="text-center">${i + 1}</td>
      <td class="text-center">${escapeHtml(fmtDt(h))}</td>
      <td class="text-center">${escapeHtml(h.sku || '-')}</td>
      <td class="text-left col-med-name">${escapeHtml(h.medicineName || '-')}</td>
      <td class="text-right">${Math.round(Number(h.oldBuyPrice) || 0)}</td>
      <td class="text-right">${Math.round(Number(h.newBuyPrice) || 0)}</td>
      <td class="text-right">${Math.round(Number(h.oldSellPrice) || 0)}</td>
      <td class="text-right">${Math.round(Number(h.newSellPrice) || 0)}</td>
      <td class="text-right">${Math.round(Number(h.diff) || 0)}</td>
      <td class="text-center">${escapeHtml(h.source || '-')}</td>
      <td class="text-center">${escapeHtml(h.staff || h.staffName || '-')}</td>
    </tr>
  `).join('');
  const headerHtml = buildExcelBrandHeaderHtml('Riwayat Perubahan Harga Jual Obat');
  const metaHtml = `<p style="font-family:Arial,sans-serif;font-size:11px;margin:0 0 8px 0;color:#334155;">Periode: <b>${escapeHtml(periodStr)}</b> | Total: <b>${rows.length.toLocaleString('id-ID')}</b> | Harga Naik: <b>${upCount.toLocaleString('id-ID')}</b> | Harga Turun: <b>${downCount.toLocaleString('id-ID')}</b> | PPN Aktif: <b>${getActivePpnPct()}%</b></p>`;
  const sigHtml = buildExcelSignatureFooterHtml();
  const htmlDoc = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="UTF-8" />${EXCEL_HTML_STYLE}</head><body>${headerHtml}${metaHtml}<table border="1"><thead><tr><th class="text-center">No</th><th class="text-center">Waktu</th><th class="text-center">SKU</th><th class="text-left col-med-name">Nama Obat</th><th class="text-right">Harga Beli Lama</th><th class="text-right">Harga Beli Baru</th><th class="text-right">Harga Jual Lama</th><th class="text-right">Harga Jual Baru</th><th class="text-right">Selisih</th><th class="text-center">Sumber</th><th class="text-center">Petugas</th></tr></thead><tbody>${trHtml}</tbody></table>${sigHtml}</body></html>`;
  const blob = new Blob(['\uFEFF' + htmlDoc], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  saveExportBlob(blob, `riwayat-harga-jual-${getTodayISO()}.xls`);
}

function exportPriceHistoryToPdf() {
  const df = String(document.getElementById('ph-date-from')?.value || '').trim().slice(0, 10);
  const dt = String(document.getElementById('ph-date-to')?.value || '').trim().slice(0, 10);
  if ((df || dt) && typeof validateExportDateRange === 'function' && !validateExportDateRange(df, dt, 'Export PDF Riwayat Harga')) {
    return;
  }
  const allRows = getFilteredPriceHistory();
  if (!allRows.length) {
    showToast('Tidak ada data riwayat perubahan harga untuk dicetak.', 'error');
    return;
  }
  const cutoffDate = typeof getDaysFromNowISO === 'function' ? getDaysFromNowISO(-MAX_EXPORT_RANGE_DAYS) : (() => { const d = new Date(Date.now() - (MAX_EXPORT_RANGE_DAYS * 86400000)); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); })();
  const rows = (df || dt) ? allRows : allRows.filter(h => String(h.date || h.timestamp || '').slice(0, 10) >= cutoffDate);
  if (rows.length < allRows.length) {
    showExportRangeWarning(
      `Data riwayat perubahan harga melebihi rentang 1 tahun (${allRows.length.toLocaleString('id-ID')} baris). Hanya ${rows.length.toLocaleString('id-ID')} data dalam 1 tahun terakhir yang dicetak.`
    );
    if (!rows.length) return;
  }
  const fmtDt = (h) => typeof formatPriceHistoryDateTime === 'function' ? formatPriceHistoryDateTime(h.timestamp, h.date) : formatDateDDMMYYYY(h.timestamp || h.date);
  const upCount = rows.filter(r => (Number(r.diff) || 0) > 0).length;
  const downCount = rows.filter(r => (Number(r.diff) || 0) < 0).length;
  const periodStr = (df || dt)
    ? `${df ? formatDateDDMMYYYY(df) : 'Awal'} s/d ${dt ? formatDateDDMMYYYY(dt) : 'Sekarang'}`
    : `Per Tanggal ${formatDateDDMMYYYY(getTodayISO())}`;

  const html = buildStyledPdfDocumentHtml({
    title: 'RIWAYAT PERUBAHAN HARGA JUAL OBAT',
    subtitle: `Tarif PPN Aktif: ${getActivePpnPct()}% • Rumus: (Harga Beli + PPN %) + Markup %`,
    periodText: periodStr,
    summaryCards: [
      { label: 'Total Perubahan', value: rows.length.toLocaleString('id-ID') },
      { label: 'Harga Naik', value: upCount.toLocaleString('id-ID'), color: '#059669' },
      { label: 'Harga Turun', value: downCount.toLocaleString('id-ID'), color: '#e11d48' },
      { label: 'Tarif PPN', value: `${getActivePpnPct()}%` }
    ],
    headers: [
      { label: 'No', align: 'center' },
      { label: 'Waktu' },
      { label: 'SKU' },
      { label: 'Nama Obat', bold: true },
      { label: 'Beli Lama → Baru', align: 'right' },
      { label: 'Jual Lama', align: 'right' },
      { label: 'Jual Baru', align: 'right', bold: true },
      { label: 'Selisih', align: 'right', bold: true },
      { label: 'Sumber' },
      { label: 'Petugas' }
    ],
    rows: rows.map((h, i) => {
      const d = Number(h.diff) || 0;
      return [
        i + 1,
        escapeHtml(fmtDt(h)),
        escapeHtml(h.sku || '-'),
        escapeHtml(h.medicineName || '-'),
        `${formatRupiah(h.oldBuyPrice)} → ${formatRupiah(h.newBuyPrice)}`,
        formatRupiah(h.oldSellPrice),
        formatRupiah(h.newSellPrice),
        `${d > 0 ? '+' : ''}${formatRupiah(d)}`,
        escapeHtml(h.source || '-'),
        escapeHtml(h.staff || h.staffName || '-')
      ];
    })
  });
  openStyledPrintSheet(html, `Riwayat_Harga_Jual_${getTodayISO()}`, 'landscape');
}
