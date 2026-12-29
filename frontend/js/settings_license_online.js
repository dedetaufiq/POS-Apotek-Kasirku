// =========================================================================
// settings_license_online.js — Modul Verifikasi Lisensi Online Latar Belakang (v67)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

async function verifyLicenseOnlineInBackground() {
  if (!isAppLicenseVerified) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  let vTimer = null;
  try {
    const vCtrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    if (vCtrl) vTimer = setTimeout(() => vCtrl.abort(), 5000);
    const res = await fetch('/api/license/verify-online', {
      cache: 'no-store',
      signal: vCtrl ? vCtrl.signal : undefined
    });
    if (!res.ok) return;
    const data = await res.json();
    if (data && data.onlineChecked && data.revoked && !data.activated) {
      try { if (window.localStorage) window.localStorage.removeItem(LIC_PRECHECK_KEY); } catch (_) {}
      updateSettingsLicenseInfo(data);
      applyLicenseGateState(false);
      const errEl = document.getElementById('license-error-msg');
      if (errEl) {
        errEl.textContent = data.reason || 'Kode lisensi tidak ditemukan di spreadsheet server. Silakan masukkan ulang kode lisensi.';
        errEl.classList.remove('hidden');
      }
      showToast('Lisensi tidak ditemukan / nonaktif di server. Silakan aktivasi ulang.', 'error');
    }
  } catch (_) {
    // Offline atau server tidak terjangkau -> abaikan tanpa mengganggu kasir
  } finally {
    if (vTimer) clearTimeout(vTimer);
  }
}
