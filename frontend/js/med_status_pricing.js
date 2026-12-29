// =========================================================================
// med_status_pricing.js — Modul Status Stok, Pembulatan Harga & Staf (v77)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function getMedEarliestActiveExpiry(med) {
  if (!med) return '';
  const isIso = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s);
  if (Array.isArray(med.batches) && med.batches.length) {
    const activeDates = med.batches
      .filter(b => (Number(b?.qty) || 0) > 0 && b?.expiryDate)
      .map(b => String(b.expiryDate).trim().slice(0, 10))
      .filter(isIso)
      .sort();
    if (activeDates.length) return activeDates[0];
  }
  const fb = String(med.expiryDate || '').trim().slice(0, 10);
  return isIso(fb) ? fb : '';
}
window.getMedEarliestActiveExpiry = getMedEarliestActiveExpiry;

function isExpiredDate(expiryDateStr) {
  const s = String(expiryDateStr || '').trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const diffDays = (new Date(s + 'T00:00:00') - new Date(getTodayISO() + 'T00:00:00')) / 86400000;
  return Number.isFinite(diffDays) && diffDays < 0;
}
window.isExpiredDate = isExpiredDate;

function isExpiringSoon(expiryDateStr) {
  const s = String(expiryDateStr || '').trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const warnDays = Math.max(7, Number(state?.settings?.edWarningDays) || 90);
  const diffDays = (new Date(s + 'T00:00:00') - new Date(getTodayISO() + 'T00:00:00')) / 86400000;
  return Number.isFinite(diffDays) && diffDays <= warnDays;
}

