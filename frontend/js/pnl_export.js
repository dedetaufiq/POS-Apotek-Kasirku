// =========================================================================
// pnl_export.js — Modul Ekspor Laba Rugi Excel & PDF (v78)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

async function exportPnlToExcel() {
  const fromStr = document.getElementById('pnl-date-from')?.value || document.getElementById('rep-date-from')?.value || (getTodayISO().slice(0, 7) + '-01');
  const toStr = document.getElementById('pnl-date-to')?.value || document.getElementById('rep-date-to')?.value || getTodayISO();
  const groupMode = document.getElementById('rep-finance-group-select')?.value || document.getElementById('pnl-group-select')?.value || 'daily';
  if (typeof showToast === 'function') showToast('Menyiapkan file Excel Laba Rugi (.xlsx)...', 'info');
  try {
    const resp = await fetch('/api/export-pnl-excel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: fromStr,
        to: toStr,
        group: groupMode,
        pphFinalPct: getPphFinalPct(),
        includeSoVariance: isPnlIncludeSoVariance()
      })
    });
    const ct = String(resp.headers.get('Content-Type') || '').toLowerCase();
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}));
      if (typeof showToast === 'function') showToast(err.error || 'Gagal membuat Excel Laba Rugi.', 'error');
      return;
    }
    if (ct.includes('application/json')) {
      const d = await resp.json().catch(() => ({}));
      if (d.cancelled) {
        if (typeof showToast === 'function') showToast('Export Excel dibatalkan.', 'info');
      } else if (d.savedPath) {
        if (typeof showToast === 'function') showToast(`Excel Laba Rugi tersimpan di: ${d.savedPath}`, 'success');
      } else {
        if (typeof showToast === 'function') showToast(`Excel Laba Rugi tersimpan: ${d.filename || 'Laporan_Laba_Rugi.xlsx'}`, 'success');
      }
      return;
    }
    const blob = await resp.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Laporan_Laba_Rugi_${fromStr}_sd_${toStr}.xlsx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    if (typeof showToast === 'function') showToast('File Excel Laba Rugi berhasil diunduh.', 'success');
  } catch (err) {
    console.error('exportPnlToExcel error:', err);
    if (typeof showToast === 'function') showToast('Gagal export Excel Laba Rugi.', 'error');
  }
}

function exportPnlToPdf() {
  const fromStr = document.getElementById('rep-date-from')?.value || document.getElementById('pnl-date-from')?.value || (getTodayISO().slice(0, 7) + '-01');
  const toStr = document.getElementById('rep-date-to')?.value || document.getElementById('pnl-date-to')?.value || getTodayISO();
  const groupMode = document.getElementById('rep-finance-group-select')?.value || document.getElementById('pnl-group-select')?.value || 'daily';
  const data = computeProfitLossData({ dateFrom: fromStr, dateTo: toStr, groupMode });
  const pphLbl = String(data.pphPct).replace('.', ',') + '%';
  const periodText = `${formatDateDDMMYYYY(fromStr)} s/d ${formatDateDDMMYYYY(toStr)}`;
  const html = buildStyledPdfDocumentHtml({
    title: 'LAPORAN LABA RUGI (PROFIT & LOSS)',
    subtitle: `PPh Final: ${pphLbl} • Kerugian BAP: ${formatRupiah(data.totRugiBap || 0)} • Selisih Stock Opname: ${data.includeSo ? 'Aktif (Memotong/Menambah Laba)' : 'Catatan Saja'}`,
    periodText,
    summaryCards: [
      { label: 'Omset Bersih', value: formatRupiah(data.totNetSales), color: '#0f766e' },
      { label: 'Laba Kotor', value: formatRupiah(data.totGrossProfit), color: '#0284c7' },
      { label: `Ops + BAP + PPh (${pphLbl})`, value: formatRupiah(data.totExpenses + (data.totRugiBap || 0) + data.totPphFinal), color: '#dc2626' },
      { label: 'Laba Bersih', value: formatRupiah(data.totNetProfit), color: data.totNetProfit >= 0 ? '#059669' : '#dc2626' }
    ],
    headers: [
      { label: 'Periode', align: 'center', bold: true },
      { label: 'Omset Bersih', align: 'right' },
      { label: 'HPP Bersih', align: 'right' },
      { label: 'Laba Kotor', align: 'right' },
      { label: 'Beban Ops & BAP', align: 'right' },
      { label: `PPh (${pphLbl})`, align: 'right' },
      { label: 'Selisih SO', align: 'right' },
      { label: 'Laba Bersih', align: 'right', bold: true }
    ],
    rows: data.rows.map(r => [
      escapeHtml(formatDateDDMMYYYY(r.period)),
      formatRupiah(r.netSales),
      formatRupiah(r.netHpp),
      formatRupiah(r.grossProfit),
      formatRupiah(r.expenses + (r.rugiBap || 0)),
      formatRupiah(r.pphFinal),
      formatRupiah(r.soVar),
      formatRupiah(r.netProfit)
    ])
  });
  openStyledPrintSheet(html, `Laporan_Laba_Rugi_${getTodayISO()}`, 'landscape');
}
