# DOKUMEN ANALISA SISTEM & SURAT PENAWARAN IMPLEMENTASI SISTEM KASA (KANTIN SANTRI APPS)

---

## BAGIAN I: LAPORAN ANALISA SISTEM (SYSTEM ANALYSIS REPORT)

### 1. Eksekutif Ringkasan (Executive Summary)
Aplikasi **KASA (Kantin Santri Apps / POS Mafatih)** merupakan platform digital terintegrasi yang dirancang khusus untuk memenuhi kebutuhan tata kelola transaksi keuangan nirsentuh (*cashless system*), pencatatan penjualan (*Point of Sale*), manajemen persediaan (*inventory*), serta pembatasan anggaran jajan harian santri di lingkungan institusi pendidikan berbasis asrama (Pondok Pesantren / Islamic Boarding School).

Sistem ini mentransformasi ekosistem kantin konvensional menjadi ekosistem digital modern yang akuntabel, meminimalisir kebocoran kas, mencegah kehilangan uang tunai santri, dan memberikan visibilitas penuh kepada pengelola pesantren atas perputaran arus kas (*cash flow*) dan keuntungan operasional (*margin/neraca*).

---

### 2. Arsitektur & Tumpukan Teknologi (Technology Stack)

```text
+---------------------------------------------------------------------------------+
|                                 SISI PENGGUNA                                   |
|  - Web Admin / Manager (React 19 SPA)                                           |
|  - Web POS Kasir Cepat (React 19 SPA)                                           |
|  - Portal Wali / Santri (Web Responsive)                                        |
|  - Hardware Pendukung: Barcode / RFID Scanner USB & Printer Thermal Struk       |
+---------------------------------------------------------------------------------+
                                      |
                                  (HTTPS)
                                      v
+---------------------------------------------------------------------------------+
|                         SERVER KLIEN (EXISTING SERVER)                          |
|                                                                                 |
|  [ Web Server Layer ]                                                           |
|  - Nginx / Apache Web Server (SSL Let's Encrypt / Reverse Proxy)                |
|  - Frontend Static Assets (Vite 8 Build)                                        |
|                                                                                 |
|  [ Application Engine Layer ]                                                   |
|  - Backend Engine: Laravel 11/13 + PHP 8.3                                      |
|  - Security & Autentikasi: Laravel Sanctum RBAC (Token Abilities: user, santri) |
|  - Scheduled Task / CLI Audit: VerifyLedgerCommand (audit:santri-ledger)        |
|                                                                                 |
|  [ Data Storage Layer ]                                                         |
|  - Database: MariaDB / MySQL 11.x (Database: kantin_mafatih)                    |
|  - Transaction Safety: ACID Compliance via DB::beginTransaction()               |
+---------------------------------------------------------------------------------+
                                      |
                                (REST API / Key)
                                      v
+---------------------------------------------------------------------------------+
|                              INTEGRASI EKSTERNAL                                |
|  - BWA Endpoint (Jembatan WhatsApp Gateway / Sistem Akademik Pesantren)        |
+---------------------------------------------------------------------------------+
```

#### Spesifikasi Teknologi:
* **Backend Engine:**
  * Framework: Laravel (v11/v13) berjalan di atas PHP 8.3+.
  * API Architecture: RESTful API terstruktur dengan prefiks rute `/api/v1` dan dukungan subpath fleksibel (misal: `/kantin`).
  * Autentikasi & Keamanan: Laravel Sanctum dengan otorisasi berbasis token abilities (`user` vs `santri`).
  * Database: MariaDB / MySQL Relational Database dengan dukungan *database transaction (ACID)* untuk menjamin keabsahan transaksi finansial.

