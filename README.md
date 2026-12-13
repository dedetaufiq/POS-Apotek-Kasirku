# POS Apotek Kasirku — Versi Demo Web (GitHub Pages)

Aplikasi kasir (POS) dan manajemen inventori apotek berbasis web statis yang dapat langsung dijalankan di **GitHub Pages** tanpa server backend.

## Fitur Utama di Mode Demo
- **Kasir / POS Cepat:** Pencarian obat (nama/SKU/barcode), diskon transaksi, pembayaran Tunai/QRIS/Transfer, dan cetak struk.
- **Manajemen Stok & FEFO / ED:** Monitoring stok menipis, stok habis, serta peringatan tanggal kedaluwarsa (Expired Date).
- **Surat Pesanan (SP) & Penerimaan PBF:** Pembuatan SP Reguler/OOT/Prekursor dan pencatatan faktur masuk.
- **Pelayanan Resep & Racikan:** Pencatatan resep dokter, biaya jasa racik, dan riwayat resep.
- **Stock Opname, Kartu Stok & Retur Obat:** Penyesuaian selisih stok fisik dan pelacakan mutasi masuk/keluar.
- **Laporan & Ekspor:** Laporan keuangan, penjualan harian/bulanan/tahunan, ekspor Excel (`.xls`), serta cetak PDF langsung via browser.
- **Penyimpanan Lokal Browser:** Seluruh perubahan selama simulasi tersimpan otomatis di `localStorage` browser pengunjung dan dapat direset kapan saja lewat tombol **Reset Data Demo**.

## Cara Upload & Aktifkan di GitHub Pages
1. Buat repository baru di GitHub (misalnya `demo-pos-apotek`).
2. Upload seluruh file yang ada di dalam folder ZIP ini (`index.html`, `db_bridge.js`, `pagination_patch.js`, `.nojekyll`, `README.md`) ke branch `main`.
3. Buka tab **Settings** → **Pages** pada repository GitHub Anda.
4. Pada bagian **Build and deployment**, pilih **Source: Deploy from a branch**, lalu pilih branch `main` dan folder `/ (root)`, kemudian klik **Save**.
5. Tunggu ±1–2 menit hingga URL GitHub Pages aktif dan siap dibagikan sebagai link demo aplikasi.
