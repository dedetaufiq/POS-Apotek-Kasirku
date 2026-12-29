// =========================================================================
// settings_form.js — Modul Form Pengaturan Apotek (v46)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function populateSettingsForm() {
  document.getElementById('set-store-name').value = state.settings.storeName || '';
  const cityEl = document.getElementById('set-store-city');
  if (cityEl) cityEl.value = state.settings.storeCity || extractCityFromAddress(state.settings.storeAddress || '') || '';
  document.getElementById('set-store-address').value = state.settings.storeAddress || '';
  document.getElementById('set-apoteker-name').value = state.settings.apotekerName || '';
  document.getElementById('set-sia-number').value = state.settings.siaNumber || '';
  document.getElementById('set-sipa-number').value = state.settings.sipaNumber || '';
  const bdirEl = document.getElementById('set-backup-dir');
  if (bdirEl) bdirEl.value = state.settings.backupDir || 'C:\\aplikasi apotek\\backups';
  document.getElementById('set-receipt-footer').value = state.settings.receiptFooter || '';
  const rpsEl = document.getElementById('set-receipt-paper-size');
  if (rpsEl) rpsEl.value = state.settings.receiptPaperSize || '80mm';
  document.getElementById('set-lock-enabled').checked = Boolean(state.settings.lockEnabled);
  document.getElementById('set-lock-password').value = '';
  const cPinEl = document.getElementById('set-cashier-pin');
  if (cPinEl) cPinEl.value = '';
  const allowedSet = getCashierAllowedViewSet();
  CASHIER_CUSTOMIZABLE_VIEWS.forEach(v => {
    const cb = document.getElementById('set-cashier-allow-' + v);
    if (cb) cb.checked = allowedSet.has(v);
  });
  if (typeof window.renderTtkStaffRows === 'function') {
    window.renderTtkStaffRows();
  }
  const ttkEl = document.getElementById('set-ttk-staff');
  if (ttkEl) ttkEl.value = Array.isArray(state.settings.ttkStaff) ? state.settings.ttkStaff.join('\n') : (state.settings.ttkStaff || '');
  const reqShEl = document.getElementById('set-require-shift');
  if (reqShEl) reqShEl.checked = Boolean(state.settings.requireOpenShift);
  const remRcvEl = document.getElementById('set-remote-receiving-enabled');
  if (remRcvEl) remRcvEl.checked = Boolean(state.settings.remoteReceivingEnabled);
  const gemKeyEl = document.getElementById('set-gemini-api-key');
  if (gemKeyEl) gemKeyEl.value = String(state.settings.geminiApiKey || '');
  const bRemEl = document.getElementById('set-backup-reminder-days');
  if (bRemEl) bRemEl.value = String(state.settings.backupReminderDays ?? 7);
  const abEnEl = document.getElementById('set-auto-backup-enabled');
  const abKeepEl = document.getElementById('set-auto-backup-keep');
  if (abEnEl && typeof state.settings.autoBackupEnabled === 'boolean') abEnEl.checked = state.settings.autoBackupEnabled;
  if (abKeepEl && state.settings.autoBackupKeep !== undefined) abKeepEl.value = String(state.settings.autoBackupKeep);
  syncAutoBackupFormFromBackend();
  populateServiceStaffDropdown();
  checkBackupReminderBanner();
  renderSettingsReceiptPreview();
}

