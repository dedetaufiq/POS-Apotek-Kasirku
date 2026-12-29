// =========================================================================
// settings_license_gate.js — Modul Status Gerbang Aktivasi Lisensi (v62)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function applyLicenseGateState(activated) {
  const gate = document.getElementById('license-gate-screen');
  if (!gate) return;
  if (activated) {
    isAppLicenseVerified = true;
    gate.classList.add('hidden');
    gate.style.setProperty('display', 'none', 'important');
    gate.style.setProperty('pointer-events', 'none', 'important');
    gate.style.setProperty('visibility', 'hidden', 'important');
    gate.setAttribute('aria-hidden', 'true');
  } else {
    isAppLicenseVerified = false;
    gate.style.removeProperty('display');
    gate.style.removeProperty('pointer-events');
    gate.style.removeProperty('visibility');
    gate.style.display = 'flex';
    gate.removeAttribute('aria-hidden');
    gate.classList.remove('hidden');
  }
}
