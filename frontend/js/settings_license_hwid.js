// =========================================================================
// settings_license_hwid.js — Modul Salin HWID Mesin (v59)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

async function copyMachineHwid() {
  const nowMs = Date.now();
  if (nowMs - __lastCopyHwidRunAt < 180) return;
  __lastCopyHwidRunAt = nowMs;

  const dispEl = document.getElementById('license-hwid-display');
  const fbEl = document.getElementById('license-copy-feedback');

  const _isValidServerHwid = (v) => /^AZH-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/i.test(String(v || '').trim());
  let rawText = dispEl ? String(dispEl.textContent || '').trim() : '';
  if (!_isValidServerHwid(rawText)) rawText = '';
  let code = _isValidServerHwid(currentMachineHwid) ? String(currentMachineHwid).trim() : rawText;

  // Wajib ambil HWID resmi dari server Python jika belum tersedia (jangan pernah salin kode palsu browser)
  if (!code) {
    try {
      const resInit = await fetch('/api/license/status', { cache: 'no-store' });
      if (resInit.ok) {
        const stInit = await resInit.json();
        const srv = String((stInit && stInit.hwid) || '').trim();
        if (_isValidServerHwid(srv)) {
          code = srv;
          currentMachineHwid = srv;
        }
      }
    } catch (_) {}
  }

  if (!code) {
    if (fbEl) fbEl.textContent = 'Menunggu server lokal membaca Kode Aktivasi resmi PC...';
    if (typeof showToast === 'function') showToast('Kode Aktivasi resmi PC belum siap. Tunggu 1-2 detik lalu klik Salin Kode lagi.', 'error');
    return;
  }

  syncLicenseHwidInputs(code);

  const selectInputAndText = () => {
    try {
      if (dispEl && window.getSelection && document.createRange) {
        const range = document.createRange();
        range.selectNodeContents(dispEl);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
      }
    } catch (_) {}
  };

  const tryExecCommand = () => {
    try {
    } catch (_) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = code;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '0';
      ta.style.left = '0';
      ta.style.width = '2px';
      ta.style.height = '2px';
      ta.style.opacity = '0.01';
      document.body.appendChild(ta);
      ta.focus({ preventScroll: true });
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return !!ok;
    } catch (_) {
      return false;
    }
  };

  // Jalankan penyalinan sinkron terlebih dahulu saat user gesture masih aktif
  let copiedDone = tryExecCommand();
  if (!copiedDone && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(code);
      copiedDone = true;
    } catch (_) {
      copiedDone = false;
    }
  }

  // Coba ambil HWID resmi dari server jika tersedia, lalu salin ulang jika berbeda
  try {
    const res = await fetch('/api/license/status', { cache: 'no-store' });
    if (res.ok) {
      const st = await res.json();
      const serverHwid = st && st.hwid ? String(st.hwid).trim() : '';
      if (serverHwid && serverHwid !== code) {
        code = serverHwid;
        currentMachineHwid = serverHwid;
        syncLicenseHwidInputs(code);
        if (!tryExecCommand() && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          try { await navigator.clipboard.writeText(code); } catch (_) {}
        }
      }
    }
  } catch (_) {}

  if (!copiedDone) {
    try {
      const r = await fetch('/api/clipboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: code })
      });
      if (r.ok) {
        const j = await r.json();
        if (j && j.ok) copiedDone = true;
      }
    } catch (_) {}
  }

  selectInputAndText();
  if (copiedDone) {
    if (fbEl) fbEl.textContent = `Tersalin ke clipboard: ${code}`;
    if (typeof showToast === 'function') showToast('Kode Aktivasi disalin: ' + code);
  } else {
    if (fbEl) fbEl.textContent = `Kode terpilih (${code}). Tekan Ctrl+C untuk menyalin.`;
    if (typeof showToast === 'function') showToast('Kode diseleksi. Tekan Ctrl+C untuk menyalin: ' + code, 'info');
  }
}
