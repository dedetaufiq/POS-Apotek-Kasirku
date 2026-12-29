// =========================================================================
// categories_actions.js — Modul Aksi Hapus Golongan / Kategori (v45)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

let _catDeleteInFlight = false;
async function deleteCategory(catId, catNameFallback = '') {
  if (_catDeleteInFlight) return;
  if (state.categories.length <= 1) {
    showToast('Minimal 1 golongan.', 'error');
    return;
  }
  const idKey = String(catId ?? '').trim();
  const nameKey = String(catNameFallback ?? '').trim().toLowerCase();
  const target = state.categories.find(c => c && idKey && String(c.id ?? '').trim() === idKey)
    || (nameKey ? state.categories.find(c => c && String(c.name ?? '').trim().toLowerCase() === nameKey) : null);
  if (!target) return;
  _catDeleteInFlight = true;
  try {
    const remaining = state.categories.filter(c => c !== target);
    const fallbackCat = remaining[0];
    const targetNameLow = String(target.name || '').trim().toLowerCase();
    if (target && fallbackCat) {
      (state.medicines || []).forEach(m => {
        if (String(m.category || '').trim().toLowerCase() === targetNameLow) {
          m.category = fallbackCat.name;
        }
      });
    }
    state.categories = remaining;
    const curEditId = String(document.getElementById('cat-edit-id')?.value || '').trim();
    if (curEditId && curEditId === String(target.id ?? '').trim() && typeof resetCategoryForm === 'function') {
      resetCategoryForm();
    }
    if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();
    refreshAllViews();
    try { await saveState(); } catch (_) {}
    if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
    if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
    showToast(`Golongan "${target.name}" dihapus.`);
  } finally {
    _catDeleteInFlight = false;
  }
}
window.deleteCategory = deleteCategory;

