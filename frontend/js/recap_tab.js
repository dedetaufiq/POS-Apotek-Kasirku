// =========================================================================
// recap_tab.js — Modul Navigasi Tab Rekapitulasi (v74)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function setActiveRecapTab(tab) {
  activeRecapTab = (tab === 'receiving' || tab === 'so' || tab === 'prescription') ? tab : 'sales';
  renderRecapsView();
}