function renderSettingsReceiptPreview() {
  const box = document.getElementById('settings-receipt-preview-box');
  if (!box) return;
  const _esc = (typeof escapeHtml === 'function')
    ? escapeHtml
    : (s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'));
  const storeName = (document.getElementById('set-store-name')?.value || state?.settings?.storeName || 'POS Apotek Kasirku').trim();
  const storeCity = (document.getElementById('set-store-city')?.value || state?.settings?.storeCity || '').trim();
  const storeAddr = (document.getElementById('set-store-address')?.value || state?.settings?.storeAddress || '').trim();
  const apoteker = (document.getElementById('set-apoteker-name')?.value || state?.settings?.apotekerName || 'apt. Budi Santoso, S.Farm').trim();
  const sia = (document.getElementById('set-sia-number')?.value || state?.settings?.siaNumber || '').trim();
  const sipa = (document.getElementById('set-sipa-number')?.value || state?.settings?.sipaNumber || '').trim();
  const footerTxt = (document.getElementById('set-receipt-footer')?.value || state?.settings?.receiptFooter || '').trim();
  const paperSize = (document.getElementById('set-receipt-paper-size')?.value || state?.settings?.receiptPaperSize || '80mm').trim();
  const customLogo = (state?.settings?.customLogo && String(state.settings.customLogo).startsWith('data:image/'))
    ? state.settings.customLogo
    : '';

  const addrLine = (storeAddr && storeCity && !storeAddr.toLowerCase().includes(storeCity.toLowerCase()))
    ? `${storeAddr}, ${storeCity}`
    : (storeAddr || storeCity);
  const legalParts = [];
  if (sia && sia !== '-') legalParts.push(`SIA: ${sia}`);
  if (sipa && sipa !== '-') legalParts.push(`SIPA: ${sipa}`);
  const legalLine = legalParts.join(' • ');

  const badgeEl = document.getElementById('settings-receipt-paper-badge');
  const paperLabelMap = { '58mm': 'Thermal 58 mm', '80mm': 'Thermal 80 mm', 'standard': 'Standar A4' };
  if (badgeEl) badgeEl.textContent = paperLabelMap[paperSize] || 'Thermal 80 mm';

  box.classList.remove('max-w-[230px]', 'max-w-[300px]', 'max-w-full');
  if (paperSize === '58mm') {
    box.classList.add('max-w-[230px]');
  } else if (paperSize === 'standard') {
    box.classList.add('max-w-full');
  } else {
    box.classList.add('max-w-[300px]');
  }

  const todayDisp = (typeof formatDateDDMMYYYY === 'function' && typeof getTodayISO === 'function')
    ? formatDateDDMMYYYY(getTodayISO())
    : '27/12/2026';
  const logoHtml = customLogo
    ? `<img src="${_esc(customLogo)}" alt="Logo" class="w-9 h-9 object-contain mx-auto mb-1 rounded-lg" />`
    : '';

  box.innerHTML = `
    <div class="text-center border-b border-dashed border-slate-300 dark:border-slate-700 pb-2">
      ${logoHtml}
      <p class="text-xs font-extrabold uppercase tracking-tight">${_esc(storeName || 'POS Apotek Kasirku')}</p>
      ${addrLine ? `<p class="text-[10px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">${_esc(addrLine)}</p>` : ''}
      ${legalLine ? `<p class="text-[9.5px] text-slate-500 dark:text-slate-400 mt-0.5">${_esc(legalLine)}</p>` : ''}
    </div>
    <div class="space-y-0.5 text-[10px] text-slate-600 dark:text-slate-300 border-b border-dashed border-slate-300 dark:border-slate-700 pb-1.5">
      <div class="flex justify-between gap-2"><span>No. Struk:</span><span class="font-mono font-semibold text-slate-800 dark:text-slate-100">TRX-CONTOH-001</span></div>
      <div class="flex justify-between gap-2"><span>Tanggal:</span><span class="tabular-nums">${_esc(todayDisp)} 09:30</span></div>
      <div class="flex justify-between gap-2"><span>Pelanggan:</span><span>Umum</span></div>
      <div class="flex justify-between gap-2"><span>Petugas:</span><span class="truncate">${_esc(apoteker || 'Admin')}</span></div>
    </div>
    <div class="space-y-1.5 text-[10.5px] border-b border-dashed border-slate-300 dark:border-slate-700 pb-1.5">
      <div class="flex justify-between gap-2">
        <div>
          <p class="font-semibold text-slate-800 dark:text-slate-100">Paracetamol 500mg Strip</p>
          <p class="text-[9.5px] text-slate-500 tabular-nums">2 x Rp 8.000</p>
        </div>
        <span class="font-semibold tabular-nums whitespace-nowrap">Rp 16.000</span>
      </div>
      <div class="flex justify-between gap-2">
        <div>
          <p class="font-semibold text-slate-800 dark:text-slate-100">Vitamin C 500mg</p>
          <p class="text-[9.5px] text-slate-500 tabular-nums">1 x Rp 14.000</p>
        </div>
        <span class="font-semibold tabular-nums whitespace-nowrap">Rp 14.000</span>
      </div>
    </div>
    <div class="space-y-0.5 text-[10.5px]">
      <div class="flex justify-between text-slate-600 dark:text-slate-300"><span>Subtotal</span><span class="tabular-nums">Rp 30.000</span></div>
      <div class="flex justify-between font-extrabold text-xs text-slate-900 dark:text-white pt-0.5"><span>Total</span><span class="tabular-nums">Rp 30.000</span></div>
      <div class="flex justify-between text-slate-600 dark:text-slate-300"><span>Bayar (Tunai)</span><span class="tabular-nums">Rp 50.000</span></div>
      <div class="flex justify-between text-slate-600 dark:text-slate-300"><span>Kembali</span><span class="tabular-nums">Rp 20.000</span></div>
    </div>
    <p class="text-center text-[10px] text-slate-500 dark:text-slate-400 pt-1.5 border-t border-dashed border-slate-300 dark:border-slate-700 leading-snug">${_esc(footerTxt || 'Terima kasih atas kunjungan Anda. Semoga lekas sembuh.')}</p>
  `;
}
window.renderSettingsReceiptPreview = renderSettingsReceiptPreview;

