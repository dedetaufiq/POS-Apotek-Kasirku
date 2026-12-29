/**
 * =========================================================================
 * POS APOTEK KASIRKU — MODUL LOGIKA INTI APLIKASI (app.js)
 * Diekstrak dari Index.html untuk mempercepat parsing awal & pemeliharaan
 * =========================================================================
 * DAFTAR BAGIAN UTAMA:
 *   - Baris    21: POS APOTEK KASIRKU — ICON HELPERS, STATE & STORAGE
 *   - Baris  1296: STOCK STATUS & HELPERS
 *   - Baris  1469: DASHBOARD RENDERER
 *   - Baris  3131: INVENTORY (OBAT & STOK)
 *   - Baris  6624: KARTU STOK
 *   - Baris  6630: BIAYA OPERASIONAL APOTEK
 *   - Baris  7391: STOCK OPNAME (SO)
 *   - Baris  9079: PARETO (ABC) & MIN / MAKS
 *   - Baris 13004: INITIALIZATION
 * =========================================================================
 */
/**
 * =========================================================================
 * POS APOTEK KASIRKU — ICON HELPERS, STATE & STORAGE
 * =========================================================================
 */
let pendingConfirmCallback = null;

// [v78] Modul Modal Konfirmasi Aksi & Form (v78) dipindahkan ke ui_confirm_modal.js

// [v78] Modul Utilitas Format Tanggal & Waktu ID (v78) dipindahkan ke date_format_utils.js

// [v78] Modul Data Default Aplikasi (v78) dipindahkan ke default_data.js

let state = loadState();
window.state = state;
let cart = [];
let spDraftItems = [];
let soDraftMap = {};
let stagedImportRows = [];
let activeView = 'dashboard';
let activeReportTab = 'so';
let activeRecapTab = 'sales';
let activeAnalysisTab = 'minmax';

const ANALYSIS_TAB_META = {
  minmax: {
    title: 'Perencanaan & Stok',
    panelId: 'analysis-panel-minmax'
  },
  consumption: {
    title: 'Analisis Perencanaan Obat (Metode Konsumsi)',
    panelId: 'analysis-panel-consumption'
  },
  deathstock: {
    title: 'Analisis Death Stock',
    panelId: 'analysis-panel-deathstock'
  }
};

// [v78] Modul Navigasi Tab Analisis (v78) dipindahkan ke analysis_tabs.js

// =====================================================================
// LABA RUGI (P&L) — PPh Final (default 0%) & Toggle Selisih Stock Opname
// =====================================================================
// [v78] Modul Pengaturan PPh Final & Opsi Laba Rugi (v78) dipindahkan ke pnl_settings.js

// [v78] Modul Kalkulasi & Render Laba Rugi (v78) dipindahkan ke pnl_calc_render.js

// [v78] Modul Ekspor Laba Rugi Excel & PDF (v78) dipindahkan ke pnl_export.js


// =====================================================================
// STARTUP SPLASH CONTROLLER & DB SYNC STATUS PILL
// =====================================================================
var _apotekSplashShownAt = (typeof Date !== 'undefined' && Date.now) ? Date.now() : 0;
var _apotekSplashHidden = false;
var _apotekSplashSafetyTimer = null;
var _dbSyncResetTimer = null;
var _sqliteHydratePromise = null;
var _sqliteHydratedDone = false;

window.__apotekLicenseCheckInFlight = false;
window.__apotekLicenseCheckDone = false;

// [v78] Modul Splash Screen & Status Sinkronisasi DB (v78) dipindahkan ke startup_splash.js

window.handleDbSyncPillClick = async function () {
  const st = window.ApotekSQLite && typeof window.ApotekSQLite.getStatus === 'function'
    ? window.ApotekSQLite.getStatus()
    : null;
  if (!st) {
    showToast('Jembatan SQLite tidak tersedia.', 'error');
    return;
  }
  if (st.syncing) {
    showToast('Sedang menyinkronkan database SQLite...', 'info');
    return;
  }
  if (st.online && !st.hasPending && !st.lastError) {
    const t = formatSyncTimeLabel(st.lastSyncAt);
    showToast('Database SQLite sudah tersinkron' + (t ? ' (' + t + ')' : '') + '.', 'info');
    return;
  }
  await window.retrySqliteSync();
};

