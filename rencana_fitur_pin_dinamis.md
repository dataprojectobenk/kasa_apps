# RENCANA DAN REKOMENDASI IMPLEMENTASI
## Fitur Pengaturan PIN Otorisasi Dinamis (Tanpa Hardcode)
**Aplikasi:** POS Kantin Pesantren (`kasa_apps`)  
**Dokumen Perencanaan Teknis Berdasarkan Permintaan Pengguna**  
**Tanggal:** 26 Oktober 2026  
**Status:** Menunggu Persetujuan Pengguna *(Tidak ada file kode yang diubah)*  

---

## 1. Latar Belakang & Identifikasi Masalah Saat Ini

Saat ini, PIN otorisasi (digunakan untuk otorisasi Tarik Tunai Kebutuhan Mendesak) masih bersifat **semi-hardcode**:
* Disimpan di file `.env` sebagai `PIN_INSIDENTAL=123456`.
* Dibaca di controller dengan kode:  
  `$pinRahasia = env('PIN_INSIDENTAL', '123456');`
* **Kelemahan Sistem Saat Ini:**
  1. Admin/Pengurus pesantren tidak bisa mengganti PIN langsung dari antarmuka Web (UI).
  2. Untuk mengganti PIN, staf IT harus mengakses server (SSH), mengedit file `.env`, lalu menjalankan `php artisan config:clear`.
  3. Tidak ada riwayat pencatatan (audit log) kapan PIN terakhir diganti dan oleh siapa.

---

## 2. Rekomendasi Solusi: Tabel `pengaturans` (Key-Value Dynamic Settings)

Kami merekomendasikan pembuatan tabel konfigurasi dinamis `pengaturans` di database dengan arsitektur **Key-Value Terenkripsi/Hashed**.

### Mengapa Pendekatan Ini Terbaik?
1. **Dapat Dikelola Langsung dari UI:** Admin/Manager cukup masuk ke menu Pengaturan di web untuk mengganti PIN dalam hitungan detik.
2. **Keamanan Standar Industri (Hashed):** Nilai PIN disimpan menggunakan algoritma Bcrypt (`Hash::make()`) sehingga jika database diekspor atau bocor, PIN tidak dapat dibaca oleh pihak yang tidak berhak.
3. **Perlindungan Otentikasi Ganda:** Untuk mengganti PIN, Admin wajib memasukkan **Password Akun Login Admin saat ini** guna mencegah orang lain mengubah PIN saat komputer kasir ditinggal terbuka.
4. **Performa Cepat (High Performance with Cache):** PIN disimpan di memory cache Laravel (`Cache::rememberForever()`). Saat transaksi divalidasi, sistem tidak membebani database. Cache otomatis diperbarui begitu Admin menyimpan PIN baru.
5. **Fallback Aman (Backward Compatible):** Jika tabel database baru dibuat dan belum diatur, sistem otomatis menggunakan default dari `.env` (`PIN_INSIDENTAL`), sehingga sistem tidak akan pernah error/macet.
6. **Ekstensibel:** Ke depannya tabel `pengaturans` ini bisa dipakai untuk konfigurasi dinamis lain (misal: nama pesantren pada struk, nomor telepon bantuan, dll.).

---

## 3. Rincian Rencana Implementasi Bertahap

### Tahap 1: Struktur Database (Migration & Model)
1. **Migration Baru:** `database/migrations/2026_10_26_000004_create_pengaturans_table.php`
   - Kolom:
     - `id` (Primary Key)
     - `kunci` (VARCHAR 50, Unique, Index) -> contoh: `'pin_otorisasi'`
     - `nilai` (TEXT) -> Hashed value dari PIN
     - `deskripsi` (VARCHAR 255) -> Keterangan fungsi pengaturan
     - `updated_by` (Foreign Key ke `users.id`, Nullable) -> Mencatat admin yang mengubah
     - `timestamps` (`created_at`, `updated_at`)
2. **Model Eloquent:** `app/Models/Pengaturan.php`
   - Method pembantu statis:
     - `Pengaturan::getPinOtorisasi(): string` (Mengambil PIN ber-cache dengan fallback aman)
     - `Pengaturan::verifyPin(string $inputPin): bool` (Mengecek kecocokan PIN input dengan hash)
     - `Pengaturan::setPinOtorisasi(string $newPin, int $userId): void` (Menyimpan hash baru dan mengosongkan cache)

---

