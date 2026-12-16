# POS Apotek Kasirku v10.200 — Versi Demo Online (GitHub Pages)

Paket ini siap langsung di-upload ke repository GitHub untuk dijalankan melalui **GitHub Pages** tanpa server Python.

## Daftar File di Dalam Paket
- `index.html` — Halaman utama aplikasi (sudah disesuaikan untuk GitHub Pages)
- `app.css` — Styling aplikasi & format cetak
- `app.js` — Logika utama POS, Inventori, SP, Penerimaan, Resep, Stock Opname, dan Analisis
- `app_export.js` — Mesin ekspor PDF & rekap laporan
- `app_shortcuts.js` — Pintasan keyboard (F1–F12) & siklus tampilan
- `pagination_patch.js` — Paginasi tabel berkecepatan tinggi
- `demo_bridge.js` — Adapter penyimpanan browser (`localStorage`), data contoh apotek, dan tombol *Reset Data Demo*
- `.nojekyll` — Menjaga agar GitHub Pages menyajikan seluruh file statis tanpa pemrosesan Jekyll

## Cara Upload ke GitHub Pages
1. Ekstrak seluruh isi file ZIP ini ke satu folder.
2. Buka repository GitHub Anda, klik **Add file -> Upload files**, lalu seret semua file hasil ekstrak ke halaman upload dan klik **Commit changes**.
3. Buka menu **Settings -> Pages**:
   - Pada **Source**, pilih **Deploy from a branch**.
   - Pilih branch **`main`** dan folder **`/ (root)`**, lalu klik **Save**.
   - Jika menggunakan custom domain (`apotek.excelindonesia.net`), pastikan kolom **Custom domain** sudah terisi dan **Enforce HTTPS** aktif.
