# DOKUMEN RENCANA IMPLEMENTASI TEKNIS
## Fitur Melihat Detail Pembelian (Restock Barang dari Supplier)

- **Dokumen ID:** `.plan/2026-11-17-fitur-detail-pembelian-restock.md`
- **Tanggal:** 17 November 2026
- **Aplikasi:** POS Kantin Pesantren Mafatih (`kasa_apps`)
- **Status Dokumen:** Selesai Diimplementasikan *(Fase 1 s.d Fase 4 Terverifikasi Penuh)*

---

## 1. Analisis Kebutuhan & Akar Masalah (Root Cause Analysis)

### Kebutuhan Bisnis & Operasional
1. **Transparansi Stok Masuk (Restock):**
   - Saat ini pengelola kantin dapat mencatat pembelian supplier via tombol *"Tambah Pembelian"* di halaman `PembelianList.jsx`.
   - Namun, pada tabel riwayat pembelian, kasir/admin hanya melihat kolom: **Tanggal, Kasir/Admin, Total Nominal, dan Status**.
   - Tidak ada tombol untuk **melihat barang apa saja yang dibeli**, berapa jumlah pcs/karton yang masuk, berapa harga modal beli per satuan barang, dan berapa subtotal per item.
   - Satu-satunya aksi yang ada saat ini hanya tombol *"Batalkan"* yang berisiko jika kasir hanya ingin memeriksa isi nota.

2. **Temuan Teknis Backend (`PembelianController.php`):**
   - Pada method `show(Pembelian $pembelian)` di `app/Http/Controllers/PembelianController.php`:
     ```php
     public function show(Pembelian $pembelian)
     {
         return response()->json([
             'success' => true,
             'message' => 'Detail pembelian.',
             'data' => $pembelian->load([
                 'pengguna:id,name',
                 'detail.produk:id,kode_produk,nama_produk'
             ])
         ]);
     }
     ```
   - **Bug Nama Kolom:** Di tabel `users`, kolom nama adalah `nama` (bukan `name`). Di tabel `produks`, kolom kode & nama adalah `kode` dan `deskripsi` (bukan `kode_produk` atau `nama_produk`). Jika dipanggil saat ini, data pengguna dan produk akan mengembalikan `null`.
   - **Bug Route Parameter Binding:** Rute di `routes/api.php` mendefinisikan `Route::get('/{id}', [PembelianController::class, 'show']);`. Parameter route adalah `{id}`, sehingga type-hint `Pembelian $pembelian` pada controller tidak melakukan route model binding otomatis. Perlu diseragamkan menerima `$id` atau model binding yang tepat.

---

## 2. Rancangan Solusi Teknis & Struktur Berkas

### A. Backend (Laravel API)
1. **File:** `app/Http/Controllers/PembelianController.php`
   - Perbaiki method `show($id)`:
     ```php
     public function show($id)
     {
         $pembelian = Pembelian::with([
             'pengguna:id,nama,username',
             'detail.produk:id,kode,barcode,deskripsi,harga_beli,harga_jual,stok'
         ])->findOrFail($id);

         return response()->json([
             'success' => true,
             'message' => 'Detail pembelian berhasil diambil.',
             'data' => $pembelian
         ]);
     }
     ```
   - Query memuat detail barang lengkap beserta relasi produk (kode, barcode pabrik, nama produk/deskripsi, harga beli, dan stok gudang terkini).

### B. Frontend (React & Tailwind CSS)
1. **Komponen Baru:** `resources/js/components/pembelian/ModalDetailPembelian.jsx`
   - Desain modal popup responsif dan elegan (mengikuti standar UX `ModalDetailTransaksi.jsx`).
   - **Header Modal:** Ikon clipboard / restock, judul *"Detail Pembelian (Restock Barang)"*, dan tombol tutup (ESC / silang).
   - **Kartu Informasi Transaksi:**
     - Nomor Nota / Kode Pembelian (`kode_trx`).
     - Tanggal & Waktu Transaksi (format tanggal Indonesia WIB).
     - Petugas Penerima / Admin yang mencatat restock (`pengguna.nama`).
     - Badge Status: *"Selesai"* (hijau) atau *"Dibatalkan"* (merah).
   - **Kartu Ringkasan Metrik (KPI Mini):**
     - Total Jenis Produk (SKU) yang direstock.
     - Total Kuantitas Barang Masuk (Pcs).
     - Total Nominal Tagihan / Biaya Pembelian (Rp).
   - **Tabel Rincian Barang Restock:**
     - No.
     - Kode & Barcode Kemasan Pabrik.
     - Nama Produk / Deskripsi Barang.
     - Harga Beli Satuan (Modal).
     - Jumlah Masuk (Qty Pcs).
     - Subtotal (Qty × Harga Beli).
   - **Footer Modal:**
     - Tombol Tutup.
     - Tombol Cetak Nota / Bukti Restock (`window.print`).

