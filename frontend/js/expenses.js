// =========================================================================
// expenses.js — Modul Penuh Biaya / Pengeluaran Operasional (v219)
// =========================================================================

function getFilteredExpensesList(showDateToast = false) {
  const fromStr = String(document.getElementById('exp-filter-from')?.value || '').trim().slice(0, 10);
  const toStr = String(document.getElementById('exp-filter-to')?.value || '').trim().slice(0, 10);
  const catFilter = String(document.getElementById('exp-filter-category')?.value || '').trim();
  const q = String(document.getElementById('exp-filter-search')?.value || '').toLowerCase().trim();

  if (showDateToast && fromStr && toStr && fromStr > toStr && typeof showToast === 'function') {
    showToast('Tanggal "Dari" lebih besar dari tanggal "Sampai".', 'error');
  }

  const filtered = (Array.isArray(state.expenses) ? state.expenses : []).filter(e => {
    if (!e) return false;
    const dIso = String(e.date || '').trim().slice(0, 10);
    if (fromStr && (!dIso || dIso < fromStr)) return false;
    if (toStr && (!dIso || dIso > toStr)) return false;
    if (catFilter && String(e.category || 'Lain-lain').trim().toLowerCase() !== catFilter.toLowerCase()) return false;
    if (!q) return true;
    return (
      String(e.title || '').toLowerCase().includes(q) ||
      String(e.category || '').toLowerCase().includes(q) ||
      String(e.notes || '').toLowerCase().includes(q) ||
      String(e.id || '').toLowerCase().includes(q)
    );
  });

  // Urutkan tanggal terbaru lebih dulu (date DESC, createdAt DESC, id DESC)
  return filtered.slice().sort((a, b) => {
    const da = String(a?.date || '').slice(0, 10);
    const db = String(b?.date || '').slice(0, 10);
    if (da !== db) return db.localeCompare(da);
    const ca = String(a?.createdAt || '');
    const cb = String(b?.createdAt || '');
    if (ca !== cb) return cb.localeCompare(ca);
    return String(b?.id || '').localeCompare(String(a?.id || ''));
  });
}
window.getFilteredExpensesList = getFilteredExpensesList;

