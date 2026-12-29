// =========================================================================
// categories_table.js — Modul Tabel Golongan / Kategori Obat (v44)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function renderCategoriesTable() {
  const ppnPct = getActivePpnPct();
  const ppnInput = document.getElementById('hj-ppn-input');
  if (ppnInput && document.activeElement !== ppnInput) {
    ppnInput.value = ppnPct;
  }
  const rStepEl = document.getElementById('hj-rounding-step');
  if (rStepEl && document.activeElement !== rStepEl) {
    rStepEl.value = String(state?.settings?.priceRoundingStep ?? '500');
  }
  const rModeEl = document.getElementById('hj-rounding-mode');
  if (rModeEl && document.activeElement !== rModeEl) {
    rModeEl.value = String(state?.settings?.priceRoundingMode || 'ceil');
  }

  const simCatSel = document.getElementById('hj-sim-category');
  if (simCatSel) {
    const prevSim = simCatSel.value;
    simCatSel.innerHTML = state.categories.map(c =>
      `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)} (Markup ${Number(c.markup ?? c.markupPct) || 0}%)</option>`
    ).join('');
    if (prevSim && state.categories.some(c => c.name === prevSim)) {
      simCatSel.value = prevSim;
    }
  }
  updateHargaJualSimulation();

  const modeCountsEl = document.getElementById('hj-mode-counts');
  if (modeCountsEl) {
    const medsArr = Array.isArray(state.medicines) ? state.medicines : [];
    const manualCnt = medsArr.filter(m => String(m?.priceMode || 'auto').trim().toLowerCase() === 'manual').length;
    const autoCnt = Math.max(0, medsArr.length - manualCnt);
    modeCountsEl.textContent = `Otomatis: ${autoCnt.toLocaleString('id-ID')} • Manual: ${manualCnt.toLocaleString('id-ID')} obat`;
  }

  const ppnDisp = ppnPct.toLocaleString('id-ID', { maximumFractionDigits: 1 });
  document.getElementById('categories-tbody').innerHTML = state.categories.map(c => {
    const mk = Math.round(Math.max(0, Number(c.markup ?? c.markupPct) || 0) * 10) / 10;
    const mkDisp = mk.toLocaleString('id-ID', { maximumFractionDigits: 1 });
    const totalFactorPct = (((1 + ppnPct / 100) * (1 + mk / 100) - 1) * 100);
    const catKey = String(c.name || '').trim().toLowerCase();
    const count = (state.medicines || []).filter(m => String(m?.category || '').trim().toLowerCase() === catKey).length;
    return `
      <tr>
        <td class="py-2 pr-2 font-semibold text-left col-med-name">${escapeHtml(c.name)}</td>
        <td class="py-2 px-2 tabular-nums text-slate-500 text-center">${ppnDisp}%</td>
        <td class="py-2 px-2 tabular-nums font-bold text-brand-700 dark:text-brand-400 text-center">${mkDisp}%</td>
        <td class="py-2 px-2 tabular-nums font-semibold text-emerald-700 dark:text-emerald-400 text-center">+${totalFactorPct.toFixed(1)}%</td>
        <td class="py-2 px-2 tabular-nums text-center">${count.toLocaleString('id-ID')}</td>
        <td class="py-2 pl-2 whitespace-nowrap space-x-1 text-center">
          ${iconActionBtn('Edit Golongan', 'text-amber-600', `startEditCategory('${escapeJsAttr(c.id || '')}', '${escapeJsAttr(c.name || '')}')`, ICON_EDIT)}
          ${iconActionBtn('Hapus Golongan', 'text-rose-600', `requestConfirmAction('Konfirmasi Hapus Golongan', 'Hapus golongan ${escapeJsAttr(c.name || '')}?', () => deleteCategory('${escapeJsAttr(c.id || '')}', '${escapeJsAttr(c.name || '')}'), 'danger')`, ICON_DELETE)}
        </td>
      </tr>
    `;
  }).join('');

  renderPriceHistoryTable();
}

let _catSaveInFlight = false;
bindFormWithConfirmation('category-form', 'Konfirmasi Simpan Golongan', () => 'Simpan golongan obat dan tarif markup ini?', async function (e) {
  e.preventDefault();
  if (_catSaveInFlight) return;
  const editId = (document.getElementById('cat-edit-id')?.value || '').trim();
  const name = (document.getElementById('cat-name-input').value || '').trim();
  const rawMk = Number(String(document.getElementById('cat-markup-input').value ?? '').trim().replace(',', '.'));
  const markup = (Number.isFinite(rawMk) && rawMk > 0) ? Math.round(rawMk * 10) / 10 : 0;
  if (!name) return;
  _catSaveInFlight = true;
  try {

  const duplicate = state.categories.find(
    c => String(c.name || '').trim().toLowerCase() === name.toLowerCase() && String(c.id || '') !== editId
  );

  if (editId) {
    const target = state.categories.find(c => String(c.id || '') === editId);
    if (target) {
      const oldNameLow = String(target.name || '').trim().toLowerCase();
      if (duplicate) {
        (state.medicines || []).forEach(m => {
          if (String(m?.category || '').trim().toLowerCase() === oldNameLow) m.category = duplicate.name;
        });
        duplicate.markup = markup;
        duplicate.markupPct = markup;
        state.categories = state.categories.filter(c => String(c.id || '') !== editId);
      } else {
        target.name = name;
        target.markup = markup;
        target.markupPct = markup;
        if (oldNameLow !== name.toLowerCase()) {
          (state.medicines || []).forEach(m => {
            if (String(m?.category || '').trim().toLowerCase() === oldNameLow) m.category = name;
          });
        }
      }
    }
  } else if (duplicate) {
    duplicate.markup = markup;
    duplicate.markupPct = markup;
  } else {
    state.categories.push({ id: 'cat-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5), name, markup, markupPct: markup });
  }

  if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();
  resetCategoryForm();
  refreshAllViews();
  try { await saveState(); } catch (_) {}
  if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
  if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
  showToast('Golongan & tarif markup tersimpan.');
  } finally {
    _catSaveInFlight = false;
  }
});

