// =========================================================================
// stock_opname.js — Modul Tabel Stock Opname (v43)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function renderStockOpnameTable() {
  ensureSoSessionInitialized();
  const started = isSoSessionActive();
  const activeSoDate = getLockedOrSelectedSoDate();

  const q = (document.getElementById('so-search-input')?.value || '').toLowerCase().trim();
  const statusFilter = document.getElementById('so-status-filter')?.value || 'all';
  const meds = Array.isArray(state.medicines) ? state.medicines : [];

  const { checkedCount, totalCount } = getSoProgressCounts();
  syncSoSessionToolbarUI(started ? checkedCount : 0, totalCount);

  const _fmtSo1 = (v) => (Math.round((Number(v) || 0) * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 });
  const _parseSoDec = (v) => {
    const n = Number(String(v ?? '').trim().replace(',', '.'));
    return Number.isFinite(n) && n > 0 ? Math.round(n * 10) / 10 : 0;
  };
  const pastMap = getCachedPastDateStockMap(activeSoDate);

  const filteredMeds = meds.filter(m => {
    const matchQ = !q
      || String(m.name || '').toLowerCase().includes(q)
      || String(m.sku || '').toLowerCase().includes(q)
      || String(m.category || '').toLowerCase().includes(q)
      || String(m.batch || '').toLowerCase().includes(q)
      || (Array.isArray(m.batches) && m.batches.some(b => (Number(b?.qty) || 0) > 0 && String(b?.batch || '').toLowerCase().includes(q)));
    if (!matchQ) return false;
    if (!started || statusFilter === 'all') return true;
    const d = soDraftMap[m.id];
    const isChecked = Boolean(d && (d.checked || d.adjusted));
    if (statusFilter === 'diff') {
      if (!d) return false;
      const sys = _parseSoDec(getSoDisplaySystemStock(m, d, activeSoDate, pastMap));
      const phys = _parseSoDec(d.physicalStock);
      return Math.abs(phys - sys) > 1e-6;
    }
    return statusFilter === 'checked' ? isChecked : !isChecked;
  });

  const tbody = document.getElementById('so-table-tbody');
  if (!tbody) return;
  if (!filteredMeds.length) {
    tbody.innerHTML = `<tr><td colspan="9" class="py-6 text-center text-xs text-slate-400">Obat tidak ditemukan.</td></tr>`;
    renderSoPagerBar(tbody, 0);
    return;
  }

  const filterKey = `${started ? 1 : 0}|${q}|${statusFilter}|${activeSoDate}|${filteredMeds.length}`;
  if (_soPager.lastKey !== filterKey) {
    _soPager.lastKey = filterKey;
    _soPager.page = 1;
  }
  const totalPages = Math.max(1, Math.ceil(filteredMeds.length / _soPager.pageSize));
  if (_soPager.page > totalPages) _soPager.page = totalPages;
  const startIdx = (_soPager.page - 1) * _soPager.pageSize;
  const pageMeds = filteredMeds.slice(startIdx, startIdx + _soPager.pageSize);

  const htmlRows = [];
  for (let i = 0; i < pageMeds.length; i++) {
    const m = pageMeds[i];
    let draft = soDraftMap[m.id];
    const sysStock = _parseSoDec(getSoDisplaySystemStock(m, draft, activeSoDate, pastMap));
    if (!draft) {
      draft = { physicalStock: sysStock, checked: false, userEdited: false, notes: '', adjusted: false, lastSystemStock: sysStock, lastAdjustedStock: sysStock };
      if (started) soDraftMap[m.id] = draft;
    }
    const physStock = started ? _parseSoDec(draft.physicalStock) : sysStock;
    const variance = started ? Math.round((physStock - sysStock) * 10) / 10 : 0;
    const varClass = variance > 0 ? 'text-emerald-600' : variance < 0 ? 'text-rose-600' : 'text-slate-500';
    const isChecked = started && Boolean(draft.checked || draft.adjusted);
    const isAdjusted = started && Boolean(draft.adjusted);

    const rowBgClass = isChecked
      ? 'bg-emerald-50/70 dark:bg-emerald-950/25 transition-colors'
      : 'transition-colors';

    const checkCellHtml = !started
      ? `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">Terkunci</span>`
      : (isChecked
        ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300" title="Obat sudah dihitung SO">✓ Sudah SO</span>`
        : `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">Belum</span>`);

    const rowStatusBadge = !started
      ? ''
      : (isAdjusted
        ? `<span class="so-status-badge ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">Tersesuaikan</span>`
        : (isChecked
          ? `<span class="so-status-badge ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300">Sudah Di-SO</span>`
          : `<span class="so-status-badge ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">Belum SO</span>`));

    const disabledAttr = started ? '' : 'disabled';
    const actionBtnHtml = !started
      ? `<span class="text-[11px] text-slate-400">Klik Mulai SO</span>`
      : `<button type="button" onclick="markSingleSoChecked('${escapeJsAttr(m.id)}', this)" class="so-mark-btn px-2.5 py-1 rounded-lg text-xs font-semibold ${isChecked ? 'border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/40' : 'bg-emerald-600 hover:bg-emerald-700 text-white'}">${isChecked ? 'Tandai Ulang' : 'Tandai Sudah SO'}</button>`;

    htmlRows.push(`
      <tr data-so-med-id="${escapeHtml(m.id)}" class="${rowBgClass}">
        <td class="so-check-cell py-2.5 pr-2 text-center whitespace-nowrap">${checkCellHtml}</td>
        <td class="py-2.5 px-2 font-mono text-xs font-semibold text-center">${escapeHtml(m.sku)}</td>
        <td class="py-2.5 px-2 font-semibold text-left col-med-name">${escapeHtml(m.name)}${rowStatusBadge}</td>
        <td class="py-2.5 px-2 text-xs text-slate-600 dark:text-slate-300 text-center">${escapeHtml(m.unit || 'Strip')}</td>
        <td class="py-2.5 px-2 tabular-nums text-center">${_fmtSo1(sysStock)}</td>
        <td class="py-2.5 px-2 text-center">
          <input type="number" min="0" step="0.1" value="${physStock}" ${disabledAttr}
            oninput="onSoPhysicalChange('${escapeJsAttr(m.id)}', this.value, this)"
            class="w-20 text-right rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-bold tabular-nums disabled:opacity-50 disabled:cursor-not-allowed" />
        </td>
        <td class="so-var-cell py-2.5 px-2 tabular-nums font-bold ${varClass} text-center">${variance > 0 ? '+' + _fmtSo1(variance) : _fmtSo1(variance)}</td>
        <td class="py-2.5 px-2 text-center">
          <input type="text" value="${escapeHtml(started ? (draft.notes || '') : '')}" ${disabledAttr} oninput="onSoNotesChange('${escapeJsAttr(m.id)}', this.value, this)" placeholder="Catatan..."
            class="w-36 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs disabled:opacity-50 disabled:cursor-not-allowed" />
        </td>
        <td class="py-2.5 pl-2 text-center whitespace-nowrap">${actionBtnHtml}</td>
      </tr>
    `);
  }
  tbody.innerHTML = htmlRows.join('');
  renderSoPagerBar(tbody, filteredMeds.length);
}