* **Frontend Engine:**
  * Library: React 19 dengan React Router DOM v7 (Single Page Application - SPA).
  * Bundler & Tooling: Vite 8 dengan integrasi Laravel Vite Plugin.
  * UI Styling: Tailwind CSS v4 untuk antarmuka modern, cepat, dan responsif.
  * Komponen Pendukung: `react-barcode` (pencetakan barcode Code128 santri & produk), `react-apexcharts` & `chart.js` (visualisasi analitik), `xlsx` (ekspor-impor data Excel).

---

### 3. Dekomposisi Modul & Fitur Utama Aplikasi

| No | Modul | Deskripsi Fungsi & Nilai Bisnis |
|:--:|:---|:---|
| 1 | **Autentikasi & RBAC** | Pemisahan hak akses ketat antara Manager (`m`), Kasir (`k`), dan Santri/Wali. Dilengkapi fitur *reset password*, ganti password mandiri, dan penguncian rute (*Protected Routes*). |
| 2 | **Master Data Santri & Dompet Digital** | Pengelolaan data santri lengkap (NIS, Nama, Kelas/Tingkat, UID RFID, PIN Kasir). Menampung saldo dompet digital santri dan pembatasan limit belanja harian (*daily spending limit*) guna mencegah pemborosan. |
| 3 | **POS Kasir Cepat (Cashless)** | Antarmuka kasir berkecepatan tinggi dengan auto-fokus input untuk scanner barcode/RFID. Otomatisasi pemotongan saldo santri, pengurangan stok produk *real-time*, validasi limit belanja, dan pencetakan struk termal otomatis. |
| 4 | **Transaksi Insidental (Otorisasi Khusus)** | Fasilitas pemotongan saldo langsung untuk pembayaran tagihan bebas / kebutuhan mendesak (misal: kitab, seragam, kesehatan, iuran) tanpa harus memilih produk fisik, dilindungi dengan *PIN Otorisasi Khusus* pengelola. |
| 5 | **Top-Up Saldo & Manajemen Liabilitas** | Pencatatan uang kas masuk untuk pengisian saldo santri, histori mutasi top-up, pembatalan top-up (*void*), serta kalkulasi saldo mengendap yang menjadi liabilitas kantin kepada santri. |
| 6 | **Manajemen Produk & Restock (Kulakan)** | Manajemen katalog barang dagangan (SKU/Barcode, nama barang, harga beli/HPP, harga jual, stok fisik, margin keuntungan). Dilengkapi fitur pencatatan transaksi pembelian (*kulakan/restock*) dari suplier beserta pencetakan faktur barang masuk. |
| 7 | **Cetak Kartu Santri & Barcode Generator** | Fitur cetak kartu identitas santri massal siap potong (format kertas A4) lengkap dengan Barcode NIS Code128, serta cetak stiker label barcode untuk produk dagangan. |
| 8 | **Laporan Keuangan & Neraca Bulanan** | Dashboard analitik visual, laporan mutasi penjualan harian/bulanan, rincian HPP, omset kotor, laba bersih produk, arus kas top-up vs pengeluaran kulakan, dan ekspor data langsung ke file Microsoft Excel (`.xlsx`). |
| 9 | **Engine Audit Finansial Otomatis** | Modul internal CLI (`php artisan audit:santri-ledger`) yang memverifikasi kesesuaian matematis antara saldo berjalan santri dengan riwayat mutasi debit (belanja) dan kredit (top-up), memastikan tidak ada manipulasi atau selisih data. |
| 10 | **API Integrasi Eksternal (BWA Endpoint)** | Endpoint khusus terlindung API-Key untuk integrasi sistem pihak ketiga (seperti WhatsApp Gateway, bot informasi saldo santri ke wali santri, atau sistem akademik pesantren). |

---

### 4. Analisa Kelayakan, Keunggulan & Rekomendasi Peningkatan

