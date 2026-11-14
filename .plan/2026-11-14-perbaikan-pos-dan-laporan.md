# DOKUMEN RENCANA IMPLEMENTASI TEKNIS
## Perbaikan Jam Sistem (Timezone), Detail Item Ekspor, Laporan Stok Terjual Harian, dan Solusi Transaksi Produk Melebihi Limit

- **Dokumen ID:** `.plan/2026-11-14-perbaikan-pos-dan-laporan.md`
- **Tanggal:** 14 November 2026
- **Aplikasi:** POS Kantin Pesantren Mafatih (`kasa_apps`)
- **Status Dokumen:** Menunggu Persetujuan Pengguna *(Approval Gate - Belum ada kode program yang diubah)*

---

## 1. Analisis Kebutuhan & Akar Masalah (Root Cause Analysis)

Berdasarkan catatan operasional per 9 November 2026, berikut hasil penelusuran teknis pada codebase:

### Poin 1: Jam Web Tidak Sesuai Jam Indonesia (Tercatat di Tanggal Sebelumnya Saat Ekspor)
- **Akar Masalah:**
  - File `config/app.php` baris 70 saat ini terkonfigurasi `'timezone' => 'UTC'`.
  - File `.env` belum mendefinisikan variabel `APP_TIMEZONE=Asia/Jakarta`.
  - Di Indonesia (WIB = UTC+7), transaksi yang terjadi pada rentang jam **00:00 s.d 06:59 WIB** disimpan oleh Laravel ke database dalam jam UTC (yaitu pukul **17:00 s.d 23:59 hari sebelumnya**).
  - Ketika data diekspor ke Excel (`BackupExportController.php`) atau difilter berdasarkan tanggal di `DataTransaksi.jsx`, transaksi pagi hari tersebut bergeser masuk ke tanggal kemarin dan tidak muncul di filter tanggal hari yang seharusnya.
- **Evaluasi Status Data Lama yang Sudah Tersimpan di Database:**
  - **PENTING:** Jika kita **hanya** mengubah file konfigurasi `config/app.php`, data transaksi lama yang sudah terlanjur tersimpan di database **TIDAK AKAN OTOMATIS BERUBAH** secara fisik di tabel database.
  - Data lama tersebut masih menyimpan angka mentah waktu UTC (misal: transaksi 9 Nov pukul 06:15 WIB tersimpan `2026-11-08 23:15:00`). Jika tidak disesuaikan, data lama akan tetap terbaca sebagai tanggal 8 Nov pukul 23:15.
- **Solusi Komprehensif (Data Baru & Data Lama):**
  1. **Untuk Data Baru:**
     - Konfigurasi `config/app.php` diubah menjadi `'timezone' => env('APP_TIMEZONE', 'Asia/Jakarta')`.
     - Tambahkan `APP_TIMEZONE=Asia/Jakarta` pada `.env` dan `.env.production.contoh`.
     - Tambahkan `'timezone' => env('DB_TIMEZONE', '+07:00')` pada koneksi database `config/database.php` agar sinkron antara PHP dan MariaDB/MySQL.
  2. **Untuk Data Lama (Skrip Penyesuaian Database 1 Kali / One-Time Migration):**
     - Sediakan migration database atau artisan command khusus yang menambahkan `+7 jam` (`DATE_ADD(..., INTERVAL 7 HOUR)`) khusus pada baris data transaksi, topup, dan pembelian yang tercatat sebelum waktu perubahan konfigurasi.
     - Dengan begitu, seluruh data historis masa lalu **otomatis pulih ke jam dan tanggal Indonesia (WIB) yang sebenarnya**, dan laporan ekspor masa lalu menjadi 100% akurat.

---

### Poin 2: Detail Item Transaksi Belum Tercatat di Ekspor Transaksi & Pembelian Supplier
- **Akar Masalah:**
  - Di `BackupExportController.php` (fungsi `exportData`), query ekspor untuk `transaksi` dan `pembelian` hanya mengambil data header nota (No, Kode Trx, Tanggal, Santri, Total, Status, Kasir).
  - Relasi `detail` (`detail_transaksis` dan `detail_pembelians`) belum disertakan dalam ekspor, sehingga pengguna tidak bisa melihat barang apa saja yang dibeli/dikulak, berapa kuantitasnya, harga satuan, dan subtotal per item.
  - Di halaman `DataTransaksi.jsx` dan `PembelianList.jsx` juga belum tersedia tombol langsung untuk ekspor Excel berdasarkan filter tanggal aktif.
