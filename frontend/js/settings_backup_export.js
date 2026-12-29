// =========================================================================
// settings_backup_export.js — Modul Ekspor Backup Database (v53)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

async function exportBackupDb() {
  try {
    if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
      await window.ApotekSQLite.syncNow();
    }
    if (window.ApotekSQLite && typeof window.ApotekSQLite.downloadDbBackup === 'function') {
      const fname = await window.ApotekSQLite.downloadDbBackup();
      state.settings.lastBackupAt = new Date().toISOString();
      backupReminderDismissed = false;
      try { await saveState(); } catch (_) {}
      checkBackupReminderBanner();
      showToast(`Backup SQLite (${fname}) berhasil diunduh.`);
      return;
    }
    showToast('Server SQLite tidak aktif. Jalankan aplikasi melalui app.py / .exe.', 'error');
  } catch (err) {
    showToast(err?.message || 'Gagal mengunduh backup file .db.', 'error');
  }
}

