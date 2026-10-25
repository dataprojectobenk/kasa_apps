# RENCANA IMPLEMENTASI PENYEMPURNAAN SISTEM POS KANTIN
**Aplikasi: kasa_apps (Laravel 11 + React SPA)**  
**Berdasarkan Evaluasi 8 Poin Feedback Pengguna**

---

## 📌 Ringkasan Pemetaan Feedback ke Tahapan Implementasi

Untuk menjaga integritas data keuangan dan mempermudah evaluasi sebelum kode diubah, rencana kerja dibagi menjadi **4 Tahap Terstruktur**:

| Tahap | Fokus Utama | Feedback Terkait | Tingkat Urgensi |
|---|---|---|---|
| **Tahap A** | **Limit Belanja Dinamis & Real-Time di Kasir** | Poin 1 & Poin 2 | 🔴 Kritis Operasional |
| **Tahap B** | **Fitur Khusus Penarikan Saldo (Tarik Tunai) & Filter Keterangan** | Poin 4 & Poin 5 | 🟠 Integritas Keuangan & Laporan |
| **Tahap C** | **Rekonsiliasi Bank, Total Saldo Mengendap & Data Santri** | Poin 3 | 🟡 Akuntansi & Rekonsiliasi |
| **Tahap D** | **Proteksi Transaksi Kasir Anti-Gagal & Pusat Export/Backup Data** | Poin 6, Poin 7 & Poin 8 | 🔴 Keandalan Sistem & Data Safety |

---

## 🚀 TAHAP A: Limit Belanja Dinamis & Real-Time di Kasir
*Menjawab Feedback:*  
- **Poin 1:** *Yang terikat limit baru hanya input barang saja belum termasuk transaksi insidental.*  
- **Poin 2:** *Limit pun tidak bisa dinamis jika hari itu sudah ada transaksi tidak ketahuan, tidak berkurang limitnya.*

### 1. Temuan Masalah & Analisis Teknis (Root Cause)
1. **Bypass Validasi Keuangan pada Insidental:**  
   Pada `app/Http/Controllers/TransaksiController.php` (baris 111–128):
   ```php
   // 3. Validasi Keuangan Normal (Hanya jika BUKAN insidental)
   if (!$isInsidental) {
       if ($santri->saldo < $totalBelanja) { ... }
       $pemakaianHariIni = Transaksi::where('santri_id', $santri->id)
           ->whereDate('tanggal', Carbon::today())
           ->where('is_insidental', false)
           ->sum('total');
       if (($pemakaianHariIni + $totalBelanja) > $santri->limit_trx) { ... }
   }
   ```
   Kondisi `if (!$isInsidental)` menyebabkan setiap transaksi dengan toggle insidental aktif **mem-bypass validasi kecukupan saldo dan batas limit harian**. Akibatnya, santri dapat membelanjakan uang melebihi limit harian, bahkan saldo santri dapat menjadi minus jika nominal melebihi sisa saldo.
2. **Limit Statis pada Kasir:**  
   Pada `SantriController::search`, pencarian santri (baik lewat scan RFID maupun ketik NIS/nama) hanya mengembalikan atribut model `santri` standar. Atribut `santri.limit_trx` bernilai tetap (misal: Rp 20.000). Sistem tidak menghitung total transaksi yang sudah terjadi pada tanggal tersebut, sehingga kasir tidak dapat mengetahui sisa kuota jajan santri.

### 2. Solusi & Rencana Perubahan
1. **Backend (`TransaksiController.php` & `SantriController.php`):**
   - Hapus pengecualian validasi keuangan pada transaksi insidental: Transaksi insidental belanja kantin tetap wajib memeriksa saldo santri (`$santri->saldo >= $totalBelanja`) dan menghitung akumulasi belanja harian.
   - Pada `SantriController::search`, sertakan perhitungan dinamis berikut pada payload JSON:
     - `pemakaian_hari_ini`: Total nominal belanja santri hari ini (`Transaksi::where('santri_id', $id)->whereDate('tanggal', Carbon::today())->where('jenis_transaksi', 'BELANJA')->sum('total')`).
     - `sisa_limit_hari_ini`: `max(0, $santri->limit_trx - $pemakaian_hari_ini)`.
