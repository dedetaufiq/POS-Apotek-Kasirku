// =========================================================================
// so_session_start.js — Modul Inisialisasi & Mulai Sesi Stock Opname (v74)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function ensureSoSessionInitialized() {
  const dateInput = document.getElementById('so-date-input');
  if (!state.liveSoSession || typeof state.liveSoSession !== 'object') {
    const initialDate = (dateInput && dateInput.value) ? dateInput.value : getTodayISO();
    state.liveSoSession = { started: false, startedAt: '', date: initialDate, items: {} };
  }
  if (typeof state.liveSoSession.started !== 'boolean') {
    // Backward compatibility: if older saved session had any userEdited/adjusted items, resume as active
    const legacyItems = state.liveSoSession.items && typeof state.liveSoSession.items === 'object' ? state.liveSoSession.items : {};
    const hasLegacyProgress = Object.values(legacyItems).some(it => it && (it.userEdited || it.adjusted || it.checked));
    state.liveSoSession.started = hasLegacyProgress;
  }

  let activeDate;
  if (state.liveSoSession.started && state.liveSoSession.date) {
    activeDate = String(state.liveSoSession.date).slice(0, 10);
    if (dateInput && dateInput.value !== activeDate) {
      dateInput.value = activeDate;
      if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('so-date-input');
    }
  } else {
    if (dateInput && !dateInput.value) {
      dateInput.value = state.liveSoSession.date || getTodayISO();
      if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('so-date-input');
    }
    activeDate = (dateInput && dateInput.value) ? dateInput.value : (state.liveSoSession.date || getTodayISO());
    state.liveSoSession.date = activeDate;
  }

  if (!state.liveSoSession.items || typeof state.liveSoSession.items !== 'object') {
    state.liveSoSession.items = {};
  }

  const activeIds = new Set(state.medicines.map(m => m.id));
  Object.keys(state.liveSoSession.items).forEach(id => {
    if (!activeIds.has(id)) delete state.liveSoSession.items[id];
  });

  if (!state.liveSoSession.started) {
    soDraftMap = state.liveSoSession.items;
    return;
  }

  const pastMap = getCachedPastDateStockMap(activeDate);
  let changed = false;
  state.medicines.forEach(m => {
    const sysStock = getSoSystemStockForDate(m, activeDate, pastMap);
    const existing = state.liveSoSession.items[m.id];
    if (!existing || typeof existing !== 'object') {
      state.liveSoSession.items[m.id] = {
        physicalStock: sysStock,
        checked: false,
        userEdited: false,
        notes: '',
        adjusted: false,
        lastSystemStock: sysStock,
        lastAdjustedStock: sysStock
      };
      changed = true;
    } else {
      if (typeof existing.checked !== 'boolean') {
        existing.checked = Boolean(existing.userEdited || existing.adjusted);
        changed = true;
      }
      const prevSys = existing.lastSystemStock !== undefined
        ? (Number(existing.lastSystemStock) || 0)
        : (existing.lastAdjustedStock !== undefined ? (Number(existing.lastAdjustedStock) || 0) : sysStock);
      const stockDelta = sysStock - prevSys;

      if (Math.abs(stockDelta) > 1e-6) {
        const curNum = Number(String(existing.physicalStock ?? '').trim().replace(',', '.'));
        const currentPhys = Number.isFinite(curNum) && curNum > 0 ? curNum : 0;
        existing.physicalStock = Math.round(Math.max(0, currentPhys + stockDelta) * 10) / 10;
        changed = true;
      } else if (!existing.checked && !existing.userEdited && !existing.adjusted && existing.physicalStock !== sysStock) {
        existing.physicalStock = sysStock;
        changed = true;
      }

      if (!existing.adjusted && existing.systemStock !== undefined && existing.systemStock !== sysStock) {
        existing.systemStock = sysStock;
        changed = true;
      }
      if (existing.lastSystemStock !== sysStock) {
        existing.lastSystemStock = sysStock;
        changed = true;
      }
      if (existing.lastAdjustedStock === undefined) {
        existing.lastAdjustedStock = sysStock;
        changed = true;
      }
    }
  });

  soDraftMap = state.liveSoSession.items;
  if (changed && typeof saveState === 'function') {
    saveState();
  }
}

async function startStockOpnameSession() {
  if (isSoSessionActive()) {
    showToast('Sesi Stock Opname sudah berjalan.');
    return;
  }
  const dateInput = document.getElementById('so-date-input');
  const todayIso = getTodayISO();
  const chosenDate = todayIso;
  if (dateInput) {
    dateInput.value = todayIso;
    dateInput.min = todayIso;
    dateInput.max = todayIso;
    if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('so-date-input');
  }

  const existingSameDate = (Array.isArray(state.stockOpnames) ? state.stockOpnames : [])
    .filter(s => {
      if (!s) return false;
      const stLow = String(s.status || '').trim().toLowerCase();
      if (['batal', 'void', 'dibatalkan', 'cancelled', 'canceled'].includes(stLow)) return false;
      return String(s.date || '').slice(0, 10) === chosenDate;
    });
  if (existingSameDate.length > 0) {
    const dispExists = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(chosenDate) : chosenDate;
    showToast(`Stock Opname tanggal ${dispExists} sudah pernah dilakukan (${existingSameDate.length} obat tercatat). SO hanya diperbolehkan 1 kali per tanggal.`, 'error');
    return;
  }

  _soPastMapCache = { date: '', movLen: -1, medLen: -1, map: null };
  const pastMap = getCachedPastDateStockMap(chosenDate);
  const nextItems = {};
  const meds = Array.isArray(state.medicines) ? state.medicines : [];

  for (let i = 0; i < meds.length; i++) {
    const m = meds[i];
    const sysStock = getSoSystemStockForDate(m, chosenDate, pastMap);
    nextItems[m.id] = {
      physicalStock: sysStock,
      checked: false,
      userEdited: false,
      notes: '',
      adjusted: false,
      lastSystemStock: sysStock,
      lastAdjustedStock: sysStock
    };
  }

  state.liveSoSession = {
    started: true,
    startedAt: new Date().toISOString(),
    date: chosenDate,
    items: nextItems
  };
  soDraftMap = state.liveSoSession.items;
  _soPager.page = 1;
  _soPager.lastKey = '';

  renderStockOpnameTable();
  if (typeof saveState === 'function') {
    try { await saveState(); } catch (_) {}
  }
  if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
  const dispDate = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(chosenDate) : chosenDate;
  showToast(`Sesi Stock Opname tanggal ${dispDate} dimulai. Tanggal dikunci hingga SO Selesai.`);
}
