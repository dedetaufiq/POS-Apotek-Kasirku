// =========================================================================
// settings_license_browser_hwid.js — Modul Fallback HWID Browser (v64)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function getFallbackBrowserHwid() {
  if (currentMachineHwid && String(currentMachineHwid).startsWith('AZH-')) {
    return currentMachineHwid;
  }
  const fb = computeClientFallbackHwid();
  currentMachineHwid = fb;
  return fb;
}
