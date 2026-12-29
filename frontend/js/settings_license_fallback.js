// =========================================================================
// settings_license_fallback.js — Modul Fallback HWID Klien (v63)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function computeClientFallbackHwid() {
  try {
    const navInfo = [
      navigator.userAgent || '',
      navigator.platform || '',
      navigator.language || '',
      String(screen && screen.width ? screen.width : 0),
      String(screen && screen.height ? screen.height : 0),
      String(navigator.hardwareConcurrency || 0)
    ].join('|');
    let h1 = 0x811c9dc5;
    let h2 = 0x01000193;
    for (let i = 0; i < navInfo.length; i++) {
      const ch = navInfo.charCodeAt(i);
      h1 ^= ch;
      h1 = Math.imul(h1, 0x01000193) >>> 0;
      h2 = (Math.imul(h2, 31) + ch) >>> 0;
    }
    const hex = (h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0')).toUpperCase();
    return `AZH-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}`;
  } catch (_) {
    return 'AZH-0000-0000-0000';
  }
}
