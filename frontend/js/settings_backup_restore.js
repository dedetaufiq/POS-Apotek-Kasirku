// =========================================================================
// settings_backup_restore.js — Modul Restore Backup Database (v54)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

let _dbRestoreInFlight = false;
function restoreBackupDb(event) {
  const inputEl = event?.target;
  const file = inputEl?.files?.[0];
  if (!file) return;
  if (_dbRestoreInFlight) {
    if (inputEl) inputEl.value = '';
    return;
  }

  requestConfirmAction(
    'Konfirmasi Restore Database (.db)',
    `Pulihkan database SQLite dari file "${file.name}"? Seluruh data di pos_apotek_kasirku.db saat ini akan diganti.`,
    async () => {
      if (_dbRestoreInFlight) return;
      _dbRestoreInFlight = true;
      try {
        if (!window.ApotekSQLite || typeof window.ApotekSQLite.uploadDbRestore !== 'function') {
          showToast('Server SQLite tidak aktif.', 'error');
          return;
        }
        if (typeof startBusy === 'function') startBusy('Memulihkan database SQLite (.db)...');
        await window.ApotekSQLite.uploadDbRestore(file);
        const freshState = await window.ApotekSQLite.reloadFromDb();
        if (freshState && typeof freshState === 'object') {
          if (typeof normalizeStateFromObject === 'function') {
            state = normalizeStateFromObject(freshState);
          } else {
            const fallback = createDefaultData();
            state = {
              ...fallback,
              ...freshState,
              settings: { ...fallback.settings, ...(freshState.settings || {}) }
            };
          }
        } else {
          state = createDefaultData();
        }
        window.state = state;
        try { window.localStorage?.removeItem('kasirku_cleared_state_v1'); } catch (_) {}
        cart = [];
        spDraftItems = [];
        soDraftMap = (state.liveSoSession && typeof state.liveSoSession === 'object' && state.liveSoSession.items)
          ? state.liveSoSession.items
          : {};
        if (typeof stagedImportRows !== 'undefined') stagedImportRows = [];
        if (typeof rcvActiveRows !== 'undefined') rcvActiveRows = [];
        if (typeof rcvActiveContextKey !== 'undefined') rcvActiveContextKey = null;
        window.__activeEmployeeShift = null;
        if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();
        if (typeof window.ApotekSQLite.primeStateCache === 'function') {
          window.ApotekSQLite.primeStateCache(state);
        }

        try { if (typeof applyTheme === 'function') applyTheme(); } catch (_) {}
        try { if (typeof renderBranding === 'function') renderBranding(); } catch (_) {}
        try { if (typeof populateSettingsForm === 'function') populateSettingsForm(); } catch (_) {}
        try { if (typeof populateServiceStaffDropdown === 'function') populateServiceStaffDropdown(); } catch (_) {}
        try { if (typeof window.applyHiddenMenus === 'function') window.applyHiddenMenus(); } catch (_) {}
        try { if (typeof refreshAllViews === 'function') refreshAllViews(true); } catch (_) {}
        try { if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync(); } catch (_) {}
        try { if (typeof window.anv2Render === 'function') window.anv2Render(); } catch (_) {}
        try { if (typeof window.loadShiftsView === 'function') window.loadShiftsView(); } catch (_) {}
        try { if (typeof window.loadTargetOmsetView === 'function') window.loadTargetOmsetView(); } catch (_) {}
        try { if (typeof window.loadCustomersView === 'function') window.loadCustomersView(); } catch (_) {}
        try { if (typeof window.loadMutasiView === 'function') window.loadMutasiView(); } catch (_) {}
        try { if (typeof window.loadDefektaView === 'function') window.loadDefektaView(); } catch (_) {}
        try { if (typeof updateNotifBadge === 'function') updateNotifBadge(true); } catch (_) {}
        try { if (typeof checkBackupReminderBanner === 'function') checkBackupReminderBanner(); } catch (_) {}
        try {
          if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
          else if (typeof window.pushCartToRemoteNow === 'function') window.pushCartToRemoteNow(true);
        } catch (_) {}
        showToast('Database SQLite (.db) berhasil dipulihkan.');
      } catch (err) {
        showToast(err?.message || 'Gagal memulihkan file .db.', 'error');
      } finally {
        _dbRestoreInFlight = false;
        if (typeof stopBusy === 'function') stopBusy();
      }
    },
    'warning'
  );
  if (inputEl) inputEl.value = '';
}

