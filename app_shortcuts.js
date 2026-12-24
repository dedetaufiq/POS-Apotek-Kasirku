/**
 * =========================================================================
 * POS APOTEK KASIRKU — PINTASAN KEYBOARD (F1-F12) & SIKLUS DASHBOARD
 * =========================================================================
 */

/**
 * =========================================================================
 * GLOBAL KEYBOARD SHORTCUTS (ENTER CONFIRMATION, ESCAPE, F1-F12 POS)
 * =========================================================================
 */
window.confirmExitApplication = function confirmExitApplication() {
  requestConfirmAction(
    'Konfirmasi Tutup Aplikasi',
    'Apakah Anda yakin ingin menutup Aplikasi Apotek? Seluruh data otomatis tersimpan aman.',
    async () => {
      showToast('Menyimpan & menutup aplikasi...', 'info');
      try {
        await fetch('/api/exit-app', { method: 'POST' });
      } catch (_) {}
      try {
        window.close();
      } catch (_) {}
    },
    'danger'
  );
}

function toggleKeyboardHelpModal(forceOpen) {
  const el = document.getElementById('keyboard-help-modal');
  if (!el) return;
  const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : el.classList.contains('hidden');
  el.classList.toggle('hidden', !shouldOpen);
}

function isElementVisible(el) {
  if (!el || el.classList.contains('hidden')) return false;
  const st = window.getComputedStyle(el);
  if (!st || st.display === 'none' || st.visibility === 'hidden') return false;
  return el.getClientRects().length > 0;
}

function focusActiveViewSearchInput() {
  const candidates = [
    'pos-search-input',
    'inv-search',
    'sp-search-input',
    'rcv-search-input',
    'sc-medicine-search',
    'so-search-input',
    'rep-search-filter',
    'rx-recap-search',
    'minmax-search-input',
    'consumption-search-input',
    'deathstock-search-input',
    'pareto-search-input',
    'fefo-search'
  ];
  for (const id of candidates) {
    const inp = document.getElementById(id);
    if (isElementVisible(inp)) {
      inp.focus();
      if (typeof inp.select === 'function') inp.select();
      return true;
    }
  }
  const anyVisibleSearch = Array.from(document.querySelectorAll('main input[type="search"], main input[placeholder*="Cari"]'))
    .find(el => isElementVisible(el));
  if (anyVisibleSearch) {
    anyVisibleSearch.focus();
    if (typeof anyVisibleSearch.select === 'function') anyVisibleSearch.select();
    return true;
  }
  return false;
}

function closeTopmostOpenModal() {
  const helpModal = document.getElementById('keyboard-help-modal');
  if (isElementVisible(helpModal)) {
    toggleKeyboardHelpModal(false);
    return true;
  }
  const actionModal = document.getElementById('action-confirm-modal');
  if (isElementVisible(actionModal)) {
    closeActionConfirmModal();
    return true;
  }
  const payModal = document.getElementById('payment-confirm-modal');
  if (isElementVisible(payModal)) {
    closePaymentConfirmModal();
    return true;
  }
  const receiptModal = document.getElementById('receipt-modal');
  if (isElementVisible(receiptModal)) {
    closeReceiptModal();
    return true;
  }
  const openModals = Array.from(document.querySelectorAll('[id$="-modal"]:not(.hidden)'));
  if (openModals.length) {
    const topModal = openModals[openModals.length - 1];
    const closeBtn = topModal.querySelector('button[onclick*="close"]');
    if (closeBtn) {
      closeBtn.click();
    } else {
      topModal.classList.add('hidden');
    }
    return true;
  }
  return false;
}

