// =========================================================================
// pos_catalog.js — Modul Pencarian & Render Katalog Kasir POS (v77)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function focusPosSearchInput(selectAll = false) {
  if (activeView !== 'pos') return;
  const inp = document.getElementById('pos-search-input');
  if (!inp) return;
  try {
    inp.focus();
    if (selectAll && inp.value) inp.select();
  } catch (_) {}
}

function syncPosSearchClearButton() {
  const inp = document.getElementById('pos-search-input');
  const btn = document.getElementById('pos-search-clear-btn');
  if (!inp || !btn) return;
  btn.classList.toggle('hidden', !String(inp.value || '').trim());
}

let _posSearchDebounceTimer = null;
function clearPosSearchAndFocus() {
  if (_posSearchDebounceTimer) {
    clearTimeout(_posSearchDebounceTimer);
    _posSearchDebounceTimer = null;
  }
  const inp = document.getElementById('pos-search-input');
  if (inp) inp.value = '';
  syncPosSearchClearButton();
  renderPosCatalog();
  focusPosSearchInput(false);
}

function onPosSearchInput() {
  syncPosSearchClearButton();
  if (_posSearchDebounceTimer) clearTimeout(_posSearchDebounceTimer);
  _posSearchDebounceTimer = setTimeout(() => {
    _posSearchDebounceTimer = null;
    renderPosCatalog();
  }, 150);
}

function handlePosSearchKeydown(event) {
  if (!event) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    clearPosSearchAndFocus();
    return;
  }
  if (event.key !== 'Enter') return;
  if (_posSearchDebounceTimer) {
    clearTimeout(_posSearchDebounceTimer);
    _posSearchDebounceTimer = null;
  }

  const inp = document.getElementById('pos-search-input');
  const rawQuery = String(inp?.value || '').trim();
  if (!rawQuery) return;

  event.preventDefault();
  const qLower = rawQuery.toLowerCase();
  const cat = document.getElementById('pos-category-filter')?.value || '';

  const pool = (state.medicines || []).filter(m => !cat || m.category === cat);
  const exactMatches = pool.filter(m =>
    String(m.sku || '').trim().toLowerCase() === qLower ||
    String(m.name || '').trim().toLowerCase() === qLower
  );
  const partialMatches = pool.filter(m =>
    String(m.name || '').toLowerCase().includes(qLower) ||
    String(m.sku || '').toLowerCase().includes(qLower) ||
    String(m.batch || '').toLowerCase().includes(qLower) ||
    String(m.notes || '').toLowerCase().includes(qLower) ||
    String(m.activeIngredient || '').toLowerCase().includes(qLower) ||
    String(m.category || '').toLowerCase().includes(qLower)
  );

  const candidate = exactMatches[0] || (partialMatches.length === 1 ? partialMatches[0] : null);
  if (candidate) {
    if ((Number(candidate.stock) || 0) <= 0) {
      showToast(`Stok ${candidate.name} habis.`, 'error');
      if (inp) inp.select();
      return;
    }
    const addedOk = addToCart(candidate.id);
    if (!addedOk) return;
    showToast(`Ditambahkan: ${candidate.name}`);
    if (inp) {
      inp.value = '';
      syncPosSearchClearButton();
      renderPosCatalog();
      inp.focus();
    }
  } else if (partialMatches.length > 1) {
    renderPosCatalog();
    showToast(`Ditemukan ${partialMatches.length} obat, pilih item atau ketik SKU lengkap.`);
  } else {
    renderPosCatalog();
    showToast(`Obat / SKU "${rawQuery}" tidak ditemukan.`, 'error');
    if (inp) inp.select();
  }
}

document.addEventListener('keydown', function (ev) {
  if (!ev || ev.defaultPrevented) return;
  if (ev.key === 'F2') {
    ev.preventDefault();
    if (activeView !== 'pos' && typeof switchView === 'function') {
      switchView('pos');
    }
    setTimeout(() => focusPosSearchInput(true), 20);
  }
});

