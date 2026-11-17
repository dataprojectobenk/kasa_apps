# DOKUMEN RENCANA IMPLEMENTASI TEKNIS (REVISI)
## Perbaikan Tampilan Dashboard Manajemen Multi-Resolusi, Rekap Data Operasional Lengkap, & Modifikasi Scrollbar Elegan

- **Dokumen ID:** `.plan/2026-11-17-perbaikan-ui-dashboard-dan-scrollbar.md`
- **Tanggal:** 17 November 2026 (Revisi 1)
- **Aplikasi:** POS Kantin Pesantren Mafatih (`kasa_apps`)
- **Status Dokumen:** Selesai Diimplementasikan *(Fase 1 s.d Fase 4 Terverifikasi Penuh)*

---

## 1. Analisis Kebutuhan & Akar Masalah (Root Cause Analysis)

### A. Evaluasi Kebutuhan Rekap Data Sistem Kasir Kantin Pesantren
Kantin Pesantren Mafatih beroperasi dengan sistem **deposit santri (cashless/kartu santri)**, pembatasan jajan harian, serta pengadaan barang (restock supplier). Dashboard saat ini hanya menampilkan 4 angka dasar dan 1 grafik tanpa konteks operasional mendalam, sehingga:
1. Pengelola belum bisa melihat **total saldo santri yang mengendap** (kewajiban simpanan santri di pesantren).
2. Pengelola belum tahu **produk apa yang paling laris hari ini (Top Seller)** untuk evaluasi menu/stok.
3. Pengelola belum memiliki **feed transaksi langsung (live activity)** untuk memvalidasi transaksi yang baru saja diproses oleh kasir.
4. Pengelola belum memiliki ringkasan **estimasi laba kotor hari ini** dan **total pengadaan/pembelian barang bulan ini**.
5. Alert **stok kritis / habis** belum menampilkan daftar barang konkret yang mendesak untuk dibeli kembali (*restock*).

### B. Evaluasi Estetika & Responsivitas Antarmuka
1. **Scrollbar Bawaan Windows yang Mengganggu:**
   - Scrollbar browser Chromium di Windows memunculkan panah kotak (*steppers*) dan track abu-abu terang selebar 16px.
   - Pada sidebar gelap (`bg-slate-900`), tombol panah scrollbar memotong footer profil ("Login sebagai: ..."), sangat merusak estetika.
2. **Kerapian di Berbagai Resolusi (Laptop HD 1366×768 s.d Monitor Luas):**
   - Kartu metrik dengan padding `p-6` dan font `text-2xl font-black` pada layar HD menyebabkan teks nominal uang (`Rp 9.715.000`) berhimpitan dan judul kartu patah menjadi 2 baris tidak simetris.
   - Kontainer grafik dengan tinggi kaku `h-87.5` (350px) memakan banyak tinggi vertikal layar.

---

## 2. Rencana Arsitektur & Rekap Data Baru

### A. Rekap Data Tambahan pada Backend (`DashboardController.php`)
Menyediakan endpoint analitik komprehensif untuk akun Manajer (`role: 'm'`):

1. **Key Performance Indicators (KPI Cards):**
   - `totalPenjualanHariIni` (Rp): Omset penjualan hari ini + sub-info `jumlahTransaksiHariIni` (total struk).
   - `estimasiLabaHariIni` (Rp): Estimasi keuntungan kotor hari ini dihitung dari `detail_transaksis` `((harga_jual - harga_beli) * qty)`.
   - `totalTopUpBulanIni` (Rp): Total uang setor deposit santri bulan ini + sub-info `totalTopUpHariIni`.
   - `totalSaldoSantriMengendap` (Rp): Total deposit tabungan seluruh santri (`SUM(santris.saldo)`).
   - `totalPembelianBulanIni` (Rp): Total belanja modal pengadaan barang ke supplier bulan ini.
   - `jumlahProdukMenipis` & `jumlahProdukHabis`: Jumlah SKU dengan stok `<= 10` dan stok `= 0`.

