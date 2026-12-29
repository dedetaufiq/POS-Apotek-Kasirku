/**
 * pagination_patch.js - Paginasi DOM Berkecepatan Tinggi Terpadu (v10.201)
 * Mendukung seluruh menu & sub-menu tabel/katalog:
 * - Kasir (Katalog Obat & Modal Riwayat Transaksi)
 * - Obat & Stok
 * - Kartu Stok
 * - Harga Jual (Riwayat Perubahan Harga Jual)
 * - Import Obat (Pratinjau Import Massal)
 * - Retur Obat
 * - Biaya Operasional
 * - Rekap Pelayanan Resep
 * - Distributor / PBF
 * - Batch & FEFO
 * - Rekap / Riwayat Transaksi
 * - Perencanaan & Stok (Stok Min/Maks, Metode Konsumsi, Death Stock)
 * - Laporan (Semua Tab)
 */
(function () {
  const PAGE_SIZES = [50, 100, 200];
  function _escJsAttrPatch(val) {
    if (typeof window.escapeJsAttr === 'function') return window.escapeJsAttr(val);
    return escapeHtml(String(val ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r/g, '\\r').replace(/\n/g, '\\n').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029'));
  }

  const pagerState = {
    stockCard: { page: 1, pageSize: 50, lastKey: '' },
    recap: { page: 1, pageSize: 50, lastKey: '' },
    report: { page: 1, pageSize: 50, lastKey: '' },
    inventory: { page: 1, pageSize: 50, lastKey: '' },
    posCatalog: { page: 1, pageSize: 60, lastKey: '' },
    pareto: { page: 1, pageSize: 50, lastKey: '' },
    minmax: { page: 1, pageSize: 50, lastKey: '' },
    consumption: { page: 1, pageSize: 50, lastKey: '' },
    deathstock: { page: 1, pageSize: 50, lastKey: '' },
    fefo: { page: 1, pageSize: 50, lastKey: '' },
    importPreview: { page: 1, pageSize: 50, lastKey: '' },
    returns: { page: 1, pageSize: 50, lastKey: '' },
    priceHistory: { page: 1, pageSize: 50, lastKey: '' },
    expenses: { page: 1, pageSize: 50, lastKey: '' },
    rxRecap: { page: 1, pageSize: 50, lastKey: '' },
    suppliers: { page: 1, pageSize: 50, lastKey: '' },
    posHistoryModal: { page: 1, pageSize: 50, lastKey: '' }
  };

  function ensurePagerBar(anchorEl, pagerKey, onChange) {
    if (!anchorEl) return null;
    const barId = `pager-bar-${pagerKey}`;
    let bar = document.getElementById(barId);
    if (!bar) {
      bar = document.createElement('div');
      bar.id = barId;
      bar.className = 'w-full shrink-0 clear-both flex flex-wrap items-center justify-between gap-2 pt-3 mt-2 border-t border-slate-200/70 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300';
      const tbl = anchorEl.closest('table');
      const oxWrapper = anchorEl.closest('.overflow-x-auto');
      const directScrollWrapper = (tbl && tbl.parentElement && (
        tbl.parentElement.classList.contains('overflow-x-auto') ||
        tbl.parentElement.classList.contains('overflow-y-auto')
      )) ? tbl.parentElement : null;
      const tableWrapper = oxWrapper || directScrollWrapper || tbl;
      if (tableWrapper) {
        tableWrapper.insertAdjacentElement('afterend', bar);
      } else {
        anchorEl.insertAdjacentElement('afterend', bar);
      }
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
      bar.classList.add('hidden');
      return;
    }
    bar.classList.remove('hidden');

    const startIdx = (st.page - 1) * st.pageSize + 1;
    const endIdx = Math.min(totalItems, st.page * st.pageSize);
    const sizeChoices = pagerKey === 'posCatalog' ? [30, 60, 120, 200] : PAGE_SIZES;

    bar.innerHTML = `
      <div class="flex flex-wrap items-center gap-2">
        <span class="whitespace-nowrap">Menampilkan <b class="tabular-nums">${startIdx.toLocaleString('id-ID')}–${endIdx.toLocaleString('id-ID')}</b> dari <b class="tabular-nums">${totalItems.toLocaleString('id-ID')}</b> baris</span>
        <select data-pager-size="${pagerKey}" class="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-semibold whitespace-nowrap">
          ${sizeChoices.map(sz => `<option value="${sz}" ${sz === st.pageSize ? 'selected' : ''}>${sz} / hal</option>`).join('')}
        </select>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <button type="button" data-pager-nav="${pagerKey}:first" ${st.page <= 1 ? 'disabled' : ''}
          class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap cursor-pointer disabled:cursor-not-allowed">« Awal</button>
        <button type="button" data-pager-nav="${pagerKey}:prev" ${st.page <= 1 ? 'disabled' : ''}
          class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap cursor-pointer disabled:cursor-not-allowed">‹ Sebelumnya</button>
        <span class="px-2 font-bold tabular-nums whitespace-nowrap">Hal ${st.page.toLocaleString('id-ID')} / ${totalPages.toLocaleString('id-ID')}</span>
        <button type="button" data-pager-nav="${pagerKey}:next" ${st.page >= totalPages ? 'disabled' : ''}
          class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap cursor-pointer disabled:cursor-not-allowed">Berikutnya ›</button>
        <button type="button" data-pager-nav="${pagerKey}:last" ${st.page >= totalPages ? 'disabled' : ''}
          class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap cursor-pointer disabled:cursor-not-allowed">Akhir »</button>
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
      btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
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
    if (st.page < 1) st.page = 1;
    const start = (st.page - 1) * st.pageSize;
    return list.slice(start, start + st.pageSize);
  }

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

  // =========================================================================
  // 1. MENU KASIR (Katalog Obat & Modal Riwayat Transaksi Kasir)
  // =========================================================================
  window.renderPosCatalog = function () {
    if (typeof window.syncCartPricesWithMedicines === 'function') {
      window.syncCartPricesWithMedicines();
    }
    const q = (document.getElementById('pos-search-input')?.value || '').toLowerCase().trim();
    const cat = document.getElementById('pos-category-filter')?.value || '';
    const grid = document.getElementById('pos-catalog-grid');
    if (!grid) return;
    const bar = ensurePagerBar(grid, 'posCatalog', () => window.renderPosCatalog());

    const filtered = (Array.isArray(state.medicines) ? state.medicines : []).filter(m => {
      const matchCat = !cat || m.category === cat;
      const matchQ = !q ||
        String(m.name || '').toLowerCase().includes(q) ||
        String(m.sku || '').toLowerCase().includes(q) ||
        String(m.batch || '').toLowerCase().includes(q) ||
        String(m.notes || '').toLowerCase().includes(q) ||
        String(m.category || '').toLowerCase().includes(q);
      return matchCat && matchQ;
    }).sort((a, b) => {
      const stA = (Number(a.stock) || 0) > 0 ? 0 : 1;
      const stB = (Number(b.stock) || 0) > 0 ? 0 : 1;
      if (stA !== stB) return stA - stB;
      const rawEdA = (typeof window.getMedEarliestActiveExpiry === 'function') ? window.getMedEarliestActiveExpiry(a) : String(a.expiryDate || '').trim().slice(0, 10);
      const rawEdB = (typeof window.getMedEarliestActiveExpiry === 'function') ? window.getMedEarliestActiveExpiry(b) : String(b.expiryDate || '').trim().slice(0, 10);
      const edA = /^\d{4}-\d{2}-\d{2}$/.test(rawEdA) ? rawEdA : '9999-12-31';
      const edB = /^\d{4}-\d{2}-\d{2}$/.test(rawEdB) ? rawEdB : '9999-12-31';
      if (edA !== edB) return edA.localeCompare(edB);
      return String(a.name || '').localeCompare(String(b.name || ''));
    });

    if (!filtered.length) {
      grid.innerHTML = `<div class="col-span-full py-8 text-center text-xs text-slate-400">Obat tidak ditemukan.</div>`;
      renderPagerBar(bar, 'posCatalog', 0);
      return;
    }

    const pageRows = slicePage(filtered, 'posCatalog', `${q}|${cat}|${filtered.length}`);
    grid.innerHTML = pageRows.map(m => {
      const stock = typeof window.getEffectiveMedicineStock === 'function'
        ? window.getEffectiveMedicineStock(m)
        : (Number(m.stock) || 0);
      const disabled = stock <= 0;
      const earliestEd = (typeof window.getMedEarliestActiveExpiry === 'function') ? window.getMedEarliestActiveExpiry(m) : String(m.expiryDate || '').slice(0, 10);
      const isExp = !disabled && Boolean(earliestEd && typeof window.isExpiredDate === 'function' && window.isExpiredDate(earliestEd));
      return `
        <div class="rounded-xl border ${isExp ? 'border-rose-300 dark:border-rose-800 bg-rose-50/40 dark:bg-rose-950/20' : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30'} p-3 flex flex-col justify-between gap-2.5">
          <div>
            <div class="flex items-center justify-between gap-1">
              <span class="font-mono text-[11px] text-slate-500">${escapeHtml(m.sku)}</span>
              <span class="text-[11px] font-semibold px-2 py-0.5 rounded-full ${disabled ? 'bg-rose-100 text-rose-700' : (isExp ? 'bg-rose-600 text-white' : 'bg-brand-100 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300')}">
                ${isExp ? 'Sudah ED • ' : ''}Stok: ${escapeHtml(getDetailedStockTextSafe(m, stock))}
              </span>
            </div>
            <p class="text-sm font-bold text-slate-900 dark:text-white mt-1 line-clamp-1">${escapeHtml(m.name)}</p>
            ${String(m.notes || '').trim() ? `<p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">Catatan: ${escapeHtml(String(m.notes).trim())}</p>` : ''}
            ${getMedFefoBadgeHtmlSafe(m)}
          </div>
          <div class="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-slate-800">
            <span class="text-sm font-extrabold text-brand-700 dark:text-brand-400 tabular-nums">${formatRupiah(m.sellPrice)}</span>
            <button type="button" ${disabled ? 'disabled' : `onclick="addToCart('${_escJsAttrPatch(m.id)}')"`}
              class="px-3 py-1 rounded-lg text-xs font-semibold ${disabled ? 'bg-slate-200 dark:bg-slate-700 text-slate-400 cursor-not-allowed' : (isExp ? 'bg-rose-600 hover:bg-rose-700 text-white' : 'bg-brand-600 hover:bg-brand-700 text-white')}">
              ${disabled ? 'Habis' : (isExp ? 'Pilih (ED!)' : '+ Pilih')}
            </button>
          </div>
        </div>
      `;
    }).join('');
    renderPagerBar(bar, 'posCatalog', filtered.length);
  };

  window.renderPosSalesHistoryModal = function () {
    const tbody = document.getElementById('pos-history-tbody');
    if (!tbody) return;
    const bar = ensurePagerBar(tbody, 'posHistoryModal', () => window.renderPosSalesHistoryModal());
    const q = String(document.getElementById('pos-history-search')?.value || '').trim().toLowerCase();
    const scope = String(document.getElementById('pos-history-scope')?.value || 'today');
    const today = getTodayISO();

    let list = [...(state?.transactions || [])];
    if (scope === 'today') {
      list = list.filter(t => String(t.date || '').slice(0, 10) === today);
    }
    if (q) {
      list = list.filter(t => {
        const idMatch = String(t.id || '').toLowerCase().includes(q);
        const custMatch = String(t.customer || '').toLowerCase().includes(q);
        const phoneMatch = String(t.customerPhone || '').toLowerCase().includes(q);
        const itemMatch = Array.isArray(t.items) && t.items.some(it => String(it.name || '').toLowerCase().includes(q));
        return idMatch || custMatch || phoneMatch || itemMatch;
      });
    }

    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="6" class="py-8 text-center text-xs text-slate-400">Belum ada transaksi yang sesuai.</td></tr>`;
      renderPagerBar(bar, 'posHistoryModal', 0);
      return;
    }

    const pageRows = slicePage(list, 'posHistoryModal', `${scope}|${q}|${list.length}`);
    tbody.innerHTML = pageRows.map(t => {
      const timeStr = typeof formatTxDateTime === 'function'
        ? formatTxDateTime(t)
        : (typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(t.date || '') : (t.date || '-'));
      const safeId = escapeHtml(t.id);
      const safeIdJs = typeof window.escapeJsAttr === 'function'
        ? window.escapeJsAttr(t.id)
        : escapeHtml(String(t.id ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r/g, '\\r').replace(/\n/g, '\\n').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029'));
      const stLow = String(t.status || 'Selesai').trim().toLowerCase();
      const isVoid = ['batal', 'void', 'dibatalkan', 'cancelled', 'canceled'].includes(stLow);
      const stBadge = isVoid
        ? `<div class="mt-0.5"><span class="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">Batal</span></div>`
        : ((stLow === 'belum lunas' || stLow === 'sebagian')
          ? `<div class="mt-0.5"><span class="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-700">${escapeHtml(t.status)}</span></div>`
          : '');
      return `
        <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40 ${isVoid ? 'opacity-60' : ''}">
          <td class="py-2.5 px-3 font-mono text-xs font-bold text-slate-800 dark:text-slate-100 text-center whitespace-nowrap">${safeId}${stBadge}</td>
          <td class="py-2.5 px-3 text-xs text-slate-500 tabular-nums text-center whitespace-nowrap">${escapeHtml(timeStr)}</td>
          <td class="py-2.5 px-3 font-medium text-center">${escapeHtml(t.customer || 'Umum')}${t.customerPhone ? `<div class="text-[10px] font-normal text-slate-500">${escapeHtml(t.customerPhone)}</div>` : ''}</td>
          <td class="py-2.5 px-3 text-xs text-center whitespace-nowrap"><span class="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-semibold">${escapeHtml(t.paymentMethod || 'Tunai')}</span></td>
          <td class="py-2.5 px-3 font-bold tabular-nums text-center whitespace-nowrap">${formatRupiah(t.total)}</td>
          <td class="py-2.5 px-3 whitespace-nowrap text-center">
            <div class="inline-flex items-center gap-1">
              <button type="button" onclick="openReceiptModal('${safeIdJs}')" class="px-2 py-1 rounded-lg text-[11px] font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60">Struk</button>
              <button type="button" onclick="openPosTxDetailModal('${safeIdJs}')" class="px-2 py-1 rounded-lg text-[11px] font-bold bg-sky-50 hover:bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/60">Rincian</button>
              <button type="button" ${isVoid ? 'disabled' : `onclick="openPosTxEditModal('${safeIdJs}')"`} class="px-2 py-1 rounded-lg text-[11px] font-bold ${isVoid ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-amber-50 hover:bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60'}">Edit</button>
              <button type="button" onclick="confirmDeletePosTransaction('${safeIdJs}')" class="px-2 py-1 rounded-lg text-[11px] font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border border-rose-200/70 dark:border-rose-800/60">Hapus</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
    renderPagerBar(bar, 'posHistoryModal', list.length);
  };

  // =========================================================================
  // 2. MENU OBAT & STOK (inventory-tbody)
  // =========================================================================
  window.renderInventoryTable = function () {
    const q = (document.getElementById('inv-search')?.value || '').toLowerCase().trim();
    const cat = document.getElementById('inv-category-filter')?.value || '';
    const statusFilter = document.getElementById('inv-status-filter')?.value || '';
    const priceModeFilter = document.getElementById('inv-pricemode-filter')?.value || '';
    const sortMode = document.getElementById('inv-sort-select')?.value || 'default';

    const allMeds = Array.isArray(state.medicines) ? state.medicines : [];
    const baseFiltered = allMeds.filter(m => {
      const st = getStockStatus(m).label;
      const pMode = m.priceMode === 'manual' ? 'manual' : 'auto';
      const matchQ = typeof window._invMatchesMedicineQuery === 'function'
        ? window._invMatchesMedicineQuery(m, q)
        : (!q ||
            String(m.name || '').toLowerCase().includes(q) ||
            String(m.sku || '').toLowerCase().includes(q) ||
            String(m.category || '').toLowerCase().includes(q) ||
            String(m.batch || '').toLowerCase().includes(q) ||
            String(m.activeIngredient || '').toLowerCase().includes(q) ||
            String(m.notes || '').toLowerCase().includes(q));
      const matchCat = !cat || m.category === cat;
      const matchSt = !statusFilter || st === statusFilter;
      const matchPm = !priceModeFilter || pMode === priceModeFilter;
      return matchQ && matchCat && matchSt && matchPm;
    });
    const filtered = typeof window._invSortMedicines === 'function'
      ? window._invSortMedicines(baseFiltered, sortMode)
      : baseFiltered;

    const sumEl = document.getElementById('inv-filter-summary');
    if (sumEl) {
      const totVal = filtered.reduce((s, m) => s + (Math.max(0, Number(m?.stock) || 0) * Math.max(0, Number(m?.buyPrice) || 0)), 0);
      sumEl.innerHTML = `Menampilkan <b>${filtered.length.toLocaleString('id-ID')}</b> dari <b>${allMeds.length.toLocaleString('id-ID')}</b> obat • Nilai Stok (HPP): <b class="text-slate-700 dark:text-slate-200">${formatRupiah(Math.round(totVal))}</b>`;
    }

    const tbody = document.getElementById('inventory-tbody');
    if (!tbody) return;
    const bar = ensurePagerBar(tbody, 'inventory', () => window.renderInventoryTable());

    if (!filtered.length) {
      tbody.innerHTML = `<tr><td colspan="10" class="py-6 text-center text-xs text-slate-400">Tidak ada obat.</td></tr>`;
      renderPagerBar(bar, 'inventory', 0);
      return;
    }

    const ICON_STOCK_CARD = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"/></svg>`;
    const ICON_BARCODE = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" d="M3 5v14M7 5v14M10 5v14M14 5v14M17 5v14M21 5v14"/></svg>`;
    const pageRows = slicePage(filtered, 'inventory', `${q}|${cat}|${statusFilter}|${priceModeFilter}|${sortMode}|${filtered.length}`);

    tbody.innerHTML = pageRows.map(rawM => {
      const effStock = typeof window.getEffectiveMedicineStock === 'function'
        ? window.getEffectiveMedicineStock(rawM)
        : (Number(rawM.stock) || 0);
      if (typeof window.reconcileMedicineBatchesToStock === 'function') {
        window.reconcileMedicineBatchesToStock(rawM, effStock);
      } else if (Number(rawM.stock) !== effStock) {
        rawM.stock = effStock;
      }
      const m = { ...rawM, stock: effStock };
      const st = getStockStatus(m);
      const isManual = String(m.priceMode || '').toLowerCase() === 'manual';
      const modeBadge = isManual
        ? `<span class="inline-block mt-0.5 px-1.5 py-0.2 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">Manual</span>`
        : `<span class="inline-block mt-0.5 px-1.5 py-0.2 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">Otomatis</span>`;
      const noteHtml = String(m.notes || '').trim()
        ? `<div class="text-[11px] font-normal text-slate-500 dark:text-slate-400 mt-0.5">${escapeHtml(String(m.notes).trim())}</div>`
        : '';
      const dispEd = (typeof window.getMedEarliestActiveExpiry === 'function' ? window.getMedEarliestActiveExpiry(m) : '') || m.expiryDate || '';
      const activeBatchCnt = Array.isArray(m.batches) ? m.batches.filter(b => (Number(b?.qty) || 0) > 0).length : 0;
      const batchSub = activeBatchCnt > 1 ? `<div class="text-[10px] text-slate-400">${activeBatchCnt} batch</div>` : '';
      const effDisp = (Math.round(Math.max(0, effStock) * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 });
      const safeIdJs = _escJsAttrPatch(m.id);
      const safeNameJs = _escJsAttrPatch(m.name);
      const safeSkuJs = _escJsAttrPatch(m.sku);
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
            <div>${effDisp} <span class="text-[11px] font-semibold text-slate-500 dark:text-slate-400">${escapeHtml(m.unit || 'Strip')}</span></div>
            ${getDetailedStockSubHtmlSafe(m, effStock)}
          </td>
          <td class="py-2.5 px-2 tabular-nums text-xs text-center">${formatRupiah(m.buyPrice)}</td>
          <td class="py-2.5 px-2 tabular-nums text-center">
            <div class="font-bold text-brand-700 dark:text-brand-400">${formatRupiah(m.sellPrice)}</div>
            <div>${modeBadge}</div>
          </td>
          <td class="py-2.5 px-2 text-xs tabular-nums text-center"><div>${escapeHtml(typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(dispEd) : (dispEd || '-'))}</div>${batchSub}</td>
          <td class="py-2.5 px-2 text-center"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${st.badgeClass}">${escapeHtml(st.label)}</span></td>
          <td class="py-2.5 pl-2 whitespace-nowrap space-x-1 text-center">
            ${iconActionBtn('Barcode SKU', 'text-slate-600 dark:text-slate-300', `openBarcodePrintModal('${safeIdJs}')`, ICON_BARCODE)}
            ${iconActionBtn('Kartu Stok', 'text-emerald-600', `openMedicineStockCard('${safeIdJs}')`, ICON_STOCK_CARD)}
            ${iconActionBtn('Edit', 'text-sky-600', `requestConfirmAction('Konfirmasi Ubah Obat', 'Buka form ubah/edit untuk ${safeNameJs} (${safeSkuJs})?', () => openMedicineModal('${safeIdJs}'), 'warning')`, ICON_EDIT)}
            ${iconActionBtn('Hapus', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus Obat', 'Hapus obat ${safeNameJs} (${safeSkuJs})?', () => deleteMedicine('${safeIdJs}'), 'danger')`, ICON_DELETE)}
          </td>
        </tr>
      `;
    }).join('');
    renderPagerBar(bar, 'inventory', filtered.length);
  };

  // =========================================================================
  // 3. MENU KARTU STOK (sc-tbody)
  // =========================================================================
  let lastStockCardQuery = '';

  window.onStockCardSearchInput = function () {
    pagerState.stockCard.page = 1;
    window.renderStockCard();
  };

  window.resetStockCardPager = function () {
    if (pagerState.stockCard) pagerState.stockCard.page = 1;
  };

  window.onStockCardDateFilterChange = function () {
    const fVal = String(document.getElementById('sc-date-from')?.value || '').trim();
    const tVal = String(document.getElementById('sc-date-to')?.value || '').trim();
    if (fVal && tVal && fVal > tVal && typeof showToast === 'function') {
      showToast('Tanggal "Dari" lebih besar dari tanggal "Sampai".', 'error');
    }
    pagerState.stockCard.page = 1;
    window.renderStockCard();
  };

  window.renderStockCard = function () {
    const sel = document.getElementById('sc-medicine-select');
    if (!sel) return;
    const searchInp = document.getElementById('sc-medicine-search');
    const q = (searchInp?.value || '').toLowerCase().trim();
    lastStockCardQuery = q;

    const allMeds = Array.isArray(state.medicines) ? state.medicines : [];
    const matchingMeds = q
      ? allMeds.filter(m =>
          String(m.name || '').toLowerCase().includes(q) ||
          String(m.sku || '').toLowerCase().includes(q) ||
          String(m.batch || '').toLowerCase().includes(q) ||
          (Array.isArray(m.batches) && m.batches.some(b => (Number(b?.qty) || 0) > 0 && String(b?.batch || '').toLowerCase().includes(q)))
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

      if (prev && matchingMeds.some(m => String(m.id) === String(prev))) {
        sel.value = prev;
      } else if (q && matchingMeds.length === 1) {
        sel.value = matchingMeds[0].id;
      } else {
        sel.value = '';
      }
    }

    const med = sel.value ? matchingMeds.find(m => String(m.id) === String(sel.value)) : null;
    const tbody = document.getElementById('sc-tbody');
    const bar = ensurePagerBar(tbody, 'stockCard', () => window.renderStockCard());

    if (!med) {
      const sumEl = document.getElementById('sc-med-summary');
      if (sumEl) sumEl.innerHTML = '';
      const emptyMsg = !matchingMeds.length
        ? `Obat "${escapeHtml(searchInp?.value || '')}" tidak ditemukan.`
        : (q
            ? `Ditemukan ${matchingMeds.length} obat. Silakan pilih nama obat pada dropdown di atas untuk melihat kartu stok.`
            : 'Kartu stok siap. Silakan cari atau pilih nama obat pada dropdown di atas terlebih dahulu.');
      tbody.innerHTML = `<tr><td colspan="9" class="py-8 text-center text-xs text-slate-400">${emptyMsg}</td></tr>`;
      renderPagerBar(bar, 'stockCard', 0);
      return;
    }

    const _fmtSc1 = (v) => (Math.round((Number(v) || 0) * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 });
    const allUnfilteredRows = typeof computeStockCardRows === 'function' ? computeStockCardRows(med) : [];
    const movs = typeof getFilteredStockCardRows === 'function'
      ? getFilteredStockCardRows(med, allUnfilteredRows)
      : allUnfilteredRows;
    const latestCardBalance = typeof window.getEffectiveMedicineStock === 'function'
      ? window.getEffectiveMedicineStock(med)
      : (allUnfilteredRows.length ? (Math.max(0, Number(allUnfilteredRows[0].computedBalance ?? allUnfilteredRows[0].balanceAfter) || 0)) : (Number(med.stock) || 0));
    const totInFilt = movs.reduce((s, r) => s + Math.max(0, Number(r.qtyIn) || 0), 0);
    const totOutFilt = movs.reduce((s, r) => s + Math.max(0, Number(r.qtyOut) || 0), 0);

    const sumEl = document.getElementById('sc-med-summary');
    if (sumEl) {
      sumEl.innerHTML = `
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
          <span class="text-[11px] text-slate-500">Obat Terpilih</span>
          <p class="text-sm font-extrabold truncate">${escapeHtml(med.name)}</p>
          <p class="text-[11px] font-mono text-slate-500 mt-0.5">${escapeHtml(med.sku || '-')} • ${escapeHtml(med.category || '-')}</p>
        </div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
          <span class="text-[11px] text-slate-500">Stok Saat Ini</span>
          <p class="text-base font-extrabold tabular-nums">${_fmtSc1(latestCardBalance)} <span class="text-xs font-medium text-slate-500">${escapeHtml(med.unit || 'Unit')}</span></p>
          ${getDetailedStockSubHtmlSafe(med, latestCardBalance)}
          ${typeof formatMedicineBatchesBadgeHtml === 'function' ? formatMedicineBatchesBadgeHtml(med, latestCardBalance) : ''}
        </div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
          <span class="text-[11px] text-slate-500">Masuk / Keluar (Filter)</span>
          <p class="text-sm font-extrabold tabular-nums mt-0.5"><span class="text-emerald-600">+${_fmtSc1(totInFilt)}</span> <span class="text-slate-400 mx-1">/</span> <span class="text-rose-600">-${_fmtSc1(totOutFilt)}</span></p>
        </div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
          <span class="text-[11px] text-slate-500">Riwayat Mutasi</span>
          <p class="text-base font-extrabold tabular-nums">${movs.length.toLocaleString('id-ID')}${movs.length !== allUnfilteredRows.length ? ` <span class="text-xs font-normal text-slate-400">/ ${allUnfilteredRows.length.toLocaleString('id-ID')}</span>` : ''}</p>
        </div>
      `;
    }

    if (!movs.length) {
      tbody.innerHTML = `<tr><td colspan="9" class="py-5 text-center text-xs text-slate-400">Tidak ada mutasi yang sesuai filter.</td></tr>`;
      renderPagerBar(bar, 'stockCard', 0);
      return;
    }

    const scFrom = document.getElementById('sc-date-from')?.value || '';
    const scTo = document.getElementById('sc-date-to')?.value || '';
    const scType = document.getElementById('sc-type-filter')?.value || '';
    const pageRows = slicePage(movs, 'stockCard', `${med.id}:${scFrom}:${scTo}:${scType}:${movs.length}`);

    tbody.innerHTML = pageRows.map(mv => {
      const batchVal = mv.displayBatch ?? mv.batch ?? '-';
      const rawEd = mv.displayEd ?? mv.expiryDate ?? '';
      const edFormatted = (rawEd && rawEd !== '-')
        ? (typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(rawEd) : rawEd)
        : '-';
      const distStaff = typeof resolveMovementDistributorAndStaff === 'function'
        ? resolveMovementDistributorAndStaff(mv)
        : { staff: mv.staffName || '-' };
      const staffVal = mv.displayStaff ?? distStaff.staff;
      const txDetailVal = mv.displayTxType || (typeof window.formatDetailedStockCardTxType === 'function' ? window.formatDetailedStockCardTxType(mv) : (mv.type || '-'));
      return `
        <tr>
          <td class="py-2 px-3 text-xs tabular-nums whitespace-nowrap text-center">${escapeHtml(typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(mv.date) : mv.date)}</td>
          <td class="py-2 px-3 font-mono text-xs whitespace-nowrap text-center">${escapeHtml(mv.ref)}</td>
          <td class="py-2 px-3 text-xs font-semibold text-center">${escapeHtml(txDetailVal)}</td>
          <td class="py-2 px-3 text-xs font-medium text-slate-700 dark:text-slate-300 text-center">${escapeHtml(staffVal || '-')}</td>
          <td class="py-2 px-3 font-mono text-xs text-center">${escapeHtml(batchVal || '-')}</td>
          <td class="py-2 px-3 text-xs tabular-nums whitespace-nowrap text-center">${escapeHtml(edFormatted || '-')}</td>
          <td class="py-2 px-3 tabular-nums text-emerald-600 font-semibold text-center">${Number(mv.qtyIn) > 0 ? '+' + _fmtSc1(mv.qtyIn) : '-'}</td>
          <td class="py-2 px-3 tabular-nums text-rose-600 font-semibold text-center">${Number(mv.qtyOut) > 0 ? '-' + _fmtSc1(mv.qtyOut) : '-'}</td>
          <td class="py-2 px-3 tabular-nums font-bold text-center">${_fmtSc1(mv.computedBalance ?? mv.balanceAfter)}</td>
        </tr>
      `;
    }).join('');
    renderPagerBar(bar, 'stockCard', movs.length);
  };

  // =========================================================================
  // 4. MENU HARGA JUAL (price-history-tbody) - Awal, Sebelumnya, Berikutnya, Akhir
  // =========================================================================
  window.renderPriceHistoryTable = function () {
    const tbody = document.getElementById('price-history-tbody');
    if (!tbody) return;
    const legacyBar = document.getElementById('ph-next-btn')?.closest('div.flex');
    if (legacyBar) legacyBar.classList.add('hidden');

    const bar = ensurePagerBar(tbody, 'priceHistory', () => window.renderPriceHistoryTable());
    const q = (document.getElementById('ph-search-input')?.value || '').toLowerCase().trim();
    const src = (document.getElementById('ph-source-filter')?.value || '').trim();
    const dir = (document.getElementById('ph-dir-filter')?.value || '').trim();
    const df = String(document.getElementById('ph-date-from')?.value || '').trim().slice(0, 10);
    const dt = String(document.getElementById('ph-date-to')?.value || '').trim().slice(0, 10);
    const filtered = typeof getFilteredPriceHistory === 'function'
      ? getFilteredPriceHistory()
      : (Array.isArray(state.priceHistory) ? state.priceHistory : []);

    const countEl = document.getElementById('ph-count-label');
    if (countEl) countEl.textContent = `${filtered.length.toLocaleString('id-ID')} riwayat perubahan`;

    if (!filtered.length) {
      tbody.innerHTML = `<tr><td colspan="9" class="py-6 text-center text-xs text-slate-400">Belum ada riwayat perubahan harga jual obat.</td></tr>`;
      renderPagerBar(bar, 'priceHistory', 0);
      return;
    }

    const pageItems = slicePage(filtered, 'priceHistory', `${q}|${src}|${dir}|${df}|${dt}|${filtered.length}`);
    tbody.innerHTML = pageItems.map(h => {
      const diff = Number(h.diff) || ((Number(h.newSellPrice) || 0) - (Number(h.oldSellPrice) || 0));
      const diffClass = diff > 0
        ? 'text-emerald-600 dark:text-emerald-400'
        : diff < 0
          ? 'text-rose-600 dark:text-rose-400'
          : 'text-slate-500';
      const diffPrefix = diff > 0 ? '+' : '';
      const timeLabel = typeof window.formatPriceHistoryDateTime === 'function'
        ? window.formatPriceHistoryDateTime(h.timestamp, h.date)
        : formatDateDDMMYYYY(h.timestamp || h.date);
      return `
        <tr>
          <td class="py-2 px-3 text-xs tabular-nums whitespace-nowrap text-slate-500 text-center">${escapeHtml(timeLabel)}</td>
          <td class="py-2 px-3 font-mono text-xs whitespace-nowrap text-center">${escapeHtml(h.sku || '-')}</td>
          <td class="py-2 px-3 font-semibold text-left col-med-name">${escapeHtml(h.medicineName || '-')}</td>
          <td class="py-2 px-3 text-xs tabular-nums whitespace-nowrap text-slate-500 text-center">${formatRupiah(h.oldBuyPrice)} → ${formatRupiah(h.newBuyPrice)}</td>
          <td class="py-2 px-3 tabular-nums whitespace-nowrap text-slate-500 text-center">${formatRupiah(h.oldSellPrice)}</td>
          <td class="py-2 px-3 tabular-nums whitespace-nowrap font-bold text-brand-700 dark:text-brand-400 text-center">${formatRupiah(h.newSellPrice)}</td>
          <td class="py-2 px-3 tabular-nums whitespace-nowrap font-bold ${diffClass} text-center">${diffPrefix}${formatRupiah(diff)}</td>
          <td class="py-2 px-3 text-xs text-center"><span class="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-medium">${escapeHtml(h.source || '-')}</span></td>
          <td class="py-2 px-3 text-xs text-slate-600 dark:text-slate-300 text-center">${escapeHtml(h.staff || h.staffName || '-')}</td>
        </tr>
      `;
    }).join('');
    renderPagerBar(bar, 'priceHistory', filtered.length);
  };

  window.onPriceHistoryFilterChange = function () {
    const df = String(document.getElementById('ph-date-from')?.value || '').trim().slice(0, 10);
    const dt = String(document.getElementById('ph-date-to')?.value || '').trim().slice(0, 10);
    if (df && dt && df > dt && typeof showToast === 'function') {
      showToast('Tanggal "Dari" lebih besar dari tanggal "Sampai".', 'error');
    }
    pagerState.priceHistory.page = 1;
    window.renderPriceHistoryTable();
  };

  window.changePriceHistoryPage = function (delta) {
    pagerState.priceHistory.page = Math.max(1, pagerState.priceHistory.page + delta);
    window.renderPriceHistoryTable();
  };

  // =========================================================================
  // 5. MENU IMPORT OBAT (import-preview-tbody)
  // =========================================================================
  window.renderImportPreviewTable = function () {
    const tbody = document.getElementById('import-preview-tbody');
    if (!tbody) return;
    const bar = ensurePagerBar(tbody, 'importPreview', () => window.renderImportPreviewTable());

    if (!Array.isArray(stagedImportRows) || !stagedImportRows.length) {
      tbody.innerHTML = `<tr><td colspan="10" class="py-5 text-center text-slate-400">Tidak ada baris obat pada pratinjau.</td></tr>`;
      if (typeof syncImportDuplicateValidationUI === 'function') {
        syncImportDuplicateValidationUI({ hasDuplicates: false, duplicateIndices: new Set(), reasonsByIndex: new Map(), duplicateLabels: [] });
      }
      renderPagerBar(bar, 'importPreview', 0);
      return;
    }

    const catChoices = typeof getCategoryOptionChoices === 'function' ? getCategoryOptionChoices() : [];
    const dupInfo = typeof getStagedDuplicateNameAnalysis === 'function'
      ? getStagedDuplicateNameAnalysis()
      : { hasDuplicates: false, duplicateIndices: new Set(), reasonsByIndex: new Map(), duplicateLabels: [] };
    const q = String(document.getElementById('import-preview-search')?.value || '').toLowerCase().trim();
    const fMode = String(document.getElementById('import-preview-filter')?.value || 'all');

    const indexedRows = stagedImportRows
      .map((row, originalIdx) => ({ row, originalIdx }))
      .filter(({ row, originalIdx }) => {
        if (fMode === 'dup' && !dupInfo.duplicateIndices.has(originalIdx)) return false;
        if (fMode === 'warn' && !(typeof window.getImportRowPriceWarning === 'function' && window.getImportRowPriceWarning(row))) return false;
        if (!q) return true;
        return (
          String(row.name || '').toLowerCase().includes(q) ||
          String(row.sku || '').toLowerCase().includes(q) ||
          String(row.category || '').toLowerCase().includes(q) ||
          String(row.batch || '').toLowerCase().includes(q)
        );
      });

    if (!indexedRows.length) {
      tbody.innerHTML = `<tr><td colspan="10" class="py-5 text-center text-slate-400">Tidak ada baris pratinjau yang cocok dengan filter.</td></tr>`;
      if (typeof syncImportDuplicateValidationUI === 'function') syncImportDuplicateValidationUI(dupInfo);
      renderPagerBar(bar, 'importPreview', 0);
      return;
    }

    const _fmtImp1 = (v) => (Math.round(Math.max(0, Number(v) || 0) * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 });
    const pageItems = slicePage(indexedRows, 'importPreview', `imp:${q}:${fMode}:${indexedRows.length}:${stagedImportRows.length}`);

    tbody.innerHTML = pageItems.map(({ row: r, originalIdx: idx }) => {
      const currentCat = typeof resolveMatchedCategoryName === 'function' ? resolveMatchedCategoryName(r.category) : (r.category || 'Obat Bebas');
      const optionsList = catChoices.includes(currentCat) ? catChoices : [currentCat, ...catChoices];
      const selectHtml = `<select onchange="changeStagedImportCategory(${idx}, this.value)" class="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs text-slate-800 dark:text-slate-100">${
        optionsList.map(opt => `<option value="${escapeHtml(opt)}"${opt === currentCat ? ' selected' : ''}>${escapeHtml(opt)}</option>`).join('')
      }</select>`;

      const factor = Math.max(1, parseInt(r.unitConversion, 10) || 1);
      const pUnit = String(r.purchaseUnit || 'Box').trim() || 'Box';
      const sUnit = String(r.unit || 'Strip').trim() || 'Strip';
      const sellBadge = r.priceMode === 'auto'
        ? `<span class="ml-1 text-[10px] font-normal text-emerald-600 dark:text-emerald-400">(auto)</span>`
        : '';
      const priceWarn = typeof window.getImportRowPriceWarning === 'function' ? window.getImportRowPriceWarning(r) : null;
      const priceWarnHtml = priceWarn
        ? `<div class="mt-0.5"><span class="inline-block px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">⚠️ ${escapeHtml(priceWarn.label)}</span></div>`
        : '';

      const isDup = dupInfo.duplicateIndices.has(idx);
      const dupReason = dupInfo.reasonsByIndex.get(idx) || 'Nama obat sama';
      const rowClass = isDup ? 'bg-rose-50/90 dark:bg-rose-950/35 text-rose-950 dark:text-rose-100' : '';
      const nameBadgeHtml = isDup
        ? `<div class="mt-1"><span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-900/70 text-rose-700 dark:text-rose-200 border border-rose-300 dark:border-rose-700">${escapeHtml(dupReason)}</span></div>`
        : '';
      const noteSubHtml = String(r.notes || '').trim()
        ? `<div class="text-[11px] font-normal text-slate-500 dark:text-slate-400 mt-0.5">${escapeHtml(String(r.notes).trim())}</div>`
        : '';

      return `
        <tr class="${rowClass}">
          <td class="py-2 px-3 font-mono text-xs font-semibold text-center">${escapeHtml(r.sku)}</td>
          <td class="py-2 px-3 font-semibold ${isDup ? 'text-rose-700 dark:text-rose-300' : ''} text-left col-med-name">${escapeHtml(r.name)}${noteSubHtml}${nameBadgeHtml}</td>
          <td class="py-2 px-3 text-center">${selectHtml}</td>
          <td class="py-2 px-3 text-center">${escapeHtml(sUnit)}</td>
          <td class="py-2 px-3 tabular-nums text-center">${escapeHtml(pUnit)} <span class="text-slate-400">(isi ${factor})</span></td>
          <td class="py-2 px-3 tabular-nums text-center">${_fmtImp1(r.stock)} ${escapeHtml(sUnit)}</td>
          <td class="py-2 px-3 tabular-nums text-center">
            <div>${escapeHtml(formatDateDDMMYYYY(r.expiryDate))}</div>
            <div class="text-[11px] text-slate-400">${escapeHtml(r.batch || '-')}</div>
          </td>
          <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(r.buyPrice)}</td>
          <td class="py-2 px-3 tabular-nums font-semibold text-center"><div>${formatRupiah(r.sellPrice)}${sellBadge}</div>${priceWarnHtml}</td>
          <td class="py-2 px-3 whitespace-nowrap text-center">
            <div class="inline-flex items-center gap-1.5">
              <button type="button" onclick="editStagedImportRow(${idx})" class="px-2 py-1 rounded-lg text-[11px] font-semibold border border-sky-300 dark:border-sky-700 text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/40">Edit</button>
              <button type="button" onclick="removeStagedImportRow(${idx})" class="px-2 py-1 rounded-lg text-[11px] font-semibold border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40">Hapus</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    if (typeof syncImportDuplicateValidationUI === 'function') {
      syncImportDuplicateValidationUI(dupInfo);
    }
    renderPagerBar(bar, 'importPreview', indexedRows.length);
  };

  // =========================================================================
  // 6. MENU RETUR OBAT (returns-history-tbody)
  // =========================================================================
  window.resetReturnsDateFilter = function () {
    const f = document.getElementById('ret-date-from');
    const t = document.getElementById('ret-date-to');
    const qEl = document.getElementById('ret-history-search');
    const typeEl = document.getElementById('ret-history-type-filter');
    if (f) f.value = '';
    if (t) t.value = '';
    if (qEl) qEl.value = '';
    if (typeEl) typeEl.value = '';
    if (pagerState.returns) pagerState.returns.page = 1;
    window.renderReturnsView();
  };

  window.renderReturnsView = function () {
    const rawList = Array.isArray(state.returns) ? state.returns : [];
    const dateFrom = String(document.getElementById('ret-date-from')?.value || '').trim().slice(0, 10);
    const dateTo = String(document.getElementById('ret-date-to')?.value || '').trim().slice(0, 10);
    const qHist = String(document.getElementById('ret-history-search')?.value || '').trim().toLowerCase();
    const typeHist = String(document.getElementById('ret-history-type-filter')?.value || '').trim();
    const list = rawList.filter(r => {
      if (!r) return false;
      if (dateFrom || dateTo) {
        const d = String(r?.date || '').trim().slice(0, 10);
        if (!d) return false;
        if (dateFrom && d < dateFrom) return false;
        if (dateTo && d > dateTo) return false;
      }
      if (typeHist && String(r.type || r.returnType || 'Retur Penjualan') !== typeHist) return false;
      if (qHist) {
        const hay = `${r.id || ''} ${r.refNo || ''} ${r.medicineName || ''} ${r.sku || ''} ${r.reason || ''} ${r.supplierName || ''} ${r.batch || ''}`.toLowerCase();
        if (!hay.includes(qHist)) return false;
      }
      return true;
    });

    const badge = document.getElementById('nav-ret-badge');
    if (badge) badge.remove();

    if (typeof renderReturnRefOptions === 'function') renderReturnRefOptions();

    const tbody = document.getElementById('returns-history-tbody');
    if (!tbody) return;
    const bar = ensurePagerBar(tbody, 'returns', () => window.renderReturnsView());

    if (!list.length) {
      const msg = (dateFrom || dateTo || qHist || typeHist) ? 'Tidak ada riwayat retur obat yang sesuai filter.' : 'Belum ada riwayat retur obat.';
      tbody.innerHTML = `<tr><td colspan="9" class="py-6 text-center text-xs text-slate-400">${msg}</td></tr>`;
      renderPagerBar(bar, 'returns', 0);
      return;
    }

    const sortedList = typeof sortLatestFirst === 'function' ? sortLatestFirst(list) : [...list].reverse();
    const pageRows = slicePage(sortedList, 'returns', `ret:${dateFrom}:${dateTo}:${typeHist}:${qHist}:${sortedList.length}`);

    tbody.innerHTML = pageRows.map(r => {
      const medRef = (state.medicines || []).find(m => String(m.id) === String(r.medicineId));
      const qtyDisplay = typeof formatReturnQtyWithUnit === 'function' ? formatReturnQtyWithUnit(r, medRef) : `${r.qty || 0}`;
      const bSub = (r.batch && r.batch !== '-') ? `<div class="text-[10px] font-normal text-slate-400 font-mono">Batch: ${escapeHtml(r.batch)}${r.expiryDate ? ' • ED ' + escapeHtml(formatDateDDMMYYYY(r.expiryDate)) : ''}</div>` : '';
      return `
        <tr>
          <td class="py-2 pr-2 font-mono text-xs font-bold text-center">${escapeHtml(r.id)}</td>
          <td class="py-2 px-2 text-xs tabular-nums text-center">${escapeHtml(formatDateDDMMYYYY(r.date))}</td>
          <td class="py-2 px-2 text-xs font-semibold text-center">${escapeHtml(r.type)}</td>
          <td class="py-2 px-2 font-mono text-xs text-center">${escapeHtml(r.refNo || '-')}</td>
          <td class="py-2 px-2 font-semibold text-left col-med-name"><div>${escapeHtml(r.medicineName)}</div>${bSub}</td>
          <td class="py-2 px-2 tabular-nums font-bold text-center">${escapeHtml(qtyDisplay)}</td>
          <td class="py-2 px-2 tabular-nums font-bold text-center">${formatRupiah(r.value || 0)}</td>
          <td class="py-2 px-2 text-xs text-center">${escapeHtml(r.reason || '-')}</td>
          <td class="py-2 pl-2 whitespace-nowrap space-x-1 text-center">
            ${iconActionBtn('Edit Item Retur', 'text-amber-600', `openEditReturnModal('${_escJsAttrPatch(r.id)}')`, ICON_EDIT)}
            ${iconActionBtn('Hapus Item Retur', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus Retur', 'Hapus item retur ${_escJsAttrPatch(r.id)} (${_escJsAttrPatch(r.medicineName)}) dan kembalikan penyesuaian stok?', () => deleteReturnItem('${_escJsAttrPatch(r.id)}'), 'danger')`, ICON_DELETE)}
          </td>
        </tr>
      `;
    }).join('');
    renderPagerBar(bar, 'returns', sortedList.length);
  };

  // =========================================================================
  // 7. MENU BIAYA OPERASIONAL (exp-list-tbody)
  // =========================================================================
  const origRenderExpensesView = window.renderExpensesView;
  window.renderExpensesView = function () {
    if (typeof origRenderExpensesView === 'function') origRenderExpensesView();
    const tbody = document.getElementById('exp-list-tbody');
    if (!tbody) return;
    const bar = ensurePagerBar(tbody, 'expenses', () => window.renderExpensesView());

    const fromStr = document.getElementById('exp-filter-from')?.value || '';
    const toStr = document.getElementById('exp-filter-to')?.value || '';
    const catF = document.getElementById('exp-filter-category')?.value || '';
    const q = String(document.getElementById('exp-filter-search')?.value || '').toLowerCase().trim();
    const filtered = typeof window.getFilteredExpensesList === 'function'
      ? window.getFilteredExpensesList(false)
      : (state.expenses || []);
    if (!filtered.length) {
      renderPagerBar(bar, 'expenses', 0);
      return;
    }
    const pageRows = slicePage(filtered, 'expenses', `exp:${fromStr}:${toStr}:${catF}:${q}:${filtered.length}`);
    tbody.innerHTML = pageRows.map(e => {
      const safeIdJs = _escJsAttrPatch(e.id);
      const safeTitleJs = _escJsAttrPatch(e.title || e.id);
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
    renderPagerBar(bar, 'expenses', filtered.length);
  };

  // =========================================================================
  // 8. MENU REKAP PELAYANAN RESEP (rx-recap-tbody)
  // =========================================================================
  const origRenderPrescriptionRecapView = window.renderPrescriptionRecapView;
  window.renderPrescriptionRecapView = function () {
    if (typeof origRenderPrescriptionRecapView === 'function') origRenderPrescriptionRecapView();
    const tbody = document.getElementById('rx-recap-tbody');
    if (!tbody) return;
    const bar = ensurePagerBar(tbody, 'rxRecap', () => window.renderPrescriptionRecapView());

    const fromStr = document.getElementById('rx-recap-date-from')?.value || '';
    const toStr = document.getElementById('rx-recap-date-to')?.value || '';
    const q = (document.getElementById('rx-recap-search')?.value || '').toLowerCase().trim();

    const _isVoidRxP = (st) => {
      const s = String(st || '').trim().toLowerCase();
      return s === 'batal' || s === 'void' || s === 'dibatalkan' || s === 'cancelled' || s === 'canceled';
    };
    const rxRows = (state.transactions || []).filter(t => {
      if (!t || _isVoidRxP(t.status)) return false;
      const isRx = Boolean(t.prescription && t.prescription.isPrescription);
      if (!isRx) return false;
      if (!isDateInRange(t.date, fromStr, toStr)) return false;
      if (!q) return true;
      const rxNo = String(t.prescription.rxNo || '').toLowerCase();
      const doc = String(t.prescription.doctorName || '').toLowerCase();
      const pat = String(t.prescription.patientName || t.customer || '').toLowerCase();
      const addr = String(t.prescription.patientAddress || '').toLowerCase();
      const staff = String(t.staffName || t.prescription.staffName || '').toLowerCase();
      const itemsText = (t.items || []).map(i => `${String(i.name || '')} ${String(i.signa || '')}`).join(' ').toLowerCase();
      return rxNo.includes(q) || doc.includes(q) || pat.includes(q) || addr.includes(q) || staff.includes(q) || itemsText.includes(q);
    });

    if (!rxRows.length) {
      renderPagerBar(bar, 'rxRecap', 0);
      return;
    }

    const pageRows = slicePage(rxRows, 'rxRecap', `rx:${fromStr}:${toStr}:${q}:${rxRows.length}`);
    tbody.innerHTML = pageRows.map(t => {
      const rx = t.prescription || {};
      const patientName = rx.patientName || t.customer || 'Umum';
      const patientAddr = rx.patientAddress && rx.patientAddress !== '-' ? `<div class="text-[11px] text-slate-500 mt-0.5">${escapeHtml(rx.patientAddress)}</div>` : '';
      const itemsDetailHtml = (t.items || []).map(i => {
        const sText = i.signa && i.signa !== '-' ? ` — <span class="text-brand-700 dark:text-brand-300 font-medium">${escapeHtml(i.signa)}</span>` : '';
        return `<div>${escapeHtml(i.name)} (${i.qty})${sText}</div>`;
      }).join('') || '-';
      const feeVal = Number(rx.rxFee ?? t.rxFee) || 0;
      const safeId = typeof escapeJsAttr === 'function' ? escapeJsAttr(t.id) : escapeHtml(t.id);
      const safeNo = typeof escapeJsAttr === 'function' ? escapeJsAttr(rx.rxNo || t.id) : escapeHtml(rx.rxNo || t.id);

      const _isCashierRxP = (typeof getActiveSessionRole === 'function' && getActiveSessionRole() === 'cashier');
      const actionsHtml = [
        iconActionBtn('Cetak Etiket Obat', 'text-emerald-600', `printTransactionEtiket('${safeId}')`, ICON_RECEIPT),
        iconActionBtn('Rincian', 'text-sky-600', `openPrescriptionDetailModal('${safeId}')`, ICON_DETAIL),
        iconActionBtn('Edit', 'text-amber-600', `openPrescriptionEditModal('${safeId}')`, ICON_EDIT),
        _isCashierRxP ? '' : iconActionBtn('Hapus', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus Resep', 'Hapus data resep ${safeNo}?', () => deletePrescriptionRecord('${safeId}'), 'danger')`, ICON_DELETE)
      ].join('');

      return `
        <tr>
          <td class="py-2 px-3 tabular-nums whitespace-nowrap text-center">${escapeHtml(formatDateDDMMYYYY(t.date))}</td>
          <td class="py-2 px-3 font-mono font-semibold whitespace-nowrap text-center">${escapeHtml(rx.rxNo || '-')}</td>
          <td class="py-2 px-3 text-center">${escapeHtml(rx.doctorName || rx.doctor || '-')}</td>
          <td class="py-2 px-3 text-center"><div class="font-semibold">${escapeHtml(patientName)}</div>${patientAddr}</td>
          <td class="py-2 px-3 text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap text-center">${escapeHtml(t.staffName || rx.staffName || state?.settings?.apotekerName || '-')}</td>
          <td class="py-2 px-3 space-y-0.5 text-left col-med-name">${itemsDetailHtml}</td>
          <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(feeVal)}</td>
          <td class="py-2 px-3 font-bold tabular-nums text-center">${formatRupiah(Number(t.total) || 0)}</td>
          <td class="py-2 px-3 whitespace-nowrap text-center"><div class="inline-flex items-center gap-1">${actionsHtml}</div></td>
        </tr>
      `;
    }).join('');
    renderPagerBar(bar, 'rxRecap', rxRows.length);
  };

  // =========================================================================
  // 9. MENU DISTRIBUTOR / PBF (suppliers-tbody)
  // =========================================================================
  const origRenderSuppliersView = window.renderSuppliersView;
  window.renderSuppliersView = function () {
    if (typeof origRenderSuppliersView === 'function') origRenderSuppliersView();
    const tbody = document.getElementById('suppliers-tbody');
    if (!tbody) return;
    const bar = ensurePagerBar(tbody, 'suppliers', () => window.renderSuppliersView());
    const q = (document.getElementById('pbf-search-input')?.value || '').toLowerCase().trim();
    const list = typeof window.getFilteredSuppliersList === 'function'
      ? window.getFilteredSuppliersList()
      : (state.suppliers || []);
    if (typeof window.renderSuppliersSummaryBar === 'function') {
      window.renderSuppliersSummaryBar(list);
    }
    if (!list.length) {
      renderPagerBar(bar, 'suppliers', 0);
      return;
    }
    const pageRows = slicePage(list, 'suppliers', `pbf:${q}:${list.length}`);
    tbody.innerHTML = pageRows.map(s => {
      const st = typeof window.getSupplierActivityStats === 'function'
        ? window.getSupplierActivityStats(s.name)
        : { spCount: 0, unpaidTotal: 0 };
      const safeIdJs = _escJsAttrPatch(s.id);
      const safeNameJs = _escJsAttrPatch(s.name);
      const unpaidSub = st.unpaidTotal > 0
        ? `<div class="text-[10px] font-semibold text-rose-600 dark:text-rose-400 tabular-nums mt-0.5">${formatRupiah(Math.round(st.unpaidTotal))}</div>`
        : '';
      return `
        <tr>
          <td class="py-2.5 pr-2 text-left col-med-name">
            <p class="font-bold text-slate-900 dark:text-white">${escapeHtml(s.name)}</p>
            ${s.notes ? `<p class="text-[11px] text-slate-500">${escapeHtml(s.notes)}</p>` : ''}
          </td>
          <td class="py-2.5 px-2 font-mono text-xs text-center">${escapeHtml(s.licenseNo || '-')}</td>
          <td class="py-2.5 px-2 text-xs text-center">
            <p class="font-semibold">${escapeHtml(s.contactPerson || '-')}</p>
            <p class="text-slate-500 tabular-nums">${escapeHtml(s.phone || '-')}</p>
          </td>
          <td class="py-2.5 px-2 text-xs text-slate-600 dark:text-slate-300 text-center">${escapeHtml(s.address || '-')}</td>
          <td class="py-2.5 px-2 tabular-nums text-center">
            <div class="font-bold">${st.spCount.toLocaleString('id-ID')}</div>
            ${unpaidSub}
          </td>
          <td class="py-2.5 pl-2 whitespace-nowrap space-x-1 text-center">
            <button type="button" onclick="selectSupplierForSp('${safeNameJs}')" class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800 hover:bg-brand-100">Buat SP</button>
            ${iconActionBtn('Edit PBF', 'text-amber-600', `openEditSupplierModal('${safeIdJs}')`, ICON_EDIT)}
            ${iconActionBtn('Hapus PBF', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus PBF', 'Hapus distributor/PBF ${safeNameJs}?', () => deleteSupplier('${safeIdJs}'), 'danger')`, ICON_DELETE)}
          </td>
        </tr>
      `;
    }).join('');
    renderPagerBar(bar, 'suppliers', list.length);
  };

  // =========================================================================
  // 10. REKAP / RIWAYAT TRANSAKSI (recap-table-body)
  // =========================================================================
  const origRenderRecapsView = window.renderRecapsView;
  window.renderRecapsView = function () {
    const mainPanel = document.getElementById('recap-main-panel');
    const rxPanel = document.getElementById('recap-prescription-panel');
    const bodyEl = document.getElementById('recap-table-body');
    const footEl = document.getElementById('recap-table-foot');
    const bar = ensurePagerBar(bodyEl, 'recap', () => window.renderRecapsView());

    if (activeRecapTab === 'prescription') {
      document.querySelectorAll('.recap-tab-btn').forEach(btn => {
        const active = btn.getAttribute('data-recap-tab') === activeRecapTab;
        btn.className = `recap-tab-btn px-3 py-1.5 rounded-xl text-xs font-semibold transition ${active ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`;
      });
      if (mainPanel) mainPanel.classList.add('hidden');
      if (rxPanel) rxPanel.classList.remove('hidden');
      if (bar) bar.innerHTML = '';
      if (typeof clearRecapExtraPanels === 'function') clearRecapExtraPanels();
      if (typeof window.renderPrescriptionRecapView === 'function') window.renderPrescriptionRecapView();
      return;
    }

    if (mainPanel) mainPanel.classList.remove('hidden');
    if (rxPanel) rxPanel.classList.add('hidden');

    const fromStr = document.getElementById('recap-date-from')?.value || '';
    const toStr = document.getElementById('recap-date-to')?.value || '';

    if (activeRecapTab === 'sales') {
      document.querySelectorAll('.recap-tab-btn').forEach(btn => {
        const active = btn.getAttribute('data-recap-tab') === activeRecapTab;
        btn.className = `recap-tab-btn px-3 py-1.5 rounded-xl text-xs font-semibold transition ${active ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`;
      });

      const cardsEl = document.getElementById('recap-summary-cards');
      const headEl = document.getElementById('recap-table-head');
      const _isVoidRecP = (st) => { const s = String(st || '').trim().toLowerCase(); return s === 'batal' || s === 'void' || s === 'dibatalkan' || s === 'cancelled' || s === 'canceled'; };
      const rows = state.transactions.filter(t => t && !_isVoidRecP(t.status) && isDateInRange(t.date, fromStr, toStr));
      const retSum = typeof getSalesReturnsSummary === 'function'
        ? getSalesReturnsSummary(r => isDateInRange(r.date, fromStr, toStr))
        : { count: 0, totalValue: 0, totalHpp: 0, rows: [] };
      const grossOmset = rows.reduce((s, t) => s + (Number(t.total) || 0), 0);
      const grossHpp = rows.reduce((s, t) => s + (Number(t.hppTotal) || 0), 0);
      const omset = Math.max(0, grossOmset - (Number(retSum.totalValue) || 0));
      const hpp = Math.max(0, grossHpp - (Number(retSum.totalHpp) || 0));
      const retLabel = retSum.totalValue > 0 ? `-${formatRupiah(retSum.totalValue)}` : formatRupiah(0);

      if (typeof setRecapSummaryGridCols === 'function') setRecapSummaryGridCols(cardsEl, 5);
      cardsEl.innerHTML = `
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Transaksi</span><p class="text-base font-extrabold tabular-nums">${rows.length.toLocaleString('id-ID')}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Penjualan Kotor</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(grossOmset)}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Retur Penjualan</span><p class="text-base font-extrabold ${retSum.totalValue > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-200'} tabular-nums">${retLabel}</p><span class="text-[11px] text-slate-500">${(retSum.count || 0).toLocaleString('id-ID')} catatan retur</span></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Omset Bersih</span><p class="text-base font-extrabold text-brand-700 dark:text-brand-400 tabular-nums">${formatRupiah(omset)}</p><span class="text-[11px] text-slate-500">Kotor − Retur</span></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Laba</span><p class="text-base font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">${formatRupiah(omset - hpp)}</p><span class="text-[11px] text-slate-500">Koreksi HPP retur</span></div>
      `;

      headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">Tanggal</th><th class="py-2 px-3 text-center">Struk</th><th class="py-2 px-3 text-center">Pelanggan</th><th class="py-2 px-3 text-center">Petugas</th><th class="py-2 px-3 text-center">Metode</th><th class="py-2 px-3 text-center">Total</th><th class="py-2 px-3 text-center">Aksi</th></tr>`;
      if (!rows.length) {
        bodyEl.innerHTML = `<tr><td colspan="7" class="py-6 text-center text-xs text-slate-400">Tidak ada data.</td></tr>`;
        renderPagerBar(bar, 'recap', 0);
      } else {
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
              ${iconActionBtn('Rincian', 'text-sky-600', `openRecapDetailModal('sale', '${_escJsAttrPatch(t.id)}')`, ICON_DETAIL)}
              ${iconActionBtn('Edit', 'text-amber-600', `requestConfirmAction('Konfirmasi Edit Penjualan', 'Ubah data transaksi ${_escJsAttrPatch(t.id)}?', () => openEditSaleModal('${_escJsAttrPatch(t.id)}'), 'warning')`, ICON_EDIT)}
              ${iconActionBtn('Struk', 'text-indigo-600', `openReceiptModal('${_escJsAttrPatch(t.id)}')`, ICON_RECEIPT)}
              ${iconActionBtn('Hapus', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus Penjualan', 'Hapus transaksi ${_escJsAttrPatch(t.id)} dan kembalikan stok?', () => deleteSaleRecord('${_escJsAttrPatch(t.id)}'), 'danger')`, ICON_DELETE)}
            </td>
          </tr>
        `).join('');
        renderPagerBar(bar, 'recap', rows.length);
      }
      if (footEl) {
        footEl.innerHTML = (rows.length || retSum.count) && typeof buildRecapSummaryFootHtml === 'function'
          ? buildRecapSummaryFootHtml(7, 'Total Rincian Tabel', grossOmset, 'Retur Penjualan', retSum.count || 0, retSum.totalValue || 0, 'Omset Bersih', omset)
          : '';
      }
      if (typeof renderRecapReturnsPanel === 'function') {
        renderRecapReturnsPanel('Retur Penjualan', retSum.rows || [], grossOmset, retSum.totalValue || 0, omset);
      }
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
      const grossVal = rows.reduce((s, r) => s + (Number(r.totalPurchaseValue) || 0), 0);
      const retSum = typeof getPurchaseReturnsSummary === 'function'
        ? getPurchaseReturnsSummary(r => isDateInRange(r.date, fromStr, toStr))
        : { count: 0, totalValue: 0, rows: [] };
      const netVal = Math.max(0, grossVal - (Number(retSum.totalValue) || 0));
      const retLabel = retSum.totalValue > 0 ? `-${formatRupiah(retSum.totalValue)}` : formatRupiah(0);

      if (typeof setRecapSummaryGridCols === 'function') setRecapSummaryGridCols(cardsEl, 5);
      cardsEl.innerHTML = `
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Faktur</span><p class="text-base font-extrabold tabular-nums">${rows.length.toLocaleString('id-ID')}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Unit Masuk</span><p class="text-base font-extrabold tabular-nums">${units.toLocaleString('id-ID')}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Pembelian Kotor</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(grossVal)}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Retur Pembelian</span><p class="text-base font-extrabold ${retSum.totalValue > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-200'} tabular-nums">${retLabel}</p><span class="text-[11px] text-slate-500">${(retSum.count || 0).toLocaleString('id-ID')} catatan retur</span></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Nilai Beli Bersih</span><p class="text-base font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">${formatRupiah(netVal)}</p><span class="text-[11px] text-slate-500">Kotor − Retur</span></div>
      `;

      headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">Tanggal</th><th class="py-2 px-3 text-center">No. Terima</th><th class="py-2 px-3 text-center">Faktur</th><th class="py-2 px-3 text-center">PBF</th><th class="py-2 px-3 text-center">Unit</th><th class="py-2 px-3 text-center">Nilai</th><th class="py-2 px-3 text-center">Aksi</th></tr>`;
      if (!rows.length) {
        bodyEl.innerHTML = `<tr><td colspan="7" class="py-6 text-center text-xs text-slate-400">Tidak ada data.</td></tr>`;
        renderPagerBar(bar, 'recap', 0);
      } else {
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
              ${iconActionBtn(r.invoicePhoto ? 'Lihat Foto Faktur' : 'Unggah / Lihat Foto Faktur', r.invoicePhoto ? 'text-emerald-600' : 'text-slate-400', `openReceivingInvoicePhotoModal('${escapeJsAttr(r.id)}')`, typeof ICON_INVOICE_PHOTO !== 'undefined' ? ICON_INVOICE_PHOTO : ICON_RECEIPT)}
              ${typeof renderReceivingSpActionBtn === 'function' ? renderReceivingSpActionBtn(r) : ''}
              ${iconActionBtn('Rincian', 'text-sky-600', `openRecapDetailModal('receiving', '${_escJsAttrPatch(r.id)}')`, ICON_DETAIL)}
              ${iconActionBtn('Edit', 'text-amber-600', `requestConfirmAction('Konfirmasi Edit Penerimaan', 'Ubah data penerimaan ${_escJsAttrPatch(r.id)}?', () => openEditRcvModal('${_escJsAttrPatch(r.id)}'), 'warning')`, ICON_EDIT)}
              ${iconActionBtn('Hapus', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus Penerimaan', 'Hapus data penerimaan ${_escJsAttrPatch(r.id)}?', () => deleteReceivingRecord('${_escJsAttrPatch(r.id)}'), 'danger')`, ICON_DELETE)}
            </td>
          </tr>
        `).join('');
        renderPagerBar(bar, 'recap', rows.length);
      }
      if (footEl) {
        footEl.innerHTML = (rows.length || retSum.count) && typeof buildRecapSummaryFootHtml === 'function'
          ? buildRecapSummaryFootHtml(7, 'Total Rincian Faktur', grossVal, 'Retur Pembelian', retSum.count || 0, retSum.totalValue || 0, 'Nilai Beli Bersih', netVal)
          : '';
      }
      if (typeof renderRecapReturnsPanel === 'function') {
        renderRecapReturnsPanel('Retur Pembelian', retSum.rows || [], grossVal, retSum.totalValue || 0, netVal);
      }
      return;
    }

    if (bar) bar.innerHTML = '';
    if (typeof clearRecapExtraPanels === 'function') clearRecapExtraPanels();
    const cardsElSo = document.getElementById('recap-summary-cards');
    if (typeof setRecapSummaryGridCols === 'function') setRecapSummaryGridCols(cardsElSo, 3);
    if (typeof origRenderRecapsView === 'function') origRenderRecapsView();
  };

  // =========================================================================
  // 11. PERENCANAAN & STOK (Stok Min/Maks, Metode Konsumsi, Death Stock)
  // =========================================================================
  window.renderParetoAndMinMax = function () {
    if (typeof syncMinMaxParamInputsFromSettings === 'function') syncMinMaxParamInputsFromSettings();
    const tabTitleMap = {
      minmax: 'Perencanaan & Stok',
      consumption: 'Analisis Perencanaan Obat (Metode Konsumsi)',
      deathstock: 'Analisis Death Stock'
    };
    const rawTab = (typeof activeAnalysisTab === 'string' && activeAnalysisTab) ? activeAnalysisTab : 'minmax';
    const curTab = tabTitleMap[rawTab] ? rawTab : 'minmax';
    if (typeof activeAnalysisTab === 'string' && activeAnalysisTab !== curTab) activeAnalysisTab = curTab;
    const subTitleEl = document.getElementById('analysis-sub-title');
    if (subTitleEl) {
      subTitleEl.textContent = tabTitleMap[curTab];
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
    // Tab Pareto dipindahkan ke menu Analisis → Pareto / ABC (hemat CPU di DB besar)

    const _fmtPlan1 = (v) => (Math.round(Math.max(0, Number(v) || 0) * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 });

    // Tab 2: Analisis Stok Minimal dan Maksimal (hanya hitung & render bila tab aktif)
    const mq = (document.getElementById('minmax-search-input')?.value || '').toLowerCase().trim();
    const minmaxBody = document.getElementById('minmax-tbody');
    const minmaxBar = ensurePagerBar(minmaxBody, 'minmax', () => window.renderParetoAndMinMax());

    if (curTab === 'minmax' && minmaxBody) {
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
          const stock = Math.round(Math.max(0, typeof getEffectiveMedicineStock === 'function' ? getEffectiveMedicineStock(m) : (Number(m.stock) || 0)) * 10) / 10;
          const unitLbl = typeof getMedSellUnitName === 'function' ? getMedSellUnitName(m) : (m.sellUnit || m.unit || 'Strip');
          const mm = typeof getEffectiveMinMax === 'function'
            ? getEffectiveMinMax(m)
            : { minStock: 0, maxStock: 0, isComplete: false, avgDailySales: 0, leadTimeDays: 3, missingNote: '' };
          const minS = Number(mm.minStock) || 0;
          const maxS = Number(mm.maxStock) || 0;
          const st = typeof getStockStatus === 'function'
            ? getStockStatus(m)
            : { label: 'Aman', badgeClass: 'bg-emerald-100 text-emerald-700' };
          const rec = (stock <= 0 || (minS > 0 && stock <= minS)) ? Math.max(1, Math.ceil((Math.max(maxS, minS, 1) - Math.max(0, stock)) - 1e-9)) : 0;
          const activeSpList = typeof getActiveSpInfoForMedicine === 'function'
            ? getActiveSpInfoForMedicine(m, spInfoMap)
            : [];
          const spBadgeHtml = activeSpList.length
            ? `<div class="mt-1 flex flex-wrap items-center gap-1">${activeSpList.map(sp =>
                `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${sp.isDraft ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300' : 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300'}">Sudah di SP: ${escapeHtml(sp.label)} (${escapeHtml(sp.statusText)})</span>`
              ).join('')}</div>`
            : '';
          const formulaSub = (mm.avgDailySales > 0)
            ? `<div class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Rata-rata (${mm.avgDays || 30} hr): ${Number(mm.avgDailySales).toFixed(1)} ${escapeHtml(unitLbl)}/hr • LT: ${mm.leadTimeDays} hr • SS: ${mm.safetyStock ?? 0} ${escapeHtml(unitLbl)} (${mm.safetyDays ?? 2} hr) • Siklus: ${mm.cycleDays ?? 14} hr</div>`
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
              <td class="py-2.5 px-2 tabular-nums font-bold align-middle text-center">${_fmtPlan1(stock)} ${escapeHtml(unitLbl)}</td>
              <td class="py-2.5 px-2 tabular-nums align-middle text-center">${minS > 0 ? `${_fmtPlan1(minS)} ${escapeHtml(unitLbl)}` : '-'}</td>
              <td class="py-2.5 px-2 tabular-nums align-middle text-center">${maxS > 0 ? `${_fmtPlan1(maxS)} ${escapeHtml(unitLbl)}` : '-'}</td>
              <td class="py-2.5 px-2 align-middle text-center"><span class="inline-block px-2 py-0.5 rounded-full text-xs font-bold ${st.badgeClass}">${escapeHtml(st.label)}</span></td>
              <td class="py-2.5 px-2 text-center tabular-nums font-bold align-middle ${rec > 0 ? 'text-amber-600' : 'text-slate-400'}">${rec > 0 ? '+' + _fmtPlan1(rec) + ' ' + escapeHtml(unitLbl) : '-'}</td>
              <td class="py-2.5 px-2 align-middle text-center">
                <button type="button" onclick="reorderSingleMedicineToSp('${_escJsAttrPatch(m.id)}')"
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

    // Tab 3: Analisis Perencanaan Obat (Metode Konsumsi — hanya hitung bila tab aktif)
    const consBody = document.getElementById('consumption-tbody');
    const consBar = ensurePagerBar(consBody, 'consumption', () => window.renderParetoAndMinMax());
    if (curTab === 'consumption' && consBody) {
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
              <td class="py-2.5 px-2 tabular-nums align-middle text-center">${_fmtPlan1(r.soldQty)} ${escapeHtml(unitLbl)}</td>
              <td class="py-2.5 px-2 tabular-nums align-middle text-center">${r.avgPerMonth > 0 ? Number(r.avgPerMonth).toFixed(1) + ' ' + escapeHtml(unitLbl) : '-'}</td>
              <td class="py-2.5 px-2 tabular-nums font-semibold align-middle text-center">${r.totalNeed > 0 ? _fmtPlan1(r.totalNeed) + ' ' + escapeHtml(unitLbl) : '-'}</td>
              <td class="py-2.5 px-2 tabular-nums font-bold align-middle text-center">${_fmtPlan1(r.curStock)} ${escapeHtml(unitLbl)}</td>
              <td class="py-2.5 px-2 text-center tabular-nums font-bold align-middle ${r.orderPlan > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}">${r.orderPlan > 0 ? '+' + _fmtPlan1(r.orderPlan) + ' ' + escapeHtml(unitLbl) : '-'}</td>
              <td class="py-2.5 px-2 align-middle text-center">
                <button type="button" onclick="orderSingleConsumptionItemToSp('${_escJsAttrPatch(r.id)}', ${Number(r.orderPlan) || 0})"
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

    // Tab 4: Analisis Death Stock (hanya hitung bila tab aktif)
    const dsBody = document.getElementById('deathstock-tbody');
    const dsBar = ensurePagerBar(dsBody, 'deathstock', () => window.renderParetoAndMinMax());
    if (curTab === 'deathstock' && dsBody) {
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
              <td class="py-2.5 px-2 tabular-nums font-bold align-middle text-center">${_fmtPlan1(r.stockQty)} ${escapeHtml(r.unitLbl)}</td>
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

  // =========================================================================
  // 12. BATCH & FEFO (fefo-tbody)
  // =========================================================================
  window.resetFefoPager = function () {
    if (pagerState.fefo) pagerState.fefo.page = 1;
  };

  window.renderFefoView = function () {
    const tbody = document.getElementById('fefo-tbody');
    if (!tbody) return;
    if (typeof window.populateFefoCategoryFilter === 'function') window.populateFefoCategoryFilter();
    const bar = ensurePagerBar(tbody, 'fefo', () => window.renderFefoView());
    const q = (document.getElementById('fefo-search-input')?.value || '').toLowerCase().trim();
    const cat = String(document.getElementById('fefo-category-filter')?.value || '').trim();
    const filter = document.getElementById('fefo-filter-select')?.value || 'all';
    const expanded = typeof expandMedicineFefoBatchRows === 'function'
      ? expandMedicineFefoBatchRows(state.medicines)
      : [];
    const rows = typeof window.getFilteredFefoRows === 'function'
      ? window.getFilteredFefoRows(expanded)
      : expanded;

    if (typeof window.renderFefoSummaryCards === 'function') {
      window.renderFefoSummaryCards(expanded, rows);
    }

    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="9" class="py-6 text-center text-xs text-slate-400">Tidak ada data batch pada filter ini.</td></tr>`;
      renderPagerBar(bar, 'fefo', 0);
      return;
    }

    const _fmtQ1 = (v) => (Math.round(Math.max(0, Number(v) || 0) * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 });
    const pageRows = slicePage(rows, 'fefo', `fefo:${q}:${cat}:${filter}:${rows.length}`);
    tbody.innerHTML = pageRows.map(r => {
      const meta = typeof window.formatFefoRowMeta === 'function'
        ? window.formatFefoRowMeta(r)
        : { badgeClass: 'bg-slate-100 text-slate-600', priorityLabel: '-', edDisplay: '-', daysDisplay: '-', daysClass: '' };
      const safeIdJs = _escJsAttrPatch(r.id);
      return `
        <tr>
          <td class="py-2 pr-2 font-mono text-xs font-semibold text-center">${escapeHtml(r.sku)}</td>
          <td class="py-2 px-2 font-semibold text-left col-med-name">
            <div>${escapeHtml(r.name)}</div>
            <div class="text-[10px] font-normal text-slate-400">${escapeHtml(r.category || '-')}</div>
          </td>
          <td class="py-2 px-2 font-mono text-xs text-center">${escapeHtml(r.batch || '-')}</td>
          <td class="py-2 px-2 text-xs tabular-nums text-center">${escapeHtml(meta.edDisplay)}</td>
          <td class="py-2 px-2 tabular-nums font-bold ${meta.daysClass} text-center whitespace-nowrap">${escapeHtml(meta.daysDisplay)}</td>
          <td class="py-2 px-2 tabular-nums font-bold text-center whitespace-nowrap">${_fmtQ1(r.stock)} <span class="text-[10px] font-normal text-slate-500">${escapeHtml(r.unit || '')}</span></td>
          <td class="py-2 px-2 tabular-nums text-xs font-semibold text-right whitespace-nowrap">${formatRupiah(r.hppValue || 0)}</td>
          <td class="py-2 px-2 text-center"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${meta.badgeClass}">${escapeHtml(meta.priorityLabel)}</span></td>
          <td class="py-2 pl-2 text-center whitespace-nowrap">
            <div class="inline-flex items-center gap-1">
              <button type="button" onclick="openMedicineStockCard('${safeIdJs}')" title="Lihat Kartu Stok" class="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">Kartu</button>
              <button type="button" onclick="openMedicineModal('${safeIdJs}')" title="Edit Master Obat" class="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-sky-50 hover:bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300">Edit</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
    renderPagerBar(bar, 'fefo', rows.length);
  };

  // =========================================================================
  // 13. MENU LAPORAN (report-table-body)
  // =========================================================================
  window.renderActiveReport = function () {
    if (typeof populateReportYearFilter === 'function') populateReportYearFilter();

    document.querySelectorAll('.report-tab-btn').forEach(btn => {
      const active = btn.getAttribute('data-report-tab') === activeReportTab;
      btn.className = `report-tab-btn px-3 py-1.5 rounded-xl text-xs font-semibold transition ${active ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`;
    });

    const _finCtrlBar = document.getElementById('rep-finance-controls-bar');
    if (_finCtrlBar) _finCtrlBar.classList.toggle('hidden', activeReportTab !== 'finance');
    const _repPnlWrapEarly = document.getElementById('rep-pnl-statement-wrap');
    if (_repPnlWrapEarly && activeReportTab !== 'finance') _repPnlWrapEarly.classList.add('hidden');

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
    if (typeof setReportSummaryGridCols === 'function') setReportSummaryGridCols(cardsEl, 4);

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

    const _repPnlWrap = document.getElementById('rep-pnl-statement-wrap');
    if (_repPnlWrap && activeReportTab !== 'finance') _repPnlWrap.classList.add('hidden');
    if (activeReportTab === 'finance') {
      headingEl.textContent = 'Laporan Keuangan (Omset, Laba Kotor & Laba Bersih)';
      const _isVoidFinP = (st) => { const s = String(st || '').trim().toLowerCase(); return s === 'batal' || s === 'void' || s === 'dibatalkan' || s === 'cancelled' || s === 'canceled'; };
      const filteredTx = (state.transactions || []).filter(t => {
        if (!t || _isVoidFinP(t.status)) return false;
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
        const d = String(t.date || '').slice(0, 10);
        if (!d) return;
        if (!map.has(d)) map.set(d, { date: d, txCount: 0, omset: 0, hpp: 0, expense: 0 });
        const g = map.get(d);
        g.txCount += 1;
        g.omset += Number(t.total) || 0;
        g.hpp += Number(t.hppTotal) || 0;
      });
      (state.returns || []).forEach(ret => {
        if (!ret || _isVoidFinP(ret.status) || (ret.type || 'Retur Penjualan') !== 'Retur Penjualan') return;
        const d = String(ret.date || '').slice(0, 10);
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
      const pphPctFin = typeof getPphFinalPct === 'function' ? getPphFinalPct() : 0;
      const totPphFin = totOmset * (pphPctFin / 100);
      const incSoFin = typeof isPnlIncludeSoVariance === 'function' ? isPnlIncludeSoVariance() : false;
      const totSoFin = (state.stockOpnames || []).filter(s => {
        const d = String(s?.date || '');
        if (!d || !isDateInRange(d, dateFrom, dateTo)) return false;
        if (yearFilter && !d.startsWith(yearFilter)) return false;
        return true;
      }).reduce((s, r) => s + (Number(r?.valueImpact) || 0), 0);
      const totRugiBapFin = (state.stockDestructions || []).filter(b => {
        if (!b || ['batal', 'void', 'dibatalkan', 'cancelled', 'canceled'].includes(String(b?.status || '').trim().toLowerCase())) return false;
        const d = String(b?.date || '');
        if (!d || !isDateInRange(d, dateFrom, dateTo)) return false;
        if (yearFilter && !d.startsWith(yearFilter)) return false;
        return true;
      }).reduce((s, r) => s + Math.max(0, Number(r?.valueLoss ?? r?.value_loss) || 0), 0);
      const totNet = totGross - totExp - totRugiBapFin - totPphFin + (incSoFin ? totSoFin : 0);
      const pphLblFin = String(pphPctFin).replace('.', ',') + '%';
      if (typeof syncPnlSettingsUI === 'function') syncPnlSettingsUI();

      const pnlData = (typeof computeProfitLossData === 'function')
        ? computeProfitLossData({
            dateFrom,
            dateTo,
            yearFilter,
            query: q,
            groupMode: document.getElementById('rep-finance-group-select')?.value || 'daily'
          })
        : null;
      const netSalesDisp = pnlData ? pnlData.totNetSales : totOmset;
      const retSalesDisp = pnlData ? pnlData.totRetSales : 0;
      const grossProfDisp = pnlData ? pnlData.totGrossProfit : totGross;
      const expDisp = pnlData ? pnlData.totExpenses : totExp;
      const bapDisp = pnlData ? (pnlData.totRugiBap || 0) : totRugiBapFin;
      const pphDisp = pnlData ? pnlData.totPphFinal : totPphFin;
      const soDisp = pnlData ? pnlData.totSoVar : totSoFin;
      const netProfDisp = pnlData ? pnlData.totNetProfit : totNet;
      const pphLblDisp = pnlData ? (String(pnlData.pphPct).replace('.', ',') + '%') : pphLblFin;
      const incSoDisp = pnlData ? pnlData.includeSo : incSoFin;

      cardsEl.innerHTML = `
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
          <span class="text-xs text-slate-500">Omset Bersih</span>
          <p class="text-base font-extrabold tabular-nums">${formatRupiah(netSalesDisp)}</p>
          <p class="text-[10px] text-slate-400">Retur: -${formatRupiah(retSalesDisp)}</p>
        </div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
          <span class="text-xs text-slate-500">Laba Kotor</span>
          <p class="text-base font-extrabold text-brand-700 dark:text-brand-400 tabular-nums">${formatRupiah(grossProfDisp)}</p>
          <p class="text-[10px] text-slate-400">Margin: ${netSalesDisp > 0 ? ((grossProfDisp / netSalesDisp) * 100).toFixed(1) : '0.0'}%</p>
        </div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
          <span class="text-xs text-slate-500">Beban Ops, BAP &amp; PPh (${escapeHtml(pphLblDisp)})</span>
          <p class="text-base font-extrabold text-rose-600 tabular-nums">${formatRupiah(expDisp + bapDisp + pphDisp)}</p>
          <p class="text-[10px] text-slate-400">${bapDisp > 0 ? `BAP: ${formatRupiah(bapDisp)} • ` : ''}SO (${incSoDisp ? 'Aktif' : 'Catatan'}): ${formatRupiah(soDisp)}</p>
        </div>
        <div class="rounded-xl ${netProfDisp >= 0 ? 'bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800' : 'bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800'} p-3">
          <span class="text-xs font-bold ${netProfDisp >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}">Laba Bersih</span>
          <p class="text-base font-extrabold ${netProfDisp >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-600'} tabular-nums">${formatRupiah(netProfDisp)}</p>
          <p class="text-[10px] text-slate-500">Margin: ${netSalesDisp > 0 ? ((netProfDisp / netSalesDisp) * 100).toFixed(1) : '0.0'}%</p>
        </div>
      `;

      // Render Statement Laba Rugi (P&L) terpadu di #rep-pnl-statement-wrap
      const stWrap = document.getElementById('rep-pnl-statement-wrap');
      const stBody = document.getElementById('rep-pnl-statement-tbody');
      if (stWrap) stWrap.classList.remove('hidden');
      if (stBody && pnlData) {
        const pctFn = (v) => pnlData.totNetSales > 0 ? ((v / pnlData.totNetSales) * 100).toFixed(1) + '%' : '0.0%';
        stBody.innerHTML = `
          <tr><td class="py-1.5 px-3">1. Penjualan Kotor (Omset Bruto)</td><td class="py-1.5 px-3 text-right tabular-nums">${formatRupiah(pnlData.totGrossSales)}</td><td class="py-1.5 px-3 text-center text-xs text-slate-500">-</td></tr>
          <tr><td class="py-1.5 px-3">2. (-) Retur Penjualan</td><td class="py-1.5 px-3 text-right tabular-nums text-rose-600">-${formatRupiah(pnlData.totRetSales)}</td><td class="py-1.5 px-3 text-center text-xs text-slate-500">-</td></tr>
          <tr class="bg-slate-50 dark:bg-slate-800/40 font-semibold"><td class="py-1.5 px-3">3. Penjualan Bersih (Net Sales)</td><td class="py-1.5 px-3 text-right tabular-nums">${formatRupiah(pnlData.totNetSales)}</td><td class="py-1.5 px-3 text-center text-xs">100%</td></tr>
          <tr><td class="py-1.5 px-3">4. (-) Harga Pokok Penjualan (HPP Bersih)</td><td class="py-1.5 px-3 text-right tabular-nums text-rose-600">-${formatRupiah(pnlData.totNetHpp)}</td><td class="py-1.5 px-3 text-center text-xs text-slate-500">${pctFn(pnlData.totNetHpp)}</td></tr>
          <tr class="bg-brand-50/50 dark:bg-brand-950/20 font-bold"><td class="py-1.5 px-3">5. Laba Kotor (Gross Profit)</td><td class="py-1.5 px-3 text-right tabular-nums text-brand-700 dark:text-brand-400">${formatRupiah(pnlData.totGrossProfit)}</td><td class="py-1.5 px-3 text-center text-xs">${pctFn(pnlData.totGrossProfit)}</td></tr>
          <tr><td class="py-1.5 px-3">6. (-) Beban Operasional (${pnlData.expList.length} catatan)</td><td class="py-1.5 px-3 text-right tabular-nums text-rose-600">-${formatRupiah(pnlData.totExpenses)}</td><td class="py-1.5 px-3 text-center text-xs text-slate-500">${pctFn(pnlData.totExpenses)}</td></tr>
          <tr><td class="py-1.5 px-3">7. (-) Kerugian Pemusnahan Obat / BAP (${(pnlData.destrList || []).length} baris)</td><td class="py-1.5 px-3 text-right tabular-nums text-rose-600">-${formatRupiah(pnlData.totRugiBap || 0)}</td><td class="py-1.5 px-3 text-center text-xs text-slate-500">${pctFn(pnlData.totRugiBap || 0)}</td></tr>
          <tr><td class="py-1.5 px-3">8. (-) Estimasi PPh Final (${escapeHtml(pphLblDisp)})</td><td class="py-1.5 px-3 text-right tabular-nums text-rose-600">-${formatRupiah(pnlData.totPphFinal)}</td><td class="py-1.5 px-3 text-center text-xs text-slate-500">${escapeHtml(pphLblDisp)}</td></tr>
          <tr><td class="py-1.5 px-3">9. Selisih Stock Opname (${pnlData.soList.length} baris)</td><td class="py-1.5 px-3 text-right tabular-nums ${pnlData.totSoVar < 0 ? 'text-rose-600' : 'text-slate-700 dark:text-slate-200'}">${formatRupiah(pnlData.totSoVar)}</td><td class="py-1.5 px-3 text-center text-[11px] font-semibold ${pnlData.includeSo ? 'text-rose-600' : 'text-slate-400'}">${pnlData.includeSo ? 'Masuk Laba' : 'Catatan'}</td></tr>
          <tr class="bg-emerald-50/70 dark:bg-emerald-950/30 font-extrabold text-sm"><td class="py-2 px-3">10. LABA BERSIH (Net Profit)</td><td class="py-2 px-3 text-right tabular-nums ${pnlData.totNetProfit >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-600'}">${formatRupiah(pnlData.totNetProfit)}</td><td class="py-2 px-3 text-center text-xs">${pctFn(pnlData.totNetProfit)}</td></tr>
        `;
      }

      const finGroupMode = document.getElementById('rep-finance-group-select')?.value || 'daily';
      const finPeriodLabel = (p) => {
        const s = String(p || '');
        if (finGroupMode === 'yearly') return s.slice(0, 4) || s;
        if (finGroupMode === 'monthly') {
          const mNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
          const parts = s.split('-');
          const mIdx = (parseInt(parts[1], 10) || 1) - 1;
          return (parts.length >= 2 && mIdx >= 0 && mIdx < 12) ? `${mNames[mIdx]} ${parts[0]}` : s;
        }
        return typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(s) : s;
      };
      const finColHeader = finGroupMode === 'yearly' ? 'Tahun' : (finGroupMode === 'monthly' ? 'Bulan' : 'Tanggal');
      const finUnitLabel = finGroupMode === 'yearly' ? 'tahun' : (finGroupMode === 'monthly' ? 'bulan' : 'hari');

      const finRows = (pnlData && Array.isArray(pnlData.rows))
        ? pnlData.rows.map(r => ({
            period: r.period,
            omset: r.netSales,
            hpp: r.netHpp,
            gross: r.grossProfit,
            expense: r.expenses + (r.rugiBap || 0),
            net: r.netProfit
          }))
        : (() => {
            const pMap = new Map();
            groups.forEach(g => {
              const pk = finGroupMode === 'yearly' ? g.date.slice(0, 4) : (finGroupMode === 'monthly' ? g.date.slice(0, 7) : g.date);
              if (!pMap.has(pk)) pMap.set(pk, { period: pk, omset: 0, hpp: 0, expense: 0 });
              const acc = pMap.get(pk);
              acc.omset += g.omset;
              acc.hpp += g.hpp;
              acc.expense += g.expense;
            });
            return [...pMap.values()].sort((a, b) => b.period.localeCompare(a.period)).map(x => ({
              period: x.period,
              omset: x.omset,
              hpp: x.hpp,
              gross: x.omset - x.hpp,
              expense: x.expense,
              net: (x.omset - x.hpp) - x.expense - (x.omset * (pphPctFin / 100))
            }));
          })();
      const totHppDisp = pnlData ? pnlData.totNetHpp : totHpp;

      headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">${finColHeader}</th><th class="py-2 px-3 text-center">Omset</th><th class="py-2 px-3 text-center">HPP</th><th class="py-2 px-3 text-center">Laba Kotor</th><th class="py-2 px-3 text-center">Biaya Ops</th><th class="py-2 px-3 text-center">Laba Bersih</th></tr>`;
      if (!finRows.length) {
        bodyEl.innerHTML = `<tr><td colspan="6" class="py-6 text-center text-xs text-slate-400">Tidak ada data keuangan pada periode ini.</td></tr>`;
        renderPagerBar(bar, 'report', 0);
      } else {
        const pageRows = slicePage(finRows, 'report', `finance:${finGroupMode}:${dateFrom}:${dateTo}:${yearFilter}:${q}:${finRows.length}`);
        bodyEl.innerHTML = pageRows.map(g => {
          return `
            <tr>
              <td class="py-2 px-3 font-bold tabular-nums text-center">${escapeHtml(finPeriodLabel(g.period))}</td>
              <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(g.omset)}</td>
              <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(g.hpp)}</td>
              <td class="py-2 px-3 tabular-nums font-semibold text-brand-700 dark:text-brand-400 text-center">${formatRupiah(g.gross)}</td>
              <td class="py-2 px-3 tabular-nums text-rose-600 text-center">${formatRupiah(g.expense)}</td>
              <td class="py-2 px-3 text-center tabular-nums font-extrabold ${g.net >= 0 ? 'text-emerald-600' : 'text-rose-600'}">${formatRupiah(g.net)}</td>
            </tr>
          `;
        }).join('');
        renderPagerBar(bar, 'report', finRows.length);
      }

      footEl.innerHTML = `<tr><td class="py-2 px-3 text-center">Total Keseluruhan</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(netSalesDisp)}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totHppDisp)}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(grossProfDisp)}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(expDisp)}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(netProfDisp)}</td></tr>`;
      countEl.textContent = `${finRows.length.toLocaleString('id-ID')} ${finUnitLabel}`;
      return;
    }

    if (activeReportTab === 'fefo_ed') {
      headingEl.textContent = 'Laporan Batch & Kedaluwarsa (FEFO)';
      const baseList = typeof expandMedicineFefoBatchRows === 'function'
        ? expandMedicineFefoBatchRows(state.medicines || [])
        : (state.medicines || []);
      const normIsoEd = (v) => { const s = String(v || '').trim().slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : ''; };
      const rows = baseList
        .filter(m => !q || String(m.name || '').toLowerCase().includes(q) || String(m.sku || '').toLowerCase().includes(q) || String(m.batch || '').toLowerCase().includes(q))
        .sort((a, b) => (normIsoEd(a.expiryDate) || '9999-12-31').localeCompare(normIsoEd(b.expiryDate) || '9999-12-31'));
      const nowMs = Date.now();
      const expCount = rows.filter(m => { const e = normIsoEd(m.expiryDate); return e && new Date(e + 'T23:59:59').getTime() < nowMs; }).length;
      const nearCount = rows.filter(m => {
        const e = normIsoEd(m.expiryDate);
        if (!e) return false;
        const d = (new Date(e + 'T23:59:59').getTime() - nowMs) / 86400000;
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
          const edRaw = normIsoEd(m.expiryDate);
          let statusTxt = edRaw ? 'Aman' : 'Tanpa ED';
          let badgeCls = edRaw ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600';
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
      const retSum = typeof getPurchaseReturnsSummary === 'function'
        ? getPurchaseReturnsSummary(r =>
            isDateInRange(r.date, dateFrom, dateTo) &&
            (!yearFilter || String(r.date || '').startsWith(yearFilter)) &&
            (!q || String(r.medicineName || '').toLowerCase().includes(q) || String(r.refNo || '').toLowerCase().includes(q) || String(r.reason || '').toLowerCase().includes(q) || String(r.id || '').toLowerCase().includes(q))
          )
        : { count: 0, totalValue: 0, rows: [] };
      const getRcvVal = (r) => Number(r.totalPurchaseValue !== undefined && r.totalPurchaseValue !== null ? r.totalPurchaseValue : (r.totalAmount || 0)) || 0;
      const totGross = rows.reduce((s, r) => s + getRcvVal(r), 0);
      const totNet = Math.max(0, totGross - (Number(retSum.totalValue) || 0));
      const totItems = rows.reduce((s, r) => s + ((r.items || []).length), 0);
      const retLabel = retSum.totalValue > 0 ? `-${formatRupiah(retSum.totalValue)}` : formatRupiah(0);
      if (typeof setReportSummaryGridCols === 'function') setReportSummaryGridCols(cardsEl, 5);
      cardsEl.innerHTML = `
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Faktur Terima</span><p class="text-base font-extrabold tabular-nums">${rows.length.toLocaleString('id-ID')}</p><span class="text-[11px] text-slate-500">${totItems.toLocaleString('id-ID')} baris item</span></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Pembelian Kotor</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(totGross)}</p></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Retur Pembelian</span><p class="text-base font-extrabold ${retSum.totalValue > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-200'} tabular-nums">${retLabel}</p><span class="text-[11px] text-slate-500">${(retSum.count || 0).toLocaleString('id-ID')} catatan retur</span></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Pembelian Bersih</span><p class="text-base font-extrabold text-brand-700 dark:text-brand-400 tabular-nums">${formatRupiah(totNet)}</p><span class="text-[11px] text-slate-500">Kotor − Retur</span></div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Rata-rata Faktur</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(rows.length ? totGross / rows.length : 0)}</p><span class="text-[11px] text-slate-500">Nilai kotor / faktur</span></div>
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
      footEl.innerHTML = typeof buildRecapSummaryFootHtml === 'function'
        ? buildRecapSummaryFootHtml(5, 'Total Pembelian Kotor', totGross, 'Retur Pembelian', retSum.count || 0, retSum.totalValue || 0, 'Total Pembelian Bersih', totNet)
        : `<tr><td colspan="4" class="py-2 px-3 text-right">Total Pembelian Bersih</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totNet)}</td></tr>`;
      countEl.textContent = `${rows.length.toLocaleString('id-ID')} faktur`;
      return;
    }

    if (activeReportTab === 'returns_rep') {
      headingEl.textContent = 'Laporan Retur Obat';
      const _isVoidRetP = (st) => { const s = String(st || '').trim().toLowerCase(); return s === 'batal' || s === 'void' || s === 'dibatalkan' || s === 'cancelled' || s === 'canceled'; };
      const rawRet = (state.returns || []).filter(r =>
        r && !_isVoidRetP(r.status) &&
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

    const _isVoidPerP = (st) => { const s = String(st || '').trim().toLowerCase(); return s === 'batal' || s === 'void' || s === 'dibatalkan' || s === 'cancelled' || s === 'canceled'; };
    const filteredTx = (state.transactions || []).filter(t => {
      if (!t || _isVoidPerP(t.status)) return false;
      const okDate = isDateInRange(t.date, dateFrom, dateTo);
      const okYear = !yearFilter || String(t.date || '').startsWith(yearFilter);
      const okQ = !q || String(t.customer || '').toLowerCase().includes(q) || String(t.id || '').toLowerCase().includes(q);
      return okDate && okYear && okQ;
    });

    const groupKeyFn = activeReportTab === 'daily'
      ? (d) => String(d || '').slice(0, 10)
      : activeReportTab === 'monthly'
        ? (d) => String(d || '').slice(0, 7)
        : (d) => String(d || '').slice(0, 4);

    const map = new Map();
    filteredTx.forEach(t => {
      const key = groupKeyFn(t.date);
      if (!key) return;
      if (!map.has(key)) map.set(key, { period: key, txCount: 0, grossOmset: 0, retVal: 0, retCount: 0, omset: 0, grossHpp: 0, retHpp: 0, hpp: 0 });
      const g = map.get(key);
      g.txCount += 1;
      g.grossOmset += Number(t.total) || 0;
      g.grossHpp += Number(t.hppTotal) || 0;
    });
    const retList = typeof getReturnsByType === 'function'
      ? getReturnsByType('Retur Penjualan', ret =>
          isDateInRange(ret.date, dateFrom, dateTo) &&
          (!yearFilter || String(ret.date || '').startsWith(yearFilter)) &&
          (!q || String(ret.medicineName || '').toLowerCase().includes(q) || String(ret.refNo || '').toLowerCase().includes(q) || String(ret.id || '').toLowerCase().includes(q))
        )
      : (state.returns || []).filter(ret =>
          ret && (ret.type || ret.returnType || 'Retur Penjualan') === 'Retur Penjualan' &&
          isDateInRange(ret.date, dateFrom, dateTo) &&
          (!yearFilter || String(ret.date || '').startsWith(yearFilter)) &&
          (!q || String(ret.medicineName || '').toLowerCase().includes(q) || String(ret.refNo || '').toLowerCase().includes(q) || String(ret.id || '').toLowerCase().includes(q))
        );
    retList.forEach(ret => {
      const key = groupKeyFn(ret.date);
      if (!key) return;
      if (!map.has(key)) map.set(key, { period: key, txCount: 0, grossOmset: 0, retVal: 0, retCount: 0, omset: 0, grossHpp: 0, retHpp: 0, hpp: 0 });
      const g = map.get(key);
      g.retCount += 1;
      g.retVal += Math.max(0, Number(ret.totalValue ?? ret.value) || 0);
      g.retHpp += typeof getSalesReturnHpp === 'function' ? getSalesReturnHpp(ret) : 0;
    });
    map.forEach(g => {
      g.omset = Math.max(0, g.grossOmset - g.retVal);
      g.hpp = Math.max(0, g.grossHpp - g.retHpp);
    });

    const groups = [...map.values()].sort((a, b) => b.period.localeCompare(a.period));
    const totTx = groups.reduce((s, g) => s + g.txCount, 0);
    const totGross = groups.reduce((s, g) => s + g.grossOmset, 0);
    const totRet = groups.reduce((s, g) => s + g.retVal, 0);
    const totRetCnt = groups.reduce((s, g) => s + g.retCount, 0);
    const totOmset = groups.reduce((s, g) => s + g.omset, 0);
    const totHpp = groups.reduce((s, g) => s + g.hpp, 0);
    const totProfit = totOmset - totHpp;
    const retCardLbl = totRet > 0 ? `-${formatRupiah(totRet)}` : formatRupiah(0);

    headingEl.textContent = activeReportTab === 'daily' ? 'Omset Harian' : activeReportTab === 'monthly' ? 'Omset Bulanan' : 'Omset Tahunan';
    if (typeof setReportSummaryGridCols === 'function') setReportSummaryGridCols(cardsEl, 5);
    cardsEl.innerHTML = `
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Transaksi</span><p class="text-base font-extrabold tabular-nums">${totTx.toLocaleString('id-ID')}</p><span class="text-[11px] text-slate-500">${groups.length.toLocaleString('id-ID')} periode</span></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Penjualan Kotor</span><p class="text-base font-extrabold tabular-nums">${formatRupiah(totGross)}</p></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Retur Penjualan</span><p class="text-base font-extrabold ${totRet > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-200'} tabular-nums">${retCardLbl}</p><span class="text-[11px] text-slate-500">${totRetCnt.toLocaleString('id-ID')} catatan retur</span></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Omset Bersih</span><p class="text-base font-extrabold text-brand-700 dark:text-brand-400 tabular-nums">${formatRupiah(totOmset)}</p><span class="text-[11px] text-slate-500">Kotor − Retur</span></div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3"><span class="text-xs text-slate-500">Laba</span><p class="text-base font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">${formatRupiah(totProfit)}</p><span class="text-[11px] text-slate-500">Koreksi HPP retur</span></div>
    `;

    headEl.innerHTML = `<tr><th class="py-2 px-3 text-center">Periode</th><th class="py-2 px-3 text-center">Transaksi</th><th class="py-2 px-3 text-center">Penjualan Kotor</th><th class="py-2 px-3 text-center">Retur</th><th class="py-2 px-3 text-center">Omset Bersih</th><th class="py-2 px-3 text-center">HPP</th><th class="py-2 px-3 text-center">Laba</th></tr>`;
    if (!groups.length) {
      bodyEl.innerHTML = `<tr><td colspan="7" class="py-6 text-center text-xs text-slate-400">Tidak ada data.</td></tr>`;
      renderPagerBar(bar, 'report', 0);
    } else {
      const pageRows = slicePage(groups, 'report', `${activeReportTab}:${dateFrom}:${dateTo}:${yearFilter}:${q}:${groups.length}`);
      bodyEl.innerHTML = pageRows.map(g => {
        const pr = g.omset - g.hpp;
        const pLbl = (activeReportTab === 'daily' && typeof formatDateDDMMYYYY === 'function') ? formatDateDDMMYYYY(g.period) : g.period;
        return `
          <tr>
            <td class="py-2 px-3 font-bold tabular-nums text-center">${escapeHtml(pLbl)}</td>
            <td class="py-2 px-3 tabular-nums text-center">${g.txCount.toLocaleString('id-ID')}</td>
            <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(g.grossOmset)}</td>
            <td class="py-2 px-3 tabular-nums font-semibold ${g.retVal > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-400'} text-center">${g.retVal > 0 ? '-' + formatRupiah(g.retVal) : formatRupiah(0)}</td>
            <td class="py-2 px-3 tabular-nums font-bold text-center">${formatRupiah(g.omset)}</td>
            <td class="py-2 px-3 tabular-nums text-center">${formatRupiah(g.hpp)}</td>
            <td class="py-2 px-3 tabular-nums font-bold text-emerald-600 dark:text-emerald-400 text-center">${formatRupiah(pr)}</td>
          </tr>
        `;
      }).join('');
      renderPagerBar(bar, 'report', groups.length);
    }

    footEl.innerHTML = `<tr><td class="py-2 px-3 text-center">Total Keseluruhan</td><td class="py-2 px-3 tabular-nums text-center">${totTx.toLocaleString('id-ID')}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totGross)}</td><td class="py-2 px-3 tabular-nums ${totRet > 0 ? 'text-rose-600 dark:text-rose-400' : ''} text-center">${retCardLbl}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totOmset)}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totHpp)}</td><td class="py-2 px-3 tabular-nums text-center">${formatRupiah(totProfit)}</td></tr>`;
    countEl.textContent = `${groups.length.toLocaleString('id-ID')} baris`;
  };
})();
