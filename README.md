# Demo Interaktif — POS Apotek Kasirku

Live demo berbasis browser (100% statis untuk **GitHub Pages**) dari aplikasi desktop **POS Apotek Kasirku** (versi produksi berjalan offline penuh di PC Windows `.exe` dengan database lokal SQLite).

## Fitur yang Bisa Dicoba di Demo Ini
- **Dashboard & KPI Apotek:** Omset harian/bulanan, estimasi laba bersih, nilai aset stok (HPP), dan peringatan jatuh tempo/ED.
- **Kasir (POS):** Pencarian cepat (`F2`), multi-keranjang (`K1–K3`), konversi satuan `Box ↔ Strip`, qty pecahan (`0,5`), peringatan obat kadaluwarsa & alergi pelanggan, layanan **Resep Dokter** (cetak etiket & struk browser), serta pembayaran Tunai / QRIS / Transfer / Piutang.
- **Obat, Kartu Stok, Stock Opname, Mutasi & Batch FEFO:** Alokasi stok otomatis berbasis FEFO (memprioritaskan batch layak jual) dan kartu stok per obat.
- **Pembelian & PBF:** Defekta obat menipis/habis, Surat Pesanan (SP), dan Penerimaan Barang (termasuk faktur Tempo & pelunasan Hutang PBF).
- **Rekap, Laporan & Analisis Bisnis:** Laporan penjualan, keuangan (Laba Rugi, Piutang, Hutang PBF), analisis Pareto ABC, dan Hitung Target Omset (BEP).
- **Kunci Layar & Peran:** Coba tombol **Kunci** di bawah sidebar — PIN Admin: `admin` | PIN Kasir: `1234`.

> **Catatan Mode Demo:** Seluruh data di versi demo web ini disimpan sementara di `localStorage` browser Anda (klik tombol **Reset Demo** di bar bawah untuk mengembalikan data awal). Fitur database **SQLite performa tinggi**, **Backup/Restore `.db` otomatis**, **Remote HP via LAN/Wi-Fi**, **Export `.xlsx`/PDF Native**, dan **penggunaan 100% Offline tanpa internet** tersedia penuh pada versi **PC Windows (`.exe`)** di [excelindonesia.net](https://www.excelindonesia.net/).

## Cara Upload & Aktifkan GitHub Pages (2 Menit)
1. Buat repository baru di GitHub (mis. `demo-pos-apotek-kasirku`, set **Public**).
2. Ekstrak file ZIP ini, lalu upload seluruh isinya (`index.html`, `demo_mock_api.js`, `app.js`, `app.css`, `tailwind_offline.css`, `.nojekyll`, `README.md`, dan folder `frontend/`) ke branch `main`.
3. Buka menu **Settings → Pages** pada repository GitHub Anda.
4. Di bagian **Build and deployment**, pilih Source: **Deploy from a branch** → Branch: `main` / `/ (root)` → klik **Save**.
5. Tunggu 1–2 menit, lalu buka link `https://USERNAME.github.io/demo-pos-apotek-kasirku/`.