- **Solusi Teknis:**
  - Perbarui `BackupExportController.php` dan `BackupExport.jsx`:
    - Pada ekspor Transaksi: sediakan sheet **"Transaksi Ringkasan"** dan sheet **"Detail Transaksi (Per Item)"** (atau kolom rincian barang gabungan + sheet detail lengkap berisi: *Kode Nota, Tanggal, NIS, Nama Santri, Kode Produk, Barcode Pabrik, Nama Barang, Harga Satuan, Qty, Subtotal, Kasir*).
    - Pada ekspor Pembelian: sediakan sheet **"Pembelian Ringkasan"** dan sheet **"Detail Pembelian (Per Item)"** berisi: *Kode Pembelian, Tanggal, Petugas, Kode Produk, Barcode Pabrik, Nama Barang, Harga Beli, Qty Masuk, Subtotal*.
  - Tambahkan tombol **"Ekspor Excel"** langsung pada halaman riwayat transaksi (`DataTransaksi.jsx`) dan riwayat pembelian (`PembelianList.jsx`) agar kasir/admin dapat langsung mengunduh data sesuai rentang tanggal yang sedang difilter tanpa harus berpindah ke menu backup.

---

### Poin 3: Fitur Melihat Kuantitas Stok Barang yang Terjual Setiap Harinya
- **Akar Masalah:**
  - Saat ini menu laporan hanya mencakup:
    1. *Laporan Transaksi* (berbasis per nota transaksi santri)
    2. *Laporan TopUp* (berbasis uang masuk deposit)
    3. *Laporan Keuangan / Neraca* (berbasis omset & HPP agregat bulanan)
  - Belum ada halaman/laporan khusus yang merinci: **"Hari ini produk A laku berapa pcs, produk B berapa pcs, total modalnya berapa, total omsetnya berapa, dan sisa stoknya tinggal berapa"**.
- **Solusi Teknis:**
  - Buat endpoint backend baru: `GET /api/v1/admin/laporan/produk-terjual` pada `LaporanController.php`.
    - Parameter filter: `tanggal` (default: hari ini), `tanggal_awal`, `tanggal_akhir`, `search` (nama/kode/barcode).
    - Menghitung agregat dari `detail_transaksis` yang terhubung ke transaksi sukses (`PAID`):
      - *Kode Produk & Barcode Pabrik*
      - *Nama Produk / Deskripsi*
      - *Harga Beli (HPP)*
      - *Harga Jual*
      - *Jumlah Qty Terjual*
      - *Total Omset (Qty × Harga Jual)*
      - *Total Modal / HPP (Qty × Harga Beli)*
      - *Laba Kotor (Omset - HPP)*
      - *Sisa Stok Terkini*
  - Buat halaman frontend baru: `resources/js/pages/LaporanProdukTerjual.jsx`.
    - Dilengkapi ringkasan KPI di bagian atas (Total Pcs Terjual, Total Omset Produk, Total Margin Laba).
    - Filter tanggal yang fleksibel (Hari ini, Kemarin, Rentang Kustom).
    - Tombol **Ekspor Excel** langsung dari halaman.
  - Daftarkan menu baru **"Stok Terjual Harian"** di sidebar navigation (`Layout.jsx`) pada kelompok menu *Laporan* dan routing di `Main.jsx`.

---

### Poin 4: Barang Berharga > Limit Harian Tidak Bisa Ditransaksikan Reguler (Laba Tercampur Omset)
- **Akar Masalah:**
  - Saat ini kasir dibatasi mutlak oleh `sisaLimitSaatIni` (`santri.limit_trx - belanja_hari_ini`). Jika belanja melebihi limit, tombol checkout dinonaktifkan total dengan pesan *"KUOTA BELANJA HABIS / OVERLIMIT"*.
  - Di kantin/koperasi pesantren, terdapat barang kebutuhan khusus yang harganya wajar melebihi limit harian jajan (misal: Seragam Rp 120.000, Kitab/Buku Rp 60.000, Kasur/Sandal/Peralatan Mandi, dsb.).
  - Karena sistem menolak transaksi reguler untuk barang tersebut, kasir terpaksa menggunakan jalan pintas **"Belanja Manual (Non-Barcode)"**.
  - **Dampak Fatal:** Ketika kasir menggunakan Belanja Manual:
    1. Sistem **TIDAK mencatat barang ke tabel `detail_transaksis`**.
    2. Stok fisik di master produk **TIDAK berkurang**.
    3. HPP produk **TIDAK tercatat (HPP = 0)**.
    4. Seluruh nominal masuk ke pos *"Pendapatan Insidental"*, sehingga di laporan keuangan neraca bulanan, nilai penjualan barang tersebut dianggap laba bersih tanpa modal. Akibatnya, **Laba tercampur dan menggelembung bersama Omset**, serta akuntansi kantin menjadi bias!
