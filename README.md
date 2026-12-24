# POS Apotek Kasirku — Web Demo Interaktif (Basis v59)

Versi **demo web statis** dari aplikasi **POS Apotek Kasirku** yang siap diunggah ke **GitHub Pages** tanpa server Python atau database SQLite.

## Fitur Simulasi Demo

- Berjalan 100% di sisi browser menggunakan `demo_mock.js` (simulasi seluruh rute `/api/*` dan stub `EventSource`).
- **Terisolasi per sesi browser** memakai `sessionStorage` (`apotek_web_demo_state_v1`), sehingga aman untuk pengunjung publik dan tidak menyentuh database lokal produksi.
- Lisensi otomatis aktif (`AZH-DEMO-2026-WEB1`) dan layar kunci PIN dinonaktifkan agar pengunjung bisa langsung mencoba semua menu.
- Dilengkapi **data dummy dinamis** (18 obat termasuk stok menipis, stok habis, & mendekati kedaluwarsa, 18 transaksi bebas/resep/piutang, PBF, SP, penerimaan, SO, retur, biaya operasional, pelanggan, mutasi, dan shift).
- Tombol **Reset** di pojok kiri bawah (atau panggil `window.resetDemoData()` di console browser) untuk mengembalikan data dummy awal.

## Cara Publikasi ke GitHub Pages

1. Buat repository baru di GitHub (mis. `demo-apotek-kasirku`), set visibilitas **Public**.
2. Ekstrak seluruh isi file `.zip` ini dan unggah langsung ke root repository (pastikan `index.html` dan `.nojekyll` berada di folder teratas).
3. Buka **Settings → Pages → Build and deployment**.
4. Pilih **Source: Deploy from a branch**, branch `main` (folder `/root`), lalu klik **Save**.
5. Tunggu 1–2 menit hingga tautan demo aktif (contoh: `https://username.github.io/demo-apotek-kasirku/`).

## Batasan Mode Web Demo

- Perubahan data hanya tersimpan selama tab browser aktif (`sessionStorage`); menutup tab atau menekan **Reset** akan mengembalikan data awal.
- Ekspor/impor file `.xlsx`, ekspor `.pdf` sisi server, backup/restore `.db` SQLite, dan koneksi LAN Remote HP nyata hanya tersedia pada **versi Desktop Windows**.

## Isi Paket

- `index.html` — Halaman utama aplikasi (memuat `demo_mock.js` sebelum `db_bridge.js`)
- `demo_mock.js` — Simulator backend offline, data dummy, stub `EventSource`, & `window.resetDemoData()`
- `remote.html` — Antarmuka simulasi Remote HP
- `db_bridge.js`, `app.css`, `app.js`, `app_export.js`, `app_shortcuts.js`, `pagination_patch.js`, `reports_v2.js`, `analysis_v2.js`, `remote_bridge.js` — Aset frontend dari `Aplikasi_Apotek_Kasirku_v59_fixed_v20.zip`
- `.nojekyll` — Penanda hosting statis GitHub Pages
- `README.md` — Panduan ini
