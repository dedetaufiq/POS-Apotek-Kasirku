// =========================================================================
// settings_backup_folder.js — Modul Buka Folder Auto-Backup (v51)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

async function openConfiguredBackupFolder() {
  try {
    const resp = await fetch('/api/open-backup-folder', { method: 'GET' });
    const data = await resp.json().catch(() => ({}));
    if (data && data.ok) {
      showToast(data.opened ? `Folder dibuka: ${data.path}` : `Folder backup: ${data.path}`);
    } else {
      showToast('Gagal membuka folder backup.', 'error');
    }
  } catch (_) {
    showToast('Server lokal tidak merespons.', 'error');
  }
}

