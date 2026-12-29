// =========================================================================
// expenses_crud.js — Modul CRUD, Filter & Export Pengeluaran Operasional (v219)
// =========================================================================

function resetExpenseFilter() {
  ['exp-filter-from', 'exp-filter-to', 'exp-filter-from-display', 'exp-filter-to-display', 'exp-filter-category', 'exp-filter-search'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  renderExpensesView();
}

function resetExpenseForm() {
  const idEl = document.getElementById('exp-edit-id');
  const titleEl = document.getElementById('exp-form-title');
  const dateEl = document.getElementById('exp-date-input');
  const catEl = document.getElementById('exp-category-input');
  const descEl = document.getElementById('exp-title-input');
  const amtEl = document.getElementById('exp-amount-input');
  const noteEl = document.getElementById('exp-notes-input');
  if (idEl) idEl.value = '';
  if (titleEl) titleEl.textContent = 'Catat Biaya Operasional';
  if (dateEl) dateEl.value = getTodayISO();
  if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('exp-date-input');
  if (catEl && catEl.options.length) catEl.selectedIndex = 0;
  if (descEl) descEl.value = '';
  if (amtEl) amtEl.value = '';
  if (noteEl) noteEl.value = '';
}

function openEditExpense(expId) {
  const item = (state.expenses || []).find(e => String(e.id) === String(expId));
  if (!item) return;
  if (typeof switchView === 'function') switchView('expenses');
  document.getElementById('exp-edit-id').value = item.id;
  document.getElementById('exp-form-title').textContent = 'Edit Biaya Operasional';
  const isoDate = String(item.date || getTodayISO()).slice(0, 10);
  document.getElementById('exp-date-input').value = isoDate;
  const dispEl = document.getElementById('exp-date-input-display');
  if (dispEl) dispEl.value = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(isoDate) : isoDate;
  const catEl = document.getElementById('exp-category-input');
  const catVal = String(item.category || 'Lain-lain').trim() || 'Lain-lain';
  if (catEl) {
    if (!Array.from(catEl.options).some(o => o.value === catVal)) {
      const opt = document.createElement('option');
      opt.value = catVal;
      opt.textContent = catVal;
      catEl.appendChild(opt);
    }
    catEl.value = catVal;
  }
  document.getElementById('exp-title-input').value = item.title || '';
  document.getElementById('exp-amount-input').value = String(Number(item.amount) || 0);
  document.getElementById('exp-notes-input').value = item.notes || '';
  document.getElementById('exp-title-input')?.focus();
}

let _expDeleteInFlight = false;
async function deleteExpenseRecord(expId) {
  if (_expDeleteInFlight) return;
  if (!Array.isArray(state.expenses)) state.expenses = [];
  const idKey = String(expId || '').trim();
  const idx = state.expenses.findIndex(e => String(e.id) === idKey);
  if (idx === -1) return;
  _expDeleteInFlight = true;
  try {
    state.expenses.splice(idx, 1);
    const curEditId = String(document.getElementById('exp-edit-id')?.value || '').trim();
    if (curEditId && curEditId === idKey) resetExpenseForm();
    if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();
    renderExpensesView();
    renderDashboard();
    try { await saveState(); } catch (_) {}
    if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
    if (typeof window.loadShiftsView === 'function') window.loadShiftsView();
    showToast('Biaya operasional dihapus.');
  } finally {
    _expDeleteInFlight = false;
  }
}

let _expSaveInFlight = false;
async function saveExpenseForm(event) {
  if (event) event.preventDefault();
  if (_expSaveInFlight) return;
  _expSaveInFlight = true;
  try {
    if (!Array.isArray(state.expenses)) state.expenses = [];

    const editId = String(document.getElementById('exp-edit-id')?.value || '').trim();
    const dispDateTxt = String(document.getElementById('exp-date-input-display')?.value || '').trim();
    const dateEl = document.getElementById('exp-date-input');
    let date = '';
    if (dispDateTxt) {
      const parsedFromDisp = typeof ddmmyyyyToISO === 'function' ? (ddmmyyyyToISO(dispDateTxt) || '') : '';
      if (!parsedFromDisp) {
        showToast('Format Tanggal tidak valid. Gunakan dd/mm/yyyy.', 'error');
        document.getElementById('exp-date-input-display')?.focus();
        return;
      }
      if (dateEl) dateEl.value = parsedFromDisp;
      date = parsedFromDisp;
    } else {
      date = String(dateEl?.value || '').trim().slice(0, 10) || getTodayISO();
    }

    const category = (document.getElementById('exp-category-input')?.value || 'Lain-lain').trim();
    const title = (document.getElementById('exp-title-input')?.value || '').trim();
    const amount = Math.round(Math.max(0, Number(document.getElementById('exp-amount-input')?.value) || 0));
    const notes = (document.getElementById('exp-notes-input')?.value || '').trim();

    if (!title) {
      showToast('Isi uraian biaya operasional.', 'error');
      return;
    }
    if (amount <= 0) {
      showToast('Nominal biaya harus lebih dari 0.', 'error');
      return;
    }

    const _nowLocalTs = () => {
      const _d = new Date();
      const _p = (n) => String(n).padStart(2, '0');
      return `${_d.getFullYear()}-${_p(_d.getMonth() + 1)}-${_p(_d.getDate())} ${_p(_d.getHours())}:${_p(_d.getMinutes())}:${_p(_d.getSeconds())}`;
    };
    const nowLocalStr = _nowLocalTs();
    const activeShiftObj = window.__activeEmployeeShift;
    const activeShiftId = (activeShiftObj && String(activeShiftObj.status || 'open').toLowerCase() === 'open' && activeShiftObj.id && String(date) === getTodayISO())
      ? String(activeShiftObj.id).trim()
      : '';

    if (editId) {
      const idx = state.expenses.findIndex(e => String(e.id) === editId);
      if (idx !== -1) {
        state.expenses[idx] = {
          ...state.expenses[idx],
          date,
          category,
          title,
          amount,
          notes,
          updatedAt: nowLocalStr
        };
        showToast('Biaya operasional diperbarui.');
      }
    } else {
      const newId = 'EXP-' + date.replace(/-/g, '') + '-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 5).toUpperCase();
      state.expenses.unshift({
        id: newId,
        date,
        category,
        title,
        amount,
        notes,
        createdAt: nowLocalStr,
        shiftId: activeShiftId
      });
      showToast('Biaya operasional tersimpan.');
    }

    resetExpenseForm();
    if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();
    renderExpensesView();
    renderDashboard();
    try { await saveState(); } catch (_) {}
    if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
    if (typeof window.loadShiftsView === 'function') window.loadShiftsView();
  } finally {
    _expSaveInFlight = false;
  }
}

function exportExpensesToExcel() {
  const fromStr = String(document.getElementById('exp-filter-from')?.value || '').trim().slice(0, 10);
  const toStr = String(document.getElementById('exp-filter-to')?.value || '').trim().slice(0, 10);
  if ((fromStr || toStr) && typeof validateExportDateRange === 'function' && !validateExportDateRange(fromStr, toStr, 'Export Excel Biaya Operasional')) {
    return;
  }
  const rows = typeof getFilteredExpensesList === 'function' ? getFilteredExpensesList(false) : (state.expenses || []);
  if (!rows.length) {
    showToast('Tidak ada data biaya operasional untuk diekspor.', 'error');
    return;
  }
  const catVal = String(document.getElementById('exp-filter-category')?.value || '').trim();
  const totalAmt = rows.reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const periodStr = (fromStr || toStr)
    ? `${fromStr ? formatDateDDMMYYYY(fromStr) : 'Awal'} s/d ${toStr ? formatDateDDMMYYYY(toStr) : 'Sekarang'}`
    : `Per Tanggal ${formatDateDDMMYYYY(getTodayISO())}`;

  const headerHtml = buildExcelBrandHeaderHtml('Laporan Biaya Operasional Apotek');
  const metaHtml = `<p style="font-family:Arial,sans-serif;font-size:11px;margin:0 0 8px 0;color:#334155;">Periode: <b>${escapeHtml(periodStr)}</b>${catVal ? ` | Kategori: <b>${escapeHtml(catVal)}</b>` : ''} | Jumlah Catatan: <b>${rows.length.toLocaleString('id-ID')}</b> | Total Biaya: <b>${formatRupiah(totalAmt)}</b></p>`;
  const trHtml = rows.map((e, i) => `
    <tr>
      <td class="text-center">${i + 1}</td>
      <td class="text-center">${escapeHtml(formatDateDDMMYYYY(e.date))}</td>
      <td class="text-center">${escapeHtml(e.category || 'Lain-lain')}</td>
      <td>${escapeHtml(e.title || '-')}</td>
      <td class="text-right">${Math.round(Number(e.amount) || 0)}</td>
      <td>${escapeHtml(e.notes || '-')}</td>
    </tr>
  `).join('');
  const totalRow = `<tr style="background:#f1f5f9;font-weight:bold;"><td colspan="4" class="text-right">TOTAL BIAYA OPERASIONAL (${rows.length.toLocaleString('id-ID')} catatan)</td><td class="text-right">${Math.round(totalAmt)}</td><td></td></tr>`;
  const sigHtml = buildExcelSignatureFooterHtml();
  const htmlDoc = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="UTF-8" />${EXCEL_HTML_STYLE}</head><body>${headerHtml}${metaHtml}<table border="1"><thead><tr><th>No</th><th>Tanggal</th><th>Kategori</th><th>Uraian</th><th>Nominal (Rp)</th><th>Catatan</th></tr></thead><tbody>${trHtml}${totalRow}</tbody></table>${sigHtml}</body></html>`;
  const blob = new Blob(['\uFEFF' + htmlDoc], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  saveExportBlob(blob, `Biaya_Operasional_${getTodayISO()}.xls`);
}
window.exportExpensesToExcel = exportExpensesToExcel;

function printExpensesPdf() {
  const fromStr = String(document.getElementById('exp-filter-from')?.value || '').trim().slice(0, 10);
  const toStr = String(document.getElementById('exp-filter-to')?.value || '').trim().slice(0, 10);
  if ((fromStr || toStr) && typeof validateExportDateRange === 'function' && !validateExportDateRange(fromStr, toStr, 'Cetak PDF Biaya Operasional')) {
    return;
  }
  const rows = typeof getFilteredExpensesList === 'function' ? getFilteredExpensesList(false) : (state.expenses || []);
  if (!rows.length) {
    showToast('Tidak ada data biaya operasional untuk dicetak.', 'error');
    return;
  }
  const catVal = String(document.getElementById('exp-filter-category')?.value || '').trim();
  const totalAmt = rows.reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const periodStr = (fromStr || toStr)
    ? `${fromStr ? formatDateDDMMYYYY(fromStr) : 'Awal'} s/d ${toStr ? formatDateDDMMYYYY(toStr) : 'Sekarang'}`
    : `Per Tanggal ${formatDateDDMMYYYY(getTodayISO())}`;

  const html = buildStyledPdfDocumentHtml({
    title: 'LAPORAN BIAYA OPERASIONAL APOTEK',
    subtitle: catVal ? `Filter Kategori: ${catVal}` : 'Seluruh Kategori Biaya Operasional',
    periodText: periodStr,
    summaryCards: [
      { label: 'Jumlah Catatan', value: rows.length.toLocaleString('id-ID') },
      { label: 'Total Biaya', value: formatRupiah(totalAmt), color: '#e11d48' }
    ],
    headers: [
      { label: 'No', align: 'center' },
      { label: 'Tanggal', align: 'center' },
      { label: 'Kategori' },
      { label: 'Uraian', bold: true },
      { label: 'Nominal', align: 'right', bold: true },
      { label: 'Catatan' }
    ],
    rows: rows.map((e, i) => [
      i + 1,
      escapeHtml(formatDateDDMMYYYY(e.date)),
      escapeHtml(e.category || 'Lain-lain'),
      escapeHtml(e.title || '-'),
      formatRupiah(Number(e.amount) || 0),
      escapeHtml(e.notes || '-')
    ])
  });
  openStyledPrintSheet(html, `Biaya_Operasional_${getTodayISO()}`, 'portrait');
}
window.printExpensesPdf = printExpensesPdf;