window.retrySqliteSync = async function () {
  try {
    renderDbSyncStatusPill({ syncing: true, online: true });
    if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
      await window.ApotekSQLite.syncNow();
    }
    const st = window.ApotekSQLite?.getStatus?.();
    if (st && st.online && !st.hasPending && !st.lastError) {
      const el = document.getElementById('sqlite-conn-alert');
      if (el) el.classList.add('hidden');
      renderDbSyncStatusPill({ online: true, syncing: false, saved: true, lastSyncAt: st.lastSyncAt });
      showToast('Sinkronisasi SQLite kembali normal.');
    } else {
      renderDbSyncStatusPill({
        online: Boolean(st?.online),
        syncing: false,
        hasPending: Boolean(st?.hasPending),
        error: st?.lastError || 'Server SQLite belum merespons',
        lastSyncAt: st?.lastSyncAt || null
      });
      showToast('Server SQLite belum merespons.', 'error');
    }
  } catch (err) {
    renderDbSyncStatusPill({
      online: false,
      syncing: false,
      hasPending: true,
      error: err?.message || 'Gagal menghubungkan ke SQLite'
    });
    showToast('Gagal menghubungkan ke SQLite.', 'error');
  }
};

window.onApotekDbStatusChange = function (info) {
  const el = document.getElementById('sqlite-conn-alert');
  const msgEl = document.getElementById('sqlite-conn-alert-msg');
  if (el) {
    if (info && info.error) {
      if (msgEl) {
        msgEl.textContent = 'Perubahan belum tersimpan ke SQLite (' + info.error + '). Pastikan aplikasi server / .exe aktif.';
      }
      el.classList.remove('hidden');
    } else {
      el.classList.add('hidden');
    }
  }
  if (typeof renderDbSyncStatusPill === 'function') renderDbSyncStatusPill(info || {});
};

if (window.__LAST_APOTEK_DB_STATUS__) {
  window.onApotekDbStatusChange(window.__LAST_APOTEK_DB_STATUS__);
}
document.addEventListener('DOMContentLoaded', () => {
  if (window.__LAST_APOTEK_DB_STATUS__ && typeof window.onApotekDbStatusChange === 'function') {
    window.onApotekDbStatusChange(window.__LAST_APOTEK_DB_STATUS__);
  }
});

// [v78] Modul Normalisasi, Hidrasi SQLite & Cache State (v78) dipindahkan ke db_state_hydrate.js

// [v78] Modul Format Rupiah, Toast, SKU, Tema & Role Sesi (v78) dipindahkan ke core_ui_auth_utils.js

// [v77] Modul Layar Kunci, Lupa PIN & OTP Email (v77) dipindahkan ke auth_lock_otp.js

document.getElementById('unlock-form').addEventListener('submit', async function (e) {
  e.preventDefault();
  const inpEl = document.getElementById('unlock-password-input');
  const errEl = document.getElementById('unlock-error');
  const submitBtn = e.currentTarget ? e.currentTarget.querySelector('button[type="submit"]') : null;
  const entered = String(inpEl?.value || '').trim();
  if (!entered) {
    if (errEl) {
      errEl.textContent = 'Masukkan PIN / kata sandi terlebih dahulu.';
      errEl.classList.remove('hidden');
    }
    return;
  }

  if (submitBtn) submitBtn.disabled = true;
  let unlockedRole = '';
  try {
    const licStatus = typeof verifyLicenseStatus === 'function'
      ? await verifyLicenseStatus(2500)
      : { ok: true, activated: Boolean(isAppLicenseVerified) };

    if (licStatus && licStatus.ok && licStatus.activated) {
      if (licStatus.hwid) currentMachineHwid = licStatus.hwid;
      updateSettingsLicenseInfo(licStatus);
      applyLicenseGateState(true);
    } else if (licStatus && licStatus.ok && !licStatus.activated) {
      applyLicenseGateState(false);
      showToast('Lisensi belum aktif pada perangkat ini.', 'error');
      return;
    } else if (!isAppLicenseVerified) {
      applyLicenseGateState(false);
      showToast('Tidak dapat memverifikasi status lisensi.', 'error');
      return;
    }

    const authResp = await fetch('/api/session/role', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-User-Role': 'cashier' },
      body: JSON.stringify({ role: 'auto', pin: entered })
    });
    const authData = await authResp.json().catch(() => ({}));
    if (!authResp.ok || !authData.ok || (authData.role !== 'admin' && authData.role !== 'cashier')) {
      if (errEl) {
        errEl.textContent = authData.error || 'Kata sandi tidak sesuai.';
        errEl.classList.remove('hidden');
      }
      return;
    }
    unlockedRole = authData.role;
  } catch (_) {
    if (errEl) {
      errEl.textContent = 'Gagal memverifikasi PIN ke server lokal.';
      errEl.classList.remove('hidden');
    }
    return;
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }

  window.__apotekBackendSessionRole = unlockedRole;
  sessionStorage.setItem('apotek_session_unlocked', '1');
  sessionStorage.setItem('apotek_session_role', unlockedRole);
  document.getElementById('lock-screen').classList.add('hidden');
  if (errEl) {
    errEl.textContent = 'Kata sandi tidak sesuai.';
    errEl.classList.add('hidden');
  }
  if (inpEl) inpEl.value = '';
  requestAppFullscreen(true);
  populateServiceStaffDropdown();
  checkBackupReminderBanner();
  if (unlockedRole === 'cashier') {
    switchView('pos');
    showToast('Masuk sebagai Kasir.');
  } else {
    showToast('Masuk sebagai Admin.');
  }
});

