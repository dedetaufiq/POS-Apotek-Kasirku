// =========================================================================
// settings_backup_actions.js — Modul Aksi Jalankan Auto-Backup (v50)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

async function runAutoBackupNow() {
  try {
    if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
      await window.ApotekSQLite.syncNow();
    }
    const bdirEl = document.getElementById('set-backup-dir');
    const keepEl = document.getElementById('set-auto-backup-keep');
    const enEl = document.getElementById('set-auto-backup-enabled');
    const enabled = enEl ? Boolean(enEl.checked) : true;
    const keep = keepEl ? Math.max(1, Math.min(365, Number(keepEl.value) || 14)) : 14;
    const backupDir = bdirEl ? String(bdirEl.value || '').trim() : undefined;
    if (window.ApotekSQLite && typeof window.ApotekSQLite.saveAutoBackupConfig === 'function') {
      const res = await window.ApotekSQLite.saveAutoBackupConfig({ enabled, keep, backupDir, runNow: true });
      await syncAutoBackupFormFromBackend();
      const bkFile = res?.backupResult?.backupFile || '';
      showToast(bkFile ? `Backup tersimpan: ${bkFile}` : 'Auto-backup berhasil dijalankan.');
      return;
    }
    showToast('Server SQLite tidak aktif.', 'error');
  } catch (err) {
    showToast(err?.message || 'Gagal menjalankan auto-backup.', 'error');
  }
}

