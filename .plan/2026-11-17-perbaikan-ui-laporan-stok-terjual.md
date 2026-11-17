# DOKUMEN RENCANA IMPLEMENTASI TEKNIS
## Perbaikan Antarmuka (UI/UX) Laporan Stok Terjual agar Ramah Layar HD & Tidak Memenuhi Layar

- **Dokumen ID:** `.plan/2026-11-17-perbaikan-ui-laporan-stok-terjual.md`
- **Tanggal:** 17 November 2026
- **Aplikasi:** POS Kantin Pesantren Mafatih (`kasa_apps`)
- **Status Dokumen:** Selesai Diimplementasikan *(Fase 1 s.d Fase 4 Terverifikasi Penuh)*

---

## 1. Analisis Kebutuhan & Akar Masalah (Root Cause Analysis)

### Masalah Utama Pada Layar HD (1366×768 / 1280×720):
1. **Terlalu Memakan Ruang Vertikal (Pushing Content Below Fold):**
   - Saat ini halaman memiliki 3 blok besar terpisah sebelum pengguna bisa melihat tabel:
     - Header Card besar (padding `p-6`).
     - Filter Card besar (padding `p-4`) berisi baris tombol periode + baris input tanggal & pencarian.
     - 4 Kartu KPI besar (padding `p-5`) dengan font ekstra besar (`text-2xl font-black`) dan ikon raksasa.
   - Pada resolusi HD (1366×768) dengan tinggi layar efektif browser hanya ~600px, 3 blok di atas memakan lebih dari 450px. Akibatnya, tabel data terdorong jauh ke bawah dan pengguna harus banyak scroll ke bawah hanya untuk melihat 2-3 baris barang.

2. **Tabel Terlalu Melebar Secara Horisontal (10 Kolom Lebar):**
   - Tabel saat ini memiliki **10 kolom terpisah**:
     *No, Kode/Barcode, Nama Produk, Sisa Stok, Harga Beli, Harga Jual, Qty Terjual, Total Omset, Total HPP, Laba Kotor*.
   - Setiap kolom memiliki padding lebar (`px-4 py-3.5`).
   - Lebar total tabel melebihi 1400px, sedangkan sisa lebar konten pada layar HD setelah dikurangi sidebar (`w-64` / 256px) hanya sekitar **1050px**.
   - Hal ini memaksa pengguna melakukan scroll horizontal bolak-balik yang melelahkan hanya untuk membaca angka omset dan laba di ujung kanan.

---

## 2. Solusi Desain UI/UX Baru (Ergonomis, Bersih, dan Kompak)

### A. Penggabungan & Perampingan Header Toolbar (All-in-One Compact Bar)
- Menggabungkan Judul Halaman, Tombol Periode Cepat (*Hari Ini, Kemarin, 7 Hari, Bulan Ini*), Input Pencarian Cepat, dan Tombol Ekspor Excel dalam satu baris toolbar yang ramping dan elegan.
- Form filter rentang tanggal kustom dibuat menjadi *collapsible dropdown/popover* atau baris mikro yang hemat ruang sehingga tidak memakan tinggi layar saat tidak digunakan.

### B. Desain Kartu KPI yang Ramping (Compact Metric Strip)
- Ukuran padding kartu dikurangi dari `p-5` menjadi `p-3.5`.
- Tata letak metrik dibuat horizontal rapat dengan tipografi proporsional (`text-xl font-bold` dan ikon `text-lg` berlatar rounded-lg lembut).
- Tetap memuat 4 indikator vital: **Total Terjual (Pcs)**, **Omset Penjualan (Rp)**, **Modal / HPP (Rp)**, dan **Laba Kotor & Margin (%)**.
- Pada layar HD, 4 kartu ini muat sempurna dalam satu baris tanpa terpotong.

### C. Pengelompokan Cerdas Kolom Tabel (Grouping 10 Kolom Menjadi 6 Kolom Efisien)
Daripada memisahkan setiap angka ke kolom sendiri yang memicu scroll horizontal, data dikelompokkan secara logis dan natural:

