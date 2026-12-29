// =========================================================================
// ui_busy.js — Modul Indikator Loading / Busy Overlay (v71)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function startBusy(labelText, subText) {
  _apotekBusyCount += 1;
  if (document && document.body) {
    document.body.classList.add('apotek-is-busy');
  }
  var textEl = document.getElementById('apotek-global-busy-text');
  if (textEl) {
    textEl.textContent = labelText || 'Sedang memproses...';
  }
  var subEl = document.getElementById('apotek-global-busy-sub');
  if (subEl) {
    subEl.textContent = subText || 'Mohon tunggu sebentar, jangan tutup aplikasi.';
  }
  var overlay = document.getElementById('apotek-global-busy-overlay');
  if (overlay) {
    overlay.classList.add('is-active');
  }
  if (_apotekBusyTimer) {
    clearTimeout(_apotekBusyTimer);
  }
  _apotekBusyTimer = setTimeout(function () {
    _apotekBusyCount = 0;
    stopBusy(true);
  }, 45000);
}

function stopBusy(force) {
  if (force) {
    _apotekBusyCount = 0;
  } else if (_apotekBusyCount > 0) {
    _apotekBusyCount -= 1;
  }
  if (_apotekBusyCount === 0) {
    if (_apotekBusyTimer) {
      clearTimeout(_apotekBusyTimer);
      _apotekBusyTimer = null;
    }
    if (document && document.body) {
      document.body.classList.remove('apotek-is-busy');
    }
    var overlay = document.getElementById('apotek-global-busy-overlay');
    if (overlay) {
      overlay.classList.remove('is-active');
    }
  }
}