2. **Pembaruan Halaman:** `resources/js/pages/PembelianList.jsx`
   - Tambahkan kolom **Kode Pembelian** (`kode_trx`) di tabel agar admin mudah mengidentifikasi nomor transaksi.
   - Tambahkan tombol aksi **"Lihat Detail"** (ikon mata `FaEye`) berwarna biru/emerald di samping tombol *"Batalkan"*.
   - Integrasikan state `isModalDetailOpen` dan `selectedPembelianId` untuk memicu pembukaan `ModalDetailPembelian`.

---

## 3. Tahapan Eksekusi Bertahap (Action Plan Checklist)

- [x] **Fase 1: Perbaikan Backend Controller (`PembelianController::show`)**
  - [x] Perbaiki pemanggilan relasi di method `show($id)` dengan nama kolom yang valid (`nama`, `kode`, `barcode`, `deskripsi`).
  - [x] Pastikan endpoint `GET /api/v1/admin/pembelian/{id}` mengembalikan payload JSON yang lengkap dan valid.

- [x] **Fase 2: Pembuatan Komponen `ModalDetailPembelian.jsx`**
  - [x] Buat file baru `resources/js/components/pembelian/ModalDetailPembelian.jsx`.
  - [x] Lengkapi dengan loading spinner, fetch data via API, kartu informasi meta, ringkasan KPI (jenis produk & total pcs), serta tabel rincian per item barang.
  - [x] Tambahkan fitur cetak bukti restock barang.

- [x] **Fase 3: Integrasi Modal ke Halaman `PembelianList.jsx`**
  - [x] Import dan pasang komponen `ModalDetailPembelian` di `PembelianList.jsx`.
  - [x] Tambahkan kolom `Kode Pembelian` di thead/tbody tabel.
  - [x] Tambahkan tombol aksi *"Lihat Detail"* (`FaEye`) pada setiap baris data pembelian.

- [x] **Fase 4: Pengujian Menyeluruh & Build Verification**
  - [x] Uji coba klik tombol *"Lihat Detail"* pada data pembelian supplier yang ada.
  - [x] Periksa ketepatan penampilan data: kode transaksi, nama petugas, rincian barang, kuantitas pcs, harga satuan, dan total biaya.
  - [x] Jalankan `npm run build` untuk memverifikasi kompilasi frontend bersih tanpa error (100% lolos 8.96s).

---

## 4. Analisis Risiko & Mitigasi

| Potensi Risiko | Dampak | Strategi Mitigasi |
|---|---|---|
| Produk yang pernah dibeli sudah dihapus (soft-delete) oleh admin | Rendah | Model `DetailPembelian` relasi `produk()` telah menggunakan `->withTrashed()` sehingga nama dan detail barang lama tetap muncul sempurna di nota riwayat. |
| Kasir salah klik tombol "Batalkan" saat ingin melihat detail | Tinggi | Tombol *"Lihat Detail"* diletakkan sebagai aksi utama yang dominan (warna biru/emerald), sedangkan tombol *"Batalkan"* diposisikan sekunder dengan konfirmasi dialog ketat. |
| Data item pembelian berjumlah puluhan baris | Rendah | Modal dilengkapi container scrollable vertikal (`max-h-[90vh] overflow-y-auto`) dengan header tabel sticky agar tetap nyaman dibaca pada layar kecil maupun besar. |

---

## 5. Status Rencana
- **Status:** Selesai Diimplementasikan (All Phases 1 - 4 Completed & Verified)