const VIEW_TITLES = {
  dashboard: 'Dashboard',
  pos: 'Kasir (POS)',
  inventory: 'Obat & Stok',
  defekta: 'Defekta Obat',
  orders: 'Pesanan (SP)',
  suppliers: 'Daftar PBF',
  receiving: 'Penerimaan',
  'stock-card': 'Kartu Stok',
  'stock-opname': 'Stock Opname',
  mutasi: 'Mutasi Obat',
  customers: 'Data Pelanggan',
  recaps: 'Rekap dan Laporan Apotek',
  pareto: 'Perencanaan & Stok',
  'target-omset': 'Hitung Target Omset',
  import: 'Import Obat',
  reports: 'Rekap dan Laporan Apotek',
  analysis: 'Analisis',
  prescription: 'Resep & Racikan',
  returns: 'Retur Obat',
  shifts: 'Shift Pegawai',
  fefo: 'Batch & FEFO',
  categories: 'Harga Jual',
  expenses: 'Biaya Operasional',
  settings: 'Pengaturan'
};

let isAppLicenseVerified = false;

const NAV_VIEW_TO_GROUP = {
  prescription: 'pelayanan',
  returns: 'pelayanan',
  shifts: 'pelayanan',
  inventory: 'gudang',
  'stock-card': 'gudang',
  'stock-opname': 'gudang',
  mutasi: 'gudang',
  customers: 'pelayanan',
  fefo: 'gudang',
  categories: 'gudang',
  import: 'gudang',
  defekta: 'pembelian',
  orders: 'pembelian',
  receiving: 'pembelian',
  suppliers: 'pembelian',
  recaps: 'laporan',
  reports: 'laporan',
  analysis: 'laporan',
  pareto: 'laporan',
  'target-omset': 'laporan',
  expenses: 'laporan'
};

// [v77] Modul Navigasi Menu, Switch View & Render View (v77) dipindahkan ke nav_router.js

/**
 * =========================================================================
 * STOCK STATUS & HELPERS
 * =========================================================================
 */
// [v77] Modul Status Stok, Pembulatan Harga & Staf (v77) dipindahkan ke med_status_pricing.js

// [v77] Modul Markup Kategori, PPN & Riwayat Harga (v77) dipindahkan ke pricing_markup_history.js

/**
 * =========================================================================
 * DASHBOARD RENDERER
 * =========================================================================
 */
// [v77] Modul Ringkasan Retur Penjualan & Pembelian (v77) dipindahkan ke returns_summary_utils.js

// [v77] Modul Grid Ringkasan & Panel Retur Rekap (v77) dipindahkan ke recap_summary_panel.js

// [v77] Modul Utilitas Nominal & Tanggal Dashboard (v77) dipindahkan ke dashboard_metrics.js

let _dashKpiCache = null;
// [v77] Modul Render Utama Dashboard (v77) dipindahkan ke dashboard_render.js

/**
 * =========================================================================
 * POS (KASIR), DIRECT CART QTY EDIT & RECEIPT MODAL
 * =========================================================================
 */

// [v77] Modul Pencarian & Render Katalog Kasir POS (v77) dipindahkan ke pos_catalog.js



// [v77] Modul Normalisasi & Rekonsiliasi Batch Obat (v77) dipindahkan ke batch_normalize.js
window.reconcileMedicineBatchesToStock = reconcileMedicineBatchesToStock;

