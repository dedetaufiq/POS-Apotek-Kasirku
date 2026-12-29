// =========================================================================
// returns.js — Modul Penuh Retur Obat (v38)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function renderReturnsView() {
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

  renderReturnRefOptions();

  const tbody = document.getElementById('returns-history-tbody');
  if (!tbody) return;
  if (!list.length) {
    const msg = (dateFrom || dateTo) ? 'Tidak ada riwayat retur obat pada rentang tanggal tersebut.' : 'Belum ada riwayat retur obat.';
    tbody.innerHTML = `<tr><td colspan="9" class="py-6 text-center text-xs text-slate-400">${msg}</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map(r => {
    const medRef = (state.medicines || []).find(m => String(m.id) === String(r.medicineId));
    const qtyDisplay = formatReturnQtyWithUnit(r, medRef);
    return `
    <tr>
      <td class="py-2 pr-2 font-mono text-xs font-bold text-center">${escapeHtml(r.id)}</td>
      <td class="py-2 px-2 text-xs tabular-nums text-center">${escapeHtml(formatDateDDMMYYYY(r.date))}</td>
      <td class="py-2 px-2 text-xs font-semibold text-center">${escapeHtml(r.type)}</td>
      <td class="py-2 px-2 font-mono text-xs text-center">${escapeHtml(r.refNo || '-')}</td>
      <td class="py-2 px-2 font-semibold text-left col-med-name">${escapeHtml(r.medicineName)}</td>
      <td class="py-2 px-2 tabular-nums font-bold text-center">${escapeHtml(qtyDisplay)}</td>
      <td class="py-2 px-2 tabular-nums font-bold text-center">${formatRupiah(r.value || 0)}</td>
      <td class="py-2 px-2 text-xs text-center">${escapeHtml(r.reason || '-')}</td>
      <td class="py-2 pl-2 whitespace-nowrap space-x-1 text-center">
        ${iconActionBtn('Edit Item Retur', 'text-amber-600', `openEditReturnModal('${escapeJsAttr(r.id)}')`, ICON_EDIT)}
        ${iconActionBtn('Hapus Item Retur', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus Retur', 'Hapus item retur ${escapeJsAttr(r.id)} (${escapeJsAttr(r.medicineName)}) dan kembalikan penyesuaian stok?', () => deleteReturnItem('${escapeJsAttr(r.id)}'), 'danger')`, ICON_DELETE)}
      </td>
    </tr>
  `;
  }).join('');
}

