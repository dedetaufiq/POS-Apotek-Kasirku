// =========================================================================
// app_render_core.js — Modul Render Utama Aplikasi (v73)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function renderAll() {
  if (typeof renderBranding === 'function') {
    try { renderBranding(); } catch (_) {}
  }
  if (typeof markAllViewsDirty === 'function') {
    try { markAllViewsDirty(activeView || 'settings'); } catch (_) {}
  }
  if (typeof syncNavBadgesAndDropdowns === 'function') {
    try { syncNavBadgesAndDropdowns(); } catch (_) {}
  }
  if (typeof renderSingleView === 'function') {
    try { renderSingleView(activeView || 'settings'); } catch (_) {}
  }
}