// [v76] Modul Sinkronisasi Batch & Pengurangan Stok FEFO (v76) dipindahkan ke batch_fefo_stock.js

// [v76] Modul Konversi Satuan & Format Detail Stok Obat (v76) dipindahkan ke med_unit_format.js
window.getMedFefoBadgeHtml = getMedFefoBadgeHtml;


// [v76] Modul Keranjang Kasir, Satuan & Quick Cash (v76) dipindahkan ke pos_cart_actions.js

// [v76] Modul Perhitungan & Render Keranjang Kasir (v76) dipindahkan ke pos_cart_render.js

// [v76] Modul Konfirmasi Pembayaran & Proses Checkout (v76) dipindahkan ke pos_checkout.js

// [v76] Modul Modal Struk Penjualan & Badge Hari Ini (v76) dipindahkan ke pos_receipt_modal.js

// [v76] Modul Riwayat & Detail Transaksi Penjualan Kasir (v76) dipindahkan ke pos_sales_history.js

let _posEditDraftItems = [];

// [v76] Modul Edit & Hapus Transaksi Penjualan Kasir (v76) dipindahkan ke pos_tx_edit.js

// [v76] Modul Cetak Struk Penjualan & Kartu Stok Obat (v76) dipindahkan ke pos_receipt_print.js

// [v76] Modul Tabel Inventaris, Modal & CRUD Master Obat (v76) dipindahkan ke inventory_crud.js

/**
 * =========================================================================
 * PEMESANAN OBAT (SP TANPA HARGA), .DOCX & PENERIMAAN OBAT
 * =========================================================================
 */
const SP_TYPE_CODES = {
  'SP Reguler': 'SPR',
  'SP Narkotika': 'SPN',
  'SP Psikotropika': 'SPP',
  'SP Prekursor': 'SPK',
  'SP OOT': 'SPO'
};

// [v75] Modul Penomoran SP, Reorder & Pilihan PBF (v75) dipindahkan ke sp_number_pbf.js

// [v39] Modul Supplier / PBF dipindahkan ke suppliers.js
// [v75] Modul Terbilang, Format & Cetak PDF Surat Pesanan (v75) dipindahkan ke sp_pdf_print.js

let importedRawSpreadsheetText = '';

// [v75] Modul Utilitas Template & Parser CSV Impor Obat (v75) dipindahkan ke import_csv_utils.js

// [v75] Modul Preview, Duplikasi & Tabel Staging Impor (v75) dipindahkan ke import_preview.js

// [v75] Modul Edit, Hapus & Simpan Komit Impor Obat (v75) dipindahkan ke import_commit.js

// [v75] Modul Daftar, Filter & Detail Surat Pesanan (v75) dipindahkan ke sp_list_view.js

let editSpDraftItems = [];

// [v75] Modul Modal Edit Item Surat Pesanan (v75) dipindahkan ke sp_edit_modal.js