2. **Frontend (`PosKasir.jsx`):**
   - Tambahkan panel ringkasan limit dinamis pada data santri yang sedang aktif:
     - 💰 **Limit Harian:** Rp X
     - 📉 **Terpakai Hari Ini:** Rp Y
     - 🟢 **Sisa Kuota Hari Ini:** Rp Z (Warna hijau jika sisa > 50%, kuning jika <= 50%, merah jika Rp 0).
   - Validasi otomatis saat kasir menambahkan barang atau nominal insidental: Jika `totalBelanja > sisa_limit_hari_ini`, tampilkan badge peringatan langsung di kasir sebelum kasir menekan tombol bayar.
   - Setelah transaksi berhasil, update nilai `sisa_limit_hari_ini` secara lokal di state kasir tanpa perlu reload halaman.

### 3. File yang Akan Dimodifikasi
- `app/Http/Controllers/TransaksiController.php`
- `app/Http/Controllers/SantriController.php`
- `resources/js/pages/PosKasir.jsx`
- `tests/Feature/TransaksiLimitTest.php` (Unit/Feature test baru)

---

## 🏦 TAHAP B: Fitur Khusus Penarikan Saldo (Tarik Tunai) & Filter Keterangan
*Menjawab Feedback:*  
- **Poin 4:** *Tarik saldo masih dicampur ke transaksi insidental belum ada fitur khusus sehingga bisa ditelusuri langsung.*  
- **Poin 5:** *Di pencarian untuk tarik saldo bisa ditambah pencarian berdasarkan keterangan/catatan.*

### 1. Temuan Masalah & Analisis Teknis (Root Cause)
1. **Pencemaran Omset Kantin:**  
   Saat ini, penarikan saldo tunai oleh santri dilakukan menggunakan toggle "Transaksi Insidental" di kasir. Hal ini menyebabkan penarikan tunai tercatat di tabel `transaksis` sebagai pemasukan/omset ("Pendapatan Insidental" pada `LaporanNeracaBulanan.jsx`). Secara kaidah akuntansi, **penarikan saldo bukan merupakan omset/pendapatan kantin**, melainkan pengembalian dana titipan (liabilitas berkurang dan kas keluar). Akibatnya, laporan laba rugi dan omset kantin menjadi tidak akurat.
2. **Ketiadaan Struk Penarikan & Filter Pencarian:**  
   Struk kasir mencetak format pembelian barang, bukan tanda terima uang saku. Selain itu, pada pencarian riwayat transaksi di `DataTransaksi.jsx`, filter hanya mencari nama santri atau NIS, tanpa kolom pencarian untuk `keterangan_insidental` (misal: "uang saku pulang", "bayar kitab", dsb).

### 2. Solusi & Rencana Perubahan
1. **Struktur Data (`transaksis` atau Tabel Baru):**
   - Menambahkan kolom `jenis_transaksi` ENUM (`'BELANJA'`, `'TARIK_TUNAI'`) pada tabel `transaksis` (default: `'BELANJA'`).
   - Penarikan saldo (`TARIK_TUNAI`) tidak memotong limit harian santri (karena penarikan tunai biasanya untuk keperluan di luar jajan harian kantin, seperti izin pulang atau ongkos berobat).
   - Penarikan saldo dipisahkan secara tegas dari penghitungan omset penjualan produk pada laporan laba/rugi dan neraca bulanan.
2. **Backend API (`TarikSaldoController.php` / `SantriController.php`):**
   - Endpoint khusus: `POST /admin/santri/{id}/tarik-saldo` dengan parameter:
     - `nominal`: Nominal penarikan (minimal Rp 1.000, maksimal sisa saldo santri).
     - `keterangan`: Wajib diisi (alasan penarikan, misal: "Ongkos mudik liburan", "Uang saku luar pesantren").
     - `pin_otorisasi`: PIN verifikasi staf/kasir.
   - Endpoint laporan penarikan saldo: `GET /admin/laporan/tarik-saldo` dengan pagination dan filter:
     - Tanggal awal & akhir
     - Filter pencarian bebas yang mencakup **NIS, Nama Santri, dan Keterangan/Catatan Penarikan** (`keterangan LIKE %...%`).
