// =========================================================================
// shifts.js — Modul Riwayat Shift, Filter, Edit/Hapus, Cetak Serah Terima PDF & Preload (v205)
// =========================================================================
window.__shiftHistoryRows = [];
window.__shiftHistoryPage = 1;
window.__shiftHistoryPageSize = 10;

function _fmtShiftDt(rawVal) {
  const s = String(rawVal || '').trim();
  if (!s) return '-';
  const norm = s.replace('T', ' ').replace('t', ' ');
  const m = norm.match(/^(\d{4})-(\d{2})-(\d{2})(?:\s+(\d{2}:\d{2}(?::\d{2})?))?/);
  if (m) {
    return m[4] ? `${m[3]}/${m[2]}/${m[1]} ${m[4]}` : `${m[3]}/${m[2]}/${m[1]}`;
  }
  return s;
}

function _getFilteredShiftHistoryRows() {
  const allRows = Array.isArray(window.__shiftHistoryRows) ? window.__shiftHistoryRows : [];
  const q = String(document.getElementById('sh-hist-search')?.value || '').trim().toLowerCase();
  const stFilter = String(document.getElementById('sh-hist-status')?.value || '').trim().toLowerCase();
  const dFrom = String(document.getElementById('sh-hist-from')?.value || '').trim().slice(0, 10);
  const dTo = String(document.getElementById('sh-hist-to')?.value || '').trim().slice(0, 10);

  return allRows.filter(r => {
    if (!r) return false;
    const isOpen = String(r.status || '').trim().toLowerCase() === 'open';
    if (stFilter === 'open' && !isOpen) return false;
    if (stFilter === 'closed' && isOpen) return false;
    if (dFrom || dTo) {
      const sd = String(r.start_time || '').trim().slice(0, 10);
      if (!sd) return false;
      if (dFrom && sd < dFrom) return false;
      if (dTo && sd > dTo) return false;
    }
    if (q) {
      const hay = `${r.id || ''} ${r.shift_name || ''} ${r.employee_name || ''} ${r.opening_notes || ''} ${r.handover_notes || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

window.onShiftHistoryFilterChange = function () {
  window.__shiftHistoryPage = 1;
  window.renderShiftHistoryTable();
};

window.resetShiftHistoryFilters = function () {
  ['sh-hist-search', 'sh-hist-status', 'sh-hist-from', 'sh-hist-to'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  window.__shiftHistoryPage = 1;
  window.renderShiftHistoryTable();
};

window.renderShiftHistoryTable = function () {
  const tbody = document.getElementById('shift-history-tbody');
  if (!tbody) return;
  const _esc = (typeof escapeHtml === 'function') ? escapeHtml : (s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'));
  const _fmt = (typeof formatRupiah === 'function') ? formatRupiah : (n => 'Rp ' + Number(n || 0).toLocaleString('id-ID'));
  const allRows = _getFilteredShiftHistoryRows();
  const pageSize = window.__shiftHistoryPageSize || 10;
  const totalPages = Math.max(1, Math.ceil(allRows.length / pageSize));
  if (window.__shiftHistoryPage > totalPages) window.__shiftHistoryPage = totalPages;
  if (window.__shiftHistoryPage < 1) window.__shiftHistoryPage = 1;
  const start = (window.__shiftHistoryPage - 1) * pageSize;
  const rows = allRows.slice(start, start + pageSize);

  const pagerBox = document.getElementById('shift-history-pagination');
  if (pagerBox) {
    const curP = window.__shiftHistoryPage;
    const fromN = allRows.length ? (start + 1) : 0;
    const toN = Math.min(allRows.length, start + rows.length);
    pagerBox.innerHTML = `
      <div class="flex flex-wrap items-center gap-2">
        <span id="shift-page-info" class="whitespace-nowrap">Menampilkan <b class="tabular-nums">${fromN.toLocaleString('id-ID')}–${toN.toLocaleString('id-ID')}</b> dari <b class="tabular-nums">${allRows.length.toLocaleString('id-ID')}</b> baris</span>
        <select onchange="window.setShiftHistoryPageSize(this.value)" class="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-semibold whitespace-nowrap">
          ${[10, 20, 50, 100].map(sz => `<option value="${sz}" ${sz === pageSize ? 'selected' : ''}>${sz} / hal</option>`).join('')}
        </select>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <button type="button" onclick="window.goShiftHistoryPage(1)" ${curP <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">« Awal</button>
        <button type="button" id="shift-prev-btn" onclick="window.changeShiftHistoryPage(-1)" ${curP <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">‹ Sebelumnya</button>
        <span class="px-2 font-bold tabular-nums whitespace-nowrap">Hal ${curP.toLocaleString('id-ID')} / ${totalPages.toLocaleString('id-ID')}</span>
        <button type="button" id="shift-next-btn" onclick="window.changeShiftHistoryPage(1)" ${curP >= totalPages ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">Berikutnya ›</button>
        <button type="button" onclick="window.goShiftHistoryPage(${totalPages})" ${curP >= totalPages ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">Akhir »</button>
      </div>
    `;
  }

  if (!rows.length) {
    const hasAny = Array.isArray(window.__shiftHistoryRows) && window.__shiftHistoryRows.length > 0;
    tbody.innerHTML = `<tr><td colspan="14" class="py-6 text-center text-slate-400">${hasAny ? 'Tidak ada riwayat shift yang sesuai filter.' : 'Belum ada riwayat shift pegawai.'}</td></tr>`;
    return;
  }
  tbody.innerHTML = rows.map(r => {
    const isOpen = String(r.status || '').toLowerCase() === 'open';
    const diff = Number(r.cash_diff) || 0;
    const diffCls = diff < 0 ? 'text-rose-600' : (diff > 0 ? 'text-emerald-600' : 'text-slate-500');
    const openNote = r.opening_notes || '-';
    const handNote = r.handover_notes || '-';
    const hasSplitCnt = (r.cash_tx_count !== undefined && r.cash_tx_count !== null) || (r.non_cash_tx_count !== undefined && r.non_cash_tx_count !== null) || (r.piutang_tx_count !== undefined && r.piutang_tx_count !== null);
    const cashTxCnt = hasSplitCnt ? (Number(r.cash_tx_count) || 0) : (Number(r.tx_count) || 0);
    const nonCashTxCnt = hasSplitCnt ? (Number(r.non_cash_tx_count) || 0) : 0;
    const piutangTxCnt = Number(r.piutang_tx_count) || 0;
    const piutangTot = Number(r.piutang_total) || 0;
    const apCashOut = Number(r.ap_cash_out) || 0;
    const cashOutSub = apCashOut > 0 ? `<div class="text-[10px] text-rose-400">PBF: ${_fmt(apCashOut)}</div>` : '';
    const startFmt = _fmtShiftDt(r.start_time);
    const endFmt = isOpen ? 'Aktif' : _fmtShiftDt(r.end_time);
    return `<tr>
      <td class="py-2 px-3"><div class="font-bold text-slate-900 dark:text-white">${_esc(r.shift_name)}</div><div class="text-[11px] text-slate-500">${_esc(r.employee_name)}</div></td>
      <td class="py-2 px-3 text-[11px] whitespace-nowrap tabular-nums">${_esc(startFmt)}<br><span class="text-slate-400">${_esc(endFmt)}</span></td>
      <td class="py-2 px-3 text-center tabular-nums">${_fmt(r.opening_cash)}</td>
      <td class="py-2 px-3 text-center tabular-nums">${_fmt(r.cash_sales)}<div class="text-[10px] text-slate-400">${cashTxCnt} trx</div></td>
      <td class="py-2 px-3 text-center tabular-nums text-sky-700 dark:text-sky-300">${_fmt(r.non_cash_sales)}<div class="text-[10px] text-slate-400">${nonCashTxCnt} trx</div></td>
      <td class="py-2 px-3 text-center tabular-nums text-purple-700 dark:text-purple-300">${_fmt(piutangTot)}<div class="text-[10px] text-slate-400">${piutangTxCnt} trx</div></td>
      <td class="py-2 px-3 text-center tabular-nums text-rose-600">${_fmt(r.cash_expenses)}${cashOutSub}</td>
      <td class="py-2 px-3 text-center tabular-nums font-semibold">${_fmt(r.expected_cash)}</td>
      <td class="py-2 px-3 text-center tabular-nums">${isOpen ? '-' : _fmt(r.closing_cash)}</td>
      <td class="py-2 px-3 text-center tabular-nums font-bold ${diffCls}">${isOpen ? '-' : _fmt(diff)}</td>
      <td class="py-2 px-3 max-w-[140px] truncate text-slate-600 dark:text-slate-300" title="${_esc(openNote)}">${_esc(openNote)}</td>
      <td class="py-2 px-3 max-w-[140px] truncate text-slate-600 dark:text-slate-300" title="${_esc(handNote)}">${_esc(handNote)}</td>
      <td class="py-2 px-3 text-center"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${isOpen ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}">${isOpen ? 'Aktif' : 'Selesai'}</span></td>
      <td class="py-2 px-3 text-center whitespace-nowrap space-x-1">
        <button type="button" onclick="window.printShiftHandoverPdf('${_esc(r.id)}')" title="Cetak Berita Acara Serah Terima Shift (PDF)" aria-label="Cetak Serah Terima Shift" class="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 transition"><svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"/></svg></button>
        <button type="button" onclick="window.openShiftEditModal('${_esc(r.id)}')" title="Edit Shift" aria-label="Edit Shift" class="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 transition"><svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z"/></svg></button>
        ${isOpen
          ? `<button type="button" disabled title="Shift aktif tidak boleh dihapus — tutup shift terlebih dahulu" aria-label="Shift aktif tidak boleh dihapus" class="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800/60 text-slate-300 dark:text-slate-600 cursor-not-allowed"><svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg></button>`
          : `<button type="button" onclick="window.deleteEmployeeShift('${_esc(r.id)}')" title="Hapus Shift" aria-label="Hapus Shift" class="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition"><svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg></button>`
        }
      </td>
    </tr>`;
  }).join('');
};

window.changeShiftHistoryPage = function (delta) {
  window.__shiftHistoryPage = (window.__shiftHistoryPage || 1) + delta;
  window.renderShiftHistoryTable();
};

window.goShiftHistoryPage = function (page) {
  window.__shiftHistoryPage = Math.max(1, Number(page) || 1);
  window.renderShiftHistoryTable();
};

window.setShiftHistoryPageSize = function (sz) {
  window.__shiftHistoryPageSize = Math.max(10, Math.min(200, Number(sz) || 10));
  window.__shiftHistoryPage = 1;
  window.renderShiftHistoryTable();
};

window.updateShiftEditDiffPreview = function () {
  const ccEl = document.getElementById('sh-edit-closing-cash');
  const prevEl = document.getElementById('sh-edit-diff-preview');
  if (!ccEl || !prevEl) return;
  if (ccEl.disabled) {
    prevEl.textContent = '';
    return;
  }
  const _fmt = (typeof formatRupiah === 'function') ? formatRupiah : (n => 'Rp ' + Math.round(Number(n || 0)).toLocaleString('id-ID'));
  const expected = Math.round(Number(ccEl.dataset.expectedCash) || 0);
  const closing = ccEl.value === '' ? 0 : (parseFloat(ccEl.value) || 0);
  const diff = Math.round(closing - expected);
  if (Math.abs(diff) < 1) {
    prevEl.textContent = 'Selisih Baru: Rp 0 (Pas)';
    prevEl.className = 'text-[11px] font-semibold mt-1 text-emerald-600 dark:text-emerald-400 tabular-nums';
  } else if (diff > 0) {
    prevEl.textContent = `Selisih Baru: +${_fmt(diff)} (Lebih)`;
    prevEl.className = 'text-[11px] font-semibold mt-1 text-sky-600 dark:text-sky-400 tabular-nums';
  } else {
    prevEl.textContent = `Selisih Baru: ${_fmt(diff)} (Kurang)`;
    prevEl.className = 'text-[11px] font-semibold mt-1 text-rose-600 dark:text-rose-400 tabular-nums';
  }
};

window.openShiftEditModal = function (sid) {
  const row = (window.__shiftHistoryRows || []).find(r => String(r.id) === String(sid));
  if (!row) return;
  const _fmt = (typeof formatRupiah === 'function') ? formatRupiah : (n => 'Rp ' + Math.round(Number(n || 0)).toLocaleString('id-ID'));
  document.getElementById('sh-edit-id').value = row.id;
  document.getElementById('sh-edit-label').textContent = `${row.shift_name} • ${row.employee_name} (${_fmtShiftDt(row.start_time)})`;
  const expValEl = document.getElementById('sh-edit-expected-val');
  if (expValEl) expValEl.textContent = _fmt(row.expected_cash || 0);
  const isRowOpen = String(row.status || '').trim().toLowerCase() === 'open';
  const ccEl = document.getElementById('sh-edit-closing-cash');
  if (ccEl) {
    ccEl.dataset.expectedCash = String(Number(row.expected_cash) || 0);
    ccEl.value = isRowOpen ? '' : ((row.closing_cash === null || row.closing_cash === undefined) ? '' : String(row.closing_cash));
    ccEl.disabled = isRowOpen;
    ccEl.placeholder = isRowOpen ? 'Terkunci (shift masih aktif / Open)' : '';
    ccEl.classList.toggle('opacity-60', isRowOpen);
    ccEl.classList.toggle('cursor-not-allowed', isRowOpen);
  }
  window.updateShiftEditDiffPreview();
  document.getElementById('sh-edit-opening-notes').value = row.opening_notes || '';
  document.getElementById('sh-edit-handover-notes').value = row.handover_notes || '';
  document.getElementById('shift-edit-modal')?.classList.remove('hidden');
  setTimeout(() => {
    const focusTarget = (!isRowOpen && ccEl) ? ccEl : document.getElementById('sh-edit-opening-notes');
    if (focusTarget && typeof focusTarget.focus === 'function') {
      focusTarget.focus();
      if (typeof focusTarget.select === 'function' && focusTarget.tagName === 'INPUT') focusTarget.select();
    }
  }, 20);
};

window.closeShiftEditModal = function () {
  document.getElementById('shift-edit-modal')?.classList.add('hidden');
};

let _shiftEditInFlight = false;
window.submitShiftEditForm = async function (ev) {
  ev.preventDefault();
  if (_shiftEditInFlight) return;
  _shiftEditInFlight = true;
  const btn = document.getElementById('sh-edit-save-btn');
  if (btn) btn.disabled = true;
  const payload = {
    id: document.getElementById('sh-edit-id').value.trim(),
    closing_cash: document.getElementById('sh-edit-closing-cash').value.trim(),
    opening_notes: document.getElementById('sh-edit-opening-notes').value.trim(),
    handover_notes: document.getElementById('sh-edit-handover-notes').value.trim(),
  };
  try {
    const resp = await fetch('/api/shifts/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await resp.json();
    if (!data.ok) throw new Error(data.error || 'Gagal menyimpan perubahan shift.');
    if (typeof showToast === 'function') showToast('Data shift berhasil diperbarui.', 'success');
    window.closeShiftEditModal();
    window.loadShiftsView();
    if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
  } catch (e) {
    if (typeof showToast === 'function') showToast(e.message, 'error');
  } finally {
    _shiftEditInFlight = false;
    if (btn) btn.disabled = false;
  }
};

let _shiftDeleteInFlight = false;
window.deleteEmployeeShift = async function (sid) {
  if (_shiftDeleteInFlight) return;
  const targetRow = (window.__shiftHistoryRows || []).find(r => r && String(r.id) === String(sid));
  const isTargetOpen = (targetRow && String(targetRow.status || '').trim().toLowerCase() === 'open')
    || (window.__activeEmployeeShift && String(window.__activeEmployeeShift.id) === String(sid) && String(window.__activeEmployeeShift.status || 'open').trim().toLowerCase() === 'open');
  if (isTargetOpen) {
    if (typeof showToast === 'function') {
      showToast('Shift yang sedang aktif tidak boleh dihapus. Tutup shift terlebih dahulu.', 'error');
    }
    return;
  }
  const doDeleteShift = async () => {
    if (_shiftDeleteInFlight) return;
    _shiftDeleteInFlight = true;
    try {
      const resp = await fetch('/api/shifts/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: sid }),
      });
      const data = await resp.json();
      if (!data.ok) throw new Error(data.error || 'Gagal menghapus shift.');
      if (typeof showToast === 'function') showToast('Riwayat shift berhasil dihapus.', 'success');
      window.loadShiftsView();
      if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
    } catch (e) {
      if (typeof showToast === 'function') showToast(e.message, 'error');
    } finally {
      _shiftDeleteInFlight = false;
    }
  };
  if (typeof requestConfirmAction === 'function') {
    requestConfirmAction('Hapus Riwayat Shift', 'Yakin ingin menghapus riwayat shift ini?', doDeleteShift, 'danger');
  } else if (window.confirm('Yakin ingin menghapus riwayat shift ini?')) {
    doDeleteShift();
  }
};

// Cetak Berita Acara Serah Terima Shift (PDF/Print dengan Logo Apotek)
window.printShiftHandoverPdf = function (sid) {
  const row = (window.__shiftHistoryRows || []).find(r => r && String(r.id) === String(sid));
  if (!row) {
    if (typeof showToast === 'function') showToast('Data shift tidak ditemukan.', 'error');
    return;
  }
  const _esc = (typeof escapeHtml === 'function') ? escapeHtml : (s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'));
  const _fmt = (typeof formatRupiah === 'function') ? formatRupiah : (n => 'Rp ' + Math.round(Number(n || 0)).toLocaleString('id-ID'));
  const sObj = (typeof state === 'object' && state && state.settings) ? state.settings : {};
  const storeName = _esc(sObj.storeName || 'POS Apotek Kasirku');
  const storeAddr = _esc(sObj.storeAddress || '');
  const storePhone = _esc(sObj.storePhone || '');
  const apoteker = _esc(sObj.apotekerName || 'Apoteker Pengelola Apotek');
  const sia = _esc(sObj.siaNumber || '-');
  const sipa = _esc(sObj.sipaNumber || '-');
  const logoHtml = (typeof getApotekPdfLogoHtml === 'function')
    ? getApotekPdfLogoHtml(46)
    : ((sObj.customLogo && String(sObj.customLogo).startsWith('data:image/'))
      ? `<img src="${_esc(sObj.customLogo)}" alt="Logo" style="width:46px;height:46px;object-fit:contain;border-radius:8px;border:1px solid #cbd5e1;background:#fff;padding:2px;flex-shrink:0;" />`
      : '');

  const isOpen = String(row.status || '').trim().toLowerCase() === 'open';
  const openingCash = Number(row.opening_cash) || 0;
  const cashSales = Number(row.cash_sales) || 0;
  const nonCashSales = Number(row.non_cash_sales) || 0;
  const piutangTot = Number(row.piutang_total) || 0;
  const cashExpenses = Number(row.cash_expenses) || 0;
  const opExp = Number(row.op_expenses) || 0;
  const apCashOut = Number(row.ap_cash_out) || 0;
  const expectedCash = Number(row.expected_cash) || 0;
  const closingCash = isOpen ? null : (Number(row.closing_cash) || 0);
  const cashDiff = isOpen ? 0 : (Number(row.cash_diff) || 0);
  const diffColor = cashDiff < 0 ? '#be123c' : (cashDiff > 0 ? '#0284c7' : '#059669');
  const diffLabel = isOpen ? 'Shift Masih Aktif' : (Math.abs(cashDiff) < 1 ? 'Rp 0 (Pas)' : (cashDiff > 0 ? `+${_fmt(cashDiff)} (Lebih)` : `${_fmt(cashDiff)} (Kurang)`));
  const printedAt = new Date().toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' });
  const titimangsa = (typeof formatTitimangsa === 'function' && typeof getTodayISO === 'function')
    ? formatTitimangsa(getTodayISO())
    : new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });

  const expSubNote = (apCashOut > 0 || opExp > 0)
    ? ` (Operasional: ${_fmt(opExp)}${apCashOut > 0 ? ', Bayar PBF Tunai: ' + _fmt(apCashOut) : ''})`
    : '';

  const html = `
    <div style="font-family:'Segoe UI',Arial,sans-serif;color:#0f172a;font-size:11.5px;padding:6px 4px;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2.5px solid #0f766e;padding-bottom:10px;margin-bottom:14px;">
        <div style="display:flex;align-items:center;gap:10px;">
          ${logoHtml}
          <div>
            <div style="font-size:17px;font-weight:800;color:#0f766e;">${storeName}</div>
            ${storeAddr ? `<div style="font-size:10.5px;color:#475569;margin-top:2px;">${storeAddr}${storePhone ? ' • Telp: ' + storePhone : ''}</div>` : ''}
            <div style="font-size:9.5px;color:#64748b;margin-top:2px;">Apoteker: ${apoteker} • SIA: ${sia} • SIPA: ${sipa}</div>
          </div>
        </div>
        <div style="text-align:right;">
          <div style="display:inline-block;background:#ccfbf1;color:#115e59;font-size:10px;font-weight:800;padding:3px 9px;border-radius:999px;text-transform:uppercase;">Berita Acara Serah Terima Shift</div>
          <div style="font-size:9.5px;color:#64748b;margin-top:5px;">Dicetak: ${_esc(printedAt)}</div>
        </div>
      </div>

      <table style="width:100%;border-collapse:collapse;margin-bottom:14px;font-size:11px;background:#f8fafc;border:1px solid #cbd5e1;">
        <tr>
          <td style="padding:6px 10px;width:18%;color:#64748b;font-weight:700;">ID Shift</td>
          <td style="padding:6px 10px;width:32%;font-family:monospace;font-weight:700;">${_esc(row.id)}</td>
          <td style="padding:6px 10px;width:18%;color:#64748b;font-weight:700;">Waktu Mulai</td>
          <td style="padding:6px 10px;width:32%;">${_esc(_fmtShiftDt(row.start_time))}</td>
        </tr>
        <tr>
          <td style="padding:6px 10px;color:#64748b;font-weight:700;">Shift / Petugas</td>
          <td style="padding:6px 10px;font-weight:700;">${_esc(row.shift_name)} — ${_esc(row.employee_name)}</td>
          <td style="padding:6px 10px;color:#64748b;font-weight:700;">Waktu Selesai</td>
          <td style="padding:6px 10px;">${_esc(isOpen ? 'Masih Aktif (Open)' : _fmtShiftDt(row.end_time))}</td>
        </tr>
        <tr>
          <td style="padding:6px 10px;color:#64748b;font-weight:700;">Status Shift</td>
          <td style="padding:6px 10px;font-weight:700;color:${isOpen ? '#059669' : '#334155'};">${isOpen ? 'AKTIF' : 'SELESAI (CLOSED)'}</td>
          <td style="padding:6px 10px;color:#64748b;font-weight:700;">Ringkasan Trx</td>
          <td style="padding:6px 10px;">${Number(row.cash_tx_count) || 0} Tunai • ${Number(row.non_cash_tx_count) || 0} Non-Tunai • ${Number(row.piutang_tx_count) || 0} Piutang</td>
        </tr>
      </table>

      <div style="font-size:12px;font-weight:800;color:#0f172a;margin-bottom:6px;">Rincian Rekonsiliasi Kas &amp; Transaksi Shift</div>
      <table style="width:100%;border-collapse:collapse;font-size:11px;margin-bottom:14px;">
        <thead>
          <tr>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#fff;padding:6px 8px;text-align:left;">Komponen Kas / Transaksi</th>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#fff;padding:6px 8px;text-align:right;width:160px;">Nominal (Rp)</th>
          </tr>
        </thead>
        <tbody>
          <tr><td style="border:1px solid #cbd5e1;padding:6px 8px;">1. Modal Kas Awal Laci</td><td style="border:1px solid #cbd5e1;padding:6px 8px;text-align:right;font-weight:600;">${_fmt(openingCash)}</td></tr>
          <tr style="background:#f8fafc;"><td style="border:1px solid #cbd5e1;padding:6px 8px;">2. Penjualan Tunai &amp; Pelunasan Piutang Tunai (Neto Retur Tunai)</td><td style="border:1px solid #cbd5e1;padding:6px 8px;text-align:right;font-weight:600;color:#059669;">${_fmt(cashSales)}</td></tr>
          <tr><td style="border:1px solid #cbd5e1;padding:6px 8px;">3. Kas Keluar${_esc(expSubNote)}</td><td style="border:1px solid #cbd5e1;padding:6px 8px;text-align:right;font-weight:600;color:#be123c;">-${_fmt(cashExpenses)}</td></tr>
          <tr style="background:#ecfdf5;"><td style="border:1px solid #cbd5e1;padding:7px 8px;font-weight:800;">4. Estimasi Kas Sistem (1 + 2 − 3)</td><td style="border:1px solid #cbd5e1;padding:7px 8px;text-align:right;font-weight:800;color:#0f766e;">${_fmt(expectedCash)}</td></tr>
          <tr><td style="border:1px solid #cbd5e1;padding:7px 8px;font-weight:700;">5. Kas Fisik Akhir Laci (Hasil Hitung)</td><td style="border:1px solid #cbd5e1;padding:7px 8px;text-align:right;font-weight:800;">${closingCash !== null ? _fmt(closingCash) : '-'}</td></tr>
          <tr style="background:#f8fafc;"><td style="border:1px solid #cbd5e1;padding:7px 8px;font-weight:800;">6. Selisih Kas (Kas Fisik − Kas Sistem)</td><td style="border:1px solid #cbd5e1;padding:7px 8px;text-align:right;font-weight:800;color:${diffColor};">${_esc(diffLabel)}</td></tr>
          <tr><td style="border:1px solid #cbd5e1;padding:6px 8px;color:#475569;">Info Tambahan: Penjualan Non-Tunai (QRIS / Transfer / Debit)</td><td style="border:1px solid #cbd5e1;padding:6px 8px;text-align:right;font-weight:600;color:#0284c7;">${_fmt(nonCashSales)}</td></tr>
          <tr style="background:#f8fafc;"><td style="border:1px solid #cbd5e1;padding:6px 8px;color:#475569;">Info Tambahan: Penjualan Piutang / Bon Belum Lunas</td><td style="border:1px solid #cbd5e1;padding:6px 8px;text-align:right;font-weight:600;color:#7e22ce;">${_fmt(piutangTot)}</td></tr>
        </tbody>
      </table>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:22px;font-size:10.5px;">
        <div style="border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px;background:#f8fafc;">
          <div style="font-size:9.5px;font-weight:700;color:#64748b;text-transform:uppercase;margin-bottom:3px;">Catatan Awal Shift</div>
          <div>${_esc(row.opening_notes || '-')}</div>
        </div>
        <div style="border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px;background:#f8fafc;">
          <div style="font-size:9.5px;font-weight:700;color:#64748b;text-transform:uppercase;margin-bottom:3px;">Catatan Serah Terima</div>
          <div>${_esc(row.handover_notes || '-')}</div>
        </div>
      </div>

      <div style="text-align:right;font-size:10.5px;color:#334155;margin-bottom:10px;">${_esc(titimangsa)}</div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;text-align:center;font-size:10.5px;color:#334155;">
        <div>
          <div>Menyerahkan,<br><span style="font-size:9.5px;color:#64748b;">Petugas Shift</span></div>
          <div style="height:48px;"></div>
          <div style="font-weight:700;color:#0f172a;border-top:1px solid #94a3b8;padding-top:3px;">${_esc(row.employee_name || '-')}</div>
        </div>
        <div>
          <div>Menerima,<br><span style="font-size:9.5px;color:#64748b;">Shift Berikutnya / Kasir</span></div>
          <div style="height:48px;"></div>
          <div style="font-weight:700;color:#0f172a;border-top:1px solid #94a3b8;padding-top:3px;">( _______________________ )</div>
        </div>
        <div>
          <div>Mengetahui,<br><span style="font-size:9.5px;color:#64748b;">Apoteker Pengelola Apotek</span></div>
          <div style="height:48px;"></div>
          <div style="font-weight:700;color:#0f172a;border-top:1px solid #94a3b8;padding-top:3px;">${apoteker}</div>
        </div>
      </div>
    </div>
  `;

  const safeId = String(row.id || 'Shift').replace(/[^a-zA-Z0-9_-]/g, '_');
  if (typeof openStyledPrintSheet === 'function') {
    openStyledPrintSheet(html, `Serah_Terima_${safeId}`, 'portrait');
  } else if (typeof triggerFastBrowserPrint === 'function') {
    triggerFastBrowserPrint(html);
  }
};

// Preload status shift aktif saat aplikasi baru dibuka (v205)
window.preloadActiveEmployeeShift = async function () {
  try {
    const resp = await fetch('/api/shifts', { cache: 'no-store' });
    const d = await resp.json();
    if (d && d.ok) {
      window.__activeEmployeeShift = d.active || null;
      window.__activeEmployeeShiftName = d.active ? (d.active.shift_name || '') : '';
      if (d.active && typeof window.syncPosServiceStaffWithActiveShift === 'function') {
        window.syncPosServiceStaffWithActiveShift(d.active);
      }
      if (typeof window.pushCartToRemoteNow === 'function') window.pushCartToRemoteNow(true);
    }
  } catch (_) {}
};
document.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => { window.preloadActiveEmployeeShift(); }, 300);
});