let _spEditSaveInFlight = false;
bindFormWithConfirmation('edit-sp-form', 'Konfirmasi Simpan SP', () => 'Simpan perubahan data Surat Pesanan ini?', async function (e) {
  e.preventDefault();
  if (_spEditSaveInFlight) return;
  const spId = document.getElementById('edit-sp-id').value;
  const sp = (state.purchaseOrders || []).find(o => String(o.id) === String(spId));
  if (!sp) return;

  syncEditSpDraftQuantitiesFromInputs();
  if (!Array.isArray(editSpDraftItems) || !editSpDraftItems.length) {
    showToast('Surat Pesanan harus memiliki minimal 1 item obat.', 'error');
    return;
  }
  const targetSpType = sp.spType || document.getElementById('edit-sp-type').value || 'SP Reguler';
  if (targetSpType.toLowerCase().includes('narkotika') && editSpDraftItems.length > 1) {
    showToast(`Sesuai ketentuan regulasi, 1 lembar SP Narkotika hanya boleh berisi maksimal 1 jenis obat narkotika (saat ini ${editSpDraftItems.length} item).`, 'error');
    return;
  }
  if (isSpTypeRequiresActiveIngredient(targetSpType)) {
    const missingActive = editSpDraftItems.find(it => !String(it.activeIngredient || '').trim());
    if (missingActive) {
      renderEditSpItemsTable();
      showToast(`Untuk ${targetSpType}, kolom Zat Aktif & Kekuatan wajib diisi pada "${missingActive.name}".`, 'error');
      return;
    }
    const missingDosage = editSpDraftItems.find(it => !String(it.dosageForm || '').trim());
    if (missingDosage) {
      renderEditSpItemsTable();
      showToast(`Untuk ${targetSpType}, kolom Bentuk Sediaan wajib diisi pada "${missingDosage.name}".`, 'error');
      return;
    }
  }

  const chosenSup = (document.getElementById('edit-sp-supplier').value || '').trim();
  if (!chosenSup) {
    showToast('Pilih Distributor / PBF terlebih dahulu.', 'error');
    return;
  }
  let nextStatus = document.getElementById('edit-sp-status').value || 'Menunggu Kedatangan';
  if (nextStatus === 'Dibatalkan' && typeof hasReceivedItemsForSp === 'function' && hasReceivedItemsForSp(sp.id)) {
    showToast(`SP ${sp.id} tidak bisa dibatalkan karena sudah ada obat yang diterima. Hapus data penerimaannya terlebih dahulu.`, 'error');
    return;
  }

  _spEditSaveInFlight = true;
  try {
    const syncedDate = (typeof _syncSpDateFromDisplay === 'function' ? _syncSpDateFromDisplay('edit-sp-date') : (document.getElementById('edit-sp-date').value || '').trim()) || getTodayISO();
    const supObj = (state.suppliers || []).find(s => String(s?.name || '').trim().toLowerCase() === chosenSup.toLowerCase());
    sp.spType = targetSpType;
    sp.date = syncedDate;
    sp.supplierId = supObj?.id || sp.supplierId || '';
    sp.supplier = chosenSup;
    sp.notes = (document.getElementById('edit-sp-notes').value || '').trim();
    sp.items = editSpDraftItems.map(it => ({ ...it }));

    if (nextStatus !== 'Dibatalkan') {
      const allItemsDone = sp.items.length > 0 && sp.items.every(it => (Number(it.qtyOrdered) || 0) > 0 && (Number(it.qtyReceived) || 0) + 1e-6 >= (Number(it.qtyOrdered) || 0));
      const anyItemReceived = sp.items.some(it => (Number(it.qtyReceived) || 0) > 1e-6);
      if (allItemsDone) {
        nextStatus = 'Selesai Diterima';
      } else if (anyItemReceived) {
        nextStatus = 'Diterima Sebagian';
      } else if (nextStatus === 'Diterima Sebagian' || nextStatus === 'Selesai Diterima') {
        nextStatus = 'Menunggu Kedatangan';
      }
    }
    sp.status = nextStatus;

    if (String(rcvActiveContextKey || '') === String(sp.id)) {
      rcvActiveContextKey = null;
      rcvActiveRows = [];
    }

    closeEditSpModal();
    refreshAllViews();
    try { await saveState(); } catch (_) {}
    if (typeof updateNotifBadge === 'function') updateNotifBadge(true);
    if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
    if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
    showToast(`SP ${spId} diperbarui.`);
  } finally {
    _spEditSaveInFlight = false;
  }
});

// [v75] Modul Validasi & Hapus Surat Pesanan (v75) dipindahkan ke sp_delete_guard.js

// [v75] Modul Draft Item & Input Surat Pesanan Baru (v75) dipindahkan ke sp_draft_table.js

// [v75] Modul Simpan SP & Navigasi ke Penerimaan (v75) dipindahkan ke sp_save_jump.js

// [v74] Modul Item Manual & Konversi Satuan Penerimaan (v74) dipindahkan ke receiving_manual.js

// [v74] Modul Input, Ringkasan & Tabel Item Penerimaan (v74) dipindahkan ke receiving_rows.js

// [v74] Modul Jatuh Tempo & Pembayaran Penerimaan (v74) dipindahkan ke receiving_due.js

// [v74] Modul Proses Simpan Penerimaan dari SP (v74) dipindahkan ke receiving_process.js

/**
 * =========================================================================
 * KARTU STOK
 * =========================================================================
 */

/**
 * =========================================================================
 * BIAYA OPERASIONAL APOTEK
 * =========================================================================
 */
// [v74] Modul CRUD & Filter Pengeluaran Operasional (v74) dipindahkan ke expenses_crud.js

