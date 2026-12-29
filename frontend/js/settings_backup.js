// =========================================================================
// settings_backup.js — Modul Sinkronisasi Form Auto-Backup (v49)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

async function syncAutoBackupFormFromBackend() {
  const enEl = document.getElementById('set-auto-backup-enabled');
  const keepEl = document.getElementById('set-auto-backup-keep');
  const noteEl = document.getElementById('auto-backup-status-note');
  if (!enEl || !keepEl) return;
  try {
    if (!window.ApotekSQLite || typeof window.ApotekSQLite.getAutoBackupStatus !== 'function') return;
    const st = await window.ApotekSQLite.getAutoBackupStatus();
    if (!st || !st.ok) return;
    enEl.checked = Boolean(st.enabled);
    keepEl.value = String(st.keep ?? 14);
    if (noteEl) {
      const lastTxt = st.lastAutoBackupDate ? `Backup otomatis terakhir: ${st.lastAutoBackupDate}` : 'Belum ada backup otomatis tercatat';
      noteEl.textContent = `${lastTxt} • Folder: ${st.backupDir || 'default'}`;
    }
  } catch (_) {}
}

