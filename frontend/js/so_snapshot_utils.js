// =========================================================================
// so_snapshot_utils.js — Modul Snapshot & Pager Stock Opname (v73)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function buildPastDateStockMap(targetDateStr) {
  const refDate = String(targetDateStr || '').trim().slice(0, 10);
  const todayIso = typeof getTodayISO === 'function' ? getTodayISO() : '';
  const map = new Map();
  if (!refDate || !todayIso || refDate >= todayIso) {
    return map;
  }
  const movs = Array.isArray(state.stockMovements) ? state.stockMovements : [];
  if (!movs.length) return map;

  const netAfterMap = new Map();
  for (let i = 0; i < movs.length; i++) {
    const mv = movs[i];
    if (!mv) continue;
    const mvDate = String(mv.date || '').slice(0, 10);
    if (!mvDate || mvDate <= refDate) continue;
    const medId = String(mv.medicineId || '');
    if (!medId) continue;
    const qIn = Number(mv.qtyIn) || 0;
    const qOut = Number(mv.qtyOut) || 0;
    netAfterMap.set(medId, (netAfterMap.get(medId) || 0) + (qIn - qOut));
  }

  const meds = Array.isArray(state.medicines) ? state.medicines : [];
  for (let i = 0; i < meds.length; i++) {
    const m = meds[i];
    if (!m) continue;
    const curStock = Math.max(0, Number(m.stock) || 0);
    const afterNet = netAfterMap.get(String(m.id || '')) || 0;
    map.set(String(m.id || ''), Math.max(0, curStock - afterNet));
  }
  return map;
}

function getSoSystemStockForDate(med, targetDateStr, pastStockMap = null) {
  const curStock = Math.max(0, Number(med?.stock) || 0);
  const refDate = String(targetDateStr || '').trim().slice(0, 10);
  const todayIso = typeof getTodayISO === 'function' ? getTodayISO() : '';
  if (!refDate || !todayIso || refDate >= todayIso) {
    return curStock;
  }
  if (pastStockMap && pastStockMap.has(String(med?.id || ''))) {
    return pastStockMap.get(String(med.id || ''));
  }
  return curStock;
}

function getSoDisplaySystemStock(med, draft, targetDateStr, pastStockMap = null) {
  if (draft && draft.adjusted && draft.systemStock !== undefined && Number.isFinite(Number(draft.systemStock))) {
    return Math.max(0, Number(draft.systemStock));
  }
  return getSoSystemStockForDate(med, targetDateStr, pastStockMap);
}

function syncAutomaticSoSnapshot(showNotice = false, preserveDrafts = false) {
  if (isSoSessionActive()) {
    onSoDateInputChanged();
    return;
  }
  _soPastMapCache = { date: '', movLen: -1, medLen: -1, map: null };
  renderStockOpnameTable();
  if (showNotice) showToast('Tanggal SO diperbarui. Klik "Mulai SO" untuk memulai sesi.');
}

const _soPager = { page: 1, pageSize: 50, lastKey: '' };
let _soDraftSaveTimer = null;
let _soPastMapCache = { date: '', movLen: -1, medLen: -1, map: null };

function scheduleSoDraftSave() {
  if (_soDraftSaveTimer) clearTimeout(_soDraftSaveTimer);
  _soDraftSaveTimer = setTimeout(() => {
    _soDraftSaveTimer = null;
    if (typeof saveState === 'function') saveState();
  }, 600);
}

function getCachedPastDateStockMap(targetDateStr) {
  const movs = Array.isArray(state.stockMovements) ? state.stockMovements : [];
  const meds = Array.isArray(state.medicines) ? state.medicines : [];
  if (
    _soPastMapCache.date === targetDateStr &&
    _soPastMapCache.movLen === movs.length &&
    _soPastMapCache.medLen === meds.length &&
    _soPastMapCache.map
  ) {
    return _soPastMapCache.map;
  }
  const map = buildPastDateStockMap(targetDateStr);
  _soPastMapCache = { date: targetDateStr, movLen: movs.length, medLen: meds.length, map };
  return map;
}

function renderSoPagerBar(tbody, totalItems) {
  const wrapper = tbody.closest('.overflow-x-auto') || tbody;
  let bar = document.getElementById('pager-bar-stockOpname');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'pager-bar-stockOpname';
    bar.className = 'w-full flex flex-wrap items-center justify-between gap-2 pt-3 mt-2 border-t border-slate-200/70 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300';
    wrapper.insertAdjacentElement('afterend', bar);
  }
  if (!totalItems) {
    bar.innerHTML = '';
    return;
  }
  const totalPages = Math.max(1, Math.ceil(totalItems / _soPager.pageSize));
  if (_soPager.page > totalPages) _soPager.page = totalPages;
  if (_soPager.page < 1) _soPager.page = 1;

  const startIdx = (_soPager.page - 1) * _soPager.pageSize + 1;
  const endIdx = Math.min(totalItems, _soPager.page * _soPager.pageSize);

  bar.innerHTML = `
    <div class="flex items-center gap-2">
      <span>Menampilkan <b>${startIdx.toLocaleString('id-ID')}–${endIdx.toLocaleString('id-ID')}</b> dari <b>${totalItems.toLocaleString('id-ID')}</b> obat</span>
      <select id="so-page-size-select" class="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-semibold">
        ${[50, 100, 200].map(sz => `<option value="${sz}" ${sz === _soPager.pageSize ? 'selected' : ''}>${sz} / hal</option>`).join('')}
      </select>
    </div>
    <div class="flex items-center gap-1.5">
      <button type="button" data-so-nav="first" ${_soPager.page <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">« Awal</button>
      <button type="button" data-so-nav="prev" ${_soPager.page <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">‹ Sebelumnya</button>
      <span class="px-2 font-bold tabular-nums">Hal ${_soPager.page.toLocaleString('id-ID')} / ${totalPages.toLocaleString('id-ID')}</span>
      <button type="button" data-so-nav="next" ${_soPager.page >= totalPages ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">Berikutnya ›</button>
      <button type="button" data-so-nav="last" ${_soPager.page >= totalPages ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">Akhir »</button>
    </div>
  `;

  const sel = document.getElementById('so-page-size-select');
  if (sel) {
    sel.onchange = () => {
      _soPager.pageSize = Number(sel.value) || 50;
      _soPager.page = 1;
      renderStockOpnameTable();
    };
  }
  bar.querySelectorAll('[data-so-nav]').forEach(btn => {
    btn.onclick = () => {
      const act = btn.getAttribute('data-so-nav');
      if (act === 'first') _soPager.page = 1;
      if (act === 'prev') _soPager.page = Math.max(1, _soPager.page - 1);
      if (act === 'next') _soPager.page = Math.min(totalPages, _soPager.page + 1);
      if (act === 'last') _soPager.page = totalPages;
      renderStockOpnameTable();
    };
  });
}

function getSoProgressCounts() {
  const meds = Array.isArray(state.medicines) ? state.medicines : [];
  let checkedCount = 0;
  for (let i = 0; i < meds.length; i++) {
    const d = soDraftMap[meds[i].id];
    if (d && (d.checked || d.adjusted)) checkedCount++;
  }
  return { checkedCount, totalCount: meds.length };
}
