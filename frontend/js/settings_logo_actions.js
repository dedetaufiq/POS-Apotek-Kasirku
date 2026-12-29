// =========================================================================
// settings_logo_actions.js — Modul Aksi Hapus Logo Apotek (v48)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

async function clearCustomLogo() {
  state.settings.customLogo = '';
  try { await saveState(); } catch (_) {}
  if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
    try { await window.ApotekSQLite.syncNow(); } catch (_) {}
  }
  try {
    await fetch('/api/delta', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ upserts: {}, deletes: {}, meta: { settings: state.settings, theme: state.theme || 'light' } })
    });
  } catch (_) {}
  renderBranding();
  if (typeof renderSettingsReceiptPreview === 'function') renderSettingsReceiptPreview();
  showToast('Logo dihapus.');
}

let _settingsSaveInFlight = false;
bindFormWithConfirmation('settings-form', 'Konfirmasi Simpan Pengaturan', () => 'Simpan perubahan pengaturan apotek, apoteker, dan keamanan ini?', async function (e) {
  e.preventDefault();
  if (_settingsSaveInFlight) return;
  const lockChecked = document.getElementById('set-lock-enabled').checked;
  const pwdVal = (document.getElementById('set-lock-password').value || '').trim();
  const cashierPinRaw = (document.getElementById('set-cashier-pin')?.value || '').trim();
  if (lockChecked && !pwdVal && !state.settings.hasLockPassword && !state.settings.lockPassword) {
    showToast('Isi PIN / Kata sandi terlebih dahulu jika kunci login diaktifkan.', 'error');
    return;
  }
  if (lockChecked && pwdVal && cashierPinRaw && pwdVal === cashierPinRaw) {
    showToast('PIN Admin dan PIN Kasir tidak boleh sama agar hak akses peran tidak bentrok.', 'error');
    return;
  }
  _settingsSaveInFlight = true;
  const _prevSettingsSnap = (state && state.settings && typeof state.settings === 'object')
    ? JSON.parse(JSON.stringify(state.settings))
    : null;
  try {
  if (window.ApotekSQLite && typeof window.ApotekSQLite.clearLastRejectedError === 'function') {
    window.ApotekSQLite.clearLastRejectedError();
  }
  const _keptCustomLogo = (state.settings && state.settings.customLogo) ? state.settings.customLogo : '';
  state.settings.storeName = (document.getElementById('set-store-name').value || '').trim() || 'POS Apotek Kasirku';
  state.settings.storeCity = (document.getElementById('set-store-city')?.value || '').trim();
  state.settings.storeAddress = (document.getElementById('set-store-address').value || '').trim();
  state.settings.apotekerName = (document.getElementById('set-apoteker-name').value || '').trim();
  state.settings.siaNumber = (document.getElementById('set-sia-number').value || '').trim();
  state.settings.sipaNumber = (document.getElementById('set-sipa-number').value || '').trim();
  const rawBackupDir = (document.getElementById('set-backup-dir')?.value || '').trim();
  state.settings.backupDir = rawBackupDir || 'C:\\aplikasi apotek\\backups';
  state.settings.receiptFooter = (document.getElementById('set-receipt-footer').value || '').trim();
  const rpsVal = (document.getElementById('set-receipt-paper-size')?.value || '80mm').trim();
  state.settings.receiptPaperSize = (['standard', '58mm', '80mm'].includes(rpsVal) ? rpsVal : '80mm');
  const cashierPinVal = cashierPinRaw;
  const ttkEntries = (typeof window.collectTtkStaffEntries === 'function')
    ? window.collectTtkStaffEntries()
    : [];
  const rawTtk = String(document.getElementById('set-ttk-staff')?.value || '');
  const ttkList = ttkEntries.length
    ? ttkEntries.map(e => e.name).filter(Boolean)
    : rawTtk.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  state.settings.ttkStaffEntries = ttkEntries;
  const bRemDays = Math.max(0, Number(document.getElementById('set-backup-reminder-days')?.value) || 0);

  state.settings.lockEnabled = lockChecked;
  state.settings.lockPassword = pwdVal;
  state.settings.cashierPin = cashierPinVal;
  if (pwdVal) {
    state.settings.hasLockPassword = true;
    state.settings.isDefaultAdminPin = (pwdVal === 'admin');
  }
  if (cashierPinVal) {
    state.settings.hasCashierPin = true;
  }
  const nextCashierAllowed = [];
  CASHIER_CUSTOMIZABLE_VIEWS.forEach(v => {
    const cb = document.getElementById('set-cashier-allow-' + v);
    if (cb && cb.checked) nextCashierAllowed.push(v);
  });
  state.settings.cashierAllowedViews = nextCashierAllowed;
  state.settings.ttkStaff = ttkList;
  const reqShVal = Boolean(document.getElementById('set-require-shift')?.checked);
  state.settings.requireOpenShift = reqShVal;
  state.settings.remoteReceivingEnabled = Boolean(document.getElementById('set-remote-receiving-enabled')?.checked);
  state.settings.geminiApiKey = String(document.getElementById('set-gemini-api-key')?.value || '').trim();
  state.settings.backupReminderDays = bRemDays;
  backupReminderDismissed = false;

  state.settings.customLogo = _keptCustomLogo;
  try { await saveState(); } catch (_) {}
  if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
    try { await window.ApotekSQLite.syncNow({ skipRescan: true }); } catch (_) {}
  }
  const _dbStatusAfter = (window.ApotekSQLite && typeof window.ApotekSQLite.getStatus === 'function')
    ? window.ApotekSQLite.getStatus()
    : null;
  if (_dbStatusAfter && _dbStatusAfter.lastRejectedError) {
    const rejMsg = _dbStatusAfter.lastRejectedError.message || 'Gagal menyimpan pengaturan.';
    if (_prevSettingsSnap) {
      state.settings = _prevSettingsSnap;
      if (window.ApotekSQLite && typeof window.ApotekSQLite.primeStateCache === 'function') {
        try { window.ApotekSQLite.primeStateCache(state); } catch (_) {}
      }
    } else if (window.ApotekSQLite && typeof window.ApotekSQLite.clearLastRejectedError === 'function') {
      window.ApotekSQLite.clearLastRejectedError();
    }
    populateSettingsForm();
    showToast(rejMsg, 'error');
    return;
  }
  if (pwdVal || cashierPinVal) {
    // Kosongkan kembali plaintext PIN dari memori JS setelah berhasil disimpan & di-hash di SQLite
    state.settings.lockPassword = '';
    state.settings.cashierPin = '';
    if (window.ApotekSQLite && typeof window.ApotekSQLite.primeStateCache === 'function') {
      try { window.ApotekSQLite.primeStateCache(state); } catch (_) {}
    }
  }
  if (typeof window.pushCartToRemoteNow === 'function') {
    window.pushCartToRemoteNow(true);
  }
  saveAutoBackupSettingsFromForm();
  populateSettingsForm();
  populateServiceStaffDropdown();
  renderBranding();
  updateSpNumberPreview();
  showToast('Pengaturan tersimpan ke database SQLite.');
  } finally {
    _settingsSaveInFlight = false;
  }
});

