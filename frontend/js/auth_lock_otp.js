// =========================================================================
// auth_lock_otp.js — Modul Layar Kunci, Lupa PIN & OTP Email (v77)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function isViewRestrictedForCashier(viewName) {
  if (!CASHIER_RESTRICTED_VIEWS.has(viewName)) return false;
  const allowed = getCashierAllowedViewSet();
  if (viewName === 'reports' && allowed.has('recaps')) return false;
  return !allowed.has(viewName);
}

function checkLockScreenOnLoad() {
  const lockScreen = document.getElementById('lock-screen');
  const hintEl = document.getElementById('lock-default-hint');
  if (!lockScreen) return;

  const isLockEnabled = Boolean(state?.settings?.lockEnabled);
  if (!isLockEnabled) {
    const activeRole = sessionStorage.getItem('apotek_session_role') || 'admin';
    sessionStorage.setItem('apotek_session_unlocked', '1');
    sessionStorage.setItem('apotek_session_role', activeRole);
    if (typeof syncBackendSessionRole === 'function') {
      syncBackendSessionRole(activeRole, '');
    }
    lockScreen.classList.add('hidden');
    return;
  }

  const backendLocked = window.__apotekBackendSessionRole === 'locked';
  if (backendLocked) {
    sessionStorage.removeItem('apotek_session_unlocked');
    sessionStorage.removeItem('apotek_session_role');
  }
  const sessionUnlocked = sessionStorage.getItem('apotek_session_unlocked') === '1';
  const isDefaultAdm = (typeof state?.settings?.isDefaultAdminPin === 'boolean')
    ? state.settings.isDefaultAdminPin
    : (getEffectivePassword() === 'admin');
  const mustLock = !sessionUnlocked || backendLocked;

  if (mustLock) {
    if (hintEl) {
      hintEl.classList.toggle('hidden', !isDefaultAdm);
    }
    lockScreen.classList.remove('hidden');
    setTimeout(() => {
      const inp = document.getElementById('unlock-password-input');
      if (inp) inp.focus();
    }, 50);
  } else {
    lockScreen.classList.add('hidden');
  }
}

function maskPurchaseEmail(emailStr) {
  const e = String(emailStr || '').trim();
  const atIdx = e.indexOf('@');
  if (atIdx <= 1) return e;
  const local = e.slice(0, atIdx);
  const domain = e.slice(atIdx);
  const visible = local.slice(0, Math.min(3, local.length));
  return `${visible}***${domain}`;
}

async function openForgotPinModal() {
  const modal = document.getElementById('forgot-pin-modal');
  const emailEl = document.getElementById('forgot-pin-email');
  const hwidEl = document.getElementById('forgot-pin-hwid');
  const stEl = document.getElementById('forgot-pin-status');
  const hintBox = document.getElementById('forgot-pin-hint-box');
  const hintText = document.getElementById('forgot-pin-hint-text');
  const verifyInp = document.getElementById('forgot-pin-verify-input');
  if (!modal) return;
  modal.classList.remove('hidden');
  if (verifyInp) verifyInp.value = '';
  if (emailEl) emailEl.textContent = 'Memuat...';
  if (hwidEl) hwidEl.textContent = '-';
  if (stEl) stEl.innerHTML = 'Setelah terverifikasi, PIN Admin otomatis dikembalikan ke <b class="font-mono">admin</b> dan PIN Kasir ke <b class="font-mono">1234</b>.';

  let localHint = '';
  try {
    const hintRes = await fetch('/api/pin/hint', { cache: 'no-store' });
    const hintData = await hintRes.json();
    if (hintData && hintData.ok && hintData.pinHint) {
      localHint = String(hintData.pinHint).trim();
    }
  } catch (_) {}

  if (hintBox && hintText) {
    if (localHint) {
      hintText.textContent = localHint;
      hintBox.classList.remove('hidden');
    } else {
      hintBox.classList.add('hidden');
    }
  }

  try {
    const res = await fetch('/api/license/status', { cache: 'no-store' });
    const data = await res.json();
    const email = String(data?.email || data?.licensedTo || '').trim();
    const hwid = String(data?.hwid || '').trim();
    if (emailEl) emailEl.textContent = email ? maskPurchaseEmail(email) : '(Belum terdaftar)';
    if (hwidEl) hwidEl.textContent = hwid || '-';
    const actLink = document.getElementById('forgot-pin-activation-link');
    if (actLink && data?.activationUrl) actLink.href = String(data.activationUrl).trim();
    if (!email && stEl) {
      stEl.textContent = 'Email pembelian lisensi belum tercatat pada aplikasi ini.';
    }
  } catch (_) {
    if (stEl) stEl.textContent = 'Gagal membaca status lisensi perangkat.';
  }
  setTimeout(() => { if (verifyInp) verifyInp.focus(); }, 60);
}