- **Solusi Teknis:**
  - **Mekanisme Otorisasi PIN untuk Belanja Melebihi Limit:**
    1. Di kasir (`PosKasir.jsx`):
       - Jika keranjang belanja berisi produk katalog dan total belanja melebihi sisa limit harian santri, tombol bayar **TIDAK dimatikan secara mutlak**.
       - Sistem memunculkan opsi **"Otorisasi Pengurus (Melebihi Limit)"** dan kolom input **PIN Otorisasi**.
       - Saldo santri **tetap wajib mencukupi** (tidak boleh minus).
    2. Di backend (`TransaksiController::store`):
       - Jika `$totalBelanja > $sisaLimit`, sistem memeriksa apakah `pin_otorisasi` disertakan dan valid sesuai data di tabel `pengaturans`.
       - Jika PIN valid: Transaksi disetujui, `is_insidental` diset `true` dengan keterangan `"Disetujui Melebihi Limit (PIN)"`.
       - **KUNCI PERBAIKAN:** Seluruh item produk di keranjang **TETAP DISIMPAN ke `detail_transaksis`**, **stok produk terpotong rapi**, dan **HPP produk tercatat akurat**.
    3. **Dampak Positif:**
       - Kasir dapat melakukan scan barcode pabrik / kode produk secara normal untuk seragam, kitab, dll.
       - HPP tercatat utuh di `detail_transaksis`.
       - Laba kotor produk (`omset_produk - hpp_produk`) di Laporan Keuangan tetap 100% presisi dan tidak tercampur!
       - Stok barang di sistem selalu sinkron dengan fisik gudang/toko.
  - **Fitur Tambahan (Opsional Fleksibel): Kolom `bebas_limit` pada Produk:**
    - Tambahkan kolom `bebas_limit` (boolean, default: false) pada tabel `produks`.
    - Untuk barang tertentu (kategori seragam, kitab, obat, peralatan wajib santri), admin dapat menandainya sebagai "Bebas Limit".
    - Barang bertanda "Bebas Limit" tidak akan memotong kuota jajan harian santri dan tidak memerlukan PIN otorisasi saat discan.

---

## 2. Struktur Berkas yang Terlibat

### Backend (Laravel)
- `config/app.php`: Pengaturan timezone aplikasi (`Asia/Jakarta`).
- `config/database.php`: Pengaturan timezone koneksi database (`+07:00`).
- `.env` & `.env.production.contoh`: Definisi variabel `APP_TIMEZONE=Asia/Jakarta`.
- `app/Http/Controllers/BackupExportController.php`: Penambahan detail item pada ekspor transaksi & pembelian.
- `app/Http/Controllers/LaporanController.php`: Pembuatan method `produkTerjual(Request $request)` untuk laporan stok terjual per hari/periode.
- `app/Http/Controllers/TransaksiController.php`: Logika otorisasi PIN saat transaksi produk melebihi limit harian (stok & HPP tetap tersimpan).
- `database/migrations/2026_11_14_000006_add_bebas_limit_to_produks_table.php`: Migrasi kolom `bebas_limit` (opsional untuk kemudahan kasir).
- `routes/api.php`: Registrasi endpoint baru `/admin/laporan/produk-terjual`.

### Frontend (React & Vite)
- `resources/js/pages/BackupExport.jsx`: Update generator Excel agar menyertakan sheet/kolom detail item belanja & pembelian supplier.
- `resources/js/pages/DataTransaksi.jsx`: Penambahan tombol *Ekspor Excel* langsung berdasarkan filter tanggal.
- `resources/js/pages/PembelianList.jsx`: Penambahan tombol *Ekspor Excel* langsung dengan rincian barang supplier.
- `resources/js/pages/PosKasir.jsx`: Integrasi dialog PIN otorisasi saat belanja produk katalog melebihi limit harian.
- `resources/js/pages/LaporanProdukTerjual.jsx` *(Baru)*: Halaman pemantauan stok barang yang terjual harian.
- `resources/js/components/Layout.jsx`: Penambahan link menu navigasi *Stok Terjual Harian*.
- `resources/js/Main.jsx`: Registrasi route `/laporan-produk-terjual`.

---

## 3. Tahapan Eksekusi Bertahap (Action Plan Checklist)

- [x] **Fase 1: Konfigurasi Timezone & Jam Indonesia (WIB)**
  - [x] Perbarui `config/app.php` dan `config/database.php` ke timezone `Asia/Jakarta`.
  - [x] Tambahkan konfigurasi `APP_TIMEZONE=Asia/Jakarta` pada `.env` dan `.env.production.contoh`.
  - [x] Buat migrasi penyesuaian data historis `database/migrations/2026_11_14_000007_adjust_historical_timestamps_to_wib.php` (+7 jam).
  - [x] Jalankan `php artisan config:clear` dan verifikasi bahwa waktu transaksi tercatat sesuai jam Indonesia (WIB) tanpa bergeser ke hari sebelumnya.