function renderPosCatalog() {
  const q = (document.getElementById('pos-search-input').value || '').toLowerCase().trim();
  const cat = document.getElementById('pos-category-filter').value;
  const grid = document.getElementById('pos-catalog-grid');

  const filtered = state.medicines.filter(m => {
    const matchCat = !cat || m.category === cat;
    const matchQ = !q ||
      String(m.name).toLowerCase().includes(q) ||
      String(m.sku).toLowerCase().includes(q) ||
      String(m.batch || '').toLowerCase().includes(q) ||
      String(m.notes || '').toLowerCase().includes(q) ||
      String(m.category).toLowerCase().includes(q);
    return matchCat && matchQ;
  }).sort((a, b) => {
    const stA = (Number(a.stock) || 0) > 0 ? 0 : 1;
    const stB = (Number(b.stock) || 0) > 0 ? 0 : 1;
    if (stA !== stB) return stA - stB;
    const rawEdA = (typeof getMedEarliestActiveExpiry === 'function') ? getMedEarliestActiveExpiry(a) : String(a.expiryDate || '').trim().slice(0, 10);
    const rawEdB = (typeof getMedEarliestActiveExpiry === 'function') ? getMedEarliestActiveExpiry(b) : String(b.expiryDate || '').trim().slice(0, 10);
    const edA = /^\d{4}-\d{2}-\d{2}$/.test(rawEdA) ? rawEdA : '9999-12-31';
    const edB = /^\d{4}-\d{2}-\d{2}$/.test(rawEdB) ? rawEdB : '9999-12-31';
    if (edA !== edB) return edA.localeCompare(edB);
    return String(a.name || '').localeCompare(String(b.name || ''));
  });

  if (!filtered.length) {
    grid.innerHTML = `<div class="col-span-full py-8 text-center text-xs text-slate-400">Obat tidak ditemukan.</div>`;
    return;
  }

  grid.innerHTML = filtered.map(m => {
    const stock = typeof getEffectiveMedicineStock === 'function' ? getEffectiveMedicineStock(m) : (Number(m.stock) || 0);
    const disabled = stock <= 0;
    return `
      <div class="rounded-xl border border-slate-200 dark:border-slate-800 p-3 flex flex-col justify-between gap-2.5 bg-slate-50/50 dark:bg-slate-800/30">
        <div>
          <div class="flex items-center justify-between gap-1">
            <span class="font-mono text-[11px] text-slate-500">${escapeHtml(m.sku)}</span>
            <span class="text-[11px] font-semibold px-2 py-0.5 rounded-full ${stock > 0 ? 'bg-brand-100 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300' : 'bg-rose-100 text-rose-700'}">
              Stok: ${escapeHtml(formatDetailedStockText(m, stock))}
            </span>
          </div>
          <p class="text-sm font-bold text-slate-900 dark:text-white mt-1 line-clamp-1">${escapeHtml(m.name)}</p>
          ${String(m.notes || '').trim() ? `<p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">Catatan: ${escapeHtml(String(m.notes).trim())}</p>` : ''}
          ${getMedFefoBadgeHtml(m)}
        </div>
        <div class="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-slate-800">
          <span class="text-sm font-extrabold text-brand-700 dark:text-brand-400 tabular-nums">${formatRupiah(m.sellPrice)}</span>
          <button type="button" ${disabled ? 'disabled' : `onclick="addToCart('${escapeJsAttr(m.id)}')"`}
            class="px-3 py-1 rounded-lg text-xs font-semibold ${disabled ? 'bg-slate-200 dark:bg-slate-700 text-slate-400 cursor-not-allowed' : 'bg-brand-600 hover:bg-brand-700 text-white'}">
            ${disabled ? 'Habis' : '+ Pilih'}
          </button>
        </div>
      </div>
    `;
  }).join('');
  if (typeof updateReceivingPartialSummary === 'function') updateReceivingPartialSummary();
}