async function requestPinOtpToPurchaseEmail() {
  const stEl = document.getElementById('forgot-pin-status');
  const btn = document.getElementById('btn-send-pin-otp');
  const otpInp = document.getElementById('forgot-pin-otp-input');
  if (btn) btn.disabled = true;
  if (stEl) stEl.textContent = 'Mengirim kode unik 6 digit ke email pembelian Anda...';

  try {
    const res = await fetch('/api/pin/request-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    const data = await res.json();
    if (!res.ok || !data || !data.ok) {
      const errMsg = data?.error || 'Gagal mengirim kode unik ke email pembelian.';
      if (stEl) stEl.textContent = errMsg;
      showToast(errMsg, 'error');
      return;
    }
    if (stEl) {
      stEl.innerHTML = `Kode unik 6 digit telah dikirim ke <b>${escapeHtml(data.maskedEmail || 'email pembelian')}</b> (berlaku ${data.expiresMinutes || 10} menit). Jika pesan tidak masuk ke kotak masuk, silakan cek folder <b>Spam</b> lalu masukkan kodenya di atas.`;
    }
    showToast('Kode unik terkirim ke email pembelian!');
    setTimeout(() => { if (otpInp) otpInp.focus(); }, 60);
  } catch (err) {
    if (stEl) stEl.textContent = err?.message || 'Gagal menghubungi server untuk mengirim kode unik.';
    showToast('Gagal mengirim kode unik.', 'error');
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function verifyPinOtpAndReset() {
  const otpInp = document.getElementById('forgot-pin-otp-input');
  const stEl = document.getElementById('forgot-pin-status');
  const otpVal = String(otpInp?.value || '').replace(/\D/g, '').trim();
  if (otpVal.length !== 6) {
    if (stEl) stEl.textContent = 'Masukkan 6 digit kode unik yang dikirim ke email pembelian Anda.';
    showToast('Masukkan 6 digit kode unik.', 'error');
    if (otpInp) otpInp.focus();
    return;
  }

  if (stEl) stEl.textContent = 'Memverifikasi kode unik...';
  try {
    const res = await fetch('/api/pin/verify-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ otp: otpVal })
    });
    const data = await res.json();
    if (!res.ok || !data || !data.ok) {
      const errMsg = data?.error || 'Kode unik salah atau sudah kedaluwarsa.';
      if (stEl) stEl.textContent = errMsg;
      showToast(errMsg, 'error');
      return;
    }

    const defAdmin = String(data.defaultAdminPin || 'admin');
    const defCashier = String(data.defaultCashierPin || '1234');
    await applyRecoveredPinDefaults(defAdmin, defCashier);
    if (otpInp) otpInp.value = '';
    if (stEl) {
      stEl.innerHTML = `Berhasil! PIN Admin dikembalikan ke <b class="font-mono">${escapeHtml(defAdmin)}</b> dan PIN Kasir ke <b class="font-mono">${escapeHtml(defCashier)}</b>. Silakan tutup jendela ini dan masuk kembali.`;
    }
    showToast(`PIN berhasil direset (Admin: ${defAdmin}).`);
  } catch (err) {
    if (stEl) stEl.textContent = err?.message || 'Terjadi kesalahan saat memverifikasi kode unik.';
    showToast('Gagal memverifikasi kode unik.', 'error');
  }
}

function toggleUnlockPasswordVisibility() {
  const inp = document.getElementById('unlock-password-input');
  if (!inp) return;
  inp.type = inp.type === 'password' ? 'text' : 'password';
}

async function applyRecoveredPinDefaults(defAdmin, defCashier) {
  if (state && state.settings) {
    // Backend OTP / Ed25519 sudah meng-hash PIN bawaan langsung di SQLite
    state.settings.lockPassword = '';
    state.settings.cashierPin = '';
    state.settings.hasLockPassword = true;
    state.settings.hasCashierPin = true;
    state.settings.isDefaultAdminPin = true;
    try { await saveState(); } catch (_) {}
    if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
      try { await window.ApotekSQLite.syncNow(); } catch (_) {}
    }
  }
  const setPwdInp = document.getElementById('set-lock-password');
  if (setPwdInp) setPwdInp.value = '';
  const setCasInp = document.getElementById('set-cashier-pin');
  if (setCasInp) setCasInp.value = '';
  const unlockInp = document.getElementById('unlock-password-input');
  if (unlockInp) {
    unlockInp.value = '';
    unlockInp.focus();
  }
  const unlockErr = document.getElementById('unlock-error');
  if (unlockErr) unlockErr.classList.add('hidden');
  const hintEl = document.getElementById('lock-default-hint');
  if (hintEl) hintEl.classList.remove('hidden');
}

async function resetPinWithLicenseVerification() {
  const verifyInp = document.getElementById('forgot-pin-verify-input');
  const stEl = document.getElementById('forgot-pin-status');
  const rawKey = String(verifyInp?.value || '').trim();
  if (!rawKey) {
    if (stEl) stEl.textContent = 'Masukkan Kode Lisensi perangkat ini terlebih dahulu.';
    showToast('Isi Kode Lisensi terlebih dahulu.', 'error');
    if (verifyInp) verifyInp.focus();
    return;
  }

  if (stEl) stEl.textContent = 'Memverifikasi Kode Lisensi & mereset password/PIN...';

  try {
    const res = await fetch('/api/pin/reset-by-license', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ licenseKey: rawKey })
    });
    const data = await res.json();
    if (!res.ok || !data || !data.ok) {
      const errMsg = data?.error || 'Verifikasi gagal. Pastikan Kode Lisensi sesuai dengan perangkat ini.';
      if (stEl) stEl.textContent = errMsg;
      showToast(errMsg, 'error');
      return;
    }

    const defAdmin = String(data.defaultAdminPin || 'admin');
    const defCashier = String(data.defaultCashierPin || '1234');
    await applyRecoveredPinDefaults(defAdmin, defCashier);

    if (stEl) {
      stEl.innerHTML = `Berhasil! Password / PIN Admin dikembalikan ke <b class="font-mono">${escapeHtml(defAdmin)}</b> dan PIN Kasir ke <b class="font-mono">${escapeHtml(defCashier)}</b>. Silakan tutup jendela ini dan masuk kembali.`;
    }
    showToast(`Password / PIN berhasil direset (Admin: ${defAdmin}).`);
  } catch (err) {
    if (stEl) stEl.textContent = err?.message || 'Terjadi kesalahan saat mereset password / PIN.';
    showToast('Gagal mereset password / PIN.', 'error');
  }
}