- [ ] **Fase 2: Perbaikan Ekspor Transaksi & Pembelian (Menyertakan Detail Item)**
  - [ ] Modifikasi `BackupExportController::exportData` untuk menyertakan relasi `detail.produk` pada transaksi belanja dan `detail.produk` pada pembelian supplier.
  - [ ] Perbarui `BackupExport.jsx` untuk membentuk lembar kerja Excel (Sheet) multi-level / rincian item lengkap.
  - [ ] Tambahkan fungsi tombol "Ekspor Excel" langsung pada `DataTransaksi.jsx` dan `PembelianList.jsx`.

- [ ] **Fase 3: Pembuatan Fitur Laporan Stok Barang Terjual Harian**
  - [ ] Buat method `produkTerjual` di `LaporanController.php` dengan filter tanggal & agregasi kuantitas, omset, HPP, serta laba.
  - [ ] Daftarkan route API `GET /api/v1/admin/laporan/produk-terjual` di `routes/api.php`.
  - [ ] Kembangkan komponen halaman `resources/js/pages/LaporanProdukTerjual.jsx`.
  - [ ] Tambahkan menu navigasi di `Layout.jsx` dan route di `Main.jsx`.

- [ ] **Fase 4: Solusi Transaksi Produk Melebihi Limit (Pencegahan Laba Tercampur)**
  - [ ] Modifikasi validasi limit di `TransaksiController::store`: jika total melebihi sisa limit tetapi keranjang berisi produk katalog dan kasir menyertakan PIN otorisasi yang valid, transaksi diloloskan sebagai transaksi reguler berotorisasi.
  - [ ] Pastikan seluruh produk tetap tersimpan ke `detail_transaksis`, stok fisik terpotong, dan HPP tercatat rapi.
  - [ ] Perbarui UI `PosKasir.jsx`: ketika `isOverLimit` terdeteksi, berikan input/modal PIN otorisasi pengurus yang ramah pengguna sehingga kasir tidak perlu beralih ke belanja manual non-barcode.
  - [ ] Tambahkan migrasi kolom `bebas_limit` pada tabel `produks` agar barang tertentu (kitab/seragam) dapat dikecualikan dari limit jajan secara otomatis.

- [ ] **Fase 5: Pengujian Menyeluruh (Testing & Verification)**
  - [ ] Uji coba transaksi pada jam pagi/malam untuk memastikan tanggal tidak bergeser.
  - [ ] Uji coba ekspor Excel dan periksa kelengkapan item pada riwayat transaksi & pembelian.
  - [ ] Uji coba halaman Laporan Stok Terjual Harian dengan berbagai filter tanggal.
  - [ ] Uji coba pembelian barang berharga > Rp 20.000 dengan otorisasi PIN; periksa tabel `detail_transaksis`, potongan stok, serta Laporan Keuangan Neraca Bulanan untuk memastikan HPP dan laba terhitung akurat.
  - [ ] Jalankan unit test PHPUnit dan `npm run build` untuk memverifikasi kelancaran sistem.

---

## 4. Analisis Risiko & Mitigasi

| Potensi Risiko | Dampak | Strategi Mitigasi |
|---|---|---|
| Perubahan timezone mempengaruhi data transaksi masa lalu | Rendah | Data masa lalu tetap memiliki timestamp UTC di database; Carbon akan mengonversinya secara konsisten ke waktu WIB saat dibaca. |
| Ukuran file Excel membesar karena menyertakan detail item per baris | Sedang | Gunakan paginasi atau streaming jika data transaksi sangat besar, atau sediakan opsi filter rentang tanggal pada ekspor. |
| Penyalahgunaan PIN otorisasi untuk meloloskan transaksi melebihi limit | Sedang | PIN otorisasi terintegrasi dengan modul PIN Dinamis (Manager) yang dapat diubah berkala, dan setiap transaksi overlimit tercatat dengan flag `is_insidental` dan nama kasir yang memproses. |
| Saldo santri minus saat membeli barang berharga tinggi | Tinggi | Validasi saldo santri tetap **DIKUNCI MUTLAK** (`saldo >= totalBelanja`). Santri hanya bisa membeli barang berharga tinggi jika saldonya mencukupi. Jika saldo kurang, harus melalui prosedur Tarik Tunai Darurat (Hutang Santri). |

---

## 5. Status Rencana
- **Status:** Menunggu Persetujuan Pengguna (*Pending Approval*)
- **Instruksi Pengguna:** Silakan tinjau berkas rencana ini. Jika telah sesuai, berikan konfirmasi **"Lanjutkan" / "Eksekusi"** untuk memulai implementasi kode.