#### A. Keunggulan Sistem (Strengths)
1. **Solutif & Tepat Sasaran:** Alur operasional telah disesuaikan dengan kultur pesantren (limit belanja santri, dompet digital internal santri tanpa butuh rekening bank, dan otorisasi insidental).
2. **Kompak & Ringan:** Arsitektur React + Laravel SPA menghasilkan respon kasir yang sangat cepat (sub-detik saat scan barcode/RFID).
3. **Integritas Finansial Terjamin:** Penggunaan *Database Transaction* (`DB::beginTransaction()` & `DB::commit()`) pada pemotongan saldo dan mutasi stok menjamin tidak terjadinya kerusakan data (*data corruption*) saat jaringan terputus.
4. **Alat Kontrol Keuangan Lengkap:** Telah memiliki fungsi audit saldo ledger untuk mendeteksi anomali selisih saldo secara dini.

#### B. Rekomendasi Peningkatan Sebelum Go-Live (Actionable Findings)
1. **Hardening Keamanan Server Production:**
   * Mengubah parameter konfigurasi `.env` production: pastikan `APP_DEBUG=false`.
   * Mengganti PIN Insidental default (`123456`) menjadi PIN dinamis berbasis akun manajer/supervisor.
   * Melakukan rotasi dan enkripsi kunci pengaman (`APP_KEY` dan `PUBLIC_API_KEY`).
2. **Konfigurasi Web Server & Routing:**
   * Server klien disarankan menggunakan subdomain khusus (misal: `kantin.pesantren.sch.id`) atau reverse-proxy Nginx untuk subpath `/kantin` agar tidak bertabrakan dengan aplikasi lain di server klien.
3. **Otomasi Backup Terjadwal (Disaster Recovery):**
   * Mengonfigurasi cron job harian pada server klien untuk menjalankan *automated database dump* dengan retensi 30 hari.
4. **Pencegahan Kehilangan Relasi Data (SoftDeletes):**
   * Menerapkan trait `SoftDeletes` pada model `Santri` dan `Produk` agar data historis transaksi keuangan tetap utuh meskipun data santri telah dinonaktifkan.

---
---

## BAGIAN II: SURAT PENAWARAN RESMI (OFFICIAL PROPOSAL & QUOTATION)

**Nomor:** 018/PNO-IT/KASA/X/2026  
**Lampiran:** 1 (Satu) Berkas Rincian Estimasi Biaya  
**Perihal:** Penawaran Jasa Implementasi, Deployment, Kustomisasi, dan Pendampingan Aplikasi Kantin Santri Cashless (KASA)

**Kepada Yth.**  
**Pimpinan Lembaga / Pengurus Yayasan Pondok Pesantren**  
Di Tempat

Dengan hormat,

Seiring dengan komitmen lembaga dalam mewujudkan tata kelola pesantren yang modern, transparan, dan akuntabel, penerapan teknologi digital dalam pengelolaan keuangan santri menjadi instrumen krusial. Sistem pembayaran nirsentuh (*cashless*) tidak hanya menekan potensi kehilangan uang santri dan mempermudah kontrol wali santri atas pola jajan anak, namun juga meningkatkan efisiensi dan transparansi arus kas kantin pesantren.

Berdasarkan hasil analisa teknis terhadap sistem **KASA (Kantin Santri Apps / POS Cashless)**, kami dengan ini mengajukan penawaran **Jasa Implementasi, Setup & Deployment Server, Kustomisasi Sistem, Migrasi Data, serta Pelatihan Staf & Pendampingan Go-Live**. 

Mengingat pihak lembaga/klien telah **memiliki infrastruktur server sendiri**, maka fokus anggaran penawaran ini sepenuhnya dialokasikan untuk jasa rekayasa perangkat lunak (*software engineering*), konfigurasi server, migrasi data, pelatihan operator, dan penjaminan mutu (*quality assurance & warranty*), tanpa adanya biaya sewa server dari pihak kami.

Adapun rincian ruang lingkup pekerjaan, jadwal pelaksanaan, estimasi biaya, dan ketentuan kerjasama kami uraikan pada bagian berikut.

---

### 1. Ruang Lingkup Pekerjaan (Scope of Work)

