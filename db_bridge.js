/**
 * db_bridge.js (GitHub Pages Static Demo Edition)
 * Menggunakan penyimpanan lokal browser (localStorage) secara otomatis tanpa memerlukan server Python/SQLite,
 * sekaligus menyediakan simulasi backup/restore JSON & reset data demo.
 */
(function () {
  const TARGET_KEY = 'pos_apotek_kasirku_v25';
  let lastSyncAt = new Date().toISOString();

  function parseStoredState() {
    try {
      const raw = window.localStorage.getItem(TARGET_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return (parsed && typeof parsed === 'object') ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  window.ApotekSQLite = {
    isOnline: () => false,
    getStatus: () => ({
      online: false,
      demoMode: true,
      hasPending: false,
      lastError: null,
      lastSyncAt
    }),
    saveStateDirect: (stateObj) => {
      if (!stateObj || typeof stateObj !== 'object') return false;
      try {
        window.localStorage.setItem(TARGET_KEY, JSON.stringify(stateObj));
        lastSyncAt = new Date().toISOString();
      } catch (_) {}
      return true;
    },
    primeStateCache: () => {},
    syncNow: async () => {
      lastSyncAt = new Date().toISOString();
      return true;
    },
    reloadFromDb: async () => parseStoredState(),
    downloadDbBackup: async () => {
      const data = parseStoredState() || {};
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
      const filename = `demo_apotek_kasirku_backup_${new Date().toISOString().slice(0, 10).replace(/-/g, '')}.json`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return filename;
    },
    uploadDbRestore: async (file) => {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('Format file backup JSON demo tidak valid.');
      }
      window.localStorage.setItem(TARGET_KEY, JSON.stringify(parsed));
      return { ok: true };
    },
    fetchHistoryPage: async () => ({ ok: false }),
    searchMedicinesPage: async () => ({ ok: false }),
    previewArchive: async () => ({ ok: false, error: 'Fitur arsip SQLite hanya aktif pada versi aplikasi desktop (.exe).' }),
    runArchive: async () => ({ ok: false, error: 'Fitur arsip SQLite hanya aktif pada versi aplikasi desktop (.exe).' }),
    downloadArchiveFile: async () => {
      throw new Error('Fitur unduh arsip SQLite hanya tersedia pada versi aplikasi desktop (.exe).');
    },
    compactDb: async () => ({ ok: true, demoMode: true }),
    getAutoBackupStatus: async () => ({ ok: true, enabled: false, demoMode: true }),
    saveAutoBackupConfig: async () => ({ ok: true, demoMode: true })
  };

  window.__SQLITE_INIT_PROMISE__ = Promise.resolve();
})();
