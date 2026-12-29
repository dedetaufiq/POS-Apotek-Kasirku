// =========================================================================
// notif_utils.js — Modul Utilitas Notifikasi (v68)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function _getDismissedNotifKeys() {
  try {
    const raw = localStorage.getItem(_NOTIF_DISMISSED_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return new Set(Array.isArray(arr) ? arr : []);
  } catch (_) {
    return new Set();
  }
}

function _saveDismissedNotifKeys(setObj) {
  try {
    const arr = Array.from(setObj).slice(-2000);
    localStorage.setItem(_NOTIF_DISMISSED_KEY, JSON.stringify(arr));
  } catch (_) {}
}

function _notifDaysUntil(dateStr) {
  const s = String(dateStr || '').trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const todayStr = (typeof getTodayISO === 'function') ? getTodayISO() : new Date().toISOString().slice(0, 10);
  const t0 = new Date(todayStr + 'T00:00:00').getTime();
  const t1 = new Date(s + 'T00:00:00').getTime();
  if (!Number.isFinite(t0) || !Number.isFinite(t1)) return null;
  return Math.round((t1 - t0) / 86400000);
}

function _openNotifView(target, subTab) {
  toggleNotifPanel(false);
  if (typeof switchView !== 'function') return;
  if (target === 'ar_report') {
    switchView('reports', 'piutang');
    if (typeof window.setActiveReportTab === 'function') {
      setTimeout(() => { try { window.setActiveReportTab('piutang'); } catch (_) {} }, 60);
    } else if (typeof window.rv2OpenTab === 'function') {
      setTimeout(() => { try { window.rv2OpenTab('piutang'); } catch (_) {} }, 80);
    }
    return;
  }
  switchView(target);
  if (target === 'categories') {
    setTimeout(() => {
      try { if (typeof renderPriceHistoryTable === 'function') renderPriceHistoryTable(); } catch (_) {}
      const el = document.getElementById('price-history-tbody') || document.querySelector('[id*="price-history"]');
      if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
  }
  if (subTab && target === 'reports') {
    if (typeof window.setActiveReportTab === 'function') {
      setTimeout(() => { try { window.setActiveReportTab(subTab); } catch (_) {} }, 80);
    } else if (typeof window.rv2OpenTab === 'function') {
      setTimeout(() => { try { window.rv2OpenTab(subTab); } catch (_) {} }, 80);
    }
  }
}