2. **Daftar 5 Produk Terlaris Hari Ini (Top 5 Best Seller Items):**
   - Agregasi `detail_transaksis` berdasarkan transaksi berstatus `PAID` hari ini:
     - Nama Produk, Kategori/Kode, Total Qty Terjual Hari Ini, dan Total Omset.

3. **Daftar 5 Transaksi Terakhir (Live Recent Transactions):**
   - 5 transaksi kasir terbaru: Waktu (WIB), Kode Transaksi, Nama Santri (NIS), Total Belanja, dan Nama Petugas Kasir.

4. **Daftar 5 Produk Stok Kritis Mendesak (Urgent Restock Alert):**
   - 5 produk dengan stok terendah (stok `<= 10`), menampilkan nama barang, sisa stok, harga jual, dan status badge (*Habis / Kritis*).

5. **Tren 7 Hari Terakhir (Visualisasi Chart):**
   - Perbandingan harian Penjualan Kantin vs Top Up Saldo Santri, dilengkapi ringkasan rata-rata harian.

---

### B. Desain Antarmuka Dashboard Profesional & Ergonomis (`DashboardAdmin.jsx`)

Struktur tata letak yang bersih, simetris, dan fleksibel:
```
+-----------------------------------------------------------------------------------+
| HEADER: Dashboard Manajemen | Tanggal Hari Ini | Tombol Refresh & Status Real-time|
+-----------------------------------------------------------------------------------+
| 4 KARTU METRIK UTAMA (Responsive Grid: 1 col [HP] -> 2 col [Tablet] -> 4 col [HD])|
| [1. Omset & Laba Hari Ini] [2. Top Up Santri] [3. Saldo Mengendap] [4. Stok & SKU]|
+-----------------------------------------------------------------------------------+
| AREA UTAMA (2 Kolom: 8 Col + 4 Col di Desktop):                                   |
| +-----------------------------------------------+ +-------------------------------+|
| | Grafik Tren 7 Hari Terakhir                   | | Top 5 Produk Terlaris Hari Ini|
| | (Penjualan vs Top Up Saldo)                   | | (Rank, Nama, Qty, Omset)      |
| +-----------------------------------------------+ +-------------------------------+|
+-----------------------------------------------------------------------------------+
| AREA BAWAH (2 Kolom Seimbang: 6 Col + 6 Col):                                     |
| +-----------------------------------------------+ +-------------------------------+|
| | 5 Transaksi Terkini (Live Feed)               | | Peringatan Stok Kritis Restock|
| | (Waktu, Kode, Santri, Nominal, Kasir)         | | (Nama, Sisa Stok, Status)     |
| +-----------------------------------------------+ +-------------------------------+|
+-----------------------------------------------------------------------------------+
```

---

### C. Modifikasi Scrollbar Elegan Lintas Platform (`resources/css/app.css` & `Layout.jsx`)

1. **Menghilangkan Tombol Panah Bawaan Windows:**
   - Menonaktifkan pseudo-element `::-webkit-scrollbar-button { display: none; width: 0; height: 0; }`.
2. **Scrollbar Ramping (Pill 6px–8px):**
   - Transisi halus saat di-hover, ujung melengkung sempurna (`border-radius: 9999px`).
3. **Varian Khusus:**
   - `.sidebar-scrollbar`: Warna thumb transparan halus `rgba(255, 255, 255, 0.15)` yang menyatu dengan background gelap `bg-slate-900` tanpa ada kotak abu-abu yang merusak estetika.
   - `.content-scrollbar`: Warna thumb abu-abu lembut `rgba(148, 163, 184, 0.5)` untuk area konten terang.
   - Mendukung standar CSS modern: `scrollbar-width: thin; scrollbar-color: ...`.

---

## 3. Berkas-Berkas yang Terlibat

1. **`app/Http/Controllers/DashboardController.php`**:
   - Menambahkan query agregasi: `estimasiLabaHariIni`, `totalTopUpHariIni`, `totalSaldoSantriMengendap`, `jumlahProdukHabis`, `topProdukTerlaris`, `transaksiTerbaru`, dan `produkStokKritis`.
2. **`resources/css/app.css`**:
   - Menambahkan styling scrollbar global, `.sidebar-scrollbar`, dan `.content-scrollbar`.
