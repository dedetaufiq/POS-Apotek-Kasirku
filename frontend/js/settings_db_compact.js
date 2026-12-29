// =========================================================================
// settings_db_compact.js — Modul Kompresi / Compact Database SQLite (v56)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function compactSqliteDatabase() {
  requestConfirmAction(
    'Konfirmasi Kompresi Database (VACUUM)',
    'Optimalkan dan rapikan ukuran file database SQLite (.db) sekarang? Proses ini aman dan tidak menghapus data.',
    async () => {
      try {
        if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
          await window.ApotekSQLite.syncNow();
        }
        if (!window.ApotekSQLite || typeof window.ApotekSQLite.compactDb !== 'function') {
          showToast('Server SQLite tidak aktif. Jalankan aplikasi melalui app.py / .exe.', 'error');
          return;
        }
        const res = await window.ApotekSQLite.compactDb();
        if (!res || !res.ok) {
          showToast(res?.error || 'Gagal mengompresi database SQLite.', 'error');
          return;
        }
        const beforeTxt = formatBytesHuman(res.sizeBeforeBytes);
        const afterTxt = formatBytesHuman(res.sizeAfterBytes);
        showToast(`Kompresi (VACUUM) selesai: ${beforeTxt} → ${afterTxt}.`);
      } catch (err) {
        showToast(err?.message || 'Gagal mengompresi database SQLite.', 'error');
      }
    },
    'primary'
  );
}
window.compactSqliteDatabase = compactSqliteDatabase;

