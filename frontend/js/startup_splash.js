// =========================================================================
// startup_splash.js — Modul Splash Screen & Status Sinkronisasi DB (v78)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function formatSyncTimeLabel(isoStr) {
  if (!isoStr) return '';
  try {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch (_) {
    return '';
  }
}

function updateStartupSplash(opts) {
  if (!opts || _apotekSplashHidden) return;
  const statusEl = document.getElementById('apotek-splash-status');
  const subEl = document.getElementById('apotek-splash-sub');
  const barEl = document.getElementById('apotek-splash-bar-fill');
  if (typeof opts.status === 'string' && statusEl) statusEl.textContent = opts.status;
  if (typeof opts.sub === 'string' && subEl) subEl.textContent = opts.sub;
  if (typeof opts.percent === 'number' && barEl) {
    const pct = Math.max(0, Math.min(100, opts.percent));
    barEl.style.width = pct + '%';
  }
  if (opts.steps && typeof opts.steps === 'object') {
    const map = {
      license: 'splash-step-license',
      db: 'splash-step-db',
      ready: 'splash-step-ready'
    };
    Object.keys(map).forEach(function (k) {
      const mode = opts.steps[k];
      if (!mode) return;
      const el = document.getElementById(map[k]);
      if (!el) return;
      el.classList.remove('is-active', 'is-done', 'is-error');
      if (mode === 'active') el.classList.add('is-active');
      else if (mode === 'done') el.classList.add('is-done');
      else if (mode === 'error') el.classList.add('is-error');
    });
  }
}

function hideStartupSplash(minVisibleMs) {
  if (_apotekSplashHidden) return;
  const splash = document.getElementById('apotek-startup-splash');
  if (!splash) {
    _apotekSplashHidden = true;
    return;
  }
  const waitBase = typeof minVisibleMs === 'number' ? minVisibleMs : 0;
  const elapsed = Math.max(0, Date.now() - _apotekSplashShownAt);
  const delay = Math.max(0, waitBase - elapsed);
  setTimeout(function () {
    if (_apotekSplashHidden) return;
    _apotekSplashHidden = true;
    if (_apotekSplashSafetyTimer) {
      clearTimeout(_apotekSplashSafetyTimer);
      _apotekSplashSafetyTimer = null;
    }
    splash.classList.add('is-hiding');
    setTimeout(function () {
      splash.classList.add('hidden');
      splash.style.display = 'none';
    }, 380);
  }, delay);
}

_apotekSplashSafetyTimer = setTimeout(function () {
  if (!_apotekSplashHidden) {
    if (!isAppLicenseVerified && !window.__apotekLicenseCheckDone) {
      window.__apotekLicenseCheckDone = true;
      window.__apotekLicenseCheckInFlight = false;
      try { if (typeof applyLicenseGateState === 'function') applyLicenseGateState(false); } catch (_) {}
    }
    hideStartupSplash(0);
  }
}, 15000);

document.addEventListener('DOMContentLoaded', () => {
  if (window.__LAST_APOTEK_DB_STATUS__ && typeof renderDbSyncStatusPill === 'function') {
    renderDbSyncStatusPill(window.__LAST_APOTEK_DB_STATUS__);
  }
});

function renderDbSyncStatusPill(info) {
  const pill = document.getElementById('db-sync-status-pill');
  const iconEl = document.getElementById('db-sync-status-icon');
  const labelEl = document.getElementById('db-sync-status-label');
  if (!pill) return;

  if (_dbSyncResetTimer) {
    clearTimeout(_dbSyncResetTimer);
    _dbSyncResetTimer = null;
  }

  const ICON_SPIN = '<svg class="w-3.5 h-3.5 db-sync-icon-spin" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 12a8 8 0 018-8v3m8 5a8 8 0 01-8 8v-3"/></svg>';
  const ICON_OK = '<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.3" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>';
  const ICON_WARN = '<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/></svg>';
  const ICON_CLOUD_OFF = '<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.1" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 00-9.78 2.096A4.001 4.001 0 003 15z"/></svg>';

  const timeTxt = formatSyncTimeLabel(info && info.lastSyncAt);
  pill.classList.remove('is-syncing', 'is-synced', 'is-just-synced', 'is-pending', 'is-error');

  if (info && (info.syncing || info.loading)) {
    pill.classList.add('is-syncing');
    if (iconEl) iconEl.innerHTML = ICON_SPIN;
    if (labelEl) labelEl.textContent = info.loading ? 'Memuat...' : 'Menyimpan...';
    pill.title = info.loading ? 'Sedang memuat database SQLite lokal...' : 'Sedang menyimpan perubahan ke SQLite lokal...';
    return;
  }

  if (info && info.error) {
    pill.classList.add('is-error');
    if (iconEl) iconEl.innerHTML = ICON_WARN;
    if (labelEl) labelEl.textContent = 'Gagal Sinkron';
    pill.title = 'Error SQLite: ' + info.error + ' — Klik untuk mencoba sinkron ulang.';
    return;
  }

  if (info && (!info.online || info.hasPending)) {
    pill.classList.add('is-pending');
    if (iconEl) iconEl.innerHTML = ICON_CLOUD_OFF;
    if (labelEl) labelEl.textContent = !info.online ? 'Offline / Pending' : 'Menunggu Sinkron';
    pill.title = (!info.online ? 'Koneksi SQLite lokal belum terhubung' : 'Ada perubahan menunggu disinkronkan') + ' — Klik untuk mencoba sinkron ulang.';
    return;
  }

  if (info && (info.saved || info.loaded)) {
    pill.classList.add('is-just-synced');
    if (iconEl) iconEl.innerHTML = ICON_OK;
    if (labelEl) labelEl.textContent = 'Sinkron selesai ✓';
    pill.title = 'Database SQLite tersinkron' + (timeTxt ? ' pada ' + timeTxt : '');
    _dbSyncResetTimer = setTimeout(function () {
      pill.classList.remove('is-just-synced');
      pill.classList.add('is-synced');
      if (labelEl) labelEl.textContent = 'Tersinkron';
      pill.title = 'Database SQLite tersinkron' + (timeTxt ? ' (terakhir ' + timeTxt + ')' : '');
      _dbSyncResetTimer = null;
    }, 2800);
    return;
  }

  pill.classList.add('is-synced');
  if (iconEl) iconEl.innerHTML = ICON_OK;
  if (labelEl) labelEl.textContent = 'Tersinkron';
  pill.title = 'Database SQLite tersinkron' + (timeTxt ? ' (terakhir ' + timeTxt + ')' : '');
}