Pekerjaan yang akan dilaksanakan mencakup 6 (enam) tahapan utama:

1. **Tahap 1: Persiapan Lingkungan Server Klien & Hardening Keamanan**
   * Audit kelayakan dan kesiapan server klien (OS Linux Ubuntu/Debian atau Windows Server).
   * Instalasi dan konfigurasi Web Server (Nginx / Apache), PHP 8.3+, database MariaDB/MySQL, dan NodeJS/Composer.
   * Pemasangan Sertifikat Keamanan SSL (HTTPS) dan pengaturan domain/subdomain resmi kantin.
   * Hardening konfigurasi production (`APP_DEBUG=false`, firewall server, pengamanan direktori sensitif `.env` dan *storage*).

2. **Tahap 2: Deployment & Kompilasi Sistem Aplikasi**
   * Deployment kode sumber backend Laravel dan basis data.
   * Kompilasi build frontend React 19 via Vite pada direktori publik server.
   * Konfigurasi Web Server Reverse Proxy / URL Rewrite untuk kompatibilitas single-page application (SPA).
   * Pengujian konektivitas API, token Sanctum, dan endpoint POS.

3. **Tahap 3: Penyempurnaan Fitur & Rekonsiliasi Otomatis**
   * Konfigurasi penjadwalan sistem (Cron Job / Task Scheduler) untuk audit otomatis mutasi saldo santri (`audit:santri-ledger`).
   * Setup skrip pencadangan database otomatis harian (*automated daily backup*).
   * Pengaturan PIN Otorisasi Transaksi Insidental multi-level supervisor.

4. **Tahap 4: Migrasi & Inisialisasi Data Awal**
   * Pembersihan (*data cleansing*) dan impor massal data santri awal dari format Excel lembaga.
   * Pengelompokan data santri berdasarkan tingkat kelas.
   * Impor master data katalog produk kantin awal (daftar barang, harga beli, harga jual, stok awal).
   * Pendaftaran akun pengguna kasir, manajer keuangan, dan admin sistem.

5. **Tahap 5: Pengujian Terpadu (UAT) & Pelatihan Staf (Training)**
   * Pengujian fungsional terpadu bersama perwakilan lembaga (*User Acceptance Testing*).
   * Pelatihan operasional kasir: simulasi penjualan cepat, scan barcode/RFID, transaksi insidental, cetak struk, dan *void* transaksi.
   * Pelatihan staf administrasi & bendahara: top-up saldo santri, pencatatan kulakan, pembacaan laporan neraca laba-rugi, dan ekspor Excel.
   * Penyediaan Buku Panduan Operasional Sistem (*User Manual & SOP Digital*).

6. **Tahap 6: Pendampingan Go-Live & Masa Garansi Pemeliharaan**
   * Pendampingan teknis intensif saat hari pertama dan minggu pertama peluncuran (*Go-Live Assistance*).
   * Masa Garansi Pemeliharaan & *Bug Fixing* selama **3 (tiga) bulan penuh**.

---

### 2. Rencana Waktu & Jadwal Pelaksanaan (Timeline)

Proses implementasi direncanakan memakan waktu selama **4 (empat) minggu kerja**:

| Minggu | Tahapan Aktivitas Utama | Output / Milestone |
|:---:|:---|:---|
| **Minggu 1** | Audit Server Klien, Instalasi Web Server, PHP 8.3, MariaDB, & SSL HTTPS | Lingkungan Server Klien Siap Pakai & Aman |
| **Minggu 2** | Deployment Backend Laravel, Kompilasi React 19 SPA, Konfigurasi Cron Audit & Auto Backup | Sistem KASA Terpasang & Terhubung di Server |
| **Minggu 3** | Pembersihan Data Excel, Migrasi Data Santri & Produk, Pengujian Terpadu (UAT) | Data Awal Terisi & Validasi Alur Kasir Lulus |
| **Minggu 4** | Pelatihan Operator Kasir & Admin, Go-Live Operasional, Pendampingan Awal | Sistem Resmi Beroperasi & Serah Terima Berita Acara |

