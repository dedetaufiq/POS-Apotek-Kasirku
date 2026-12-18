# POS Apotek Kasirku — Live Demo (GitHub Pages)

Demo interaktif berbasis browser dari antarmuka **POS Apotek Kasirku**.

## Fitur yang Bisa Dicoba
- **Kasir POS**: keranjang, satuan Box/Strip, diskon, transaksi resep dokter, cetak struk via print browser
- **Data Obat & FEFO**: multi-batch, pantauan stok aman / menipis / habis, dan indikator dekat ED
- **Penerimaan Barang, Surat Pesanan (SP), Retur, Biaya Operasional, & Stock Opname**
- **Laporan Keuangan (Laba Rugi), Analisis Data, & Audit Log Aktivitas**
- **Simulasi Remote Kasir HP**: buka `remote.html` di tab baru (atau klik tombol **Simulasi HP** di pojok kiri bawah) — PIN demo: **`1234`**

## Catatan Mode Demo
- Seluruh data bersifat **simulasi** dan disimpan di `localStorage` browser masing-masing pengunjung (gunakan tombol **Reset Data** di pojok kiri bawah untuk mengembalikan data awal).
- Ekspor PDF struk otomatis memakai dialog **Cetak / Save as PDF** bawaan browser. Untuk laporan rekapan di mode demo, gunakan tombol Cetak (`Ctrl+P`).
- Ekspor/impor **Excel (`.xlsx`) native**, backup SQLite `.db`, serta koneksi LAN/QR asli dari HP hanya aktif pada versi aplikasi **Desktop PC**.

## Cara Publikasi ke GitHub Pages
1. Buat repositori publik baru di GitHub.
2. Upload seluruh file yang ada di dalam zip ini langsung ke root repositori (pastikan `index.html` huruf kecil dan file `.nojekyll` ikut ter-upload).
3. Buka **Settings → Pages**.
4. Pada **Source**, pilih **Deploy from a branch** → branch **`main`**, folder **`/ (root)`**, lalu klik **Save**.
5. Tunggu 1–2 menit hingga tautan GitHub Pages aktif.