3. **Frontend:**
   - **Menu / Tab Khusus Kasir:** "Tarik Tunai / Uang Saku" (terpisah dari kasir belanja makanan/minuman).
   - **Halaman Riwayat Penarikan Saldo:** Menampilkan daftar penarikan lengkap dengan filter pencarian catatan/keterangan.
   - **Struk Khusus Cetak:** "BUKTI PENARIKAN UANG SAKU SANTRI" berukuran struk thermal 58mm/80mm yang mencantumkan:
     - Nama Santri & NIS
     - Tanggal & Jam
     - Nominal Penarikan Tunai
     - Sisa Saldo Tersisa
     - Keperluan/Keterangan
     - Kolom Tanda Tangan Kasir & Santri Penerima

### 3. File yang Akan Dimodifikasi
- `database/migrations/2026_10_25_000003_add_jenis_transaksi_to_transaksis_table.php` (Migration baru)
- `app/Models/Transaksi.php`
- `app/Http/Controllers/TarikSaldoController.php` (Controller baru terisolasi)
- `app/Http/Controllers/LaporanController.php` (Pemisahan omset belanja vs arus kas keluar tarik tunai)
- `resources/js/pages/TarikSaldo.jsx` (Halaman transaksi tarik tunai baru)
- `resources/js/pages/LaporanTarikSaldo.jsx` (Laporan & pencarian catatan)
- `resources/js/pages/StrukTarikSaldo.jsx` (Template cetak struk tanda terima)
- `routes/api.php`

---

## 📊 TAHAP C: Rekonsiliasi Bank, Total Saldo Mengendap & Data Santri
*Menjawab Feedback:*  
- **Poin 3:** *Untuk rekonsiliasi bank kesulitan karena tidak ada total saldo seluruh santri, tidak bisa tampil semua santri di satu halaman, dan tidak ada fitur export.*

### 1. Temuan Masalah & Analisis Teknis (Root Cause)
1. **Hardcoded Pagination:**  
   Pada `SantriController::index`, query menggunakan `$user->paginate(10)`. Pengguna tidak dapat memilih untuk menampilkan 50, 100, atau seluruh 150 santri dalam satu halaman.
2. **Ketiadaan Total Saldo Mengendap:**  
   Pihak manajemen pesantren memegang satu rekening bank khusus penampung dana santri. Untuk mencocokkan apakah uang fisik di rekening bank sesuai dengan catatan aplikasi, pengurus memerlukan angka **Total Saldo Mengendap Seluruh Santri** (`SELECT SUM(saldo) FROM santris WHERE deleted_at IS NULL`). Angka agregat ini belum ditampilkan di aplikasi.
3. **Ketiadaan Fitur Export:**  
   Pada `DataSantri.jsx`, tombol Excel yang tersedia hanya untuk mengunduh template kosong import data baru, belum ada tombol untuk mengekspor data santri riil beserta saldo terkininya.

### 2. Solusi & Rencana Perubahan
1. **Backend (`SantriController.php` & `LaporanController.php`):**
   - Update `SantriController::index`:
     - Menerima parameter `per_page` (opsi: `10`, `25`, `50`, `100`, `'all'`).
     - Jika `per_page=all`, mengembalikan seluruh data santri aktif tanpa batasan halaman.
     - Menyertakan data ringkasan agregat dalam respons JSON:
       - `total_saldo_mengendap`: `Santri::sum('saldo')`
       - `total_santri_aktif`: `Santri::count()`
       - `rata_rata_saldo`: `Santri::avg('saldo')`
   - Buat endpoint laporan rekonsiliasi: `GET /admin/laporan/rekonsiliasi-bank` yang menghitung audit log:
     $$\text{Saldo Awal} + \text{Total Top Up} - \text{Total Belanja} - \text{Total Tarik Tunai} = \text{Saldo Akhir}$$
