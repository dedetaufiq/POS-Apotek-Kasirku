// =========================================================================
// default_data.js — Modul Data Default Aplikasi (v78)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function createDefaultCategoryTemplates() {
  return [
    { id: 'cat-tpl-bebas', name: 'Obat Bebas', markup: 20, markupPct: 20 },
    { id: 'cat-tpl-bebas-terbatas', name: 'Obat Bebas Terbatas', markup: 25, markupPct: 25 },
    { id: 'cat-tpl-keras', name: 'Obat Keras', markup: 30, markupPct: 30 },
    { id: 'cat-tpl-antibiotik', name: 'Antibiotik', markup: 30, markupPct: 30 },
    { id: 'cat-tpl-vitamin', name: 'Vitamin & Suplemen', markup: 25, markupPct: 25 },
    { id: 'cat-tpl-alkes', name: 'Alat Kesehatan (Alkes)', markup: 25, markupPct: 25 }
  ];
}

function createDefaultSettingsTemplate() {
  return {
    storeName: 'POS Apotek Kasirku',
    storeCity: 'Bandung',
    storeAddress: 'Jl. Kesehatan No. 24, Bandung • Telp/WA: 0812-3456-7890',
    apotekerName: 'apt. Budi Santoso, S.Farm',
    siaNumber: '442/012/SIA/2025',
    sipaNumber: '19950214/SIPA/2024',
    receiptFooter: 'Terima kasih atas kunjungan Anda. Barang yang sudah dibeli tidak dapat ditukar/dikembalikan. Semoga lekas sembuh.',
    receiptPaperSize: '80mm',
    customLogo: '',
    lockEnabled: true,
    lockPassword: 'admin',
    pinHint: '',
    ppnPct: 11,
    pphFinalPct: 0,
    pnlIncludeSoVariance: false,
    requireOpenShift: false,
    cashierPin: '1234',
    cashierAllowedViews: [],
    ttkStaff: ['apt. Budi Santoso, S.Farm'],
    ttkStaffEntries: [
      { name: 'apt. Budi Santoso, S.Farm', note: 'Apoteker Penanggung Jawab' }
    ],
    hiddenMenus: null,
    customShortcuts: null,
    remoteReceivingEnabled: false,
    geminiApiKey: '',
    priceRoundingStep: '500',
    priceRoundingMode: 'ceil',
    minMaxLeadTimeDays: 3,
    minMaxSafetyDays: 2,
    minMaxCycleDays: 14,
    minMaxAvgDays: 30,
    lastBackupAt: '',
    backupReminderDays: 7
  };
}

window.createDefaultCategoryTemplates = createDefaultCategoryTemplates;
window.createDefaultSettingsTemplate = createDefaultSettingsTemplate;

function createDefaultData() {
  return {
    theme: 'light',
    settings: createDefaultSettingsTemplate(),
    liveSoSession: null,
    priceHistory: [],
    expenses: [],
    stockDestructions: [],
    suppliers: [],
    categories: createDefaultCategoryTemplates(),
    medicines: [],
    transactions: [],
    stockOpnames: [],
    purchaseOrders: [],
    receivings: [],
    stockMovements: [],
    returns: []
  };
}
