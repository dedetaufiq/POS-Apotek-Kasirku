/* demo_data.js — Data contoh otomatis untuk Demo GitHub Pages POS Apotek Kasirku */
window.createPosApotekDemoState = function createPosApotekDemoState() {
  const pad2 = (n) => String(n).padStart(2, '0');
  const isoDaysAgo = (days) => {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  };
  const isoDaysAhead = (days) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  };

  const today = isoDaysAgo(0);
  const d1 = isoDaysAgo(1);
  const d3 = isoDaysAgo(3);
  const d7 = isoDaysAgo(7);
  const d14 = isoDaysAgo(14);
  const d25 = isoDaysAgo(25);

  const categories = [
    { id: 'cat-bebas', name: 'Obat Bebas', markupPct: 25 },
    { id: 'cat-terbatas', name: 'Obat Bebas Terbatas', markupPct: 25 },
    { id: 'cat-keras', name: 'Obat Keras', markupPct: 30 },
    { id: 'cat-vitamin', name: 'Vitamin & Suplemen', markupPct: 30 },
    { id: 'cat-alkes', name: 'Alat Kesehatan', markupPct: 35 }
  ];

  const suppliers = [
    {
      id: 'pbf-001',
      name: 'PT Kimia Farma Trading & Distribution',
      licenseNo: 'FP.01.04/IV/DEMO-001',
      phone: '(021) 555-0141',
      contactPerson: 'Hendra Wijaya',
      address: 'Jl. Budi Utomo No. 1, Jakarta',
      notes: 'PBF reguler contoh'
    },
    {
      id: 'pbf-002',
      name: 'PT Enseval Putera Megatrading',
      licenseNo: 'FP.01.04/IV/DEMO-002',
      phone: '(022) 730-8821',
      contactPerson: 'Rina Kusuma',
      address: 'Jl. Soekarno-Hatta No. 120, Bandung',
      notes: 'PBF alkes & obat reguler'
    },
    {
      id: 'pbf-003',
      name: 'PT Anugrah Argon Medica',
      licenseNo: 'FP.01.04/IV/DEMO-003',
      phone: '(021) 555-0199',
      contactPerson: 'Bagus Saputra',
      address: 'Jl. Daan Mogot KM 11, Jakarta',
      notes: 'Pengiriman 2-3 hari kerja'
    }
  ];

  const ed420 = isoDaysAhead(420);
  const ed540 = isoDaysAhead(540);
  const ed75 = isoDaysAhead(75);
  const ed210 = isoDaysAhead(210);
  const ed365 = isoDaysAhead(365);
  const ed480 = isoDaysAhead(480);
  const ed45 = isoDaysAhead(45);
  const ed310 = isoDaysAhead(310);
  const ed500 = isoDaysAhead(500);
  const ed600 = isoDaysAhead(600);
  const ed700 = isoDaysAhead(700);

  const medicines = [
    {
      id: 'MED-001', sku: 'OBT-001', name: 'Paracetamol 500 mg',
      category: 'Obat Bebas', unit: 'Strip', purchaseUnit: 'Box', unitConversion: 10,
      stock: 48, minStock: 10, maxStock: 100, buyPrice: 3000, sellPrice: 4000, priceMode: 'auto',
      batch: 'PCM2601A', expiryDate: ed420,
      batches: [
        { batch: 'PCM2601A', expiryDate: ed420, qty: 30, buyPrice: 3000 },
        { batch: 'PCM2603B', expiryDate: ed540, qty: 18, buyPrice: 3000 }
      ],
      notes: 'Demam dan nyeri ringan'
    },
    {
      id: 'MED-002', sku: 'OBT-002', name: 'Amoxicillin 500 mg',
      category: 'Obat Keras', unit: 'Strip', purchaseUnit: 'Box', unitConversion: 10,
      stock: 22, minStock: 10, maxStock: 60, buyPrice: 5500, sellPrice: 7500, priceMode: 'auto',
      batch: 'AMX2511C', expiryDate: ed75,
      batches: [{ batch: 'AMX2511C', expiryDate: ed75, qty: 22, buyPrice: 5500 }],
      notes: 'Antibiotik — harus dengan resep dokter'
    },
    {
      id: 'MED-003', sku: 'OBT-003', name: 'CTM 4 mg',
      category: 'Obat Bebas Terbatas', unit: 'Strip', purchaseUnit: 'Box', unitConversion: 10,
      stock: 8, minStock: 10, maxStock: 50, buyPrice: 1800, sellPrice: 2500, priceMode: 'manual',
      batch: 'CTM2602A', expiryDate: ed210,
      batches: [{ batch: 'CTM2602A', expiryDate: ed210, qty: 8, buyPrice: 1800 }],
      notes: 'Stok menipis — contoh peringatan restock'
    },
    {
      id: 'MED-004', sku: 'OBT-004', name: 'Antasida Doen Tablet',
      category: 'Obat Bebas', unit: 'Strip', purchaseUnit: 'Box', unitConversion: 10,
      stock: 35, minStock: 10, maxStock: 80, buyPrice: 2200, sellPrice: 3000, priceMode: 'auto',
      batch: 'ANT2604A', expiryDate: ed365,
      batches: [{ batch: 'ANT2604A', expiryDate: ed365, qty: 35, buyPrice: 2200 }],
      notes: 'Obat maag kunyah'
    },
    {
      id: 'MED-005', sku: 'OBT-005', name: 'Vitamin C 500 mg',
      category: 'Vitamin & Suplemen', unit: 'Strip', purchaseUnit: 'Box', unitConversion: 10,
      stock: 60, minStock: 15, maxStock: 120, buyPrice: 4000, sellPrice: 5500, priceMode: 'auto',
      batch: 'VTC2605A', expiryDate: ed480,
      batches: [{ batch: 'VTC2605A', expiryDate: ed480, qty: 60, buyPrice: 4000 }],
      notes: 'Suplemen daya tahan tubuh'
    },
    {
      id: 'MED-006', sku: 'OBT-006', name: 'Omeprazole 20 mg',
      category: 'Obat Keras', unit: 'Strip', purchaseUnit: 'Box', unitConversion: 3,
      stock: 15, minStock: 6, maxStock: 40, buyPrice: 7000, sellPrice: 9500, priceMode: 'auto',
      batch: 'OMP2509X', expiryDate: ed45,
      batches: [{ batch: 'OMP2509X', expiryDate: ed45, qty: 15, buyPrice: 7000 }],
      notes: 'Dekat ED — contoh pantauan FEFO'
    },
    {
      id: 'MED-007', sku: 'OBT-007', name: 'OBH Combi Batuk Berdahak 100 ml',
      category: 'Obat Bebas Terbatas', unit: 'Botol', purchaseUnit: 'Box', unitConversion: 12,
      stock: 18, minStock: 6, maxStock: 36, buyPrice: 14500, sellPrice: 19000, priceMode: 'auto',
      batch: 'OBH2601D', expiryDate: ed310,
      batches: [{ batch: 'OBH2601D', expiryDate: ed310, qty: 18, buyPrice: 14500 }],
      notes: 'Sirup batuk dewasa'
    },
    {
      id: 'MED-008', sku: 'OBT-008', name: 'Betadine Antiseptic 30 ml',
      category: 'Obat Bebas', unit: 'Botol', purchaseUnit: 'Box', unitConversion: 12,
      stock: 12, minStock: 5, maxStock: 30, buyPrice: 18000, sellPrice: 24500, priceMode: 'auto',
      batch: 'BTD2606A', expiryDate: ed500,
      batches: [{ batch: 'BTD2606A', expiryDate: ed500, qty: 12, buyPrice: 18000 }],
      notes: 'Antiseptik luka luar'
    },
    {
      id: 'MED-009', sku: 'OBT-009', name: 'Oralit Sachet 200 ml',
      category: 'Obat Bebas', unit: 'Sachet', purchaseUnit: 'Box', unitConversion: 100,
      stock: 120, minStock: 25, maxStock: 300, buyPrice: 900, sellPrice: 1500, priceMode: 'manual',
      batch: 'ORL2604C', expiryDate: ed600,
      batches: [{ batch: 'ORL2604C', expiryDate: ed600, qty: 120, buyPrice: 900 }],
      notes: 'Garam rehidrasi oral'
    },
    {
      id: 'MED-010', sku: 'ALK-001', name: 'Masker Medis Earloop (Isi 50)',
      category: 'Alat Kesehatan', unit: 'Box', purchaseUnit: 'Karton', unitConversion: 40,
      stock: 0, minStock: 5, maxStock: 25, buyPrice: 22000, sellPrice: 30000, priceMode: 'auto',
      batch: 'MSK2602Z', expiryDate: ed700,
      batches: [],
      notes: 'Stok habis — contoh filter Habis'
    }
  ];

  const receivings = [
    {
      id: 'RCV-DEMO-001',
      timestamp: `${d14}T09:00:00`,
      date: d14,
      spId: '__MANUAL__',
      poId: '',
      spType: 'Reguler',
      invoiceNo: 'FKT-KF-2026-081',
      supplier: 'PT Kimia Farma Trading & Distribution',
      paymentStatus: 'Lunas',
      dueDate: d14,
      totalQtyReceived: 50,
      totalPurchaseValue: 170000,
      items: [
        {
          medicineId: 'MED-001', sku: 'OBT-001', name: 'Paracetamol 500 mg',
          sourceUnit: 'Box', sourceQty: 3, unitConversion: 10, sellUnit: 'Strip',
          rawBuyPrice: 30000, qtyReceived: 30, buyPrice: 3000, batch: 'PCM2601A', expiryDate: ed420
        },
        {
          medicineId: 'MED-005', sku: 'OBT-005', name: 'Vitamin C 500 mg',
          sourceUnit: 'Box', sourceQty: 2, unitConversion: 10, sellUnit: 'Strip',
          rawBuyPrice: 40000, qtyReceived: 20, buyPrice: 4000, batch: 'VTC2605A', expiryDate: ed480
        }
      ]
    }
  ];

  const txSeeds = [
    { id: 'TRX-DEMO-001', date: d25, time: '09:15:00', customer: 'Umum', staff: 'apt. Budi Santoso, S.Farm', method: 'Tunai', discount: 0, rxFee: 0, items: [['MED-001', 4], ['MED-005', 2]] },
    { id: 'TRX-DEMO-002', date: d14, time: '11:40:00', customer: 'Rina Wijaya', staff: 'Rara (TTK)', method: 'QRIS', discount: 0, rxFee: 5000, rx: { doctorName: 'dr. Hendra Pratama', patientName: 'Rina Wijaya', patientAddress: 'Jl. Merdeka No. 10', signa: '3x1 sesudah makan' }, items: [['MED-002', 2], ['MED-001', 2]] },
    { id: 'TRX-DEMO-003', date: d7, time: '15:20:00', customer: 'Dedi Kurniawan', staff: 'apt. Budi Santoso, S.Farm', method: 'Transfer Bank', discount: 1000, rxFee: 0, items: [['MED-007', 1], ['MED-004', 3], ['MED-009', 5]] },
    { id: 'TRX-DEMO-004', date: d3, time: '10:05:00', customer: 'Siti Aminah', staff: 'Rara (TTK)', method: 'Tunai', discount: 0, rxFee: 0, items: [['MED-008', 1], ['MED-005', 3]] },
    { id: 'TRX-DEMO-005', date: d1, time: '16:50:00', customer: 'Umum', staff: 'apt. Budi Santoso, S.Farm', method: 'QRIS', discount: 0, rxFee: 0, items: [['MED-006', 2], ['MED-003', 2]] },
    { id: 'TRX-DEMO-006', date: today, time: '08:35:00', customer: 'Bapak Agus', staff: 'apt. Budi Santoso, S.Farm', method: 'Tunai', discount: 0, rxFee: 0, items: [['MED-001', 3], ['MED-004', 2], ['MED-009', 4]] },
    { id: 'TRX-DEMO-007', date: today, time: '10:20:00', customer: 'Ibu Maya', staff: 'Rara (TTK)', method: 'QRIS', discount: 0, rxFee: 5000, rx: { doctorName: 'dr. Dewi Lestari', patientName: 'Anak Fajar', patientAddress: 'Perum Asri Blok C2', signa: '2x1 sebelum makan' }, items: [['MED-002', 1], ['MED-005', 2], ['MED-007', 1]] }
  ];

  const medMap = Object.fromEntries(medicines.map((m) => [m.id, m]));
  const soldByMed = {};
  const rcvByMed = {};
  txSeeds.forEach((t) => t.items.forEach(([mid, qty]) => { soldByMed[mid] = (soldByMed[mid] || 0) + qty; }));
  receivings.forEach((r) => r.items.forEach((it) => { rcvByMed[it.medicineId] = (rcvByMed[it.medicineId] || 0) + it.qtyReceived; }));

  // Build chronological events so balanceAfter matches med.stock 100%
  const stockMovements = [];
  const runningBal = {};

  medicines.forEach((m) => {
    const startBal = (Number(m.stock) || 0) + (soldByMed[m.id] || 0) - (rcvByMed[m.id] || 0);
    runningBal[m.id] = Math.max(0, startBal);
    if (runningBal[m.id] > 0) {
      stockMovements.push({
        id: `MOV-AWAL-${m.id}`,
        date: d25,
        timestamp: `${d25}T07:00:00`,
        medicineId: m.id,
        ref: 'AWAL',
        type: 'Masuk',
        notes: 'Stok Awal Demo',
        qtyIn: runningBal[m.id],
        qtyOut: 0,
        balanceAfter: runningBal[m.id],
        batch: m.batch || '',
        expiryDate: m.expiryDate || '',
        supplier: 'PT Kimia Farma Trading & Distribution',
        staffName: 'apt. Budi Santoso, S.Farm'
      });
    }
  });

  const chronoEvents = [];
  receivings.forEach((r) => chronoEvents.push({ kind: 'rcv', ts: r.timestamp, data: r }));
  txSeeds.forEach((t) => chronoEvents.push({ kind: 'tx', ts: `${t.date}T${t.time}`, data: t }));
  chronoEvents.sort((a, b) => a.ts.localeCompare(b.ts));

  const transactions = [];
  chronoEvents.forEach((ev) => {
    if (ev.kind === 'rcv') {
      const r = ev.data;
      r.items.forEach((it) => {
        const nextBal = (runningBal[it.medicineId] || 0) + it.qtyReceived;
        runningBal[it.medicineId] = nextBal;
        stockMovements.push({
          id: `MOV-${r.id}-${it.medicineId}`,
          date: r.date,
          timestamp: r.timestamp,
          medicineId: it.medicineId,
          ref: r.id,
          type: 'Masuk',
          notes: `Terima ${r.supplier}`,
          qtyIn: it.qtyReceived,
          qtyOut: 0,
          balanceAfter: nextBal,
          batch: it.batch || '',
          expiryDate: it.expiryDate || '',
          supplier: r.supplier,
          staffName: 'apt. Budi Santoso, S.Farm'
        });
      });
      return;
    }

    const t = ev.data;
    let subtotal = 0;
    let hppTotal = 0;
    const mappedItems = t.items.map(([medId, qty]) => {
      const m = medMap[medId];
      subtotal += m.sellPrice * qty;
      hppTotal += m.buyPrice * qty;
      const nextBal = Math.max(0, (runningBal[medId] || 0) - qty);
      runningBal[medId] = nextBal;
      stockMovements.push({
        id: `MOV-${t.id}-${medId}`,
        date: t.date,
        timestamp: `${t.date}T${t.time}`,
        medicineId: medId,
        ref: t.id,
        type: 'Keluar',
        notes: `Kasir ${t.customer}`,
        qtyIn: 0,
        qtyOut: qty,
        balanceAfter: nextBal,
        batch: m.batch || '',
        expiryDate: m.expiryDate || '',
        supplier: '',
        staffName: t.staff
      });
      return {
        id: m.id,
        sku: m.sku,
        name: m.name,
        unitMode: 'sell',
        unitLabel: m.unit,
        buyPrice: m.buyPrice,
        sellPrice: m.sellPrice,
        qty,
        isServiceFee: false,
        batch: m.batch || '',
        expiryDate: m.expiryDate || '',
        signa: t.rx ? t.rx.signa : ''
      };
    });

    const total = Math.max(0, subtotal - t.discount + t.rxFee);
    const cashReceived = t.method === 'Tunai' ? Math.ceil(total / 50000) * 50000 : total;
    transactions.unshift({
      id: t.id,
      date: t.date,
      timestamp: `${t.date}T${t.time}`,
      customer: t.customer,
      staffName: t.staff,
      paymentMethod: t.method,
      discount: t.discount,
      rxFee: t.rxFee,
      prescription: t.rx
        ? {
            isPrescription: true,
            rxNo: `RX-${t.id.slice(-3)}`,
            doctorName: t.rx.doctorName,
            patientName: t.rx.patientName,
            patientAddress: t.rx.patientAddress,
            signa: t.rx.signa,
            rxFee: t.rxFee
          }
        : { isPrescription: false, rxNo: '', doctorName: '', patientName: '', patientAddress: '', signa: '', rxFee: 0 },
      total,
      hppTotal,
      cashReceived,
      change: Math.max(0, cashReceived - total),
      items: mappedItems
    });
  });

  const expenses = [
    { id: 'EXP-DEMO-001', date: d7, category: 'Listrik & Internet', title: 'Tagihan Listrik & Wi-Fi Apotek', amount: 350000, notes: 'Operasional bulanan', createdAt: `${d7}T09:00:00` },
    { id: 'EXP-DEMO-002', date: d3, category: 'Perlengkapan', title: 'Plastik Klip & Kertas Struk Thermal', amount: 85000, notes: 'ATK kasir', createdAt: `${d3}T13:15:00` }
  ];

  const purchaseOrders = [
    {
      id: 'SP-DEMO-001',
      timestamp: `${d1}T08:00:00`,
      spType: 'Reguler',
      date: d1,
      supplier: 'PT Enseval Putera Megatrading',
      apotekerName: 'apt. Budi Santoso, S.Farm',
      siaNumber: '442/012/SIA/DEMO',
      sipaNumber: '19950214/SIPA/DEMO',
      notes: 'Restock masker & CTM (contoh SP)',
      status: 'Menunggu Kedatangan',
      items: [
        {
          medicineId: 'MED-003', sku: 'OBT-003', name: 'CTM 4 mg',
          unit: 'Box', sellUnit: 'Strip', unitConversion: 10,
          qtyOrdered: 3, qtyReceived: 0, defaultBuyPrice: 1800,
          activeIngredient: '', dosageForm: ''
        },
        {
          medicineId: 'MED-010', sku: 'ALK-001', name: 'Masker Medis Earloop (Isi 50)',
          unit: 'Box', sellUnit: 'Box', unitConversion: 40,
          qtyOrdered: 10, qtyReceived: 0, defaultBuyPrice: 22000,
          activeIngredient: '', dosageForm: ''
        }
      ]
    }
  ];

  return {
    theme: 'light',
    settings: {
      storeName: 'Apotek Kasirku (DEMO)',
      storeAddress: 'Jl. Kesehatan No. 24, Bandung • Data Simulasi GitHub',
      apotekerName: 'apt. Budi Santoso, S.Farm',
      siaNumber: '442/012/SIA/DEMO',
      sipaNumber: '19950214/SIPA/DEMO',
      receiptFooter: 'MODE DEMO — Data tersimpan di browser Anda.',
      customLogo: '',
      lockEnabled: false,
      lockPassword: 'admin',
      pinHint: 'admin',
      ppnPct: 0,
      pphFinalPct: 0,
      pnlIncludeSoVariance: false,
      cashierPin: '1234',
      cashierAllowedViews: [],
      ttkStaff: ['apt. Budi Santoso, S.Farm', 'Rara (TTK)'],
      priceRoundingStep: '500',
      priceRoundingMode: 'ceil',
      minMaxLeadTimeDays: 3,
      minMaxSafetyDays: 2,
      minMaxCycleDays: 14,
      lastBackupAt: '',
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
};
