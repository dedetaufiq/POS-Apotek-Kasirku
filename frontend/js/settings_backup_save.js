// =========================================================================
// settings_backup_save.js — Modul Simpan Pengaturan Auto-Backup (v52)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

async function saveAutoBackupSettingsFromForm() {
  const enEl = document.getElementById('set-auto-backup-enabled');
  const keepEl = document.getElementById('set-auto-backup-keep');
  const bdirEl = document.getElementById('set-backup-dir');
  if (!enEl || !keepEl) return;
  try {
    if (!window.ApotekSQLite || typeof window.ApotekSQLite.saveAutoBackupConfig !== 'function') return;
    const enabled = Boolean(enEl.checked);
    const keep = Math.max(1, Math.min(365, Number(keepEl.value) || 14));
    const backupDir = bdirEl ? String(bdirEl.value || '').trim() : undefined;
    await window.ApotekSQLite.saveAutoBackupConfig({ enabled, keep, backupDir, runNow: enabled });
    await syncAutoBackupFormFromBackend();
  } catch (_) {}
}

