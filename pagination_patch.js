/**
 * pagination_patch.js - Paginasi DOM Berkecepatan Tinggi (50 / 100 / 200 baris/halaman)
 * Posisi bilah halaman selalu di bawah daftar/tabel obat, dan aman terhadap Stock Opname.
 */
(function () {
  const PAGE_SIZES = [50, 100, 200];

  const pagerState = {
    stockCard: { page: 1, pageSize: 50, lastKey: '' },
    recap: { page: 1, pageSize: 50, lastKey: '' },
    report: { page: 1, pageSize: 50, lastKey: '' },
    inventory: { page: 1, pageSize: 50, lastKey: '' },
    posCatalog: { page: 1, pageSize: 60, lastKey: '' },
    pareto: { page: 1, pageSize: 50, lastKey: '' },
    minmax: { page: 1, pageSize: 50, lastKey: '' },
    consumption: { page: 1, pageSize: 50, lastKey: '' },
    deathstock: { page: 1, pageSize: 50, lastKey: '' }
  };

  function ensurePagerBar(anchorEl, pagerKey, onChange) {
    if (!anchorEl) return null;
    const barId = `pager-bar-${pagerKey}`;
    let bar = document.getElementById(barId);
    if (!bar) {
      bar = document.createElement('div');
      bar.id = barId;
      bar.className = 'w-full clear-both flex flex-wrap items-center justify-between gap-2 pt-3 mt-2 border-t border-slate-200/70 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300';
    }
    const tableWrapper = anchorEl.closest('.overflow-x-auto');
    if (tableWrapper) {
      tableWrapper.insertAdjacentElement('afterend', bar);
    } else {
      anchorEl.insertAdjacentElement('afterend', bar);
    }
    bar._onChange = onChange;
    return bar;
  }

  function renderPagerBar(bar, pagerKey, totalItems) {
    if (!bar) return;
    const st = pagerState[pagerKey];
    const totalPages = Math.max(1, Math.ceil(totalItems / st.pageSize));
    if (st.page > totalPages) st.page = totalPages;
    if (st.page < 1) st.page = 1;

    if (totalItems === 0) {
      bar.innerHTML = '';
      return;
    }

    const startIdx = (st.page - 1) * st.pageSize + 1;
    const endIdx = Math.min(totalItems, st.page * st.pageSize);

    bar.innerHTML = `
      <div class="flex items-center gap-2">
        <span>Menampilkan <b>${startIdx.toLocaleString('id-ID')}–${endIdx.toLocaleString('id-ID')}</b> dari <b>${totalItems.toLocaleString('id-ID')}</b> baris</span>
        <select data-pager-size="${pagerKey}" class="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-semibold">
          ${PAGE_SIZES.map(sz => `<option value="${sz}" ${sz === st.pageSize ? 'selected' : ''}>${sz} / hal</option>`).join('')}
        </select>
      </div>
      <div class="flex items-center gap-1.5">
        <button type="button" data-pager-nav="${pagerKey}:first" ${st.page <= 1 ? 'disabled' : ''}
          class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">« Awal</button>
        <button type="button" data-pager-nav="${pagerKey}:prev" ${st.page <= 1 ? 'disabled' : ''}
          class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">‹ Sebelumnya</button>
        <span class="px-2 font-bold tabular-nums">Hal ${st.page.toLocaleString('id-ID')} / ${totalPages.toLocaleString('id-ID')}</span>
        <button type="button" data-pager-nav="${pagerKey}:next" ${st.page >= totalPages ? 'disabled' : ''}
          class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">Berikutnya ›</button>
        <button type="button" data-pager-nav="${pagerKey}:last" ${st.page >= totalPages ? 'disabled' : ''}
          class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">Akhir »</button>
      </div>
    `;

    const sel = bar.querySelector(`[data-pager-size="${pagerKey}"]`);
    if (sel) {
      sel.onchange = () => {
        st.pageSize = Number(sel.value) || 50;
        st.page = 1;
        if (typeof bar._onChange === 'function') bar._onChange();
      };
    }

    bar.querySelectorAll('[data-pager-nav]').forEach(btn => {
      btn.onclick = () => {
        const action = btn.getAttribute('data-pager-nav').split(':')[1];
        if (action === 'first') st.page = 1;
        if (action === 'prev') st.page = Math.max(1, st.page - 1);
        if (action === 'next') st.page = Math.min(totalPages, st.page + 1);
        if (action === 'last') st.page = totalPages;
        if (typeof bar._onChange === 'function') bar._onChange();
      };
    });
  }

  function slicePage(list, pagerKey, filterSignature) {
    const st = pagerState[pagerKey];
    if (st.lastKey !== filterSignature) {
      st.lastKey = filterSignature;
      st.page = 1;
    }
    const totalPages = Math.max(1, Math.ceil(list.length / st.pageSize));
    if (st.page > totalPages) st.page = totalPages;
    const start = (st.page - 1) * st.pageSize;
    return list.slice(start, start + st.pageSize);
  }

  // 1. Kartu Stok (sc-tbody) + Pencarian Nama Obat (Lazy / Kosong Awal agar Instan)
  
  function getDetailedStockTextSafe(med, rawStock) {
    if (typeof window.formatDetailedStockText === 'function') {
      return window.formatDetailedStockText(med, rawStock);
    }
    const stock = Math.max(0, Number(rawStock !== undefined ? rawStock : med?.stock) || 0);
    const sellUnit = String(med?.unit || 'Strip').trim() || 'Strip';
    const factor = parseInt(med?.unitConversion, 10) || 1;
    if (!med || factor <= 1) return `${stock.toLocaleString('id-ID')} ${sellUnit}`;
    const pUnit = String(med?.purchaseUnit || 'Box').trim() || 'Box';
    const boxes = Math.floor(stock / factor);
    const rem = stock % factor;
    if (boxes <= 0) return `${stock.toLocaleString('id-ID')} ${sellUnit}`;
    return rem === 0
      ? `${stock.toLocaleString('id-ID')} ${sellUnit} (${boxes.toLocaleString('id-ID')} ${pUnit})`
      : `${stock.toLocaleString('id-ID')} ${sellUnit} (${boxes.toLocaleString('id-ID')} ${pUnit} + ${rem.toLocaleString('id-ID')} ${sellUnit})`;
  }


  function getMedFefoBadgeHtmlSafe(med) {
    if (typeof window.getMedFefoBadgeHtml === 'function') {
      return window.getMedFefoBadgeHtml(med);
    }
    if (!med) return '';
    const batch = String(med.batch || '').trim();
    const edRaw = String(med.expiryDate || '').trim();
    if (!batch && !edRaw) return '';
    return `<p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">Batch: <span class="font-mono">${escapeHtml(batch || '-')}</span> • ED: <span class="tabular-nums">${escapeHtml(edRaw || '-')}</span></p>`;
  }

  function getDetailedStockSubHtmlSafe(med, rawStock) {
    if (typeof window.formatDetailedStockSubHtml === 'function') {
      return window.formatDetailedStockSubHtml(med, rawStock);
    }
    const stock = Math.max(0, Number(rawStock !== undefined ? rawStock : med?.stock) || 0);
    const sellUnit = String(med?.unit || 'Strip').trim() || 'Strip';
    const factor = parseInt(med?.unitConversion, 10) || 1;
    if (!med || factor <= 1) return '';
    const pUnit = String(med?.purchaseUnit || 'Box').trim() || 'Box';
    const boxes = Math.floor(stock / factor);
    const rem = stock % factor;
    const detail = rem === 0
      ? `${boxes.toLocaleString('id-ID')} ${escapeHtml(pUnit)}`
      : `${boxes.toLocaleString('id-ID')} ${escapeHtml(pUnit)} + ${rem.toLocaleString('id-ID')} ${escapeHtml(sellUnit)}`;
    return `<div class="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">${detail}</div>`;
  }
let lastStockCardQuery = '';

  window.onStockCardSearchInput = function () {
    pagerState.stockCard.page = 1;
    window.renderStockCard();
  };

  window.onStockCardDateFilterChange = function () {
    pagerState.stockCard.page = 1;
    window.renderStockCard();
  };

  window.renderStockCard = function () {
    const sel = document.getElementById('sc-medicine-select');
    if (!sel) return;
    const searchInp = document.getElementById('sc-medicine-search');
    const q = (searchInp?.value || '').toLowerCase().trim();
    const queryChanged = q !== lastStockCardQuery;
    lastStockCardQuery = q;

    const allMeds = Array.isArray(state.medicines) ? state.medicines : [];
    const matchingMeds = q
      ? allMeds.filter(m =>
          String(m.name || '').toLowerCase().includes(q) ||
          String(m.sku || '').toLowerCase().includes(q)
        )
      : allMeds;

    const prev = sel.value;
    const MAX_DROPDOWN_OPTIONS = 150;
    const displayMeds = matchingMeds.slice(0, MAX_DROPDOWN_OPTIONS);
    if (prev && !displayMeds.some(m => String(m.id) === String(prev))) {
      const selectedObj = matchingMeds.find(m => String(m.id) === String(prev));
      if (selectedObj) displayMeds.unshift(selectedObj);
    }

    if (!matchingMeds.length) {
      sel.innerHTML = `<option value="">-- Obat tidak ditemukan --</option>`;
      sel.value = '';
    } else {
      const placeholderText = q
        ? `-- Pilih Obat (${matchingMeds.length} cocok) --`
        : `-- Pilih Obat (${allMeds.length.toLocaleString('id-ID')} tersedia) --`;
      sel.innerHTML = `<option value="">${placeholderText}</option>` + displayMeds.map(m =>
        `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)} (${escapeHtml(m.sku)})</option>`
      ).join('');

      if (!queryChanged && prev && matchingMeds.some(m => String(m.id) === String(prev))) {
        sel.value = prev;
      } else if (q && matchingMeds.length === 1) {
        // Jika hasil ketik pencarian hanya 1 obat yang cocok, langsung pilih otomatis
        sel.value = matchingMeds[0].id;
      } else {
        sel.value = '';
      }
    }

    const med = sel.value ? matchingMeds.find(m => String(m.id) === String(sel.value)) : null;
    const tbody = document.getElementById('sc-tbody');
    const bar = ensurePagerBar(tbody, 'stockCard', () => window.renderStockCard());

    if (!med) {
      document.getElementById('sc-med-summary').innerHTML = '';
      const emptyMsg = !matchingMeds.length
        ? `Obat "${escapeHtml(searchInp?.value || '')}" tidak ditemukan.`
        : (q
            ? `Ditemukan ${matchingMeds.length} obat. Silakan pilih nama obat pada dropdown di atas untuk melihat kartu stok.`
            : 'Kartu stok siap. Silakan cari atau pilih nama obat pada dropdown di atas terlebih dahulu.');
      tbody.innerHTML = `<tr><td colspan="9" class="py-8 text-center text-xs text-slate-400">${emptyMsg}</td></tr>`;
      renderPagerBar(bar, 'stockCard', 0);
      return;
    }

    const movs = typeof getFilteredStockCardRows === 'function'
      ? getFilteredStockCardRows(med)
      : (typeof computeStockCardRows === 'function'
          ? computeStockCardRows(med)
          : (typeof getMovementsByMedicineId === 'function' ? getMovementsByMedicineId(med.id) : state.stockMovements.filter(mv => mv.medicineId === med.id))
              .sort((a, b) => String(b.timestamp || b.date).localeCompare(String(a.timestamp || a.date))));

    const allUnfilteredRows = (typeof computeStockCardRows === 'function') ? computeStockCardRows(med) : movs;
    const latestCardBalance = typeof window.getEffectiveMedicineStock === 'function'
      ? window.getEffectiveMedicineStock(med)
      : (allUnfilteredRows.length ? (Math.max(0, Number(allUnfilteredRows[0].computedBalance ?? allUnfilteredRows[0].balanceAfter) || 0)) : (Number(med.stock) || 0));

    document.getElementById('sc-med-summary').innerHTML = `
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
        <span class="text-[11px] text-slate-500">Obat Terpilih</span>
        <p class="text-sm font-extrabold truncate">${escapeHtml(med.name)} <span class="font-mono text-xs font-normal text-slate-500">(${escapeHtml(med.sku)})</span></p>
      </div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
        <span class="text-[11px] text-slate-500">Stok Saat Ini</span>
        <p class="text-base font-extrabold tabular-nums">${latestCardBalance} <span class="text-xs font-medium text-slate-500">${escapeHtml(med.unit || 'Unit')}</span></p>
        ${getDetailedStockSubHtmlSafe(med)}
        ${typeof formatMedicineBatchesBadgeHtml === 'function' ? formatMedicineBatchesBadgeHtml(med) : ''}
      </div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
        <span class="text-[11px] text-slate-500">Total Riwayat Mutasi</span>
        <p class="text-base font-extrabold tabular-nums">${allUnfilteredRows.length}</p>
      </div>
    `;

    if (!movs.length) {
      tbody.innerHTML = `<tr><td colspan="9" class="py-5 text-center text-xs text-slate-400">Belum ada mutasi.</td></tr>`;
      renderPagerBar(bar, 'stockCard', 0);
      return;
    }

    const scFrom = document.getElementById('sc-date-from')?.value || '';
    const scTo = document.getElementById('sc-date-to')?.value || '';
    const scType = document.getElementById('sc-type-filter')?.value || '';
    const pageRows = slicePage(movs, 'stockCard', `${med.id}:${scFrom}:${scTo}:${scType}:${movs.length}`);
    tbody.innerHTML = pageRows.map(mv => {
      const batchVal = mv.displayBatch ?? mv.batch ?? '-';
      const edVal = mv.displayEd ?? mv.expiryDate ?? '-';
      const distStaff = typeof resolveMovementDistributorAndStaff === 'function'
        ? resolveMovementDistributorAndStaff(mv)
        : { distributor: Number(mv.qtyIn) > 0 ? (mv.supplier || '-') : '-', staff: mv.staffName || '-' };
      const staffVal = mv.displayStaff ?? distStaff.staff;
      const txDetailVal = mv.displayTxType || (typeof window.formatDetailedStockCardTxType === 'function' ? window.formatDetailedStockCardTxType(mv) : (mv.type || '-'));
      return `
      <tr>
        <td class="py-2 px-3 text-xs tabular-nums whitespace-nowrap text-center">${escapeHtml(typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(mv.date) : mv.date)}</td>
        <td class="py-2 px-3 font-mono text-xs whitespace-nowrap text-center">${escapeHtml(mv.ref)}</td>
        <td class="py-2 px-3 text-xs font-semibold text-center">${escapeHtml(txDetailVal)}</td>
        <td class="py-2 px-3 text-xs font-medium text-slate-700 dark:text-slate-300 text-center">${escapeHtml(staffVal || '-')}</td>
        <td class="py-2 px-3 font-mono text-xs text-center">${escapeHtml(batchVal || '-')}</td>
        <td class="py-2 px-3 text-xs tabular-nums whitespace-nowrap text-center">${escapeHtml(edVal || '-')}</td>
        <td class="py-2 px-3 tabular-nums text-emerald-600 font-semibold text-center">${Number(mv.qtyIn) > 0 ? '+' + mv.qtyIn : '-'}</td>
        <td class="py-2 px-3 tabular-nums text-rose-600 font-semibold text-center">${Number(mv.qtyOut) > 0 ? '-' + mv.qtyOut : '-'}</td>
        <td class="py-2 px-3 tabular-nums font-bold text-center">${Number(mv.computedBalance ?? mv.balanceAfter) || 0}</td>
      </tr>
    `;
    }).join('');
    renderPagerBar(bar, 'stockCard', movs.length);
  };

  // 2. Rekap / Riwayat Transaksi (recap-table-body)
  const origRenderRecapsView = window.renderRecapsView;
  window.renderRecapsView = function () {
    const fromStr = document.getElementById('recap-date-from')?.value || '';
    const toStr = document.getElementById('recap-date-to')?.value || '';
    const bodyEl = document.getElementById('recap-table-body');
    const bar = ensurePagerBar(bodyEl, 'recap', () => window.renderRecapsView());

    if (activeRecapTab === 'sales') {
      document.querySelectorAll('.recap-tab-btn').forEach(btn => {
        const active = btn.getAttribute('data-recap-tab') === activeRecapTab;
        btn.className = `recap-tab-btn px-3 py-1.5 rounded-xl text-xs font-semibold transition ${active ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`;
      });

      const cardsEl = document.getElementById('recap-summary-cards');
      const headEl = document.getElementById('recap-table-head');
      const rows = state.transactions.filter(t => isDateInRange(t.date, fromStr, toStr));
      const retSum = typeof getSalesReturnsSummary === 'function'
        ? getSalesReturnsSummary(r => isDateInRange(r.date, fromStr, toStr))
        : { totalValue: 0, totalHpp: 0 };
      const omset = Math.max(0, rows.reduce((s, t) => s + (Number(t.total) || 0), 0) - (Number(retSum.totalValue) || 0));
      const hpp = Math.max(0, rows.reduce((s, t) => s + (Number(t.hppTotal) || 0), 0) - (Number(retSum.totalHpp) || 0));

      cardsEl.innerHTML = `
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Transaksi</span><p class="text-base font-extrabold tabular-nums">${rows.length.toLocaleString('id-ID')}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Omset</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(omset)}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Laba</span><p class="text-base font-extrabold text-emerald-600 tabular-nums">${formatRupiah(omset - hpp)}</p></div>
      `;

      headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">Tanggal</th><th class="py-2 px-3 text-center">Struk</th><th class="py-2 px-3 text-center">Pelanggan</th><th class="py-2 px-3 text-center">Petugas</th><th class="py-2 px-3 text-center">Metode</th><th class="py-2 px-3 text-center">Total</th><th class="py-2 px-3 text-center">Aksi</th></tr>`;
      if (!rows.length) {
        bodyEl.innerHTML = `<tr><td colspan="7" class="py-6 text-center text-xs text-slate-400">Tidak ada data.</td></tr>`;
        renderPagerBar(bar, 'recap', 0);
        return;
      }

      const pageRows = slicePage(rows, 'recap', `sales:${fromStr}:${toStr}:${rows.length}`);
      bodyEl.innerHTML = pageRows.map(t => `
        <tr>
          <td class="py-2 px-3 text-xs tabular-nums text-center">${escapeHtml(typeof formatSalesRecapDateTime === 'function' ? formatSalesRecapDateTime(t) : (typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(t.date) : t.date))}</td>
          <td class="py-2 px-3 font-mono text-xs font-semibold text-center">${escapeHtml(t.id)}</td>
          <td class="py-2 px-3 font-semibold text-center">${escapeHtml(t.customer || 'Umum')}</td>
          <td class="py-2 px-3 text-xs font-medium text-slate-700 dark:text-slate-300 text-center">${escapeHtml(t.staffName || state?.settings?.apotekerName || '-')}</td>
          <td class="py-2 px-3 text-xs text-center">${escapeHtml(t.paymentMethod || 'Tunai')}</td>
          <td class="py-2 px-3 font-bold tabular-nums text-center">${formatRupiah(t.total)}</td>
          <td class="py-2 px-3 whitespace-nowrap space-x-1 text-center">
            ${iconActionBtn('Rincian', 'text-sky-600', `openRecapDetailModal('sale', '${escapeHtml(t.id)}')`, ICON_DETAIL)}
            ${iconActionBtn('Edit', 'text-amber-600', `requestConfirmAction('Konfirmasi Edit Penjualan', 'Ubah data transaksi ${escapeHtml(t.id)}?', () => openEditSaleModal('${escapeHtml(t.id)}'), 'warning')`, ICON_EDIT)}
            ${iconActionBtn('Struk', 'text-indigo-600', `openReceiptModal('${escapeHtml(t.id)}')`, ICON_RECEIPT)}
            ${iconActionBtn('Hapus', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus Penjualan', 'Hapus transaksi ${escapeHtml(t.id)} dan kembalikan stok?', () => deleteSaleRecord('${escapeHtml(t.id)}'), 'danger')`, ICON_DELETE)}
          </td>
        </tr>
      `).join('');
      renderPagerBar(bar, 'recap', rows.length);
      return;
    }

    if (activeRecapTab === 'receiving') {
      document.querySelectorAll('.recap-tab-btn').forEach(btn => {
        const active = btn.getAttribute('data-recap-tab') === activeRecapTab;
        btn.className = `recap-tab-btn px-3 py-1.5 rounded-xl text-xs font-semibold transition ${active ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`;
      });

      const cardsEl = document.getElementById('recap-summary-cards');
      const headEl = document.getElementById('recap-table-head');
      const rows = state.receivings.filter(r => isDateInRange(r.date, fromStr, toStr));
      const units = rows.reduce((s, r) => s + (Number(r.totalQtyReceived) || 0), 0);
      const val = rows.reduce((s, r) => s + (Number(r.totalPurchaseValue) || 0), 0);

      cardsEl.innerHTML = `
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Faktur</span><p class="text-base font-extrabold tabular-nums">${rows.length.toLocaleString('id-ID')}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Unit</span><p class="text-base font-extrabold tabular-nums">${units.toLocaleString('id-ID')}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Nilai Beli</span><p class="text-base font-extrabold text-emerald-600 tabular-nums">${formatRupiah(val)}</p></div>
      `;

      headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">Tanggal</th><th class="py-2 px-3 text-center">No. Terima</th><th class="py-2 px-3 text-center">Faktur</th><th class="py-2 px-3 text-center">PBF</th><th class="py-2 px-3 text-center">Unit</th><th class="py-2 px-3 text-center">Nilai</th><th class="py-2 px-3 text-center">Aksi</th></tr>`;
      if (!rows.length) {
        bodyEl.innerHTML = `<tr><td colspan="7" class="py-6 text-center text-xs text-slate-400">Tidak ada data.</td></tr>`;
        renderPagerBar(bar, 'recap', 0);
        return;
      }

      const pageRows = slicePage(rows, 'recap', `receiving:${fromStr}:${toStr}:${rows.length}`);
      bodyEl.innerHTML = pageRows.map(r => `
        <tr>
          <td class="py-2 px-3 text-xs tabular-nums text-center">${escapeHtml(typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(r.date) : r.date)}</td>
          <td class="py-2 px-3 font-mono text-xs font-bold text-center">${escapeHtml(r.id)}</td>
          <td class="py-2 px-3 font-mono text-xs text-center">${escapeHtml(r.invoiceNo || '-')}</td>
          <td class="py-2 px-3 font-semibold text-center">${escapeHtml(r.supplier || '-')}</td>
          <td class="py-2 px-3 tabular-nums text-center">${Number(r.totalQtyReceived) || 0}</td>
          <td class="py-2 px-3 tabular-nums font-bold text-center">${formatRupiah(r.totalPurchaseValue)}</td>
          <td class="py-2 px-3 whitespace-nowrap space-x-1 text-center">
            ${iconActionBtn('Rincian', 'text-sky-600', `openRecapDetailModal('receiving', '${escapeHtml(r.id)}')`, ICON_DETAIL)}
            ${iconActionBtn('Edit', 'text-amber-600', `requestConfirmAction('Konfirmasi Edit Penerimaan', 'Ubah data penerimaan ${escapeHtml(r.id)}?', () => openEditRcvModal('${escapeHtml(r.id)}'), 'warning')`, ICON_EDIT)}
            ${iconActionBtn('Hapus', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus Penerimaan', 'Hapus data penerimaan ${escapeHtml(r.id)}?', () => deleteReceivingRecord('${escapeHtml(r.id)}'), 'danger')`, ICON_DELETE)}
          </td>
        </tr>
      `).join('');
      renderPagerBar(bar, 'recap', rows.length);
      return;
    }

    if (bar) bar.innerHTML = '';
    if (typeof origRenderRecapsView === 'function') origRenderRecapsView();
  };

  // 3. Tabel Stok Obat (inventory-tbody)
  window.renderInventoryTable = function () {
    const q = (document.getElementById('inv-search').value || '').toLowerCase().trim();
    const cat = document.getElementById('inv-category-filter').value;
    const statusFilter = document.getElementById('inv-status-filter').value;
    const priceModeFilter = document.getElementById('inv-pricemode-filter')?.value || '';

    const filtered = state.medicines.filter(m => {
      const st = getStockStatus(m).label;
      const pMode = m.priceMode === 'manual' ? 'manual' : 'auto';
      const matchQ = !q || String(m.name).toLowerCase().includes(q) || String(m.sku).toLowerCase().includes(q);
      const matchCat = !cat || m.category === cat;
      const matchSt = !statusFilter || st === statusFilter;
      const matchPm = !priceModeFilter || pMode === priceModeFilter;
      return matchQ && matchCat && matchSt && matchPm;
    });

    const tbody = document.getElementById('inventory-tbody');
    const bar = ensurePagerBar(tbody, 'inventory', () => window.renderInventoryTable());

    if (!filtered.length) {
      tbody.innerHTML = `<tr><td colspan="10" class="py-6 text-center text-xs text-slate-400">Tidak ada obat.</td></tr>`;
      renderPagerBar(bar, 'inventory', 0);
      return;
    }

    const ICON_STOCK_CARD = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"/></svg>`;
    const pageRows = slicePage(filtered, 'inventory', `${q}|${cat}|${statusFilter}|${priceModeFilter}|${filtered.length}`);
    const memInvById = new Map((Array.isArray(window.state?.medicines) ? window.state.medicines : []).map(x => [String(x.id), x]));
    tbody.innerHTML = pageRows.map(rawM => {
      const memM = memInvById.get(String(rawM.id));
      const baseMed = memM ? { ...rawM, ...memM, stock: Number(memM.stock ?? rawM.stock) || 0, batches: memM.batches || rawM.batches } : rawM;
      const effStock = typeof window.getEffectiveMedicineStock === 'function' ? window.getEffectiveMedicineStock(baseMed) : (Number(baseMed.stock) || 0);
      if (memM && Number(memM.stock) !== effStock) {
        memM.stock = effStock;
      }
      const m = { ...baseMed, stock: effStock };
      const st = getStockStatus(m);
      const isManual = String(m.priceMode || '').toLowerCase() === 'manual';
      const modeBadge = isManual
        ? `<span class="inline-block mt-0.5 px-1.5 py-0.2 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">Manual</span>`
        : `<span class="inline-block mt-0.5 px-1.5 py-0.2 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">Otomatis</span>`;
      const noteHtml = String(m.notes || '').trim()
        ? `<div class="text-[11px] font-normal text-slate-500 dark:text-slate-400 mt-0.5">${escapeHtml(String(m.notes).trim())}</div>`
        : '';
      return `
        <tr>
          <td class="py-2.5 pr-2 font-mono text-xs font-semibold text-center">${escapeHtml(m.sku)}</td>
          <td class="py-2.5 px-2 font-semibold text-slate-900 dark:text-white text-left col-med-name">
            <div>${escapeHtml(m.name)}</div>
            ${noteHtml}
          </td>
          <td class="py-2.5 px-2 text-xs text-center">${escapeHtml(m.category || '-')}</td>
          <td class="py-2.5 px-2 text-xs text-center">
            <div>${escapeHtml(m.unit || 'Strip')}</div>
            ${(parseInt(m.unitConversion, 10) || 1) > 1 ? `<div class="text-[10px] text-slate-400">1 ${escapeHtml(m.purchaseUnit || 'Box')} = ${parseInt(m.unitConversion, 10)} ${escapeHtml(m.unit || 'Strip')}</div>` : ''}
          </td>
          <td class="py-2.5 px-2 font-bold tabular-nums text-center">
            <div>${effStock.toLocaleString('id-ID')} <span class="text-[11px] font-semibold text-slate-500 dark:text-slate-400">${escapeHtml(m.unit || 'Strip')}</span></div>
            ${getDetailedStockSubHtmlSafe(m, effStock)}
          </td>
          <td class="py-2.5 px-2 tabular-nums text-xs text-center">${formatRupiah(m.buyPrice)}</td>
          <td class="py-2.5 px-2 tabular-nums text-center">
            <div class="font-bold text-brand-700 dark:text-brand-400">${formatRupiah(m.sellPrice)}</div>
            <div>${modeBadge}</div>
          </td>
          <td class="py-2.5 px-2 text-xs tabular-nums text-center">${escapeHtml(typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(m.expiryDate) : (m.expiryDate || '-'))}</td>
          <td class="py-2.5 px-2 text-center"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold ${st.badgeClass}">${st.label}</span></td>
          <td class="py-2.5 pl-2 whitespace-nowrap space-x-1 text-left col-med-name">
            ${iconActionBtn('Kartu Stok', 'text-emerald-600', `openMedicineStockCard('${escapeHtml(m.id)}')`, ICON_STOCK_CARD)}
            ${iconActionBtn('Edit', 'text-sky-600', `requestConfirmAction('Konfirmasi Ubah Obat', 'Buka form ubah/edit untuk ${escapeHtml(m.name)} (${escapeHtml(m.sku)})?', () => openMedicineModal('${escapeHtml(m.id)}'), 'warning')`, ICON_EDIT)}
            ${iconActionBtn('Hapus', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus Obat', 'Hapus obat ${escapeHtml(m.name)} (${escapeHtml(m.sku)})?', () => deleteMedicine('${escapeHtml(m.id)}'), 'danger')`, ICON_DELETE)}
          </td>
        </tr>
      `;
    }).join('');
    renderPagerBar(bar, 'inventory', filtered.length);
  };

  // 4. Katalog Kasir (pos-catalog-grid) - bilah halaman selalu di bawah daftar obat
  window.renderPosCatalog = function () {
    if (typeof window.syncCartPricesWithMedicines === 'function') {
      window.syncCartPricesWithMedicines();
    }
    const q = (document.getElementById('pos-search-input').value || '').toLowerCase().trim();
    const cat = document.getElementById('pos-category-filter').value;
    const grid = document.getElementById('pos-catalog-grid');
    const bar = ensurePagerBar(grid, 'posCatalog', () => window.renderPosCatalog());

    const filtered = state.medicines.filter(m => {
      const matchCat = !cat || m.category === cat;
      const matchQ = !q ||
        String(m.name).toLowerCase().includes(q) ||
        String(m.sku).toLowerCase().includes(q) ||
        String(m.notes || '').toLowerCase().includes(q) ||
        String(m.category).toLowerCase().includes(q);
      return matchCat && matchQ;
    });

    if (!filtered.length) {
      grid.innerHTML = `<div class="col-span-full py-8 text-center text-xs text-slate-400">Obat tidak ditemukan.</div>`;
      renderPagerBar(bar, 'posCatalog', 0);
      return;
    }

    const pageRows = slicePage(filtered, 'posCatalog', `${q}|${cat}|${filtered.length}`);
    grid.innerHTML = pageRows.map(m => {
      const stock = typeof window.getEffectiveMedicineStock === 'function' ? window.getEffectiveMedicineStock(m) : (Number(m.stock) || 0);
      const disabled = stock <= 0;
      return `
        <div class="rounded-xl border border-slate-200 dark:border-slate-800 p-3 flex flex-col justify-between gap-2.5 bg-slate-50/50 dark:bg-slate-800/30">
          <div>
            <div class="flex items-center justify-between gap-1">
              <span class="font-mono text-[11px] text-slate-500">${escapeHtml(m.sku)}</span>
              <span class="text-[11px] font-semibold px-2 py-0.5 rounded-full ${stock > 0 ? 'bg-brand-100 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300' : 'bg-rose-100 text-rose-700'}">
                Stok: ${escapeHtml(getDetailedStockTextSafe(m, stock))}
              </span>
            </div>
            <p class="text-sm font-bold text-slate-900 dark:text-white mt-1 line-clamp-1">${escapeHtml(m.name)}</p>
            ${String(m.notes || '').trim() ? `<p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">Catatan: ${escapeHtml(String(m.notes).trim())}</p>` : ''}
            ${getMedFefoBadgeHtmlSafe(m)}
          </div>
          <div class="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-slate-800">
            <span class="text-sm font-extrabold text-brand-700 dark:text-brand-400 tabular-nums">${formatRupiah(m.sellPrice)}</span>
            <button type="button" ${disabled ? 'disabled' : `onclick="addToCart('${escapeHtml(m.id)}')"`}
              class="px-3 py-1 rounded-lg text-xs font-semibold ${disabled ? 'bg-slate-200 dark:bg-slate-700 text-slate-400 cursor-not-allowed' : 'bg-brand-600 hover:bg-brand-700 text-white'}">
              ${disabled ? 'Habis' : '+ Pilih'}
            </button>
          </div>
        </div>
      `;
    }).join('');
    renderPagerBar(bar, 'posCatalog', filtered.length);
  };

  // 5. Analisis Data (Pareto, Stok Min/Maks, Perencanaan Metode Konsumsi, Death Stock)
  window.renderParetoAndMinMax = function () {
    if (typeof syncMinMaxParamInputsFromSettings === 'function') syncMinMaxParamInputsFromSettings();
    const curTab = (typeof activeAnalysisTab === 'string' && activeAnalysisTab) ? activeAnalysisTab : 'pareto';
    const tabTitleMap = {
      pareto: 'Analisis Pareto',
      minmax: 'Analisis Stok Minimal dan Maksimal',
      consumption: 'Analisis Perencanaan Obat (Metode Konsumsi)',
      deathstock: 'Analisis Death Stock'
    };
    const subTitleEl = document.getElementById('analysis-sub-title');
    if (subTitleEl) {
      subTitleEl.textContent = tabTitleMap[curTab] || 'Analisis Pareto';
    }
    document.querySelectorAll('.analysis-tab-btn').forEach(btn => {
      const t = btn.getAttribute('data-analysis-tab');
      const isActive = t === curTab;
      btn.className = isActive
        ? 'analysis-tab-btn px-3 py-1.5 rounded-xl text-xs font-semibold transition bg-emerald-600 text-white shadow-sm'
        : 'analysis-tab-btn px-3 py-1.5 rounded-xl text-xs font-semibold transition bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700';
    });
    const panels = {
      pareto: document.getElementById('analysis-panel-pareto'),
      minmax: document.getElementById('analysis-panel-minmax'),
      consumption: document.getElementById('analysis-panel-consumption'),
      deathstock: document.getElementById('analysis-panel-deathstock')
    };
    Object.entries(panels).forEach(([key, el]) => {
      if (el) el.classList.toggle('hidden', key !== curTab);
    });

    // Tab 1: Analisis Pareto
    const pq = (document.getElementById('pareto-search-input')?.value || '').toLowerCase().trim();
    const pMode = document.getElementById('pareto-period-select')?.value || 'all';
    const pFrom = document.getElementById('pareto-date-from')?.value || '';
    const pTo = document.getElementById('pareto-date-to')?.value || '';
    const allParetoRows = typeof getParetoRankedRows === 'function'
      ? getParetoRankedRows({ periodMode: pMode, startIso: pFrom, endIso: pTo })
      : [];
    if (typeof updateParetoSummaryBanner === 'function') {
      updateParetoSummaryBanner(allParetoRows, pMode, pFrom, pTo);
    }
    const paretoRows = pq
      ? allParetoRows.filter(r =>
          String(r.name || '').toLowerCase().includes(pq) ||
          String(r.sku || '').toLowerCase().includes(pq) ||
          String(r.abcClass || '').toLowerCase() === pq
        )
      : allParetoRows;

    const paretoBody = document.getElementById('pareto-tbody');
    const paretoBar = ensurePagerBar(paretoBody, 'pareto', () => window.renderParetoAndMinMax());

    if (paretoBody) {
      if (!paretoRows.length) {
        paretoBody.innerHTML = `<tr><td colspan="8" class="py-5 text-center text-xs text-slate-400">Tidak ada data Pareto pada periode ini.</td></tr>`;
        renderPagerBar(paretoBar, 'pareto', 0);
      } else {
        const pSlice = slicePage(paretoRows, 'pareto', `pareto:${pMode}:${pFrom}:${pTo}:${pq}:${paretoRows.length}`);
        paretoBody.innerHTML = pSlice.map(r => {
          const unitLbl = r.unit || 'Strip';
          const retBadge = (Number(r.returnQty) || 0) > 0
            ? `<div class="text-[10px] font-medium text-rose-600 dark:text-rose-400">Retur: -${Number(r.returnQty).toLocaleString('id-ID')} ${escapeHtml(unitLbl)} (-${formatRupiah(r.returnValue)})</div>`
            : '';
          return `
            <tr>
              <td class="py-2 pr-2 text-xs tabular-nums text-center">${r.rank}</td>
              <td class="py-2 px-2 font-mono text-xs text-center">${escapeHtml(r.sku)}</td>
              <td class="py-2 px-2 font-semibold text-left col-med-name">
                <div>${escapeHtml(r.name)}</div>
                ${retBadge}
              </td>
              <td class="py-2 px-2 text-xs text-slate-600 dark:text-slate-300 text-center">${escapeHtml(unitLbl)}</td>
              <td class="py-2 px-2 tabular-nums text-center">${Number(r.qty || 0).toLocaleString('id-ID')} ${escapeHtml(unitLbl)}</td>
              <td class="py-2 px-2 tabular-nums font-bold text-center">${formatRupiah(r.value)}</td>
              <td class="py-2 px-2 tabular-nums text-xs text-center">${Number(r.cumPct || 0).toFixed(1)}%</td>
              <td class="py-2 pl-2 text-center"><span class="px-2 py-0.5 rounded-full text-xs font-bold ${r.badge}">${r.abcClass}</span></td>
            </tr>
          `;
        }).join('');
        renderPagerBar(paretoBar, 'pareto', paretoRows.length);
      }
    }

    // Tab 2: Analisis Stok Minimal dan Maksimal (dihitung otomatis dengan rumus via getEffectiveMinMax)
    const mq = (document.getElementById('minmax-search-input')?.value || '').toLowerCase().trim();
    const minmaxBody = document.getElementById('minmax-tbody');
    const minmaxBar = ensurePagerBar(minmaxBody, 'minmax', () => window.renderParetoAndMinMax());

    if (minmaxBody) {
      const allMeds = Array.isArray(state.medicines) ? state.medicines : [];
      const meds = mq
        ? allMeds.filter(m =>
            String(m.name || '').toLowerCase().includes(mq) ||
            String(m.sku || '').toLowerCase().includes(mq)
          )
        : allMeds;

      if (!meds.length) {
        minmaxBody.innerHTML = `<tr><td colspan="9" class="py-5 text-center text-xs text-slate-400">Tidak ada data obat.</td></tr>`;
        renderPagerBar(minmaxBar, 'minmax', 0);
      } else {
        const spInfoMap = typeof getActiveSpInfoMap === 'function' ? getActiveSpInfoMap() : new Map();
        const mSlice = slicePage(meds, 'minmax', `minmax:${mq}:${meds.length}`);
        minmaxBody.innerHTML = mSlice.map(m => {
          const stock = Number(m.stock) || 0;
          const unitLbl = typeof getMedSellUnitName === 'function' ? getMedSellUnitName(m) : (m.sellUnit || m.unit || 'Strip');
          const mm = typeof getEffectiveMinMax === 'function'
            ? getEffectiveMinMax(m)
            : { minStock: 0, maxStock: 0, isComplete: false, avgDailySales: 0, leadTimeDays: 3, missingNote: '' };
          const minS = Number(mm.minStock) || 0;
          const maxS = Number(mm.maxStock) || 0;
          const st = typeof getStockStatus === 'function'
            ? getStockStatus(m)
            : { label: 'Aman', badgeClass: 'bg-emerald-100 text-emerald-700' };
          const rec = (minS > 0 && stock <= minS) ? Math.max(1, maxS - stock) : 0;
          const activeSpList = typeof getActiveSpInfoForMedicine === 'function'
            ? getActiveSpInfoForMedicine(m, spInfoMap)
            : [];
          const spBadgeHtml = activeSpList.length
            ? `<div class="mt-1 flex flex-wrap items-center gap-1">${activeSpList.map(sp =>
                `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${sp.isDraft ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300' : 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300'}">Sudah di SP: ${escapeHtml(sp.label)} (${escapeHtml(sp.statusText)})</span>`
              ).join('')}</div>`
            : '';
          const formulaSub = (mm.avgDailySales > 0)
            ? `<div class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Rata-rata: ${Number(mm.avgDailySales).toFixed(2)} ${escapeHtml(unitLbl)}/hr • LT: ${mm.leadTimeDays} hr • SS: ${mm.safetyStock ?? 0} ${escapeHtml(unitLbl)} (${mm.safetyDays ?? 2} hr) • Siklus: ${mm.cycleDays ?? 14} hr</div>`
            : '';
          const noteHtml = mm.missingNote
            ? `<div class="text-[11px] text-amber-600 dark:text-amber-400 mt-0.5">${escapeHtml(mm.missingNote)}</div>`
            : '';
          const reorderBtnClass = rec > 0
            ? 'bg-brand-600 hover:bg-brand-700 text-white shadow-sm'
            : 'bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200';
          return `
            <tr>
              <td class="py-2.5 px-2 font-mono text-xs font-semibold align-middle text-center">${escapeHtml(m.sku)}</td>
              <td class="py-2.5 px-2 font-semibold align-middle text-left col-med-name">
                <div>${escapeHtml(m.name)}</div>
                ${formulaSub}
                ${noteHtml}
                ${spBadgeHtml}
              </td>
              <td class="py-2.5 px-2 text-xs text-slate-600 dark:text-slate-300 align-middle text-center">${escapeHtml(unitLbl)}</td>
              <td class="py-2.5 px-2 tabular-nums font-bold align-middle text-center">${stock.toLocaleString('id-ID')} ${escapeHtml(unitLbl)}</td>
              <td class="py-2.5 px-2 tabular-nums align-middle text-center">${minS > 0 ? `${minS.toLocaleString('id-ID')} ${escapeHtml(unitLbl)}` : '-'}</td>
              <td class="py-2.5 px-2 tabular-nums align-middle text-center">${maxS > 0 ? `${maxS.toLocaleString('id-ID')} ${escapeHtml(unitLbl)}` : '-'}</td>
              <td class="py-2.5 px-2 align-middle text-center"><span class="inline-block px-2 py-0.5 rounded-full text-xs font-bold ${st.badgeClass}">${escapeHtml(st.label)}</span></td>
              <td class="py-2.5 px-2 text-center tabular-nums font-bold align-middle ${rec > 0 ? 'text-amber-600' : 'text-slate-400'}">${rec > 0 ? '+' + rec.toLocaleString('id-ID') + ' ' + escapeHtml(unitLbl) : '-'}</td>
              <td class="py-2.5 px-2 align-middle text-center">
                <button type="button" onclick="reorderSingleMedicineToSp('${escapeHtml(m.id)}')"
                  class="inline-flex items-center justify-center px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${reorderBtnClass}">
                  Reorder
                </button>
              </td>
            </tr>
          `;
        }).join('');
        renderPagerBar(minmaxBar, 'minmax', meds.length);
      }
    }

    // Tab 3: Analisis Perencanaan Obat (Metode Konsumsi)
    const consBody = document.getElementById('consumption-tbody');
    const consBar = ensurePagerBar(consBody, 'consumption', () => window.renderParetoAndMinMax());
    if (consBody) {
      const cq = (document.getElementById('consumption-search-input')?.value || '').toLowerCase().trim();
      const leadMonths = Math.max(1, Number(document.getElementById('consumption-lead-months')?.value) || 1);
      const bufferPct = Math.max(0, Number(document.getElementById('consumption-buffer-pct')?.value) || 0);

      const consRows = typeof computeConsumptionAnalysisRows === 'function'
        ? computeConsumptionAnalysisRows(cq)
        : [];

      if (!consRows.length) {
        consBody.innerHTML = `<tr><td colspan="9" class="py-5 text-center text-xs text-slate-400">Tidak ada data perencanaan obat.</td></tr>`;
        renderPagerBar(consBar, 'consumption', 0);
      } else {
        const spInfoMap = typeof getActiveSpInfoMap === 'function' ? getActiveSpInfoMap() : new Map();
        const cSlice = slicePage(consRows, 'consumption', `consumption:${cq}:${leadMonths}:${bufferPct}:${consRows.length}`);
        consBody.innerHTML = cSlice.map(r => {
          const unitLbl = r.unitLbl || 'Strip';
          const activeSpList = typeof getActiveSpInfoForMedicine === 'function'
            ? getActiveSpInfoForMedicine(r.med, spInfoMap)
            : [];
          const spBadgeHtml = activeSpList.length
            ? `<div class="mt-1 flex flex-wrap items-center gap-1">${activeSpList.map(sp =>
                `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${sp.isDraft ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300' : 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300'}">Sudah di SP: ${escapeHtml(sp.label)} (${escapeHtml(sp.statusText)})</span>`
              ).join('')}</div>`
            : '';
          const subFormula = r.soldQty > 0
            ? `<div class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Periode: ${r.leadMonths} bln • Buffer: ${r.bufferPct}% • Basis: ${Math.round(r.activeDays)} hr</div>`
            : `<div class="text-[11px] text-amber-600 dark:text-amber-400 mt-0.5">Data kurang: belum ada riwayat penjualan bersih.</div>`;
          const orderBtnClass = r.orderPlan > 0
            ? 'bg-brand-600 hover:bg-brand-700 text-white shadow-sm'
            : 'bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200';
          return `
            <tr>
              <td class="py-2.5 px-2 font-mono text-xs font-semibold align-middle text-center">${escapeHtml(r.sku)}</td>
              <td class="py-2.5 px-2 font-semibold align-middle text-left col-med-name">
                <div>${escapeHtml(r.name)}</div>
                ${subFormula}
                ${spBadgeHtml}
              </td>
              <td class="py-2.5 px-2 text-xs text-slate-600 dark:text-slate-300 align-middle text-center">${escapeHtml(unitLbl)}</td>
              <td class="py-2.5 px-2 tabular-nums align-middle text-center">${r.soldQty.toLocaleString('id-ID')} ${escapeHtml(unitLbl)}</td>
              <td class="py-2.5 px-2 tabular-nums align-middle text-center">${r.avgPerMonth > 0 ? Number(r.avgPerMonth).toFixed(1) + ' ' + escapeHtml(unitLbl) : '-'}</td>
              <td class="py-2.5 px-2 tabular-nums font-semibold align-middle text-center">${r.totalNeed > 0 ? r.totalNeed.toLocaleString('id-ID') + ' ' + escapeHtml(unitLbl) : '-'}</td>
              <td class="py-2.5 px-2 tabular-nums font-bold align-middle text-center">${r.curStock.toLocaleString('id-ID')} ${escapeHtml(unitLbl)}</td>
              <td class="py-2.5 px-2 text-center tabular-nums font-bold align-middle ${r.orderPlan > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}">${r.orderPlan > 0 ? '+' + r.orderPlan.toLocaleString('id-ID') + ' ' + escapeHtml(unitLbl) : '-'}</td>
              <td class="py-2.5 px-2 align-middle text-center">
                <button type="button" onclick="orderSingleConsumptionItemToSp('${escapeHtml(r.id)}', ${r.orderPlan})"
                  class="inline-flex items-center justify-center px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${orderBtnClass}">
                  Reorder
                </button>
              </td>
            </tr>
          `;
        }).join('');
        renderPagerBar(consBar, 'consumption', consRows.length);
      }
    }

    // Tab 4: Analisis Death Stock
    const dsBody = document.getElementById('deathstock-tbody');
    const dsBar = ensurePagerBar(dsBody, 'deathstock', () => window.renderParetoAndMinMax());
    if (dsBody) {
      const dq = (document.getElementById('deathstock-search-input')?.value || '').toLowerCase().trim();
      const minIdleDays = Math.max(1, Number(document.getElementById('deathstock-days-select')?.value) || 90);
      const dsRows = typeof computeDeathStockRows === 'function'
        ? computeDeathStockRows(dq, minIdleDays)
        : [];
      const dsInfoEl = document.getElementById('deathstock-summary-info');
      if (dsInfoEl) {
        const totalDeadVal = dsRows.reduce((s, r) => s + (Number(r.deadValue) || 0), 0);
        dsInfoEl.textContent = `${dsRows.length.toLocaleString('id-ID')} item • Total Nilai Stok Mati: ${formatRupiah(totalDeadVal)}`;
      }

      if (!dsRows.length) {
        dsBody.innerHTML = `<tr><td colspan="7" class="py-5 text-center text-xs text-slate-400">Tidak ada obat kategori Death Stock untuk batas ${minIdleDays} hari.</td></tr>`;
        renderPagerBar(dsBar, 'deathstock', 0);
      } else {
        const dSlice = slicePage(dsRows, 'deathstock', `deathstock:${dq}:${minIdleDays}:${dsRows.length}`);
        dsBody.innerHTML = dSlice.map(r => {
          const lastTrxLbl = r.hasSaleRecord
            ? (typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(r.lastSaleDate) : r.lastSaleDate)
            : 'Belum pernah terjual';
          const idleLbl = r.hasSaleRecord ? `${r.idleDays.toLocaleString('id-ID')} hari` : '-';
          return `
            <tr>
              <td class="py-2.5 px-2 font-mono text-xs font-semibold align-middle text-center">${escapeHtml(r.sku)}</td>
              <td class="py-2.5 px-2 font-semibold align-middle text-left col-med-name">
                <div>${escapeHtml(r.name)}</div>
              </td>
              <td class="py-2.5 px-2 text-xs text-slate-600 dark:text-slate-300 align-middle text-center">${escapeHtml(r.unitLbl)}</td>
              <td class="py-2.5 px-2 tabular-nums font-bold align-middle text-center">${r.stockQty.toLocaleString('id-ID')} ${escapeHtml(r.unitLbl)}</td>
              <td class="py-2.5 px-2 text-xs tabular-nums align-middle text-center">${escapeHtml(lastTrxLbl)}</td>
              <td class="py-2.5 px-2 tabular-nums font-semibold ${r.hasSaleRecord ? 'text-rose-600 dark:text-rose-400' : 'text-slate-400'} align-middle text-center">${idleLbl}</td>
              <td class="py-2.5 px-2 tabular-nums font-bold align-middle text-center">${formatRupiah(r.deadValue)}</td>
            </tr>
          `;
        }).join('');
        renderPagerBar(dsBar, 'deathstock', dsRows.length);
      }
    }
  };

  // 6. Batch & FEFO dengan Pencarian Obat & Paginasi
  pagerState.fefo = { page: 1, pageSize: 50, lastKey: '' };
  window.renderFefoView = function () {
    const tbody = document.getElementById('fefo-tbody');
    if (!tbody) return;
    const bar = ensurePagerBar(tbody, 'fefo', () => window.renderFefoView());
    const q = (document.getElementById('fefo-search-input')?.value || '').toLowerCase().trim();
    const filter = document.getElementById('fefo-filter-select')?.value || 'all';
    const expanded = typeof expandMedicineFefoBatchRows === 'function'
      ? expandMedicineFefoBatchRows(state.medicines)
      : (Array.isArray(state.medicines) ? state.medicines : []).map(m => {
          const todayMs = new Date(getTodayISO() + 'T00:00:00').getTime();
          const expStr = m.expiryDate || getDaysFromNowISO(365);
          const daysLeft = Math.ceil((new Date(expStr + 'T00:00:00').getTime() - todayMs) / 86400000);
          return { ...m, expiryDate: expStr, daysLeft };
        }).sort((a, b) => a.daysLeft - b.daysLeft);

    const hasEd = (item) => {
      const edStr = String(item?.expiryDate || '').trim();
      if (!edStr || edStr === '-') return false;
      if (item && item.hasRealEd === false) return false;
      return Number.isFinite(Number(item?.daysLeft)) && Number(item?.daysLeft) < 900000;
    };

    const rows = expanded
      .filter(item => {
        if (filter === 'critical' && !(hasEd(item) && item.daysLeft <= 90)) return false;
        if (filter === 'warning' && !(hasEd(item) && item.daysLeft > 90 && item.daysLeft <= 180)) return false;
        if (!q) return true;
        return (
          String(item.name || '').toLowerCase().includes(q) ||
          String(item.sku || '').toLowerCase().includes(q) ||
          String(item.batch || '').toLowerCase().includes(q)
        );
      });

    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="7" class="py-6 text-center text-xs text-slate-400">Tidak ada data batch pada filter ini.</td></tr>`;
      renderPagerBar(bar, 'fefo', 0);
      return;
    }

    const pageRows = slicePage(rows, 'fefo', `fefo:${q}:${filter}:${rows.length}`);
    tbody.innerHTML = pageRows.map(r => {
      const validEd = hasEd(r);
      const isExpired = validEd && r.daysLeft < 0;
      const isCrit = validEd && r.daysLeft <= 90;
      const isWarn = validEd && r.daysLeft > 90 && r.daysLeft <= 180;
      const badgeClass = !validEd
        ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
        : (isExpired || isCrit)
          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
          : isWarn
            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
            : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300';
      const statusLabel = !validEd ? 'Tanpa ED' : isExpired ? 'Kadaluwarsa' : isCrit ? 'Kritis' : isWarn ? 'Waspada' : 'Aman';
      const edText = validEd
        ? (typeof formatDateDDMMYYYY === 'function' ? (formatDateDDMMYYYY(r.expiryDate) || '-') : (r.expiryDate || '-'))
        : '-';
      const daysText = validEd ? `${r.daysLeft} hari` : '-';
      return `
        <tr>
          <td class="py-2 pr-2 font-mono text-xs font-semibold text-center">${escapeHtml(r.sku)}</td>
          <td class="py-2 px-2 font-semibold text-left col-med-name">${escapeHtml(r.name)}</td>
          <td class="py-2 px-2 font-mono text-xs text-center">${escapeHtml(r.batch || '-')}</td>
          <td class="py-2 px-2 text-xs tabular-nums text-center">${escapeHtml(edText)}</td>
          <td class="py-2 px-2 tabular-nums font-bold text-center">${escapeHtml(daysText)}</td>
          <td class="py-2 px-2 tabular-nums font-bold text-center">${Number(r.stock) || 0}</td>
          <td class="py-2 pl-2 text-center"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold ${badgeClass}">${statusLabel}</span></td>
        </tr>
      `;
    }).join('');
    renderPagerBar(bar, 'fefo', rows.length);
  };


  // 7. Menu Laporan (report-table-body) dengan Paginasi Halaman (50 / 100 / 200 baris/halaman)
  window.renderActiveReport = function () {
    if (typeof populateReportYearFilter === 'function') populateReportYearFilter();

    document.querySelectorAll('.report-tab-btn').forEach(btn => {
      const active = btn.getAttribute('data-report-tab') === activeReportTab;
      btn.className = `report-tab-btn px-3 py-1.5 rounded-xl text-xs font-semibold transition ${active ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`;
    });

    const dateFrom = document.getElementById('rep-date-from')?.value || '';
    const dateTo = document.getElementById('rep-date-to')?.value || '';
    const yearFilter = document.getElementById('rep-year-filter')?.value || '';
    const q = (document.getElementById('rep-search-filter')?.value || '').toLowerCase().trim();

    const cardsEl = document.getElementById('report-summary-cards');
    const headEl = document.getElementById('report-table-head');
    const bodyEl = document.getElementById('report-table-body');
    const footEl = document.getElementById('report-table-foot');
    const headingEl = document.getElementById('report-active-heading');
    const countEl = document.getElementById('report-row-count');
    const bar = ensurePagerBar(bodyEl, 'report', () => window.renderActiveReport());

    if (activeReportTab === 'so') {
      headingEl.textContent = 'Hasil Stock Opname';
      const rawSo = (state.stockOpnames || []).filter(s => {
        const okDate = isDateInRange(s.date, dateFrom, dateTo);
        const okYear = !yearFilter || String(s.date || '').startsWith(yearFilter);
        const okQ = !q || String(s.medicineName || '').toLowerCase().includes(q) || String(s.sku || '').toLowerCase().includes(q);
        return okDate && okYear && okQ;
      });
      const rows = typeof dedupeReportRows === 'function'
        ? dedupeReportRows(rawSo, r => r.id ? `id:${r.id}` : `${r.date}|${r.medicineId || r.sku}|${r.systemStock}|${r.physicalStock}|${r.variance}|${r.notes || ''}`)
        : rawSo;

      const totSys = rows.reduce((a, r) => a + (Number(r.systemStock) || 0), 0);
      const totPhys = rows.reduce((a, r) => a + (Number(r.physicalStock) || 0), 0);
      const totVar = rows.reduce((a, r) => a + (Number(r.variance) || 0), 0);
      const totImp = rows.reduce((a, r) => a + (Number(r.valueImpact) || 0), 0);

      cardsEl.innerHTML = `
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Item</span><p class="text-base font-extrabold tabular-nums">${rows.length.toLocaleString('id-ID')}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Sistem</span><p class="text-base font-extrabold tabular-nums">${totSys.toLocaleString('id-ID')}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Fisik</span><p class="text-base font-extrabold tabular-nums">${totPhys.toLocaleString('id-ID')}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Dampak</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(totImp)}</p></div>
      `;

      headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">Tanggal</th><th class="py-2 px-3 text-center">SKU</th><th class="py-2 px-3 text-left col-med-name">Obat</th><th class="py-2 px-3 text-center">Sistem</th><th class="py-2 px-3 text-center">Fisik</th><th class="py-2 px-3 text-center">Selisih</th><th class="py-2 px-3 text-center">Dampak</th></tr>`;
      if (!rows.length) {
        bodyEl.innerHTML = `<tr><td colspan="7" class="py-6 text-center text-xs text-slate-400">Tidak ada data.</td></tr>`;
        renderPagerBar(bar, 'report', 0);
      } else {
        const pageRows = slicePage(rows, 'report', `so:${dateFrom}:${dateTo}:${yearFilter}:${q}:${rows.length}`);
        bodyEl.innerHTML = pageRows.map(r => `
          <tr>
            <td class="py-2 px-3 text-xs tabular-nums text-center">${escapeHtml(typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(r.date) : r.date)}</td>
            <td class="py-2 px-3 font-mono text-xs text-center">${escapeHtml(r.sku)}</td>
            <td class="py-2 px-3 font-semibold text-left col-med-name">${escapeHtml(r.medicineName)}</td>
            <td class="py-2 px-3 tabular-nums text-center">${Number(r.systemStock) || 0}</td>
            <td class="py-2 px-3 tabular-nums font-bold text-center">${Number(r.physicalStock) || 0}</td>
            <td class="py-2 px-3 tabular-nums font-bold text-center">${Number(r.variance) || 0}</td>
            <td class="py-2 px-3 tabular-nums font-bold text-center">${formatRupiah(r.valueImpact)}</td>
          </tr>
        `).join('');
        renderPagerBar(bar, 'report', rows.length);
      }

      footEl.innerHTML = `<tr><td colspan="3" class="py-2 px-3 text-right">Total Keseluruhan</td><td class="py-2 px-3 tabular-nums text-center">${totSys.toLocaleString('id-ID')}</td><td class="py-2 px-3 tabular-nums text-center">${totPhys.toLocaleString('id-ID')}</td><td class="py-2 px-3 tabular-nums text-center">${totVar.toLocaleString('id-ID')}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totImp)}</td></tr>`;
      countEl.textContent = `${rows.length.toLocaleString('id-ID')} baris`;
      return;
    }

    if (activeReportTab === 'stock') {
      headingEl.textContent = 'Sisa Stok';
      const rawStock = (state.medicines || []).filter(m =>
        !q || String(m.name || '').toLowerCase().includes(q) || String(m.sku || '').toLowerCase().includes(q) || String(m.category || '').toLowerCase().includes(q)
      );
      const rows = typeof dedupeReportRows === 'function'
        ? dedupeReportRows(rawStock, m => m.id ? `id:${m.id}` : `sku:${m.sku}|name:${m.name}`)
        : rawStock;
      const totQty = rows.reduce((s, m) => s + (Number(m.stock) || 0), 0);
      const totBuy = rows.reduce((s, m) => s + ((Number(m.stock) || 0) * (Number(m.buyPrice) || 0)), 0);
      const totSell = rows.reduce((s, m) => s + ((Number(m.stock) || 0) * (Number(m.sellPrice) || 0)), 0);

      cardsEl.innerHTML = `
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Item</span><p class="text-base font-extrabold tabular-nums">${rows.length.toLocaleString('id-ID')}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Unit</span><p class="text-base font-extrabold tabular-nums">${totQty.toLocaleString('id-ID')}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Nilai Beli</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(totBuy)}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Nilai Jual</span><p class="text-base font-extrabold text-brand-600 tabular-nums">${formatRupiah(totSell)}</p></div>
      `;

      headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">SKU</th><th class="py-2 px-3 text-left col-med-name">Obat</th><th class="py-2 px-3 text-center">Golongan</th><th class="py-2 px-3 text-center">Stok</th><th class="py-2 px-3 text-center">Nilai Beli</th><th class="py-2 px-3 text-center">Nilai Jual</th></tr>`;
      if (!rows.length) {
        bodyEl.innerHTML = `<tr><td colspan="6" class="py-6 text-center text-xs text-slate-400">Tidak ada data.</td></tr>`;
        renderPagerBar(bar, 'report', 0);
      } else {
        const pageRows = slicePage(rows, 'report', `stock:${q}:${rows.length}`);
        bodyEl.innerHTML = pageRows.map(m => {
          const st = Number(m.stock) || 0;
          return `
            <tr>
              <td class="py-2 px-3 font-mono text-xs text-center">${escapeHtml(m.sku)}</td>
              <td class="py-2 px-3 font-semibold text-left col-med-name">${escapeHtml(m.name)}</td>
              <td class="py-2 px-3 text-xs text-center">${escapeHtml(m.category)}</td>
              <td class="py-2 px-3 tabular-nums font-bold text-center">
                <div>${st.toLocaleString('id-ID')} ${escapeHtml(m.unit || 'Strip')}</div>
                ${getDetailedStockSubHtmlSafe(m, st)}
              </td>
              <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(st * (Number(m.buyPrice) || 0))}</td>
              <td class="py-2 px-3 tabular-nums font-bold text-brand-700 dark:text-brand-400 text-center">${formatRupiah(st * (Number(m.sellPrice) || 0))}</td>
            </tr>
          `;
        }).join('');
        renderPagerBar(bar, 'report', rows.length);
      }

      footEl.innerHTML = `<tr><td colspan="3" class="py-2 px-3 text-right">Total Keseluruhan</td><td class="py-2 px-3 tabular-nums text-center">${totQty.toLocaleString('id-ID')}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totBuy)}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totSell)}</td></tr>`;
      countEl.textContent = `${rows.length.toLocaleString('id-ID')} baris`;
      return;
    }

    if (activeReportTab === 'finance') {
      headingEl.textContent = 'Laporan Keuangan (Omset, Laba Kotor & Laba Bersih)';
      const filteredTx = (state.transactions || []).filter(t => {
        const okDate = isDateInRange(t.date, dateFrom, dateTo);
        const okYear = !yearFilter || String(t.date || '').startsWith(yearFilter);
        const okQ = !q || String(t.customer || '').toLowerCase().includes(q) || String(t.id || '').toLowerCase().includes(q);
        return okDate && okYear && okQ;
      });
      const filteredExp = (state.expenses || []).filter(e => {
        const okDate = isDateInRange(e.date, dateFrom, dateTo);
        const okYear = !yearFilter || String(e.date || '').startsWith(yearFilter);
        const okQ = !q || String(e.title || '').toLowerCase().includes(q) || String(e.category || '').toLowerCase().includes(q);
        return okDate && okYear && okQ;
      });

      const map = new Map();
      filteredTx.forEach(t => {
        const d = String(t.date || '');
        if (!d) return;
        if (!map.has(d)) map.set(d, { date: d, txCount: 0, omset: 0, hpp: 0, expense: 0 });
        const g = map.get(d);
        g.txCount += 1;
        g.omset += Number(t.total) || 0;
        g.hpp += Number(t.hppTotal) || 0;
      });
      (state.returns || []).forEach(ret => {
        if (!ret || (ret.type || 'Retur Penjualan') !== 'Retur Penjualan') return;
        const d = String(ret.date || '');
        if (!d || !isDateInRange(d, dateFrom, dateTo)) return;
        if (yearFilter && !d.startsWith(yearFilter)) return;
        if (q && !String(ret.medicineName || '').toLowerCase().includes(q) && !String(ret.refNo || '').toLowerCase().includes(q) && !String(ret.id || '').toLowerCase().includes(q)) return;
        if (!map.has(d)) map.set(d, { date: d, txCount: 0, omset: 0, hpp: 0, expense: 0 });
        const g = map.get(d);
        g.omset = Math.max(0, g.omset - (Number(ret.value) || 0));
        const retHpp = typeof getSalesReturnHpp === 'function' ? getSalesReturnHpp(ret) : 0;
        g.hpp = Math.max(0, g.hpp - retHpp);
      });
      filteredExp.forEach(e => {
        const d = String(e.date || '');
        if (!d) return;
        if (!map.has(d)) map.set(d, { date: d, txCount: 0, omset: 0, hpp: 0, expense: 0 });
        const g = map.get(d);
        g.expense += Number(e.amount) || 0;
      });

      const groups = [...map.values()].sort((a, b) => b.date.localeCompare(a.date));
      const totOmset = groups.reduce((s, g) => s + g.omset, 0);
      const totHpp = groups.reduce((s, g) => s + g.hpp, 0);
      const totGross = totOmset - totHpp;
      const totExp = groups.reduce((s, g) => s + g.expense, 0);
      const totNet = totGross - totExp;

      cardsEl.innerHTML = `
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Omset</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(totOmset)}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Laba Kotor</span><p class="text-base font-extrabold text-brand-700 dark:text-brand-400 tabular-nums">${formatRupiah(totGross)}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Biaya Operasional</span><p class="text-base font-extrabold text-rose-600 tabular-nums">${formatRupiah(totExp)}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Laba Bersih</span><p class="text-base font-extrabold ${totNet >= 0 ? 'text-emerald-600' : 'text-rose-600'} tabular-nums">${formatRupiah(totNet)}</p></div>
      `;

      headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">Tanggal</th><th class="py-2 px-3 text-center">Omset</th><th class="py-2 px-3 text-center">HPP</th><th class="py-2 px-3 text-center">Laba Kotor</th><th class="py-2 px-3 text-center">Biaya Ops</th><th class="py-2 px-3 text-center">Laba Bersih</th></tr>`;
      if (!groups.length) {
        bodyEl.innerHTML = `<tr><td colspan="6" class="py-6 text-center text-xs text-slate-400">Tidak ada data keuangan pada periode ini.</td></tr>`;
        renderPagerBar(bar, 'report', 0);
      } else {
        const pageRows = slicePage(groups, 'report', `finance:${dateFrom}:${dateTo}:${yearFilter}:${q}:${groups.length}`);
        bodyEl.innerHTML = pageRows.map(g => {
          const gross = g.omset - g.hpp;
          const net = gross - g.expense;
          return `
            <tr>
              <td class="py-2 px-3 font-bold tabular-nums text-center">${escapeHtml(typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(g.date) : g.date)}</td>
              <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(g.omset)}</td>
              <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(g.hpp)}</td>
              <td class="py-2 px-3 tabular-nums font-semibold text-brand-700 dark:text-brand-400 text-center">${formatRupiah(gross)}</td>
              <td class="py-2 px-3 tabular-nums text-rose-600 text-center">${formatRupiah(g.expense)}</td>
              <td class="py-2 px-3 text-center tabular-nums font-extrabold ${net >= 0 ? 'text-emerald-600' : 'text-rose-600'}">${formatRupiah(net)}</td>
            </tr>
          `;
        }).join('');
        renderPagerBar(bar, 'report', groups.length);
      }

      footEl.innerHTML = `<tr><td class="py-2 px-3 text-center">Total Keseluruhan</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totOmset)}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totHpp)}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totGross)}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totExp)}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totNet)}</td></tr>`;
      countEl.textContent = `${groups.length.toLocaleString('id-ID')} hari`;
      return;
    }

    if (activeReportTab === 'fefo_ed') {
      headingEl.textContent = 'Laporan Batch & Kedaluwarsa (FEFO)';
      const baseList = typeof expandMedicineFefoBatchRows === 'function'
        ? expandMedicineFefoBatchRows(state.medicines || [])
        : (state.medicines || []);
      const rows = baseList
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

      cardsEl.innerHTML = `
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Total Item</span><p class="text-base font-extrabold tabular-nums">${rows.length.toLocaleString('id-ID')}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Dekat ED (&le;90 hr)</span><p class="text-base font-extrabold text-amber-600 tabular-nums">${nearCount.toLocaleString('id-ID')}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Sudah ED</span><p class="text-base font-extrabold text-rose-600 tabular-nums">${expCount.toLocaleString('id-ID')}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Nilai Stok (HPP)</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(totHppVal)}</p></div>
      `;
      headEl.innerHTML = `<tr><th class="py-2 px-3 text-left col-med-name">Obat</th><th class="py-2 px-3 text-center">No. Batch</th><th class="py-2 px-3 text-center">Tgl ED</th><th class="py-2 px-3 text-center">Status FEFO</th><th class="py-2 px-3 text-center">Stok</th><th class="py-2 px-3 text-center">Nilai HPP</th></tr>`;
      if (!rows.length) {
        bodyEl.innerHTML = `<tr><td colspan="6" class="py-6 text-center text-xs text-slate-400">Tidak ada data batch/ED.</td></tr>`;
        renderPagerBar(bar, 'report', 0);
      } else {
        const pageRows = slicePage(rows, 'report', `fefo_ed:${q}:${rows.length}`);
        bodyEl.innerHTML = pageRows.map(m => {
          const st = Number(m.stock) || 0;
          const edRaw = String(m.expiryDate || '');
          let statusTxt = 'Aman';
          let badgeCls = 'bg-emerald-100 text-emerald-700';
          if (edRaw) {
            const diffD = Math.ceil((new Date(edRaw + 'T23:59:59').getTime() - nowMs) / 86400000);
            if (diffD < 0) { statusTxt = 'Kedaluwarsa'; badgeCls = 'bg-rose-100 text-rose-700'; }
            else if (diffD <= 90) { statusTxt = `Prioritas (${diffD} hr)`; badgeCls = 'bg-amber-100 text-amber-800'; }
          }
          const stockLabel = typeof formatDetailedStockText === 'function'
            ? escapeHtml(formatDetailedStockText(m, st))
            : `${st.toLocaleString('id-ID')} ${escapeHtml(m.unit || 'Unit')}`;
          return `
            <tr>
              <td class="py-2 px-3 text-left col-med-name"><div class="font-semibold">${escapeHtml(m.name)}</div><div class="font-mono text-[11px] text-slate-500">${escapeHtml(m.sku)}</div></td>
              <td class="py-2 px-3 font-mono text-xs text-center">${escapeHtml(m.batch || '-')}</td>
              <td class="py-2 px-3 text-xs tabular-nums font-semibold text-center">${escapeHtml(edRaw ? (typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(edRaw) : edRaw) : '-')}</td>
              <td class="py-2 px-3 text-center"><span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${badgeCls}">${escapeHtml(statusTxt)}</span></td>
              <td class="py-2 px-3 tabular-nums font-bold text-center">${stockLabel}</td>
              <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(st * (Number(m.buyPrice) || 0))}</td>
            </tr>
          `;
        }).join('');
        renderPagerBar(bar, 'report', rows.length);
      }
      footEl.innerHTML = `<tr><td colspan="5" class="py-2 px-3 text-right">Total Nilai HPP</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totHppVal)}</td></tr>`;
      countEl.textContent = `${rows.length.toLocaleString('id-ID')} item`;
      return;
    }

    if (activeReportTab === 'receiving_pbf') {
      headingEl.textContent = 'Laporan Penerimaan & Pembelian PBF';
      const rows = (state.receivings || []).filter(r =>
        isDateInRange(r.date, dateFrom, dateTo) &&
        (!yearFilter || String(r.date || '').startsWith(yearFilter)) &&
        (!q || String(r.supplier || r.supplierName || '').toLowerCase().includes(q) || String(r.invoiceNo || r.id || '').toLowerCase().includes(q))
      );
      const getRcvVal = (r) => Number(r.totalPurchaseValue !== undefined && r.totalPurchaseValue !== null ? r.totalPurchaseValue : (r.totalAmount || 0)) || 0;
      const totRcv = rows.reduce((s, r) => s + getRcvVal(r), 0);
      const totItems = rows.reduce((s, r) => s + ((r.items || []).length), 0);
      cardsEl.innerHTML = `
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Faktur Terima</span><p class="text-base font-extrabold tabular-nums">${rows.length.toLocaleString('id-ID')}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Baris Item</span><p class="text-base font-extrabold tabular-nums">${totItems.toLocaleString('id-ID')}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Total Pembelian</span><p class="text-base font-extrabold text-brand-700 tabular-nums">${formatRupiah(totRcv)}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Rata-rata Faktur</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(rows.length ? totRcv / rows.length : 0)}</p></div>
      `;
      headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">Tanggal</th><th class="py-2 px-3 text-center">No. Faktur</th><th class="py-2 px-3 text-center">Distributor / PBF</th><th class="py-2 px-3 text-center">Item</th><th class="py-2 px-3 text-center">Total</th></tr>`;
      if (!rows.length) {
        bodyEl.innerHTML = `<tr><td colspan="5" class="py-6 text-center text-xs text-slate-400">Tidak ada data penerimaan PBF.</td></tr>`;
        renderPagerBar(bar, 'report', 0);
      } else {
        const pageRows = slicePage(rows, 'report', `receiving_pbf:${dateFrom}:${dateTo}:${yearFilter}:${q}:${rows.length}`);
        bodyEl.innerHTML = pageRows.map(r => `
          <tr>
            <td class="py-2 px-3 text-xs tabular-nums text-center">${escapeHtml(typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(r.date) : r.date)}</td>
            <td class="py-2 px-3 font-mono text-xs font-semibold text-center">${escapeHtml(r.invoiceNo || r.id)}</td>
            <td class="py-2 px-3 font-semibold text-center">${escapeHtml(r.supplier || r.supplierName || '-')}</td>
            <td class="py-2 px-3 tabular-nums text-center">${((r.items || []).length).toLocaleString('id-ID')}</td>
            <td class="py-2 px-3 tabular-nums font-bold text-center">${formatRupiah(getRcvVal(r))}</td>
          </tr>
        `).join('');
        renderPagerBar(bar, 'report', rows.length);
      }
      footEl.innerHTML = `<tr><td colspan="4" class="py-2 px-3 text-right">Total Pembelian</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totRcv)}</td></tr>`;
      countEl.textContent = `${rows.length.toLocaleString('id-ID')} faktur`;
      return;
    }

    if (activeReportTab === 'returns_rep') {
      headingEl.textContent = 'Laporan Retur Obat';
      const rawRet = (state.returns || []).filter(r =>
        isDateInRange(r.date, dateFrom, dateTo) &&
        (!yearFilter || String(r.date || '').startsWith(yearFilter)) &&
        (!q || String(r.medicineName || '').toLowerCase().includes(q) || String(r.reason || '').toLowerCase().includes(q) || String(r.refNo || '').toLowerCase().includes(q))
      );
      const rows = typeof dedupeReportRows === 'function'
        ? dedupeReportRows(rawRet, r => r.id ? `id:${r.id}` : `${r.date}|${r.type || ''}|${r.medicineName || ''}|${r.qty || 0}|${r.totalValue ?? r.value ?? 0}`)
        : rawRet;
      const totQty = rows.reduce((s, r) => s + (Number(r.qty) || 0), 0);
      const totVal = rows.reduce((s, r) => s + (Number(r.totalValue ?? r.value) || 0), 0);
      const periodLbl = (dateFrom || dateTo)
        ? `${typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(dateFrom || '-') : (dateFrom || '-')} s/d ${typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(dateTo || '-') : (dateTo || '-')}`
        : 'Semua';
      cardsEl.innerHTML = `
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Catatan Retur</span><p class="text-base font-extrabold tabular-nums">${rows.length.toLocaleString('id-ID')}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Total Qty</span><p class="text-base font-extrabold tabular-nums">${totQty.toLocaleString('id-ID')}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Nilai Retur</span><p class="text-base font-extrabold text-rose-600 tabular-nums">${formatRupiah(totVal)}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Periode</span><p class="text-sm font-bold">${escapeHtml(periodLbl)}</p></div>
      `;
      headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">Tanggal</th><th class="py-2 px-3 text-center">Jenis</th><th class="py-2 px-3 text-left col-med-name">Obat</th><th class="py-2 px-3 text-center">Qty</th><th class="py-2 px-3 text-center">Nilai</th><th class="py-2 px-3 text-center">Alasan</th></tr>`;
      if (!rows.length) {
        bodyEl.innerHTML = `<tr><td colspan="6" class="py-6 text-center text-xs text-slate-400">Tidak ada data retur obat.</td></tr>`;
        renderPagerBar(bar, 'report', 0);
      } else {
        const pageRows = slicePage(rows, 'report', `returns_rep:${dateFrom}:${dateTo}:${yearFilter}:${q}:${rows.length}`);
        bodyEl.innerHTML = pageRows.map(r => `
          <tr>
            <td class="py-2 px-3 text-xs tabular-nums text-center">${escapeHtml(typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(r.date) : r.date)}</td>
            <td class="py-2 px-3 text-xs font-semibold text-center">${escapeHtml(r.type || '-')}</td>
            <td class="py-2 px-3 font-semibold text-left col-med-name">${escapeHtml(r.medicineName || '-')}</td>
            <td class="py-2 px-3 tabular-nums font-bold text-center">${(Number(r.qty) || 0).toLocaleString('id-ID')}</td>
            <td class="py-2 px-3 tabular-nums font-bold text-rose-600 text-center">${formatRupiah(r.totalValue ?? r.value ?? 0)}</td>
            <td class="py-2 px-3 text-xs text-slate-500 text-center">${escapeHtml(r.reason || '-')}</td>
          </tr>
        `).join('');
        renderPagerBar(bar, 'report', rows.length);
      }
      footEl.innerHTML = `<tr><td colspan="3" class="py-2 px-3 text-right">Total</td><td class="py-2 px-3 tabular-nums text-center">${totQty.toLocaleString('id-ID')}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totVal)}</td><td class="text-center"></td></tr>`;
      countEl.textContent = `${rows.length.toLocaleString('id-ID')} retur`;
      return;
    }

    if (activeReportTab === 'prescriptions_rep') {
      headingEl.textContent = 'Laporan Pelayanan Resep & Racikan';
      const rawRx = (state.transactions || []).filter(t =>
        t.prescription && t.prescription.isPrescription &&
        isDateInRange(t.date, dateFrom, dateTo) &&
        (!yearFilter || String(t.date || '').startsWith(yearFilter)) &&
        (!q || String(t.customer || '').toLowerCase().includes(q) || String(t.prescription.patientName || '').toLowerCase().includes(q) || String(t.prescription.rxNo || '').toLowerCase().includes(q) || String(t.prescription.doctor || t.prescription.doctorName || '').toLowerCase().includes(q))
      );
      const rxRows = typeof dedupeReportRows === 'function'
        ? dedupeReportRows(rawRx, t => t.id ? `id:${t.id}` : `${t.date}|${t.prescription?.rxNo || ''}|${t.customer || ''}|${t.total || 0}`)
        : rawRx;
      const totOmsetRx = rxRows.reduce((s, t) => s + (Number(t.total) || 0), 0);
      const totJasaRx = rxRows.reduce((s, t) => s + (Number(t.rxFee ?? t.prescription?.rxFee) || 0), 0);
      cardsEl.innerHTML = `
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Jumlah Resep</span><p class="text-base font-extrabold tabular-nums">${rxRows.length.toLocaleString('id-ID')}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Jasa / Tuslah</span><p class="text-base font-extrabold text-brand-700 tabular-nums">${formatRupiah(totJasaRx)}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Total Nilai Resep</span><p class="text-base font-extrabold text-emerald-600 tabular-nums">${formatRupiah(totOmsetRx)}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Rata-rata / Resep</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(rxRows.length ? totOmsetRx / rxRows.length : 0)}</p></div>
      `;
      headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">Tanggal</th><th class="py-2 px-3 text-center">No. Resep</th><th class="py-2 px-3 text-center">Pasien</th><th class="py-2 px-3 text-center">Dokter</th><th class="py-2 px-3 text-center">Jasa</th><th class="py-2 px-3 text-center">Total</th></tr>`;
      if (!rxRows.length) {
        bodyEl.innerHTML = `<tr><td colspan="6" class="py-6 text-center text-xs text-slate-400">Tidak ada data resep/racikan.</td></tr>`;
        renderPagerBar(bar, 'report', 0);
      } else {
        const pageRows = slicePage(rxRows, 'report', `prescriptions_rep:${dateFrom}:${dateTo}:${yearFilter}:${q}:${rxRows.length}`);
        bodyEl.innerHTML = pageRows.map(t => `
          <tr>
            <td class="py-2 px-3 text-xs tabular-nums text-center">${escapeHtml(typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(t.date) : t.date)}</td>
            <td class="py-2 px-3 font-mono text-xs font-semibold text-center">${escapeHtml(t.prescription?.rxNo || t.id)}</td>
            <td class="py-2 px-3 font-semibold text-center">${escapeHtml(t.prescription?.patientName || t.customer || '-')}</td>
            <td class="py-2 px-3 text-xs text-center">${escapeHtml(t.prescription?.doctor || t.prescription?.doctorName || '-')}</td>
            <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(t.rxFee ?? t.prescription?.rxFee ?? 0)}</td>
            <td class="py-2 px-3 tabular-nums font-bold text-center">${formatRupiah(t.total || 0)}</td>
          </tr>
        `).join('');
        renderPagerBar(bar, 'report', rxRows.length);
      }
      footEl.innerHTML = `<tr><td colspan="4" class="py-2 px-3 text-right">Total</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totJasaRx)}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totOmsetRx)}</td></tr>`;
      countEl.textContent = `${rxRows.length.toLocaleString('id-ID')} resep`;
      return;
    }

    const filteredTx = (state.transactions || []).filter(t => {
      const okDate = isDateInRange(t.date, dateFrom, dateTo);
      const okYear = !yearFilter || String(t.date || '').startsWith(yearFilter);
      const okQ = !q || String(t.customer || '').toLowerCase().includes(q) || String(t.id || '').toLowerCase().includes(q);
      return okDate && okYear && okQ;
    });

    const groupKeyFn = activeReportTab === 'daily'
      ? (d) => d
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

    const groups = [...map.values()].sort((a, b) => b.period.localeCompare(a.period));
    const totTx = groups.reduce((s, g) => s + g.txCount, 0);
    const totOmset = groups.reduce((s, g) => s + g.omset, 0);
    const totHpp = groups.reduce((s, g) => s + g.hpp, 0);
    const totProfit = totOmset - totHpp;

    headingEl.textContent = activeReportTab === 'daily' ? 'Omset Harian' : activeReportTab === 'monthly' ? 'Omset Bulanan' : 'Omset Tahunan';
    cardsEl.innerHTML = `
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Periode</span><p class="text-base font-extrabold tabular-nums">${groups.length.toLocaleString('id-ID')}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Transaksi</span><p class="text-base font-extrabold tabular-nums">${totTx.toLocaleString('id-ID')}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Omset</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(totOmset)}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Laba</span><p class="text-base font-extrabold text-emerald-600 tabular-nums">${formatRupiah(totProfit)}</p></div>
    `;

    headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">Periode</th><th class="py-2 px-3 text-center">Transaksi</th><th class="py-2 px-3 text-center">Omset</th><th class="py-2 px-3 text-center">HPP</th><th class="py-2 px-3 text-center">Laba</th></tr>`;
    if (!groups.length) {
      bodyEl.innerHTML = `<tr><td colspan="5" class="py-6 text-center text-xs text-slate-400">Tidak ada data.</td></tr>`;
      renderPagerBar(bar, 'report', 0);
    } else {
      const pageRows = slicePage(groups, 'report', `${activeReportTab}:${dateFrom}:${dateTo}:${yearFilter}:${q}:${groups.length}`);
      bodyEl.innerHTML = pageRows.map(g => {
        const pr = g.omset - g.hpp;
        return `
          <tr>
            <td class="py-2 px-3 font-bold tabular-nums text-center">${escapeHtml(g.period)}</td>
            <td class="py-2 px-3 tabular-nums text-center">${g.txCount.toLocaleString('id-ID')}</td>
            <td class="py-2 px-3 tabular-nums font-bold text-center">${formatRupiah(g.omset)}</td>
            <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(g.hpp)}</td>
            <td class="py-2 px-3 tabular-nums font-bold text-emerald-600 text-center">${formatRupiah(pr)}</td>
          </tr>
        `;
      }).join('');
      renderPagerBar(bar, 'report', groups.length);
    }

    footEl.innerHTML = `<tr><td class="py-2 px-3 text-center">Total Keseluruhan</td><td class="py-2 px-3 tabular-nums text-center">${totTx.toLocaleString('id-ID')}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totOmset)}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totHpp)}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totProfit)}</td></tr>`;
    countEl.textContent = `${groups.length.toLocaleString('id-ID')} baris`;
  };

  // =========================================================================
  // SQLITE SERVER-SIDE LIMIT / OFFSET QUERY ADAPTER (500K+ ROWS READY)
  // =========================================================================
  const sqlCache = {
    invReqId: 0,
    posReqId: 0,
    scReqId: 0,
    recapReqId: 0,
    debounceTimers: {}
  };

  function canUseSqliteServerPaging() {
    try {
      if (!window.ApotekSQLite || typeof window.ApotekSQLite.isOnline !== 'function') return false;
      if (!window.ApotekSQLite.isOnline()) return false;
      const st = window.ApotekSQLite.getStatus?.();
      if (st && (st.hasPending || st.syncing)) return false;
      return true;
    } catch (_) {
      return false;
    }
  }

  function renderInventoryRowsHtml(tbody, pageRows) {
    const ICON_STOCK_CARD = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"/></svg>`;
    tbody.innerHTML = pageRows.map(m => {
      const st = getStockStatus(m);
      const isManual = String(m.priceMode || '').toLowerCase() === 'manual';
      const modeBadge = isManual
        ? `<span class="inline-block mt-0.5 px-1.5 py-0.2 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">Manual</span>`
        : `<span class="inline-block mt-0.5 px-1.5 py-0.2 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">Otomatis</span>`;
      const medJson = JSON.stringify(m).replace(/</g, '\u003c').replace(/'/g, '&#39;');
      return `
        <tr>
          <td class="py-2.5 pr-2 font-mono text-xs font-semibold text-center">${escapeHtml(m.sku)}</td>
          <td class="py-2.5 px-2 font-semibold text-slate-900 dark:text-white text-left col-med-name">${escapeHtml(m.name)}</td>
          <td class="py-2.5 px-2 text-xs text-center">${escapeHtml(m.category || '-')}</td>
          <td class="py-2.5 px-2 text-xs text-center">
            <div>${escapeHtml(m.unit || 'Strip')}</div>
            ${(parseInt(m.unitConversion, 10) || 1) > 1 ? `<div class="text-[10px] text-slate-400">1 ${escapeHtml(m.purchaseUnit || 'Box')} = ${parseInt(m.unitConversion, 10)} ${escapeHtml(m.unit || 'Strip')}</div>` : ''}
          </td>
          <td class="py-2.5 px-2 font-bold tabular-nums text-center">
            <div>${effStock.toLocaleString('id-ID')} <span class="text-[11px] font-semibold text-slate-500 dark:text-slate-400">${escapeHtml(m.unit || 'Strip')}</span></div>
            ${getDetailedStockSubHtmlSafe(m, effStock)}
          </td>
          <td class="py-2.5 px-2 tabular-nums text-xs text-center">${formatRupiah(m.buyPrice)}</td>
          <td class="py-2.5 px-2 tabular-nums text-center">
            <div class="font-bold text-brand-700 dark:text-brand-400">${formatRupiah(m.sellPrice)}</div>
            <div>${modeBadge}</div>
          </td>
          <td class="py-2.5 px-2 text-xs tabular-nums text-center">${escapeHtml(typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(m.expiryDate) : (m.expiryDate || '-'))}</td>
          <td class="py-2.5 px-2 text-center"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold ${st.badgeClass}">${st.label}</span></td>
          <td class="py-2.5 pl-2 whitespace-nowrap space-x-1 text-left col-med-name">
            ${iconActionBtn('Kartu Stok', 'text-emerald-600', `openMedicineStockCard('${escapeHtml(m.id)}', JSON.parse('${medJson}'))`, ICON_STOCK_CARD)}
            ${iconActionBtn('Edit', 'text-sky-600', `requestConfirmAction('Konfirmasi Ubah Obat', 'Buka form ubah/edit untuk ${escapeHtml(m.name)} (${escapeHtml(m.sku)})?', () => openMedicineModal('${escapeHtml(m.id)}'), 'warning')`, ICON_EDIT)}
            ${iconActionBtn('Hapus', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus Obat', 'Hapus obat ${escapeHtml(m.name)} (${escapeHtml(m.sku)})?', () => deleteMedicine('${escapeHtml(m.id)}'), 'danger')`, ICON_DELETE)}
          </td>
        </tr>
      `;
    }).join('');
  }

  function renderPosCardsHtml(grid, pageRows) {
    const memById = new Map((Array.isArray(window.state?.medicines) ? window.state.medicines : []).map(x => [String(x.id), x]));
    grid.innerHTML = pageRows.map(rawM => {
      const memM = memById.get(String(rawM.id));
      const baseMed = memM ? { ...rawM, ...memM, stock: Number(memM.stock ?? rawM.stock) || 0, batches: memM.batches || rawM.batches } : rawM;
      const stock = typeof window.getEffectiveMedicineStock === 'function'
        ? window.getEffectiveMedicineStock(baseMed)
        : (Number(baseMed.stock) || 0);
      const m = { ...baseMed, stock };
      const disabled = stock <= 0;
      return `
        <div class="rounded-xl border border-slate-200 dark:border-slate-800 p-3 flex flex-col justify-between gap-2.5 bg-slate-50/50 dark:bg-slate-800/30">
          <div>
            <div class="flex items-center justify-between gap-1">
              <span class="font-mono text-[11px] text-slate-500">${escapeHtml(m.sku)}</span>
              <span class="text-[11px] font-semibold px-2 py-0.5 rounded-full ${stock > 0 ? 'bg-brand-100 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300' : 'bg-rose-100 text-rose-700'}">
                Stok: ${escapeHtml(getDetailedStockTextSafe(m, stock))}
              </span>
            </div>
            <p class="text-sm font-bold text-slate-900 dark:text-white mt-1 line-clamp-1">${escapeHtml(m.name)}</p>
            <p class="text-[11px] text-slate-500">${escapeHtml(m.category || '-')} • ${escapeHtml(m.unit || 'Strip')}</p>
            ${String(m.notes || '').trim() ? `<p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">Catatan: ${escapeHtml(String(m.notes).trim())}</p>` : ''}
            ${getMedFefoBadgeHtmlSafe(m)}
          </div>
          <div class="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70 dark:border-slate-800">
            <span class="text-sm font-extrabold text-brand-700 dark:text-brand-400 tabular-nums">${formatRupiah(m.sellPrice)}</span>
            <button type="button" ${disabled ? 'disabled' : ''} onclick="addToCart('${escapeHtml(m.id)}')"
              class="px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${disabled ? 'bg-slate-200 text-slate-400 cursor-not-allowed dark:bg-slate-800' : 'bg-brand-600 hover:bg-brand-700 text-white'}">
              + Tambah
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  const memRenderInventoryTable = window.renderInventoryTable;
  window.renderInventoryTable = function () {
    if (!canUseSqliteServerPaging() || typeof window.ApotekSQLite.searchMedicinesPage !== 'function') {
      return memRenderInventoryTable();
    }
    const qRaw = (document.getElementById('inv-search')?.value || '').trim();
    const cat = document.getElementById('inv-category-filter')?.value || '';
    const statusFilter = document.getElementById('inv-status-filter')?.value || '';
    const tbody = document.getElementById('inventory-tbody');
    const bar = ensurePagerBar(tbody, 'inventory', () => window.renderInventoryTable());

    const st = pagerState.inventory;
    const sig = `sql:${qRaw}|${cat}|${statusFilter}`;
    if (st.lastKey !== sig) {
      st.lastKey = sig;
      st.page = 1;
    }

    const reqId = ++sqlCache.invReqId;
    clearTimeout(sqlCache.debounceTimers.inv);
    sqlCache.debounceTimers.inv = setTimeout(async () => {
      try {
        const offset = (st.page - 1) * st.pageSize;
        const res = await window.ApotekSQLite.searchMedicinesPage({
          limit: st.pageSize,
          offset,
          q: qRaw,
          category: cat,
          status: statusFilter
        });
        if (reqId !== sqlCache.invReqId) return;
        if (!res || !res.ok || !Array.isArray(res.items)) {
          return memRenderInventoryTable();
        }
        const total = Number(res.total) || 0;
        if (total === 0) {
          tbody.innerHTML = `<tr><td colspan="10" class="py-6 text-center text-xs text-slate-400">Tidak ada obat.</td></tr>`;
          renderPagerBar(bar, 'inventory', 0);
          return;
        }
        renderInventoryRowsHtml(tbody, res.items);
        renderPagerBar(bar, 'inventory', total);
      } catch (_) {
        if (reqId === sqlCache.invReqId) memRenderInventoryTable();
      }
    }, qRaw ? 90 : 0);
  };

  const memRenderPosCatalog = window.renderPosCatalog;
  window.renderPosCatalog = function () {
    if (!canUseSqliteServerPaging() || typeof window.ApotekSQLite.searchMedicinesPage !== 'function') {
      return memRenderPosCatalog();
    }
    // Render langsung dari state memori terlebih dahulu agar stok di kartu kasir langsung ter-update instan
    try { memRenderPosCatalog(); } catch (_) {}

    const qRaw = (document.getElementById('pos-search-input')?.value || '').trim();
    const cat = document.getElementById('pos-category-filter')?.value || '';
    const grid = document.getElementById('pos-catalog-grid');
    const bar = ensurePagerBar(grid, 'posCatalog', () => window.renderPosCatalog());

    const st = pagerState.posCatalog;
    const sig = `sql:${qRaw}|${cat}`;
    if (st.lastKey !== sig) {
      st.lastKey = sig;
      st.page = 1;
    }

    const reqId = ++sqlCache.posReqId;
    clearTimeout(sqlCache.debounceTimers.pos);
    sqlCache.debounceTimers.pos = setTimeout(async () => {
      try {
        const offset = (st.page - 1) * st.pageSize;
        const res = await window.ApotekSQLite.searchMedicinesPage({
          limit: st.pageSize,
          offset,
          q: qRaw,
          category: cat
        });
        if (reqId !== sqlCache.posReqId) return;
        if (!res || !res.ok || !Array.isArray(res.items)) {
          return memRenderPosCatalog();
        }
        const total = Number(res.total) || 0;
        if (total === 0) {
          grid.innerHTML = `<div class="col-span-full py-8 text-center text-xs text-slate-400">Obat tidak ditemukan.</div>`;
          renderPagerBar(bar, 'posCatalog', 0);
          return;
        }
        renderPosCardsHtml(grid, res.items);
        renderPagerBar(bar, 'posCatalog', total);
      } catch (_) {
        if (reqId === sqlCache.posReqId) memRenderPosCatalog();
      }
    }, qRaw ? 90 : 0);
  };

  // Query SQLite LIMIT/OFFSET for Stock Card when partialHistory is active
  const memRenderStockCard = window.renderStockCard;
  window.renderStockCard = function () {
    memRenderStockCard();
    if (!state?._historyMeta?.partial || !canUseSqliteServerPaging() || typeof window.ApotekSQLite.fetchHistoryPage !== 'function') {
      return;
    }
    const sel = document.getElementById('sc-medicine-select');
    const medId = sel?.value || '';
    if (!medId) return;

    const tbody = document.getElementById('sc-tbody');
    const bar = ensurePagerBar(tbody, 'stockCard', () => window.renderStockCard());
    const st = pagerState.stockCard;
    const reqId = ++sqlCache.scReqId;
    const offset = (st.page - 1) * st.pageSize;

    const scDateFrom = document.getElementById('sc-date-from')?.value || '';
    const scDateTo = document.getElementById('sc-date-to')?.value || '';
    window.ApotekSQLite.fetchHistoryPage({
      type: 'stockMovements',
      medicineId: medId,
      dateFrom: scDateFrom,
      dateTo: scDateTo,
      limit: st.pageSize,
      offset
    }).then(res => {
      if (reqId !== sqlCache.scReqId) return;
      if (!res || !res.ok || !Array.isArray(res.items)) return;
      const total = Number(res.total) || 0;
      const sumCards = document.querySelectorAll('#sc-med-summary p');
      if (sumCards && sumCards[2]) {
        sumCards[2].textContent = `${total.toLocaleString('id-ID')} (SQLite)`;
      }
      if (!total) return;
      const selMedObj = (state.medicines || []).find(m => String(m.id) === String(medId));
      const allMemRows = (selMedObj && typeof computeStockCardRows === 'function') ? computeStockCardRows(selMedObj) : [];
      const memRowById = new Map(allMemRows.map(r => [String(r.id || ''), r]));
      // Merge any newly created in-memory movements (e.g. just-saved SO/Retur/Edit) not yet returned by SQLite
      const sqlIds = new Set(res.items.map(it => String(it.id || '')));
      const extraMemItems = allMemRows.filter(r => r.id && !sqlIds.has(String(r.id)));
      const mergedRawItems = [...res.items, ...extraMemItems];
      const totalMovsCount = Math.max(total + extraMemItems.length, allMemRows.length);
      if (sumCards && sumCards[2]) {
        sumCards[2].textContent = `${totalMovsCount.toLocaleString('id-ID')}`;
      }
      // Compute chronological running balance purely from movements
      let chronoItems = [...mergedRawItems].sort((a, b) => {
        const isAwalA = String(a.ref || '').trim().toUpperCase() === 'AWAL';
        const isAwalB = String(b.ref || '').trim().toUpperCase() === 'AWAL';
        if (isAwalA && !isAwalB) return -1;
        if (!isAwalA && isAwalB) return 1;
        return String(a.timestamp || a.date || '').localeCompare(String(b.timestamp || b.date || ''));
      });
      let runB = 0;
      chronoItems = chronoItems.map((it, idx) => {
        const qIn = Number(it.qtyIn) || 0;
        const qOut = Number(it.qtyOut) || 0;
        if (idx === 0 && String(it.ref || '').trim().toUpperCase() === 'AWAL') {
          runB = Number.isFinite(Number(it.balanceAfter)) ? Number(it.balanceAfter) : (qIn - qOut);
        } else {
          runB = runB + qIn - qOut;
        }
        return { ...it, _calcBal: runB };
      });
      const scTypeFilterVal = document.getElementById('sc-type-filter')?.value || '';
      const displayItems = chronoItems.reverse().filter(it => {
        if (!scTypeFilterVal) return true;
        const enriched = memRowById.get(String(it.id || '')) || it;
        return typeof matchStockCardTypeFilter === 'function' ? matchStockCardTypeFilter(enriched, scTypeFilterVal) : true;
      });
      tbody.innerHTML = displayItems.map(mv => {
        const enriched = memRowById.get(String(mv.id || '')) || mv;
        const batchVal = enriched.displayBatch ?? enriched.batch ?? '-';
        const rawEd = enriched.displayEd ?? enriched.expiryDate ?? '';
        const edVal = (rawEd && typeof formatDateDDMMYYYY === 'function') ? (formatDateDDMMYYYY(rawEd) || '-') : (rawEd || '-');
        const distStaff = typeof resolveMovementDistributorAndStaff === 'function'
          ? resolveMovementDistributorAndStaff(enriched)
          : { distributor: Number(enriched.qtyIn) > 0 ? (enriched.supplier || '-') : '-', staff: enriched.staffName || '-' };
        const staffVal = enriched.displayStaff ?? distStaff.staff;
        const txDetailVal = enriched.displayTxType || (typeof window.formatDetailedStockCardTxType === 'function' ? window.formatDetailedStockCardTxType(enriched) : (enriched.type || '-'));
        const balVal = enriched.computedBalance !== undefined ? enriched.computedBalance : (mv._calcBal !== undefined ? mv._calcBal : (Number(enriched.balanceAfter) || 0));
        return `
        <tr>
          <td class="py-2 px-3 text-xs tabular-nums whitespace-nowrap text-center">${escapeHtml(typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(enriched.date) : enriched.date)}</td>
          <td class="py-2 px-3 font-mono text-xs whitespace-nowrap text-center">${escapeHtml(enriched.ref)}</td>
          <td class="py-2 px-3 text-xs font-semibold text-center">${escapeHtml(txDetailVal)}</td>
          <td class="py-2 px-3 text-xs font-medium text-slate-700 dark:text-slate-300 text-center">${escapeHtml(staffVal || '-')}</td>
          <td class="py-2 px-3 font-mono text-xs text-center">${escapeHtml(batchVal)}</td>
          <td class="py-2 px-3 text-xs tabular-nums whitespace-nowrap text-center">${escapeHtml(edVal)}</td>
          <td class="py-2 px-3 tabular-nums text-emerald-600 font-semibold text-center">${Number(enriched.qtyIn) > 0 ? '+' + enriched.qtyIn : '-'}</td>
          <td class="py-2 px-3 tabular-nums text-rose-600 font-semibold text-center">${Number(enriched.qtyOut) > 0 ? '-' + enriched.qtyOut : '-'}</td>
          <td class="py-2 px-3 tabular-nums font-bold text-center">${Number(balVal) || 0}</td>
        </tr>`;
      }).join('');
      renderPagerBar(bar, 'stockCard', totalMovsCount);
    }).catch(() => {});
  };

  // Query SQLite LIMIT/OFFSET for Sales Recap when partialHistory is active
  const memRenderRecapsView = window.renderRecapsView;
  window.renderRecapsView = function () {
    memRenderRecapsView();
    if (activeRecapTab !== 'sales') return;
    if (!state?._historyMeta?.partial || !canUseSqliteServerPaging() || typeof window.ApotekSQLite.fetchHistoryPage !== 'function') {
      return;
    }
    const fromStr = document.getElementById('recap-date-from')?.value || '';
    const toStr = document.getElementById('recap-date-to')?.value || '';
    const bodyEl = document.getElementById('recap-table-body');
    const bar = ensurePagerBar(bodyEl, 'recap', () => window.renderRecapsView());
    const st = pagerState.recap;
    const reqId = ++sqlCache.recapReqId;
    const offset = (st.page - 1) * st.pageSize;

    window.ApotekSQLite.fetchHistoryPage({
      type: 'transactions',
      dateFrom: fromStr,
      dateTo: toStr,
      limit: st.pageSize,
      offset
    }).then(res => {
      if (reqId !== sqlCache.recapReqId) return;
      if (!res || !res.ok || !Array.isArray(res.items)) return;
      const total = Number(res.total) || 0;
      if (!total) return;
      // Ensure fetched older transactions exist in state.transactions so Detail/Struk/Edit modals work seamlessly
      const existingIds = new Set((state.transactions || []).map(x => String(x.id)));
      for (const tx of res.items) {
        if (!existingIds.has(String(tx.id))) {
          state.transactions.push(tx);
          existingIds.add(String(tx.id));
        }
      }
      bodyEl.innerHTML = res.items.map(t => `
        <tr>
          <td class="py-2 px-3 text-xs tabular-nums text-center">${escapeHtml(typeof formatSalesRecapDateTime === 'function' ? formatSalesRecapDateTime(t) : (typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(t.date) : t.date))}</td>
          <td class="py-2 px-3 font-mono text-xs font-semibold text-center">${escapeHtml(t.id)}</td>
          <td class="py-2 px-3 font-semibold text-center">${escapeHtml(t.customer || 'Umum')}</td>
          <td class="py-2 px-3 text-xs font-medium text-slate-700 dark:text-slate-300 text-center">${escapeHtml(t.staffName || state?.settings?.apotekerName || '-')}</td>
          <td class="py-2 px-3 text-xs text-center">${escapeHtml(t.paymentMethod || 'Tunai')}</td>
          <td class="py-2 px-3 font-bold tabular-nums text-center">${formatRupiah(t.total)}</td>
          <td class="py-2 px-3 whitespace-nowrap space-x-1 text-center">
            ${iconActionBtn('Rincian', 'text-sky-600', `openRecapDetailModal('sale', '${escapeHtml(t.id)}')`, ICON_DETAIL)}
            ${iconActionBtn('Edit', 'text-amber-600', `requestConfirmAction('Konfirmasi Edit Penjualan', 'Ubah data transaksi ${escapeHtml(t.id)}?', () => openEditSaleModal('${escapeHtml(t.id)}'), 'warning')`, ICON_EDIT)}
            ${iconActionBtn('Struk', 'text-indigo-600', `openReceiptModal('${escapeHtml(t.id)}')`, ICON_RECEIPT)}
            ${iconActionBtn('Hapus', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus Penjualan', 'Hapus transaksi ${escapeHtml(t.id)} dan kembalikan stok?', () => deleteSaleRecord('${escapeHtml(t.id)}'), 'danger')`, ICON_DELETE)}
          </td>
        </tr>
      `).join('');
      renderPagerBar(bar, 'recap', total);
    }).catch(() => {});
  };

})();