---

### 3. Hasil Kerja yang Diserahkan (Deliverables)

1. Sistem Aplikasi KASA yang telah terpasang, terkonfigurasi, dan berjalan stabil di Server Klien dengan proteksi HTTPS (SSL).
2. Database produksi yang telah berisi data santri, produk, dan hak akses pengguna awal.
3. Skrip otomatis pencadangan data (*backup script*) dan skrip audit saldo berjalan terjadwal.
4. Dokumen Manual Pengguna (*User Guide / SOP Kasir & SOP Admin*) dalam format PDF.
5. Berita Acara Uji Terima Sistem (*UAT Sign-off Form*) dan Berita Acara Serah Terima Pekerjaan (BAST).
6. Sertifikat Garansi Layanan Dukungan Teknis selama 3 Bulan.

---
---

## BAGIAN III: ESTIMASI RINCIAN BIAYA (COST ESTIMATION)

Karena **infrastruktur server (Hardware / VPS / Colocation) telah disediakan oleh pihak Klien**, komponen biaya server adalah **Rp 0,-**. 

Kami menyediakan 2 (dua) opsi paket implementasi yang dapat disesuaikan dengan kebutuhan dan kesiapan lembaga:

### OPSI A: PAKET STANDAR IMPLEMENTASI & DEPLOYMENT (SOFTWARE & JASA)
*Rekomendasi bagi lembaga yang telah memiliki perangkat keras kasir (PC kasir, printer thermal, scanner).*

| No | Komponen Layanan / Pekerjaan | Rincian Layanan | Volume | Estimasi Biaya (IDR) |
|:--:|:---|:---|:---:|---:|
| 1 | **Audit, Setup & Konfigurasi Server Klien** | Setup Web Server Nginx/Apache, PHP 8.3, MariaDB, SSL HTTPS, Hardening OS & Firewall | 1 Paket | Rp 2.500.000 |
| 2 | **Deployment Sistem & Optimasi Kompilasi** | Setup Backend Laravel, API Routing, kompilasi React 19 SPA, setup Cron Audit Ledger & Backup | 1 Paket | Rp 3.000.000 |
| 3 | **Migrasi & Inisialisasi Data Awal** | Data cleansing & import massal data santri awal (s/d 1.000 santri), import produk & saldo awal | 1 Paket | Rp 1.500.000 |
| 4 | **UAT & Testing Integrasi POS** | Pengujian integrasi fungsi kasir, simulasi cetak struk, validasi limit harian & transaksi insidental | 1 Paket | Rp 1.500.000 |
| 5 | **Pelatihan Staf & Dokumentasi SOP** | Pelatihan Kasir & Administrator Keuangan (2 sesi pertemuan intensif) + Modul Panduan PDF | 1 Paket | Rp 2.000.000 |
| 6 | **Pendampingan Go-Live & Garansi 3 Bulan** | Pendampingan hari pertama operasional di lokasi/remote + SLA Garansi Bug Fixing 90 hari | 3 Bulan | Rp 2.500.000 |
| **TOTAL** | **TOTAL BIAYA PAKET STANDAR** | | | **Rp 13.000.000** |

*(Terbilang: Tiga Belas Juta Rupiah)*

---

### OPSI B: PAKET LENGKAP TURNKEY (SOFTWARE + INTEGRASI WA + PERANGKAT HARDWARE KASIR)
*Rekomendasi bagi lembaga yang membutuhkan solusi siap pakai langsung tancap gas, termasuk integrasi notifikasi pesan WhatsApp ke wali santri dan paket starter perangkat kasir.*

