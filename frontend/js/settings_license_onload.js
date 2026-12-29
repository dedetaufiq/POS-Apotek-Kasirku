// =========================================================================
// settings_license_onload.js — Modul Pemeriksaan Lisensi Saat Muat (v66)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

async function checkLicenseOnLoad(attempt = 0, force = false) {
  const gate = document.getElementById('license-gate-screen');
  const hwidDisp = document.getElementById('license-hwid-display');
  const ownerInp = document.getElementById('license-owner-input');
  if (!gate) {
    window.__apotekLicenseCheckDone = true;
    hideStartupSplash(250);
    return;
  }
  if (attempt === 0 && !force) {
    if (window.__apotekLicenseCheckInFlight || window.__apotekLicenseCheckDone) return;
  }
  if (attempt === 0) {
    window.__apotekLicenseCheckInFlight = true;
    updateStartupSplash({
      percent: 16,
      status: 'Memeriksa lisensi perangkat...',
      sub: 'Menghubungkan ke server lokal POS Apotek Kasirku',
      steps: { license: 'active' }
    });
  }
  try {
    const res = await fetch('/api/license/status', { cache: 'no-store' });
    if (!res.ok) {
      if (hwidDisp && !currentMachineHwid) {
        hwidDisp.textContent = 'Menghubungkan ke server lokal...';
      }
      if (attempt < 6) {
        updateStartupSplash({
          percent: Math.min(40, 18 + attempt * 4),
          status: 'Menghubungkan ke server lokal...',
          sub: 'Percobaan ' + (attempt + 1) + ' dari 7 — mohon tunggu',
          steps: { license: 'active' }
        });
        setTimeout(() => checkLicenseOnLoad(attempt + 1, false), 600);
      } else {
        window.__apotekLicenseCheckInFlight = false;
        window.__apotekLicenseCheckDone = true;
        updateStartupSplash({
          percent: 100,
          status: 'Server lokal belum merespons',
          sub: 'Membuka layar aktivasi / pengecekan perangkat',
          steps: { license: 'error' }
        });
        applyLicenseGateState(false);
        hideStartupSplash(250);
      }
      return;
    }
    const status = await res.json();
    const serverHwid = String(status?.hwid || '').trim();
    if (serverHwid && serverHwid.startsWith('AZH-')) {
      currentMachineHwid = serverHwid;
    }
    if (currentMachineHwid && currentMachineHwid.startsWith('AZH-')) {
      try { if (window.localStorage) window.localStorage.setItem(LIC_CACHED_HWID_KEY, currentMachineHwid); } catch (_) {}
    }
    if (hwidDisp) hwidDisp.textContent = currentMachineHwid || 'Gagal memuat Kode Aktivasi PC'; if (typeof syncLicenseHwidInputs === 'function') syncLicenseHwidInputs(currentMachineHwid);
    if (ownerInp && !ownerInp.value && status.email) {
      ownerInp.value = status.email;
    }
    updateSettingsLicenseInfo(status);
    try {
      if (window.localStorage) {
        if (status.activated) window.localStorage.setItem(LIC_PRECHECK_KEY, '1');
        else window.localStorage.removeItem(LIC_PRECHECK_KEY);
      }
    } catch (_) {}
    if (status.activated) {
      // Verifikasi online dijalankan di latar belakang oleh startOnlineLicenseWatchdog() agar startup tidak tertahan hingga 5 detik
      applyLicenseGateState(true);
      window.__apotekLicenseCheckInFlight = false;
      window.__apotekLicenseCheckDone = true;
      if (typeof startOnlineLicenseWatchdog === 'function') startOnlineLicenseWatchdog();
      updateStartupSplash({
        percent: 68,
        status: 'Memuat database SQLite...',
        sub: 'Menyiapkan data obat, stok & transaksi',
        steps: { license: 'done', db: 'active' }
      });
      await hydrateStateFromSqliteWithRetry(8);
      updateStartupSplash({
        percent: 94,
        status: 'Menyiapkan antarmuka aplikasi...',
        sub: 'Hampir selesai',
        steps: { license: 'done', db: 'done', ready: 'active' }
      });
      try { if (typeof switchView === 'function') switchView(activeView || 'dashboard'); } catch (_) {}
      checkLockScreenOnLoad();
      checkBackupReminderBanner();
      updateStartupSplash({
        percent: 100,
        status: 'Siap digunakan!',
        sub: '',
        steps: { license: 'done', db: 'done', ready: 'done' }
      });
      hideStartupSplash(550);
    } else {
      try { if (window.localStorage) window.localStorage.removeItem(LIC_PRECHECK_KEY); } catch (_) {}
      window.__apotekLicenseCheckInFlight = false;
      window.__apotekLicenseCheckDone = true;
      updateStartupSplash({
        percent: 100,
        status: 'Menunggu aktivasi lisensi',
        sub: 'Membuka halaman aktivasi',
        steps: { license: 'error' }
      });
      applyLicenseGateState(false);
      hideStartupSplash(200);
    }
  } catch (_) {
    if (hwidDisp && !currentMachineHwid) {
      hwidDisp.textContent = attempt < 6 ? 'Menghubungkan ke server lokal...' : 'Server lokal belum aktif';
    }
    if (attempt < 6) {
      updateStartupSplash({
        percent: Math.min(40, 18 + attempt * 4),
        status: 'Menghubungkan ke server lokal...',
        sub: 'Percobaan ' + (attempt + 1) + ' dari 7 — mohon tunggu',
        steps: { license: 'active' }
      });
      setTimeout(() => checkLicenseOnLoad(attempt + 1, false), 600);
    } else {
      window.__apotekLicenseCheckInFlight = false;
      window.__apotekLicenseCheckDone = true;
      updateStartupSplash({
        percent: 100,
        status: 'Server lokal belum merespons',
        sub: 'Silakan pastikan aplikasi server aktif',
        steps: { license: 'error' }
      });
      applyLicenseGateState(false);
      hideStartupSplash(250);
    }
  }
}