function renderExpensesView() {
  if (!Array.isArray(state.expenses)) state.expenses = [];
  const dateEl = document.getElementById('exp-date-input');
  if (dateEl && !dateEl.value) dateEl.value = getTodayISO();
  if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('exp-date-input');

  const today = getTodayISO();
  const thisMonth = today.slice(0, 7);

  const todayRows = state.expenses.filter(e => String(e?.date || '').slice(0, 10) === today);
  const monthRows = state.expenses.filter(e => String(e?.date || '').startsWith(thisMonth));

  const todayTotal = todayRows.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const monthTotal = monthRows.reduce((s, e) => s + (Number(e.amount) || 0), 0);

  const _isVoidExp = (st) => {
    const low = String(st || '').trim().toLowerCase();
    return low === 'batal' || low === 'void' || low === 'dibatalkan' || low === 'cancelled' || low === 'canceled';
  };
  const monthTx = (state.transactions || []).filter(t => t && !_isVoidExp(t.status) && String(t.date || '').startsWith(thisMonth));
  const monthRet = getSalesReturnsSummary(r => String(r.date || '').startsWith(thisMonth));
  const omsetMonth = Math.max(0, monthTx.reduce((s, t) => s + (Number(t.total) || 0), 0) - monthRet.totalValue);
  const hppMonth = Math.max(0, monthTx.reduce((s, t) => s + (Number(t.hppTotal) || 0), 0) - monthRet.totalHpp);
  const grossProfitMonth = omsetMonth - hppMonth;
  const pphPctExp = typeof getPphFinalPct === 'function' ? getPphFinalPct() : 0;
  const pphMonthExp = omsetMonth * (pphPctExp / 100);
  const incSoExp = typeof isPnlIncludeSoVariance === 'function' ? isPnlIncludeSoVariance() : false;
  const soVarMonthExp = (state.stockOpnames || [])
    .filter(s => s && !_isVoidExp(s.status) && String(s.date || '').startsWith(thisMonth))
    .reduce((s, r) => s + (Number(r?.valueImpact) || 0), 0);
  const bapLossMonthExp = (state.stockDestructions || [])
    .filter(d => d && String(d.date || '').startsWith(thisMonth))
    .reduce((s, d) => s + Math.max(0, Number(d?.valueLoss ?? d?.value_loss) || 0), 0);
  const netProfitMonth = grossProfitMonth - monthTotal - bapLossMonthExp - pphMonthExp + (incSoExp ? soVarMonthExp : 0);

  const kpiToday = document.getElementById('exp-kpi-today');
  const kpiTodayCnt = document.getElementById('exp-kpi-today-count');
  const kpiMonth = document.getElementById('exp-kpi-month');
  const kpiNet = document.getElementById('exp-kpi-net-month');

  if (kpiToday) kpiToday.textContent = formatRupiah(todayTotal);
  if (kpiTodayCnt) kpiTodayCnt.textContent = `${todayRows.length.toLocaleString('id-ID')} catatan`;
  if (kpiMonth) kpiMonth.textContent = formatRupiah(monthTotal);
  if (kpiNet) {
    kpiNet.textContent = formatRupiah(netProfitMonth);
    kpiNet.className = `text-xl font-extrabold mt-1 tabular-nums ${netProfitMonth >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`;
  }

  const filtered = getFilteredExpensesList(true);
  const filteredTotal = filtered.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const sumEl = document.getElementById('exp-filter-summary');
  const totEl = document.getElementById('exp-filter-total');
  if (sumEl) sumEl.textContent = `Menampilkan ${filtered.length.toLocaleString('id-ID')} catatan`;
  if (totEl) totEl.textContent = formatRupiah(filteredTotal);

  const tbody = document.getElementById('exp-list-tbody');
  if (!tbody) return;
  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="py-6 text-center text-xs text-slate-400">Belum ada data biaya operasional.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(e => {
    const safeIdJs = escapeJsAttr(e.id);
    const safeTitleJs = escapeJsAttr(e.title || e.id);
    return `
      <tr>
        <td class="py-2 pr-2 text-xs tabular-nums whitespace-nowrap text-center">${escapeHtml(formatDateDDMMYYYY(e.date))}</td>
        <td class="py-2 px-2 text-xs font-semibold text-slate-700 dark:text-slate-200 text-center">${escapeHtml(e.category || 'Lain-lain')}</td>
        <td class="py-2 px-2 text-center">
          <div class="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">${escapeHtml(e.title || '-')}</div>
          ${e.notes ? `<div class="text-[11px] text-slate-500">${escapeHtml(e.notes)}</div>` : ''}
        </td>
        <td class="py-2 px-2 font-bold tabular-nums text-rose-600 dark:text-rose-400 text-center">${formatRupiah(Number(e.amount) || 0)}</td>
        <td class="py-2 pl-2 whitespace-nowrap space-x-1 text-center">
          ${iconActionBtn('Edit', 'text-amber-600', `openEditExpense('${safeIdJs}')`, ICON_EDIT)}
          ${iconActionBtn('Hapus', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus Biaya', 'Hapus catatan biaya ${safeTitleJs}?', () => deleteExpenseRecord('${safeIdJs}'), 'danger')`, ICON_DELETE)}
        </td>
      </tr>
    `;
  }).join('');
}

function getActiveCashierServiceStaff() {
  try {
    const svcSel = document.getElementById('pos-service-staff');
    if (svcSel && String(svcSel.value || '').trim()) {
      return String(svcSel.value).trim();
    }
  } catch (_) {}
  if (typeof getActiveSessionStaffName === 'function') {
    const sessStaff = String(getActiveSessionStaffName() || '').trim();
    if (sessStaff) return sessStaff;
  }
  return String(state?.settings?.apotekerName || 'Admin').trim() || 'Admin';
}
