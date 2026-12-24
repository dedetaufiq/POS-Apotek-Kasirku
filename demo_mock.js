/**
 * demo_mock.js — Simulator Backend Offline untuk Web Demo (GitHub Pages)
 * Terisolasi penuh di sessionStorage browser (tidak menyentuh database lokal produksi).
 * Menyediakan data dummy realistis, mock seluruh endpoint /api/*, stub EventSource,
 * dan window.resetDemoData().
 */
(function () {
  'use strict';

  const STATE_KEY = 'apotek_web_demo_state_v1';
  const EXTRA_KEY = 'apotek_web_demo_extra_v1';
  const DEMO_HWID = 'AZH-DEMO-2026-WEB1';

  const COLLECTIONS = [
    'suppliers',
    'categories',
    'medicines',
    'transactions',
    'purchaseOrders',
    'receivings',
    'stockOpnames',
    'stockMovements',
    'returns',
    'expenses'
  ];

  // ---------- Date & Format Helpers ----------
  function pad2(n) { return String(n).padStart(2, '0'); }
  function toISO(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function toSQL(d, hh, mm) {
    const H = typeof hh === 'number' ? hh : d.getHours();
    const M = typeof mm === 'number' ? mm : d.getMinutes();
    return toISO(d) + ' ' + pad2(H) + ':' + pad2(M) + ':00';
  }
  function daysAgo(n) {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d;
  }
  function daysAhead(n) {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return toISO(d);
  }
  function fmtDateId(iso) {
    const s = String(iso || '').slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
      return s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4);
    }
    return s || '-';
  }
  function fmtRp(n) {
    const v = Math.round(Number(n) || 0);
    const abs = Math.abs(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (v < 0 ? '-Rp ' : 'Rp ') + abs;
  }
  function num(v, dft) {
    const x = Number(v);
    return Number.isFinite(x) ? x : (dft || 0);
  }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }

  // ---------- Seed Dummy Data ----------
  function createDemoSeedState() {
    const today = new Date();
    const todayIso = toISO(today);
    const ymNow = todayIso.slice(0, 7);

    const categories = [
      { id: 'cat-1', name: 'Obat Bebas', markupPct: 25 },
      { id: 'cat-2', name: 'Obat Bebas Terbatas', markupPct: 25 },
      { id: 'cat-3', name: 'Obat Keras', markupPct: 30 },
      { id: 'cat-4', name: 'Vitamin & Suplemen', markupPct: 28 },
      { id: 'cat-5', name: 'Alat Kesehatan', markupPct: 30 },
      { id: 'cat-6', name: 'Perawatan Tubuh', markupPct: 25 }
    ];

    const suppliers = [
      { id: 'sup-1', name: 'PT Kimia Farma Trading', phone: '022-4231100', address: 'Jl. Pajajaran No. 45, Bandung', contact: 'Rendra', notes: 'PBF Resmi' },
      { id: 'sup-2', name: 'PT Bina San Prima', phone: '022-7204421', address: 'Jl. Soekarno Hatta No. 112, Bandung', contact: 'Siska', notes: 'Pengiriman Senin-Sabtu' },
      { id: 'sup-3', name: 'PT Anugrah Argon Medica', phone: '021-8890123', address: 'Kawasan Industri Cikarang', contact: 'Hendra', notes: 'Tempo 30 hari' },
      { id: 'sup-4', name: 'PT Enseval Putera Megatrading', phone: '022-5418899', address: 'Jl. Buah Batu No. 88, Bandung', contact: 'Lia', notes: 'Faktur Pajak lengkap' }
    ];

    const medicines = [
      { id: 'med-1', sku: 'OB-001', name: 'Paracetamol 500 mg (Strip 10 Tab)', category: 'Obat Bebas', unit: 'Strip', purchaseUnit: 'Box', unitConversion: 10, stock: 84, minStock: 20, maxStock: 120, buyPrice: 3200, sellPrice: 4500, priceMode: 'manual', batch: 'PCT26A', expiryDate: daysAhead(420), notes: 'Demam & nyeri ringan' },
      { id: 'med-2', sku: 'OB-002', name: 'Panadol Extra (Strip 10 Kap)', category: 'Obat Bebas', unit: 'Strip', purchaseUnit: 'Box', unitConversion: 10, stock: 42, minStock: 15, maxStock: 80, buyPrice: 11200, sellPrice: 14500, priceMode: 'manual', batch: 'PND26B', expiryDate: daysAhead(360), notes: 'Sakit kepala & nyeri' },
      { id: 'med-3', sku: 'OB-003', name: 'Antasida Doen (Strip 10 Tab)', category: 'Obat Bebas', unit: 'Strip', purchaseUnit: 'Box', unitConversion: 10, stock: 12, minStock: 20, maxStock: 100, buyPrice: 2400, sellPrice: 3500, priceMode: 'manual', batch: 'ANT26C', expiryDate: daysAhead(280), notes: 'Maag & asam lambung' },
      { id: 'med-4', sku: 'OT-001', name: 'OBH Combi Batuk Flu 100 ml', category: 'Obat Bebas Terbatas', unit: 'Botol', purchaseUnit: 'Dus', unitConversion: 12, stock: 26, minStock: 10, maxStock: 48, buyPrice: 14800, sellPrice: 19000, priceMode: 'manual', batch: 'OBH26A', expiryDate: daysAhead(52), notes: 'Cek FEFO prioritas jual' },
      { id: 'med-5', sku: 'OT-002', name: 'Cetirizine 10 mg (Strip 10 Tab)', category: 'Obat Bebas Terbatas', unit: 'Strip', purchaseUnit: 'Box', unitConversion: 10, stock: 55, minStock: 15, maxStock: 90, buyPrice: 4200, sellPrice: 6000, priceMode: 'manual', batch: 'CTZ26D', expiryDate: daysAhead(490), notes: 'Alergi & pilek' },
      { id: 'med-6', sku: 'OT-003', name: 'Diatabs (Strip 4 Tab)', category: 'Obat Bebas Terbatas', unit: 'Strip', purchaseUnit: 'Box', unitConversion: 25, stock: 0, minStock: 20, maxStock: 100, buyPrice: 2600, sellPrice: 4000, priceMode: 'manual', batch: 'DTB25Z', expiryDate: daysAhead(300), notes: 'Antidiare — stok habis' },
      { id: 'med-7', sku: 'OK-001', name: 'Amoxicillin 500 mg (Strip 10 Kap)', category: 'Obat Keras', unit: 'Strip', purchaseUnit: 'Box', unitConversion: 10, stock: 68, minStock: 20, maxStock: 120, buyPrice: 5400, sellPrice: 8000, priceMode: 'manual', batch: 'AMX26A', expiryDate: daysAhead(340), notes: 'Antibiotik (Resep)' },
      { id: 'med-8', sku: 'OK-002', name: 'Ibuprofen 400 mg (Strip 10 Tab)', category: 'Obat Keras', unit: 'Strip', purchaseUnit: 'Box', unitConversion: 10, stock: 38, minStock: 15, maxStock: 90, buyPrice: 4800, sellPrice: 7000, priceMode: 'manual', batch: 'IBU26B', expiryDate: daysAhead(390), notes: 'Analgesik antiinflamasi' },
      { id: 'med-9', sku: 'OK-003', name: 'Omeprazole 20 mg (Strip 10 Kaps)', category: 'Obat Keras', unit: 'Strip', purchaseUnit: 'Box', unitConversion: 3, stock: 18, minStock: 15, maxStock: 60, buyPrice: 6800, sellPrice: 10000, priceMode: 'manual', batch: 'OMP26A', expiryDate: daysAhead(290), notes: 'Tukak lambung / GERD' },
      { id: 'med-10', sku: 'OK-004', name: 'Amlodipine 5 mg (Strip 10 Tab)', category: 'Obat Keras', unit: 'Strip', purchaseUnit: 'Box', unitConversion: 3, stock: 9, minStock: 15, maxStock: 60, buyPrice: 4100, sellPrice: 6500, priceMode: 'manual', batch: 'AML26C', expiryDate: daysAhead(510), notes: 'Hipertensi rutin' },
      { id: 'med-11', sku: 'OK-005', name: 'Metformin 500 mg (Strip 10 Tab)', category: 'Obat Keras', unit: 'Strip', purchaseUnit: 'Box', unitConversion: 10, stock: 74, minStock: 20, maxStock: 120, buyPrice: 3600, sellPrice: 5500, priceMode: 'manual', batch: 'MTF26A', expiryDate: daysAhead(445), notes: 'Diabetes tipe 2' },
      { id: 'med-12', sku: 'VT-001', name: 'Vitamin C 500 mg IPI (Botol 45 Tab)', category: 'Vitamin & Suplemen', unit: 'Botol', purchaseUnit: 'Dus', unitConversion: 12, stock: 34, minStock: 10, maxStock: 60, buyPrice: 6500, sellPrice: 9500, priceMode: 'manual', batch: 'VTC26B', expiryDate: daysAhead(600), notes: 'Daya tahan tubuh' },
      { id: 'med-13', sku: 'VT-002', name: 'Neurobion Forte (Strip 10 Tab)', category: 'Vitamin & Suplemen', unit: 'Strip', purchaseUnit: 'Box', unitConversion: 5, stock: 29, minStock: 10, maxStock: 50, buyPrice: 38500, sellPrice: 49500, priceMode: 'manual', batch: 'NRB26A', expiryDate: daysAhead(320), notes: 'Vitamin saraf B1/B6/B12' },
      { id: 'med-14', sku: 'VT-003', name: 'Imboost Force (Strip 10 Kap)', category: 'Vitamin & Suplemen', unit: 'Strip', purchaseUnit: 'Box', unitConversion: 3, stock: 14, minStock: 12, maxStock: 40, buyPrice: 64000, sellPrice: 82000, priceMode: 'manual', batch: 'IMB26B', expiryDate: daysAhead(74), notes: 'Mendekati ED — promosikan' },
      { id: 'med-15', sku: 'AK-001', name: 'Termometer Digital Flexible', category: 'Alat Kesehatan', unit: 'Pcs', purchaseUnit: 'Box', unitConversion: 10, stock: 16, minStock: 5, maxStock: 25, buyPrice: 28000, sellPrice: 42000, priceMode: 'manual', batch: 'TRM26', expiryDate: daysAhead(900), notes: 'Ukur suhu tubuh' },
      { id: 'med-16', sku: 'AK-002', name: 'Masker Medis 3-Ply (Box 50 Pcs)', category: 'Alat Kesehatan', unit: 'Box', purchaseUnit: 'Karton', unitConversion: 20, stock: 31, minStock: 10, maxStock: 60, buyPrice: 18500, sellPrice: 28000, priceMode: 'manual', batch: 'MSK26A', expiryDate: daysAhead(720), notes: 'Earloop Kemenkes' },
      { id: 'med-17', sku: 'PT-001', name: 'Betadine Solution 30 ml', category: 'Perawatan Tubuh', unit: 'Botol', purchaseUnit: 'Box', unitConversion: 12, stock: 22, minStock: 8, maxStock: 36, buyPrice: 21500, sellPrice: 29000, priceMode: 'manual', batch: 'BTD26B', expiryDate: daysAhead(380), notes: 'Antiseptik luka' },
      { id: 'med-18', sku: 'PT-002', name: 'Hand Sanitizer Gel 100 ml', category: 'Perawatan Tubuh', unit: 'Botol', purchaseUnit: 'Dus', unitConversion: 24, stock: 40, minStock: 12, maxStock: 72, buyPrice: 11000, sellPrice: 16000, priceMode: 'manual', batch: 'HSZ26A', expiryDate: daysAhead(410), notes: 'Alkohol 70%' }
    ];

    const medMap = {};
    medicines.forEach(m => { medMap[m.id] = m; });

    function makeTx(idx, daysBack, hh, mm, opts) {
      const d = daysAgo(daysBack);
      const id = 'TRX-' + toISO(d).replace(/-/g, '') + '-' + String(idx).padStart(3, '0');
      const items = opts.lines.map(([mid, qty]) => {
        const m = medMap[mid];
        const sub = m.sellPrice * qty;
        return {
          medicineId: m.id,
          id: m.id,
          sku: m.sku,
          name: m.name,
          unit: m.unit,
          sellUnit: m.unit,
          qty: qty,
          unitConversion: 1,
          price: m.sellPrice,
          sellPrice: m.sellPrice,
          buyPrice: m.buyPrice,
          subtotal: sub,
          total: sub
        };
      });
      const subtotal = items.reduce((s, it) => s + it.subtotal, 0);
      const hppTotal = items.reduce((s, it) => s + it.buyPrice * it.qty, 0);
      const discount = opts.discount || 0;
      const rxFee = opts.rx ? (opts.rxFee || 5000) : 0;
      const total = Math.max(0, subtotal - discount + rxFee);
      const cashReceived = opts.paymentMethod === 'Tunai' ? Math.ceil(total / 10000) * 10000 : (opts.paymentMethod === 'Piutang' ? 0 : total);
      return {
        id: id,
        invoiceNo: id,
        date: toSQL(d, hh, mm),
        timestamp: d.toISOString(),
        customer: opts.customer || 'Pelanggan Umum',
        customerPhone: opts.phone || '',
        staffName: opts.cashier || 'apt. Rina Permata, S.Farm',
        cashier: opts.cashier || 'apt. Rina Permata, S.Farm',
        shift: hh < 14 ? 'Pagi' : 'Sore',
        paymentMethod: opts.paymentMethod || 'Tunai',
        status: opts.paymentMethod === 'Piutang' ? 'Belum Lunas' : 'Selesai',
        saleType: opts.rx ? 'Resep' : 'Bebas',
        subtotal: subtotal,
        discount: discount,
        rxFee: rxFee,
        rxNo: opts.rx ? ('R/' + toISO(d).slice(5).replace('-', '') + '-' + String(idx).padStart(2, '0')) : '',
        doctorName: opts.rx ? (opts.doctor || 'dr. Andi Wijaya') : '',
        patientName: opts.rx ? (opts.customer || 'Pasien') : '',
        patientAddress: opts.rx ? 'Jl. Merdeka No. 10' : '',
        rxSigna: opts.rx ? '3x1 sesudah makan' : '',
        rxStatus: opts.rx ? 'Ditebus' : '',
        prescription: opts.rx ? { rxNo: 'R/' + idx, doctorName: opts.doctor || 'dr. Andi Wijaya' } : null,
        total: total,
        hppTotal: hppTotal,
        cashReceived: cashReceived,
        cashPaid: cashReceived,
        change: Math.max(0, cashReceived - total),
        changeAmount: Math.max(0, cashReceived - total),
        paidAmount: opts.paymentMethod === 'Piutang' ? 0 : total,
        items: items
      };
    }

    const transactions = [
      makeTx(1, 0, 8, 25, { customer: 'Ibu Sari Dewi', phone: '081234567890', cashier: 'Budi Santoso', paymentMethod: 'Tunai', lines: [['med-1', 3], ['med-12', 2]] }),
      makeTx(2, 0, 9, 40, { customer: 'Tn. Ahmad Fauzi', phone: '081398765432', cashier: 'apt. Rina Permata, S.Farm', paymentMethod: 'QRIS', rx: true, doctor: 'dr. Andi Wijaya', lines: [['med-7', 2], ['med-1', 2], ['med-9', 1]] }),
      makeTx(3, 0, 10, 15, { customer: 'Pelanggan Umum', cashier: 'Budi Santoso', paymentMethod: 'Tunai', lines: [['med-13', 2], ['med-2', 1]] }),
      makeTx(4, 1, 9, 10, { customer: 'Ibu Nurul Hidayah', phone: '085211223344', cashier: 'Siti Rahma', paymentMethod: 'Transfer Bank', rx: true, doctor: 'dr. Maya Kusuma', lines: [['med-10', 3], ['med-11', 2]] }),
      makeTx(5, 1, 14, 30, { customer: 'Bpk. Hendra Gunawan', phone: '087855667788', cashier: 'Budi Santoso', paymentMethod: 'Tunai', lines: [['med-14', 1], ['med-16', 2]] }),
      makeTx(6, 1, 16, 45, { customer: 'Ny. Lilis Suryani', phone: '081299887766', cashier: 'Siti Rahma', paymentMethod: 'QRIS', lines: [['med-4', 2], ['med-5', 2]] }),
      makeTx(7, 2, 10, 5, { customer: 'Tn. Dedi Kurniawan', phone: '081344556677', cashier: 'apt. Rina Permata, S.Farm', paymentMethod: 'Debit / Kartu', rx: true, doctor: 'dr. Andi Wijaya', lines: [['med-8', 2], ['med-9', 2], ['med-13', 1]] }),
      makeTx(8, 2, 15, 20, { customer: 'Ibu Sari Dewi', phone: '081234567890', cashier: 'Budi Santoso', paymentMethod: 'Tunai', lines: [['med-17', 1], ['med-18', 2], ['med-15', 1]] }),
      makeTx(9, 3, 11, 12, { customer: 'Klinik Mitra Sehat', phone: '082133445566', cashier: 'apt. Rina Permata, S.Farm', paymentMethod: 'Piutang', lines: [['med-16', 5], ['med-18', 4], ['med-1', 10]] }),
      makeTx(10, 3, 17, 50, { customer: 'Pelanggan Umum', cashier: 'Siti Rahma', paymentMethod: 'QRIS', lines: [['med-2', 3], ['med-3', 4]] }),
      makeTx(11, 4, 9, 55, { customer: 'Bpk. Wahyu Pratama', phone: '081566778899', cashier: 'Budi Santoso', paymentMethod: 'Tunai', lines: [['med-11', 3], ['med-12', 2]] }),
      makeTx(12, 5, 13, 18, { customer: 'Ibu Nurul Hidayah', phone: '085211223344', cashier: 'Siti Rahma', paymentMethod: 'Tunai', rx: true, doctor: 'dr. Maya Kusuma', lines: [['med-10', 2], ['med-13', 2]] }),
      makeTx(13, 6, 10, 30, { customer: 'Tn. Ahmad Fauzi', phone: '081398765432', cashier: 'apt. Rina Permata, S.Farm', paymentMethod: 'QRIS', lines: [['med-14', 2], ['med-4', 1], ['med-5', 2]] }),
      makeTx(14, 7, 16, 10, { customer: 'Pelanggan Umum', cashier: 'Budi Santoso', paymentMethod: 'Tunai', lines: [['med-1', 5], ['med-6', 3]] }),
      makeTx(15, 8, 11, 45, { customer: 'Ibu Rina Marlina', phone: '081277001122', cashier: 'Siti Rahma', paymentMethod: 'Transfer Bank', rx: true, doctor: 'dr. Andi Wijaya', lines: [['med-7', 3], ['med-8', 2]] }),
      makeTx(16, 10, 14, 5, { customer: 'Bpk. Hendra Gunawan', phone: '087855667788', cashier: 'Budi Santoso', paymentMethod: 'Tunai', lines: [['med-13', 2], ['med-15', 1]] }),
      makeTx(17, 12, 9, 30, { customer: 'Ny. Lilis Suryani', phone: '081299887766', cashier: 'apt. Rina Permata, S.Farm', paymentMethod: 'QRIS', lines: [['med-12', 3], ['med-17', 2], ['med-1', 4]] }),
      makeTx(18, 14, 15, 40, { customer: 'Tn. Dedi Kurniawan', phone: '081344556677', cashier: 'Siti Rahma', paymentMethod: 'Tunai', lines: [['med-9', 2], ['med-3', 5]] })
    ];

    const purchaseOrders = [
      {
        id: 'SP-' + ymNow.replace('-', '') + '-001',
        timestamp: daysAgo(9).toISOString(),
        spType: 'Reguler',
        date: toISO(daysAgo(9)),
        supplier: 'PT Kimia Farma Trading',
        apotekerName: 'apt. Rina Permata, S.Farm',
        siaNumber: '442/DEMO/SIA/2026',
        sipaNumber: '19940310/SIPA/2026',
        notes: 'Restok rutin awal bulan',
        status: 'Selesai',
        items: [
          { medicineId: 'med-1', sku: 'OB-001', name: 'Paracetamol 500 mg (Strip 10 Tab)', qty: 10, unit: 'Box', unitConversion: 10, price: 32000 },
          { medicineId: 'med-7', sku: 'OK-001', name: 'Amoxicillin 500 mg (Strip 10 Kap)', qty: 8, unit: 'Box', unitConversion: 10, price: 54000 }
        ]
      },
      {
        id: 'SP-' + ymNow.replace('-', '') + '-002',
        timestamp: daysAgo(1).toISOString(),
        spType: 'Reguler',
        date: toISO(daysAgo(1)),
        supplier: 'PT Bina San Prima',
        apotekerName: 'apt. Rina Permata, S.Farm',
        siaNumber: '442/DEMO/SIA/2026',
        sipaNumber: '19940310/SIPA/2026',
        notes: 'Pengadaan Diatabs habis & Amlodipine menipis',
        status: 'Menunggu Kedatangan',
        items: [
          { medicineId: 'med-6', sku: 'OT-003', name: 'Diatabs (Strip 4 Tab)', qty: 4, unit: 'Box', unitConversion: 25, price: 65000 },
          { medicineId: 'med-10', sku: 'OK-004', name: 'Amlodipine 5 mg (Strip 10 Tab)', qty: 10, unit: 'Box', unitConversion: 3, price: 12300 }
        ]
      }
    ];

    const receivings = [
      {
        id: 'RCV-001',
        timestamp: daysAgo(8).toISOString(),
        date: toISO(daysAgo(8)),
        spId: purchaseOrders[0].id,
        poId: purchaseOrders[0].id,
        spType: 'Reguler',
        invoiceNo: 'FK-KFT-26018',
        supplier: 'PT Kimia Farma Trading',
        paymentStatus: 'Lunas',
        dueDate: toISO(daysAhead ? daysAgo(-22) : today),
        totalQtyReceived: 180,
        totalPurchaseValue: 752000,
        items: [
          { medicineId: 'med-1', name: 'Paracetamol 500 mg (Strip 10 Tab)', qty: 10, purchaseUnit: 'Box', unitConversion: 10, qtyBase: 100, buyPrice: 3200, unitPrice: 32000, subtotal: 320000, batch: 'PCT26A', expiryDate: daysAhead(420) },
          { medicineId: 'med-7', name: 'Amoxicillin 500 mg (Strip 10 Kap)', qty: 8, purchaseUnit: 'Box', unitConversion: 10, qtyBase: 80, buyPrice: 5400, unitPrice: 54000, subtotal: 432000, batch: 'AMX26A', expiryDate: daysAhead(340) }
        ]
      },
      {
        id: 'RCV-002',
        timestamp: daysAgo(5).toISOString(),
        date: toISO(daysAgo(5)),
        spId: '__MANUAL__',
        poId: '',
        spType: 'Reguler',
        invoiceNo: 'FK-BSP-88412',
        supplier: 'PT Bina San Prima',
        paymentStatus: 'Hutang',
        dueDate: daysAhead(25),
        totalQtyReceived: 90,
        totalPurchaseValue: 1335000,
        items: [
          { medicineId: 'med-13', name: 'Neurobion Forte (Strip 10 Tab)', qty: 4, purchaseUnit: 'Box', unitConversion: 5, qtyBase: 20, buyPrice: 38500, unitPrice: 192500, subtotal: 770000, batch: 'NRB26A', expiryDate: daysAhead(320) },
          { medicineId: 'med-16', name: 'Masker Medis 3-Ply (Box 50 Pcs)', qty: 1, purchaseUnit: 'Karton', unitConversion: 20, qtyBase: 20, buyPrice: 18500, unitPrice: 370000, subtotal: 370000, batch: 'MSK26A', expiryDate: daysAhead(720) },
          { medicineId: 'med-1', name: 'Paracetamol 500 mg (Strip 10 Tab)', qty: 5, purchaseUnit: 'Box', unitConversion: 10, qtyBase: 50, buyPrice: 3900, unitPrice: 39000, subtotal: 195000, batch: 'PCT26B', expiryDate: daysAhead(430) }
        ]
      },
      {
        id: 'RCV-003',
        timestamp: daysAgo(3).toISOString(),
        date: toISO(daysAgo(3)),
        spId: '__MANUAL__',
        poId: '',
        spType: 'Reguler',
        invoiceNo: 'FK-AAM-44109',
        supplier: 'PT Anugrah Argon Medica',
        paymentStatus: 'Lunas',
        dueDate: toISO(daysAgo(-27)),
        totalQtyReceived: 36,
        totalPurchaseValue: 942000,
        items: [
          { medicineId: 'med-14', name: 'Imboost Force (Strip 10 Kap)', qty: 4, purchaseUnit: 'Box', unitConversion: 3, qtyBase: 12, buyPrice: 64000, unitPrice: 192000, subtotal: 768000, batch: 'IMB26B', expiryDate: daysAhead(74) },
          { medicineId: 'med-12', name: 'Vitamin C 500 mg IPI (Botol 45 Tab)', qty: 2, purchaseUnit: 'Dus', unitConversion: 12, qtyBase: 24, buyPrice: 7250, unitPrice: 87000, subtotal: 174000, batch: 'VTC26B', expiryDate: daysAhead(600) }
        ]
      }
    ];

    const stockOpnames = [
      {
        id: 'SO-001',
        date: toISO(daysAgo(6)),
        startDate: toISO(daysAgo(6)),
        finishDate: toISO(daysAgo(6)),
        startedAt: toSQL(daysAgo(6), 19, 0),
        finishedAt: toSQL(daysAgo(6), 20, 15),
        medicineId: 'med-1',
        sku: 'OB-001',
        medicineName: 'Paracetamol 500 mg (Strip 10 Tab)',
        systemStock: 86,
        physicalStock: 84,
        variance: -2,
        buyPrice: 3200,
        valueImpact: -6400,
        notes: 'Selisih kemasan rusak',
        status: 'Tersesuaikan'
      },
      {
        id: 'SO-002',
        date: toISO(daysAgo(6)),
        startDate: toISO(daysAgo(6)),
        finishDate: toISO(daysAgo(6)),
        startedAt: toSQL(daysAgo(6), 19, 0),
        finishedAt: toSQL(daysAgo(6), 20, 15),
        medicineId: 'med-12',
        sku: 'VT-001',
        medicineName: 'Vitamin C 500 mg IPI (Botol 45 Tab)',
        systemStock: 34,
        physicalStock: 34,
        variance: 0,
        buyPrice: 6500,
        valueImpact: 0,
        notes: 'Sesuai',
        status: 'Tersesuaikan'
      }
    ];

    const returns = [
      {
        id: 'RET-001',
        date: toSQL(daysAgo(2), 16, 15),
        timestamp: daysAgo(2).toISOString(),
        type: 'Retur Penjualan',
        returnType: 'Retur Penjualan',
        refNo: transactions[5].id,
        medicineId: 'med-5',
        sku: 'OT-002',
        medicineName: 'Cetirizine 10 mg (Strip 10 Tab)',
        sourceUnit: 'Strip',
        sourceQty: 1,
        unitConversion: 1,
        sellUnit: 'Strip',
        qty: 1,
        buyPrice: 4200,
        value: 6000,
        reason: 'Pasien tukar varian non-kantuk'
      },
      {
        id: 'RET-002',
        date: toSQL(daysAgo(4), 11, 0),
        timestamp: daysAgo(4).toISOString(),
        type: 'Retur Pembelian',
        returnType: 'Retur Pembelian',
        refNo: 'FK-KFT-26018',
        medicineId: 'med-7',
        sku: 'OK-001',
        medicineName: 'Amoxicillin 500 mg (Strip 10 Kap)',
        sourceUnit: 'Strip',
        sourceQty: 2,
        unitConversion: 1,
        sellUnit: 'Strip',
        qty: 2,
        buyPrice: 5400,
        value: 10800,
        reason: 'Kemasan penyok saat pengiriman'
      }
    ];

    const expenses = [
      { id: 'EXP-001', date: toISO(daysAgo(7)), category: 'Listrik & Air', title: 'Tagihan Listrik & PDAM Bulan Ini', amount: 485000, notes: 'Operasional apotek', createdAt: daysAgo(7).toISOString() },
      { id: 'EXP-002', date: toISO(daysAgo(4)), category: 'ATK & Kemasan', title: 'Plastik Klip Obat & Kertas Struk Thermal', amount: 145000, notes: 'Pembelian lokal', createdAt: daysAgo(4).toISOString() },
      { id: 'EXP-003', date: toISO(daysAgo(1)), category: 'Operasional', title: 'Biaya Internet WiFi Apotek', amount: 275000, notes: 'Paket bisnis', createdAt: daysAgo(1).toISOString() }
    ];

    const stockMovements = [
      { id: 'MV-001', date: toSQL(daysAgo(8), 10, 0), medicineId: 'med-1', sku: 'OB-001', medicineName: 'Paracetamol 500 mg (Strip 10 Tab)', type: 'Penerimaan', qty: 100, qtyChange: 100, beforeStock: 10, afterStock: 110, refNo: 'FK-KFT-26018', notes: 'Terima dari PT Kimia Farma Trading' },
      { id: 'MV-002', date: toSQL(daysAgo(6), 20, 15), medicineId: 'med-1', sku: 'OB-001', medicineName: 'Paracetamol 500 mg (Strip 10 Tab)', type: 'Penyesuaian SO', qty: -2, qtyChange: -2, beforeStock: 86, afterStock: 84, refNo: 'SO-001', notes: 'Selisih kemasan rusak' },
      { id: 'MV-003', date: toSQL(daysAgo(0), 8, 25), medicineId: 'med-1', sku: 'OB-001', medicineName: 'Paracetamol 500 mg (Strip 10 Tab)', type: 'Penjualan', qty: -3, qtyChange: -3, beforeStock: 87, afterStock: 84, refNo: transactions[0].id, notes: 'Penjualan kasir demo' },
      { id: 'MV-004', date: toSQL(daysAgo(3), 11, 30), medicineId: 'med-14', sku: 'VT-003', medicineName: 'Imboost Force (Strip 10 Kap)', type: 'Penerimaan', qty: 12, qtyChange: 12, beforeStock: 5, afterStock: 17, refNo: 'FK-AAM-44109', notes: 'Terima dari PT Anugrah Argon Medica' }
    ];

    const priceHistory = [
      { id: 'PH-001', date: toSQL(daysAgo(5), 11, 0), medicineId: 'med-1', medicineName: 'Paracetamol 500 mg (Strip 10 Tab)', oldBuyPrice: 3100, newBuyPrice: 3200, oldSellPrice: 4000, newSellPrice: 4500, notes: 'Update harga faktur baru' },
      { id: 'PH-002', date: toSQL(daysAgo(3), 14, 20), medicineId: 'med-13', medicineName: 'Neurobion Forte (Strip 10 Tab)', oldBuyPrice: 37000, newBuyPrice: 38500, oldSellPrice: 48000, newSellPrice: 49500, notes: 'Penyesuaian margin kategori' }
    ];

    return {
      theme: 'light',
      settings: {
        storeName: 'Apotek Sehat Demo',
        storeAddress: 'Jl. Kesehatan No. 24, Bandung • Telp. (022) 780-4412',
        apotekerName: 'apt. Rina Permata, S.Farm',
        siaNumber: '442/DEMO/SIA/2026',
        sipaNumber: '19940310/SIPA/2026',
        receiptFooter: 'Demo Web Interaktif — Semoga lekas sembuh.',
        receiptPaperSize: '80mm',
        customLogo: '',
        lockEnabled: false,
        lockPassword: 'admin',
        pinHint: 'Mode Demo (kunci nonaktif)',
        ppnPct: 0,
        pphFinalPct: 0.5,
        pnlIncludeSoVariance: false,
        cashierPin: '1234',
        cashierAllowedViews: [],
        ttkStaff: ['apt. Rina Permata, S.Farm', 'Budi Santoso', 'Siti Rahma'],
        priceRoundingStep: '500',
        priceRoundingMode: 'ceil',
        minMaxLeadTimeDays: 3,
        minMaxSafetyDays: 2,
        minMaxCycleDays: 14,
        lastBackupAt: toISO(daysAgo(1)) + ' 20:00:00',
        backupReminderDays: 7
      },
      liveSoSession: null,
      categories,
      suppliers,
      medicines,
      transactions,
      purchaseOrders,
      receivings,
      stockOpnames,
      stockMovements,
      returns,
      expenses,
      priceHistory
    };
  }

  function createDemoExtraState(baseState) {
    const ymNow = toISO(new Date()).slice(0, 7);
    return {
      customers: [
        { id: 'cust-1', name: 'Ibu Sari Dewi', phone: '081234567890', address: 'Jl. Diponegoro No. 12', gender: 'P', birth_date: '1988-04-15', allergies: 'Sulfa', notes: 'Pelanggan tetap', is_active: 1, created_at: toISO(daysAgo(60)) },
        { id: 'cust-2', name: 'Tn. Ahmad Fauzi', phone: '081398765432', address: 'Jl. Cihampelas No. 5', gender: 'L', birth_date: '1979-11-22', allergies: '', notes: 'Pasien resep dr. Andi', is_active: 1, created_at: toISO(daysAgo(45)) },
        { id: 'cust-3', name: 'Ibu Nurul Hidayah', phone: '085211223344', address: 'Jl. Dago No. 88', gender: 'P', birth_date: '1965-02-09', allergies: 'Aspirin', notes: 'Kontrol hipertensi rutin', is_active: 1, created_at: toISO(daysAgo(12)) },
        { id: 'cust-4', name: 'Klinik Mitra Sehat', phone: '082133445566', address: 'Jl. Riau No. 101', gender: '-', birth_date: '', allergies: '', notes: 'Pelanggan instansi (piutang)', is_active: 1, created_at: toISO(daysAgo(30)) },
        { id: 'cust-5', name: 'Bpk. Hendra Gunawan', phone: '087855667788', address: 'Jl. Setiabudi No. 19', gender: 'L', birth_date: '1984-08-30', allergies: '', notes: '', is_active: 1, created_at: toISO(daysAgo(5)) }
      ],
      mutations: [
        {
          id: 'mut-1',
          doc_no: 'MT-OUT-' + ymNow.replace('-', '') + '-001',
          direction: 'keluar',
          date: toISO(daysAgo(4)),
          partner_pharmacy: 'Apotek Harapan Cabang 2',
          partner_address: 'Jl. Buah Batu No. 210',
          partner_phone: '022-7501122',
          reason: 'Transfer stok cabang',
          sender_name: 'apt. Rina Permata, S.Farm',
          receiver_name: 'apt. Dimas',
          status: 'Selesai',
          total_items: 2,
          total_qty: 15,
          total_value: 96000,
          notes: 'Pengiriman via kurir internal',
          created_at: daysAgo(4).toISOString(),
          items: [
            { medicine_id: 'med-1', sku: 'OB-001', name: 'Paracetamol 500 mg (Strip 10 Tab)', qty: 10, unit: 'Strip', buy_price: 3200, subtotal: 32000, batch: 'PCT26A', expiry_date: daysAhead(420) },
            { medicine_id: 'med-5', sku: 'OT-002', name: 'Cetirizine 10 mg (Strip 10 Tab)', qty: 5, unit: 'Strip', buy_price: 4200, subtotal: 21000, batch: 'CTZ26D', expiry_date: daysAhead(490) }
          ]
        }
      ],
      shiftConfig: {
        enabled: true,
        shifts: ['Pagi', 'Sore', 'Malam'],
        defaultOpeningCash: 300000
      },
      shifts: [
        {
          id: 'shf-active',
          cashier_name: 'apt. Rina Permata, S.Farm',
          shift_name: 'Pagi',
          start_time: toISO(new Date()) + ' 07:30:00',
          end_time: '',
          opening_cash: 300000,
          closing_cash: 0,
          actual_cash: 0,
          status: 'open',
          notes: 'Shift demo aktif'
        },
        {
          id: 'shf-prev',
          cashier_name: 'Siti Rahma',
          shift_name: 'Sore',
          start_time: toISO(daysAgo(1)) + ' 14:00:00',
          end_time: toISO(daysAgo(1)) + ' 21:00:00',
          opening_cash: 300000,
          closing_cash: 525000,
          actual_cash: 525000,
          expected_cash: 525000,
          variance: 0,
          tx_count: 3,
          cash_sales: 225000,
          non_cash_sales: 140000,
          cash_expenses: 0,
          status: 'closed',
          notes: 'Tutup shift sesuai'
        }
      ],
      targetOmset: {
        default_target: 25000000,
        default_margin_pct: 28,
        targets: {
          [ymNow]: { target: 25000000, margin_pct: 28, work_days: 30 }
        }
      },
      auditLogs: [
        { id: 'aud-1', ts: toSQL(daysAgo(0), 7, 30), actor: 'apt. Rina Permata, S.Farm', action: 'SHIFT_OPEN', detail: 'Membuka Shift Pagi (kas awal Rp 300.000)' },
        { id: 'aud-2', ts: toSQL(daysAgo(0), 8, 25), actor: 'Budi Santoso', action: 'SALE_CREATE', detail: 'Transaksi ' + baseState.transactions[0].id + ' (Ibu Sari Dewi)' },
        { id: 'aud-3', ts: toSQL(daysAgo(1), 21, 0), actor: 'Siti Rahma', action: 'SHIFT_CLOSE', detail: 'Tutup Shift Sore — selisih Rp 0' },
        { id: 'aud-4', ts: toSQL(daysAgo(3), 11, 30), actor: 'apt. Rina Permata, S.Farm', action: 'RCV_CREATE', detail: 'Penerimaan faktur FK-AAM-44109 dari PT Anugrah Argon Medica' }
      ],
      destructions: [],
      autoBackup: {
        enabled: true,
        keep: 14,
        backupDir: 'Demo Web (sessionStorage)',
        lastBackupAt: toISO(daysAgo(1)) + ' 20:00:00',
        lastStatus: 'Simulasi Web Demo'
      },
      remotePin: '482910',
      remoteHttpsMode: 'http',
      remoteClients: []
    };
  }

  // ---------- Load / Persist in sessionStorage ----------
  function loadState() {
    try {
      const raw = window.sessionStorage.getItem(STATE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && Array.isArray(parsed.medicines)) {
          return parsed;
        }
      }
    } catch (_) {}
    const fresh = createDemoSeedState();
    saveState(fresh);
    return fresh;
  }
  function saveState(st) {
    try { window.sessionStorage.setItem(STATE_KEY, JSON.stringify(st)); } catch (_) {}
  }
  function loadExtra(baseSt) {
    try {
      const raw = window.sessionStorage.getItem(EXTRA_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (_) {}
    const fresh = createDemoExtraState(baseSt);
    saveExtra(fresh);
    return fresh;
  }
  function saveExtra(ex) {
    try { window.sessionStorage.setItem(EXTRA_KEY, JSON.stringify(ex)); } catch (_) {}
  }

  let demoState = loadState();
  let demoExtra = loadExtra(demoState);

  function addAudit(action, detail, actor) {
    demoExtra.auditLogs.unshift({
      id: 'aud-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
      ts: toSQL(new Date()),
      actor: actor || 'Pengunjung Demo',
      action: action,
      detail: detail
    });
    if (demoExtra.auditLogs.length > 200) demoExtra.auditLogs.length = 200;
    saveExtra(demoExtra);
  }

  // ---------- Delta Merge ----------
  function applyDelta(payload) {
    if (!payload || typeof payload !== 'object') return { ok: true };
    if (payload.resetAll) {
      COLLECTIONS.forEach(c => { demoState[c] = []; });
      demoState.priceHistory = [];
    }
    const upserts = payload.upserts || {};
    const deletes = payload.deletes || {};
    COLLECTIONS.forEach(col => {
      if (!Array.isArray(demoState[col])) demoState[col] = [];
      const delIds = new Set((Array.isArray(deletes[col]) ? deletes[col] : []).map(String));
      if (delIds.size) {
        demoState[col] = demoState[col].filter(it => !delIds.has(String(it && it.id)));
      }
      const ups = Array.isArray(upserts[col]) ? upserts[col] : [];
      if (ups.length) {
        const idxMap = new Map();
        demoState[col].forEach((it, i) => { idxMap.set(String(it && it.id), i); });
        ups.forEach(item => {
          if (!item || typeof item !== 'object') return;
          const id = String(item.id || '');
          if (idxMap.has(id)) {
            demoState[col][idxMap.get(id)] = item;
          } else {
            demoState[col].unshift(item);
            idxMap.set(id, 0);
            demoState[col].forEach((x, i) => idxMap.set(String(x && x.id), i));
          }
        });
      }
    });
    if (payload.meta && typeof payload.meta === 'object') {
      Object.keys(payload.meta).forEach(k => {
        if (k === 'priceHistory' && Array.isArray(payload.meta.priceHistory)) {
          demoState.priceHistory = payload.meta.priceHistory;
        } else if (k === 'priceHistoryAppend' && Array.isArray(payload.meta.priceHistoryAppend)) {
          if (!Array.isArray(demoState.priceHistory)) demoState.priceHistory = [];
          const seen = new Set(demoState.priceHistory.map(h => String(h && h.id)));
          payload.meta.priceHistoryAppend.forEach(h => {
            if (h && !seen.has(String(h.id))) demoState.priceHistory.push(h);
          });
        } else if (!COLLECTIONS.includes(k)) {
          demoState[k] = payload.meta[k];
        }
      });
    }
    if (demoState.settings) {
      // Pastikan demo tidak terkunci otomatis
      demoState.settings.lockEnabled = false;
    }
    saveState(demoState);
    return { ok: true, updatedAt: new Date().toISOString() };
  }

  // ---------- Computed API Builders ----------
  function isVoidTx(tx) {
    const st = String((tx && tx.status) || '').toLowerCase();
    return ['batal', 'void', 'dibatalkan', 'cancelled', 'canceled'].includes(st);
  }
  function txTotal(tx) {
    const t = num(tx.total);
    if (t > 0) return t;
    return Math.max(0, num(tx.subtotal) - num(tx.discount));
  }
  function txDate10(tx) {
    return String((tx && tx.date) || '').replace('T', ' ').slice(0, 10);
  }

  function computeDashboardKpi(todayIso) {
    const tIso = (todayIso && /^\d{4}-\d{2}-\d{2}$/.test(todayIso)) ? todayIso : toISO(new Date());
    const ym = tIso.slice(0, 7);
    const daily = {};
    let todayTxCount = 0;
    const medBuy = {};
    (demoState.medicines || []).forEach(m => { medBuy[String(m.id)] = num(m.buyPrice); });

    (demoState.transactions || []).forEach(tx => {
      if (isVoidTx(tx)) return;
      const d = txDate10(tx);
      if (d.slice(0, 7) !== ym) return;
      if (d === tIso) todayTxCount++;
      if (!daily[d]) daily[d] = { omset: 0, hpp: 0 };
      daily[d].omset += txTotal(tx);
      daily[d].hpp += num(tx.hppTotal);
    });

    (demoState.returns || []).forEach(r => {
      const rt = String(r.type || r.returnType || 'Retur Penjualan').trim();
      if (rt !== 'Retur Penjualan') return;
      const d = String(r.date || '').replace('T', ' ').slice(0, 10);
      if (d.slice(0, 7) !== ym) return;
      if (!daily[d]) daily[d] = { omset: 0, hpp: 0 };
      const rval = Math.max(0, num(r.value || r.total));
      const rhpp = Math.max(0, num(r.qty)) * Math.max(1, num(r.unitConversion, 1)) * (medBuy[String(r.medicineId)] || num(r.buyPrice));
      daily[d].omset = Math.max(0, daily[d].omset - rval);
      daily[d].hpp = Math.max(0, daily[d].hpp - rhpp);
    });

    const todayEntry = daily[tIso] || { omset: 0, hpp: 0 };
    const omsetMonth = Object.values(daily).reduce((s, v) => s + v.omset, 0);
    const hppMonth = Object.values(daily).reduce((s, v) => s + v.hpp, 0);
    const labaMonth = omsetMonth - hppMonth;
    const expMonth = (demoState.expenses || [])
      .filter(e => String(e.date || '').slice(0, 7) === ym)
      .reduce((s, e) => s + Math.max(0, num(e.amount)), 0);
    const soVarMonth = (demoState.stockOpnames || [])
      .filter(o => String(o.date || '').slice(0, 7) === ym && String(o.status || '').toLowerCase() !== 'batal')
      .reduce((s, o) => s + num(o.valueImpact), 0);
    const pphPct = Math.max(0, num(demoState.settings && demoState.settings.pphFinalPct));
    const incSo = Boolean(demoState.settings && demoState.settings.pnlIncludeSoVariance);
    const pphMonth = omsetMonth * (pphPct / 100);
    const labaBersih = labaMonth - expMonth - pphMonth + (incSo ? soVarMonth : 0);

    return {
      ok: true,
      today: tIso,
      omsetToday: todayEntry.omset,
      todayTxCount: todayTxCount,
      omsetMonth: omsetMonth,
      hppMonth: hppMonth,
      labaMonth: labaMonth,
      expensesMonth: expMonth,
      soVarianceMonth: soVarMonth,
      pphFinalPct: pphPct,
      pphFinalMonth: pphMonth,
      pnlIncludeSoVariance: incSo,
      labaBersihMonth: labaBersih
    };
  }

  function computeDefekta(qs) {
    const q = String(qs.get('q') || '').trim().toLowerCase();
    const urgencyF = String(qs.get('urgency') || '').trim().toLowerCase();
    const abcF = String(qs.get('abc_class') || '').trim().toLowerCase();
    const catF = String(qs.get('category') || '').trim().toLowerCase();
    const supF = String(qs.get('supplier') || '').trim().toLowerCase();
    const salesDays = [7, 14, 30, 60, 90].includes(parseInt(qs.get('sales_days'), 10)) ? parseInt(qs.get('sales_days'), 10) : 30;
    const thresholdDays = Math.max(1, Math.min(60, parseInt(qs.get('threshold_days'), 10) || 7));
    const leadDays = Math.max(0, Math.min(60, parseInt(qs.get('lead_days'), 10) || num(demoState.settings.minMaxLeadTimeDays, 3)));
    const safetyDays = Math.max(0, Math.min(60, parseInt(qs.get('safety_days'), 10) || num(demoState.settings.minMaxSafetyDays, 2)));
    const cycleDays = Math.max(1, Math.min(180, parseInt(qs.get('cycle_days'), 10) || num(demoState.settings.minMaxCycleDays, 14)));

    const refEnd = toISO(new Date());
    const soldMap = {};
    const revMap = {};
    (demoState.transactions || []).forEach(tx => {
      if (isVoidTx(tx)) return;
      (tx.items || []).forEach(it => {
        const mid = String(it.medicineId || it.id);
        soldMap[mid] = (soldMap[mid] || 0) + num(it.qty) * Math.max(1, num(it.unitConversion, 1));
        revMap[mid] = (revMap[mid] || 0) + num(it.subtotal || it.total || (num(it.qty) * num(it.sellPrice || it.price)));
      });
    });

    const pbfPrices = {};
    const supPhone = {};
    (demoState.suppliers || []).forEach(s => { supPhone[s.name] = s.phone || ''; });
    (demoState.receivings || []).forEach(r => {
      (r.items || []).forEach(it => {
        const mid = String(it.medicineId || it.id);
        if (!pbfPrices[mid]) pbfPrices[mid] = [];
        pbfPrices[mid].push({
          supplier_name: r.supplier || '-',
          phone: supPhone[r.supplier] || '',
          unit_price: num(it.buyPrice || (num(it.unitPrice) / Math.max(1, num(it.unitConversion, 1)))),
          purchase_price: num(it.unitPrice || (num(it.buyPrice) * Math.max(1, num(it.unitConversion, 1)))),
          date: r.date || refEnd,
          date_fmt: fmtDateId(r.date || refEnd),
          invoice_no: r.invoiceNo || '-'
        });
      });
    });

    const totalRev = Object.values(revMap).reduce((s, v) => s + v, 0) || 1;
    const sortedRev = (demoState.medicines || []).map(m => ({ id: m.id, rev: revMap[m.id] || 0 })).sort((a, b) => b.rev - a.rev);
    let cum = 0;
    const abcMap = {};
    sortedRev.forEach(x => {
      if (x.rev <= 0) { abcMap[x.id] = { cls: 'Dead', share: 0 }; return; }
      const share = (x.rev / totalRev) * 100;
      cum += share;
      const cls = cum <= 70 ? 'A' : (cum <= 90 ? 'B' : 'C');
      abcMap[x.id] = { cls, share: Number(share.toFixed(1)) };
    });

    const cats = new Set();
    const sups = new Set((demoState.suppliers || []).map(s => s.name));
    const allRecs = [];
    const pbfCompareFlat = [];

    (demoState.medicines || []).forEach(m => {
      if (m.category) cats.add(m.category);
      const mid = String(m.id);
      const sold = soldMap[mid] || 0;
      const avgDaily = sold / salesDays;
      const stock = num(m.stock);
      const daysCover = avgDaily > 0 ? stock / avgDaily : null;
      const recMin = Math.max(num(m.minStock), Math.ceil(avgDaily * (leadDays + safetyDays)));
      const recMax = Math.max(recMin + 1, Math.ceil(avgDaily * (leadDays + safetyDays + cycleDays)));
      let statusKey = 'aman', statusLabel = 'Aman', rank = 3, needs = false;
      if (stock <= 0) { statusKey = 'habis'; statusLabel = 'Habis'; rank = 0; needs = true; }
      else if (daysCover !== null && daysCover <= thresholdDays) { statusKey = 'kritis'; statusLabel = 'Kritis'; rank = 1; needs = true; }
      else if (stock <= recMin || stock <= num(m.minStock)) { statusKey = 'min'; statusLabel = 'Di Bawah Min'; rank = 2; needs = true; }
      const orderQty = needs ? Math.max(10, recMax - stock) : 0;
      const uConv = Math.max(1, num(m.unitConversion, 1));
      const orderQtyP = needs ? Math.ceil(orderQty / uConv) : 0;
      const plist = (pbfPrices[mid] || []).slice().sort((a, b) => a.unit_price - b.unit_price);
      const cheapest = plist[0] || { supplier_name: (demoState.suppliers[0] || {}).name || '-', phone: '', unit_price: num(m.buyPrice), purchase_price: num(m.buyPrice) * uConv, date: refEnd, date_fmt: fmtDateId(refEnd) };
      const latest = (pbfPrices[mid] || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)))[0] || cheapest;
      const savingsUnit = Math.max(0, latest.unit_price - cheapest.unit_price);
      const estCost = Math.round(orderQty * cheapest.unit_price);
      const estSav = Math.round(orderQty * savingsUnit);
      const abc = abcMap[mid] || { cls: 'Dead', share: 0 };

      plist.forEach(p => {
        pbfCompareFlat.push({
          medicine_id: mid, sku: m.sku, name: m.name, unit: m.unit,
          purchase_unit: m.purchaseUnit || 'Box', supplier_name: p.supplier_name,
          unit_price: p.unit_price, purchase_price: p.purchase_price, date: p.date, date_fmt: p.date_fmt, invoice_no: p.invoice_no
        });
      });

      allRecs.push({
        id: mid, sku: m.sku, name: m.name, category: m.category,
        abc_class: abc.cls, share_pct: abc.share,
        status_key: statusKey, status_label: statusLabel, urgency_rank: rank, needs_reorder: needs,
        stock: stock, unit: m.unit, purchase_unit: m.purchaseUnit || 'Box', unit_conversion: uConv,
        net_sold: sold, avg_daily: Number(avgDaily.toFixed(2)), days_cover: daysCover !== null ? Number(daysCover.toFixed(1)) : null,
        min_stock: num(m.minStock), rec_min_stock: recMin, rec_max_stock: recMax,
        order_qty: orderQty, order_qty_purchase: orderQtyP,
        master_buy_price: num(m.buyPrice),
        cheapest_pbf_3m: cheapest.supplier_name, cheapest_phone_3m: cheapest.phone,
        cheapest_price_3m: cheapest.unit_price, cheapest_price_purchase_3m: cheapest.purchase_price,
        cheapest_date_3m: cheapest.date, cheapest_date_fmt: cheapest.date_fmt,
        last_pbf: latest.supplier_name, last_phone: latest.phone,
        last_price: latest.unit_price, last_date: latest.date, last_date_fmt: latest.date_fmt,
        last_outside_3m: false, pbf_count_3m: plist.length, pbf_compare_3m: plist,
        savings_per_unit: savingsUnit, est_order_cost: estCost, est_savings: estSav
      });
    });

    const filtered = allRecs.filter(r => {
      if (urgencyF === 'habis' && r.status_key !== 'habis') return false;
      if (urgencyF === 'kritis' && r.status_key !== 'kritis') return false;
      if (urgencyF === 'min' && r.status_key !== 'min') return false;
      if (urgencyF !== 'all_meds' && urgencyF !== 'habis' && urgencyF !== 'kritis' && urgencyF !== 'min' && !r.needs_reorder) return false;
      if (abcF && r.abc_class.toLowerCase() !== abcF) return false;
      if (catF && r.category.toLowerCase() !== catF) return false;
      if (supF && r.cheapest_pbf_3m.toLowerCase() !== supF && r.last_pbf.toLowerCase() !== supF) return false;
      if (q && !(r.name.toLowerCase().includes(q) || r.sku.toLowerCase().includes(q) || r.category.toLowerCase().includes(q))) return false;
      return true;
    }).sort((a, b) => a.urgency_rank - b.urgency_rank || a.name.localeCompare(b.name));

    return {
      ok: true,
      summary: {
        total_defekta: filtered.length,
        cnt_habis: allRecs.filter(r => r.status_key === 'habis').length,
        cnt_kritis: allRecs.filter(r => r.status_key === 'kritis').length,
        cnt_min: allRecs.filter(r => r.status_key === 'min').length,
        cnt_a: allRecs.filter(r => r.abc_class === 'A').length,
        cnt_b: allRecs.filter(r => r.abc_class === 'B').length,
        cnt_c: allRecs.filter(r => r.abc_class === 'C').length,
        cnt_dead: allRecs.filter(r => r.abc_class === 'Dead').length,
        est_total_cost: filtered.reduce((s, r) => s + r.est_order_cost, 0),
        est_savings_3m: filtered.reduce((s, r) => s + r.est_savings, 0),
        total_meds_scanned: allRecs.length
      },
      rows: filtered,
      pbf_compare_rows: pbfCompareFlat,
      options: { categories: Array.from(cats).sort(), suppliers: Array.from(sups).sort() },
      meta: {
        sales_start: toISO(daysAgo(salesDays - 1)), sales_end: refEnd,
        rcv_start_90: toISO(daysAgo(90)), rcv_end_90: refEnd,
        sales_days: salesDays, threshold_days: thresholdDays,
        lead_days: leadDays, safety_days: safetyDays, cycle_days: cycleDays
      }
    };
  }

  function buildCustomersList(qs) {
    const q = String(qs.get('q') || '').trim().toLowerCase();
    const showInactive = String(qs.get('status') || 'active').toLowerCase() === 'inactive';
    const page = Math.max(1, parseInt(qs.get('page'), 10) || 1);
    const pageSize = Math.max(1, Math.min(200, parseInt(qs.get('page_size'), 10) || 25));
    const ymNow = toISO(new Date()).slice(0, 7);

    const enriched = demoExtra.customers.map(c => {
      const txs = (demoState.transactions || []).filter(t => !isVoidTx(t) && (String(t.customer || '').toLowerCase() === c.name.toLowerCase() || (c.phone && String(t.customerPhone || '') === c.phone)));
      const spend = txs.reduce((s, t) => s + txTotal(t), 0);
      const last = txs.map(t => txDate10(t)).sort().pop() || '';
      const unpaid = txs.filter(t => String(t.paymentMethod) === 'Piutang' && String(t.status) !== 'Lunas').reduce((s, t) => s + txTotal(t), 0);
      return Object.assign({}, c, {
        tx_count: txs.length,
        total_spend: spend,
        unpaid_amount: unpaid,
        last_visit: last ? fmtDateId(last) : '-',
        has_allergy: Boolean(c.allergies && c.allergies.trim())
      });
    });

    const filtered = enriched.filter(c => {
      if (showInactive ? c.is_active === 1 : c.is_active === 0) return false;
      if (q && !(c.name.toLowerCase().includes(q) || String(c.phone || '').includes(q) || String(c.address || '').toLowerCase().includes(q))) return false;
      return true;
    });
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const rows = filtered.slice((page - 1) * pageSize, page * pageSize);

    return {
      ok: true,
      rows,
      pagination: { page, page_size: pageSize, total, total_pages: totalPages },
      summary: {
        total_active: demoExtra.customers.filter(c => c.is_active === 1).length,
        with_phone: demoExtra.customers.filter(c => c.is_active === 1 && c.phone).length,
        with_allergy: demoExtra.customers.filter(c => c.is_active === 1 && c.allergies).length,
        new_this_month: demoExtra.customers.filter(c => c.is_active === 1 && String(c.created_at || '').slice(0, 7) === ymNow).length,
        total_inactive: demoExtra.customers.filter(c => c.is_active === 0).length
      }
    };
  }

  function buildReportV2(tab, qs) {
    const limit = Math.max(1, Math.min(5000, parseInt(qs.get('limit'), 10) || 50));
    const offset = Math.max(0, parseInt(qs.get('offset'), 10) || 0);
    const q = String(qs.get('q') || '').trim().toLowerCase();
    const latest = toISO(new Date());
    const txs = (demoState.transactions || []).filter(t => !isVoidTx(t));
    const meds = demoState.medicines || [];
    const rcvs = demoState.receivings || [];
    const exps = demoState.expenses || [];
    const rets = demoState.returns || [];

    let title = 'Laporan Apotek';
    let subtitle = 'Data simulasi web demo';
    let headers = [];
    let rows = [];
    let cards = [];
    let meta = { latestDataDate: latest };

    if (tab === 'nota' || tab === 'sales') {
      title = 'Laporan Penjualan per Nota';
      headers = [
        { key: 'invoice', label: 'No. Nota' },
        { key: 'date_fmt', label: 'Tanggal' },
        { key: 'customer', label: 'Pelanggan' },
        { key: 'payment_method', label: 'Bayar' },
        { key: 'cashier', label: 'Kasir' },
        { key: 'total', label: 'Total', align: 'right', kind: 'money' }
      ];
      rows = txs.map(t => ({ id: t.id, invoice: t.id, date_fmt: fmtDateId(t.date), customer: t.customer, payment_method: t.paymentMethod, cashier: t.cashier, total: txTotal(t) }));
      const sum = rows.reduce((s, r) => s + r.total, 0);
      cards = [{ label: 'Total Nota', value: String(rows.length) }, { label: 'Total Omset', value: fmtRp(sum), tone: 'emerald' }, { label: 'Rata-rata / Nota', value: fmtRp(rows.length ? sum / rows.length : 0) }];
    } else if (tab === 'item') {
      title = 'Laporan Penjualan per Item Obat';
      const agg = {};
      txs.forEach(t => (t.items || []).forEach(it => {
        const k = it.name;
        if (!agg[k]) agg[k] = { name: k, sku: it.sku || '-', qty: 0, omset: 0, hpp: 0 };
        agg[k].qty += num(it.qty);
        agg[k].omset += num(it.subtotal || num(it.qty) * num(it.sellPrice));
        agg[k].hpp += num(it.qty) * num(it.buyPrice);
      }));
      headers = [
        { key: 'sku', label: 'SKU' }, { key: 'name', label: 'Nama Obat' },
        { key: 'qty', label: 'Qty', align: 'right' },
        { key: 'omset', label: 'Omset', align: 'right', kind: 'money' },
        { key: 'laba', label: 'Laba Kotor', align: 'right', kind: 'money' }
      ];
      rows = Object.values(agg).map(a => ({ sku: a.sku, name: a.name, qty: a.qty, omset: a.omset, laba: a.omset - a.hpp })).sort((a, b) => b.omset - a.omset);
      cards = [{ label: 'Jenis Obat Terjual', value: String(rows.length) }, { label: 'Total Qty', value: String(rows.reduce((s, r) => s + r.qty, 0)) }, { label: 'Total Laba Kotor', value: fmtRp(rows.reduce((s, r) => s + r.laba, 0)), tone: 'emerald' }];
    } else if (tab === 'resep') {
      title = 'Laporan Pelayanan Resep';
      const rxs = txs.filter(t => t.saleType === 'Resep');
      headers = [
        { key: 'rx_no', label: 'No. Resep' }, { key: 'date_fmt', label: 'Tanggal' },
        { key: 'patient', label: 'Pasien' }, { key: 'doctor', label: 'Dokter' },
        { key: 'total', label: 'Total', align: 'right', kind: 'money' }
      ];
      rows = rxs.map(t => ({ rx_no: t.rxNo || t.id, date_fmt: fmtDateId(t.date), patient: t.patientName || t.customer, doctor: t.doctorName || '-', total: txTotal(t) }));
      cards = [{ label: 'Jumlah Resep', value: String(rows.length) }, { label: 'Nilai Resep', value: fmtRp(rows.reduce((s, r) => s + r.total, 0)), tone: 'emerald' }];
    } else if (tab === 'retur_batal' || tab === 'retur_pbf') {
      const isPbf = tab === 'retur_pbf';
      title = isPbf ? 'Laporan Retur Pembelian (PBF)' : 'Laporan Retur Penjualan & Batal';
      headers = [
        { key: 'id', label: 'ID' }, { key: 'date_fmt', label: 'Tanggal' },
        { key: 'medicine', label: 'Obat' }, { key: 'qty', label: 'Qty', align: 'right' },
        { key: 'reason', label: 'Alasan' }, { key: 'value', label: 'Nilai', align: 'right', kind: 'money' }
      ];
      rows = rets.filter(r => isPbf ? r.type === 'Retur Pembelian' : r.type !== 'Retur Pembelian')
        .map(r => ({ id: r.id, date_fmt: fmtDateId(r.date), medicine: r.medicineName, qty: r.qty, reason: r.reason, value: num(r.value) }));
      cards = [{ label: 'Total Retur', value: String(rows.length) }, { label: 'Nilai Retur', value: fmtRp(rows.reduce((s, r) => s + r.value, 0)), tone: 'amber' }];
    } else if (tab === 'sp') {
      title = 'Laporan Surat Pesanan (SP)';
      headers = [{ key: 'id', label: 'No. SP' }, { key: 'date_fmt', label: 'Tanggal' }, { key: 'supplier', label: 'PBF' }, { key: 'sp_type', label: 'Jenis' }, { key: 'status', label: 'Status' }];
      rows = (demoState.purchaseOrders || []).map(p => ({ id: p.id, date_fmt: fmtDateId(p.date), supplier: p.supplier, sp_type: p.spType, status: p.status }));
      cards = [{ label: 'Total SP', value: String(rows.length) }, { label: 'Menunggu Datang', value: String(rows.filter(r => r.status !== 'Selesai').length), tone: 'amber' }];
    } else if (tab === 'penerimaan' || tab === 'receiving') {
      title = 'Laporan Penerimaan Barang (Faktur PBF)';
      headers = [{ key: 'invoice', label: 'No. Faktur' }, { key: 'date_fmt', label: 'Tanggal' }, { key: 'supplier', label: 'PBF' }, { key: 'status', label: 'Bayar' }, { key: 'total', label: 'Total', align: 'right', kind: 'money' }];
      rows = rcvs.map(r => ({ invoice: r.invoiceNo, date_fmt: fmtDateId(r.date), supplier: r.supplier, status: r.paymentStatus, total: num(r.totalPurchaseValue) }));
      cards = [{ label: 'Total Faktur', value: String(rows.length) }, { label: 'Total Belanja', value: fmtRp(rows.reduce((s, r) => s + r.total, 0)), tone: 'emerald' }];
    } else if (tab === 'hutang_pbf') {
      title = 'Laporan Hutang Jatuh Tempo PBF';
      const debt = rcvs.filter(r => String(r.paymentStatus || '').toLowerCase() !== 'lunas');
      headers = [{ key: 'invoice', label: 'No. Faktur' }, { key: 'supplier', label: 'PBF' }, { key: 'due_date', label: 'Jatuh Tempo' }, { key: 'status', label: 'Status' }, { key: 'amount', label: 'Sisa Hutang', align: 'right', kind: 'money' }];
      rows = debt.map(r => ({ id: r.id, invoice: r.invoiceNo, supplier: r.supplier, due_date: fmtDateId(r.dueDate), status: r.paymentStatus, amount: num(r.totalPurchaseValue) }));
      cards = [{ label: 'Faktur Belum Lunas', value: String(rows.length), tone: 'amber' }, { label: 'Total Hutang', value: fmtRp(rows.reduce((s, r) => s + r.amount, 0)), tone: 'rose' }];
    } else if (tab === 'piutang') {
      title = 'Laporan Piutang Pelanggan';
      const ar = txs.filter(t => t.paymentMethod === 'Piutang');
      headers = [{ key: 'invoice', label: 'No. Nota' }, { key: 'date_fmt', label: 'Tanggal' }, { key: 'customer', label: 'Pelanggan' }, { key: 'status', label: 'Status' }, { key: 'amount', label: 'Piutang', align: 'right', kind: 'money' }];
      rows = ar.map(t => ({ id: t.id, invoice: t.id, date_fmt: fmtDateId(t.date), customer: t.customer, status: t.status, amount: Math.max(0, txTotal(t) - num(t.paidAmount)) }));
      cards = [{ label: 'Total Nota Piutang', value: String(rows.length) }, { label: 'Sisa Piutang', value: fmtRp(rows.reduce((s, r) => s + r.amount, 0)), tone: 'amber' }];
    } else if (tab === 'kartu_stok' || tab === 'batch_fefo') {
      title = tab === 'batch_fefo' ? 'Laporan Batch & FEFO (Mendekati Kedaluwarsa)' : 'Ringkasan Kartu Stok Obat';
      headers = [{ key: 'sku', label: 'SKU' }, { key: 'name', label: 'Nama Obat' }, { key: 'batch', label: 'Batch' }, { key: 'expiry', label: 'ED' }, { key: 'stock', label: 'Stok', align: 'right' }, { key: 'value', label: 'Nilai Stok', align: 'right', kind: 'money' }];
      rows = meds.slice().sort((a, b) => String(a.expiryDate).localeCompare(String(b.expiryDate)))
        .map(m => ({ sku: m.sku, name: m.name, batch: m.batch || '-', expiry: fmtDateId(m.expiryDate), stock: num(m.stock), value: num(m.stock) * num(m.buyPrice) }));
      const totalVal = rows.reduce((s, r) => s + r.value, 0);
      cards = [{ label: 'Total SKU', value: String(rows.length) }, { label: 'Nilai Aset Stok', value: fmtRp(totalVal), tone: 'emerald' }];
    } else if (tab === 'berita_acara_so') {
      title = 'Berita Acara Stock Opname';
      headers = [{ key: 'id', label: 'ID SO' }, { key: 'date_fmt', label: 'Tanggal' }, { key: 'medicine', label: 'Obat' }, { key: 'sys', label: 'Sistem', align: 'right' }, { key: 'phys', label: 'Fisik', align: 'right' }, { key: 'impact', label: 'Dampak', align: 'right', kind: 'money' }];
      rows = (demoState.stockOpnames || []).map(o => ({ id: o.id, date_fmt: fmtDateId(o.date), medicine: o.medicineName, sys: num(o.systemStock), phys: num(o.physicalStock), impact: num(o.valueImpact) }));
      cards = [{ label: 'Item SO', value: String(rows.length) }, { label: 'Nilai Selisih', value: fmtRp(rows.reduce((s, r) => s + r.impact, 0)) }];
    } else if (tab === 'pemusnahan') {
      title = 'Berita Acara Pemusnahan Obat';
      headers = [{ key: 'date_fmt', label: 'Tanggal' }, { key: 'medicine', label: 'Obat' }, { key: 'qty', label: 'Qty', align: 'right' }, { key: 'reason', label: 'Alasan' }];
      rows = (demoExtra.destructions || []).map(d => ({ id: d.id, date_fmt: fmtDateId(d.date), medicine: d.medicine_name, qty: d.qty, reason: d.reason }));
      cards = [{ label: 'Total Pemusnahan', value: String(rows.length) }];
    } else if (tab === 'kas') {
      title = 'Buku Kas Masuk & Keluar';
      const cashIn = txs.filter(t => t.paymentMethod !== 'Piutang').map(t => ({ date_fmt: fmtDateId(t.date), desc: 'Penjualan ' + t.id + ' (' + t.paymentMethod + ')', in_val: txTotal(t), out_val: 0 }));
      const cashOut = exps.map(e => ({ date_fmt: fmtDateId(e.date), desc: 'Biaya: ' + e.title, in_val: 0, out_val: num(e.amount) }));
      rows = cashIn.concat(cashOut);
      headers = [{ key: 'date_fmt', label: 'Tanggal' }, { key: 'desc', label: 'Keterangan' }, { key: 'in_val', label: 'Masuk', align: 'right', kind: 'money' }, { key: 'out_val', label: 'Keluar', align: 'right', kind: 'money' }];
      const totIn = cashIn.reduce((s, r) => s + r.in_val, 0);
      const totOut = cashOut.reduce((s, r) => s + r.out_val, 0);
      cards = [{ label: 'Kas Masuk', value: fmtRp(totIn), tone: 'emerald' }, { label: 'Kas Keluar', value: fmtRp(totOut), tone: 'rose' }, { label: 'Arus Kas Bersih', value: fmtRp(totIn - totOut) }];
    } else if (tab === 'laba_bersih') {
      title = 'Laporan Laba Rugi Bersih';
      const kpi = computeDashboardKpi(latest);
      headers = [{ key: 'pos', label: 'Komponen' }, { key: 'amount', label: 'Nilai', align: 'right', kind: 'money' }];
      rows = [
        { pos: 'Omset Penjualan Bersih', amount: kpi.omsetMonth },
        { pos: 'Harga Pokok Penjualan (HPP)', amount: -kpi.hppMonth },
        { pos: 'Laba Kotor', amount: kpi.labaMonth },
        { pos: 'Biaya Operasional', amount: -kpi.expensesMonth },
        { pos: 'Estimasi PPh Final (' + kpi.pphFinalPct + '%)', amount: -kpi.pphFinalMonth },
        { pos: 'Laba Bersih Bulan Berjalan', amount: kpi.labaBersihMonth }
      ];
      cards = [{ label: 'Omset Bulan Ini', value: fmtRp(kpi.omsetMonth) }, { label: 'Laba Kotor', value: fmtRp(kpi.labaMonth), tone: 'emerald' }, { label: 'Laba Bersih', value: fmtRp(kpi.labaBersihMonth), tone: 'emerald' }];
    } else if (tab === 'neraca') {
      title = 'Neraca Sederhana (Simulasi)';
      const stockVal = meds.reduce((s, m) => s + num(m.stock) * num(m.buyPrice), 0);
      const arVal = txs.filter(t => t.paymentMethod === 'Piutang').reduce((s, t) => s + txTotal(t), 0);
      const apVal = rcvs.filter(r => r.paymentStatus !== 'Lunas').reduce((s, r) => s + num(r.totalPurchaseValue), 0);
      headers = [{ key: 'acc', label: 'Akun' }, { key: 'side', label: 'Kelompok' }, { key: 'val', label: 'Saldo', align: 'right', kind: 'money' }];
      rows = [
        { acc: 'Persediaan Obat', side: 'Aset', val: stockVal },
        { acc: 'Piutang Usaha', side: 'Aset', val: arVal },
        { acc: 'Hutang Dagang PBF', side: 'Kewajiban', val: apVal },
        { acc: 'Ekuitas Bersih (Estimasi)', side: 'Modal', val: stockVal + arVal - apVal }
      ];
      cards = [{ label: 'Total Aset', value: fmtRp(stockVal + arVal), tone: 'emerald' }, { label: 'Kewajiban', value: fmtRp(apVal), tone: 'rose' }];
    } else if (tab === 'audit_log') {
      title = 'Log Audit Aktivitas';
      headers = [{ key: 'ts', label: 'Waktu' }, { key: 'actor', label: 'Petugas' }, { key: 'action', label: 'Aksi' }, { key: 'detail', label: 'Detail' }];
      rows = demoExtra.auditLogs;
      cards = [{ label: 'Total Catatan', value: String(rows.length) }];
    }

    if (q) {
      rows = rows.filter(r => JSON.stringify(r).toLowerCase().includes(q));
    }
    return {
      ok: true, tab, title, subtitle, headers,
      rows: rows.slice(offset, offset + limit),
      total: rows.length, limit, offset, cards, meta
    };
  }

  function buildAnalysisV2(tab, qs) {
    const limit = Math.max(1, Math.min(5000, parseInt(qs.get('limit'), 10) || 50));
    const offset = Math.max(0, parseInt(qs.get('offset'), 10) || 0);
    const txs = (demoState.transactions || []).filter(t => !isVoidTx(t));
    const latest = toISO(new Date());
    let title = 'Analisis Apotek', subtitle = 'Data simulasi web demo', headers = [], rows = [], cards = [], chart = null;

    if (tab === 'pareto' || tab === 'profitabilitas') {
      const agg = {};
      txs.forEach(t => (t.items || []).forEach(it => {
        const k = it.name;
        if (!agg[k]) agg[k] = { name: k, qty: 0, omset: 0, hpp: 0 };
        agg[k].qty += num(it.qty);
        agg[k].omset += num(it.subtotal || num(it.qty) * num(it.sellPrice));
        agg[k].hpp += num(it.qty) * num(it.buyPrice);
      }));
      const totalOmset = Object.values(agg).reduce((s, a) => s + a.omset, 0) || 1;
      let cum = 0;
      rows = Object.values(agg).sort((a, b) => b.omset - a.omset).map(a => {
        const pct = (a.omset / totalOmset) * 100;
        cum += pct;
        const laba = a.omset - a.hpp;
        return { name: a.name, qty: a.qty, omset: a.omset, laba, margin_pct: a.omset ? (laba / a.omset) * 100 : 0, share_pct: pct, abc: cum <= 70 ? 'A' : (cum <= 90 ? 'B' : 'C') };
      });
      title = tab === 'pareto' ? 'Analisis Pareto (ABC)' : 'Analisis Profitabilitas Obat';
      headers = [{ key: 'name', label: 'Nama Obat' }, { key: 'qty', label: 'Qty', align: 'right', kind: 'int' }, { key: 'omset', label: 'Omset', align: 'right', kind: 'money' }, { key: 'laba', label: 'Laba', align: 'right', kind: 'money' }, { key: 'margin_pct', label: 'Margin', align: 'right', kind: 'pct' }, { key: 'abc', label: 'Kelas', align: 'center', kind: 'badge' }];
      cards = [{ label: 'Total Omset', value: fmtRp(totalOmset) }, { label: 'Produk Kelas A', value: String(rows.filter(r => r.abc === 'A').length) }];
      chart = { type: 'bar', labels: rows.slice(0, 8).map(r => r.name.slice(0, 14)), values: rows.slice(0, 8).map(r => r.omset), label: 'Omset (Rp)' };
    } else if (tab === 'tor') {
      title = 'Turnover Ratio (TOR) Persediaan';
      const agg = {};
      txs.forEach(t => (t.items || []).forEach(it => { agg[it.medicineId] = (agg[it.medicineId] || 0) + num(it.qty) * num(it.buyPrice); }));
      rows = (demoState.medicines || []).map(m => {
        const inv = num(m.stock) * num(m.buyPrice);
        const cogs = agg[m.id] || 0;
        return { name: m.name, stock_val: inv, cogs, tor: inv > 0 ? Number((cogs / inv).toFixed(2)) : 0 };
      }).sort((a, b) => b.tor - a.tor);
      headers = [{ key: 'name', label: 'Nama Obat' }, { key: 'stock_val', label: 'Nilai Stok', align: 'right', kind: 'money' }, { key: 'cogs', label: 'HPP Terjual', align: 'right', kind: 'money' }, { key: 'tor', label: 'TOR', align: 'right' }];
      cards = [{ label: 'Item Dianalisis', value: String(rows.length) }];
    } else if (tab === 'harga_pbf') {
      title = 'Perbandingan Harga Beli PBF';
      headers = [{ key: 'name', label: 'Obat' }, { key: 'supplier', label: 'PBF' }, { key: 'date_fmt', label: 'Tanggal' }, { key: 'price', label: 'Harga Beli / Unit', align: 'right', kind: 'money' }];
      (demoState.receivings || []).forEach(r => (r.items || []).forEach(it => rows.push({ name: it.name, supplier: r.supplier, date_fmt: fmtDateId(r.date), price: num(it.buyPrice) })));
      cards = [{ label: 'Baris Harga Faktur', value: String(rows.length) }];
    } else if (tab === 'tren_omzet') {
      title = 'Tren Omset Harian';
      const dm = {};
      txs.forEach(t => { const d = txDate10(t); dm[d] = (dm[d] || 0) + txTotal(t); });
      rows = Object.keys(dm).sort().map(d => ({ date: fmtDateId(d), omset: dm[d] }));
      headers = [{ key: 'date', label: 'Tanggal' }, { key: 'omset', label: 'Omset', align: 'right', kind: 'money' }];
      cards = [{ label: 'Hari Aktif', value: String(rows.length) }, { label: 'Total Omset', value: fmtRp(rows.reduce((s, r) => s + r.omset, 0)) }];
      chart = { type: 'line', labels: rows.map(r => r.date), values: rows.map(r => r.omset), label: 'Omset Harian' };
    } else if (tab === 'jam_sibuk') {
      title = 'Analisis Jam Sibuk Transaksi';
      const hm = {};
      txs.forEach(t => { const h = String(t.date || '').slice(11, 13) || '09'; hm[h] = (hm[h] || 0) + 1; });
      rows = Object.keys(hm).sort().map(h => ({ hour: h + ':00 - ' + h + ':59', tx_count: hm[h] }));
      headers = [{ key: 'hour', label: 'Rentang Jam' }, { key: 'tx_count', label: 'Jumlah Nota', align: 'right', kind: 'int' }];
      cards = [{ label: 'Total Transaksi', value: String(txs.length) }];
      chart = { type: 'bar', labels: rows.map(r => r.hour.slice(0, 5)), values: rows.map(r => r.tx_count), label: 'Transaksi' };
    } else if (tab === 'basket_size') {
      title = 'Analisis Basket Size (Rata-rata Belanja)';
      const tot = txs.reduce((s, t) => s + txTotal(t), 0);
      const totItem = txs.reduce((s, t) => s + (t.items || []).reduce((a, i) => a + num(i.qty), 0), 0);
      rows = txs.map(t => ({ id: t.id, date: fmtDateId(t.date), item_qty: (t.items || []).reduce((a, i) => a + num(i.qty), 0), total: txTotal(t) }));
      headers = [{ key: 'id', label: 'Nota' }, { key: 'date', label: 'Tanggal' }, { key: 'item_qty', label: 'Total Qty', align: 'right', kind: 'int' }, { key: 'total', label: 'Nilai Nota', align: 'right', kind: 'money' }];
      cards = [{ label: 'Rata-rata Nilai Nota', value: fmtRp(txs.length ? tot / txs.length : 0) }, { label: 'Rata-rata Qty/Nota', value: (txs.length ? (totItem / txs.length).toFixed(1) : '0') }];
    } else if (tab === 'repeat_order') {
      title = 'Analisis Repeat Order Pelanggan';
      const cm = {};
      txs.forEach(t => { const c = t.customer || 'Pelanggan Umum'; if (!cm[c]) cm[c] = { name: c, visits: 0, spend: 0 }; cm[c].visits++; cm[c].spend += txTotal(t); });
      rows = Object.values(cm).sort((a, b) => b.visits - a.visits || b.spend - a.spend);
      headers = [{ key: 'name', label: 'Pelanggan' }, { key: 'visits', label: 'Kunjungan', align: 'right', kind: 'int' }, { key: 'spend', label: 'Total Belanja', align: 'right', kind: 'money' }];
      cards = [{ label: 'Pelanggan Unik', value: String(rows.length) }];
    } else if (tab === 'performa_kasir') {
      title = 'Performa Kasir / Staff';
      const sm = {};
      txs.forEach(t => { const s = t.cashier || 'Admin'; if (!sm[s]) sm[s] = { name: s, tx: 0, omset: 0 }; sm[s].tx++; sm[s].omset += txTotal(t); });
      rows = Object.values(sm).sort((a, b) => b.omset - a.omset);
      headers = [{ key: 'name', label: 'Kasir / Staff' }, { key: 'tx', label: 'Nota', align: 'right', kind: 'int' }, { key: 'omset', label: 'Omset', align: 'right', kind: 'money' }];
      cards = [{ label: 'Staff Aktif', value: String(rows.length) }];
    } else {
      title = 'Performa Dokter Penulis Resep';
      const dm = {};
      txs.filter(t => t.doctorName).forEach(t => { const d = t.doctorName; if (!dm[d]) dm[d] = { name: d, rx: 0, omset: 0 }; dm[d].rx++; dm[d].omset += txTotal(t); });
      rows = Object.values(dm).sort((a, b) => b.omset - a.omset);
      headers = [{ key: 'name', label: 'Nama Dokter' }, { key: 'rx', label: 'Resep', align: 'right', kind: 'int' }, { key: 'omset', label: 'Omset Resep', align: 'right', kind: 'money' }];
      cards = [{ label: 'Dokter Tercatat', value: String(rows.length) }];
    }

    return {
      ok: true, tab, title, subtitle, headers,
      rows: rows.slice(offset, offset + limit),
      total: rows.length, limit, offset, cards, chart,
      meta: { latestDataDate: latest }
    };
  }

  // ---------- Mock QR SVG ----------
  function makeDemoQrSvg() {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">'
      + '<rect width="120" height="120" fill="#ffffff"/>'
      + '<rect x="8" y="8" width="32" height="32" fill="#0f172a"/><rect x="14" y="14" width="20" height="20" fill="#fff"/><rect x="18" y="18" width="12" height="12" fill="#0f172a"/>'
      + '<rect x="80" y="8" width="32" height="32" fill="#0f172a"/><rect x="86" y="14" width="20" height="20" fill="#fff"/><rect x="90" y="18" width="12" height="12" fill="#0f172a"/>'
      + '<rect x="8" y="80" width="32" height="32" fill="#0f172a"/><rect x="14" y="86" width="20" height="20" fill="#fff"/><rect x="18" y="90" width="12" height="12" fill="#0f172a"/>'
      + '<text x="60" y="64" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="bold" fill="#059669">DEMO</text>'
      + '<rect x="52" y="84" width="12" height="12" fill="#0f172a"/><rect x="72" y="84" width="12" height="12" fill="#0f172a"/><rect x="92" y="96" width="16" height="12" fill="#0f172a"/>'
      + '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  // ---------- HTTP Response Helper ----------
  function jsonResp(obj, status) {
    return new Response(JSON.stringify(obj), {
      status: status || 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  }

  function downloadBlob(content, filename, mime) {
    try {
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 250);
    } catch (_) {}
  }

  function parseBody(init) {
    if (!init || init.body == null) return {};
    if (typeof init.body === 'string') {
      try { return JSON.parse(init.body); } catch (_) { return {}; }
    }
    return {};
  }

  // ---------- Router ----------
  async function handleMockApi(urlObj, init) {
    const path = urlObj.pathname;
    const qs = urlObj.searchParams;
    const method = String((init && init.method) || 'GET').toUpperCase();

    // License & Security (auto-activated in Web Demo)
    if (path === '/api/license/status' || path === '/api/license/verify-online' || path === '/api/license/activate') {
      return jsonResp({
        ok: true,
        activated: true,
        hwid: DEMO_HWID,
        activationUrl: '#web-demo',
        email: 'demo@excelindonesia.net',
        licensedTo: 'Apotek Sehat Demo',
        activatedAt: toISO(daysAgo(30)) + ' 09:00:00',
        maskedKey: 'DEMO-****-****-2026',
        algo: 'WEB-DEMO-ISOLATED',
        message: 'Lisensi demo aktif otomatis.'
      });
    }
    if (path === '/api/pin/hint') {
      return jsonResp({ ok: true, hint: 'Mode Demo — layar kunci dinonaktifkan.' });
    }
    if (path.startsWith('/api/pin/')) {
      return jsonResp({ ok: true, message: 'Fitur pemulihan PIN disimulasikan (nonaktif di Web Demo).' });
    }

    // Core State & Delta
    if (path === '/api/state') {
      if (method === 'POST') {
        const body = parseBody(init);
        if (body && body.state && typeof body.state === 'object') {
          demoState = body.state;
          if (demoState.settings) demoState.settings.lockEnabled = false;
          saveState(demoState);
        }
        return jsonResp({ ok: true, updatedAt: new Date().toISOString() });
      }
      return jsonResp({
        ok: true,
        exists: true,
        updatedAt: new Date().toISOString(),
        state: clone(demoState)
      });
    }
    if (path === '/api/delta' && method === 'POST') {
      return jsonResp(applyDelta(parseBody(init)));
    }
    if (path === '/api/dashboard/kpi') {
      return jsonResp(computeDashboardKpi(qs.get('today')));
    }

    // Medicines Page
    if (path === '/api/medicines/page') {
      const limit = Math.max(1, Math.min(500, parseInt(qs.get('limit'), 10) || 50));
      const offset = Math.max(0, parseInt(qs.get('offset'), 10) || 0);
      const q = String(qs.get('q') || '').trim().toLowerCase();
      const cat = String(qs.get('category') || '').trim();
      const statusF = String(qs.get('status') || '').trim();
      const inStockOnly = ['1', 'true', 'yes'].includes(String(qs.get('inStockOnly') || '').toLowerCase());
      const todayIso = toISO(new Date());
      const soonIso = daysAhead(90);

      let list = (demoState.medicines || []).slice();
      if (cat) list = list.filter(m => m.category === cat);
      if (inStockOnly) list = list.filter(m => num(m.stock) > 0);
      if (statusF === 'Habis') list = list.filter(m => num(m.stock) <= 0);
      else if (statusF === 'Menipis') list = list.filter(m => num(m.stock) > 0 && num(m.stock) <= num(m.minStock));
      else if (statusF === 'Aman') list = list.filter(m => num(m.stock) > num(m.minStock));
      else if (statusF === 'Expired') list = list.filter(m => m.expiryDate && m.expiryDate < todayIso);
      else if (statusF === 'Akan Expired') list = list.filter(m => m.expiryDate && m.expiryDate >= todayIso && m.expiryDate <= soonIso);
      if (q) list = list.filter(m => (m.name + ' ' + m.sku + ' ' + (m.category || '') + ' ' + (m.notes || '')).toLowerCase().includes(q));
      list.sort((a, b) => String(a.name).localeCompare(String(b.name)));
      return jsonResp({ ok: true, total: list.length, items: list.slice(offset, offset + limit) });
    }

    // History Page
    if (path === '/api/history/page') {
      const kind = String(qs.get('type') || 'transactions').trim();
      const limit = Math.max(1, Math.min(500, parseInt(qs.get('limit'), 10) || 100));
      const offset = Math.max(0, parseInt(qs.get('offset'), 10) || 0);
      const q = String(qs.get('q') || '').trim().toLowerCase();
      const medId = String(qs.get('medicineId') || '').trim();
      const dFrom = String(qs.get('dateFrom') || '').slice(0, 10);
      const dTo = String(qs.get('dateTo') || '').slice(0, 10);

      let list = Array.isArray(demoState[kind]) ? demoState[kind].slice() : [];
      if (medId) {
        list = list.filter(it => String(it.medicineId || '') === medId || (Array.isArray(it.items) && it.items.some(x => String(x.medicineId || x.id) === medId)));
      }
      if (dFrom) list = list.filter(it => String(it.date || '').slice(0, 10) >= dFrom);
      if (dTo) list = list.filter(it => String(it.date || '').slice(0, 10) <= dTo);
      if (q) list = list.filter(it => JSON.stringify(it).toLowerCase().includes(q));
      return jsonResp({ ok: true, total: list.length, items: list.slice(offset, offset + limit) });
    }

    // Defekta
    if (path === '/api/defekta') return jsonResp(computeDefekta(qs));

    // Target Omset
    if (path === '/api/target-omset') {
      const ym = /^\d{4}-\d{2}$/.test(String(qs.get('month') || '').slice(0, 7)) ? String(qs.get('month')).slice(0, 7) : toISO(new Date()).slice(0, 7);
      if (method === 'POST') {
        const b = parseBody(init);
        if (!demoExtra.targetOmset.targets) demoExtra.targetOmset.targets = {};
        demoExtra.targetOmset.targets[ym] = {
          target: num(b.target || 25000000),
          margin_pct: num(b.margin_pct || 28),
          work_days: parseInt(b.work_days, 10) || 30
        };
        saveExtra(demoExtra);
        addAudit('TARGET_OMSET', 'Update target omset bulan ' + ym);
      }
      const cfg = (demoExtra.targetOmset.targets && demoExtra.targetOmset.targets[ym]) || {};
      const mTxs = (demoState.transactions || []).filter(t => !isVoidTx(t) && txDate10(t).slice(0, 7) === ym);
      const realOmset = mTxs.reduce((s, t) => s + txTotal(t), 0);
      const realHpp = mTxs.reduce((s, t) => s + num(t.hppTotal), 0);
      const expTot = (demoState.expenses || []).filter(e => String(e.date || '').slice(0, 7) === ym).reduce((s, e) => s + num(e.amount), 0);
      return jsonResp({
        ok: true,
        month: ym,
        target: num(cfg.target || demoExtra.targetOmset.default_target || 25000000),
        margin_pct: num(cfg.margin_pct || demoExtra.targetOmset.default_margin_pct || 28),
        work_days: parseInt(cfg.work_days, 10) || 30,
        real_omset: realOmset,
        real_hpp: realHpp,
        real_gross_profit: realOmset - realHpp,
        tx_count: mTxs.length,
        expenses: expTot
      });
    }

    // Shifts
    if (path === '/api/shifts') {
      const items = demoExtra.shifts.map(s => {
        if (String(s.status).toLowerCase() === 'open') {
          const todayTxs = (demoState.transactions || []).filter(t => !isVoidTx(t) && txDate10(t) === toISO(new Date()));
          const cashSales = todayTxs.filter(t => t.paymentMethod === 'Tunai').reduce((sum, t) => sum + txTotal(t), 0);
          const nonCash = todayTxs.filter(t => t.paymentMethod !== 'Tunai').reduce((sum, t) => sum + txTotal(t), 0);
          return Object.assign({}, s, {
            tx_count: todayTxs.length,
            cash_sales: cashSales,
            non_cash_sales: nonCash,
            cash_expenses: 0,
            expected_cash: num(s.opening_cash) + cashSales
          });
        }
        return s;
      });
      const active = items.find(s => String(s.status).toLowerCase() === 'open') || null;
      return jsonResp({ ok: true, config: demoExtra.shiftConfig, active, shifts: items });
    }
    if (path === '/api/shifts/open' && method === 'POST') {
      const b = parseBody(init);
      const ns = {
        id: 'shf-' + Date.now(),
        cashier_name: b.cashier_name || 'Pengunjung Demo',
        shift_name: b.shift_name || 'Pagi',
        start_time: toSQL(new Date()),
        end_time: '',
        opening_cash: num(b.opening_cash || 0),
        status: 'open',
        notes: b.notes || ''
      };
      demoExtra.shifts.unshift(ns);
      saveExtra(demoExtra);
      addAudit('SHIFT_OPEN', 'Buka ' + ns.shift_name + ' oleh ' + ns.cashier_name);
      return jsonResp({ ok: true, shift: ns });
    }
    if (path === '/api/shifts/close' && method === 'POST') {
      const b = parseBody(init);
      const cur = demoExtra.shifts.find(s => String(s.status).toLowerCase() === 'open');
      if (cur) {
        cur.status = 'closed';
        cur.end_time = toSQL(new Date());
        cur.closing_cash = num(b.actual_cash || b.closing_cash || cur.opening_cash);
        cur.actual_cash = cur.closing_cash;
        cur.notes = b.notes || cur.notes;
        saveExtra(demoExtra);
        addAudit('SHIFT_CLOSE', 'Tutup ' + cur.shift_name);
      }
      return jsonResp({ ok: true, shift: cur || null });
    }
    if (path === '/api/shifts/config' && method === 'POST') {
      Object.assign(demoExtra.shiftConfig, parseBody(init));
      saveExtra(demoExtra);
      return jsonResp({ ok: true, config: demoExtra.shiftConfig });
    }

    // Audit Logs
    if (path === '/api/audit-logs') {
      const q = String(qs.get('q') || '').trim().toLowerCase();
      const limit = Math.max(1, Math.min(1000, parseInt(qs.get('limit'), 10) || 100));
      const offset = Math.max(0, parseInt(qs.get('offset'), 10) || 0);
      let list = demoExtra.auditLogs || [];
      if (q) list = list.filter(a => (a.action + ' ' + a.detail + ' ' + a.actor).toLowerCase().includes(q));
      return jsonResp({ ok: true, items: list.slice(offset, offset + limit), total: list.length });
    }
    if (path === '/api/audit-logs/clear' && method === 'POST') {
      demoExtra.auditLogs = [];
      saveExtra(demoExtra);
      return jsonResp({ ok: true });
    }

    // Customers
    if (path === '/api/customers') return jsonResp(buildCustomersList(qs));
    if (path === '/api/customers/suggest') {
      const q = String(qs.get('q') || '').trim().toLowerCase();
      const items = demoExtra.customers.filter(c => c.is_active === 1 && (!q || c.name.toLowerCase().includes(q) || String(c.phone || '').includes(q))).slice(0, 10);
      return jsonResp({ ok: true, items, rows: items });
    }
    if (path === '/api/customers/detail') {
      const id = String(qs.get('id') || '');
      const cust = demoExtra.customers.find(c => String(c.id) === id);
      if (!cust) return jsonResp({ ok: false, error: 'Pelanggan tidak ditemukan.' }, 404);
      const txs = (demoState.transactions || []).filter(t => String(t.customer || '').toLowerCase() === cust.name.toLowerCase())
        .map(t => ({
          id: t.id, invoice_no: t.id, date: txDate10(t), date_fmt: fmtDateId(t.date),
          payment_method: t.paymentMethod, sale_type: t.saleType, total: txTotal(t),
          status: t.status || 'Selesai', is_void: isVoidTx(t), rx_no: t.rxNo || '',
          doctor_name: t.doctorName || '', item_count: (t.items || []).length
        }));
      const tot = txs.reduce((s, t) => s + t.total, 0);
      return jsonResp({
        ok: true, customer: cust,
        stats: {
          tx_count: txs.length, total_spend: tot, avg_basket: txs.length ? tot / txs.length : 0,
          rx_count: txs.filter(t => t.sale_type === 'Resep').length,
          unpaid_amount: txs.filter(t => t.payment_method === 'Piutang').reduce((s, t) => s + t.total, 0),
          last_visit: txs[0] ? txs[0].date_fmt : '-', first_visit: txs[txs.length - 1] ? txs[txs.length - 1].date_fmt : '-'
        },
        transactions: txs
      });
    }
    if (path === '/api/customers/status' && method === 'POST') {
      const b = parseBody(init);
      const c = demoExtra.customers.find(x => String(x.id) === String(b.id));
      if (c) { c.is_active = b.action === 'activate' ? 1 : 0; saveExtra(demoExtra); }
      return jsonResp({ ok: true });
    }
    if (path === '/api/customers/sync' && method === 'POST') {
      let added = 0;
      const seen = new Set(demoExtra.customers.map(c => c.name.toLowerCase()));
      (demoState.transactions || []).forEach(t => {
        const nm = String(t.customer || '').trim();
        if (nm && nm !== 'Pelanggan Umum' && !seen.has(nm.toLowerCase())) {
          seen.add(nm.toLowerCase());
          demoExtra.customers.push({ id: 'cust-' + Date.now() + '-' + added, name: nm, phone: t.customerPhone || '', address: '', allergies: '', is_active: 1, created_at: toISO(new Date()) });
          added++;
        }
      });
      saveExtra(demoExtra);
      return jsonResp({ ok: true, added, total: demoExtra.customers.length });
    }

    // Mutasi Obat
    if (path === '/api/mutasi') {
      if (method === 'POST') {
        const b = parseBody(init);
        const id = 'mut-' + Date.now();
        const dir = b.direction === 'masuk' ? 'masuk' : 'keluar';
        const items = Array.isArray(b.items) ? b.items : [];
        const doc = {
          id,
          doc_no: (dir === 'masuk' ? 'MT-IN-' : 'MT-OUT-') + String(demoExtra.mutations.length + 1).padStart(3, '0'),
          direction: dir,
          date: b.date || toISO(new Date()),
          partner_pharmacy: b.partner_pharmacy || 'Apotek Mitra',
          partner_address: b.partner_address || '',
          partner_phone: b.partner_phone || '',
          reason: b.reason || '',
          sender_name: b.sender_name || '',
          receiver_name: b.receiver_name || '',
          status: 'Selesai',
          total_items: items.length,
          total_qty: items.reduce((s, i) => s + num(i.qty), 0),
          total_value: items.reduce((s, i) => s + num(i.qty) * num(i.buy_price), 0),
          notes: b.notes || '',
          created_at: new Date().toISOString(),
          items
        };
        demoExtra.mutations.unshift(doc);
        saveExtra(demoExtra);
        addAudit('MUTASI_CREATE', 'Mutasi ' + dir + ' ' + doc.doc_no);
        return jsonResp({ ok: true, id, doc_no: doc.doc_no });
      }
      const rows = demoExtra.mutations.map(m => Object.assign({}, m, { date_fmt: fmtDateId(m.date) }));
      return jsonResp({
        ok: true,
        summary: {
          total_docs: rows.length,
          cnt_keluar: rows.filter(r => r.direction === 'keluar' && r.status !== 'Batal').length,
          cnt_masuk: rows.filter(r => r.direction === 'masuk' && r.status !== 'Batal').length,
          cnt_batal: rows.filter(r => r.status === 'Batal').length,
          qty_keluar: rows.filter(r => r.direction === 'keluar').reduce((s, r) => s + num(r.total_qty), 0),
          qty_masuk: rows.filter(r => r.direction === 'masuk').reduce((s, r) => s + num(r.total_qty), 0),
          val_keluar: rows.filter(r => r.direction === 'keluar').reduce((s, r) => s + num(r.total_value), 0),
          val_masuk: rows.filter(r => r.direction === 'masuk').reduce((s, r) => s + num(r.total_value), 0)
        },
        rows,
        partners: [{ name: 'Apotek Harapan Cabang 2', address: 'Jl. Buah Batu No. 210', phone: '022-7501122' }]
      });
    }
    if (path === '/api/mutasi/detail') {
      const m = demoExtra.mutations.find(x => String(x.id) === String(qs.get('id') || ''));
      if (!m) return jsonResp({ ok: false, error: 'Dokumen mutasi tidak ditemukan.' }, 404);
      return jsonResp({
        ok: true,
        header: Object.assign({}, m, {
          date_fmt: fmtDateId(m.date),
          direction_label: m.direction === 'keluar' ? 'Mutasi Keluar (Pindah ke Apotek Lain)' : 'Mutasi Masuk (Terima dari Apotek Lain)'
        }),
        items: m.items || []
      });
    }
    if (path === '/api/mutasi/medicines') {
      const q = String(qs.get('q') || '').trim().toLowerCase();
      const lim = parseInt(qs.get('limit'), 10) || 30;
      const items = (demoState.medicines || []).filter(m => !q || (m.name + ' ' + m.sku).toLowerCase().includes(q)).slice(0, lim)
        .map(m => ({ id: m.id, sku: m.sku, name: m.name, unit: m.unit, stock: m.stock, buy_price: m.buyPrice, batch: m.batch, expiry_date: m.expiryDate }));
      return jsonResp({ ok: true, items, rows: items });
    }
    if (path === '/api/mutasi/void' && method === 'POST') {
      const b = parseBody(init);
      const m = demoExtra.mutations.find(x => String(x.id) === String(b.id));
      if (m) { m.status = 'Batal'; saveExtra(demoExtra); }
      return jsonResp({ ok: true });
    }

    // Reports v2
    if (path === '/api/reports/options') {
      return jsonResp({
        ok: true,
        categories: (demoState.categories || []).map(c => c.name),
        suppliers: (demoState.suppliers || []).map(s => s.name),
        cashiers: demoState.settings.ttkStaff || ['apt. Rina Permata, S.Farm'],
        doctors: ['dr. Andi Wijaya', 'dr. Maya Kusuma'],
        officers: demoState.settings.ttkStaff || ['apt. Rina Permata, S.Farm'],
        auditUsers: demoState.settings.ttkStaff || ['apt. Rina Permata, S.Farm'],
        expenseCategories: ['Listrik & Air', 'ATK & Kemasan', 'Operasional', 'Gaji'],
        paymentMethods: ['Tunai', 'QRIS', 'Transfer Bank', 'Debit / Kartu', 'Piutang'],
        latestDataDate: toISO(new Date()),
        medicines: (demoState.medicines || []).map(m => ({ id: m.id, sku: m.sku, name: m.name, unit: m.unit, stock: m.stock, buyPrice: m.buyPrice, batch: m.batch, expiryDate: m.expiryDate }))
      });
    }
    if (path === '/api/reports/query') return jsonResp(buildReportV2(String(qs.get('tab') || 'nota'), qs));
    if (path === '/api/reports/ar-payment' && method === 'POST') {
      const b = parseBody(init);
      const tx = (demoState.transactions || []).find(t => String(t.id) === String(b.id || b.tx_id));
      if (tx) { tx.paidAmount = num(tx.paidAmount) + num(b.amount || txTotal(tx)); tx.status = tx.paidAmount >= txTotal(tx) ? 'Lunas' : 'Sebagian'; saveState(demoState); }
      return jsonResp({ ok: true });
    }
    if (path === '/api/reports/ap-payment' && method === 'POST') {
      const b = parseBody(init);
      const rcv = (demoState.receivings || []).find(r => String(r.id) === String(b.id || b.receiving_id));
      if (rcv) { rcv.paymentStatus = 'Lunas'; saveState(demoState); }
      return jsonResp({ ok: true });
    }
    if (path === '/api/reports/destruction') {
      if (method === 'POST') {
        const b = parseBody(init);
        demoExtra.destructions.unshift(Object.assign({ id: 'dst-' + Date.now(), date: toISO(new Date()) }, b));
        saveExtra(demoExtra);
      }
      return jsonResp({ ok: true, items: demoExtra.destructions });
    }
    if (path === '/api/reports/destruction/delete' && method === 'POST') {
      const b = parseBody(init);
      demoExtra.destructions = demoExtra.destructions.filter(d => String(d.id) !== String(b.id));
      saveExtra(demoExtra);
      return jsonResp({ ok: true });
    }

    // Analysis v2
    if (path === '/api/analysis/options') {
      return jsonResp({
        ok: true,
        categories: (demoState.categories || []).map(c => c.name),
        paymentMethods: ['Tunai', 'QRIS', 'Transfer Bank', 'Debit / Kartu', 'Piutang'],
        routineGroups: ['Hipertensi', 'Diabetes', 'Kolesterol', 'Asam Lambung'],
        doctors: ['dr. Andi Wijaya', 'dr. Maya Kusuma'],
        shifts: ['Pagi', 'Sore', 'Malam'],
        latestDataDate: toISO(new Date())
      });
    }
    if (path === '/api/analysis/query') return jsonResp(buildAnalysisV2(String(qs.get('tab') || 'pareto'), qs));

    // Backup / Restore / Maintenance
    if (path === '/api/auto-backup/status') return jsonResp(Object.assign({ ok: true }, demoExtra.autoBackup));
    if (path === '/api/auto-backup/config' && method === 'POST') {
      Object.assign(demoExtra.autoBackup, parseBody(init));
      saveExtra(demoExtra);
      return jsonResp(Object.assign({ ok: true }, demoExtra.autoBackup));
    }
    if (path === '/api/db/vacuum') return jsonResp({ ok: true, message: 'Optimasi disimulasikan (Web Demo memakai sessionStorage).' });
    if (path === '/api/backup/db') {
      const dump = JSON.stringify({ demoState, demoExtra }, null, 2);
      return new Response(dump, {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Content-Disposition': 'attachment; filename="backup_apotek_web_demo.json"'
        }
      });
    }
    if (path === '/api/restore/db') return jsonResp({ ok: false, error: 'Restore file .db SQLite hanya tersedia di versi Desktop Windows.' }, 400);

    // Remote HP Simulator
    if (path === '/api/remote/info') {
      if (qs.get('rotate') === '1') { demoExtra.remotePin = String(Math.floor(100000 + Math.random() * 900000)); saveExtra(demoExtra); }
      const qr = makeDemoQrSvg();
      const base = (window.location.origin && window.location.origin !== 'null') ? window.location.href.replace(/[^/]*$/, '') : './';
      const demoUrl = base + 'remote.html?demo=1';
      return jsonResp({
        ok: true, url: demoUrl, protocol: 'http', qrDataUri: qr,
        httpUrl: demoUrl, httpQrDataUri: qr, httpsUrl: '', httpsQrDataUri: '',
        pin: demoExtra.remotePin, lanIp: '127.0.0.1 (Demo)', port: 0, httpsPort: 0,
        httpsEnabled: false, httpsCertMode: 'none', selectedMode: demoExtra.remoteHttpsMode,
        customCertFound: false, connectedDevices: 0
      });
    }
    if (path === '/api/remote/clients') return jsonResp({ ok: true, clients: demoExtra.remoteClients || [] });
    if (path === '/api/remote/rotate-pin') { demoExtra.remotePin = String(Math.floor(100000 + Math.random() * 900000)); saveExtra(demoExtra); return jsonResp({ ok: true, pin: demoExtra.remotePin }); }
    if (path === '/api/remote/status') return jsonResp({ ok: true, online: true, demo: true, storeName: demoState.settings.storeName });
    if (path === '/api/remote/meta') return jsonResp({ ok: true, storeName: demoState.settings.storeName, categories: (demoState.categories || []).map(c => c.name), demo: true });
    if (path === '/api/remote/medicines') {
      const q = String(qs.get('q') || '').trim().toLowerCase();
      const items = (demoState.medicines || []).filter(m => !q || (m.name + ' ' + m.sku).toLowerCase().includes(q));
      return jsonResp({ ok: true, items });
    }
    if (path === '/api/remote/history') return jsonResp({ ok: true, items: (demoState.transactions || []).slice(0, 20) });
    if (path === '/api/remote/cart' || path === '/api/remote/sync-cart' || path === '/api/remote/receipt-ready') return jsonResp({ ok: true, cart: [] });
    if (path === '/api/remote/action') return jsonResp({ ok: true, message: 'Aksi Remote HP disimulasikan di Web Demo.' });
    if (path === '/api/remote/store-logo') return new Response('', { status: 204 });
    if (path.startsWith('/api/remote/')) return jsonResp({ ok: true, items: [], demo: true });

    // Utilities & Export fallbacks
    if (path === '/api/fullscreen') {
      try {
        if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
        else document.exitFullscreen && document.exitFullscreen();
      } catch (_) {}
      return jsonResp({ ok: true });
    }
    if (path === '/api/clipboard') {
      const b = parseBody(init);
      try { if (b.text && navigator.clipboard) navigator.clipboard.writeText(String(b.text)); } catch (_) {}
      return jsonResp({ ok: true });
    }
    if (path === '/api/exit-app') {
      return jsonResp({ ok: true, message: 'Ini adalah versi Web Demo. Cukup tutup tab browser untuk keluar.' });
    }
    if (path === '/api/open-backup-folder' || path === '/api/pick-folder') {
      return jsonResp({ ok: false, cancelled: true, error: 'Akses folder lokal hanya tersedia di versi Desktop Windows.' });
    }
    if (path.includes('export-excel') || path.includes('export-pnl-excel') || path.includes('export-recap-excel') || path.includes('export-audit-log-excel')) {
      return jsonResp({ ok: false, error: 'Export Excel server (.xlsx) hanya tersedia di versi Desktop Windows. Anda dapat mencoba cetak/struk HTML di browser.' }, 200);
    }
    if (path.includes('export-pdf') || path.includes('export-recap-pdf')) {
      const b = parseBody(init);
      if (b && b.html) {
        downloadBlob(b.html, (String(b.filename || 'laporan_demo').replace(/\.pdf$/i, '') + '.html'), 'text/html;charset=utf-8');
        return jsonResp({ ok: true, saved: true, path: 'Unduhan browser (pratinjau HTML)' });
      }
      return jsonResp({ ok: false, error: 'Export PDF server hanya tersedia di versi Desktop Windows.' }, 200);
    }
    if (path === '/api/import-template-xlsx' || path === '/api/parse-import-xlsx') {
      return jsonResp({ ok: false, error: 'Impor file Excel (.xlsx) hanya tersedia di versi Desktop Windows.' }, 200);
    }
    if (path === '/api/export-file') {
      const b = parseBody(init);
      if (b && b.content != null) {
        downloadBlob(String(b.content), String(b.filename || 'export_demo.csv'), String(b.mime || 'text/csv;charset=utf-8'));
        return jsonResp({ ok: true, saved: true });
      }
      return jsonResp({ ok: true });
    }
    if (path === '/api/health') return jsonResp({ ok: true, demo: true, mode: 'web-demo' });

    // Catch-all for any other /api/* route
    return jsonResp({ ok: true, demo: true, items: [], rows: [] });
  }

  // ---------- Install fetch interceptor ----------
  const origFetch = window.fetch ? window.fetch.bind(window) : null;
  window.fetch = function (input, init) {
    try {
      const rawUrl = (typeof input === 'string') ? input : (input && input.url ? input.url : '');
      const baseOrigin = (window.location.origin && window.location.origin !== 'null') ? window.location.origin : 'http://demo.local';
      const urlObj = new URL(rawUrl, baseOrigin);
      if (urlObj.pathname.startsWith('/api/')) {
        return handleMockApi(urlObj, init);
      }
    } catch (_) {}
    if (origFetch) return origFetch(input, init);
    return Promise.reject(new Error('Fetch tidak tersedia'));
  };

  // ---------- Stub EventSource for SSE endpoints ----------
  function DemoEventSource(url) {
    this.url = String(url || '');
    this.readyState = 1;
    this._listeners = {};
    const self = this;
    setTimeout(function () { if (typeof self.onopen === 'function') self.onopen({ type: 'open' }); }, 50);
  }
  DemoEventSource.CONNECTING = 0;
  DemoEventSource.OPEN = 1;
  DemoEventSource.CLOSED = 2;
  DemoEventSource.prototype.addEventListener = function (t, fn) {
    (this._listeners[t] = this._listeners[t] || []).push(fn);
  };
  DemoEventSource.prototype.removeEventListener = function () {};
  DemoEventSource.prototype.close = function () { this.readyState = 2; };
  window.EventSource = DemoEventSource;

  // ---------- Public Demo Reset API ----------
  window.__WEB_DEMO_MODE__ = true;
  window.resetDemoData = function () {
    try {
      window.sessionStorage.removeItem(STATE_KEY);
      window.sessionStorage.removeItem(EXTRA_KEY);
    } catch (_) {}
    demoState = createDemoSeedState();
    demoExtra = createDemoExtraState(demoState);
    saveState(demoState);
    saveExtra(demoExtra);
    window.location.reload();
  };

  // ---------- Subtle Floating Demo Banner ----------
  function mountDemoBadge() {
    if (document.getElementById('web-demo-pill')) return;
    const bar = document.createElement('div');
    bar.id = 'web-demo-pill';
    bar.setAttribute('style', [
      'position:fixed', 'left:12px', 'bottom:12px', 'z-index:9998',
      'display:inline-flex', 'align-items:center', 'gap:8px',
      'padding:6px 10px', 'border-radius:999px',
      'background:rgba(15,23,42,0.88)', 'color:#f8fafc',
      'font:600 11px/1.2 Inter,system-ui,sans-serif',
      'box-shadow:0 6px 20px rgba(15,23,42,0.28)',
      'backdrop-filter:blur(6px)', 'border:1px solid rgba(148,163,184,0.25)'
    ].join(';'));

    const dot = document.createElement('span');
    dot.setAttribute('style', 'width:7px;height:7px;border-radius:999px;background:#10b981;display:inline-block;flex-shrink:0;');
    const txt = document.createElement('span');
    txt.textContent = 'MODE DEMO • Data Dummy';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = 'Reset';
    btn.title = 'Kembalikan data dummy awal pada sesi ini';
    btn.setAttribute('style', [
      'padding:3px 8px', 'border-radius:999px', 'border:none', 'cursor:pointer',
      'background:#10b981', 'color:#052e16', 'font:700 10px/1.1 Inter,system-ui,sans-serif'
    ].join(';'));
    btn.addEventListener('click', function () {
      if (window.confirm('Reset seluruh data demo pada sesi browser ini ke kondisi awal?')) {
        window.resetDemoData();
      }
    });

    const hideBtn = document.createElement('button');
    hideBtn.type = 'button';
    hideBtn.textContent = '×';
    hideBtn.title = 'Sembunyikan badge demo';
    hideBtn.setAttribute('style', 'background:transparent;border:none;color:#94a3b8;font-size:13px;line-height:1;cursor:pointer;padding:0 2px;');
    hideBtn.addEventListener('click', function () { bar.style.display = 'none'; });

    bar.appendChild(dot);
    bar.appendChild(txt);
    bar.appendChild(btn);
    bar.appendChild(hideBtn);
    document.body.appendChild(bar);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountDemoBadge);
  } else {
    mountDemoBadge();
  }
})();