| No | Komponen Layanan / Pekerjaan | Rincian Layanan & Spesifikasi | Volume | Estimasi Biaya (IDR) |
|:--:|:---|:---|:---:|---:|
| 1 | **Seluruh Layanan Paket Standar (Opsi A)** | Termasuk setup server klien, deployment, migrasi data, training, garansi 3 bulan | 1 Paket | Rp 13.000.000 |
| 2 | **Integrasi Aktif WhatsApp Gateway (BWA)** | Konfigurasi API gateway notifikasi otomatis ke nomor HP wali santri saat top-up & belanja | 1 Paket | Rp 3.500.000 |
| 3 | **Perangkat Keras: Thermal Receipt Printer 80mm** | Printer struk kasir auto-cutter berkecepatan tinggi dengan antarmuka USB/LAN | 1 Unit | Rp 1.250.000 |
| 4 | **Perangkat Keras: 1D/2D Omni Desktop Scanner** | Scanner dudukan kasir auto-sense (mendukung barcode kartu fisik dan layar smartphone) | 1 Unit | Rp 1.100.000 |
| 5 | **Paket Perdana 500 Kartu Santri Barcode PVC** | Kartu fisik santri berbahan PVC standar ATM cetak dua sisi dengan Barcode NIS Code128 | 500 Pcs | Rp 2.500.000 |
| **TOTAL** | **TOTAL BIAYA PAKET LENGKAP TURNKEY** | | | **Rp 21.350.000** |

*(Terbilang: Dua Puluh Satu Juta Tiga Ratus Lima Puluh Ribu Rupiah)*

---

### 4. Skema Layanan Pemeliharaan Pasca Garansi (Opsional)

Setelah masa garansi 3 (tiga) bulan berakhir, pihak lembaga dapat memilih opsi **Annual Maintenance Contract (AMC)** untuk menjamin kelangsungan operasional sistem:
* **Biaya Pemeliharaan Rutin:** Rp 750.000,- / bulan (ditagihkan per kuartal / per tahun).
* **Fasilitas:** 
  * *Priority Technical Support* (WhatsApp & Remote Support respon maksimal 2 jam).
  * Pengecekan dan optimasi database berkala bulanan.
  * Verifikasi integritas audit saldo bulanan via command ledger.
  * Penanganan *bug fixing* dan pembaruan minor gratis.
  * Pendampingan saat pergantian tahun ajaran baru (migrasi kenaikan kelas santri).

---

### 5. Syarat dan Ketentuan Pembayaran (Terms of Payment)

Pembayaran jasa implementasi dibagi ke dalam 3 (tiga) tahapan termin:
1. **Termin I (Down Payment / Uang Muka):** Sebesar **40%** dari total nilai kontrak, dibayarkan setelah penandatanganan Perjanjian Kerja Sama (PKS).
2. **Termin II (Setelah UAT Selesai):** Sebesar **40%**, dibayarkan setelah seluruh sistem selesai di-deploy di server klien dan lulus pengujian UAT.
3. **Termin III (Pelunasan Akhir):** Sebesar **20%**, dibayarkan setelah masa pelatihan selesai dan sistem resmi *Go-Live*.

---

### 6. Penutup

Demikian surat penawaran ini kami sampaikan. Kami meyakini bahwa implementasi sistem **KASA (Kantin Santri Apps)** pada server internal lembaga akan menjadi langkah strategis dalam meningkatkan profesionalisme tata kelola, transparansi keuangan, dan kepuasan wali santri.

Apabila Bapak/Ibu membutuhkan diskusi lebih lanjut, presentasi teknis, atau demonstrasi alur sistem (*live demo*), kami siap mengadakan pertemuan secara langsung maupun virtual. Atas perhatian dan kepercayaan yang diberikan, kami ucapkan terima kasih.

Hormat kami,

**Tim Pengembang & Analis Sistem KASA**  
*(System Analyst & Implementation Specialist)*

---
*Dokumen penawaran ini berlaku selama 30 (tiga puluh) hari kalender sejak tanggal diterbitkan.*
