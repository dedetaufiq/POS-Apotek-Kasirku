/**
 * demo_bridge.js — Adapter Mode Demo Online (GitHub Pages) untuk POS Apotek Kasirku v10.200
 * Menggantikan backend Python/SQLite dengan penyimpanan browser (localStorage),
 * otomatis mengisi data contoh apotek, melewati gerbang lisensi desktop,
 * serta menyediakan tombol Reset Data Demo.
 */
(function () {
  const TARGET_KEY = 'pos_apotek_kasirku_v25';
  const DEMO_SEEDED_FLAG = 'pos_apotek_kasirku_demo_seeded_v10_200';
  const origFetch = window.fetch ? window.fetch.bind(window) : null;

  function isoDateOffset(daysOffset) {
    const d = new Date();
    d.setDate(d.getDate() + (Number(daysOffset) || 0));
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function createDemoSeedState() {
    const today = isoDateOffset(0);
    const yesterday = isoDateOffset(-1);
    const threeDaysAgo = isoDateOffset(-3);
    const sevenDaysAgo = isoDateOffset(-7);
    const dueIn14Days = isoDateOffset(14);
    const edNear1 = isoDateOffset(25);
    const edNear2 = isoDateOffset(45);
    const edSafe1 = isoDateOffset(365);
    const edSafe2 = isoDateOffset(540);
    const edSafe3 = isoDateOffset(720);

    const categories = [
      { id: 'cat-1', name: 'Obat Bebas', markupPct: 20 },
      { id: 'cat-2', name: 'Obat Bebas Terbatas', markupPct: 25 },
      { id: 'cat-3', name: 'Obat Keras', markupPct: 30 },
      { id: 'cat-4', name: 'Antibiotik', markupPct: 30 },
      { id: 'cat-5', name: 'Vitamin & Suplemen', markupPct: 25 },
      { id: 'cat-6', name: 'Alkes & BMHP', markupPct: 25 },
      { id: 'cat-7', name: 'OOT & Prekursor', markupPct: 30 }
    ];

    const suppliers = [
      { id: 'sup-1', name: 'PT Bina San Prima', phone: '(0265) 331-890', address: 'Jl. Perintis Kemerdekaan No. 45, Tasikmalaya', notes: 'PBF Reguler & Ethical' },
      { id: 'sup-2', name: 'PT Anugrah Argon Medica', phone: '(0265) 322-411', address: 'Jl. RE Martadinata No. 112, Tasikmalaya', notes: 'PBF Prinsipal & Cold Chain' },
      { id: 'sup-3', name: 'PT Kimia Farma Trading & Distribution', phone: '(022) 420-3355', address: 'Jl. Pajajaran No. 34, Bandung', notes: 'PBF Reguler, OOT & Prekursor' },
      { id: 'sup-4', name: 'PT Enseval Putera Megatrading', phone: '(0265) 311-778', address: 'Jl. Ir. H. Juanda No. 88, Tasikmalaya', notes: 'PBF Obat & Alat Kesehatan' }
    ];

    const medicines = [
      {
        id: 'med-001', sku: 'OBT-0001', barcode: '89910010001',
        name: 'Paracetamol 500 mg Tablet (Sanmol)', category: 'Obat Bebas',
        unit: 'Strip', purchaseUnit: 'Box', unitConversion: 25,
        stock: 68, minStock: 15, maxStock: 100,
        buyPrice: 3200, sellPrice: 4000, priceMode: 'auto',
        batch: 'BCH-2409A', expiryDate: edSafe2,
        batches: [{ batch: 'BCH-2409A', expiryDate: edSafe2, qty: 68 }]
      },
      {
        id: 'med-002', sku: 'OBT-0002', barcode: '89910010002',
        name: 'Amoxicillin 500 mg Kaplet', category: 'Antibiotik',
        unit: 'Strip', purchaseUnit: 'Box', unitConversion: 10,
        stock: 34, minStock: 10, maxStock: 60,
        buyPrice: 5400, sellPrice: 7500, priceMode: 'auto',
        batch: 'AMX-2501', expiryDate: edSafe1,
        batches: [{ batch: 'AMX-2501', expiryDate: edSafe1, qty: 34 }]
      },
      {
        id: 'med-003', sku: 'OBT-0003', barcode: '89910010003',
        name: 'Cefadroxil 500 mg Kapsul', category: 'Antibiotik',
        unit: 'Strip', purchaseUnit: 'Box', unitConversion: 10,
        stock: 8, minStock: 12, maxStock: 50,
        buyPrice: 9200, sellPrice: 12000, priceMode: 'auto',
        batch: 'CEF-2411', expiryDate: edSafe1,
        batches: [{ batch: 'CEF-2411', expiryDate: edSafe1, qty: 8 }]
      },
      {
        id: 'med-004', sku: 'OBT-0004', barcode: '89910010004',
        name: 'Amlodipine 5 mg Tablet', category: 'Obat Keras',
        unit: 'Strip', purchaseUnit: 'Box', unitConversion: 3,
        stock: 45, minStock: 10, maxStock: 60,
        buyPrice: 4500, sellPrice: 6000, priceMode: 'auto',
        batch: 'AML-2503', expiryDate: edSafe3,
        batches: [{ batch: 'AML-2503', expiryDate: edSafe3, qty: 45 }]
      },
      {
        id: 'med-005', sku: 'OBT-0005', barcode: '89910010005',
        name: 'Omeprazole 20 mg Kapsul', category: 'Obat Keras',
        unit: 'Strip', purchaseUnit: 'Box', unitConversion: 3,
        stock: 27, minStock: 10, maxStock: 50,
        buyPrice: 6100, sellPrice: 8000, priceMode: 'auto',
        batch: 'OMP-2412', expiryDate: edNear2,
        batches: [{ batch: 'OMP-2412', expiryDate: edNear2, qty: 27 }]
      },
      {
        id: 'med-006', sku: 'OBT-0006', barcode: '89910010006',
        name: 'Cetirizine 10 mg Tablet', category: 'Obat Bebas Terbatas',
        unit: 'Strip', purchaseUnit: 'Box', unitConversion: 10,
        stock: 52, minStock: 12, maxStock: 80,
        buyPrice: 3600, sellPrice: 4500, priceMode: 'auto',
        batch: 'CTZ-2502', expiryDate: edSafe2,
        batches: [{ batch: 'CTZ-2502', expiryDate: edSafe2, qty: 52 }]
      },
      {
        id: 'med-007', sku: 'OBT-0007', barcode: '89910010007',
        name: 'OBH Combi Batuk Berdahak 100 ml', category: 'Obat Bebas Terbatas',
        unit: 'Botol', purchaseUnit: 'Botol', unitConversion: 1,
        stock: 19, minStock: 6, maxStock: 30,
        buyPrice: 14800, sellPrice: 18500, priceMode: 'auto',
        batch: 'OBH-2408', expiryDate: edNear1,
        batches: [{ batch: 'OBH-2408', expiryDate: edNear1, qty: 19 }]
      },
      {
        id: 'med-008', sku: 'OBT-0008', barcode: '89910010008',
        name: 'Enervon-C Multivitamin Strip 4 Tablet', category: 'Vitamin & Suplemen',
        unit: 'Strip', purchaseUnit: 'Box', unitConversion: 25,
        stock: 74, minStock: 15, maxStock: 100,
        buyPrice: 4800, sellPrice: 6000, priceMode: 'auto',
        batch: 'ENV-2504', expiryDate: edSafe3,
        batches: [{ batch: 'ENV-2504', expiryDate: edSafe3, qty: 74 }]
      },
      {
        id: 'med-009', sku: 'OBT-0009', barcode: '89910010009',
        name: 'Asam Mefenamat 500 mg Kaplet', category: 'Obat Keras',
        unit: 'Strip', purchaseUnit: 'Box', unitConversion: 10,
        stock: 6, minStock: 10, maxStock: 50,
        buyPrice: 4200, sellPrice: 5500, priceMode: 'auto',
        batch: 'ASM-2501', expiryDate: edSafe1,
        batches: [{ batch: 'ASM-2501', expiryDate: edSafe1, qty: 6 }]
      },
      {
        id: 'med-010', sku: 'OBT-0010', barcode: '89910010010',
        name: 'Rhinos SR Kapsul (Pseudoephedrine)', category: 'OOT & Prekursor',
        unit: 'Strip', purchaseUnit: 'Box', unitConversion: 5,
        stock: 15, minStock: 5, maxStock: 25,
        buyPrice: 62000, sellPrice: 81000, priceMode: 'auto',
        batch: 'RHN-2502', expiryDate: edSafe2,
        batches: [{ batch: 'RHN-2502', expiryDate: edSafe2, qty: 15 }]
      },
      {
        id: 'med-011', sku: 'OBT-0011', barcode: '89910010011',
        name: 'Antasida Doen Tablet Kunyah', category: 'Obat Bebas',
        unit: 'Strip', purchaseUnit: 'Box', unitConversion: 10,
        stock: 42, minStock: 10, maxStock: 60,
        buyPrice: 2400, sellPrice: 3000, priceMode: 'auto',
        batch: 'ANT-2503', expiryDate: edSafe2,
        batches: [{ batch: 'ANT-2503', expiryDate: edSafe2, qty: 42 }]
      },
      {
        id: 'med-012', sku: 'OBT-0012', barcode: '89910010012',
        name: 'Strip Cek Gula Darah EasyTouch (25 Strip)', category: 'Alkes & BMHP',
        unit: 'Box', purchaseUnit: 'Box', unitConversion: 1,
        stock: 11, minStock: 4, maxStock: 20,
        buyPrice: 78000, sellPrice: 97500, priceMode: 'auto',
        batch: 'ETG-2501', expiryDate: edSafe1,
        batches: [{ batch: 'ETG-2501', expiryDate: edSafe1, qty: 11 }]
      }
    ];

    const transactions = [
      {
        id: 'TRX-' + today.replace(/-/g, '') + '-001',
        date: today,
        timestamp: today + 'T09:15:00.000Z',
        customer: 'Umum',
        staffName: 'apt. Dede Taufiq, S.Farm.',
        paymentMethod: 'Tunai',
        discount: 0,
        rxFee: 0,
        prescription: null,
        total: 26500,
        hppTotal: 21200,
        cashReceived: 30000,
        change: 3500,
        items: [
          { id: 'med-001', sku: 'OBT-0001', name: 'Paracetamol 500 mg Tablet (Sanmol)', unit: 'Strip', qty: 2, price: 4000, buyPrice: 3200, subtotal: 8000, batch: 'BCH-2409A', expiryDate: edSafe2 },
          { id: 'med-007', sku: 'OBT-0007', name: 'OBH Combi Batuk Berdahak 100 ml', unit: 'Botol', qty: 1, price: 18500, buyPrice: 14800, subtotal: 18500, batch: 'OBH-2408', expiryDate: edNear1 }
        ]
      },
      {
        id: 'TRX-' + today.replace(/-/g, '') + '-002',
        date: today,
        timestamp: today + 'T10:42:00.000Z',
        customer: 'Ny. Siti Aminah',
        staffName: 'Rina Marlina, A.Md.Farm.',
        paymentMethod: 'QRIS',
        discount: 0,
        rxFee: 5000,
        prescription: { rxNo: 'RSP-' + today.replace(/-/g, '') + '-01', doctorName: 'dr. Hendra Wijaya', patientName: 'Ny. Siti Aminah' },
        total: 28000,
        hppTotal: 17600,
        cashReceived: 28000,
        change: 0,
        items: [
          { id: 'med-002', sku: 'OBT-0002', name: 'Amoxicillin 500 mg Kaplet', unit: 'Strip', qty: 2, price: 7500, buyPrice: 5400, subtotal: 15000, signa: '3 x 1 sesudah makan', batch: 'AMX-2501', expiryDate: edSafe1 },
          { id: 'med-005', sku: 'OBT-0005', name: 'Omeprazole 20 mg Kapsul', unit: 'Strip', qty: 1, price: 8000, buyPrice: 6100, subtotal: 8000, signa: '2 x 1 sebelum makan', batch: 'OMP-2412', expiryDate: edNear2 }
        ]
      },
      {
        id: 'TRX-' + yesterday.replace(/-/g, '') + '-001',
        date: yesterday,
        timestamp: yesterday + 'T15:20:00.000Z',
        customer: 'Tn. Ahmad Fauzi',
        staffName: 'apt. Dede Taufiq, S.Farm.',
        paymentMethod: 'Tunai',
        discount: 0,
        rxFee: 0,
        prescription: null,
        total: 109500,
        hppTotal: 87600,
        cashReceived: 110000,
        change: 500,
        items: [
          { id: 'med-012', sku: 'OBT-0012', name: 'Strip Cek Gula Darah EasyTouch (25 Strip)', unit: 'Box', qty: 1, price: 97500, buyPrice: 78000, subtotal: 97500, batch: 'ETG-2501', expiryDate: edSafe1 },
          { id: 'med-008', sku: 'OBT-0008', name: 'Enervon-C Multivitamin Strip 4 Tablet', unit: 'Strip', qty: 2, price: 6000, buyPrice: 4800, subtotal: 12000, batch: 'ENV-2504', expiryDate: edSafe3 }
        ]
      },
      {
        id: 'TRX-' + threeDaysAgo.replace(/-/g, '') + '-001',
        date: threeDaysAgo,
        timestamp: threeDaysAgo + 'T11:05:00.000Z',
        customer: 'Umum',
        staffName: 'Rina Marlina, A.Md.Farm.',
        paymentMethod: 'Transfer Bank',
        discount: 0,
        rxFee: 0,
        prescription: null,
        total: 93000,
        hppTotal: 71000,
        cashReceived: 93000,
        change: 0,
        items: [
          { id: 'med-010', sku: 'OBT-0010', name: 'Rhinos SR Kapsul (Pseudoephedrine)', unit: 'Strip', qty: 1, price: 81000, buyPrice: 62000, subtotal: 81000, batch: 'RHN-2502', expiryDate: edSafe2 },
          { id: 'med-004', sku: 'OBT-0004', name: 'Amlodipine 5 mg Tablet', unit: 'Strip', qty: 2, price: 6000, buyPrice: 4500, subtotal: 12000, batch: 'AML-2503', expiryDate: edSafe3 }
        ]
      }
    ];

    const purchaseOrders = [
      {
        id: 'SP-REG-' + yesterday.replace(/-/g, '') + '-001',
        timestamp: yesterday + 'T08:30:00.000Z',
        spType: 'SP Reguler',
        date: yesterday,
        supplier: 'PT Bina San Prima',
        apotekerName: 'apt. Dede Taufiq, S.Farm.',
        siaNumber: '442/088/SIA-PGD/2026',
        sipaNumber: '19980311/SIPA-PGD/2026',
        notes: 'Pengadaan rutin stok mingguan',
        status: 'Menunggu Kedatangan',
        items: [
          { medicineId: 'med-003', sku: 'OBT-0003', name: 'Cefadroxil 500 mg Kapsul', unit: 'Box', sellUnit: 'Strip', unitConversion: 10, qtyOrdered: 4, qtyReceived: 0, defaultBuyPrice: 92000 },
          { medicineId: 'med-009', sku: 'OBT-0009', name: 'Asam Mefenamat 500 mg Kaplet', unit: 'Box', sellUnit: 'Strip', unitConversion: 10, qtyOrdered: 4, qtyReceived: 0, defaultBuyPrice: 42000 }
        ]
      },
      {
        id: 'SP-PRE-' + threeDaysAgo.replace(/-/g, '') + '-001',
        timestamp: threeDaysAgo + 'T09:10:00.000Z',
        spType: 'SP Prekursor',
        date: threeDaysAgo,
        supplier: 'PT Kimia Farma Trading & Distribution',
        apotekerName: 'apt. Dede Taufiq, S.Farm.',
        siaNumber: '442/088/SIA-PGD/2026',
        sipaNumber: '19980311/SIPA-PGD/2026',
        notes: 'SP Prekursor Farmasi',
        status: 'Selesai Diterima',
        items: [
          { medicineId: 'med-010', sku: 'OBT-0010', name: 'Rhinos SR Kapsul (Pseudoephedrine)', activeIngredient: 'Pseudoephedrine HCl 120 mg + Loratadine 5 mg', dosageForm: 'Kapsul Lepas Lambat', unit: 'Box', sellUnit: 'Strip', unitConversion: 5, qtyOrdered: 3, qtyReceived: 3, defaultBuyPrice: 310000 }
        ]
      }
    ];

    const receivings = [
      {
        id: 'RCV-' + sevenDaysAgo.replace(/-/g, '') + '-001',
        timestamp: sevenDaysAgo + 'T13:45:00.000Z',
        date: sevenDaysAgo,
        spId: '__MANUAL__',
        poId: '',
        spType: 'SP Reguler',
        invoiceNo: 'FAK-BSP-2026-8841',
        supplier: 'PT Bina San Prima',
        paymentStatus: 'Tempo',
        dueDate: dueIn14Days,
        totalQtyReceived: 75,
        totalPurchaseValue: 480000,
        items: [
          { medicineId: 'med-001', sku: 'OBT-0001', name: 'Paracetamol 500 mg Tablet (Sanmol)', unit: 'Strip', sourceUnit: 'Box', unitConversion: 25, qtyReceived: 75, sourceQty: 3, buyPrice: 3200, batch: 'BCH-2409A', expiryDate: edSafe2 }
        ]
      }
    ];

    const expenses = [
      { id: 'EXP-' + sevenDaysAgo.replace(/-/g, '') + '-001', date: sevenDaysAgo, category: 'Utilitas', title: 'Tagihan Listrik & Internet Apotek', amount: 425000, notes: 'Pembayaran rutin bulanan', createdAt: sevenDaysAgo + 'T10:00:00.000Z' },
      { id: 'EXP-' + threeDaysAgo.replace(/-/g, '') + '-002', date: threeDaysAgo, category: 'Perlengkapan', title: 'Kertas Thermal Struk 58mm & Etiket Obat', amount: 115000, notes: '10 roll kertas struk + plastik klip', createdAt: threeDaysAgo + 'T14:00:00.000Z' }
    ];

    const stockMovements = [
      { id: 'MOV-DEMO-01', date: sevenDaysAgo, timestamp: sevenDaysAgo + 'T13:45:00.000Z', medicineId: 'med-001', ref: 'FAK-BSP-2026-8841', type: 'IN', notes: 'Terima PT Bina San Prima', qtyIn: 75, qtyOut: 0, balanceAfter: 75, batch: 'BCH-2409A', expiryDate: edSafe2, supplier: 'PT Bina San Prima', staffName: 'apt. Dede Taufiq, S.Farm.' },
      { id: 'MOV-DEMO-02', date: today, timestamp: today + 'T09:15:00.000Z', medicineId: 'med-001', ref: 'TRX-' + today.replace(/-/g, '') + '-001', type: 'OUT', notes: 'Penjualan Kasir', qtyIn: 0, qtyOut: 2, balanceAfter: 68, batch: 'BCH-2409A', expiryDate: edSafe2, supplier: '', staffName: 'apt. Dede Taufiq, S.Farm.' },
      { id: 'MOV-DEMO-03', date: today, timestamp: today + 'T10:42:00.000Z', medicineId: 'med-002', ref: 'TRX-' + today.replace(/-/g, '') + '-002', type: 'OUT', notes: 'Penjualan Resep', qtyIn: 0, qtyOut: 2, balanceAfter: 34, batch: 'AMX-2501', expiryDate: edSafe1, supplier: '', staffName: 'Rina Marlina, A.Md.Farm.' }
    ];

    return {
      theme: 'light',
      settings: {
        storeName: 'Apotek Kasirku (Demo Online)',
        storeCity: 'Pangandaran',
        storeAddress: 'Jl. Raya Pangandaran No. 88, Kab. Pangandaran • Telp. (0265) 639-120',
        apotekerName: 'apt. Dede Taufiq, S.Farm.',
        siaNumber: '442/088/SIA-PGD/2026',
        sipaNumber: '19980311/SIPA-PGD/2026',
        receiptFooter: 'Terima kasih atas kunjungan Anda. Semoga lekas sembuh.',
        customLogo: '',
        lockEnabled: false,
        lockPassword: 'admin',
        pinHint: 'Mode Demo: PIN Admin = admin, PIN Kasir = 1234',
        ppnPct: 0,
        cashierPin: '1234',
        cashierAllowedViews: ['dashboard', 'inventory', 'fefo'],
        ttkStaff: ['apt. Dede Taufiq, S.Farm.', 'Rina Marlina, A.Md.Farm.'],
        priceRoundingStep: '500',
        priceRoundingMode: 'ceil',
        minMaxLeadTimeDays: 3,
        minMaxSafetyDays: 2,
        minMaxCycleDays: 14,
        lastBackupAt: today,
        backupReminderDays: 7
      },
      liveSoSession: null,
      priceHistory: [],
      expenses,
      suppliers,
      categories,
      medicines,
      transactions,
      stockOpnames: [],
      purchaseOrders,
      receivings,
      stockMovements,
      returns: []
    };
  }

  function ensureDemoSeeded(forceReset) {
    try {
      const existing = window.localStorage.getItem(TARGET_KEY);
      const alreadySeeded = window.localStorage.getItem(DEMO_SEEDED_FLAG) === '1';
      if (forceReset || !existing || !alreadySeeded) {
        const fresh = createDemoSeedState();
        window.localStorage.setItem(TARGET_KEY, JSON.stringify(fresh));
        window.localStorage.setItem(DEMO_SEEDED_FLAG, '1');
        return fresh;
      }
      return JSON.parse(existing);
    } catch (_) {
      return createDemoSeedState();
    }
  }

  // Isi data demo sebelum app.js membaca localStorage
  ensureDemoSeeded(false);

  function jsonResponse(obj, status) {
    return new Response(JSON.stringify(obj), {
      status: status || 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  function base64ToUint8Array(b64) {
    const clean = String(b64 || '').split(',').pop().trim();
    const bin = atob(clean);
    const len = bin.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  // Intercept semua panggilan /api/* agar 100% berjalan di GitHub Pages
  if (origFetch) {
    window.fetch = async function (input, init) {
      const url = typeof input === 'string' ? input : (input && input.url ? input.url : '');
      if (url.indexOf('/api/') === -1) {
        return origFetch(input, init);
      }

      let bodyObj = {};
      if (init && typeof init.body === 'string') {
        try { bodyObj = JSON.parse(init.body); } catch (_) {}
      }

      if (url.indexOf('/api/license/status') !== -1 || url.indexOf('/api/license/activate') !== -1) {
        return jsonResponse({
          ok: true,
          activated: true,
          licensed: true,
          active: true,
          hwid: 'AZH-DEMO-GITHUB-PAGES',
          email: 'demo@excelindonesia.net',
          licensedTo: 'Apotek Kasirku (Demo Online)',
          edition: 'Mode Demo Online (GitHub Pages)',
          activationUrl: 'https://www.excelindonesia.net/p/aktivasi-pos-apotek-kasirku.html'
        });
      }

      if (url.indexOf('/api/state') !== -1) {
        const st = ensureDemoSeeded(false);
        return jsonResponse({ ok: true, exists: true, state: st });
      }

      if (url.indexOf('/api/delta') !== -1) {
        return jsonResponse({ ok: true });
      }

      if (url.indexOf('/api/dashboard/kpi') !== -1) {
        return jsonResponse({ ok: false });
      }

      if (url.indexOf('/api/pin/hint') !== -1) {
        const st = ensureDemoSeeded(false);
        return jsonResponse({
          ok: true,
          pinHint: (st && st.settings && st.settings.pinHint) || 'Mode Demo: PIN Admin = admin, PIN Kasir = 1234'
        });
      }

      if (url.indexOf('/api/pin/') !== -1) {
        const st = ensureDemoSeeded(false);
        if (st && st.settings) {
          st.settings.lockPassword = 'admin';
          st.settings.cashierPin = '1234';
          window.localStorage.setItem(TARGET_KEY, JSON.stringify(st));
        }
        return jsonResponse({
          ok: true,
          message: 'Mode Demo: PIN berhasil direset ke admin (Admin) & 1234 (Kasir).'
        });
      }

      if (url.indexOf('/api/import-template-xlsx') !== -1) {
        if (window.XLSX) {
          const cats = Array.isArray(bodyObj.categories) && bodyObj.categories.length
            ? bodyObj.categories
            : ['Obat Bebas', 'Obat Bebas Terbatas', 'Obat Keras', 'Antibiotik', 'Vitamin & Suplemen'];
          const rows = [
            ['nama_obat', 'golongan', 'satuan_jual_eceran', 'satuan_beli_besar', 'isi_per_satuan_beli', 'stok', 'ed', 'batch', 'harga_beli', 'harga_jual'],
            ['Ibuprofen 400 mg Tablet', cats[0], 'Strip', 'Box', 10, 50, isoDateOffset(400), 'IBU-2026A', 4500, ''],
            ['Loratadine 10 mg Tablet', cats[1] || cats[0], 'Strip', 'Box', 10, 30, isoDateOffset(450), 'LOR-2026B', 5200, '']
          ];
          const ws = window.XLSX.utils.aoa_to_sheet(rows);
          const wb = window.XLSX.utils.book_new();
          window.XLSX.utils.book_append_sheet(wb, ws, 'Template_Import_Obat');
          window.XLSX.writeFile(wb, 'template_import_obat.xlsx');
          return jsonResponse({ ok: true, savedPath: 'Unduhan Browser (template_import_obat.xlsx)' });
        }
        return jsonResponse({ ok: false, error: 'Library Excel (XLSX) belum termuat.' }, 500);
      }

      if (url.indexOf('/api/parse-import-xlsx') !== -1) {
        if (window.XLSX && bodyObj.contentBase64) {
          const bytes = base64ToUint8Array(bodyObj.contentBase64);
          const wb = window.XLSX.read(bytes, { type: 'array' });
          const firstSheet = wb.SheetNames[0];
          const rows = window.XLSX.utils.sheet_to_json(wb.Sheets[firstSheet], { header: 1, defval: '' });
          return jsonResponse({ ok: true, rows });
        }
        return jsonResponse({ ok: false, error: 'Gagal membaca file Excel di browser.' }, 400);
      }

      if (url.indexOf('/api/export-pdf') !== -1) {
        return jsonResponse({ ok: false });
      }

      if (url.indexOf('/api/export-recap-pdf') !== -1) {
        const st = ensureDemoSeeded(false);
        const tab = bodyObj.tab || 'sales';
        const rows = tab === 'receiving' ? (st.receivings || []) : (st.transactions || []);
        const trHtml = rows.slice(0, 200).map((r, i) => `
          <tr>
            <td style="border:1px solid #cbd5e1;padding:6px;">${i + 1}</td>
            <td style="border:1px solid #cbd5e1;padding:6px;">${r.date || '-'}</td>
            <td style="border:1px solid #cbd5e1;padding:6px;">${r.invoiceNo || r.id || '-'}</td>
            <td style="border:1px solid #cbd5e1;padding:6px;">${r.supplier || r.customer || '-'}</td>
            <td style="border:1px solid #cbd5e1;padding:6px;text-align:right;">Rp ${(Number(r.totalPurchaseValue || r.total) || 0).toLocaleString('id-ID')}</td>
          </tr>
        `).join('');
        const html = `
          <div style="font-family:sans-serif;padding:20px;">
            <h2 style="margin:0 0 6px 0;">Rekap Laporan (${tab.toUpperCase()}) — ${(st.settings && st.settings.storeName) || 'Apotek Kasirku'}</h2>
            <p style="margin:0 0 14px 0;font-size:12px;color:#475569;">Periode: ${bodyObj.dateFrom || '-'} s/d ${bodyObj.dateTo || '-'}</p>
            <table style="width:100%;border-collapse:collapse;font-size:12px;">
              <thead>
                <tr style="background:#f1f5f9;">
                  <th style="border:1px solid #cbd5e1;padding:6px;">No</th>
                  <th style="border:1px solid #cbd5e1;padding:6px;">Tanggal</th>
                  <th style="border:1px solid #cbd5e1;padding:6px;">No. Referensi</th>
                  <th style="border:1px solid #cbd5e1;padding:6px;">Pelanggan / PBF</th>
                  <th style="border:1px solid #cbd5e1;padding:6px;text-align:right;">Total</th>
                </tr>
              </thead>
              <tbody>${trHtml || '<tr><td colspan="5" style="padding:10px;text-align:center;">Tidak ada data</td></tr>'}</tbody>
            </table>
          </div>`;
        if (typeof window.triggerFastBrowserPrint === 'function') {
          window.triggerFastBrowserPrint(html);
          return jsonResponse({ ok: true, filename: 'Rekap_Demo_Apotek.pdf' });
        }
        return jsonResponse({ ok: false, error: 'Gunakan cetak browser untuk menyimpan PDF.' });
      }

      if (url.indexOf('/api/pick-folder') !== -1 || url.indexOf('/api/open-backup-folder') !== -1) {
        return jsonResponse({
          ok: false,
          error: 'Pemilihan folder lokal Windows hanya tersedia pada versi Desktop (.exe).'
        });
      }

      if (url.indexOf('/api/clipboard') !== -1 && bodyObj.text && navigator.clipboard) {
        try { await navigator.clipboard.writeText(String(bodyObj.text)); } catch (_) {}
        return jsonResponse({ ok: true });
      }

      if (url.indexOf('/api/fullscreen') !== -1) {
        return jsonResponse({ ok: true });
      }

      return jsonResponse({ ok: true });
    };
  }

  // Kompatibilitas objek ApotekSQLite untuk mode browser GitHub Pages
  window.ApotekSQLite = {
    isOnline: () => false,
    isHydrated: () => true,
    getStatus: () => ({
      online: false,
      hydrated: true,
      hasPending: false,
      lastError: null,
      lastSyncAt: new Date().toISOString()
    }),
    saveStateDirect: (stateObj) => {
      if (!stateObj || typeof stateObj !== 'object') return false;
      try {
        window.localStorage.setItem(TARGET_KEY, JSON.stringify(stateObj));
        return true;
      } catch (_) {
        return false;
      }
    },
    resetAllState: async (stateObj) => {
      if (!stateObj || typeof stateObj !== 'object') return false;
      window.localStorage.setItem(TARGET_KEY, JSON.stringify(stateObj));
      return true;
    },
    primeStateCache: () => true,
    syncNow: async () => true,
    reloadFromDb: async () => ensureDemoSeeded(false),
    downloadDbBackup: async () => {
      const raw = window.localStorage.getItem(TARGET_KEY) || '{}';
      const filename = `pos_apotek_kasirku_demo_${isoDateOffset(0).replace(/-/g, '')}.json`;
      const blob = new Blob([raw], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return filename;
    },
    uploadDbRestore: async (file) => {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object') throw new Error('Format file backup demo tidak valid.');
      window.localStorage.setItem(TARGET_KEY, JSON.stringify(parsed));
      return { ok: true };
    },
    compactDb: async () => ({ ok: true }),
    getAutoBackupStatus: async () => ({ ok: true, enabled: false, backupDir: 'Browser LocalStorage (Demo)' }),
    saveAutoBackupConfig: async () => ({ ok: true })
  };

  window.__SQLITE_INIT_PROMISE__ = Promise.resolve();

  // Bilah melayang Mode Demo + Tombol Reset Data Demo
  window.resetPosApotekDemoData = function () {
    if (!window.confirm('Reset seluruh data demo kembali ke data awal contoh apotek?')) return;
    ensureDemoSeeded(true);
    window.location.reload();
  };

  window.addEventListener('DOMContentLoaded', function () {
    if (document.getElementById('demo-mode-floating-bar')) return;
    const bar = document.createElement('div');
    bar.id = 'demo-mode-floating-bar';
    bar.style.cssText = 'position:fixed;bottom:14px;right:14px;z-index:9999;display:flex;align-items:center;gap:8px;background:#0f172a;color:#f8fafc;border:1px solid #10b981;border-radius:999px;padding:6px 12px;font-family:system-ui,sans-serif;font-size:12px;box-shadow:0 8px 24px rgba(15,23,42,0.28);';
    bar.innerHTML = `
      <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#10b981;"></span>
      <span style="font-weight:700;">Mode Demo Online</span>
      <button type="button" onclick="window.resetPosApotekDemoData()" style="background:#059669;color:#fff;border:none;border-radius:999px;padding:4px 10px;font-size:11px;font-weight:700;cursor:pointer;">
        Reset Data Demo
      </button>
    `;
    document.body.appendChild(bar);
  });
})();
