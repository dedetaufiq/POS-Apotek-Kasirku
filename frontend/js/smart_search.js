/**
 * =========================================================================
 * smart_search.js — Asisten Pencarian Pintar Offline (v145)
 * 100% Offline: Intent Menu/Laporan/Analisis + Fuzzy Typo + Cari Data
 * (Obat, Nota, Faktur PBF, SP, Pelanggan) + Ringkasan Angka Cepat.
 * =========================================================================
 */
(function () {
  'use strict';

  const SMART_STOPWORDS = new Set([
    'cari', 'tampilkan', 'lihat', 'buka', 'mana', 'berapa', 'tolong', 'cek',
    'daftar', 'data', 'menu', 'yang', 'di', 'ke', 'untuk', 'ini', 'itu',
    'ada', 'jumlah', 'total', 'info', 'informasi', 'detail', 'rincian',
    'saya', 'dong', 'ya', 'mau', 'ingin', 'tunjuk', 'tunjukkan', 'bagian'
  ]);

  const SYNONYM_MAP = {
    omzet: ['omset', 'penjualan', 'pendapatan'],
    omset: ['omzet', 'penjualan', 'pendapatan'],
    sales: ['penjualan', 'omset', 'nota'],
    jual: ['penjualan', 'kasir', 'pos'],
    utang: ['hutang', 'pbf', 'tempo', 'ap'],
    hutang: ['utang', 'pbf', 'tempo', 'ap'],
    bon: ['piutang', 'pelanggan', 'tempo', 'ar'],
    kredit: ['piutang', 'tempo', 'hutang'],
    exp: ['ed', 'fefo', 'kadaluarsa', 'kedaluwarsa'],
    expired: ['ed', 'fefo', 'kadaluarsa', 'kedaluwarsa'],
    kadaluarsa: ['ed', 'fefo', 'kedaluwarsa'],
    kedaluwarsa: ['ed', 'fefo', 'kadaluarsa'],
    rugi: ['laba', 'profit', 'bersih', 'pnl'],
    untung: ['laba', 'profit', 'bersih', 'pnl'],
    profit: ['laba', 'profitabilitas', 'bersih'],
    pasien: ['pelanggan', 'customer', 'resep'],
    pembeli: ['pelanggan', 'customer'],
    member: ['pelanggan', 'customer'],
    struk: ['nota', 'penjualan', 'transaksi'],
    kwitansi: ['nota', 'struk'],
    so: ['stock', 'opname', 'berita', 'acara'],
    opname: ['so', 'stock'],
    supplier: ['pbf', 'distributor', 'pemasok'],
    distributor: ['pbf', 'supplier'],
    restok: ['defekta', 'pesanan', 'minmax', 'habis'],
    reorder: ['defekta', 'minmax', 'pesanan'],
    kosong: ['habis', 'defekta', 'stok'],
    pengeluaran: ['biaya', 'operasional', 'kas'],
    beban: ['biaya', 'operasional'],
    karyawan: ['shift', 'pegawai', 'kasir'],
    petugas: ['shift', 'pegawai', 'kasir'],
    shortcut: ['pintasan', 'keyboard'],
    cadangan: ['backup', 'restore', 'database'],
    bap: ['pemusnahan', 'musnah'],
    musnah: ['pemusnahan', 'bap']
  };

  // Katalog lengkap tujuan aplikasi (Menu Utama, 17 Sub-Menu Rekap/Laporan, 10 Sub-Menu Analisis, Aksi)
  const SMART_DESTINATIONS = [
    // Menu Utama
    { id: 'v:dashboard', title: 'Dashboard Ringkasan', cat: 'Menu Utama', desc: 'Ringkasan omset, grafik, KPI, dan kondisi apotek', keywords: 'dashboard beranda home ringkasan utama kpi grafik', view: 'dashboard', action: { type: 'view', view: 'dashboard' } },
    { id: 'v:pos', title: 'Kasir (POS)', cat: 'Menu Utama', desc: 'Transaksi penjualan obat, scan barcode, cetak struk', keywords: 'kasir pos jual penjualan transaksi bayar struk barcode keranjang', view: 'pos', action: { type: 'view', view: 'pos', focusPos: true } },
    { id: 'v:inventory', title: 'Data Obat & Stok', cat: 'Menu Utama', desc: 'Master obat, tambah/edit obat, cek stok & harga', keywords: 'obat stok inventori master barang katalog produk tambah obat', view: 'inventory', action: { type: 'view', view: 'inventory' } },
    { id: 'v:defekta', title: 'Defekta Obat', cat: 'Menu Utama', desc: 'Daftar obat habis/menipis siap dipesan ke PBF', keywords: 'defekta habis kosong menipis restok reorder pesan obat kurang', view: 'defekta', action: { type: 'view', view: 'defekta' } },
    { id: 'v:orders', title: 'Surat Pesanan (SP)', cat: 'Menu Utama', desc: 'Buat & cetak SP Reguler, OOT, Prekursor, Psikotropika, Narkotika', keywords: 'sp surat pesanan order beli pbf narkotika psikotropika prekursor oot reguler', view: 'orders', action: { type: 'view', view: 'orders' } },
    { id: 'v:receiving', title: 'Penerimaan Barang (PBF)', cat: 'Menu Utama', desc: 'Input penerimaan faktur PBF, batch, ED, & status tempo', keywords: 'penerimaan terima barang datang faktur pbf supplier masuk tempo hutang', view: 'receiving', action: { type: 'view', view: 'receiving' } },
    { id: 'v:suppliers', title: 'Daftar PBF / Distributor', cat: 'Menu Utama', desc: 'Kelola data supplier & kontak distributor resmi', keywords: 'pbf supplier distributor pemasok vendor kontak', view: 'suppliers', action: { type: 'view', view: 'suppliers' } },
    { id: 'v:stock-card', title: 'Kartu Stok', cat: 'Menu Utama', desc: 'Riwayat mutasi masuk-keluar & saldo per obat', keywords: 'kartu stok mutasi riwayat keluar masuk saldo batch', view: 'stock-card', action: { type: 'view', view: 'stock-card' } },
    { id: 'v:stock-opname', title: 'Stock Opname (SO)', cat: 'Menu Utama', desc: 'Hitung stok fisik, selisih, dan cetak Berita Acara SO', keywords: 'stock opname so fisik selisih gudang hitung', view: 'stock-opname', action: { type: 'view', view: 'stock-opname' } },
    { id: 'v:fefo', title: 'Batch & FEFO / Pantau ED', cat: 'Menu Utama', desc: 'Pantau obat kadaluarsa, mendekati ED, dan prioritas FEFO', keywords: 'fefo ed expired kadaluarsa kedaluwarsa batch dekat ed obat rusak', view: 'fefo', action: { type: 'view', view: 'fefo' } },
    { id: 'v:mutasi', title: 'Mutasi Obat', cat: 'Menu Utama', desc: 'Catat mutasi/pengeluaran barang antar unit atau cabang', keywords: 'mutasi pindah transfer keluar barang antar unit cabang', view: 'mutasi', action: { type: 'view', view: 'mutasi' } },
    { id: 'v:customers', title: 'Data Pelanggan', cat: 'Menu Utama', desc: 'Daftar pelanggan, kontak, dan riwayat belanja', keywords: 'pelanggan pasien customer member kontak riwayat belanja', view: 'customers', action: { type: 'view', view: 'customers' } },
    { id: 'v:prescription', title: 'Resep & Racikan', cat: 'Menu Utama', desc: 'Input pelayanan resep dokter, kopi resep, dan racikan', keywords: 'resep dokter racikan tuslah embalase kopi resep', view: 'prescription', action: { type: 'view', view: 'prescription' } },
    { id: 'v:returns', title: 'Retur Obat', cat: 'Menu Utama', desc: 'Retur penjualan pasien maupun retur pembelian ke PBF', keywords: 'retur kembalian refund tukar batal barang pbf pasien', view: 'returns', action: { type: 'view', view: 'returns' } },
    { id: 'v:categories', title: 'Harga Jual & Riwayat Harga', cat: 'Menu Utama', desc: 'Atur golongan obat, margin markup, & riwayat perubahan harga', keywords: 'harga jual golongan kategori margin markup naik turun riwayat harga', view: 'categories', action: { type: 'view', view: 'categories' } },
    { id: 'v:expenses', title: 'Biaya Operasional', cat: 'Menu Utama', desc: 'Catat biaya listrik, gaji, sewa, dan pengeluaran apotek', keywords: 'biaya operasional pengeluaran beban listrik gaji sewa kas keluar', view: 'expenses', action: { type: 'view', view: 'expenses' } },
    { id: 'v:shifts', title: 'Shift Pegawai', cat: 'Menu Utama', desc: 'Buka/tutup shift kasir, setoran kas, dan rekap pegawai', keywords: 'shift pegawai kasir buka tutup kasir setoran modal awal', view: 'shifts', action: { type: 'view', view: 'shifts' } },
    { id: 'v:pareto', title: 'Perencanaan & Stok (Min-Max)', cat: 'Menu Utama', desc: 'Analisis konsumsi, dead stock, dan rumus stok Min-Max', keywords: 'perencanaan minmax min max konsumsi death stock dead stock mati fast slow moving', view: 'pareto', action: { type: 'view', view: 'pareto' } },
    { id: 'v:target-omset', title: 'Hitung Target Omset', cat: 'Menu Utama', desc: 'Kalkulator target penjualan & pencapaian harian/bulanan', keywords: 'target omset omzet proyeksi bep break even pencapaian', view: 'target-omset', action: { type: 'view', view: 'target-omset' } },
    { id: 'v:import', title: 'Import Obat Massal (Excel)', cat: 'Menu Utama', desc: 'Unduh template Excel & unggah data obat sekaligus', keywords: 'import impor excel xlsx upload massal template obat', view: 'import', action: { type: 'view', view: 'import' } },
    { id: 'v:settings', title: 'Pengaturan, Backup & Lisensi', cat: 'Menu Utama', desc: 'Identitas apotek, PIN, backup .db, remote HP, dan lisensi', keywords: 'pengaturan setting profil apotek sia sipa pin password backup restore db lisensi remote hp', view: 'settings', action: { type: 'view', view: 'settings' } },

    // Rekap & Laporan Apotek (17 Sub-Menu)
    { id: 'r:nota', title: 'Laporan Penjualan Per Nota', cat: 'Rekap & Laporan', desc: 'Rekap nota penjualan harian/bulanan/tahunan, ekspor Excel & PDF', keywords: 'laporan rekap penjualan omset omzet per nota struk transaksi harian bulanan tahunan', view: 'reports', action: { type: 'report', tab: 'nota' } },
    { id: 'r:item', title: 'Laporan Penjualan Per Item', cat: 'Rekap & Laporan', desc: 'Rincian obat terjual, qty keluar, dan omset per item', keywords: 'laporan rekap penjualan per item obat terjual laris qty keluar', view: 'reports', action: { type: 'report', tab: 'item' } },
    { id: 'r:resep', title: 'Laporan Resep & Racikan', cat: 'Rekap & Laporan', desc: 'Rekap pelayanan resep dokter, pasien, & racikan', keywords: 'laporan rekap resep dokter racikan pasien', view: 'reports', action: { type: 'report', tab: 'resep' } },
    { id: 'r:retur_batal', title: 'Laporan Retur & Batal', cat: 'Rekap & Laporan', desc: 'Rekap transaksi void/batal dan retur penjualan', keywords: 'laporan rekap retur batal void penjualan refund', view: 'reports', action: { type: 'report', tab: 'retur_batal' } },
    { id: 'r:sp', title: 'Laporan Surat Pesanan (SP)', cat: 'Rekap & Laporan', desc: 'Rekap semua SP terbit beserta status penerimaannya', keywords: 'laporan rekap sp surat pesanan pembelian', view: 'reports', action: { type: 'report', tab: 'sp' } },
    { id: 'r:penerimaan', title: 'Laporan Penerimaan PBF', cat: 'Rekap & Laporan', desc: 'Rekap faktur pembelian & barang masuk dari PBF', keywords: 'laporan rekap penerimaan pembelian faktur pbf masuk', view: 'reports', action: { type: 'report', tab: 'penerimaan' } },
    { id: 'r:retur_pbf', title: 'Laporan Retur PBF', cat: 'Rekap & Laporan', desc: 'Rekap pengembalian barang rusak/ED ke distributor PBF', keywords: 'laporan rekap retur pbf pembelian distributor', view: 'reports', action: { type: 'report', tab: 'retur_pbf' } },
    { id: 'r:kartu_stok', title: 'Laporan Kartu Stok', cat: 'Rekap & Laporan', desc: 'Rekap seluruh mutasi stok lintas obat & ekspor PDF/Excel', keywords: 'laporan rekap kartu stok mutasi keluar masuk', view: 'reports', action: { type: 'report', tab: 'kartu_stok' } },
    { id: 'r:batch_fefo', title: 'Laporan Batch & FEFO', cat: 'Rekap & Laporan', desc: 'Laporan stok per batch, sisa hari ED, & nilai HPP', keywords: 'laporan rekap batch fefo ed kadaluarsa kedaluwarsa expired', view: 'reports', action: { type: 'report', tab: 'batch_fefo' } },
    { id: 'r:berita_acara_so', title: 'Laporan Berita Acara SO', cat: 'Rekap & Laporan', desc: 'Rekap hasil stock opname dan cetak Berita Acara SO', keywords: 'laporan rekap berita acara so stock opname selisih', view: 'reports', action: { type: 'report', tab: 'berita_acara_so' } },
    { id: 'r:pemusnahan', title: 'Laporan Pemusnahan Obat (BAP)', cat: 'Rekap & Laporan', desc: 'Catat & cetak Berita Acara Pemusnahan obat rusak/ED', keywords: 'laporan pemusnahan bap musnah obat ed rusak saksi', view: 'reports', action: { type: 'report', tab: 'pemusnahan' } },
    { id: 'r:hutang_pbf', title: 'Laporan Hutang PBF (AP)', cat: 'Rekap & Laporan', desc: 'Pantau & lunasi faktur PBF tempo / jatuh tempo', keywords: 'laporan rekap hutang utang pbf jatuh tempo ap tagihan supplier belum lunas bayar', view: 'reports', action: { type: 'report', tab: 'hutang_pbf' } },
    { id: 'r:piutang', title: 'Laporan Piutang Pelanggan (AR)', cat: 'Rekap & Laporan', desc: 'Pantau & lunasi nota piutang / bon pelanggan', keywords: 'laporan rekap piutang pelanggan bon ar tempo belum lunas bayar', view: 'reports', action: { type: 'report', tab: 'piutang' } },
    { id: 'r:kas', title: 'Laporan Kas Masuk / Keluar', cat: 'Rekap & Laporan', desc: 'Arus kas tunai, QRIS, transfer, pelunasan & biaya', keywords: 'laporan rekap kas masuk keluar arus kas cashflow tunai qris transfer keuangan', view: 'reports', action: { type: 'report', tab: 'kas' } },
    { id: 'r:laba_bersih', title: 'Laporan Laba / Rugi Bersih (P&L)', cat: 'Rekap & Laporan', desc: 'Omset kotor, HPP, laba kotor, biaya, pajak & laba bersih', keywords: 'laporan rekap laba rugi bersih kotor pnl profit untung pajak pph ppn keuangan', view: 'reports', action: { type: 'report', tab: 'laba_bersih' } },
    { id: 'r:neraca', title: 'Laporan Neraca Keuangan', cat: 'Rekap & Laporan', desc: 'Ringkasan aset stok, kas, piutang, hutang PBF & ekuitas', keywords: 'laporan rekap neraca keuangan aset ekuitas modal hutang piutang', view: 'reports', action: { type: 'report', tab: 'neraca' } },
    { id: 'r:audit_log', title: 'Audit Log Aktivitas', cat: 'Rekap & Laporan', desc: 'Jejak audit edit/hapus transaksi, stok & perubahan penting', keywords: 'audit log aktivitas riwayat perubahan keamanan jejak hapus edit', view: 'reports', action: { type: 'report', tab: 'audit_log' } },

    // Analisis V2 (10 Sub-Menu)
    { id: 'a:pareto', title: 'Analisis Pareto / ABC', cat: 'Analisis Apotek', desc: 'Klasifikasi obat kelas A, B, C berdasarkan kontribusi omset', keywords: 'analisis analisa pareto abc kontribusi obat terlaris', view: 'analysis', action: { type: 'analysis', cat: 'produk_stok', tab: 'pareto' } },
    { id: 'a:profitabilitas', title: 'Analisis Profitabilitas Produk', cat: 'Analisis Apotek', desc: 'Obat dengan margin & kontribusi laba tertinggi/terendah', keywords: 'analisis analisa profitabilitas margin laba produk untung', view: 'analysis', action: { type: 'analysis', cat: 'produk_stok', tab: 'profitabilitas' } },
    { id: 'a:tor', title: 'Analisis Perputaran Stok (TOR)', cat: 'Analisis Apotek', desc: 'Kecepatan perputaran stok (Turn Over Ratio) & dead stock', keywords: 'analisis analisa perputaran tor turn over ratio cepat lambat', view: 'analysis', action: { type: 'analysis', cat: 'produk_stok', tab: 'tor' } },
    { id: 'a:harga_pbf', title: 'Analisis Harga & PBF', cat: 'Analisis Apotek', desc: 'Perbandingan harga beli antar PBF & fluktuasi harga', keywords: 'analisis analisa harga pbf banding supplier termurah', view: 'analysis', action: { type: 'analysis', cat: 'produk_stok', tab: 'harga_pbf' } },
    { id: 'a:tren_omzet', title: 'Analisis Tren Omzet', cat: 'Analisis Apotek', desc: 'Pertumbuhan omset harian/bulanan & perbandingan periode', keywords: 'analisis analisa tren omzet omset pertumbuhan grafik penjualan', view: 'analysis', action: { type: 'analysis', cat: 'penjualan', tab: 'tren_omzet' } },
    { id: 'a:jam_sibuk', title: 'Analisis Jam Sibuk', cat: 'Analisis Apotek', desc: 'Pola jam & hari paling ramai transaksi di kasir', keywords: 'analisis analisa jam sibuk ramai peak hour transaksi', view: 'analysis', action: { type: 'analysis', cat: 'penjualan', tab: 'jam_sibuk' } },
    { id: 'a:basket_size', title: 'Analisis Basket Size', cat: 'Analisis Apotek', desc: 'Rata-rata nilai belanja & jumlah item per nota', keywords: 'analisis analisa basket size rata rata belanja per nota', view: 'analysis', action: { type: 'analysis', cat: 'penjualan', tab: 'basket_size' } },
    { id: 'a:repeat_order', title: 'Analisis Repeat Order', cat: 'Analisis Apotek', desc: 'Pelanggan rutin & obat yang sering dibeli ulang', keywords: 'analisis analisa repeat order pelanggan rutin beli ulang loyal', view: 'analysis', action: { type: 'analysis', cat: 'penjualan', tab: 'repeat_order' } },
    { id: 'a:performa_kasir', title: 'Analisis Performa Kasir', cat: 'Analisis Apotek', desc: 'Jumlah transaksi & omset per kasir/shift', keywords: 'analisis analisa performa kasir pegawai sdm shift', view: 'analysis', action: { type: 'analysis', cat: 'sdm_mitra', tab: 'performa_kasir' } },
    { id: 'a:performa_dokter', title: 'Analisis Performa Dokter', cat: 'Analisis Apotek', desc: 'Kontribusi resep & omset per dokter penulis resep', keywords: 'analisis analisa performa dokter resep mitra', view: 'analysis', action: { type: 'analysis', cat: 'sdm_mitra', tab: 'performa_dokter' } },

    // Aksi Cepat
    { id: 'act:notif', title: 'Pusat Notifikasi', cat: 'Aksi Cepat', desc: 'Lihat stok habis, obat mau ED, jatuh tempo PBF, & piutang', keywords: 'notifikasi notif lonceng peringatan alert jatuh tempo piutang ed', view: null, action: { type: 'notif' } },
    { id: 'act:shortcuts', title: 'Atur Pintasan Keyboard (Custom Shortcut)', cat: 'Aksi Cepat', desc: 'Ubah & kustomisasi tombol shortcut keyboard F1–F12', keywords: 'pintasan shortcut keyboard custom ubah tombol f1 f2', view: null, action: { type: 'shortcuts' } }
  ];

  const QUICK_CHIPS = [
    'Omset hari ini',
    'Hutang PBF',
    'Piutang pelanggan',
    'Obat mau ED',
    'Stok habis',
    'Laba bersih bulan ini',
    'Kartu stok',
    'Analisis pareto'
  ];

  let _ssOpen = false;
  let _ssItems = [];
  let _ssActiveIdx = 0;
  let _ssFetchTimer = null;
  let _ssReqSeq = 0;
  let _ssLastRemote = null;

  function _esc(s) {
    if (typeof escapeHtml === 'function') return escapeHtml(String(s ?? ''));
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function _fmtRp(v) {
    if (typeof formatRupiah === 'function') return formatRupiah(v);
    const n = Math.round(Number(v) || 0);
    return (n < 0 ? '-Rp ' : 'Rp ') + Math.abs(n).toLocaleString('id-ID');
  }

  function _fmtDate(iso) {
    const s = String(iso || '').trim();
    if (!s || s === '-') return '-';
    if (typeof formatDateDDMMYYYY === 'function') return formatDateDDMMYYYY(s);
    return s;
  }

  function _canAccessView(viewName) {
    if (!viewName) return true;
    try {
      if (typeof getActiveSessionRole === 'function' && typeof isViewRestrictedForCashier === 'function') {
        if (getActiveSessionRole() === 'cashier' && isViewRestrictedForCashier(viewName)) {
          return false;
        }
      }
    } catch (_) {}
    return true;
  }

  // Jarak Levenshtein cepat (dibatasi max 2 agar ringan)
  function _levDistMax2(a, b) {
    if (a === b) return 0;
    const la = a.length, lb = b.length;
    if (Math.abs(la - lb) > 2) return 3;
    let prev = new Array(lb + 1);
    let curr = new Array(lb + 1);
    for (let j = 0; j <= lb; j++) prev[j] = j;
    for (let i = 1; i <= la; i++) {
      curr[0] = i;
      let rowMin = curr[0];
      const ca = a.charCodeAt(i - 1);
      for (let j = 1; j <= lb; j++) {
        const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
        const v = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
        curr[j] = v;
        if (v < rowMin) rowMin = v;
      }
      if (rowMin > 2) return 3;
      const tmp = prev; prev = curr; curr = tmp;
    }
    return prev[lb];
  }

  function _detectDatePreset(qLow) {
    if (qLow.includes('hari ini') || qLow.includes('harian') || qLow.includes('today')) return 'today';
    if (qLow.includes('kemarin')) return 'yesterday';
    if (qLow.includes('minggu ini') || qLow.includes('7 hari')) return 'last_7d';
    if (qLow.includes('bulan ini') || qLow.includes('bulanan')) return 'this_month';
    if (qLow.includes('tahun ini') || qLow.includes('tahunan')) return 'this_year';
    if (qLow.includes('semua')) return 'all';
    return '';
  }

  function _tokenize(raw) {
    return String(raw || '')
      .toLowerCase()
      .replace(/[^a-z0-9\-\/\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
  }

  function _scoreDestination(dest, rawQ, tokens) {
    if (!_canAccessView(dest.view)) return 0;
    if (!rawQ) return 0;
    const titleLow = dest.title.toLowerCase();
    const descLow = dest.desc.toLowerCase();
    const kwLow = dest.keywords.toLowerCase();
    const hayWords = _tokenize(`${titleLow} ${kwLow} ${descLow}`);

    let score = 0;
    if (titleLow === rawQ) score += 120;
    else if (titleLow.startsWith(rawQ)) score += 85;
    else if (titleLow.includes(rawQ)) score += 65;
    else if (kwLow.includes(rawQ)) score += 45;

    const meaningTokens = tokens.filter(t => !SMART_STOPWORDS.has(t));
    const checkTokens = meaningTokens.length ? meaningTokens : tokens;

    let matchedCount = 0;
    for (const tok of checkTokens) {
      const variants = [tok, ...(SYNONYM_MAP[tok] || [])];
      let bestTokScore = 0;
      for (const v of variants) {
        const isSyn = v !== tok;
        const mult = isSyn ? 0.85 : 1.0;
        if (titleLow.includes(v)) {
          bestTokScore = Math.max(bestTokScore, 30 * mult);
        } else if (kwLow.includes(v)) {
          bestTokScore = Math.max(bestTokScore, 22 * mult);
        } else if (descLow.includes(v)) {
          bestTokScore = Math.max(bestTokScore, 14 * mult);
        } else if (v.length >= 4) {
          const maxD = v.length >= 7 ? 2 : 1;
          for (let i = 0; i < hayWords.length; i++) {
            const hw = hayWords[i];
            if (hw.length < 3) continue;
            if (hw.startsWith(v)) {
              bestTokScore = Math.max(bestTokScore, 20 * mult);
              break;
            }
            const d = _levDistMax2(v, hw);
            if (d <= maxD) {
              bestTokScore = Math.max(bestTokScore, (d === 1 ? 16 : 11) * mult);
              break;
            }
          }
        }
      }
      if (bestTokScore > 0) {
        matchedCount++;
        score += bestTokScore;
      }
    }

    if (checkTokens.length > 1 && matchedCount === checkTokens.length) {
      score += 28; // bonus cocok semua kata kunci
    }
    return Math.round(score);
  }

  function _stripLeadEntityWords(q) {
    const lead = new Set(['stok', 'stock', 'harga', 'ed', 'batch', 'cari', 'cek', 'lihat', 'info', 'obat', 'nota', 'struk', 'faktur', 'sp', 'pelanggan', 'pasien']);
    const parts = String(q || '').trim().split(/\s+/).filter(Boolean);
    while (parts.length > 1 && lead.has(parts[0].toLowerCase())) {
      parts.shift();
    }
    return parts.join(' ').trim();
  }

  function _buildLocalFallbackData(rawQ) {
    const st = (typeof state === 'object' && state) ? state : {};
    const q = String(rawQ || '').trim();
    const qLow = q.toLowerCase();
    const eq = _stripLeadEntityWords(q).toLowerCase();
    const todayIso = (typeof getTodayISO === 'function') ? getTodayISO() : new Date().toISOString().slice(0, 10);
    const monthPref = todayIso.slice(0, 7);

    const summaryCards = [];
    const askAll = !qLow;
    const askSales = askAll || /(omset|omzet|penjualan|pendapatan|pemasukan|transaksi|jual|nota|hari ini|bulan ini|kasir)/.test(qLow);
    const askAp = askAll || /(hutang|utang|pbf|jatuh tempo|tempo|tagihan|supplier|faktur)/.test(qLow);
    const askAr = askAll || /(piutang|bon|belum bayar|kredit)/.test(qLow);
    const askStock = askAll || /(stok|stock|habis|kosong|menipis|kritis|defekta|restok|aset|hpp|modal)/.test(qLow);
    const askEd = askAll || /(ed|expired|kadaluarsa|kedaluwarsa|fefo|exp)/.test(qLow);

    if (askSales && Array.isArray(st.transactions)) {
      let tCnt = 0, tSum = 0, mCnt = 0, mSum = 0;
      for (let i = 0; i < st.transactions.length; i++) {
        const tx = st.transactions[i];
        if (!tx) continue;
        const status = String(tx.status || '').toLowerCase();
        if (status === 'batal' || status === 'void' || status === 'dibatalkan') continue;
        const d = String(tx.date || '').slice(0, 10);
        const tot = Number(tx.total) || 0;
        if (d === todayIso) { tCnt++; tSum += tot; }
        if (d.startsWith(monthPref)) { mCnt++; mSum += tot; }
      }
      if (askAll || qLow.includes('hari ini') || !qLow.includes('bulan')) {
        summaryCards.push({
          id: 'kpi_sales_today', title: 'Omset Hari Ini', value: _fmtRp(tSum),
          sub: `${tCnt.toLocaleString('id-ID')} transaksi hari ini`, tone: 'emerald',
          action: { type: 'report', tab: 'nota', preset: 'today' }
        });
      }
      if (!askAll && qLow.includes('bulan')) {
        summaryCards.push({
          id: 'kpi_sales_month', title: 'Omset Bulan Ini', value: _fmtRp(mSum),
          sub: `${mCnt.toLocaleString('id-ID')} transaksi bulan ini`, tone: 'brand',
          action: { type: 'report', tab: 'nota', preset: 'this_month' }
        });
      }
    }

    if (askAp && Array.isArray(st.receivings)) {
      let apSum = 0, apCnt = 0;
      for (let i = 0; i < st.receivings.length; i++) {
        const r = st.receivings[i];
        if (!r) continue;
        const ps = String(r.paymentStatus || 'Lunas').toLowerCase();
        if (ps === 'lunas' || ps === 'tunai') continue;
        const tot = Number(r.totalPurchaseValue) || 0;
        const paid = Number(r.paidAmount) || 0;
        const rem = Math.max(0, tot - paid);
        if (rem > 0) { apSum += rem; apCnt++; }
      }
      summaryCards.push({
        id: 'kpi_ap', title: 'Hutang PBF Belum Lunas', value: _fmtRp(apSum),
        sub: `${apCnt.toLocaleString('id-ID')} faktur belum lunas`, tone: apSum > 0 ? 'amber' : 'emerald',
        action: { type: 'report', tab: 'hutang_pbf', preset: 'all' }
      });
    }

    if (askAr && Array.isArray(st.transactions)) {
      let arSum = 0, arCnt = 0;
      for (let i = 0; i < st.transactions.length; i++) {
        const t = st.transactions[i];
        if (!t) continue;
        const stL = String(t.status || '').toLowerCase();
        const pmL = String(t.paymentMethod || '').toLowerCase();
        if (stL === 'lunas' || stL === 'batal' || stL === 'void') continue;
        if (!(stL.includes('belum lunas') || stL.includes('tempo') || pmL.includes('piutang') || pmL.includes('tempo'))) continue;
        const rem = Math.max(0, (Number(t.total) || 0) - (Number(t.paidAmount ?? t.cashPaid) || 0));
        if (rem > 0) { arSum += rem; arCnt++; }
      }
      summaryCards.push({
        id: 'kpi_ar', title: 'Piutang Pelanggan', value: _fmtRp(arSum),
        sub: `${arCnt.toLocaleString('id-ID')} nota belum lunas`, tone: arSum > 0 ? 'sky' : 'emerald',
        action: { type: 'report', tab: 'piutang', preset: 'all' }
      });
    }

    if ((askStock || askEd) && Array.isArray(st.medicines)) {
      let emptyC = 0, lowC = 0, expC = 0, nearC = 0;
      const nowMs = new Date(todayIso + 'T00:00:00').getTime();
      for (let i = 0; i < st.medicines.length; i++) {
        const m = st.medicines[i];
        if (!m) continue;
        const stock = Number(m.stock) || 0;
        const minS = Number(m.minStock) || 0;
        if (stock <= 0) emptyC++;
        else if (minS > 0 && stock <= minS) lowC++;
        const ed = String(m.expiryDate || '').trim().slice(0, 10);
        if (stock > 0 && /^\d{4}-\d{2}-\d{2}$/.test(ed)) {
          const d = Math.round((new Date(ed + 'T00:00:00').getTime() - nowMs) / 86400000);
          if (d < 0) expC++;
          else if (d <= 90) nearC++;
        }
      }
      if (askStock) {
        summaryCards.push({
          id: 'kpi_stock', title: 'Stok Habis & Menipis', value: `${emptyC} Habis • ${lowC} Menipis`,
          sub: `Dari ${st.medicines.length.toLocaleString('id-ID')} total obat`, tone: emptyC > 0 ? 'rose' : 'emerald',
          action: { type: 'view', view: 'defekta' }
        });
      }
      if (askEd) {
        summaryCards.push({
          id: 'kpi_ed', title: 'Obat ED & Mendekati ED', value: `${expC} Sudah ED • ${nearC} ≤90h`,
          sub: 'Pantau prioritas keluar di Batch & FEFO', tone: expC > 0 ? 'rose' : 'amber',
          action: { type: 'view', view: 'fefo' }
        });
      }
    }

    const medicines = [];
    const transactions = [];
    const receivings = [];
    const purchaseOrders = [];

    if (eq.length >= 2) {
      if (Array.isArray(st.medicines)) {
        for (let i = 0; i < st.medicines.length && medicines.length < 6; i++) {
          const m = st.medicines[i];
          if (!m) continue;
          const hay = `${m.name || ''} ${m.sku || ''} ${m.batch || ''} ${m.category || ''}`.toLowerCase();
          if (hay.includes(eq)) {
            medicines.push({
              id: String(m.id), sku: String(m.sku || ''), name: String(m.name || ''),
              category: String(m.category || ''), unit: String(m.unit || 'Unit'),
              stock: Number(m.stock) || 0, buyPrice: Number(m.buyPrice) || 0,
              sellPrice: Number(m.sellPrice) || 0, batch: String(m.batch || '-') || '-',
              expiryDate: String(m.expiryDate || '-') || '-'
            });
          }
        }
      }
      if (Array.isArray(st.transactions)) {
        for (let i = 0; i < st.transactions.length && transactions.length < 5; i++) {
          const t = st.transactions[i];
          if (!t) continue;
          const hay = `${t.id || ''} ${t.invoiceNo || ''} ${t.customerName || t.customer || ''}`.toLowerCase();
          if (hay.includes(eq)) {
            transactions.push({
              id: String(t.id), invoiceNo: String(t.invoiceNo || t.id),
              date: String(t.date || '').slice(0, 10), customerName: String(t.customerName || t.customer || 'Umum'),
              paymentMethod: String(t.paymentMethod || 'Tunai'), total: Number(t.total) || 0,
              status: String(t.status || 'Lunas')
            });
          }
        }
      }
      if (Array.isArray(st.receivings)) {
        for (let i = 0; i < st.receivings.length && receivings.length < 5; i++) {
          const r = st.receivings[i];
          if (!r) continue;
          const hay = `${r.id || ''} ${r.invoiceNo || ''} ${r.supplier || ''}`.toLowerCase();
          if (hay.includes(eq)) {
            receivings.push({
              id: String(r.id), receiveNo: String(r.id), invoiceNo: String(r.invoiceNo || '-'),
              date: String(r.date || '').slice(0, 10), supplier: String(r.supplier || '-'),
              paymentStatus: String(r.paymentStatus || 'Lunas'), dueDate: String(r.dueDate || '').slice(0, 10),
              totalPurchaseValue: Number(r.totalPurchaseValue) || 0
            });
          }
        }
      }
      if (Array.isArray(st.purchaseOrders)) {
        for (let i = 0; i < st.purchaseOrders.length && purchaseOrders.length < 5; i++) {
          const p = st.purchaseOrders[i];
          if (!p) continue;
          const hay = `${p.id || ''} ${p.supplier || ''} ${p.spType || ''}`.toLowerCase();
          if (hay.includes(eq)) {
            purchaseOrders.push({
              id: String(p.id), spNo: String(p.id), spType: String(p.spType || 'SP Reguler'),
              date: String(p.date || '').slice(0, 10), supplier: String(p.supplier || '-'),
              status: String(p.status || '-')
            });
          }
        }
      }
    }

    return {
      summaryCards: summaryCards.slice(0, 4),
      medicines,
      transactions,
      receivings,
      purchaseOrders,
      customers: []
    };
  }

  function _toneClasses(tone) {
    if (tone === 'emerald') return 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300';
    if (tone === 'rose') return 'border-rose-200 bg-rose-50/70 dark:border-rose-900/60 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300';
    if (tone === 'amber') return 'border-amber-200 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300';
    if (tone === 'sky') return 'border-sky-200 bg-sky-50/70 dark:border-sky-900/60 dark:bg-sky-950/30 text-sky-700 dark:text-sky-300';
    return 'border-brand-200 bg-brand-50/70 dark:border-brand-900/60 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300';
  }

  function _executeSmartAction(action) {
    if (!action) return;
    toggleSmartSearchModal(false);

    if (action.type === 'notif') {
      if (typeof toggleNotifPanel === 'function') toggleNotifPanel(true);
      return;
    }
    if (action.type === 'shortcuts') {
      if (typeof toggleKeyboardHelpModal === 'function') toggleKeyboardHelpModal(true);
      return;
    }
    if (action.type === 'view') {
      if (typeof switchView === 'function') switchView(action.view);
      if (action.focusPos) {
        setTimeout(() => {
          const el = document.getElementById('pos-search-input');
          if (el) { el.focus(); el.select(); }
        }, 70);
      }
      return;
    }
    if (action.type === 'report') {
      if (typeof switchView === 'function') switchView('reports', action.tab || 'nota');
      setTimeout(() => {
        try {
          if (typeof window.setActiveReportTab === 'function') {
            window.setActiveReportTab(action.tab || 'nota');
          }
          if (action.preset && typeof window.rv2SetDatePreset === 'function') {
            setTimeout(() => { try { window.rv2SetDatePreset(action.preset); } catch (_) {} }, 60);
          }
          if (action.search) {
            setTimeout(() => {
              const sEl = document.getElementById('rep-search-filter');
              if (sEl) {
                sEl.value = action.search;
                if (typeof window.rv2OnSearchInput === 'function') window.rv2OnSearchInput();
              }
            }, 90);
          }
        } catch (_) {}
      }, 60);
      return;
    }
    if (action.type === 'analysis') {
      if (typeof switchView === 'function') switchView('analysis', action.cat || 'produk_stok');
      setTimeout(() => {
        try {
          if (typeof window.anv2OpenTab === 'function') {
            window.anv2OpenTab(action.cat || 'produk_stok', action.tab || 'pareto');
          } else if (typeof window.anv2SetTab === 'function') {
            window.anv2SetTab(action.tab || 'pareto');
          }
        } catch (_) {}
      }, 70);
      return;
    }
    if (action.type === 'medicine_stock_card') {
      if (typeof switchView === 'function') switchView('stock-card');
      setTimeout(() => {
        const sel = document.getElementById('sc-medicine-select');
        const srch = document.getElementById('sc-medicine-search');
        if (srch) srch.value = '';
        if (sel) {
          if (![...sel.options].some(o => String(o.value) === String(action.id))) {
            const opt = document.createElement('option');
            opt.value = action.id;
            opt.textContent = `${action.sku || '-'} — ${action.name || 'Obat'}`;
            sel.appendChild(opt);
          }
          sel.value = action.id;
          if (typeof renderStockCard === 'function') renderStockCard();
        }
      }, 90);
      return;
    }
    if (action.type === 'medicine_inventory') {
      if (typeof switchView === 'function') switchView('inventory');
      setTimeout(() => {
        const inv = document.getElementById('inv-search');
        if (inv) {
          inv.value = action.name || action.sku || '';
          if (typeof renderInventoryTable === 'function') renderInventoryTable();
        }
      }, 80);
      return;
    }
    if (action.type === 'sale_detail') {
      const existsLocal = Array.isArray(state?.transactions) && state.transactions.some(t => String(t.id) === String(action.id));
      if (existsLocal && typeof openRecapDetailModal === 'function') {
        openRecapDetailModal('sale', action.id);
        return;
      }
      _executeSmartAction({ type: 'report', tab: 'nota', preset: 'all', search: action.invoiceNo || action.id });
      return;
    }
    if (action.type === 'receiving_detail') {
      const existsLocal = Array.isArray(state?.receivings) && state.receivings.some(r => String(r.id) === String(action.id));
      if (existsLocal && typeof openRecapDetailModal === 'function') {
        openRecapDetailModal('receiving', action.id);
        return;
      }
      _executeSmartAction({ type: 'report', tab: 'penerimaan', preset: 'all', search: action.invoiceNo || action.id });
      return;
    }
    if (action.type === 'sp_detail') {
      const existsLocal = Array.isArray(state?.purchaseOrders) && state.purchaseOrders.some(p => String(p.id) === String(action.id));
      if (existsLocal && typeof openSpDetailModal === 'function') {
        openSpDetailModal(action.id);
        return;
      }
      _executeSmartAction({ type: 'report', tab: 'sp', preset: 'all', search: action.spNo || action.id });
      return;
    }
    if (action.type === 'customer_detail') {
      if (typeof switchView === 'function') switchView('customers');
      setTimeout(() => {
        if (typeof window.openCustomerDetailModal === 'function') {
          try { window.openCustomerDetailModal(action.id); } catch (_) {}
        }
      }, 120);
      return;
    }
  }

  function _renderSmartResults(rawQ, dataPayload) {
    const body = document.getElementById('smart-search-body');
    const metaEl = document.getElementById('smart-search-meta');
    if (!body) return;

    const q = String(rawQ || '').trim();
    const qLow = q.toLowerCase();
    const tokens = _tokenize(q);
    const datePreset = _detectDatePreset(qLow);

    const data = dataPayload || _buildLocalFallbackData(q);
    const flatItems = [];
    let html = '';

    // 1. Chip cepat saat input kosong
    if (!q) {
      html += `<div class="mb-3">` +
        `<div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Coba tanyakan atau cari cepat</div>` +
        `<div class="flex flex-wrap gap-1.5">` +
          QUICK_CHIPS.map(c =>
            `<button type="button" onclick="window.setSmartSearchQuery('${_esc(c)}')" class="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 hover:bg-brand-50 hover:text-brand-700 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 transition">${_esc(c)}</button>`
          ).join('') +
        `</div>` +
      `</div>`;
    }

    // 2. Kartu Ringkasan Angka Cepat (Mini-AI Offline)
    const cards = (data.summaryCards || []).filter(c => _canAccessView(c?.action?.view || (c?.action?.type === 'report' ? 'reports' : null)));
    if (cards.length) {
      html += `<div class="mb-3">` +
        `<div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Ringkasan Angka Cepat (Offline)</div>` +
        `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">`;
      cards.forEach(c => {
        const idx = flatItems.length;
        flatItems.push(c.action);
        html += `<button type="button" data-ss-idx="${idx}" onclick="window.runSmartSearchItem(${idx})" class="ss-item text-left rounded-xl border px-3.5 py-2.5 transition hover:brightness-95 ${_toneClasses(c.tone)}">` +
          `<div class="text-[11px] font-bold opacity-85">${_esc(c.title)}</div>` +
          `<div class="text-base font-extrabold tabular-nums mt-0.5 text-slate-900 dark:text-white">${_esc(c.value)}</div>` +
          `<div class="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 truncate">${_esc(c.sub)}</div>` +
        `</button>`;
      });
      html += `</div></div>`;
    }

    // 3. Rekomendasi Menu / Rekap / Laporan / Analisis
    let destMatches = [];
    if (q) {
      destMatches = SMART_DESTINATIONS
        .map(d => ({ d, score: _scoreDestination(d, qLow, tokens) }))
        .filter(x => x.score >= 14)
        .sort((a, b) => b.score - a.score)
        .slice(0, 6);
    } else {
      const defaults = ['v:pos', 'r:nota', 'r:hutang_pbf', 'r:piutang', 'r:laba_bersih', 'v:fefo'];
      destMatches = defaults
        .map(id => SMART_DESTINATIONS.find(x => x.id === id))
        .filter(d => d && _canAccessView(d.view))
        .map(d => ({ d, score: 100 }));
    }

    if (destMatches.length) {
      html += `<div class="mb-3">` +
        `<div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">${q ? 'Perkiraan Menu, Laporan & Analisis' : 'Akses Cepat Populer'}</div>` +
        `<div class="space-y-1">`;
      destMatches.forEach(({ d }) => {
        const idx = flatItems.length;
        const act = { ...d.action };
        if (act.type === 'report' && datePreset) act.preset = datePreset;
        flatItems.push(act);
        const presetBadge = (act.type === 'report' && datePreset)
          ? `<span class="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">${_esc(datePreset === 'today' ? 'Hari Ini' : datePreset === 'this_month' ? 'Bulan Ini' : datePreset === 'this_year' ? 'Tahun Ini' : datePreset === 'last_7d' ? '7 Hari' : 'Semua')}</span>`
          : '';
        html += `<button type="button" data-ss-idx="${idx}" onclick="window.runSmartSearchItem(${idx})" class="ss-item w-full text-left flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 px-3.5 py-2 transition">` +
          `<div class="min-w-0">` +
            `<div class="flex items-center gap-1.5">` +
              `<span class="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">${_esc(d.title)}</span>` +
              presetBadge +
            `</div>` +
            `<div class="text-[11px] text-slate-500 dark:text-slate-400 truncate">${_esc(d.desc)}</div>` +
          `</div>` +
          `<span class="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">${_esc(d.cat)}</span>` +
        `</button>`;
      });
      html += `</div></div>`;
    }

    // 4. Hasil Data Obat
    const meds = Array.isArray(data.medicines) ? data.medicines : [];
    if (meds.length && _canAccessView('inventory')) {
      html += `<div class="mb-3">` +
        `<div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Obat &amp; Stok (${meds.length})</div>` +
        `<div class="space-y-1">`;
      meds.forEach(m => {
        const idx = flatItems.length;
        flatItems.push({ type: 'medicine_stock_card', id: m.id, sku: m.sku, name: m.name });
        const invIdx = flatItems.length;
        flatItems.push({ type: 'medicine_inventory', id: m.id, sku: m.sku, name: m.name });
        const stCls = (Number(m.stock) || 0) <= 0
          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300';
        html += `<div class="ss-item flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 px-3.5 py-2 transition" data-ss-idx="${idx}">` +
          `<button type="button" onclick="window.runSmartSearchItem(${idx})" class="flex-1 min-w-0 text-left">` +
            `<div class="flex items-center gap-2">` +
              `<span class="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">${_esc(m.name)}</span>` +
              `<span class="text-[10px] font-mono text-slate-400 shrink-0">${_esc(m.sku)}</span>` +
            `</div>` +
            `<div class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">` +
              `Jual: <strong>${_esc(_fmtRp(m.sellPrice))}</strong> • Batch: ${_esc(m.batch || '-')} • ED: ${_esc(_fmtDate(m.expiryDate))}` +
            `</div>` +
          `</button>` +
          `<div class="flex items-center gap-1.5 shrink-0">` +
            `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${stCls}">${Number(m.stock || 0).toLocaleString('id-ID')} ${_esc(m.unit || '')}</span>` +
            `<button type="button" onclick="window.runSmartSearchItem(${invIdx})" title="Lihat di Master Obat" class="px-2 py-1 rounded-lg text-[10px] font-semibold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">Master</button>` +
          `</div>` +
        `</div>`;
      });
      html += `</div></div>`;
    }

    // 5. Nota Penjualan
    const txs = Array.isArray(data.transactions) ? data.transactions : [];
    if (txs.length && _canAccessView('reports')) {
      html += `<div class="mb-3">` +
        `<div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Nota Penjualan (${txs.length})</div>` +
        `<div class="space-y-1">`;
      txs.forEach(t => {
        const idx = flatItems.length;
        flatItems.push({ type: 'sale_detail', id: t.id, invoiceNo: t.invoiceNo });
        html += `<button type="button" data-ss-idx="${idx}" onclick="window.runSmartSearchItem(${idx})" class="ss-item w-full text-left flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 px-3.5 py-2 transition">` +
          `<div class="min-w-0">` +
            `<div class="text-xs sm:text-sm font-bold font-mono text-slate-900 dark:text-slate-100 truncate">${_esc(t.invoiceNo || t.id)} <span class="font-sans font-semibold text-slate-600 dark:text-slate-300">• ${_esc(t.customerName || 'Umum')}</span></div>` +
            `<div class="text-[11px] text-slate-500 dark:text-slate-400">${_esc(_fmtDate(t.date))} • ${_esc(t.paymentMethod || 'Tunai')} • ${_esc(t.status || 'Lunas')}</div>` +
          `</div>` +
          `<span class="shrink-0 text-xs font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400">${_esc(_fmtRp(t.total))}</span>` +
        `</button>`;
      });
      html += `</div></div>`;
    }

    // 6. Faktur PBF / Penerimaan
    const rcvs = Array.isArray(data.receivings) ? data.receivings : [];
    if (rcvs.length && _canAccessView('receiving')) {
      html += `<div class="mb-3">` +
        `<div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Faktur PBF / Penerimaan (${rcvs.length})</div>` +
        `<div class="space-y-1">`;
      rcvs.forEach(r => {
        const idx = flatItems.length;
        flatItems.push({ type: 'receiving_detail', id: r.id, invoiceNo: r.invoiceNo });
        const isTempo = String(r.paymentStatus || '').toLowerCase() === 'tempo';
        html += `<button type="button" data-ss-idx="${idx}" onclick="window.runSmartSearchItem(${idx})" class="ss-item w-full text-left flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 px-3.5 py-2 transition">` +
          `<div class="min-w-0">` +
            `<div class="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate"><span class="font-mono">${_esc(r.invoiceNo || r.id)}</span> • ${_esc(r.supplier || 'PBF')}</div>` +
            `<div class="text-[11px] text-slate-500 dark:text-slate-400">${_esc(r.id)} • ${_esc(_fmtDate(r.date))}${isTempo && r.dueDate ? ' • JT: ' + _esc(_fmtDate(r.dueDate)) : ''}</div>` +
          `</div>` +
          `<div class="text-right shrink-0">` +
            `<div class="text-xs font-extrabold tabular-nums text-slate-800 dark:text-slate-100">${_esc(_fmtRp(r.totalPurchaseValue))}</div>` +
            `<span class="inline-block px-1.5 py-0.5 rounded-full text-[10px] font-bold ${isTempo ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'}">${_esc(r.paymentStatus || 'Lunas')}</span>` +
          `</div>` +
        `</button>`;
      });
      html += `</div></div>`;
    }

    // 7. Surat Pesanan (SP)
    const pos = Array.isArray(data.purchaseOrders) ? data.purchaseOrders : [];
    if (pos.length && _canAccessView('orders')) {
      html += `<div class="mb-3">` +
        `<div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Surat Pesanan (${pos.length})</div>` +
        `<div class="space-y-1">`;
      pos.forEach(p => {
        const idx = flatItems.length;
        flatItems.push({ type: 'sp_detail', id: p.id, spNo: p.spNo });
        html += `<button type="button" data-ss-idx="${idx}" onclick="window.runSmartSearchItem(${idx})" class="ss-item w-full text-left flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 px-3.5 py-2 transition">` +
          `<div class="min-w-0">` +
            `<div class="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate"><span class="font-mono">${_esc(p.spNo || p.id)}</span> • ${_esc(p.supplier || '-')}</div>` +
            `<div class="text-[11px] text-slate-500 dark:text-slate-400">${_esc(p.spType || 'SP Reguler')} • ${_esc(_fmtDate(p.date))}</div>` +
          `</div>` +
          `<span class="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">${_esc(p.status || '-')}</span>` +
        `</button>`;
      });
      html += `</div></div>`;
    }

    // 8. Pelanggan
    const custs = Array.isArray(data.customers) ? data.customers : [];
    if (custs.length && _canAccessView('customers')) {
      html += `<div class="mb-1">` +
        `<div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Pelanggan (${custs.length})</div>` +
        `<div class="space-y-1">`;
      custs.forEach(c => {
        const idx = flatItems.length;
        flatItems.push({ type: 'customer_detail', id: c.id });
        html += `<button type="button" data-ss-idx="${idx}" onclick="window.runSmartSearchItem(${idx})" class="ss-item w-full text-left flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 px-3.5 py-2 transition">` +
          `<div class="min-w-0">` +
            `<div class="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">${_esc(c.name)} ${c.code ? '<span class="font-mono text-[10px] text-slate-400">(' + _esc(c.code) + ')</span>' : ''}</div>` +
            `<div class="text-[11px] text-slate-500 dark:text-slate-400 truncate">${_esc(c.phone || 'Tanpa HP')}${c.address ? ' • ' + _esc(c.address) : ''}</div>` +
          `</div>` +
          `<span class="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">Detail</span>` +
        `</button>`;
      });
      html += `</div></div>`;
    }

    if (!flatItems.length) {
      html = `<div class="py-10 text-center space-y-1.5">` +
        `<div class="text-sm font-bold text-slate-600 dark:text-slate-300">Tidak ada hasil cocok untuk "${_esc(q)}"</div>` +
        `<div class="text-xs text-slate-400">Coba kata lain seperti <strong>omset hari ini</strong>, <strong>hutang pbf</strong>, <strong>laba bersih</strong>, nama obat, atau nomor nota/faktur.</div>` +
      `</div>`;
    }

    _ssItems = flatItems;
    _ssActiveIdx = 0;
    body.innerHTML = html;
    _highlightActiveItem();
    if (metaEl) {
      const cnt = body.querySelectorAll('.ss-item').length;
      metaEl.textContent = q ? `${cnt} hasil ditemukan (100% Offline)` : 'Siap membantu (100% Offline)';
    }
  }

  function _highlightActiveItem() {
    const body = document.getElementById('smart-search-body');
    if (!body) return;
    const nodes = body.querySelectorAll('.ss-item');
    if (!nodes.length) return;
    if (_ssActiveIdx < 0) _ssActiveIdx = nodes.length - 1;
    if (_ssActiveIdx >= nodes.length) _ssActiveIdx = 0;
    nodes.forEach((n, i) => {
      n.classList.toggle('ring-2', i === _ssActiveIdx);
      n.classList.toggle('ring-brand-500', i === _ssActiveIdx);
      if (i === _ssActiveIdx) {
        try { n.scrollIntoView({ block: 'nearest' }); } catch (_) {}
      }
    });
  }

  function _scheduleBackendSmartSearch(rawQ) {
    if (_ssFetchTimer) clearTimeout(_ssFetchTimer);
    const seq = ++_ssReqSeq;
    _ssFetchTimer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/smart-search?q=${encodeURIComponent(rawQ || '')}`, { cache: 'no-store' });
        if (!res.ok) return;
        const json = await res.json();
        if (seq !== _ssReqSeq || !_ssOpen) return;
        if (json && json.ok) {
          _ssLastRemote = json;
          _renderSmartResults(rawQ, json);
        }
      } catch (_) {}
    }, rawQ ? 110 : 20);
  }

  window.onSmartSearchInput = function onSmartSearchInput() {
    const inp = document.getElementById('smart-search-input');
    const q = inp ? inp.value : '';
    const clearBtn = document.getElementById('smart-search-clear-btn');
    if (clearBtn) clearBtn.classList.toggle('hidden', !q);
    _renderSmartResults(q, _buildLocalFallbackData(q));
    _scheduleBackendSmartSearch(q);
  };

  window.setSmartSearchQuery = function setSmartSearchQuery(txt) {
    const inp = document.getElementById('smart-search-input');
    if (inp) {
      inp.value = txt || '';
      inp.focus();
    }
    window.onSmartSearchInput();
  };

  window.runSmartSearchItem = function runSmartSearchItem(idx) {
    const act = _ssItems[idx];
    if (act) _executeSmartAction(act);
  };

  window.onSmartSearchKeydown = function onSmartSearchKeydown(e) {
    if (!_ssOpen) return;
    const body = document.getElementById('smart-search-body');
    const nodes = body ? body.querySelectorAll('.ss-item') : [];
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (nodes.length) { _ssActiveIdx = (_ssActiveIdx + 1) % nodes.length; _highlightActiveItem(); }
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (nodes.length) { _ssActiveIdx = (_ssActiveIdx - 1 + nodes.length) % nodes.length; _highlightActiveItem(); }
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      const activeNode = nodes[_ssActiveIdx];
      if (activeNode) {
        const idx = parseInt(activeNode.getAttribute('data-ss-idx'), 10);
        if (Number.isInteger(idx) && _ssItems[idx]) {
          _executeSmartAction(_ssItems[idx]);
        }
      }
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      toggleSmartSearchModal(false);
    }
  };

  window.toggleSmartSearchModal = function toggleSmartSearchModal(forceOpen) {
    const modal = document.getElementById('smart-search-modal');
    if (!modal) return;
    const shouldOpen = (typeof forceOpen === 'boolean') ? forceOpen : modal.classList.contains('hidden');
    _ssOpen = shouldOpen;
    modal.classList.toggle('hidden', !shouldOpen);
    if (shouldOpen) {
      const inp = document.getElementById('smart-search-input');
      if (inp) {
        inp.focus();
        inp.select();
      }
      const curQ = inp ? inp.value : '';
      _renderSmartResults(curQ, _buildLocalFallbackData(curQ));
      _scheduleBackendSmartSearch(curQ);
    } else if (_ssFetchTimer) {
      clearTimeout(_ssFetchTimer);
    }
  };
})();
