// =========================================================================
// date_ddmm_utils.js — Modul Utilitas Date Picker DD/MM/YYYY Universal (v73)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function formatDigitsToDdmm(rawVal) {
  const digits = String(rawVal || '').replace(/\D/g, '').slice(0, 8);
  if (digits.length > 4) {
    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
  }
  if (digits.length > 2) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return digits;
}

function syncDdmmDisplayFromPicker(inpId) {
  const picker = document.getElementById(inpId);
  const disp = document.getElementById(`${inpId}-display`);
  if (!picker || !disp) return;
  const nextVal = picker.value ? isoToDDMMYYYY(picker.value) : '';
  if (disp.value !== nextVal) disp.value = nextVal;
}

function openUniversalDatePicker(inpId) {
  const picker = document.getElementById(inpId);
  if (!picker) return;
  if (typeof picker.showPicker === 'function') {
    try { picker.showPicker(); return; } catch (_) {}
  }
  picker.click();
}

function _invokeAllowedDdmmCallback(cbRaw, dispEl, isoOverride) {
  const cb = String(cbRaw || '').trim();
  if (!cb) return;
  const allowMap = {
    'onReceivingDateOrPaymentChange()': () => { if (typeof onReceivingDateOrPaymentChange === 'function') onReceivingDateOrPaymentChange(); },
    'onSoDateInputChanged()': () => { if (typeof onSoDateInputChanged === 'function') onSoDateInputChanged(); },
    'onStockCardDateFilterChange()': () => { if (typeof onStockCardDateFilterChange === 'function') onStockCardDateFilterChange(); },
    'renderExpensesView()': () => { if (typeof renderExpensesView === 'function') renderExpensesView(); },
    'renderParetoAndMinMax()': () => { if (typeof renderParetoAndMinMax === 'function') renderParetoAndMinMax(); },
    'renderPrescriptionRecapView()': () => { if (typeof renderPrescriptionRecapView === 'function') renderPrescriptionRecapView(); },
    'window.rv2OnDateChange()': () => { if (typeof window.rv2OnDateChange === 'function') window.rv2OnDateChange(); }
  };
  if (Object.prototype.hasOwnProperty.call(allowMap, cb)) {
    try { allowMap[cb](); } catch (_) {}
    return;
  }
  const mRcv = /^updateReceivingRowField\(\s*(\d+)\s*,\s*['"]expiryDate['"]\s*,\s*this\.value\s*\)$/.exec(cb);
  if (mRcv && typeof updateReceivingRowField === 'function') {
    const idx = parseInt(mRcv[1], 10);
    let val = isoOverride !== undefined ? String(isoOverride || '') : '';
    if (!val && dispEl) {
      const wrap = dispEl.closest ? dispEl.closest('span') : null;
      const picker = wrap ? wrap.querySelector('input[type="date"]') : null;
      val = (picker && picker.value) ? picker.value : (typeof ddmmyyyyToISO === 'function' ? (ddmmyyyyToISO(dispEl.value || '') || '') : '');
    }
    try { updateReceivingRowField(idx, 'expiryDate', val); } catch (_) {}
  }
}

function runDdmmCallback(dispEl) {
  if (!dispEl) return;
  const cb = dispEl.getAttribute('data-onchg') || '';
  if (!cb) return;
  _invokeAllowedDdmmCallback(cb, dispEl);
}

function handleUniversalDdmmInput(inpId) {
  if (inpId === 'so-date-input' && typeof isSoSessionActive === 'function' && isSoSessionActive()) {
    const disp = document.getElementById('so-date-input-display');
    const pk = document.getElementById('so-date-input');
    if (disp && pk && pk.value && typeof formatDateDDMMYYYY === 'function') {
      disp.value = formatDateDDMMYYYY(pk.value);
    }
    return;
  }
  const picker = document.getElementById(inpId);
  const disp = document.getElementById(`${inpId}-display`);
  if (!disp) return;
  const formatted = formatDigitsToDdmm(disp.value);
  if (disp.value !== formatted) disp.value = formatted;

  if (!formatted) {
    if (picker && picker.value !== '') {
      picker.value = '';
      runDdmmCallback(disp);
    }
    return;
  }
  if (formatted.length === 10) {
    const iso = ddmmyyyyToISO(formatted);
    if (iso && picker) {
      if (picker.value !== iso) {
        picker.value = iso;
        runDdmmCallback(disp);
      }
    }
  }
}

function handleUniversalDdmmBlur(inpId) {
  if (inpId === 'so-date-input' && typeof isSoSessionActive === 'function' && isSoSessionActive()) {
    const disp = document.getElementById('so-date-input-display');
    const pk = document.getElementById('so-date-input');
    if (disp && pk && pk.value && typeof formatDateDDMMYYYY === 'function') {
      disp.value = formatDateDDMMYYYY(pk.value);
    }
    return;
  }
  const picker = document.getElementById(inpId);
  const disp = document.getElementById(`${inpId}-display`);
  if (!disp) return;
  const txt = disp.value.trim();
  if (!txt) {
    if (picker) picker.value = '';
    const cbEmpty = disp.getAttribute('data-onchg') || '';
    if (cbEmpty) { _invokeAllowedDdmmCallback(cbEmpty, disp, ''); }
    return;
  }
  const isExpiryTarget = /ed|expir/i.test(String(inpId || ''));
  const iso = isExpiryTarget && typeof expiryTextToISO === 'function' ? expiryTextToISO(txt) : ddmmyyyyToISO(txt);
  if (iso) {
    const normDisp = typeof isoToDDMMYYYY === 'function' ? isoToDDMMYYYY(iso) : txt;
    if (disp.value !== normDisp) disp.value = normDisp;
    if (picker && picker.value !== iso) {
      picker.value = iso;
      runDdmmCallback(disp);
    }
  } else if (picker && picker.value) {
    disp.value = isoToDDMMYYYY(picker.value);
  } else {
    disp.value = '';
  }
}

function openAdjacentDatePicker(btnEl) {
  const wrap = btnEl ? btnEl.closest('span') : null;
  const picker = wrap ? wrap.querySelector('input[type="date"]') : null;
  if (!picker) return;
  if (typeof picker.showPicker === 'function') {
    try { picker.showPicker(); return; } catch (_) {}
  }
  picker.click();
}

function onInlineDdmmInput(dispEl) {
  if (!dispEl) return;
  const formatted = formatDigitsToDdmm(dispEl.value);
  if (dispEl.value !== formatted) dispEl.value = formatted;
  const wrap = dispEl.closest('span');
  const picker = wrap ? wrap.querySelector('input[type="date"]') : null;
  if (!formatted) {
    if (picker) picker.value = '';
    const cbEmpty = dispEl.getAttribute('data-onchg') || '';
    if (cbEmpty) { _invokeAllowedDdmmCallback(cbEmpty, dispEl, ''); }
    return;
  }
  if (formatted.length === 10) {
    const iso = ddmmyyyyToISO(formatted);
    if (iso && picker && picker.value !== iso) {
      picker.value = iso;
      const cb = dispEl.getAttribute('data-onchg') || '';
      if (cb) {
        _invokeAllowedDdmmCallback(cb, dispEl, iso);
      } else {
        picker.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
  }
}

function onInlineDdmmChange(dispEl) {
  if (!dispEl) return;
  const wrap = dispEl.closest('span');
  const picker = wrap ? wrap.querySelector('input[type="date"]') : null;
  const txt = dispEl.value.trim();
  if (!txt) {
    const hadVal = Boolean(picker && picker.value);
    if (picker) picker.value = '';
    if (hadVal) {
      const cbEmpty = dispEl.getAttribute('data-onchg') || '';
      if (cbEmpty) { _invokeAllowedDdmmCallback(cbEmpty, dispEl, ''); }
    }
    return;
  }
  const iso = typeof expiryTextToISO === 'function' ? expiryTextToISO(txt) : ddmmyyyyToISO(txt);
  if (iso && picker) {
    dispEl.value = typeof isoToDDMMYYYY === 'function' ? isoToDDMMYYYY(iso) : dispEl.value;
    if (picker.value !== iso) {
      picker.value = iso;
      const cb = dispEl.getAttribute('data-onchg') || '';
      if (cb) {
        _invokeAllowedDdmmCallback(cb, dispEl, iso);
      } else {
        picker.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
  } else if (picker && picker.value) {
    dispEl.value = isoToDDMMYYYY(picker.value);
  }
}

function syncAllDdmmDisplays() {
  document.querySelectorAll('input[data-ddmm-target]').forEach(disp => {
    const targetId = disp.getAttribute('data-ddmm-target');
    const picker = targetId ? document.getElementById(targetId) : null;
    if (picker) {
      const nextVal = picker.value ? isoToDDMMYYYY(picker.value) : '';
      if (disp.value !== nextVal) disp.value = nextVal;
    }
  });
  document.querySelectorAll('input[data-ddmm-inline="1"]').forEach(disp => {
    const initIso = disp.getAttribute('data-init-iso');
    const wrap = disp.closest('span');
    const picker = wrap ? wrap.querySelector('input[type="date"]') : null;
    if (initIso && picker && !picker.value) {
      picker.value = initIso;
    }
    disp.removeAttribute('data-init-iso');
    if (picker) {
      const nextVal = picker.value ? isoToDDMMYYYY(picker.value) : '';
      if (disp.value !== nextVal) disp.value = nextVal;
    }
  });
}

(function installDateInputValueHook() {
  try {
    const desc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    if (!desc || !desc.set || !desc.get) return;
    Object.defineProperty(HTMLInputElement.prototype, 'value', {
      get: function () {
        return desc.get.call(this);
      },
      set: function (v) {
        desc.set.call(this, v);
        if (this.type === 'date' && this.id) {
          syncDdmmDisplayFromPicker(this.id);
        }
      },
      configurable: true,
      enumerable: true
    });
  } catch (_) {}
})();

document.addEventListener('DOMContentLoaded', () => {
  syncAllDdmmDisplays();
  setTimeout(syncAllDdmmDisplays, 120);
  try {
    const obs = new MutationObserver(() => syncAllDdmmDisplays());
    obs.observe(document.body, { childList: true, subtree: true });
  } catch (_) {}
});

function isoToDDMMYYYY(isoStr) {
  const m = String(isoStr || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return '';
  return `${m[3]}/${m[2]}/${m[1]}`;
}

function ddmmyyyyToISO(dispStr) {
  const m = String(dispStr || '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return '';
  const dd = Number(m[1]), mm = Number(m[2]), yyyy = Number(m[3]);
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return '';
  const dt = new Date(yyyy, mm - 1, dd);
  if (dt.getFullYear() !== yyyy || dt.getMonth() !== mm - 1 || dt.getDate() !== dd) return '';
  return `${m[3]}-${m[2]}-${m[1]}`;
}

function expiryTextToISO(rawStr) {
  const s = String(rawStr || '').trim();
  if (!s || s === '-') return '';
  const exact = ddmmyyyyToISO(s);
  if (exact) return exact;
  const mIso = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (mIso) {
    const y = Number(mIso[1]), mo = Number(mIso[2]), d = Number(mIso[3]);
    const lastD = new Date(y, mo, 0).getDate();
    if (y >= 1990 && y <= 2100 && mo >= 1 && mo <= 12 && d >= 1 && d <= lastD) return s;
  }
  const mYm = s.match(/^(\d{4})[\/\-.](\d{1,2})$/);
  if (mYm) {
    const y = Number(mYm[1]), mo = Number(mYm[2]);
    if (y >= 1990 && y <= 2100 && mo >= 1 && mo <= 12) {
      const lastD = new Date(y, mo, 0).getDate();
      return `${String(y).padStart(4, '0')}-${String(mo).padStart(2, '0')}-${String(lastD).padStart(2, '0')}`;
    }
  }
  const digits = s.replace(/\D/g, '');
  if (digits.length === 6) {
    const mo = Number(digits.slice(0, 2));
    const y = Number(digits.slice(2, 6));
    if (mo >= 1 && mo <= 12 && y >= 1990 && y <= 2100) {
      const lastD = new Date(y, mo, 0).getDate();
      return `${String(y).padStart(4, '0')}-${String(mo).padStart(2, '0')}-${String(lastD).padStart(2, '0')}`;
    }
  }
  if (digits.length === 4) {
    const mo = Number(digits.slice(0, 2));
    const y = 2000 + Number(digits.slice(2, 4));
    if (mo >= 1 && mo <= 12 && y >= 2000 && y <= 2099) {
      const lastD = new Date(y, mo, 0).getDate();
      return `${String(y).padStart(4, '0')}-${String(mo).padStart(2, '0')}-${String(lastD).padStart(2, '0')}`;
    }
  }
  const mMy = s.match(/^(\d{1,2})[\/\-.](\d{2}|\d{4})$/);
  if (mMy) {
    const mo = Number(mMy[1]);
    let y = Number(mMy[2]);
    if (y < 100) y += 2000;
    if (mo >= 1 && mo <= 12 && y >= 1990 && y <= 2100) {
      const lastD = new Date(y, mo, 0).getDate();
      return `${String(y).padStart(4, '0')}-${String(mo).padStart(2, '0')}-${String(lastD).padStart(2, '0')}`;
    }
  }
  return '';
}
window.expiryTextToISO = expiryTextToISO;