document.addEventListener('keydown', function (e) {
  // Abaikan saat layar lisensi atau layar kunci PIN aktif
  const licenseGate = document.getElementById('license-gate-screen');
  const pinLock = document.getElementById('lock-screen');
  const isCopyShortcut = (e.ctrlKey || e.metaKey) && ['c', 'a', 'x'].includes(String(e.key || '').toLowerCase());
  if (isCopyShortcut) {
    return;
  }
  if ((licenseGate && !licenseGate.classList.contains('hidden')) ||
      (pinLock && !pinLock.classList.contains('hidden'))) {
    return;
  }

  const key = e.key;
  const isEnterKey = key === 'Enter' || e.code === 'NumpadEnter';
  const target = e.target;
  const tag = (target && target.tagName) ? target.tagName.toUpperCase() : '';
  const isTextarea = tag === 'TEXTAREA';
  const isInput = tag === 'INPUT' || tag === 'SELECT' || isTextarea;

  // 1. PRIORITAS TERTINGGI: ENTER PADA MODAL KONFIRMASI UNIVERSAL
  const actionModal = document.getElementById('action-confirm-modal');
  if (isElementVisible(actionModal)) {
    if (isEnterKey) {
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      executeActionConfirmModal();
      return;
    }
    if (key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeActionConfirmModal();
      return;
    }
    return;
  }

  // 2. PRIORITAS TINGGI: ENTER PADA MODAL KONFIRMASI PEMBAYARAN KASIR
  const payModal = document.getElementById('payment-confirm-modal');
  if (isElementVisible(payModal)) {
    if (isEnterKey) {
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      confirmAndProcessCheckout();
      return;
    }
    if (key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closePaymentConfirmModal();
      return;
    }
    return;
  }

  // 3. MODAL STRUK TRANSAKSI: ENTER / CTRL+P UNTUK CETAK, ESC UNTUK TUTUP
  const receiptModal = document.getElementById('receipt-modal');
  if (isElementVisible(receiptModal)) {
    if (key === 'Enter' || ((e.ctrlKey || e.metaKey) && key.toLowerCase() === 'p')) {
      e.preventDefault();
      e.stopPropagation();
      printReceiptModal();
      return;
    }
    if (key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeReceiptModal();
      return;
    }
    return;
  }

  // 4. ESCAPE: TUTUP MODAL TERATAS ATAU SIDEBAR MOBILE
  if (key === 'Escape') {
    if (closeTopmostOpenModal()) {
      e.preventDefault();
      return;
    }
    toggleMobileSidebar(false);
    return;
  }

  // 5. F1: BUKA / TUTUP BANTUAN PINTASAN KEYBOARD
  if (key === 'F1') {
    e.preventDefault();
    toggleKeyboardHelpModal();
    return;
  }

  // 5b. ALT + Q / CTRL + Q: TUTUP / KELUAR APLIKASI DENGAN AMAN
  if ((e.altKey || e.ctrlKey || e.metaKey) && key.toLowerCase() === 'q') {
    e.preventDefault();
    confirmExitApplication();
    return;
  }

  // 6. PINTASAN KHUSUS KASIR (POS)
  const posView = document.getElementById('view-pos');
  const isPosActive = isElementVisible(posView);

  if (isPosActive) {
    // Enter di kolom cari obat kasir -> langsung tambah item pertama yang tersedia ke keranjang
    if (key === 'Enter' && target && target.id === 'pos-search-input') {
      e.preventDefault();
      const firstAddBtn = document.querySelector('#pos-catalog-grid button:not([disabled])');
      if (firstAddBtn) {
        firstAddBtn.click();
        target.select();
      }
      return;
    }

    // Enter di kolom diskon kasir -> pindah ke kolom nominal bayar (Tunai) atau buka konfirmasi bayar
    if (isEnterKey && target && target.id === 'pos-discount-input') {
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      const pmEl = document.getElementById('pos-payment-method');
      if (pmEl && pmEl.value !== 'Tunai') {
        openPaymentConfirmationModal();
      } else {
        const cashInp = document.getElementById('pos-cash-input');
        if (cashInp) {
          cashInp.focus();
          if (typeof cashInp.select === 'function') cashInp.select();
        }
      }
      return;
    }

    // Enter di kolom nominal bayar, tombol nominal cepat (Uang Pas/20rb/50rb/100rb), atau tombol Bayar -> buka konfirmasi pembayaran
    const quickCashBtn = (target && target.closest) ? target.closest('button[onclick*="setQuickCash("]') : null;
    if (isEnterKey && target && (target.id === 'pos-cash-input' || target.id === 'pos-checkout-btn' || quickCashBtn)) {
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      if (quickCashBtn && typeof quickCashBtn.click === 'function') {
        quickCashBtn.click();
      }
      openPaymentConfirmationModal();
      return;
    }

    // F10 atau Alt+B -> Fokus ke input nominal bayar
    if (key === 'F10' || (e.altKey && key.toLowerCase() === 'b')) {
      e.preventDefault();
      const cashInp = document.getElementById('pos-cash-input');
      if (cashInp) {
        cashInp.focus();
        cashInp.select();
      }
      return;
    }

    // Alt+U -> Set Uang Pas
    if (e.altKey && key.toLowerCase() === 'u') {
      e.preventDefault();
      if (typeof setQuickCash === 'function') {
        setQuickCash('exact');
        showToast('Nominal bayar diisi Uang Pas.', 'info');
      }
      return;
    }

    // F12 atau Ctrl+Enter -> Proses Checkout / Buka Modal Konfirmasi Pembayaran
    if (key === 'F12' || ((e.ctrlKey || e.metaKey) && isEnterKey)) {
      e.preventDefault();
      openPaymentConfirmationModal();
      return;
    }
  }

  // 7. F3 atau Ctrl+K -> Fokus ke kolom pencarian halaman aktif
  if (key === 'F3' || ((e.ctrlKey || e.metaKey) && key.toLowerCase() === 'k')) {
    e.preventDefault();
    focusActiveViewSearchInput();
    return;
  }

  // 8. NAVIGASI MENU CEPAT (F2, F4, F6, F7, F8, F9)
  const navMap = {
    'F2': 'pos',
    'F4': 'inventory',
    'F6': 'orders',
    'F7': 'receiving',
    'F8': 'stock-card',
    'F9': 'reports'
  };
  if (navMap[key]) {
    e.preventDefault();
    closeTopmostOpenModal();
    switchView(navMap[key]);
    if (key === 'F2') {
      setTimeout(() => {
        const s = document.getElementById('pos-search-input');
        if (s) { s.focus(); s.select(); }
      }, 50);
    }
    return;
  }

  // 9. CTRL+ENTER DI DALAM FORM MODAL APA PUN -> SUBMIT FORM TERSEBUT
  if ((e.ctrlKey || e.metaKey) && key === 'Enter' && isInput && !isTextarea) {
    const parentForm = target.closest('form');
    if (parentForm) {
      e.preventDefault();
      if (typeof parentForm.requestSubmit === 'function') {
        parentForm.requestSubmit();
      } else {
        const subBtn = parentForm.querySelector('button[type="submit"]');
        if (subBtn) subBtn.click();
      }
    }
  }
}, true);

// Siklus hidup render otomatis Dashboard saat tab/jendela aktif kembali
window.addEventListener('load', function () {
  try { if (typeof renderDashboard === 'function') renderDashboard(); } catch (_) {}
  setTimeout(() => { try { if (typeof renderDashboard === 'function') renderDashboard(); } catch (_) {} }, 400);
  setTimeout(() => { try { if (typeof renderDashboard === 'function') renderDashboard(); } catch (_) {} }, 1200);
});
window.addEventListener('pageshow', function () {
  try { if (typeof renderDashboard === 'function') renderDashboard(); } catch (_) {}
});
document.addEventListener('visibilitychange', function () {
  if (!document.hidden && typeof activeView !== 'undefined' && activeView === 'dashboard') {
    try { if (typeof renderDashboard === 'function') renderDashboard(); } catch (_) {}
  }
});
