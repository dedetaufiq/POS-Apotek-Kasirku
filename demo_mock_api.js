// =========================================================================
// demo_mock_api.js — Emulator Backend Lokal untuk Live Demo GitHub Pages
// POS Apotek Kasirku (100% Client-Side Browser Demo via localStorage)
// =========================================================================
(function () {
  'use strict';

  const DEMO_STORAGE_KEY = 'pos_apotek_kasirku_gh_demo_v1';
  const DEMO_EXTRA_KEY = 'pos_apotek_kasirku_gh_demo_extra_v1';
  const DEMO_STORE_URL = 'https://www.excelindonesia.net/2026/12/download-aplikasi-apotek-offline-full.html';

  // Pastikan layar aktivasi lisensi tidak pernah muncul di mode demo web
  try {
    window.localStorage.setItem('kasirku_lic_verified_v1', '1');
    window.localStorage.setItem('kasirku_demo_mode_v1', '1');
  } catch (_) {}
  window.__APOTEK_DEMO_MODE__ = true;

  function pad2(n) { return String(n).padStart(2, '0'); }
  function isoDateOffset(daysOffset) {
    const d = new Date();
    d.setDate(d.getDate() + (Number(daysOffset) || 0));
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }
  function fmtDateId(iso) {
    const s = String(iso || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return s || '-';
    const p = s.split('-');
    return `${p[2]}/${p[1]}/${p[0]}`;
  }
  function fmtRp(n) {
    const v = Math.round(Number(n) || 0);
    return (v < 0 ? '-Rp ' : 'Rp ') + Math.abs(v).toLocaleString('id-ID');
  }
  function fmtInt(n) {
    return (Math.round((Number(n) || 0) * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 });
  }
  function nowSql() {
    const d = new Date();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
  }
  function isVoidStatus(st) {
    const s = String(st || '').trim().toLowerCase();
    return s === 'batal' || s === 'void' || s === 'dibatalkan' || s === 'cancelled' || s === 'canceled';
  }

  function createSeedState() {
    const today = isoDateOffset(0);
    const yest = isoDateOffset(-1);
    const d3 = isoDateOffset(-3);
    const d7 = isoDateOffset(-7);
    const d14 = isoDateOffset(-14);
    const edNear = isoDateOffset(38);
    const edPast = isoDateOffset(-18);
    const edFar1 = isoDateOffset(340);
    const edFar2 = isoDateOffset(520);
    const edFar3 = isoDateOffset(710);
    const dueSoon = isoDateOffset(5);

    const medicines = [
      {
        id: 'med-aml-10', sku: 'OBT-0001', name: 'Amlodipin Tablet 10 mg', category: 'Obat Keras',
        unit: 'Strip', purchaseUnit: 'Box', unitConversion: 10, stock: 96, minStock: 20, maxStock: 150,
        buyPrice: 9500, grossBuyPrice: 9500, sellPrice: 13500, priceMode: 'auto',
        batch: 'AML-2601', expiryDate: edFar1, notes: 'Antihipertensi',
        batches: [
          { batch: 'AML-2601', expiryDate: edFar1, qty: 46, buyPrice: 9500 },
          { batch: 'AML-2609', expiryDate: edFar2, qty: 50, buyPrice: 9800 }
        ]
      },
      {
        id: 'med-pct-500', sku: 'OBT-0002', name: 'Paracetamol Tablet 500 mg', category: 'Obat Bebas',
        unit: 'Strip', purchaseUnit: 'Box', unitConversion: 10, stock: 124, minStock: 30, maxStock: 200,
        buyPrice: 3200, grossBuyPrice: 3200, sellPrice: 5000, priceMode: 'auto',
        batch: 'PCT-2511', expiryDate: edFar1, notes: 'Analgesik & Antipiretik',
        batches: [
          { batch: 'PCT-2511', expiryDate: edFar1, qty: 64, buyPrice: 3200 },
          { batch: 'PCT-2605', expiryDate: edFar3, qty: 60, buyPrice: 3300 }
        ]
      },
      {
        id: 'med-amx-500', sku: 'OBT-0003', name: 'Amoxicillin Kaplet 500 mg', category: 'Antibiotik',
        unit: 'Strip', purchaseUnit: 'Box', unitConversion: 10, stock: 42, minStock: 20, maxStock: 120,
        buyPrice: 6800, grossBuyPrice: 6800, sellPrice: 10000, priceMode: 'auto',
        batch: 'AMX-2602', expiryDate: edNear, notes: 'Antibiotik Resep Dokter',
        batches: [
          { batch: 'AMX-2602', expiryDate: edNear, qty: 12, buyPrice: 6800 },
          { batch: 'AMX-2610', expiryDate: edFar2, qty: 30, buyPrice: 7000 }
        ]
      },
      {
        id: 'med-znk-20', sku: 'OBT-0004', name: 'Zink Tablet 20 mg', category: 'Obat Bebas Terbatas',
        unit: 'Strip', purchaseUnit: 'Box', unitConversion: 10, stock: 77, minStock: 15, maxStock: 100,
        buyPrice: 4800, grossBuyPrice: 4800, sellPrice: 7000, priceMode: 'auto',
        batch: 'ZNK-2603', expiryDate: edFar2, notes: 'Terapi Diare',
        batches: [{ batch: 'ZNK-2603', expiryDate: edFar2, qty: 77, buyPrice: 4800 }]
      },
      {
        id: 'med-omp-20', sku: 'OBT-0005', name: 'Omeprazole Kapsul 20 mg', category: 'Obat Keras',
        unit: 'Strip', purchaseUnit: 'Box', unitConversion: 3, stock: 14, minStock: 20, maxStock: 90,
        buyPrice: 7200, grossBuyPrice: 7200, sellPrice: 10500, priceMode: 'auto',
        batch: 'OMP-2604', expiryDate: edFar1, notes: 'Tukak Lambung / GERD (Stok Menipis)',
        batches: [{ batch: 'OMP-2604', expiryDate: edFar1, qty: 14, buyPrice: 7200 }]
      },
      {
        id: 'med-ctz-10', sku: 'OBT-0006', name: 'Cetirizine Tablet 10 mg', category: 'Obat Keras',
        unit: 'Strip', purchaseUnit: 'Box', unitConversion: 10, stock: 58.5, minStock: 15, maxStock: 100,
        buyPrice: 3800, grossBuyPrice: 3800, sellPrice: 6000, priceMode: 'auto',
        batch: 'CTZ-2601', expiryDate: edFar2, notes: 'Antihistamin / Alergi (contoh stok pecahan)',
        batches: [{ batch: 'CTZ-2601', expiryDate: edFar2, qty: 58.5, buyPrice: 3800 }]
      },
      {
        id: 'med-vitc-500', sku: 'OBT-0007', name: 'Vitamin C 500 mg (Botol 30 Tab)', category: 'Vitamin & Suplemen',
        unit: 'Botol', purchaseUnit: 'Dus', unitConversion: 12, stock: 34, minStock: 10, maxStock: 72,
        buyPrice: 24000, grossBuyPrice: 24000, sellPrice: 33500, priceMode: 'auto',
        batch: 'VTC-2608', expiryDate: edFar3, notes: 'Daya Tahan Tubuh',
        batches: [{ batch: 'VTC-2608', expiryDate: edFar3, qty: 34, buyPrice: 24000 }]
      },
      {
        id: 'med-sanmol-syr', sku: 'OBT-0008', name: 'Sanmol Sirup Anak 60 ml', category: 'Obat Bebas',
        unit: 'Botol', purchaseUnit: 'Dus', unitConversion: 12, stock: 9, minStock: 12, maxStock: 48,
        buyPrice: 16500, grossBuyPrice: 16500, sellPrice: 22000, priceMode: 'auto',
        batch: 'SNM-2605', expiryDate: edFar1, notes: 'Penurun Panas Anak (Stok Menipis)',
        batches: [{ batch: 'SNM-2605', expiryDate: edFar1, qty: 9, buyPrice: 16500 }]
      },
      {
        id: 'med-met-500', sku: 'OBT-0009', name: 'Metformin Tablet 500 mg', category: 'Obat Keras',
        unit: 'Strip', purchaseUnit: 'Box', unitConversion: 10, stock: 0, minStock: 20, maxStock: 120,
        buyPrice: 3500, grossBuyPrice: 3500, sellPrice: 5500, priceMode: 'auto',
        batch: '-', expiryDate: '', notes: 'Antidiabetes Oral (Stok Habis -> Masuk Defekta)',
        batches: []
      },
      {
        id: 'med-ant-doen', sku: 'OBT-0010', name: 'Antasida Doen Tablet Kunyah', category: 'Obat Bebas',
        unit: 'Strip', purchaseUnit: 'Box', unitConversion: 10, stock: 25, minStock: 15, maxStock: 100,
        buyPrice: 2500, grossBuyPrice: 2500, sellPrice: 4000, priceMode: 'auto',
        batch: 'ANT-2409', expiryDate: edPast, notes: 'Contoh Obat Memiliki 1 Batch Lewat ED & 1 Batch Aman',
        batches: [
          { batch: 'ANT-2409', expiryDate: edPast, qty: 5, buyPrice: 2400 },
          { batch: 'ANT-2607', expiryDate: edFar2, qty: 20, buyPrice: 2500 }
        ]
      },
      {
        id: 'med-alk-msk', sku: 'ALK-0001', name: 'Masker Medis 3-Ply Earloop (Box 50)', category: 'Alat Kesehatan (Alkes)',
        unit: 'Box', purchaseUnit: 'Karton', unitConversion: 20, stock: 28, minStock: 10, maxStock: 60,
        buyPrice: 18000, grossBuyPrice: 18000, sellPrice: 25000, priceMode: 'auto',
        batch: 'MSK-2601', expiryDate: edFar3, notes: 'Alkes Kemenkes RI',
        batches: [{ batch: 'MSK-2601', expiryDate: edFar3, qty: 28, buyPrice: 18000 }]
      },
      {
        id: 'med-alk-tns', sku: 'ALK-0002', name: 'Tensimeter Digital Lengan Atas', category: 'Alat Kesehatan (Alkes)',
        unit: 'Unit', purchaseUnit: 'Unit', unitConversion: 1, stock: 6, minStock: 3, maxStock: 12,
        buyPrice: 265000, grossBuyPrice: 265000, sellPrice: 365000, priceMode: 'manual',
        batch: 'TNS-2602', expiryDate: '', notes: 'Garansi Resmi 2 Tahun',
        batches: [{ batch: 'TNS-2602', expiryDate: '', qty: 6, buyPrice: 265000 }]
      }
    ];

    const suppliers = [
      { id: 'sup-1', name: 'PT Enseval Putera Megatrading', phone: '022-7564321', address: 'Jl. Soekarno Hatta No. 112, Bandung', licenseNo: 'PBF-3273-001', contactPerson: 'Bpk. Hendra' },
      { id: 'sup-2', name: 'PT Anugrah Argon Medica', phone: '022-6031288', address: 'Jl. Industri Barat No. 45, Bandung', licenseNo: 'PBF-3273-018', contactPerson: 'Ibu Rina' },
      { id: 'sup-3', name: 'PT Kimia Farma Trading & Dist.', phone: '022-4209871', address: 'Jl. Padjadjaran No. 80, Bandung', licenseNo: 'PBF-3273-042', contactPerson: 'Bpk. Dedi' },
      { id: 'sup-4', name: 'PT Bina San Prima', phone: '022-5207712', address: 'Jl. Moh. Toha No. 201, Bandung', licenseNo: 'PBF-3273-077', contactPerson: 'Ibu Sinta' }
    ];

    const categories = [
      { id: 'cat-tpl-bebas', name: 'Obat Bebas', markup: 20, markupPct: 20 },
      { id: 'cat-tpl-bebas-terbatas', name: 'Obat Bebas Terbatas', markup: 25, markupPct: 25 },
      { id: 'cat-tpl-keras', name: 'Obat Keras', markup: 30, markupPct: 30 },
      { id: 'cat-tpl-antibiotik', name: 'Antibiotik', markup: 30, markupPct: 30 },
      { id: 'cat-tpl-vitamin', name: 'Vitamin & Suplemen', markup: 25, markupPct: 25 },
      { id: 'cat-tpl-alkes', name: 'Alat Kesehatan (Alkes)', markup: 25, markupPct: 25 }
    ];

    const purchaseOrders = [
      {
        id: 'SP-REG-' + d7.replace(/-/g, '') + '-001',
        spNo: 'SP-REG-' + d7.replace(/-/g, '') + '-001',
        spType: 'SP Reguler', date: d7, supplierId: 'sup-1', supplier: 'PT Enseval Putera Megatrading',
        status: 'Selesai Diterima', notes: 'Pengadaan rutin bulanan',
        items: [
          { medicineId: 'med-aml-10', sku: 'OBT-0001', name: 'Amlodipin Tablet 10 mg', unit: 'Box', sellUnit: 'Strip', unitConversion: 10, qtyOrdered: 5, qtyReceived: 5, defaultBuyPrice: 9500 },
          { medicineId: 'med-znk-20', sku: 'OBT-0004', name: 'Zink Tablet 20 mg', unit: 'Box', sellUnit: 'Strip', unitConversion: 10, qtyOrdered: 5, qtyReceived: 5, defaultBuyPrice: 4800 }
        ]
      },
      {
        id: 'SP-REG-' + yest.replace(/-/g, '') + '-002',
        spNo: 'SP-REG-' + yest.replace(/-/g, '') + '-002',
        spType: 'SP Reguler', date: yest, supplierId: 'sup-2', supplier: 'PT Anugrah Argon Medica',
        status: 'Menunggu Kedatangan', notes: 'Restok obat defekta (siap diuji di menu Penerimaan)',
        items: [
          { medicineId: 'med-met-500', sku: 'OBT-0009', name: 'Metformin Tablet 500 mg', unit: 'Box', sellUnit: 'Strip', unitConversion: 10, qtyOrdered: 4, qtyReceived: 0, defaultBuyPrice: 3500 },
          { medicineId: 'med-omp-20', sku: 'OBT-0005', name: 'Omeprazole Kapsul 20 mg', unit: 'Box', sellUnit: 'Strip', unitConversion: 3, qtyOrdered: 6, qtyReceived: 0, defaultBuyPrice: 7200 }
        ]
      }
    ];

    const receivings = [
      {
        id: 'RCV-' + d7.replace(/-/g, '') + '-01', receiveNo: 'RCV-' + d7.replace(/-/g, '') + '-01',
        date: d7, spId: purchaseOrders[0].id, poId: purchaseOrders[0].id, spType: 'SP Reguler',
        invoiceNo: 'FAK-ENS-2026-881', supplier: 'PT Enseval Putera Megatrading', supplierId: 'sup-1',
        staff: 'apt. Budi Santoso, S.Farm', paymentStatus: 'Tempo', paidAmount: 250000, dueDate: dueSoon,
        totalQtyReceived: 100, totalPurchaseValue: 715000,
        items: [
          { medicineId: 'med-aml-10', sku: 'OBT-0001', name: 'Amlodipin Tablet 10 mg', qtyReceived: 50, buyPrice: 9500, batch: 'AML-2609', expiryDate: edFar2 },
          { medicineId: 'med-znk-20', sku: 'OBT-0004', name: 'Zink Tablet 20 mg', qtyReceived: 50, buyPrice: 4800, batch: 'ZNK-2603', expiryDate: edFar2 }
        ]
      },
      {
        id: 'RCV-' + d14.replace(/-/g, '') + '-01', receiveNo: 'RCV-' + d14.replace(/-/g, '') + '-01',
        date: d14, spId: '__MANUAL__', poId: '', spType: '',
        invoiceNo: 'FAK-KF-2026-340', supplier: 'PT Kimia Farma Trading & Dist.', supplierId: 'sup-3',
        staff: 'apt. Budi Santoso, S.Farm', paymentStatus: 'Lunas', paidAmount: 420000, dueDate: '',
        totalQtyReceived: 60, totalPurchaseValue: 420000,
        items: [
          { medicineId: 'med-pct-500', sku: 'OBT-0002', name: 'Paracetamol Tablet 500 mg', qtyReceived: 60, buyPrice: 3200, batch: 'PCT-2605', expiryDate: edFar3 },
          { medicineId: 'med-amx-500', sku: 'OBT-0003', name: 'Amoxicillin Kaplet 500 mg', qtyReceived: 30, buyPrice: 7000, batch: 'AMX-2610', expiryDate: edFar2 }
        ]
      }
    ];

    const transactions = [
      {
        id: 'TRX-' + today.replace(/-/g, '') + '-001', date: today + ' 09:15:00', timestamp: today + 'T09:15:00.000Z',
        customer: 'Ibu Siti Aminah', customerPhone: '081234509876', staffName: 'apt. Budi Santoso, S.Farm', cashier: 'apt. Budi Santoso, S.Farm',
        shift: 'Pagi', paymentMethod: 'Tunai', status: 'Selesai', saleType: 'Resep',
        discount: 0, rxFee: 5000, rxNo: 'RX-' + today.replace(/-/g, '') + '-001',
        doctorName: 'dr. Andi Pratama', patientName: 'Ibu Siti Aminah', patientAddress: 'Jl. Melati No. 14, Bandung',
        rxSigna: 'Amlodipin Tablet 10 mg: 1x1 malam | Omeprazole Kapsul 20 mg: 2x1 sebelum makan', rxStatus: 'Ditebus',
        prescription: {
          isPrescription: true, rxNo: 'RX-' + today.replace(/-/g, '') + '-001', doctorName: 'dr. Andi Pratama',
          doctor: 'dr. Andi Pratama', patientName: 'Ibu Siti Aminah', patientAddress: 'Jl. Melati No. 14, Bandung',
          signa: 'Amlodipin Tablet 10 mg: 1x1 malam | Omeprazole Kapsul 20 mg: 2x1 sebelum makan', rxFee: 5000
        },
        subtotal: 48000, total: 53000, hppTotal: 33400, cashReceived: 60000, cashPaid: 60000, change: 7000, changeAmount: 7000,
        items: [
          { id: 'med-aml-10', sku: 'OBT-0001', name: 'Amlodipin Tablet 10 mg', unitMode: 'sell', unitLabel: 'Strip', qty: 2, buyPrice: 9500, sellPrice: 13500, subtotal: 27000, batch: 'AML-2601', expiryDate: edFar1, signa: '1x1 malam' },
          { id: 'med-omp-20', sku: 'OBT-0005', name: 'Omeprazole Kapsul 20 mg', unitMode: 'sell', unitLabel: 'Strip', qty: 2, buyPrice: 7200, sellPrice: 10500, subtotal: 21000, batch: 'OMP-2604', expiryDate: edFar1, signa: '2x1 sebelum makan' }
        ]
      },
      {
        id: 'TRX-' + today.replace(/-/g, '') + '-002', date: today + ' 11:05:00', timestamp: today + 'T11:05:00.000Z',
        customer: 'Bpk. Rahmat Hidayat', customerPhone: '081398761234', staffName: 'Siti Rahma (TTK)', cashier: 'Siti Rahma (TTK)',
        shift: 'Pagi', paymentMethod: 'QRIS', status: 'Selesai', saleType: 'Bebas',
        discount: 2000, rxFee: 0, prescription: { isPrescription: false },
        subtotal: 77500, total: 75500, hppTotal: 53700, cashReceived: 75500, cashPaid: 75500, change: 0, changeAmount: 0,
        items: [
          { id: 'med-vitc-500', sku: 'OBT-0007', name: 'Vitamin C 500 mg (Botol 30 Tab)', unitMode: 'sell', unitLabel: 'Botol', qty: 1, buyPrice: 24000, sellPrice: 33500, subtotal: 33500, batch: 'VTC-2608', expiryDate: edFar3 },
          { id: 'med-sanmol-syr', sku: 'OBT-0008', name: 'Sanmol Sirup Anak 60 ml', unitMode: 'sell', unitLabel: 'Botol', qty: 2, buyPrice: 16500, sellPrice: 22000, subtotal: 44000, batch: 'SNM-2605', expiryDate: edFar1 }
        ]
      },
      {
        id: 'TRX-' + yest.replace(/-/g, '') + '-001', date: yest + ' 14:30:00', timestamp: yest + 'T14:30:00.000Z',
        customer: 'Klinik Pratama Sehat', customerPhone: '081522334455', staffName: 'apt. Budi Santoso, S.Farm', cashier: 'apt. Budi Santoso, S.Farm',
        shift: 'Siang', paymentMethod: 'Piutang', status: 'Sebagian', paidAmount: 200000, paidDate: yest, saleType: 'Bebas',
        discount: 0, rxFee: 0, prescription: { isPrescription: false },
        subtotal: 490000, total: 490000, hppTotal: 355000, cashReceived: 200000, cashPaid: 200000, change: 0, changeAmount: 0,
        items: [
          { id: 'med-alk-tns', sku: 'ALK-0002', name: 'Tensimeter Digital Lengan Atas', unitMode: 'sell', unitLabel: 'Unit', qty: 1, buyPrice: 265000, sellPrice: 365000, subtotal: 365000, batch: 'TNS-2602', expiryDate: '' },
          { id: 'med-alk-msk', sku: 'ALK-0001', name: 'Masker Medis 3-Ply Earloop (Box 50)', unitMode: 'sell', unitLabel: 'Box', qty: 5, buyPrice: 18000, sellPrice: 25000, subtotal: 125000, batch: 'MSK-2601', expiryDate: edFar3 }
        ]
      },
      {
        id: 'TRX-' + d3.replace(/-/g, '') + '-001', date: d3 + ' 16:40:00', timestamp: d3 + 'T16:40:00.000Z',
        customer: 'Dewi Lestari', customerPhone: '082111223344', staffName: 'Siti Rahma (TTK)', cashier: 'Siti Rahma (TTK)',
        shift: 'Sore', paymentMethod: 'Transfer Bank', status: 'Selesai', saleType: 'Bebas',
        discount: 0, rxFee: 0, prescription: { isPrescription: false },
        subtotal: 82000, total: 82000, hppTotal: 54400, cashReceived: 82000, cashPaid: 82000, change: 0, changeAmount: 0,
        items: [
          { id: 'med-pct-500', sku: 'OBT-0002', name: 'Paracetamol Tablet 500 mg', unitMode: 'purchase', unitLabel: 'Box', qty: 1, buyPrice: 32000, sellPrice: 50000, subtotal: 50000, batch: 'PCT-2511', expiryDate: edFar1 },
          { id: 'med-znk-20', sku: 'OBT-0004', name: 'Zink Tablet 20 mg', unitMode: 'sell', unitLabel: 'Strip', qty: 2, buyPrice: 4800, sellPrice: 7000, subtotal: 14000, batch: 'ZNK-2603', expiryDate: edFar2 },
          { id: 'med-ctz-10', sku: 'OBT-0006', name: 'Cetirizine Tablet 10 mg', unitMode: 'sell', unitLabel: 'Strip', qty: 3, buyPrice: 3800, sellPrice: 6000, subtotal: 18000, batch: 'CTZ-2601', expiryDate: edFar2 }
        ]
      }
    ];

    const stockMovements = [
      { id: 'MOV-1000001', date: d14, timestamp: d14 + 'T08:00:00.000Z', medicineId: 'med-aml-10', medicineName: 'Amlodipin Tablet 10 mg', ref: 'AWAL', type: 'Masuk', notes: 'Stok Awal', qtyIn: 48, qtyOut: 0, balanceAfter: 48, batch: 'AML-2601', expiryDate: edFar1, staffName: 'apt. Budi Santoso, S.Farm' },
      { id: 'MOV-1000002', date: d7, timestamp: d7 + 'T10:00:00.000Z', medicineId: 'med-aml-10', medicineName: 'Amlodipin Tablet 10 mg', ref: 'FAK-ENS-2026-881', type: 'Masuk', notes: 'Terima PT Enseval Putera Megatrading', qtyIn: 50, qtyOut: 0, balanceAfter: 98, batch: 'AML-2609', expiryDate: edFar2, supplier: 'PT Enseval Putera Megatrading', staffName: 'apt. Budi Santoso, S.Farm' },
      { id: 'MOV-1000003', date: today, timestamp: today + 'T09:15:00.000Z', medicineId: 'med-aml-10', medicineName: 'Amlodipin Tablet 10 mg', ref: transactions[0].id, type: 'Keluar', notes: 'Kasir Ibu Siti Aminah (Resep)', qtyIn: 0, qtyOut: 2, balanceAfter: 96, batch: 'AML-2601', expiryDate: edFar1, staffName: 'apt. Budi Santoso, S.Farm' },
      { id: 'MOV-1000004', date: d14, timestamp: d14 + 'T08:05:00.000Z', medicineId: 'med-pct-500', medicineName: 'Paracetamol Tablet 500 mg', ref: 'AWAL', type: 'Masuk', notes: 'Stok Awal', qtyIn: 74, qtyOut: 0, balanceAfter: 74, batch: 'PCT-2511', expiryDate: edFar1, staffName: 'apt. Budi Santoso, S.Farm' },
      { id: 'MOV-1000005', date: d14, timestamp: d14 + 'T11:00:00.000Z', medicineId: 'med-pct-500', medicineName: 'Paracetamol Tablet 500 mg', ref: 'FAK-KF-2026-340', type: 'Masuk', notes: 'Terima PT Kimia Farma Trading & Dist.', qtyIn: 60, qtyOut: 0, balanceAfter: 134, batch: 'PCT-2605', expiryDate: edFar3, supplier: 'PT Kimia Farma Trading & Dist.', staffName: 'apt. Budi Santoso, S.Farm' },
      { id: 'MOV-1000006', date: d3, timestamp: d3 + 'T16:40:00.000Z', medicineId: 'med-pct-500', medicineName: 'Paracetamol Tablet 500 mg', ref: transactions[3].id, type: 'Keluar', notes: 'Kasir Dewi Lestari', qtyIn: 0, qtyOut: 10, balanceAfter: 124, batch: 'PCT-2511', expiryDate: edFar1, staffName: 'Siti Rahma (TTK)' }
    ];

    const returns = [
      {
        id: 'RET-' + d3.replace(/-/g, '') + '-01', returnNo: 'RET-' + d3.replace(/-/g, '') + '-01',
        type: 'Retur Penjualan', returnType: 'Retur Penjualan', refNo: transactions[3].id, date: d3,
        medicineId: 'med-znk-20', medicineName: 'Zink Tablet 20 mg', sku: 'OBT-0004',
        qty: 1, sourceQty: 1, sourceUnit: 'Strip', sellUnit: 'Strip', buyPrice: 4800,
        value: 7000, totalValue: 7000, reason: 'Pasien ganti sediaan sirup', status: 'Selesai', cashier: 'Siti Rahma (TTK)'
      }
    ];

    const expenses = [
      { id: 'EXP-001', date: d7, category: 'Listrik & Air', title: 'Token Listrik Apotek & Kulkas Vaksin', amount: 350000, notes: 'PLN Pascabayar' },
      { id: 'EXP-002', date: d3, category: 'ATK & Kemasan', title: 'Kertas Thermal 80mm & Plastik Klip Obat', amount: 145000, notes: 'Pembelian operasional' }
    ];

    const stockOpnames = [
      { id: 'SO-' + d7.replace(/-/g, '') + '-01', date: d7, medicineId: 'med-ctz-10', sku: 'OBT-0006', medicineName: 'Cetirizine Tablet 10 mg', systemStock: 60, physicalStock: 58.5, variance: -1.5, buyPrice: 3800, valueImpact: -5700, status: 'Tersesuaikan', officer: 'apt. Budi Santoso, S.Farm', notes: 'Pecahan blister' }
    ];

    const priceHistory = [
      { id: 'PH-001', date: d7 + ' 10:05:00', medicineId: 'med-aml-10', sku: 'OBT-0001', medicineName: 'Amlodipin Tablet 10 mg', oldBuyPrice: 9000, newBuyPrice: 9500, oldSellPrice: 12500, newSellPrice: 13500, diff: 1000, source: 'Penerimaan PBF (FAK-ENS-2026-881)', staff: 'apt. Budi Santoso, S.Farm' },
      { id: 'PH-002', date: d14 + ' 11:02:00', medicineId: 'med-amx-500', sku: 'OBT-0003', medicineName: 'Amoxicillin Kaplet 500 mg', oldBuyPrice: 6500, newBuyPrice: 7000, oldSellPrice: 9500, newSellPrice: 10000, diff: 500, source: 'Penerimaan PBF (FAK-KF-2026-340)', staff: 'apt. Budi Santoso, S.Farm' }
    ];

    return {
      theme: 'light',
      settings: {
        storeName: 'Apotek Demo Kasirku',
        storeCity: 'Bandung',
        storeAddress: 'Jl. Kesehatan No. 24, Bandung • Telp/WA: 0812-3456-7890',
        apotekerName: 'apt. Budi Santoso, S.Farm',
        siaNumber: '442/012/SIA/2025',
        sipaNumber: '19950214/SIPA/2024',
        receiptFooter: 'Terima kasih atas kunjungan Anda. Semoga lekas sembuh.',
        receiptPaperSize: '80mm',
        customLogo: '',
        lockEnabled: false,
        lockPassword: '',
        hasLockPassword: true,
        isDefaultAdminPin: true,
        cashierPin: '',
        hasCashierPin: true,
        pinHint: 'Demo PIN Admin: admin | Kasir: 1234',
        ppnPct: 11,
        pphFinalPct: 0.5,
        pnlIncludeSoVariance: false,
        requireOpenShift: false,
        cashierAllowedViews: ['dashboard', 'stock-card', 'receiving'],
        ttkStaff: ['apt. Budi Santoso, S.Farm', 'Siti Rahma (TTK)'],
        ttkStaffEntries: [
          { name: 'apt. Budi Santoso, S.Farm', note: 'Apoteker Penanggung Jawab' },
          { name: 'Siti Rahma (TTK)', note: 'Tenaga Teknis Kefarmasian' }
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
        lastBackupAt: today,
        backupDir: 'C:\\aplikasi apotek\\backups',
        backupReminderDays: 0
      },
      liveSoSession: null,
      suppliers,
      categories,
      medicines,
      transactions,
      stockOpnames,
      purchaseOrders,
      receivings,
      stockMovements,
      returns,
      expenses,
      stockDestructions: [],
      priceHistory
    };
  }

  function createSeedExtra() {
    const today = isoDateOffset(0);
    const yest = isoDateOffset(-1);
    const d3 = isoDateOffset(-3);
    return {
      role: 'admin',
      adminPin: 'admin',
      cashierPin: '1234',
      customers: [
        { id: 'CUST-001', code: 'PLG-0001', name: 'Ibu Siti Aminah', phone: '081234509876', address: 'Jl. Melati No. 14, Bandung', birth_date: '1978-04-12', allergies: 'Penisilin / Amoxicillin', notes: 'Pasien hipertensi rutin', is_active: 1, created_at: d3 + 'T09:00:00', updated_at: today + 'T09:15:00' },
        { id: 'CUST-002', code: 'PLG-0002', name: 'Bpk. Rahmat Hidayat', phone: '081398761234', address: 'Komp. Antapani Asri Blok B3', birth_date: '1985-08-21', allergies: '', notes: 'Pelanggan tetap', is_active: 1, created_at: d3 + 'T10:00:00', updated_at: today + 'T11:05:00' },
        { id: 'CUST-003', code: 'PLG-0003', name: 'Klinik Pratama Sehat', phone: '081522334455', address: 'Jl. Buah Batu No. 88, Bandung', birth_date: '', allergies: '', notes: 'Pembelian tempo 14 hari', is_active: 1, created_at: yest + 'T14:00:00', updated_at: yest + 'T14:30:00' },
        { id: 'CUST-004', code: 'PLG-0004', name: 'Dewi Lestari', phone: '082111223344', address: 'Jl. Cikutra No. 55, Bandung', birth_date: '1993-11-05', allergies: 'Sulfa', notes: '', is_active: 1, created_at: d3 + 'T16:40:00', updated_at: d3 + 'T16:40:00' }
      ],
      mutations: [
        {
          id: 'MUT-001', doc_no: 'MTK-' + d3.replace(/-/g, '') + '-001', direction: 'keluar', date: d3,
          partner_pharmacy: 'Apotek Mitra Sehat Cabang 2', partner_address: 'Jl. Cimahi Raya No. 18', partner_phone: '081222110099',
          reason: 'Transfer stok antar cabang', sender_name: 'apt. Budi Santoso, S.Farm', receiver_name: 'apt. Rina',
          status: 'Selesai', notes: 'Pengiriman kurir internal', created_at: d3 + ' 13:00:00',
          items: [{ medicine_id: 'med-pct-500', sku: 'OBT-0002', medicine_name: 'Paracetamol Tablet 500 mg', batch: 'PCT-2511', expiry_date: isoDateOffset(340), qty: 5, unit: 'Strip', buy_price: 3200, subtotal: 16000 }]
        }
      ],
      shifts: [
        {
          id: 'SHF-' + today.replace(/-/g, '') + '-01', shift_name: 'Pagi', employee_name: 'apt. Budi Santoso, S.Farm',
          start_time: today + ' 08:00:00', end_time: '', opening_cash: 200000, closing_cash: null,
          status: 'open', notes: 'Shift demo aktif hari ini'
        }
      ],
      shiftConfig: {
        shifts: [
          { name: 'Pagi', start: '07:00', end: '14:00' },
          { name: 'Siang', start: '14:00', end: '21:00' },
          { name: 'Malam', start: '21:00', end: '07:00' }
        ]
      },
      targetOmset: {
        fixed_cost: 6500000, target_profit: 8500000, margin_pct: 28, work_days: 26, pph_final_pct: 0.5
      },
      auditLogs: [
        { id: 'AUD-1', ts: today + ' 08:00:00', actor: 'apt. Budi Santoso, S.Farm', action: 'BUKA SHIFT', detail: 'Shift Pagi dimulai dengan kas awal Rp 200.000', module: 'Shift', severity: 'Info' },
        { id: 'AUD-2', ts: today + ' 09:15:00', actor: 'apt. Budi Santoso, S.Farm', action: 'PENJUALAN RESEP', detail: 'Transaksi Resep Ibu Siti Aminah Rp 53.000', module: 'Penjualan', severity: 'Info' }
      ]
    };
  }

  function loadDemoState() {
    try {
      const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && Array.isArray(parsed.medicines)) return parsed;
      }
    } catch (_) {}
    const seeded = createSeedState();
    saveDemoState(seeded);
    return seeded;
  }

  function saveDemoState(st) {
    try { window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(st)); } catch (_) {}
  }

  function loadDemoExtra() {
    try {
      const raw = window.localStorage.getItem(DEMO_EXTRA_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (_) {}
    const seeded = createSeedExtra();
    saveDemoExtra(seeded);
    return seeded;
  }

  function saveDemoExtra(ex) {
    try { window.localStorage.setItem(DEMO_EXTRA_KEY, JSON.stringify(ex)); } catch (_) {}
  }

  window.resetGitHubDemoData = function () {
    try {
      window.localStorage.removeItem(DEMO_STORAGE_KEY);
      window.localStorage.removeItem(DEMO_EXTRA_KEY);
      window.sessionStorage.removeItem('apotek_session_unlocked');
      window.sessionStorage.removeItem('apotek_session_role');
    } catch (_) {}
    window.location.reload();
  };

  function makeJsonResp(obj, status = 200) {
    return new Response(JSON.stringify(obj), {
      status,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  }

  function computeDashboardKpi(st, ex) {
    const today = isoDateOffset(0);
    const ym = today.slice(0, 7);
    const txs = (st.transactions || []).filter(t => t && !isVoidStatus(t.status));
    const rets = (st.returns || []).filter(r => r && !isVoidStatus(r.status) && String(r.type || r.returnType || 'Retur Penjualan').toLowerCase().includes('jual'));
    let omsetToday = 0, todayTxCount = 0, omsetMonth = 0, hppMonth = 0, arUnpaidTotal = 0, arUnpaidCount = 0;
    txs.forEach(t => {
      const d = String(t.date || '').slice(0, 10);
      const tot = Number(t.total) || 0;
      const hpp = Number(t.hppTotal) || 0;
      if (d === today) { omsetToday += tot; todayTxCount += 1; }
      if (d.startsWith(ym)) { omsetMonth += tot; hppMonth += hpp; }
      if (String(t.paymentMethod || '').toLowerCase() === 'piutang') {
        const rem = Math.max(0, tot - (Number(t.paidAmount) || 0));
        if (rem > 0.5) { arUnpaidTotal += rem; arUnpaidCount += 1; }
      }
    });
    rets.forEach(r => {
      const d = String(r.date || '').slice(0, 10);
      const val = Number(r.totalValue ?? r.value) || 0;
      const hpp = (Number(r.qty) || 0) * (Number(r.buyPrice) || 0);
      if (d === today) omsetToday = Math.max(0, omsetToday - val);
      if (d.startsWith(ym)) { omsetMonth = Math.max(0, omsetMonth - val); hppMonth = Math.max(0, hppMonth - hpp); }
    });
    const expMonth = (st.expenses || []).filter(e => String(e.date || '').startsWith(ym)).reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const labaMonth = omsetMonth - hppMonth;
    const pphPct = Number(st.settings?.pphFinalPct) || 0;
    const pphMonth = Math.round(omsetMonth * pphPct / 100);
    const labaBersihMonth = labaMonth - expMonth - pphMonth;
    let stockVal = 0;
    (st.medicines || []).forEach(m => { stockVal += Math.max(0, Number(m.stock) || 0) * Math.max(0, Number(m.buyPrice) || 0); });
    let apUnpaidTotal = 0, apUnpaidCount = 0, apUrgentCount = 0;
    const soonIso = isoDateOffset(7);
    (st.receivings || []).forEach(r => {
      const pst = String(r.paymentStatus || '').toLowerCase();
      if (pst === 'tempo' || pst === 'sebagian' || pst === 'belum lunas') {
        const rem = Math.max(0, (Number(r.totalPurchaseValue) || 0) - (Number(r.paidAmount) || 0));
        if (rem > 0.5) {
          apUnpaidTotal += rem;
          apUnpaidCount += 1;
          if (r.dueDate && String(r.dueDate).slice(0, 10) <= soonIso) apUrgentCount += 1;
        }
      }
    });
    const openShift = (ex.shifts || []).find(s => String(s.status || '').toLowerCase() === 'open') || null;
    return {
      ok: true, today, omsetToday, todayTxCount, omsetMonth, hppMonth, labaMonth,
      expensesMonth: expMonth, rugiBapMonth: 0, soVarianceMonth: 0,
      pphFinalPct: pphPct, pphFinalMonth: pphMonth, pnlIncludeSoVariance: false,
      labaBersihMonth, stockValueHpp: Math.round(stockVal), totalSku: (st.medicines || []).length,
      apUnpaidTotal, apUnpaidCount, apUrgentCount, arUnpaidTotal, arUnpaidCount,
      activeShift: openShift ? { id: openShift.id, shift_name: openShift.shift_name, employee_name: openShift.employee_name, start_time: openShift.start_time } : null
    };
  }

  function buildReportV2Response(tab, params, st, ex) {
    const txs = (st.transactions || []).filter(t => t && !isVoidStatus(t.status));
    const meds = st.medicines || [];
    const rcvs = st.receivings || [];
    const pos = st.purchaseOrders || [];
    const exps = st.expenses || [];
    const rets = (st.returns || []).filter(r => r && !isVoidStatus(r.status));
    const sumOmset = txs.reduce((s, t) => s + (Number(t.total) || 0), 0);
    const sumHpp = txs.reduce((s, t) => s + (Number(t.hppTotal) || 0), 0);
    const sumExp = exps.reduce((s, e) => s + (Number(e.amount) || 0), 0);

    if (tab === 'nota' || tab === 'resep') {
      const list = tab === 'resep' ? txs.filter(t => t.prescription?.isPrescription) : txs;
      return {
        ok: true, title: tab === 'resep' ? 'Laporan Penjualan Resep' : 'Laporan Penjualan Per Nota',
        subtitle: 'Data interaktif mode demo GitHub Pages', total: list.length,
        cards: [
          { label: 'Jumlah Transaksi', value: fmtInt(list.length), tone: 'brand' },
          { label: 'Total Omset', value: fmtRp(list.reduce((s, t) => s + (Number(t.total) || 0), 0)), tone: 'emerald' },
          { label: 'Total HPP', value: fmtRp(list.reduce((s, t) => s + (Number(t.hppTotal) || 0), 0)) },
          { label: 'Estimasi Laba Kotor', value: fmtRp(list.reduce((s, t) => s + ((Number(t.total) || 0) - (Number(t.hppTotal) || 0)), 0)), tone: 'emerald' }
        ],
        headers: [
          { key: 'date_fmt', label: 'Tanggal' }, { key: 'invoice_no', label: 'No. Nota' },
          { key: 'customer', label: 'Pelanggan' }, { key: 'payment_method', label: 'Metode', align: 'center' },
          { key: 'total', label: 'Total', kind: 'money', align: 'right' },
          { key: 'profit', label: 'Laba Kotor', kind: 'money', align: 'right' },
          { key: 'status', label: 'Status', kind: 'badge', align: 'center' }
        ],
        rows: list.map(t => ({
          id: t.id, date_fmt: fmtDateId(t.date), invoice_no: t.id, customer: t.customer || 'Umum',
          payment_method: t.paymentMethod || 'Tunai', total: Number(t.total) || 0,
          profit: (Number(t.total) || 0) - (Number(t.hppTotal) || 0), status: t.status || 'Selesai'
        })),
        totals_row: { date_fmt: 'TOTAL', total: list.reduce((s, t) => s + (Number(t.total) || 0), 0), profit: list.reduce((s, t) => s + ((Number(t.total) || 0) - (Number(t.hppTotal) || 0)), 0) }
      };
    }
    if (tab === 'item') {
      const map = new Map();
      txs.forEach(t => (t.items || []).forEach(it => {
        if (!it || it.isServiceFee) return;
        const cur = map.get(it.sku || it.name) || { sku: it.sku || '-', name: it.name || '-', qty: 0, omset: 0, hpp: 0 };
        cur.qty += Number(it.qty) || 0;
        cur.omset += Math.round((Number(it.qty) || 0) * (Number(it.sellPrice) || 0));
        cur.hpp += Math.round((Number(it.qty) || 0) * (Number(it.buyPrice) || 0));
        map.set(it.sku || it.name, cur);
      }));
      const rows = Array.from(map.values()).map(r => ({ ...r, profit: r.omset - r.hpp })).sort((a, b) => b.omset - a.omset);
      return {
        ok: true, title: 'Laporan Penjualan Per Item Obat', subtitle: 'Rekap per SKU (Mode Demo)', total: rows.length,
        cards: [
          { label: 'SKU Terjual', value: fmtInt(rows.length), tone: 'brand' },
          { label: 'Total Omset', value: fmtRp(rows.reduce((s, r) => s + r.omset, 0)), tone: 'emerald' },
          { label: 'Total Laba', value: fmtRp(rows.reduce((s, r) => s + r.profit, 0)), tone: 'emerald' }
        ],
        headers: [
          { key: 'sku', label: 'SKU' }, { key: 'name', label: 'Nama Obat' },
          { key: 'qty', label: 'Qty Terjual', kind: 'int', align: 'right' },
          { key: 'omset', label: 'Omset', kind: 'money', align: 'right' },
          { key: 'hpp', label: 'HPP', kind: 'money', align: 'right' },
          { key: 'profit', label: 'Laba', kind: 'money', align: 'right' }
        ],
        rows
      };
    }
    if (tab === 'rekap_stok' || tab === 'batch_fefo') {
      const rows = meds.map(m => ({
        sku: m.sku, name: m.name, category: m.category, batch: m.batch || '-',
        expiry_fmt: fmtDateId(m.expiryDate), stock: Number(m.stock) || 0,
        buy_price: Number(m.buyPrice) || 0, nilai_hpp: Math.round((Number(m.stock) || 0) * (Number(m.buyPrice) || 0)),
        status: (Number(m.stock) || 0) <= 0 ? 'Habis' : ((Number(m.stock) || 0) <= (Number(m.minStock) || 0) ? 'Menipis' : 'Aman')
      }));
      return {
        ok: true, title: tab === 'batch_fefo' ? 'Laporan Batch & FEFO' : 'Rekapitulasi Stok & Valuasi HPP',
        subtitle: 'Data stok real-time mode demo', total: rows.length,
        cards: [
          { label: 'Total SKU', value: fmtInt(rows.length), tone: 'brand' },
          { label: 'Total Nilai Aset (HPP)', value: fmtRp(rows.reduce((s, r) => s + r.nilai_hpp, 0)), tone: 'emerald' }
        ],
        headers: [
          { key: 'sku', label: 'SKU' }, { key: 'name', label: 'Nama Obat' }, { key: 'batch', label: 'Batch' },
          { key: 'expiry_fmt', label: 'ED', align: 'center' }, { key: 'stock', label: 'Stok', kind: 'int', align: 'right' },
          { key: 'nilai_hpp', label: 'Nilai HPP', kind: 'money', align: 'right' }, { key: 'status', label: 'Status', kind: 'badge', align: 'center' }
        ],
        rows
      };
    }
    if (tab === 'hutang_pbf' || tab === 'penerimaan' || tab === 'rekap_pbf_pajak') {
      const list = tab === 'hutang_pbf' ? rcvs.filter(r => Math.max(0, (Number(r.totalPurchaseValue) || 0) - (Number(r.paidAmount) || 0)) > 0) : rcvs;
      const rows = list.map(r => {
        const tot = Number(r.totalPurchaseValue) || 0;
        const paid = r.paymentStatus === 'Lunas' ? tot : (Number(r.paidAmount) || 0);
        const rem = Math.max(0, tot - paid);
        return {
          id: r.id, date_fmt: fmtDateId(r.date), invoice_no: r.invoiceNo || r.id, supplier: r.supplier || '-',
          due_date_fmt: fmtDateId(r.dueDate), total: tot, paid, remaining: rem,
          status: rem <= 0 ? 'Lunas' : (paid > 0 ? 'Sebagian' : 'Tempo'),
          overdue: Boolean(r.dueDate && r.dueDate < isoDateOffset(0) && rem > 0)
        };
      });
      return {
        ok: true, title: tab === 'hutang_pbf' ? 'Laporan Hutang PBF (AP)' : 'Laporan Penerimaan & Faktur PBF',
        subtitle: 'Data pembelian & jatuh tempo (Mode Demo)', total: rows.length,
        meta: tab === 'hutang_pbf' ? { rowAction: 'ap_payment' } : {},
        cards: [
          { label: 'Jumlah Faktur', value: fmtInt(rows.length), tone: 'brand' },
          { label: 'Total Nilai', value: fmtRp(rows.reduce((s, r) => s + r.total, 0)) },
          { label: 'Sisa Hutang', value: fmtRp(rows.reduce((s, r) => s + r.remaining, 0)), tone: 'rose' }
        ],
        headers: [
          { key: 'date_fmt', label: 'Tanggal' }, { key: 'invoice_no', label: 'No. Faktur' },
          { key: 'supplier', label: 'PBF / Supplier' }, { key: 'due_date_fmt', label: 'Jatuh Tempo', align: 'center' },
          { key: 'total', label: 'Total Faktur', kind: 'money', align: 'right' },
          { key: 'paid', label: 'Terbayar', kind: 'money', align: 'right' },
          { key: 'remaining', label: 'Sisa', kind: 'money', align: 'right' },
          { key: 'status', label: 'Status', kind: 'badge', align: 'center' }
        ],
        rows
      };
    }
    if (tab === 'piutang') {
      const rows = txs.filter(t => String(t.paymentMethod || '').toLowerCase() === 'piutang').map(t => {
        const tot = Number(t.total) || 0;
        const paid = Number(t.paidAmount) || 0;
        return {
          id: t.id, date_fmt: fmtDateId(t.date), invoice_no: t.id, customer: t.customer || 'Umum',
          total: tot, paid, remaining: Math.max(0, tot - paid), status: t.status || 'Belum Lunas'
        };
      });
      return {
        ok: true, title: 'Laporan Piutang Pelanggan (AR)', subtitle: 'Klik Bayar untuk simulasi pelunasan',
        total: rows.length, meta: { rowAction: 'ar_payment' },
        cards: [
          { label: 'Nota Piutang', value: fmtInt(rows.length), tone: 'brand' },
          { label: 'Sisa Piutang', value: fmtRp(rows.reduce((s, r) => s + r.remaining, 0)), tone: 'rose' }
        ],
        headers: [
          { key: 'date_fmt', label: 'Tanggal' }, { key: 'invoice_no', label: 'No. Nota' },
          { key: 'customer', label: 'Pelanggan' }, { key: 'total', label: 'Total', kind: 'money', align: 'right' },
          { key: 'paid', label: 'Terbayar', kind: 'money', align: 'right' },
          { key: 'remaining', label: 'Sisa Piutang', kind: 'money', align: 'right' },
          { key: 'status', label: 'Status', kind: 'badge', align: 'center' }
        ],
        rows
      };
    }
    if (tab === 'laba_bersih' || tab === 'kas' || tab === 'neraca') {
      const gp = sumOmset - sumHpp;
      const np = gp - sumExp;
      const rows = [
        { pos: 'Pendapatan Penjualan Bersih', nilai: sumOmset, ket: `${txs.length} transaksi aktif` },
        { pos: 'Harga Pokok Penjualan (HPP)', nilai: -sumHpp, ket: 'Berdasarkan HPP FEFO per batch' },
        { pos: 'Laba Kotor (Gross Profit)', nilai: gp, ket: sumOmset > 0 ? `Margin ${(gp / sumOmset * 100).toFixed(1)}%` : '-' },
        { pos: 'Total Biaya Operasional', nilai: -sumExp, ket: `${exps.length} pos biaya` },
        { pos: 'Laba Bersih Operasional', nilai: np, ket: 'Estimasi bersih (Mode Demo)' }
      ];
      return {
        ok: true, title: tab === 'neraca' ? 'Ringkasan Neraca Apotek' : (tab === 'kas' ? 'Laporan Arus Kas' : 'Laporan Laba Rugi (P&L)'),
        subtitle: 'Kalkulasi otomatis dari data demo', total: rows.length,
        cards: [
          { label: 'Omset', value: fmtRp(sumOmset), tone: 'brand' },
          { label: 'Laba Kotor', value: fmtRp(gp), tone: 'emerald' },
          { label: 'Biaya Ops', value: fmtRp(sumExp), tone: 'rose' },
          { label: 'Laba Bersih', value: fmtRp(np), tone: np >= 0 ? 'emerald' : 'rose' }
        ],
        headers: [
          { key: 'pos', label: 'Komponen Keuangan' },
          { key: 'nilai', label: 'Nominal', kind: 'money', align: 'right' },
          { key: 'ket', label: 'Keterangan' }
        ],
        rows
      };
    }
    if (tab === 'audit_log') {
      const logs = ex.auditLogs || [];
      return {
        ok: true, title: 'Log Audit Aktivitas', subtitle: 'Rekam jejak operasional (Mode Demo)', total: logs.length,
        cards: [{ label: 'Total Log', value: fmtInt(logs.length), tone: 'brand' }],
        headers: [
          { key: 'ts', label: 'Waktu' }, { key: 'actor', label: 'Petugas' },
          { key: 'action', label: 'Aksi', kind: 'badge', align: 'center' }, { key: 'detail', label: 'Keterangan' }
        ],
        rows: logs
      };
    }
    const fallbackRows = tab === 'sp'
      ? pos.map(p => ({ col1: fmtDateId(p.date), col2: p.spNo || p.id, col3: p.supplier || '-', col4: (p.items || []).length, col5: p.status || '-' }))
      : tab === 'retur_batal' || tab === 'retur_pbf'
        ? rets.map(r => ({ col1: fmtDateId(r.date), col2: r.returnNo || r.id, col3: r.medicineName || '-', col4: Number(r.qty) || 0, col5: r.type || '-' }))
        : tab === 'rekap_shift'
          ? (ex.shifts || []).map(s => ({ col1: s.start_time, col2: s.shift_name, col3: s.employee_name, col4: Number(s.opening_cash) || 0, col5: s.status }))
          : (st.stockMovements || []).slice(0, 30).map(m => ({ col1: fmtDateId(m.date), col2: m.ref || '-', col3: m.medicineName || '-', col4: Number(m.balanceAfter) || 0, col5: m.type || '-' }));
    return {
      ok: true, title: 'Laporan: ' + tab.replace(/_/g, ' ').toUpperCase(), subtitle: 'Pratinjau interaktif mode demo',
      total: fallbackRows.length,
      cards: [{ label: 'Jumlah Baris', value: fmtInt(fallbackRows.length), tone: 'brand' }],
      headers: [
        { key: 'col1', label: 'Tanggal / Waktu' }, { key: 'col2', label: 'Referensi' },
        { key: 'col3', label: 'Uraian' }, { key: 'col4', label: 'Nilai / Qty', kind: 'int', align: 'right' },
        { key: 'col5', label: 'Status', kind: 'badge', align: 'center' }
      ],
      rows: fallbackRows
    };
  }

  function buildAnalysisV2Response(tab, st) {
    const txs = (st.transactions || []).filter(t => t && !isVoidStatus(t.status));
    const itemMap = new Map();
    txs.forEach(t => (t.items || []).forEach(it => {
      if (!it || it.isServiceFee) return;
      const k = it.sku || it.name;
      const cur = itemMap.get(k) || { sku: it.sku || '-', name: it.name || '-', qty: 0, omset: 0, hpp: 0 };
      cur.qty += Number(it.qty) || 0;
      cur.omset += Math.round((Number(it.qty) || 0) * (Number(it.sellPrice) || 0));
      cur.hpp += Math.round((Number(it.qty) || 0) * (Number(it.buyPrice) || 0));
      itemMap.set(k, cur);
    }));
    const list = Array.from(itemMap.values()).sort((a, b) => b.omset - a.omset);
    const totalOmset = list.reduce((s, r) => s + r.omset, 0) || 1;
    let cum = 0;
    const rows = list.map(r => {
      const share = (r.omset / totalOmset) * 100;
      cum += share;
      const profit = r.omset - r.hpp;
      const margin = r.omset > 0 ? (profit / r.omset) * 100 : 0;
      return {
        sku: r.sku, name: r.name, qty: r.qty, omset: r.omset, profit, margin,
        share, kelas: cum <= 80 ? 'Kelas A' : (cum <= 95 ? 'Kelas B' : 'Kelas C')
      };
    });
    return {
      ok: true, title: 'Analisis ' + tab.replace(/_/g, ' ').toUpperCase() + ' (Demo)',
      total: rows.length,
      cards: [
        { label: 'Total Omset Periode', value: fmtRp(list.reduce((s, r) => s + r.omset, 0)), tone: 'brand' },
        { label: 'Total Laba Kotor', value: fmtRp(rows.reduce((s, r) => s + r.profit, 0)), tone: 'emerald' },
        { label: 'Produk Dianalisis', value: fmtInt(rows.length) }
      ],
      chart: {
        type: 'bar',
        title: 'Top Kontribusi Omset Produk (Mode Demo)',
        labels: rows.slice(0, 8).map(r => r.name.slice(0, 18)),
        values: rows.slice(0, 8).map(r => r.omset)
      },
      headers: [
        { key: 'sku', label: 'SKU' }, { key: 'name', label: 'Nama Produk' },
        { key: 'qty', label: 'Qty', kind: 'int', align: 'right' },
        { key: 'omset', label: 'Omset', kind: 'money', align: 'right' },
        { key: 'profit', label: 'Laba', kind: 'money', align: 'right' },
        { key: 'margin', label: 'Margin', kind: 'pct', align: 'right' },
        { key: 'kelas', label: 'Kelas ABC', kind: 'badge', align: 'center' }
      ],
      rows
    };
  }

  function buildDefektaResponse(st) {
    const meds = st.medicines || [];
    const rows = [];
    let cntHabis = 0, cntKritis = 0, cntMin = 0, estCost = 0;
    meds.forEach(m => {
      const stk = Number(m.stock) || 0;
      const mn = Number(m.minStock) || 0;
      const mx = Number(m.maxStock) || Math.max(mn * 3, 30);
      if (stk <= mn) {
        const status = stk <= 0 ? 'HABIS' : (stk <= mn * 0.5 ? 'KRITIS' : 'MENIPIS');
        if (status === 'HABIS') cntHabis++;
        else if (status === 'KRITIS') cntKritis++;
        else cntMin++;
        const suggest = Math.max(1, Math.ceil(mx - stk));
        const bp = Number(m.buyPrice) || 0;
        estCost += suggest * bp;
        rows.push({
          id: m.id, medicine_id: m.id, sku: m.sku, name: m.name, category: m.category,
          unit: m.unit || 'Strip', purchase_unit: m.purchaseUnit || 'Box', unit_conversion: Number(m.unitConversion) || 1,
          stock: stk, min_stock: mn, max_stock: mx, avg_daily: 1.2, doc_days: stk > 0 ? Math.round(stk / 1.2) : 0,
          suggest_qty: suggest, buy_price: bp, est_cost: suggest * bp, status, abc_class: 'A',
          best_supplier: 'PT Enseval Putera Megatrading', best_price: bp
        });
      }
    });
    const today = isoDateOffset(0);
    return {
      ok: true,
      summary: {
        total_defekta: rows.length, cnt_habis: cntHabis, cnt_kritis: cntKritis, cnt_min: cntMin,
        cnt_a: rows.length, cnt_b: 0, cnt_c: 0, cnt_dead: 0,
        est_total_cost: estCost, est_savings_3m: Math.round(estCost * 0.04), total_meds_scanned: meds.length
      },
      rows,
      pbf_compare_rows: [
        { medicine_name: 'Amlodipin Tablet 10 mg', supplier: 'PT Enseval Putera Megatrading', min_price: 9500, avg_price: 9650, last_price: 9500, count: 2, last_date_fmt: fmtDateId(isoDateOffset(-7)), status: 'TERMURAH' },
        { medicine_name: 'Paracetamol Tablet 500 mg', supplier: 'PT Kimia Farma Trading & Dist.', min_price: 3200, avg_price: 3250, last_price: 3200, count: 2, last_date_fmt: fmtDateId(isoDateOffset(-14)), status: 'TERMURAH' }
      ],
      options: {
        categories: [...new Set(meds.map(m => m.category).filter(Boolean))],
        suppliers: (st.suppliers || []).map(s => s.name)
      },
      meta: {
        sales_start: isoDateOffset(-30), sales_end: today,
        sales_start_fmt: fmtDateId(isoDateOffset(-30)), sales_end_fmt: fmtDateId(today),
        rcv_start_90: isoDateOffset(-90), rcv_end_90: today,
        rcv_start_90_fmt: fmtDateId(isoDateOffset(-90)), rcv_end_90_fmt: fmtDateId(today),
        sales_days: 30, threshold_days: 7, lead_days: 3, safety_days: 2, cycle_days: 14
      }
    };
  }

  function applyDeltaToDemoState(st, ex, payload) {
    if (!payload || typeof payload !== 'object') return st;
    if (payload.resetAll) {
      st = {
        ...st,
        liveSoSession: null, suppliers: [], medicines: [], transactions: [],
        stockOpnames: [], purchaseOrders: [], receivings: [], stockMovements: [],
        returns: [], expenses: [], stockDestructions: [], priceHistory: []
      };
    }
    const cols = ['suppliers', 'categories', 'medicines', 'transactions', 'purchaseOrders', 'receivings', 'stockOpnames', 'stockMovements', 'returns', 'expenses', 'stockDestructions', 'priceHistory'];
    const ups = payload.upserts || {};
    const dels = payload.deletes || {};
    cols.forEach(col => {
      if (!Array.isArray(st[col])) st[col] = [];
      const delIds = Array.isArray(dels[col]) ? new Set(dels[col].map(String)) : null;
      if (delIds && delIds.size) {
        st[col] = st[col].filter(it => it && !delIds.has(String(it.id)));
      }
      if (Array.isArray(ups[col]) && ups[col].length) {
        const byId = new Map(st[col].map((it, idx) => [String(it?.id ?? idx), idx]));
        ups[col].forEach(it => {
          if (!it || typeof it !== 'object') return;
          const k = String(it.id ?? '');
          if (k && byId.has(k)) {
            st[col][byId.get(k)] = it;
          } else {
            if (col === 'transactions' || col === 'receivings' || col === 'returns' || col === 'expenses') {
              st[col].unshift(it);
            } else {
              st[col].push(it);
            }
          }
        });
      }
    });
    if (payload.meta && typeof payload.meta === 'object') {
      if (payload.meta.theme) st.theme = payload.meta.theme;
      if ('liveSoSession' in payload.meta) st.liveSoSession = payload.meta.liveSoSession;
      if (payload.meta.settings && typeof payload.meta.settings === 'object') {
        const sIn = payload.meta.settings;
        if (sIn.lockPassword) ex.adminPin = String(sIn.lockPassword).trim();
        if (sIn.cashierPin) ex.cashierPin = String(sIn.cashierPin).trim();
        st.settings = { ...(st.settings || {}), ...sIn, lockPassword: '', cashierPin: '' };
      }
    }
    saveDemoState(st);
    saveDemoExtra(ex);
    return st;
  }

  const _origFetch = window.fetch.bind(window);
  window.fetch = async function (input, init = {}) {
    const rawUrl = (typeof input === 'string') ? input : (input && input.url ? input.url : '');
    let urlObj = null;
    try { urlObj = new URL(rawUrl, window.location.origin); } catch (_) { return _origFetch(input, init); }
    const path = urlObj.pathname;
    if (!path.startsWith('/api/')) {
      return _origFetch(input, init);
    }

    const method = String(init.method || 'GET').toUpperCase();
    const qs = Object.fromEntries(urlObj.searchParams.entries());
    let body = {};
    if (init.body && typeof init.body === 'string') {
      try { body = JSON.parse(init.body); } catch (_) { body = {}; }
    }

    let st = loadDemoState();
    let ex = loadDemoExtra();

    if (path === '/api/license/status' || path === '/api/license/verify-online') {
      return makeJsonResp({
        ok: true, activated: true, onlineChecked: true, revoked: false,
        hwid: 'DEMO-WEB-GITHUB', licensedTo: 'Mode Demo Web (excelindonesia.net)',
        maskedKey: 'DEMO-PREVIEW-ONLY', mode: 'demo'
      });
    }
    if (path === '/api/pin/hint') {
      return makeJsonResp({ ok: true, hint: st.settings?.pinHint || 'Demo PIN Admin: admin | Kasir: 1234' });
    }
    if (path === '/api/session/role' && method === 'POST') {
      const reqRole = String(body.role || '').toLowerCase();
      const pin = String(body.pin || '').trim();
      if (reqRole === 'locked') {
        ex.role = 'locked'; saveDemoExtra(ex);
        return makeJsonResp({ ok: true, role: 'locked' });
      }
      if (reqRole === 'auto') {
        if (pin === ex.adminPin) { ex.role = 'admin'; saveDemoExtra(ex); return makeJsonResp({ ok: true, role: 'admin' }); }
        if (pin === ex.cashierPin) { ex.role = 'cashier'; saveDemoExtra(ex); return makeJsonResp({ ok: true, role: 'cashier' }); }
        return makeJsonResp({ ok: false, error: 'PIN salah. (Demo Admin: admin | Kasir: 1234)' }, 403);
      }
      ex.role = reqRole === 'cashier' ? 'cashier' : 'admin';
      saveDemoExtra(ex);
      return makeJsonResp({ ok: true, role: ex.role });
    }
    if (path === '/api/state' && method === 'GET') {
      return makeJsonResp({
        ok: true, exists: true, updatedAt: nowSql(),
        totalRows: (st.medicines || []).length + (st.transactions || []).length,
        backupDir: st.settings?.backupDir || 'Browser LocalStorage (Demo)',
        backendRole: ex.role || 'admin',
        state: st
      });
    }
    if ((path === '/api/delta' || path === '/api/state') && method === 'POST') {
      if (path === '/api/state' && body && body.medicines) {
        st = body; saveDemoState(st);
      } else {
        st = applyDeltaToDemoState(st, ex, body);
      }
      return makeJsonResp({ ok: true, updatedAt: nowSql(), demo: true });
    }
    if (path === '/api/dashboard/kpi') {
      return makeJsonResp(computeDashboardKpi(st, ex));
    }
    if (path === '/api/reports/options') {
      return makeJsonResp({
        ok: true,
        categories: (st.categories || []).map(c => c.name),
        suppliers: (st.suppliers || []).map(s => s.name),
        cashiers: st.settings?.ttkStaff || ['apt. Budi Santoso, S.Farm'],
        doctors: ['dr. Andi Pratama'],
        officers: st.settings?.ttkStaff || ['apt. Budi Santoso, S.Farm'],
        auditUsers: st.settings?.ttkStaff || ['apt. Budi Santoso, S.Farm'],
        shiftEmployees: st.settings?.ttkStaff || ['apt. Budi Santoso, S.Farm'],
        expenseCategories: ['Listrik & Air', 'ATK & Kemasan', 'Gaji Pegawai', 'Sewa Tempat'],
        paymentMethods: ['Tunai', 'QRIS', 'Transfer Bank', 'Debit / Kartu', 'Piutang'],
        latestDataDate: isoDateOffset(0),
        medicines: (st.medicines || []).map(m => ({ id: m.id, sku: m.sku, name: m.name, unit: m.unit, stock: m.stock, buyPrice: m.buyPrice, batch: m.batch, expiryDate: m.expiryDate, batches: m.batches || [] }))
      });
    }
    if (path === '/api/reports/query') {
      return makeJsonResp(buildReportV2Response(qs.tab || 'nota', qs, st, ex));
    }
    if (path === '/api/analysis/options') {
      return makeJsonResp({
        ok: true,
        categories: (st.categories || []).map(c => c.name),
        paymentMethods: ['Tunai', 'QRIS', 'Transfer Bank', 'Debit / Kartu'],
        routineGroups: ['Hipertensi', 'Diabetes', 'Kolesterol', 'Asam Lambung'],
        doctors: ['dr. Andi Pratama'],
        shifts: ['Pagi', 'Siang', 'Sore'],
        latestDataDate: isoDateOffset(0)
      });
    }
    if (path === '/api/analysis/query') {
      return makeJsonResp(buildAnalysisV2Response(qs.tab || 'pareto', st));
    }
    if (path === '/api/defekta') {
      return makeJsonResp(buildDefektaResponse(st));
    }
    if (path === '/api/customers' && method === 'GET') {
      const qLow = String(qs.q || '').toLowerCase().trim();
      const actF = String(qs.status || 'active').toLowerCase();
      let list = (ex.customers || []).filter(c => {
        if (actF === 'active' && !c.is_active) return false;
        if (actF === 'inactive' && c.is_active) return false;
        if (qLow && !(`${c.name} ${c.code} ${c.phone} ${c.allergies}`.toLowerCase().includes(qLow))) return false;
        return true;
      });
      const activeList = (ex.customers || []).filter(c => c.is_active);
      return makeJsonResp({
        ok: true, rows: list,
        pagination: { page: 1, page_size: 25, total: list.length, total_pages: 1 },
        summary: {
          total_active: activeList.length,
          with_phone: activeList.filter(c => c.phone).length,
          with_allergy: activeList.filter(c => c.allergies).length,
          new_this_month: activeList.length,
          total_inactive: (ex.customers || []).length - activeList.length
        }
      });
    }
    if (path === '/api/customers/suggest') {
      const qLow = String(qs.q || '').toLowerCase().trim();
      const rows = (ex.customers || []).filter(c => c.is_active && (!qLow || `${c.name} ${c.phone}`.toLowerCase().includes(qLow))).slice(0, 8);
      return makeJsonResp({ ok: true, items: rows, rows });
    }
    if (path === '/api/customers/detail') {
      const c = (ex.customers || []).find(x => String(x.id) === String(qs.id));
      if (!c) return makeJsonResp({ ok: false, error: 'Pelanggan tidak ditemukan.' }, 404);
      const txs = (st.transactions || []).filter(t => String(t.customer || '').toLowerCase() === String(c.name || '').toLowerCase());
      return makeJsonResp({ ok: true, customer: c, transactions: txs, stats: { tx_count: txs.length, total_spent: txs.reduce((s, t) => s + (Number(t.total) || 0), 0) } });
    }
    if (path === '/api/customers' && method === 'POST') {
      const cid = body.id || ('CUST-' + Date.now());
      const idx = (ex.customers || []).findIndex(x => String(x.id) === String(cid));
      const rec = {
        id: cid, code: body.code || ('PLG-' + String((ex.customers || []).length + 1).padStart(4, '0')),
        name: String(body.name || '').trim() || 'Pelanggan Baru', phone: String(body.phone || '').trim(),
        address: String(body.address || '').trim(), birth_date: String(body.birth_date || '').trim(),
        allergies: String(body.allergies || '').trim(), notes: String(body.notes || '').trim(),
        is_active: 1, created_at: nowSql(), updated_at: nowSql()
      };
      if (idx >= 0) ex.customers[idx] = { ...ex.customers[idx], ...rec };
      else ex.customers.unshift(rec);
      saveDemoExtra(ex);
      return makeJsonResp({ ok: true, customer: rec });
    }
    if (path === '/api/customers/status' && method === 'POST') {
      const c = (ex.customers || []).find(x => String(x.id) === String(body.id));
      if (c) { c.is_active = body.action === 'restore' ? 1 : 0; saveDemoExtra(ex); }
      return makeJsonResp({ ok: true });
    }
    if (path === '/api/customers/sync') {
      return makeJsonResp({ ok: true, synced: (ex.customers || []).length });
    }
    if (path === '/api/mutasi' && method === 'GET') {
      const rows = (ex.mutations || []).map(m => ({
        ...m, date_fmt: fmtDateId(m.date),
        total_items: (m.items || []).length,
        total_qty: (m.items || []).reduce((s, i) => s + (Number(i.qty) || 0), 0),
        total_value: (m.items || []).reduce((s, i) => s + (Number(i.subtotal) || 0), 0)
      }));
      return makeJsonResp({
        ok: true, rows, partners: [{ name: 'Apotek Mitra Sehat Cabang 2', address: 'Jl. Cimahi Raya No. 18', phone: '081222110099' }],
        summary: {
          total_docs: rows.length,
          cnt_keluar: rows.filter(r => r.direction === 'keluar' && !isVoidStatus(r.status)).length,
          cnt_masuk: rows.filter(r => r.direction === 'masuk' && !isVoidStatus(r.status)).length,
          cnt_batal: rows.filter(r => isVoidStatus(r.status)).length,
          qty_keluar: rows.filter(r => r.direction === 'keluar').reduce((s, r) => s + r.total_qty, 0),
          qty_masuk: rows.filter(r => r.direction === 'masuk').reduce((s, r) => s + r.total_qty, 0),
          val_keluar: rows.filter(r => r.direction === 'keluar').reduce((s, r) => s + r.total_value, 0),
          val_masuk: rows.filter(r => r.direction === 'masuk').reduce((s, r) => s + r.total_value, 0)
        }
      });
    }
    if (path === '/api/mutasi/medicines') {
      const qLow = String(qs.q || '').toLowerCase().trim();
      const rows = (st.medicines || []).filter(m => !qLow || `${m.name} ${m.sku}`.toLowerCase().includes(qLow)).slice(0, 20);
      return makeJsonResp({ ok: true, items: rows, rows });
    }
    if (path === '/api/mutasi/detail') {
      const m = (ex.mutations || []).find(x => String(x.id) === String(qs.id));
      return m ? makeJsonResp({ ok: true, mutation: m, items: m.items || [] }) : makeJsonResp({ ok: false, error: 'Tidak ditemukan' }, 404);
    }
    if (path === '/api/mutasi' && method === 'POST') {
      const mid = 'MUT-' + Date.now();
      const dir = String(body.direction || 'keluar').toLowerCase();
      const rec = {
        id: mid, doc_no: (dir === 'masuk' ? 'MTM-' : 'MTK-') + isoDateOffset(0).replace(/-/g, '') + '-' + String((ex.mutations || []).length + 1).padStart(3, '0'),
        direction: dir, date: body.date || isoDateOffset(0), partner_pharmacy: body.partner_pharmacy || 'Apotek Rekanan',
        partner_address: body.partner_address || '', partner_phone: body.partner_phone || '',
        reason: body.reason || 'Mutasi Demo', sender_name: body.sender_name || 'Apoteker', receiver_name: body.receiver_name || '',
        status: 'Selesai', notes: body.notes || '', created_at: nowSql(), items: body.items || []
      };
      ex.mutations.unshift(rec);
      saveDemoExtra(ex);
      return makeJsonResp({ ok: true, id: mid, mutation: rec });
    }
    if (path === '/api/mutasi/void' || path === '/api/mutasi/delete') {
      const m = (ex.mutations || []).find(x => String(x.id) === String(body.id));
      if (m) {
        if (path.endsWith('/delete')) ex.mutations = ex.mutations.filter(x => x !== m);
        else m.status = 'Batal';
        saveDemoExtra(ex);
      }
      return makeJsonResp({ ok: true });
    }
    if (path === '/api/shifts' && method === 'GET') {
      const active = (ex.shifts || []).find(s => String(s.status || '').toLowerCase() === 'open') || null;
      return makeJsonResp({ ok: true, config: ex.shiftConfig, active, shifts: ex.shifts || [] });
    }
    if (path === '/api/shifts/open' && method === 'POST') {
      const rec = {
        id: 'SHF-' + Date.now(), shift_name: body.shiftName || 'Pagi', employee_name: body.employeeName || 'Kasir Demo',
        start_time: nowSql(), end_time: '', opening_cash: Number(body.openingCash) || 0, closing_cash: null,
        status: 'open', notes: body.notes || ''
      };
      ex.shifts.unshift(rec); saveDemoExtra(ex);
      return makeJsonResp({ ok: true, id: rec.id, shift: rec });
    }
    if (path === '/api/shifts/close' && method === 'POST') {
      const sh = (ex.shifts || []).find(s => String(s.id) === String(body.id));
      if (sh) { sh.status = 'closed'; sh.end_time = nowSql(); sh.closing_cash = Number(body.closingCash) || 0; saveDemoExtra(ex); }
      return makeJsonResp({ ok: true });
    }
    if (path === '/api/shifts/delete' && method === 'POST') {
      ex.shifts = (ex.shifts || []).filter(s => String(s.id) !== String(body.id)); saveDemoExtra(ex);
      return makeJsonResp({ ok: true });
    }
    if (path === '/api/shifts/config' && method === 'POST') {
      ex.shiftConfig = body || ex.shiftConfig; saveDemoExtra(ex);
      return makeJsonResp({ ok: true, config: ex.shiftConfig });
    }
    if (path === '/api/target-omset') {
      if (method === 'POST') {
        ex.targetOmset = {
          fixed_cost: Number(body.fixedCost ?? body.fixed_cost ?? ex.targetOmset.fixed_cost) || 6500000,
          target_profit: Number(body.targetProfit ?? body.target_profit ?? ex.targetOmset.target_profit) || 8500000,
          margin_pct: Number(body.grossMarginPct ?? body.margin_pct ?? ex.targetOmset.margin_pct) || 28,
          work_days: Number(body.workingDays ?? body.work_days ?? ex.targetOmset.work_days) || 26,
          pph_final_pct: Number(body.pphFinalPct ?? st.settings?.pphFinalPct) || 0.5
        };
        saveDemoExtra(ex);
      }
      const kpi = computeDashboardKpi(st, ex);
      const cfg = ex.targetOmset;
      const effMargin = Math.max(1, cfg.margin_pct - cfg.pph_final_pct);
      const targetVal = Math.round((cfg.fixed_cost + cfg.target_profit) / (effMargin / 100));
      return makeJsonResp({
        ok: true, month: isoDateOffset(0).slice(0, 7), days_in_month: 31,
        target: targetVal, margin_pct: cfg.margin_pct, work_days: cfg.work_days,
        target_profit: cfg.target_profit, pph_final_pct: cfg.pph_final_pct,
        real_omset: kpi.omsetMonth, real_hpp: kpi.hppMonth, real_gross_profit: kpi.labaMonth,
        actual_margin_pct: kpi.omsetMonth > 0 ? Math.round((kpi.labaMonth / kpi.omsetMonth) * 1000) / 10 : null,
        tx_count: (st.transactions || []).length, expenses: kpi.expensesMonth
      });
    }
    if (path === '/api/smart-search') {
      const q = String(qs.q || '').trim();
      const ql = q.toLowerCase();
      const kpi = computeDashboardKpi(st, ex);
      return makeJsonResp({
        ok: true, q, entityQuery: q,
        summaryCards: [
          { id: 'kpi_omset', title: 'Omset Hari Ini', value: fmtRp(kpi.omsetToday), sub: `${kpi.todayTxCount} transaksi hari ini`, tone: 'emerald', action: { type: 'view', view: 'reports' } },
          { id: 'kpi_stock', title: 'Nilai Aset Stok (HPP)', value: fmtRp(kpi.stockValueHpp), sub: `${kpi.totalSku} SKU obat`, tone: 'brand', action: { type: 'view', view: 'inventory' } },
          { id: 'kpi_ap', title: 'Hutang PBF Belum Lunas', value: fmtRp(kpi.apUnpaidTotal), sub: `${kpi.apUnpaidCount} faktur tempo`, tone: 'amber', action: { type: 'view', view: 'receiving' } }
        ],
        medicines: ql.length >= 2 ? (st.medicines || []).filter(m => `${m.name} ${m.sku} ${m.category}`.toLowerCase().includes(ql)).slice(0, 6) : [],
        transactions: ql.length >= 2 ? (st.transactions || []).filter(t => `${t.id} ${t.customer}`.toLowerCase().includes(ql)).slice(0, 5).map(t => ({ id: t.id, invoiceNo: t.id, date: String(t.date || '').slice(0, 10), customerName: t.customer, paymentMethod: t.paymentMethod, total: t.total, status: t.status })) : [],
        receivings: [], purchaseOrders: [],
        customers: ql.length >= 2 ? (ex.customers || []).filter(c => `${c.name} ${c.phone}`.toLowerCase().includes(ql)).slice(0, 5) : []
      });
    }
    if (path === '/api/reports/ar-payment' && method === 'POST') {
      const tx = (st.transactions || []).find(t => String(t.id) === String(body.id));
      if (tx) {
        const tot = Number(tx.total) || 0;
        const paid = String(body.status || '').toLowerCase() === 'lunas' ? tot : Math.min(tot, Number(body.paid_amount) || 0);
        tx.paidAmount = paid;
        tx.status = paid >= tot ? 'Lunas' : (paid > 0 ? 'Sebagian' : 'Belum Lunas');
        saveDemoState(st);
      }
      return makeJsonResp({ ok: true });
    }
    if (path === '/api/reports/ap-payment' && method === 'POST') {
      const rcv = (st.receivings || []).find(r => String(r.id) === String(body.id));
      if (rcv) {
        const tot = Number(rcv.totalPurchaseValue) || 0;
        const paid = String(body.payment_status || body.status || '').toLowerCase() === 'lunas' ? tot : Math.min(tot, Number(body.paid_amount) || 0);
        rcv.paidAmount = paid;
        rcv.paymentStatus = paid >= tot ? 'Lunas' : (paid > 0 ? 'Sebagian' : 'Tempo');
        saveDemoState(st);
      }
      return makeJsonResp({ ok: true });
    }
    if (path === '/api/audit-logs') {
      if (method === 'POST') {
        ex.auditLogs.unshift({ id: 'AUD-' + Date.now(), ts: nowSql(), actor: body.actor || 'Demo User', action: body.action || 'AKSI', detail: body.detail || '' });
        ex.auditLogs = ex.auditLogs.slice(0, 200);
        saveDemoExtra(ex);
        return makeJsonResp({ ok: true });
      }
      return makeJsonResp({ ok: true, items: ex.auditLogs || [], total: (ex.auditLogs || []).length, limit: 100, offset: 0 });
    }
    if (path === '/api/audit-logs/clear' && method === 'POST') {
      ex.auditLogs = []; saveDemoExtra(ex);
      return makeJsonResp({ ok: true });
    }
    if (path === '/api/remote/info') {
      return makeJsonResp({ ok: true, pin: 'DEMO', url: '', httpsUrl: '', ips: [], httpsEnabled: false, demo: true });
    }
    if (path === '/api/remote/clients') {
      return makeJsonResp({ ok: true, count: 0, clients: [], blocked: [] });
    }
    if (path.startsWith('/api/remote/')) {
      return makeJsonResp({ ok: true, demo: true });
    }
    if (path === '/api/auto-backup/status' || path === '/api/auto-backup/config') {
      return makeJsonResp({ ok: true, enabled: false, keep: 14, backupDir: 'Browser LocalStorage (Mode Demo)', lastBackupAt: isoDateOffset(0), backupCount: 0 });
    }
    if (path === '/api/export-pdf') {
      return makeJsonResp({ ok: false, fallbackPrint: true, error: 'Beralih ke dialog cetak/PDF browser (Mode Demo).' });
    }
    if (path === '/api/fullscreen' || path === '/api/clipboard' || path === '/api/exit-app' || path === '/api/shutdown') {
      return makeJsonResp({ ok: true, applied: false });
    }
    if (path.includes('export') || path.includes('backup') || path.includes('restore') || path.includes('vacuum') || path.includes('pick-folder') || path.includes('import-template')) {
      return makeJsonResp({ ok: false, error: 'Fitur ekspor/backup SQLite native tersedia penuh di versi PC Offline (.exe) — excelindonesia.net' }, 400);
    }

    return makeJsonResp({ ok: true, demo: true });
  };

  document.addEventListener('DOMContentLoaded', function () {
    const bar = document.createElement('div');
    bar.id = 'github-demo-ribbon';
    bar.className = 'no-print';
    bar.style.cssText = 'position:fixed;bottom:10px;left:50%;transform:translateX(-50%);z-index:9990;display:flex;align-items:center;gap:8px;padding:8px 12px;border-radius:14px;background:rgba(15,23,42,0.94);color:#f8fafc;font-size:11.5px;box-shadow:0 8px 24px rgba(2,6,23,0.35);backdrop-filter:blur(8px);width:max-content;max-width:calc(100vw - 20px);flex-wrap:wrap;justify-content:center;border:1px solid rgba(148,163,184,0.2);';
    bar.innerHTML =
      '<span style="display:inline-flex;align-items:center;gap:5px;font-weight:700;color:#34d399;white-space:nowrap;">● MODE DEMO</span>' +
      '<span style="color:#cbd5e1;font-size:11px;">PIN: <b>admin</b> / <b>1234</b></span>' +
      '<button type="button" id="btn-demo-reset-data" style="border:1px solid rgba(148,163,184,0.35);background:rgba(30,41,59,0.9);color:#e2e8f0;padding:4px 10px;border-radius:8px;font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap;">Reset</button>' +
      '<a href="' + DEMO_STORE_URL + '" target="_blank" rel="noopener noreferrer" style="background:#16a34a;color:#ffffff;padding:4px 11px;border-radius:8px;font-size:11px;font-weight:700;text-decoration:none;white-space:nowrap;">Versi PC Offline (.exe) ↗</a>' +
      '<button type="button" id="btn-demo-hide-bar" title="Sembunyikan info demo" style="background:transparent;border:none;color:#94a3b8;font-size:14px;cursor:pointer;padding:0 4px;line-height:1;">✕</button>';
    document.body.appendChild(bar);
    const rst = document.getElementById('btn-demo-reset-data');
    if (rst) rst.addEventListener('click', function () {
      if (window.confirm('Reset seluruh data demo ke kondisi awal?')) window.resetGitHubDemoData();
    });
    const cls = document.getElementById('btn-demo-hide-bar');
    if (cls) cls.addEventListener('click', function () { bar.remove(); });
  });
})();