function closeForgotPinModal() {
  const modal = document.getElementById('forgot-pin-modal');
  if (modal) modal.classList.add('hidden');
  const unlockInp = document.getElementById('unlock-password-input');
  if (unlockInp && !document.getElementById('lock-screen')?.classList.contains('hidden')) {
    unlockInp.focus();
  }
}

async function sendForgotPinRequestToPurchaseEmail() {
  const stEl = document.getElementById('forgot-pin-status');
  if (stEl) stEl.textContent = 'Memproses pengiriman permintaan ke email pembelian...';
  try {
    const res = await fetch('/api/pin/recover-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    const data = await res.json();
    if (!res.ok || !data || !data.ok) {
      const errMsg = data?.error || 'Gagal mengirim permintaan pemulihan PIN.';
      if (stEl) stEl.textContent = errMsg;
      showToast(errMsg, 'error');
      return;
    }
    if (data.sentSmtp) {
      if (stEl) {
        stEl.innerHTML = `Pesan permintaan pemulihan PIN berhasil dikirim langsung ke <b>${escapeHtml(data.purchaseEmail)}</b>.`;
      }
      showToast(`Permintaan pemulihan PIN terkirim ke ${data.purchaseEmail}.`);
      return;
    }
    if (data.mailtoUrl) {
      window.location.href = data.mailtoUrl;
    }
    if (stEl) {
      stEl.innerHTML = `Aplikasi email Anda dibuka dengan tujuan <b>${escapeHtml(data.purchaseEmail)}</b>. Silakan kirim pesan tersebut untuk memulihkan PIN.`;
    }
    showToast(`Pesan pemulihan PIN disiapkan untuk ${data.purchaseEmail}.`);
  } catch (err) {
    if (stEl) stEl.textContent = err?.message || 'Terjadi kesalahan saat memproses permintaan.';
    showToast('Gagal memproses permintaan pemulihan PIN.', 'error');
  }
}

async function lockApp() {
  const prevRole = (typeof getActiveSessionRole === 'function')
    ? getActiveSessionRole()
    : (sessionStorage.getItem('apotek_session_role') || 'admin');
  const wasLockEnabled = Boolean(state?.settings?.lockEnabled);
  sessionStorage.removeItem('apotek_session_unlocked');
  sessionStorage.removeItem('apotek_session_role');
  if (!state.settings.hasLockPassword && !state.settings.lockPassword) {
    state.settings.isDefaultAdminPin = true;
  }
  const hintEl = document.getElementById('lock-default-hint');
  if (hintEl) {
    const isDef = (typeof state?.settings?.isDefaultAdminPin === 'boolean')
      ? state.settings.isDefaultAdminPin
      : (getEffectivePassword() === 'admin');
    hintEl.classList.toggle('hidden', !isDef);
  }
  document.getElementById('unlock-error').classList.add('hidden');
  document.getElementById('unlock-password-input').value = '';
  document.getElementById('lock-screen').classList.remove('hidden');
  document.getElementById('unlock-password-input').focus();
  if (!wasLockEnabled && prevRole !== 'cashier') {
    state.settings.lockEnabled = true;
    try { await saveState(); } catch (_) {}
    if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
      try { await window.ApotekSQLite.syncNow({ skipRescan: true }); } catch (_) {}
    }
  }
  window.__apotekBackendSessionRole = 'locked';
  try {
    await fetch('/api/session/role', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'locked' })
    });
  } catch (_) {}
}

function requestAppFullscreen(enable = true) {
  try {
    fetch('/api/fullscreen', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullscreen: Boolean(enable) })
    }).catch(() => {});
  } catch (_) {}
  try {
    if (enable && !document.fullscreenElement && document.documentElement?.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else if (!enable && document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  } catch (_) {}
}
