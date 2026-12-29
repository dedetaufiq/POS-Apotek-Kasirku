// =========================================================================
// pos_receipt_print.js — Modul Cetak Struk Penjualan & Kartu Stok Obat (v76)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function closeReceiptModal() {
  const modal = document.getElementById('receipt-modal');
  if (modal) modal.classList.add('hidden');
  const posView = document.getElementById('view-pos');
  if (posView && !posView.classList.contains('hidden')) {
    setTimeout(() => {
      const sInp = document.getElementById('pos-search-input');
      if (sInp && typeof sInp.focus === 'function') sInp.focus();
    }, 20);
  }
}

function printReceiptModal(overrideSize) {
  const sheet = document.getElementById('print-report-sheet');
  const contentEl = document.getElementById('receipt-content');
  if (!sheet || !contentEl) return;
  if (typeof window.__receiptPrintCleanup === 'function') {
    try { window.__receiptPrintCleanup(); } catch (e) {}
  }
  const prevTitle = document.title;
  const presetEl = document.getElementById('receipt-paper-preset');
  const size = String(overrideSize || presetEl?.value || state?.settings?.receiptPaperSize || '80mm');
  document.title = ' ';
  const clearSheetModes = () => {
    Array.from(sheet.classList).forEach(cls => {
      if (cls === 'print-mode-thermal-58' || cls === 'print-mode-thermal-80' || cls.startsWith('print-mode-barcode-')) {
        sheet.classList.remove(cls);
      }
    });
  };
  clearSheetModes();
  let innerClass = 'max-w-sm mx-auto';
  if (size === '58mm') {
    sheet.classList.add('print-mode-thermal-58');
    innerClass = 'receipt-wrap';
  } else if (size === '80mm') {
    sheet.classList.add('print-mode-thermal-80');
    innerClass = 'receipt-wrap';
  }
  sheet.innerHTML = `<div class="${innerClass}">${contentEl.innerHTML}</div>`;
  sheet.classList.remove('hidden');

  let cleaned = false;
  let fallbackTimer = null;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    if (fallbackTimer) {
      clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
    window.removeEventListener('afterprint', cleanup);
    sheet.classList.add('hidden');
    clearSheetModes();
    document.title = prevTitle;
    if (window.__receiptPrintCleanup === cleanup) {
      window.__receiptPrintCleanup = null;
    }
  };
  window.__receiptPrintCleanup = cleanup;
  window.addEventListener('afterprint', cleanup, { once: true });
  fallbackTimer = setTimeout(cleanup, 30000);
  window.print();
}

function printReceiptByTransactionId(trxId, fallbackTrx) {
  const opened = openReceiptModal(trxId, fallbackTrx);
  if (!opened) {
    if (typeof showToast === 'function') showToast(`Struk ${trxId} tidak ditemukan.`, 'error');
    return false;
  }
  setTimeout(() => {
    printReceiptModal();
  }, 120);
  return true;
}
window.openReceiptModal = openReceiptModal;
window.printReceiptModal = printReceiptModal;
window.printReceiptByTransactionId = printReceiptByTransactionId;

/**
 * =========================================================================
 * INVENTORY (OBAT & STOK)
 * =========================================================================
 */
function openMedicineStockCard(medId, medObj) {
  if (!medId) return;
  if (medObj && typeof medObj === 'object' && Array.isArray(state.medicines)) {
    const exists = state.medicines.some(x => String(x.id) === String(medId));
    if (!exists) {
      state.medicines.push(medObj);
    }
  }
  const searchInp = document.getElementById('sc-medicine-search');
  if (searchInp) searchInp.value = '';
  switchView('stock-card');
  const sel = document.getElementById('sc-medicine-select');
  if (sel) {
    let opt = Array.from(sel.options).find(o => String(o.value) === String(medId));
    if (!opt) {
      const found = (state.medicines || []).find(x => String(x.id) === String(medId)) || medObj;
      if (found) {
        opt = document.createElement('option');
        opt.value = String(found.id);
        opt.textContent = `${found.name || '-'} (${found.sku || '-'})`;
        sel.appendChild(opt);
      }
    }
    sel.value = String(medId);
  }
  if (typeof renderStockCard === 'function') {
    renderStockCard();
  }
}
