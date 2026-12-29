// =========================================================================
// settings_license_verify.js — Modul Verifikasi Status Lisensi (v65)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

async function verifyLicenseStatus(timeoutMs = 4000) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const res = await fetch('/api/license/status', {
      cache: 'no-store',
      signal: controller ? controller.signal : undefined
    });
    if (!res.ok) return { ok: false, activated: false };
    const data = await res.json();
    return { ok: true, ...data };
  } catch (_) {
    return { ok: false, activated: false };
  } finally {
    if (timer) clearTimeout(timer);
  }
}
