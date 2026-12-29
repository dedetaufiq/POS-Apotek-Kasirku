// =========================================================================
// settings_license_info.js — Modul Informasi Status Lisensi di Pengaturan (v61)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function updateSettingsLicenseInfo(status) {
  if (!status) return;
  const badge = document.getElementById('settings-license-badge');
  const hwidEl = document.getElementById('settings-license-hwid');
  const ownerEl = document.getElementById('settings-license-owner');
  const keyEl = document.getElementById('settings-license-key');
  if (hwidEl) hwidEl.textContent = status.hwid || '-';
  if (ownerEl) ownerEl.textContent = status.licensedTo || '-';
  if (keyEl) keyEl.textContent = status.maskedKey || '-';
  if (badge) {
    badge.textContent = status.activated ? 'Aktif' : 'Belum Aktivasi';
  }
}
