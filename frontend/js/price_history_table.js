// =========================================================================
// price_history_table.js — Modul Tabel, Waktu & Filter Riwayat Harga (v214)
// =========================================================================

function formatPriceHistoryDateTime(tsVal, dateFallback = '') {
  const raw = String(tsVal || dateFallback || '').trim();
  if (!raw) return '-';
  const norm = raw.replace('T', ' ').replace('t', ' ');
  const m = norm.match(/^(\d{4})-(\d{2})-(\d{2})(?:\s+(\d{2}:\d{2})(?::(\d{2}))?)?/);
  if (m) {
    return m[4] ? `${m[3]}/${m[2]}/${m[1]} ${m[4]}` : `${m[3]}/${m[2]}/${m[1]}`;
  }
  return typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(raw) : raw;
}
window.formatPriceHistoryDateTime = formatPriceHistoryDateTime;

function resetPriceHistoryFilters() {
  ['ph-search-input', 'ph-source-filter', 'ph-dir-filter', 'ph-date-from', 'ph-date-to'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  if (typeof onPriceHistoryFilterChange === 'function') onPriceHistoryFilterChange();
}
window.resetPriceHistoryFilters = resetPriceHistoryFilters;

function onPriceHistoryFilterChange() {
  const df = String(document.getElementById('ph-date-from')?.value || '').trim().slice(0, 10);
  const dt = String(document.getElementById('ph-date-to')?.value || '').trim().slice(0, 10);
  if (df && dt && df > dt && typeof showToast === 'function') {
    showToast('Tanggal "Dari" lebih besar dari tanggal "Sampai".', 'error');
  }
  priceHistoryPage = 1;
  renderPriceHistoryTable();
}

function changePriceHistoryPage(delta) {
  priceHistoryPage = Math.max(1, priceHistoryPage + delta);
  renderPriceHistoryTable();
}

function getFilteredPriceHistory() {
  const q = (document.getElementById('ph-search-input')?.value || '').toLowerCase().trim();
  const src = (document.getElementById('ph-source-filter')?.value || '').trim();
  const dir = (document.getElementById('ph-dir-filter')?.value || '').trim();
  const dateFrom = String(document.getElementById('ph-date-from')?.value || '').trim().slice(0, 10);
  const dateTo = String(document.getElementById('ph-date-to')?.value || '').trim().slice(0, 10);
  const list = Array.isArray(state.priceHistory) ? state.priceHistory : [];
  return list.filter(item => {
    if (!item) return false;
    if (src && item.source !== src && !String(item.source || '').startsWith(src)) return false;
    const diffVal = Number(item.diff) || ((Number(item.newSellPrice) || 0) - (Number(item.oldSellPrice) || 0));
    if (dir === 'up' && diffVal <= 0) return false;
    if (dir === 'down' && diffVal >= 0) return false;
    if (dateFrom || dateTo) {
      const dIso = String(item.date || item.timestamp || '').trim().slice(0, 10);
      if (!dIso) return false;
      if (dateFrom && dIso < dateFrom) return false;
      if (dateTo && dIso > dateTo) return false;
    }
    if (!q) return true;
    return (
      String(item.medicineName || '').toLowerCase().includes(q) ||
      String(item.sku || '').toLowerCase().includes(q) ||
      String(item.category || '').toLowerCase().includes(q) ||
      String(item.source || '').toLowerCase().includes(q) ||
      String(item.staff || item.staffName || '').toLowerCase().includes(q)
    );
  });
}

function renderPriceHistoryTable() {
  const tbody = document.getElementById('price-history-tbody');
  if (!tbody) return;
  const filtered = getFilteredPriceHistory();
  const pageSize = Math.max(10, parseInt(document.getElementById('ph-page-size')?.value, 10) || 50);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  if (priceHistoryPage > totalPages) priceHistoryPage = totalPages;

  const startIdx = (priceHistoryPage - 1) * pageSize;
  const pageItems = filtered.slice(startIdx, startIdx + pageSize);

  const countEl = document.getElementById('ph-count-label');
  const infoEl = document.getElementById('ph-page-info');
  const prevBtn = document.getElementById('ph-prev-btn');
  const nextBtn = document.getElementById('ph-next-btn');
  if (countEl) countEl.textContent = `${filtered.length.toLocaleString('id-ID')} riwayat perubahan`;
  if (infoEl) infoEl.textContent = `Hal ${priceHistoryPage} / ${totalPages}`;
  if (prevBtn) prevBtn.disabled = priceHistoryPage <= 1;
  if (nextBtn) nextBtn.disabled = priceHistoryPage >= totalPages;

  if (!pageItems.length) {
    tbody.innerHTML = `<tr><td colspan="9" class="py-6 text-center text-xs text-slate-400">Belum ada riwayat perubahan harga jual obat.</td></tr>`;
    return;
  }

  tbody.innerHTML = pageItems.map(h => {
    const diff = Number(h.diff) || ((Number(h.newSellPrice) || 0) - (Number(h.oldSellPrice) || 0));
    const diffClass = diff > 0
      ? 'text-emerald-600 dark:text-emerald-400'
      : diff < 0
        ? 'text-rose-600 dark:text-rose-400'
        : 'text-slate-500';
    const diffPrefix = diff > 0 ? '+' : '';
    return `
      <tr>
        <td class="py-2 px-3 text-xs tabular-nums whitespace-nowrap text-slate-500 text-center">${escapeHtml(formatPriceHistoryDateTime(h.timestamp, h.date))}</td>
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
}
