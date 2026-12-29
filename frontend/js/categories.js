// =========================================================================
// categories.js — Modul Form Golongan / Kategori Obat (v42)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function resetCategoryForm() {
  const form = document.getElementById('category-form');
  if (form) form.reset();
  const idEl = document.getElementById('cat-edit-id');
  const titleEl = document.getElementById('cat-form-title');
  const cancelBtn = document.getElementById('cat-cancel-edit-btn');
  const markupEl = document.getElementById('cat-markup-input');
  if (idEl) idEl.value = '';
  if (titleEl) titleEl.textContent = 'Tambah Golongan';
  if (cancelBtn) cancelBtn.classList.add('hidden');
  if (markupEl) markupEl.value = 25;
}

function startEditCategory(catId, catNameFallback = '') {
  const list = Array.isArray(state?.categories) ? state.categories : [];
  const idKey = String(catId ?? '').trim();
  const nameKey = String(catNameFallback ?? '').trim().toLowerCase();
  const cat = list.find(c => c && idKey && String(c.id ?? '').trim() === idKey)
    || (nameKey ? list.find(c => c && String(c.name ?? '').trim().toLowerCase() === nameKey) : null);
  if (!cat) return;
  const idEl = document.getElementById('cat-edit-id');
  const titleEl = document.getElementById('cat-form-title');
  const nameEl = document.getElementById('cat-name-input');
  const markupEl = document.getElementById('cat-markup-input');
  const cancelBtn = document.getElementById('cat-cancel-edit-btn');
  if (idEl) idEl.value = String(cat.id ?? '');
  if (titleEl) titleEl.textContent = 'Edit Golongan';
  if (nameEl) nameEl.value = cat.name || '';
  if (markupEl) markupEl.value = Number(cat.markup ?? cat.markupPct) || 0;
  if (cancelBtn) cancelBtn.classList.remove('hidden');
  const formEl = document.getElementById('category-form');
  if (formEl && typeof formEl.scrollIntoView === 'function') {
    try { formEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (_) {}
  }
  if (nameEl) {
    nameEl.focus();
    if (typeof nameEl.select === 'function') nameEl.select();
  }
}
async function applyDefaultCategoryTemplates() {
  const templates = (typeof createDefaultCategoryTemplates === 'function')
    ? createDefaultCategoryTemplates()
    : [
        { id: 'cat-tpl-bebas', name: 'Obat Bebas', markup: 20, markupPct: 20 },
        { id: 'cat-tpl-bebas-terbatas', name: 'Obat Bebas Terbatas', markup: 25, markupPct: 25 },
        { id: 'cat-tpl-keras', name: 'Obat Keras', markup: 30, markupPct: 30 },
        { id: 'cat-tpl-antibiotik', name: 'Antibiotik', markup: 30, markupPct: 30 },
        { id: 'cat-tpl-vitamin', name: 'Vitamin & Suplemen', markup: 25, markupPct: 25 },
        { id: 'cat-tpl-alkes', name: 'Alat Kesehatan (Alkes)', markup: 25, markupPct: 25 }
      ];
  if (!Array.isArray(state.categories)) state.categories = [];
  const existingNames = new Set(state.categories.map(c => String(c?.name || '').trim().toLowerCase()));
  let added = 0;
  templates.forEach((tpl, idx) => {
    const key = String(tpl.name || '').trim().toLowerCase();
    if (key && !existingNames.has(key)) {
      existingNames.add(key);
      state.categories.push({
        id: tpl.id || ('cat-tpl-' + Date.now() + '-' + idx),
        name: tpl.name,
        markup: Number(tpl.markup ?? tpl.markupPct) || 25,
        markupPct: Number(tpl.markup ?? tpl.markupPct) || 25
      });
      added += 1;
    }
  });
  if (added === 0) {
    showToast('Semua template contoh golongan obat sudah tersedia di daftar.', 'info');
    return;
  }
  refreshAllViews();
  try { await saveState(); } catch (_) {}
  if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
  showToast(`${added} template contoh golongan obat berhasil ditambahkan.`);
}

window.resetCategoryForm = resetCategoryForm;
window.startEditCategory = startEditCategory;
window.applyDefaultCategoryTemplates = applyDefaultCategoryTemplates;