| Kolom Baru | Konten yang Ditampilkan | Keuntungan UX |
|---|---|---|
| **1. Produk & Barcode** | Nama Produk (bold) + Sub-info: Kode & Barcode Pabrik (badge mono text-xs) | Menghemat 1 kolom penuh, nama barang tetap terbaca jelas |
| **2. Harga Satuan** | Harga Jual (bold text-slate-800) + Sub-info: Modal Beli (text-xs text-slate-400) | Kasir langsung tahu margin satuan di satu sel |
| **3. Stok Saat Ini** | Sisa Stok Etalase/Gudang (badge warna sesuai status: aman/kritis) | Terbaca instan |
| **4. Qty Terjual** | Badge Kuantitas Terjual Hijau Tegas (`XX pcs`) | Fokus utama pemantauan stok keluar |
| **5. Omset & HPP** | Total Omset (bold text-emerald-700) + Sub-info: HPP Modal (text-xs text-slate-400) | Perbandingan omset dan modal terlihat langsung |
| **6. Laba Kotor** | Nominal Laba Kotor (bold text-purple-700) + Badge Margin (`XX%`) | Evaluasi keuntungan jelas tanpa perlu scroll kanan |

- **Hasil:** Tabel menyusut dari **10 kolom menjadi 6 kolom**, muat 100% pada layar HD 1366×768 tanpa horizontal scrollbar!
- Tambahkan fitur:
  - **Sticky Header Tabel:** Header tabel tetap menempel di atas saat tabel di-scroll.
  - **Opsi Toggle Tampilan:** Tombol sakelar *"Tampilan Ramping (Default)"* vs *"Tampilan Penuh (10 Kolom)"* jika pengguna sewaktu-waktu membutuhkan tampilan kolom terpisah per angka.

---

## 3. Struktur Berkas yang Terlibat

### Frontend (React & Tailwind CSS)
- `resources/js/pages/LaporanProdukTerjual.jsx`:
  - Desain ulang layout container menjadi lebih kompak dan responsif terhadap layar HD (`max-w-7xl mx-auto` atau fluid compact).
  - Redesain KPI cards menjadi compact metrics.
  - Redesain tabel menjadi 6 grouped columns + sticky header.
  - Integrasi toggle view mode (*Compact* / *Detailed*).

---

## 4. Tahapan Eksekusi Bertahap (Action Plan Checklist)

- [x] **Fase 1: Redesain Header & Filter Toolbar**
  - [x] Rampingkan container header dan filter menjadi toolbar terpadu.
  - [x] Atur tombol quick range agar ringkas dan tidak memakan tinggi vertikal.

- [x] **Fase 2: Redesain KPI Cards Menjadi Compact Metric Strip**
  - [x] Perkecil padding dan typography KPI cards agar hemat ruang vertikal (~80px).
  - [x] Pastikan 4 kartu KPI muat sejajar pada layar HD 1366px.

- [x] **Fase 3: Optimasi Struktur Tabel (Smart Grouping & Sticky Header)**
  - [x] Terapkan pengelompokan cerdas menjadi 6 kolom efisien (Produk+Barcode, Harga Jual+Beli, Stok, Qty Terjual, Omset+HPP, Laba+Margin).
  - [x] Pasang sticky header tabel (`sticky top-0`) agar nyaman di-scroll vertikal.
  - [x] Sediakan toggle switch jika admin ingin melihat mode kolom terpisah (10 kolom).

- [x] **Fase 4: Pengujian Responsivitas & Build Verification**
  - [x] Uji tampilan pada viewport HD (1366×768 dan 1280×720) untuk memastikan tidak ada horizontal overflow yang canggung.
  - [x] Uji coba seluruh filter tanggal dan ekspor Excel tetap berfungsi 100%.
  - [x] Jalankan `npm run build` untuk memverifikasi kompilasi frontend bersih tanpa error (6.92s).

---

## 5. Analisis Risiko & Mitigasi

| Potensi Risiko | Dampak | Strategi Mitigasi |
|---|---|---|
| Pengguna tertentu terbiasa melihat kolom terpisah per angka | Rendah | Sediakan tombol sakelar *"Mode Ringkas / Mode Lengkap"* di pojok tabel, sehingga pengguna memiliki fleksibilitas penuh. |
| Nama produk sangat panjang | Rendah | Gunakan `line-clamp-1` atau `max-w-xs truncate` dengan tooltip hover teks lengkap agar layout tabel tetap kokoh dan rapi. |
| Fitur ekspor Excel terpengaruh | Tidak Ada | Ekspor Excel tetap mengekspor data kolom lengkap terpisah (11 kolom rincian) sehingga data laporan pembukuan di Excel tidak berkurang sedikitpun. |

---

## 6. Status Rencana
- **Status:** Selesai Diimplementasikan (All Phases 1 - 4 Completed & Verified)