2. **Frontend (`DataSantri.jsx` & Halaman Rekonsiliasi):**
   - **Card Agregat di Atas Tabel:**
     - 💳 **Total Saldo Mengendap:** Rp XX.XXX.XXX (Dicocokkan dengan saldo rekening bank penampung).
     - 👥 **Total Santri:** 150 santri aktif.
   - **Kontrol Tampilan Baris:** Dropdown pilihan jumlah baris per halaman: `10 | 25 | 50 | 100 | Tampilkan Semua (150)`.
   - **Tombol Export Excel (.xlsx):**
     - Menggunakan library SheetJS (`xlsx`) yang sudah terpasang.
     - Menghasilkan file `Data_Santri_dan_Saldo_YYYY-MM-DD.xlsx` dengan kolom:
       - `No`, `NIS`, `Nama Santri`, `Tingkat/Kelas`, `Limit Harian`, `Saldo Terkini`, `Status`.
     - Baris terakhir Excel memuat rumus/total keseluruhan saldo untuk verifikasi bank.

### 3. File yang Akan Dimodifikasi
- `app/Http/Controllers/SantriController.php`
- `resources/js/pages/DataSantri.jsx`
- `resources/js/pages/LaporanRekonsiliasi.jsx` (Halaman laporan bantu rekonsiliasi)

---

## 🛡️ TAHAP D: Keandalan Transaksi Kasir & Pusat Export / Backup Data
*Menjawab Feedback:*  
- **Poin 6:** *Sempat server hang sehingga tidak bisa input.*  
- **Poin 7:** *Sempet transaksi terjadi tapi tidak masuk ke catatan transaksi dan saldo santri tidak berkurang.*  
- **Poin 8:** *Kebutuhan backup harusnya terakomodasi dengan export file dengan data lengkap.*

### 1. Temuan Masalah & Analisis Teknis (Root Cause)
1. **Server Hang (Poin 6):**  
   Telah diinvestigasi dan diatasi pada optimasi Tahap 1–3 sebelumnya:
   - Index database telah dibuat untuk mempercepat pencarian dan agregasi.
   - Query N+1 di dashboard dan laporan bulanan telah dihilangkan.
   - Rate limiting telah dipasang pada endpoint publik untuk mencegah request flooding.
   - Panduan konfigurasi Apache `mpm_prefork` dan SWAP telah disusun dalam file panduan Ubuntu.
2. **Transaksi Tidak Masuk & Saldo Tidak Berkurang (Poin 7):**  
   Pada `PosKasir.jsx`:
   - Saat kasir menekan tombol "Bayar" di jam istirahat yang padat, jika server mengalami keterlambatan atau koneksi terputus (HTTP timeout / 504 / 500), frontend saat ini hanya menampilkan notifikasi `toast.error()` kecil di sudut layar yang hilang dalam beberapa detik.
   - Kasir yang sedang terburu-buru melayani santri seringkali tidak menyadari toast error tersebut, menganggap transaksi berhasil, lalu langsung memberikan barang belanjaan ke santri.
   - Padahal di database, transaksi tersebut mengalami rollback sehingga **tidak tercatat di riwayat transaksi dan saldo santri tidak terpotong**.
3. **Kebutuhan Backup Data Lengkap (Poin 8):**  
   Belum ada antarmuka khusus bagi admin untuk mengunduh seluruh master data dan transaksi sebagai arsip cadangan (offline backup) dalam bentuk spreadsheet.

### 2. Solusi & Rencana Perubahan
1. **Proteksi & Feedback Kasir Anti-Gagal (`PosKasir.jsx`):**
   - **Modal Konfirmasi Status Transaksi (Menggantikan toast kecil):**
     - **Status Berhasil:** Modal layar penuh berwarna hijau dengan bunyi nada konfirmasi (`Audio Beep`), menampilkan nominal terpotong, sisa saldo, dan tombol cetak struk.
     - **Status Gagal:** Modal peringatan mencolok berlatar belakang merah tebal:
       > ⚠️ **TRANSAKSI GAGAL! SALDO BELUM TERPOTONG!**  
       > **JANGAN BERIKAN BARANG KEPADA SANTRI.**  
       > *Penyebab: [Koneksi Timeout / Saldo Tidak Cukup / Jaringan Terputus]*
     - Modal gagal ini **tidak akan hilang otomatis** sampai kasir menekan tombol "Saya Mengerti / Tutup", memastikan kasir tidak keliru menyerahkan barang.
   - **Idempotency Token / Double Click Lock:**
     - Tombol "Bayar" langsung terkunci (`disabled`) begitu ditekan dan menampilkan indikator loading berputar untuk mencegah request ganda.
     - Mengirimkan `idempotency_key` (UUID unik per checkout) dari frontend agar backend menolak duplikasi transaksi jika kasir menekan tombol berulang kali saat koneksi melambat.
