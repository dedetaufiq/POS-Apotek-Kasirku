// =========================================================================
// recap_date_filter.js — Modul Filter Tanggal & Validasi Rentang Rekap (v73)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function openRecapNativeDatePicker(which) {
  const picker = document.getElementById(which === 'to' ? 'recap-date-to' : 'recap-date-from');
  if (!picker) return;
  if (typeof picker.showPicker === 'function') {
    try { picker.showPicker(); return; } catch (_) {}
  }
  picker.click();
}

function syncRecapDateFromPicker(which) {
  const isTo = which === 'to';
  const picker = document.getElementById(isTo ? 'recap-date-to' : 'recap-date-from');
  const disp = document.getElementById(isTo ? 'recap-date-to-display' : 'recap-date-from-display');
  if (disp && picker) {
    disp.value = picker.value ? isoToDDMMYYYY(picker.value) : '';
  }
  renderRecapsView();
}

function handleRecapDateDisplayInput(which) {
  const isTo = which === 'to';
  const picker = document.getElementById(isTo ? 'recap-date-to' : 'recap-date-from');
  const disp = document.getElementById(isTo ? 'recap-date-to-display' : 'recap-date-from-display');
  if (!disp) return;
  let digits = disp.value.replace(/\D/g, '').slice(0, 8);
  let formatted = '';
  if (digits.length > 4) {
    formatted = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
  } else if (digits.length > 2) {
    formatted = `${digits.slice(0, 2)}/${digits.slice(2)}`;
  } else {
    formatted = digits;
  }
  if (disp.value !== formatted) disp.value = formatted;

  if (!formatted) {
    if (picker && picker.value !== '') {
      picker.value = '';
    }
    renderRecapsView();
    return;
  }
  if (formatted.length < 10) {
    if (picker && picker.value !== '') {
      picker.value = '';
      renderRecapsView();
    }
    return;
  }
  const iso = ddmmyyyyToISO(formatted);
  if (iso) {
    if (picker && picker.value !== iso) {
      picker.value = iso;
    }
    renderRecapsView();
  }
}

function resetRecapDateFilter() {
  const f = document.getElementById('recap-date-from');
  const t = document.getElementById('recap-date-to');
  const fd = document.getElementById('recap-date-from-display');
  const td = document.getElementById('recap-date-to-display');
  if (f) f.value = '';
  if (t) t.value = '';
  if (fd) fd.value = '';
  if (td) td.value = '';
  renderRecapsView();
}

function isDateInRange(dateStr, fromStr, toStr) {
  const d = String(dateStr || '').trim().slice(0, 10);
  if (!d) return false;
  const f = String(fromStr || '').trim().slice(0, 10);
  const t = String(toStr || '').trim().slice(0, 10);
  if (f && d < f) return false;
  if (t && d > t) return false;
  return true;
}

const MAX_EXPORT_RANGE_DAYS = 366;

function showExportRangeWarning(message) {
  showToast(message, 'error');
  const titleEl = document.getElementById('action-confirm-title');
  const msgEl = document.getElementById('action-confirm-message');
  const okBtn = document.getElementById('action-confirm-ok');
  const modalEl = document.getElementById('action-confirm-modal');
  const wrapEl = document.getElementById('action-confirm-input-wrap');
  const inpEl = document.getElementById('action-confirm-input');
  if (titleEl && msgEl && okBtn && modalEl) {
    pendingConfirmCallback = null;
    titleEl.textContent = 'Batas Rentang Ekspor Maksimal 1 Tahun';
    msgEl.textContent = message;
    if (wrapEl) wrapEl.classList.add('hidden');
    if (inpEl) inpEl.value = '';
    okBtn.className = 'flex-1 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white';
    if (typeof _DEFAULT_CONFIRM_OK_HTML !== 'undefined') okBtn.innerHTML = _DEFAULT_CONFIRM_OK_HTML;
    modalEl.style.zIndex = '10050';
    modalEl.classList.remove('hidden');
    setTimeout(() => { try { okBtn.focus(); } catch (_) {} }, 15);
  }
}

function validateExportDateRange(fromStr, toStr, contextLabel = 'ekspor data', options = {}) {
  const f = String(fromStr || '').trim().slice(0, 10);
  const t = String(toStr || '').trim().slice(0, 10);
  const yearOnly = String(options.yearFilter || '').trim();

  // If year filter is chosen and explicit from/to are blank, a single calendar year (max 366 days) is valid
  if (!f && !t && /^\d{4}$/.test(yearOnly)) {
    return true;
  }

  if (!f || !t) {
    showExportRangeWarning(
      `Untuk ${contextLabel}, isi Tanggal Awal dan Tanggal Akhir terlebih dahulu dengan rentang maksimal 1 tahun (366 hari).`
    );
    return false;
  }

  const dFrom = new Date(f + 'T00:00:00');
  const dTo = new Date(t + 'T00:00:00');
  if (Number.isNaN(dFrom.getTime()) || Number.isNaN(dTo.getTime())) {
    showExportRangeWarning(`Format tanggal untuk ${contextLabel} tidak valid.`);
    return false;
  }

  if (dTo < dFrom) {
    showExportRangeWarning(`Tanggal Akhir tidak boleh lebih awal dari Tanggal Awal pada ${contextLabel}.`);
    return false;
  }

  const diffDays = Math.floor((dTo.getTime() - dFrom.getTime()) / 86400000) + 1;
  if (diffDays > MAX_EXPORT_RANGE_DAYS) {
    showExportRangeWarning(
      `Rentang tanggal ${contextLabel} adalah ${diffDays.toLocaleString('id-ID')} hari (melebihi batas maksimal 1 tahun / ${MAX_EXPORT_RANGE_DAYS} hari). Silakan persempit periode tanggal sebelum mengekspor.`
    );
    return false;
  }
  return true;
}