### Tahap 2: Backend API & Controller
1. **Controller Baru / Penambahan:** `app/Http/Controllers/PengaturanController.php`
   - **Endpoint 1: `GET /api/v1/admin/pengaturan/pin-info`** (Khusus role Manager `'m'`)
     - Mengembalikan metadata: Kapan PIN terakhir diubah dan nama admin yang mengubah (tanpa membocorkan nilai PIN).
   - **Endpoint 2: `POST /api/v1/admin/pengaturan/pin-otorisasi`** (Khusus role Manager `'m'`)
     - Validasi:
       - `password_admin`: Wajib diisi & diverifikasi terhadap `Hash::check($password, Auth::user()->password)`.
       - `pin_baru`: Wajib 6 digit angka (`numeric|digits:6`).
       - `konfirmasi_pin`: Wajib sama dengan `pin_baru` (`same:pin_baru`).
     - Menyimpan PIN baru dan me-refresh cache.
2. **Pembaruan Controller yang Menggunakan PIN:**
   - [`TarikSaldoController.php`](file:///d:/Project/mafatih/kasa_apps/app/Http/Controllers/TarikSaldoController.php):
     - Ganti validasi `$request->pin_otorisasi !== $pinRahasia` menjadi:
       ```php
       if (!Pengaturan::verifyPin($request->pin_otorisasi)) {
           return response()->json(['status' => false, 'pesan' => 'PIN Otorisasi salah! Penarikan saldo ditolak.'], 403);
       }
       ```
   - [`app/Http/Controllers/BWA/PosApiController.php`](file:///d:/Project/mafatih/kasa_apps/app/Http/Controllers/BWA/PosApiController.php):
     - Gunakan `Pengaturan::verifyPin(...)` yang sama sehingga PIN BWA otomatis sinkron dengan PIN Web POS secara real-time.

---

### Tahap 3: Frontend (React SPA)
1. **Halaman / Komponen Pengaturan PIN:**
   - Dibuat halaman atau tab: `resources/js/pages/PengaturanSistem.jsx` (atau modal terpadu di halaman Profil/Manajemen User).
   - Tampilan form bersih dan mudah dipahami:
     - 🔒 **Password Login Anda Saat Ini** (keamanan ganda)
     - 🔢 **PIN Otorisasi Baru** (input 6 digit angka dengan tombol intip/toggle password)
     - 🔁 **Ulangi PIN Baru**
     - ℹ️ *Informasi Terakhir Diubah:* Menampilkan tanggal & jam terakhir diubah serta nama admin yang mengubah.
2. **Navigasi di Sidebar ([`Layout.jsx`](file:///d:/Project/mafatih/kasa_apps/resources/js/components/Layout.jsx)):**
   - Menambahkan menu **"Pengaturan PIN"** di bawah grup kategori **"Pengaturan & Sistem"** (hanya terlihat untuk akun Manager `'m'`).
3. **Pendaftaran Rute di [`Main.jsx`](file:///d:/Project/mafatih/kasa_apps/resources/js/Main.jsx):**
   - Menambahkan route `<Route path="/pengaturan-pin" element={<PengaturanPin />} />` dengan proteksi role `['m']`.

---

### Tahap 4: Pengujian & Verifikasi (Automated Tests)
1. **Buat Test Suite Baru:** `tests/Feature/PengaturanPinTest.php`
   - Test 1: Admin role `'m'` berhasil mengubah PIN dengan password valid.
   - Test 2: Gagal ubah PIN jika password akun admin salah (HTTP 403 / 422).
   - Test 3: Gagal ubah PIN jika format PIN bukan 6 digit angka.
   - Test 4: Kasir role `'k'` dilarang mengakses endpoint pengaturan PIN (HTTP 403 Forbidden).
   - Test 5: Transaksi Tarik Tunai berhasil menggunakan PIN baru yang telah diubah admin.
   - Test 6: Transaksi Tarik Tunai ditolak jika menggunakan PIN lama yang sudah kedaluwarsa.
2. **Verifikasi Keseluruhan:**
   - Menjalankan seluruh test suite PHPUnit untuk memastikan 41 test yang sudah ada tetap lolos tanpa regresi.
   - Kompilasi build frontend Vite.

---

## 4. Persetujuan untuk Mulai Eksekusi

> 🔒 **Status Kunci Saat Ini:** Sesuai instruksi Anda, **belum ada file kode program apa pun yang diubah**.

Mohon tinjau daftar rencana di atas. Jika Anda setuju dengan pendekatan tabel `pengaturans` ber-hash dan alur ini:
* Silakan berikan konfirmasi (ketik **"Setuju"** atau **"Lanjutkan"**) agar kami mulai mengeksekusinya secara bertahap.

