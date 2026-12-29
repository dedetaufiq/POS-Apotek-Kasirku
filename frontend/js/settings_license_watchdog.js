// =========================================================================
// settings_license_watchdog.js — Modul Watchdog Lisensi Online (v68)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function startOnlineLicenseWatchdog() {
  setTimeout(() => { verifyLicenseOnlineInBackground(); }, 2500);
  if (_onlineLicenseTimer) clearInterval(_onlineLicenseTimer);
  _onlineLicenseTimer = setInterval(() => {
    verifyLicenseOnlineInBackground();
  }, 15 * 60 * 1000);
  if (!_onlineLicenseListenerBound) {
    _onlineLicenseListenerBound = true;
    window.addEventListener('online', () => {
      setTimeout(() => { verifyLicenseOnlineInBackground(); }, 1500);
    });
  }
}
