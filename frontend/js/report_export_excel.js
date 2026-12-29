// =========================================================================
// report_export_excel.js — Modul Ekspor Laporan Aktif ke Excel (v71)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function exportActiveReportToExcel() {
  if (activeReportTab === 'finance' && typeof exportPnlToExcel === 'function') {
    const df = document.getElementById('rep-date-from')?.value || '';
    const dt = document.getElementById('rep-date-to')?.value || '';
    if (df && dt) {
      const pFrom = document.getElementById('pnl-date-from');
      const pTo = document.getElementById('pnl-date-to');
      if (pFrom) pFrom.value = df;
      if (pTo) pTo.value = dt;
    }
    return exportPnlToExcel();
  }
  const table = document.getElementById('report-data-table');
  if (!table) {
    if (typeof showToast === 'function') showToast('Tabel laporan tidak ditemukan.', 'error');
    return;
  }
  if (activeReportTab !== 'stock' && activeReportTab !== 'fefo_ed') {
    const dateFrom = document.getElementById('rep-date-from')?.value || '';
    const dateTo = document.getElementById('rep-date-to')?.value || '';
    const yearFilter = document.getElementById('rep-year-filter')?.value || '';
    if (!validateExportDateRange(dateFrom, dateTo, 'Export Excel Laporan', { yearFilter })) {
      return;
    }
  }
  const heading = document.getElementById('report-active-heading')?.textContent || 'Laporan Apotek';
  const headerHtml = buildExcelBrandHeaderHtml(heading);
  const sigHtml = buildExcelSignatureFooterHtml();
  const tableHtml = table.outerHTML.replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, '$3/$2/$1');
  const htmlDoc = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="UTF-8" />${EXCEL_HTML_STYLE}</head><body>${headerHtml}${tableHtml}${sigHtml}</body></html>`;
  const blob = new Blob(['\uFEFF' + htmlDoc], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  saveExportBlob(blob, `laporan-${activeReportTab}-${getTodayISO()}.xls`);
}