3. **`resources/js/components/Layout.jsx`**:
   - Menerapkan kelas scrollbar pada elemen sidebar `<nav>` dan `<main>`.
4. **`resources/js/pages/DashboardAdmin.jsx`**:
   - Merombak antarmuka Dashboard Manajemen menjadi layout profesional 3-tier:
     - *Tier 1:* 4 Kartu KPI Utama proporsional & anti-overflow.
     - *Tier 2:* Grafik Tren 7 Hari + Widget Top 5 Produk Terlaris.
     - *Tier 3:* Widget Live Feed Transaksi + Peringatan Stok Kritis Restock.
5. **`resources/js/pages/DashboardKasir.jsx`**:
   - Menyelaraskan proporsi kartu dan estetika agar serasi.

---

## 4. Tahapan Eksekusi Bertahap (Action Plan Checklist)

- [x] **Fase 1: Implementasi Modifikasi Scrollbar Elegan**
  - [x] Tambahkan konfigurasi CSS scrollbar elegan di `resources/css/app.css`.
  - [x] Pasang utilitas `.sidebar-scrollbar` pada `<nav>` dan `.content-scrollbar` pada `<main>` di `Layout.jsx`.
  - [x] Verifikasi tombol panah bawaan Windows hilang dan scrollbar sidebar menyatu mulus dengan `bg-slate-900`.

- [x] **Fase 2: Pembaruan API Backend Dashboard (`DashboardController.php`)**
  - [x] Tambahkan query agregasi saldo mengendap santri (`Santri::sum('saldo')`).
  - [x] Tambahkan kalkulasi estimasi laba kotor hari ini dari `detail_transaksis`.
  - [x] Tambahkan query Top 5 produk terlaris hari ini.
  - [x] Tambahkan query 5 transaksi kasir terbaru dan 5 produk stok menipis/kritis.
  - [x] Uji respons JSON endpoint `/api/v1/admin/dashboard/stats` (Status 200 OK).

- [x] **Fase 3: Redesain Antarmuka Dashboard Manajemen (`DashboardAdmin.jsx`)**
  - [x] Terapkan grid responsif multi-resolusi untuk 4 kartu metrik utama.
  - [x] Terapkan widget Top 5 Produk Terlaris bersanding dengan Grafik Tren 7 Hari.
  - [x] Terapkan widget Live Feed Transaksi dan Peringatan Stok Kritis di bagian bawah.
  - [x] Tambahkan penanganan formatting mata uang dan status badge yang rapi.

- [x] **Fase 4: Harmonisasi Dashboard Kasir, Pengujian Multi-Resolusi, & Build Frontend**
  - [x] Harmonisasi tampilan responsif pada `DashboardKasir.jsx`.
  - [x] Uji tampilan pada viewport laptop HD (1366×768), tablet, dan monitor lebar untuk memastikan tidak ada overflow atau elemen yang patah.
  - [x] Jalankan `npm run build` untuk memverifikasi seluruh komponen terkompilasi bersih tanpa error (10.04s).

---

## 5. Analisis Risiko & Mitigasi

| Potensi Risiko | Tingkat Risiko | Mitigasi |
|---|---|---|
| Query agregasi laba hari ini membebani database | Sangat Rendah | Query dibatasi hanya pada transaksi hari ini (`whereBetween(todayStart, todayEnd)`) dan menggunakan relasi terindeks (`transaksi_id`, `created_at`). |
| Data produk terlaris kosong jika belum ada transaksi di awal hari | Rendah | Sediakan tampilan *empty state* yang elegan (*"Belum ada penjualan hari ini"*) dengan ilustrasi mini yang rapi. |
| Layar beresolusi kecil (HP / Tablet) menjadi terlalu panjang | Rendah | Gunakan grid bertingkat yang runtut dan ukuran padding proporsional (`p-3.5` s.d `p-4.5`) sehingga alur membaca data tetap intuitif. |

---

## 6. Status Rencana
- **Status:** Selesai Diimplementasikan (All Phases 1 - 4 Completed & Verified)