function getStockStatus(med, precomputedMm = null) {
  const stock = Number(med?.stock) || 0;
  if (stock <= 0) return { label: 'Habis', priority: 0, badgeClass: 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300' };
  const earliestEd = getMedEarliestActiveExpiry(med);
  if (isExpiredDate(earliestEd)) return { label: 'Sudah ED', priority: 1, badgeClass: 'bg-rose-600 text-white dark:bg-rose-700 dark:text-white' };
  const mm = precomputedMm || getEffectiveMinMax(med);
  const minStock = Number(mm?.minStock) || 0;
  if (minStock > 0 && stock <= minStock) return { label: 'Menipis', priority: 2, badgeClass: 'bg-orange-100 text-orange-800 dark:bg-orange-950/70 dark:text-orange-300' };
  if (isExpiringSoon(earliestEd)) return { label: 'Mendekati ED', priority: 3, badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300' };
  if (!mm?.isComplete && minStock === 0) return { label: 'Data Kurang', priority: 4, badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300' };
  return { label: 'Aman', priority: 5, badgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300' };
}

function applyPriceRoundingWithOptions(rawVal, stepOverride, modeOverride) {
  const num = Math.max(0, Number(rawVal) || 0);
  const step = Math.max(0, Number(stepOverride ?? state?.settings?.priceRoundingStep) || 0);
  const rMode = String(modeOverride ?? state?.settings?.priceRoundingMode ?? 'ceil');
  if (!step) return Math.round(num);
  const ratio = num / step;
  if (rMode === 'round') {
    return Math.round(ratio + 1e-9) * step;
  }
  // Kurangi epsilon kecil agar exact multiple (mis. 7000.000000000001 / 500) tidak melompat ke 7500
  return Math.ceil(ratio - 1e-9) * step;
}

function applyPriceRounding(rawVal) {
  return applyPriceRoundingWithOptions(rawVal, state?.settings?.priceRoundingStep, state?.settings?.priceRoundingMode);
}

function getStaffOptionsList() {
  const list = [];
  const addName = (n) => {
    const clean = String(n || '').trim();
    if (clean && !list.some(x => x.toLowerCase() === clean.toLowerCase())) {
      list.push(clean);
    }
  };
  addName(state?.settings?.apotekerName);
  const ttkArr = Array.isArray(state?.settings?.ttkStaff) ? state.settings.ttkStaff : [];
  ttkArr.forEach(addName);
  if (!list.length) addName('Petugas Apotek');
  return list;
}

function getActiveSessionStaffName() {
  try {
    const act = window.__activeEmployeeShift;
    if (act && String(act.status || 'open').toLowerCase() === 'open') {
      const emp = String(act.employee_name || '').trim();
      if (emp) return emp;
    }
  } catch (_) {}
  return '';
}

function populateReceivingStaffDropdown(selectId = 'rcv-staff-select', selectedVal = '') {
  const sel = document.getElementById(selectId);
  if (!sel) return;
  const prev = String(selectedVal || sel.value || '').trim();
  const staffList = getStaffOptionsList();
  const opts = [...staffList];
  if (prev && !opts.some(x => x.toLowerCase() === prev.toLowerCase())) {
    opts.unshift(prev);
  }
  const activeShiftStaff = (typeof getActiveSessionStaffName === 'function') ? getActiveSessionStaffName() : '';
  const activeRole = (typeof getActiveSessionRole === 'function') ? getActiveSessionRole() : 'admin';
  const defaultStaff = prev
    || activeShiftStaff
    || (activeRole === 'cashier' && state?.settings?.ttkStaff?.[0] ? state.settings.ttkStaff[0] : (opts[0] || ''));
  sel.innerHTML = opts.map(st => `<option value="${escapeHtml(st)}">${escapeHtml(st)}</option>`).join('');
  const matched = opts.find(x => x.toLowerCase() === String(defaultStaff || '').toLowerCase());
  if (matched) {
    sel.value = matched;
  } else if (opts.length) {
    sel.value = opts[0];
  }
}

function populateServiceStaffDropdown() {
  const sel = document.getElementById('pos-service-staff');
  if (sel) {
    const prev = sel.value;
    const staffList = getStaffOptionsList();
    const activeRole = getActiveSessionRole();
    const defaultStaff = prev || (activeRole === 'cashier' && state?.settings?.ttkStaff?.[0] ? state.settings.ttkStaff[0] : staffList[0] || '');
    sel.innerHTML = staffList.map(st => `<option value="${escapeHtml(st)}">${escapeHtml(st)}</option>`).join('');
    if (defaultStaff && staffList.includes(defaultStaff)) {
      sel.value = defaultStaff;
    } else if (staffList.length) {
      sel.value = staffList[0];
    }
  }
  populateReceivingStaffDropdown('rcv-staff-select');
}

let backupReminderDismissed = false;
function dismissBackupReminder() {
  backupReminderDismissed = true;
  const el = document.getElementById('backup-reminder-alert');
  if (el) el.classList.add('hidden');
}

function checkBackupReminderBanner() {
  const el = document.getElementById('backup-reminder-alert');
  const msgEl = document.getElementById('backup-reminder-msg');
  if (!el || !msgEl) return;
  if (!isAppLicenseVerified || backupReminderDismissed) {
    el.classList.add('hidden');
    return;
  }
  const intervalDays = Number(state?.settings?.backupReminderDays ?? 7);
  if (!intervalDays || intervalDays <= 0) {
    el.classList.add('hidden');
    return;
  }
  const lastStr = String(state?.settings?.lastBackupAt || '').trim();
  let daysSince = intervalDays + 1;
  if (lastStr) {
    const lastMs = new Date(lastStr).getTime();
    if (!Number.isNaN(lastMs)) {
      daysSince = (Date.now() - lastMs) / 86400000;
    }
  }
  if (daysSince >= intervalDays) {
    msgEl.textContent = lastStr
      ? `Pengingat Backup Rutin: Terakhir backup ${lastStr.slice(0, 10)} (${Math.floor(daysSince)} hari lalu). Lakukan backup .db secara berkala.`
      : 'Pengingat Backup Rutin: Belum ada catatan backup database (.db). Lakukan backup .db secara berkala.';
    el.classList.remove('hidden');
  } else {
    el.classList.add('hidden');
  }
}