2. **Pusat Backup & Export Data Mandiri (`BackupExport.jsx` & Backend API):**
   - Halaman khusus di dashboard Admin: **"Pusat Export Data & Backup"**.
   - Opsi pengunduhan 1-klik untuk seluruh data dalam format `.xlsx`:
     1. 📄 **Export Data Santri:** NIS, Nama, Kelas, Saldo, Limit.
     2. 📄 **Export Transaksi Belanja:** Tanggal, Jam, No Struk, NIS, Nama Santri, Rincian Barang, Total, Kasir.
     3. 📄 **Export Riwayat Top Up:** Tanggal, Jam, NIS, Nama Santri, Nominal Topup, Petugas.
     4. 📄 **Export Riwayat Tarik Tunai:** Tanggal, Jam, NIS, Nama, Nominal, Keterangan, Petugas.
     5. 📄 **Export Master Produk & Stok:** Kode, Barcode, Nama Produk, Kategori, Harga Beli, Harga Jual, Sisa Stok.
     6. 📦 **Export Backup Lengkap (All-in-One):** 1 file Excel berisi 5 sheet terpisah untuk seluruh data di atas yang dapat diarsipkan setiap minggu/bulan.

### 3. File yang Akan Dimodifikasi
- `resources/js/pages/PosKasir.jsx`
- `app/Http/Controllers/BackupExportController.php` (Controller baru)
- `resources/js/pages/BackupExport.jsx` (Halaman baru)
- `routes/api.php`
- `routes/web.php`

---

## 🗓️ Rencana Eksekusi Bertahap & Prosedur Verifikasi

| Urutan | Tahap | Estimasi Perubahan | Pengujian (Test Suite) |
|---|---|---|---|
| **Langkah 1** | **Tahap A: Limit Dinamis** | Backend `TransaksiController`, `SantriController`, Frontend `PosKasir.jsx` | Test pemotongan limit belanja harian, test penolakan transaksi jika melebihi kuota harian, verifikasi sisa limit real-time di UI. |
| **Langkah 2** | **Tahap B: Tarik Tunai** | Migration `jenis_transaksi`, `TarikSaldoController`, UI Tarik Saldo & Struk | Test tarik tunai saldo mencukupi vs tidak cukup, test saldo terpotong tanpa mengurangi limit belanja, test filter pencarian keterangan. |
| **Langkah 3** | **Tahap C: Rekonsiliasi & Data Santri** | Backend `SantriController`, UI `DataSantri.jsx` (Total Saldo, Show All, Export) | Test total aggregate saldo mengendap, test pagination all, test export file .xlsx data santri. |
| **Langkah 4** | **Tahap D: Keandalan & Pusat Export** | UI Modal Status Kasir, Idempotency check, Controller & UI Backup Export | Test penanganan timeout di kasir (modal peringatan merah), test pencegahan double-post, test unduh backup multi-sheet .xlsx. |

---

## 🔒 Jaminan Keamanan Sistem & Komitmen

1. **Zero Downtime & Database Safety:** Seluruh perubahan database menggunakan migrasi terstruktur tanpa menghapus atau merubah kolom data historis yang sudah ada.
2. **Tidak Mengubah Kode Sebelum Review:** Kode program baru akan ditulis setelah Anda menyetujui rencana implementasi ini.
3. **Automated Testing:** Setiap tahap akan dilengkapi unit/feature test otomatis menggunakan PHPUnit untuk menjamin tidak terjadi regresi fungsi yang sudah berjalan.