// [v40] Modul Biaya / Pengeluaran dipindahkan ke expenses.js
// [v74] Modul Log & Format Mutasi Kartu Stok (v74) dipindahkan ke stock_card_format.js
window.formatDetailedStockCardTxType = formatDetailedStockCardTxType;

// [v74] Modul Filter & Kalkulasi Saldo Kartu Stok (v74) dipindahkan ke stock_card_calc.js
window.getEffectiveMedicineStock = getEffectiveMedicineStock;

// [v41] Modul Kartu Stok dipindahkan ke stock_card.js
// [v74] Modul Toolbar, Tanggal & Status Sesi Stock Opname (v74) dipindahkan ke so_session_ui.js

// [v74] Modul Inisialisasi & Mulai Sesi Stock Opname (v74) dipindahkan ke so_session_start.js

// [v73] Modul Snapshot & Pager Stock Opname (v73) dipindahkan ke so_snapshot_utils.js

// [v73] Modul Aksi Baris & Input Stock Opname (v73) dipindahkan ke so_row_actions.js

// [v73] Modul Finalisasi, Batal & Cetak Kertas Kerja SO (v73) dipindahkan ke so_session_actions.js

// [v73] Modul Berita Acara & Riwayat Stock Opname (v73) dipindahkan ke so_berita_acara.js

/**
 * =========================================================================
 * REKAP PER TANGGAL (PENJUALAN, PENERIMAAN, SO) + RINCIAN, EDIT & HAPUS
 * =========================================================================
 */
// [v74] Modul Navigasi Tab Rekapitulasi (v74) dipindahkan ke recap_tab.js


/**
 * =========================================================================
 * UNIVERSAL dd/mm/yyyy DATE INPUT & FILTER CONTROLLER (ALL MENUS)
 * =========================================================================
 */
// [v73] Modul Utilitas Date Picker DD/MM/YYYY Universal (v73) dipindahkan ke date_ddmm_utils.js

// [v73] Modul Filter Tanggal & Validasi Rentang Rekap (v73) dipindahkan ke recap_date_filter.js

// [v73] Modul Modal Detail Rekapitulasi (v73) dipindahkan ke recap_detail_modal.js

// [v73] Modul Edit & Hapus Transaksi Penjualan (v73) dipindahkan ke sales_edit_modal.js

// [v73] Modul Edit & Hapus Penerimaan Barang (v73) dipindahkan ke receiving_edit_modal.js

// [v72] Modul Rekapitulasi Penjualan & Hapus SO (v72) dipindahkan ke recaps_view.js

/**
 * =========================================================================
 * PARETO (ABC) & MIN / MAKS
 * =========================================================================
 */
// [v72] Modul Rekapitulasi & Edit Resep (v72) dipindahkan ke prescription_recap.js

// [v72] Modul Parameter Global Min-Max & SP Aktif (v72) dipindahkan ke minmax_params.js

// [v72] Modul Analisis Konsumsi & Order SP (v72) dipindahkan ke consumption_analysis.js

// [v72] Modul Analisis Stok Mati / Death Stock (v72) dipindahkan ke death_stock.js

// [v72] Modul Rumus & Preview Min-Max Obat (v72) dipindahkan ke minmax_formula.js

// [v72] Modul Kalkulasi & Filter Pareto (v72) dipindahkan ke pareto_calc.js
// [v72] Modul Render Pareto & Min-Max (v72) dipindahkan ke pareto_render.js

/**
 * =========================================================================
 * LAPORAN (HASIL SO, SISA STOK, OMSET HARIAN, BULANAN, TAHUNAN)
 * =========================================================================
 */
    function dedupeReportRows(rows, keyFn) {
  if (!Array.isArray(rows) || rows.length <= 1) return Array.isArray(rows) ? rows.slice() : [];
  const seen = new Set();
  const out = [];
  for (const r of rows) {
    if (!r || typeof r !== 'object') continue;
    const k = typeof keyFn === 'function' ? String(keyFn(r)) : JSON.stringify(r);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(r);
  }
  return out;
}

// [v72] Modul Render Laporan Aktif (v72) dipindahkan ke reports_active.js

// [v72] Modul Helper Ekspor Excel & Blob (v72) dipindahkan ke export_helpers.js
window.saveExportBlob = saveExportBlob;

