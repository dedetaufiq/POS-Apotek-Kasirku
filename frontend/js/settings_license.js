// =========================================================================
// settings_license.js — Modul Sinkronisasi HWID Lisensi (v159)
// =========================================================================

function syncLicenseHwidInputs(code) {
  const clean = String(code || '').trim();
  const isValidHwid = /^AZH-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/i.test(clean);
  const dispEl = document.getElementById('license-hwid-display');
  const copyBtn = document.getElementById('btn-copy-license-hwid');
  if (isValidHwid) {
    if (dispEl && String(dispEl.textContent || '').trim() !== clean) {
      dispEl.textContent = clean;
    }
    if (copyBtn) copyBtn.disabled = false;
  } else {
    if (copyBtn) copyBtn.disabled = true;
  }
}

let __lastCopyHwidRunAt = 0;