const EXCEL_HTML_STYLE = '<style>table{border-collapse:collapse;font-family:Arial,sans-serif;font-size:10pt;}th,td{border:1px solid #cbd5e1;padding:5px 7px;vertical-align:middle;}th{background:#0f766e;color:#ffffff;font-weight:bold;text-align:center;}.text-left{text-align:left;}.text-center{text-align:center;}.text-right{text-align:right;}</style>';

// [v71] Modul Ekspor Laporan Excel dipindahkan ke report_export_excel.js

// [v73] Modul Render Utama Aplikasi (v73) dipindahkan ke app_render_core.js

var _apotekBusyCount = 0;
var _apotekBusyTimer = null;

// [v71] Modul Indikator Busy dipindahkan ke ui_busy.js

(function installAutoFetchBusyIndicator() {
  if (typeof window === 'undefined' || typeof window.fetch !== 'function' || window.__apotekFetchBusyInstalled) {
    return;
  }
  window.__apotekFetchBusyInstalled = true;
  var origFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var urlStr = '';
    if (typeof input === 'string') urlStr = input;
    else if (input && input.url) urlStr = input.url;
    var isBackgroundSync = urlStr.indexOf('/api/license/status') !== -1 ||
      urlStr.indexOf('/api/license/verify-online') !== -1 ||
      urlStr.indexOf('/api/state') !== -1 ||
      urlStr.indexOf('/api/delta') !== -1;
    var splashEl = document.getElementById('apotek-startup-splash');
    var splashActive = Boolean(splashEl && !splashEl.classList.contains('is-hiding') && !splashEl.classList.contains('hidden') && splashEl.style.display !== 'none');
    var shouldShow = urlStr.indexOf('/api/') !== -1 && !isBackgroundSync && !splashActive;
    var msg = 'Sedang memproses data...';
    var sub = 'Mohon tunggu sebentar, jangan tutup aplikasi.';
    if (urlStr.indexOf('/api/license/activate') !== -1) {
      msg = 'Memverifikasi kode lisensi...';
      sub = 'Menghubungkan ke server aktivasi perangkat';
    } else if (urlStr.indexOf('/archive/') !== -1) {
      msg = 'Sedang memproses arsip database...';
      sub = 'Mengelola arsip transaksi secara aman';
    } else if (urlStr.indexOf('/backup') !== -1) {
      msg = 'Sedang memproses backup database...';
      sub = 'Menyiapkan salinan file database SQLite (.db)';
    } else if (urlStr.indexOf('/vacuum') !== -1) {
      msg = 'Sedang mengompresi database...';
      sub = 'Merapikan ukuran file SQLite agar tetap cepat';
    } else if (urlStr.indexOf('/restore') !== -1) {
      msg = 'Sedang memulihkan database...';
      sub = 'Memverifikasi integritas file cadangan';
    }
    var showTimer = null;
    var shownNow = false;
    if (shouldShow) {
      showTimer = setTimeout(function () {
        shownNow = true;
        startBusy(msg, sub);
      }, 180);
    }
    return origFetch(input, init).finally(function () {
      if (showTimer) {
        clearTimeout(showTimer);
        showTimer = null;
      }
      if (shownNow) stopBusy();
    });
  };
})();

// [v71] Modul Ekspor Laporan PDF dipindahkan ke report_export_pdf.js

/**
 * =========================================================================
 * RESEP & RACIKAN, RETUR OBAT (EDIT & HAPUS PER ITEM), FEFO, GOLONGAN & SETTINGS
 * =========================================================================
 */
let rxDraftItems = [];

// [v36] Modul Resep & Racikan dipindahkan ke prescription.js

// [v71] Modul Utilitas Sortir dipindahkan ke utils_sort.js

// [v70] Modul Satuan Retur dipindahkan ke returns_units.js

// [v70] Modul Referensi Retur dipindahkan ke returns_ref.js

// [v70] Modul Kalkulasi Retur dipindahkan ke returns_calc.js

// [v70] Modul Aksi Retur dipindahkan ke returns_actions.js

// [v38] Modul Retur Obat dipindahkan ke returns.js
// [v69] Modul Perhitungan Saldo Batch ED dipindahkan ke batch_ed_utils.js

// [v36] Modul Batch & FEFO dipindahkan ke fefo.js

// [v42] Modul Form Golongan / Kategori dipindahkan ke categories.js
let priceHistoryPage = 1;

// [v69] Modul Aturan & Simulasi Harga Jual dipindahkan ke pricing_rules.js

// [v69] Modul Tabel & Filter Riwayat Harga dipindahkan ke price_history_table.js

// [v69] Modul Ekspor Riwayat Harga dipindahkan ke price_history_export.js

// [v44] Modul Tabel Golongan / Kategori dipindahkan ke categories_table.js
// [v45] Modul Aksi Hapus Golongan / Kategori dipindahkan ke categories_actions.js
// [v46] Modul Form Pengaturan dipindahkan ke settings_form.js
// [v47] Modul Upload Logo Apotek dipindahkan ke settings_logo.js
// [v48] Modul Aksi Hapus Logo Apotek dipindahkan ke settings_logo_actions.js
// [v49] Modul Sinkronisasi Form Auto-Backup dipindahkan ke settings_backup.js
// [v50] Modul Aksi Jalankan Auto-Backup dipindahkan ke settings_backup_actions.js
// [v51] Modul Buka Folder Auto-Backup dipindahkan ke settings_backup_folder.js
// [v52] Modul Simpan Pengaturan Auto-Backup dipindahkan ke settings_backup_save.js
// [v53] Modul Ekspor Backup Database dipindahkan ke settings_backup_export.js
// [v54] Modul Restore Backup Database dipindahkan ke settings_backup_restore.js
// [v55] Modul Utilitas Format dipindahkan ke utils_format.js
// [v56] Modul Kompresi / Compact Database SQLite dipindahkan ke settings_db_compact.js
// [v57] Modul Reset ke Data Demo dipindahkan ke settings_db_reset.js
// [v58] Modul Sinkronisasi HWID Lisensi dipindahkan ke settings_license.js
// [v59] Modul Salin HWID Mesin dipindahkan ke settings_license_hwid.js





// [v60] Generator QR Code dipindahkan ke qr_generator.js

// [v61] Modul Informasi Status Lisensi dipindahkan ke settings_license_info.js

// [v62] Modul Status Gerbang Aktivasi Lisensi dipindahkan ke settings_license_gate.js


// [v63] Modul Fallback HWID Klien dipindahkan ke settings_license_fallback.js

// [v64] Modul Fallback HWID Browser dipindahkan ke settings_license_browser_hwid.js

// [v65] Modul Verifikasi Status Lisensi dipindahkan ke settings_license_verify.js

let currentMachineHwid = '';  // [v127] dipindah dari settings_db_reset.js agar tidak TDZ
const LIC_PRECHECK_KEY = 'kasirku_lic_verified_v1';
const LIC_CACHED_HWID_KEY = 'kasirku_cached_hwid_v1';
// [v159] HWID resmi hanya diambil langsung dari backend Python (/api/license/status) — tidak memakai cache browser.

// [v66] Modul Pemeriksaan Lisensi Saat Muat dipindahkan ke settings_license_onload.js



let _onlineLicenseTimer = null;
let _onlineLicenseListenerBound = false;

// [v67] Modul Verifikasi Lisensi Online dipindahkan ke settings_license_online.js

// [v68] Modul Watchdog Lisensi Online dipindahkan ke settings_license_watchdog.js

// [v79] Modul Form Aktivasi Lisensi & Listener dipindahkan ke settings_license_form.js

let _activeNotifTab = 'stock';
let _notifBucketsCache = { stock: [], ed: [], due: [], ar: [], price: [] };
let _notifLastBuildAt = 0;
const _NOTIF_DISMISSED_KEY = 'apotek_notif_dismissed_v1';

// [v68] Modul Utilitas Notifikasi dipindahkan ke notif_utils.js

// [v68] Modul Pengumpul Bucket Notifikasi dipindahkan ke notif_buckets.js

// [v68] Modul Panel & Badge Notifikasi dipindahkan ke notif_panel.js

document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') {
    const modal = document.getElementById('notif-modal');
    if (modal && !modal.classList.contains('hidden')) toggleNotifPanel(false);
  }
});
document.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => updateNotifBadge(true), 600);
});

/* Tutup sidebar otomatis saat klik di mana saja di luar sidebar */
document.addEventListener('click', function (ev) {
  const sidebar = document.getElementById('sidebar');
  if (!sidebar || sidebar.classList.contains('-translate-x-full')) return;
  const hBtn = document.getElementById('hamburger-menu-btn');
  if (sidebar.contains(ev.target)) return;
  if (hBtn && hBtn.contains(ev.target)) return;
  if (typeof toggleMobileSidebar === 'function') {
    toggleMobileSidebar(false);
  }
});
