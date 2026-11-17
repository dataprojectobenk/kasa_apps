# STANDAR OPERASIONAL PROSEDUR (SOP) & PANDUAN PENGGUNAAN
## SISTEM KASIR KANTIN (POS) PESANTREN MAFATIH
### Aplikasi Transaksi Cashless, Pengawasan Saldo Santri, & Manajemen Inventori

---

- **Dokumen ID:** `SOP-POS-MAF-2026-V2`
- **Versi Sistem:** v2.4 (WIB Timezone, Dual Barcode, Bebas Limit Jajan, & Dashboard Multi-Resolusi)
- **Tanggal Efektif:** 17 November 2026
- **Klasifikasi:** Dokumen Resmi Pedoman Operasional & SOP Internal
- **Unit Kerja:** Pengelola Kantin, Tata Usaha, Kasir, & Manajemen Pesantren Mafatih

---

## DAFTAR ISI
1. [BAB I: PENGENALAN SISTEM & MATRIKS HAK AKSES](#bab-i-pengenalan-sistem--matriks-hak-akses)
2. [BAB II: STANDAR OPERASIONAL PROSEDUR (SOP) ROLE KASIR](#bab-ii-standar-operasional-prosedur-sop-role-kasir)
   - [SOP-K01: Pembukaan Sif & Persiapan Perangkat](#sop-k01-pembukaan-sif--persiapan-perangkat)
   - [SOP-K02: Pelayanan Transaksi Belanja Santri (POS)](#sop-k02-pelayanan-transaksi-belanja-santri-pos)
   - [SOP-K03: Penanganan Transaksi Melebihi Limit Jajan (Overlimit)](#sop-k03-penanganan-transaksi-melebihi-limit-jajan-overlimit)
   - [SOP-K04: Pelayanan Tarik Tunai Saldo Santri](#sop-k04-pelayanan-tarik-tunai-saldo-santri)
   - [SOP-K05: Validasi Riwayat & Cetak Ulang Struk](#sop-k05-validasi-riwayat--cetak-ulang-struk)
   - [SOP-K06: Penutupan Sif & Rekonsiliasi Kas](#sop-k06-penutupan-sif--rekonsiliasi-kas)
3. [BAB III: STANDAR OPERASIONAL PROSEDUR (SOP) ROLE MANAJER / ADMIN](#bab-iii-standar-operasional-prosedur-sop-role-manajer--admin)
   - [SOP-M01: Monitoring Dashboard Operasional & Finansial](#sop-m01-monitoring-dashboard-operasional--finansial)
   - [SOP-M02: Pengelolaan Master Data Santri & Limit Harian](#sop-m02-pengelolaan-master-data-santri--limit-harian)
   - [SOP-M03: Layanan Top-Up Saldo Tabungan Santri](#sop-m03-layanan-top-up-saldo-tabungan-santri)
   - [SOP-M04: Pengelolaan Katalog Produk & Atribut Bebas Limit](#sop-m04-pengelolaan-katalog-produk--atribut-bebas-limit)
   - [SOP-M05: Pengadaan Barang Masuk / Restock Supplier](#sop-m05-pengadaan-barang-masuk--restock-supplier)
   - [SOP-M06: Manajemen Otorisasi PIN Keamanan](#sop-m06-manajemen-otorisasi-pin-keamanan)
   - [SOP-M07: Pelaporan Finansial, Neraca, & Ekspor Excel](#sop-m07-pelaporan-finansial-neraca--ekspor-excel)
   - [SOP-M08: Manajemen Akun Pengguna & Backup Data](#sop-m08-manajemen-akun-pengguna--backup-data)
4. [BAB IV: PROTOKOL PENANGANAN KENDALA (TROUBLESHOOTING & FAQ)](#bab-iv-protokol-penanganan-kendala-troubleshooting--faq)
5. [BAB V: DISIPLIN KERJA & INTEGRITAS OPERASIONAL](#bab-v-disiplin-kerja--integritas-operasional)

---

## BAB I: PENGENALAN SISTEM & MATRIKS HAK AKSES

### 1.1 Latar Belakang & Tujuan
Aplikasi Kasir Kantin Pesantren Mafatih dirancang khusus untuk memfasilitasi transaksi belanja santri secara non-tunai (*cashless*) menggunakan kartu identitas ber-barcode (NIS), membatasi batas belanja harian (*daily allowance*) guna mencegah pemborosan santri, mencatat inventori persediaan stok barang secara otomatis, serta menyajikan akuntansi laba kotor dan neraca keuangan yang transparan bagi manajemen pesantren.

### 1.2 Matriks Hak Akses Pengguna (Role Matrix)

| Fitur / Modul Aplikasi | Kasir (`k`) | Manajer / Admin (`m`) | Keterangan |
|---|:---:|:---:|---|
| **Dashboard Kasir (Shift Kinerja)** | ✅ | — | Monitoring performa sif pribadi |
| **Dashboard Manajemen Eksekutif** | — | ✅ | Analisis omset, margin, kas, & restock |
| **POS Kasir (Transaksi Belanja)** | ✅ | ✅ | Pelayanan kasir belanja santri |
| **Tarik Tunai Saldo Santri** | ✅ | ✅ | Penarikan uang saku fisik santri |
| **Cetak Kartu Santri** | ✅ | ✅ | Cetak kartu barcode identitas santri |
| **Laporan Transaksi Harian** | ✅ | ✅ | Penelusuran transaksi & cetak ulang struk |
| **Laporan Stok Terjual** | ✅ | ✅ | Evaluasi kuantitas laku & sisa stok |
| **Laporan Top-Up Saldo** | ✅ | ✅ | Audit riwayat uang masuk deposit |
| **Laporan Neraca Keuangan** | ✅ (Read) | ✅ (Full) | Laporan perputaran kas bulanan |
| **Master Data Santri (CRUD & Profil)**| — | ✅ | Kelola data santri & riwayat belanja |
| **Top-Up Saldo Santri** | — | ✅ | Tambah saldo deposit santri |
| **Master Data Produk (CRUD & Barcode)**| — | ✅ | Kelola harga beli, jual, & stok |
| **Pengadaan / Pembelian (Restock)** | — | ✅ | Catat nota belanja modal ke supplier |
| **Manajemen Pengguna (User)** | — | ✅ | Tambah akun, reset password, atur role |
| **Pengaturan PIN Otorisasi** | — | ✅ | Setting PIN 6-digit override limit |
| **Backup & Multi-Sheet Excel Export**| — | ✅ | Pencadangan basis data berkala |

---

## BAB II: STANDAR OPERASIONAL PROSEDUR (SOP) ROLE KASIR

### SOP-K01: Pembukaan Sif & Persiapan Perangkat
1. **Pemeriksaan Fisik**:
   - Pastikan komputer kasir, barcode scanner, dan printer thermal (58mm/80mm) terhubung dengan stabil.
   - Pastikan kertas thermal terpasang dengan benar dan tidak macet.
2. **Login Sistem**:
   - Buka peramban (*Google Chrome / Edge*) dan akses alamat lokal aplikasi POS.
   - Masukkan *Username* dan *Password* akun kasir yang bertugas.
   - Sistem akan secara otomatis mengarahkan ke halaman **POS Kasir** (`/kasir`).
3. **Pengecekan Kas Awal**:
   - Siapkan uang pecahan kecil (modal kembalian kasir jika ada transaksi tarik tunai).

---

### SOP-K02: Pelayanan Transaksi Belanja Santri (POS)
1. **Identifikasi Santri**:
   - Minta santri menunjukkan **Kartu Santri**.
   - Arahkan scanner ke barcode kartu santri, atau ketik **NIS / Nama Santri** pada kolom pencarian santri, lalu tekan `Enter`.
   - Perhatikan panel informasi santri:
     - Pastikan foto/nama santri sesuai.
     - Periksa **Sisa Saldo Tabungan**.
     - Periksa **Sisa Limit Jajan Hari Ini**.
2. **Input Barang Belanja**:
   - Pindai barcode produk pada kemasan (mendukung barcode pabrik EAN-13 maupun barcode toko POS).
   - Apabila barang tidak memiliki barcode (misal: gorengan/roti titipan), cari nama produk di katalog layar sentuh atau gunakan fitur barang manual non-barcode.
   - Periksa daftar keranjang: sesuaikan kuantitas (*Qty*) barang belanjaan.
3. **Validasi Saldo & Sistem Pembayaran**:
   - Sistem akan otomatis menghitung total belanja dan mencocokkan dengan saldo santri.
   - **Prinsip Utama:** Transaksi DITOLAK jika saldo tabungan santri lebih kecil dari total belanja (`Saldo < Total`).
   - Apabila saldo mencukupi dan tidak melanggar limit, klik tombol **"Proses Pembayaran"** (`F8` / `Enter`).
4. **Pencetakan Struk Belanja**:
   - Sistem memotong saldo santri dan mengurangi stok barang etalase secara *real-time*.
   - Pop-up struk akan terbuka otomatis; tekan `Enter` untuk mencetak ke printer thermal.
   - Serahkan struk belanja beserta barang belanjaan kepada santri dengan ramah.

---

### SOP-K03: Penanganan Transaksi Melebihi Limit Jajan (Overlimit)
1. **Indikasi Overlimit**:
   - Jika santri berbelanja produk reguler melebihi sisa jatah hariannya, banner peringatan merah akan muncul:
     > *"Peringatan Overlimit: Belanja santri melebihi limit harian sebesar Rp X.XXX"*.
2. **Kategori Pengecualian (Bebas Limit)**:
   - Produk berlabel khusus **"Bebas Limit Jajan"** (seperti Kitab, Buku, Seragam Pesantren, Obat-obatan) **TIDAK** memotong kuota limit jajan dan dapat langsung diproses tanpa kendala overlimit.
3. **Prosedur Override PIN Otorisasi**:
   - Apabila santri memiliki izin khusus dari ustadz/pengasuh untuk belanja melebihi limit:
     1. Panggil **Manajer / Kepala Kantin**.
     2. Manajer akan memeriksa kewajaran belanjaan santri.
     3. Manajer memasukkan **6-digit PIN Otorisasi** pada kolom otorisasi kasir.
     4. Setelah PIN tervalidasi, tombol bayar akan aktif dan transaksi tersimpan dengan catatan otorisasi sah.

> [!CAUTION]
> **Larangan Keras:** Kasir dilarang membagi transaksi overlimit menjadi transaksi manual fiktif tanpa barang. Selalu gunakan otorisasi PIN resmi agar HPP dan stok tetap tercatat akurat.

---

### SOP-K04: Pelayanan Tarik Tunai Saldo Santri
1. Buka menu **Operasional > Tarik Saldo** (`/tarik-saldo`).
2. Pindai kartu santri atau cari nama/NIS santri.
3. Masukkan nominal uang tunai yang ingin ditarik santri (misal: untuk keperluan bepergian/kebutuhan darurat).
4. Pastikan saldo tabungan santri mencukupi untuk penarikan tersebut.
5. Klik **"Proses Tarik Saldo"**.
6. Ambil uang tunai fisik dari laci kasir, serahkan kepada santri, dan cetak **Struk Bukti Tarik Tunai** sebagai tanda terima sah.

---

### SOP-K05: Validasi Riwayat & Cetak Ulang Struk
1. Jika santri membutuhkan struk ulang atau terjadi komplain:
   - Buka menu **Laporan > Laporan Transaksi**.
   - Cari berdasarkan kode transaksi (contoh: `TRX-202611-0912`) atau nama santri.
   - Klik tombol **Detail** (ikon mata) untuk melihat rincian barang.
   - Klik tombol **Cetak Struk** untuk mencetak ulang ke printer thermal.

---

### SOP-K06: Penutupan Sif & Rekonsiliasi Kas
1. Buka menu **Operasional > Dashboard** (tampilan *Dashboard Kasir*).
2. Periksa ringkasan kinerja sif:
   - Jumlah santri yang dilayani hari ini.
   - Total nominal transaksi yang diproses pada sif kasir tersebut.
3. Hitung fisik uang tunai di laci (termasuk uang sisa modal dan pengeluaran tarik tunai).
4. Buat laporan serah terima sif kasir kepada petugas pengganti atau manajer.
5. Klik tombol **Keluar** (Logout) di sudut kanan atas untuk mengunci sesi kerja.

---

## BAB III: STANDAR OPERASIONAL PROSEDUR (SOP) ROLE MANAJER / ADMIN

### SOP-M01: Monitoring Dashboard Operasional & Finansial
1. Login menggunakan akun ber-role Manager (`'m'`).
2. Tinjau **Dashboard Manajemen** (`/dashboard`):
   - **Omset & Estimasi Laba Hari Ini**: Pantau apakah penerimaan kasir sesuai target harian.
   - **Saldo Titipan Santri**: Evaluasi total kewajiban simpanan santri (`SUM(santris.saldo)`).
   - **Top 5 Produk Terlaris**: Identifikasi barang yang perputarannya tinggi untuk persiapan restock.
   - **Peringatan Stok Kritis & Habis**: Periksa daftar produk dengan stok `<= 10` atau `0` untuk segera dilakukan pemesanan supplier.

---

### SOP-M02: Pengelolaan Master Data Santri & Limit Harian
1. Buka menu **Master Data > Data Santri** (`/santri`).
2. **Pendaftaran Santri Baru**:
   - Klik **"Tambah Santri"**.
   - Isi NIS (Nomor Induk Santri unik), Nama Lengkap, Kelas/Kamar, dan Nomor Telepon Wali Santri.
   - Tentukan **Limit Harian Default** (contoh: Rp 20.000 / hari).
   - Simpan data.
3. **Penyesuaian Limit Khusus**:
   - Jika wali santri meminta pembatasan khusus (lebih ketat atau lebih longgar), klik tombol **Edit** pada santri bersangkutan dan perbarui nominal limit hariannya.
4. **Cetak Kartu Identitas Santri**:
   - Buka menu **Master Data > Cetak Kartu** (`/cetak-kartu`).
   - Pilih daftar santri atau filter per kelas, lalu klik cetak untuk mencetak kartu fisik dengan barcode siap-scan.

---

### SOP-M03: Layanan Top-Up Saldo Tabungan Santri
1. Buka menu **Master Data > Data Santri**.
2. Cari santri yang akan menerima setoran dana (bisa dari transfer wali santri atau setoran tunai).
3. Klik tombol hijau bertuliskan **"Top Up"** (ikon dompet).
4. Masukkan nominal uang yang disetor (contoh: `Rp 200.000`).
5. Pilih metode pembayaran (*Tunai / Transfer Bank*) dan tambahkan catatan jika diperlukan.
6. Klik **"Konfirmasi Top Up"**.
7. Saldo santri bertambah seketika dan tercatat resmi di **Laporan TopUp** (`/topup-laporan`).

---

### SOP-M04: Pengelolaan Katalog Produk & Atribut Bebas Limit
1. Buka menu **Master Data > Data Produk** (`/produk`).
2. **Tambah Produk Baru**:
   - Klik tombol **"Tambah Produk"**.
   - Masukkan Kode Produk (atau gunakan kode otomatis sistem).
   - **Pindai Barcode Pabrik**: Letakkan kursor pada kolom *Barcode Pabrik* dan tembak kemasan produk (misal: barcode Indomie/Aqua).
   - Masukkan **Nama Produk / Deskripsi**.
   - Tentukan **Harga Beli (Modal/HPP)** dan **Harga Jual**.
   - Tentukan **Stok Awal** dan **Stok Minimum Peringatan** (default: 10).
3. **Pengaturan Khusus "Bebas Limit Jajan Harian"**:
   - Centang kotak **"Bebas Limit Jajan Harian"** jika produk tersebut berupa:
     - Seragam pesantren, jilbab, peci, sabun mandi, perlengkapan kebersihan, kitab kuning, atau buku tulis.
   - *Tujuan:* Memastikan santri dapat membeli kebutuhan pokok pesantren tanpa terhalang jatah jajan makan/minum hariannya.
4. Klik **"Simpan Data Produk"**.

---

### SOP-M05: Pengadaan Barang Masuk / Restock Supplier
1. Buka menu **Master Data > Pembelian (Restock)** (`/pembelian`).
2. Klik tombol **"Tambah Pembelian"**.
3. Masukkan identitas pengadaan:
   - Nama Supplier / Distributor.
   - Nomor Faktur / Nota Pembelian.
   - Tanggal Pembelian (otomatis waktu Indonesia/WIB).
4. Tambahkan rincian barang yang dibeli:
   - Pilih barang dari daftar katalog.
   - Masukkan kuantitas masuk (*Qty restock*).
   - Periksa harga beli dari supplier (apabila harga modal naik, sistem otomatis memperbarui HPP produk bersangkutan).
5. Simpan transaksi pembelian.
6. **Verifikasi Stok**:
   - Stok fisik di katalog barang akan bertambah secara instan.
   - Klik tombol **"Detail"** (ikon mata) pada daftar pembelian untuk mencetak bukti tanda terima restock barang masuk.

---

### SOP-M06: Manajemen Otorisasi PIN Keamanan
1. Buka menu **Pengaturan & Sistem > Pengaturan PIN** (`/pengaturan-pin`).
2. Masukkan PIN lama (jika sudah pernah dibuat) dan ketikkan **6 Digit PIN Baru**.
3. Simpan PIN.
4. **Kebijakan Kerahasiaan**:
   - PIN otorisasi HANYA boleh diketahui oleh Manajer Kantin atau Pengasuh yang berwenang.
   - Dilarang memberikan PIN kepada santri atau menempelkan PIN di meja kasir.
   - Lakukan penggantian PIN secara berkala minimal 1 (satu) bulan sekali.

---

### SOP-M07: Pelaporan Finansial, Neraca, & Ekspor Excel
1. **Laporan Kuantitas Stok Terjual (`/laporan-stok-terjual`)**:
   - Digunakan untuk memeriksa pergerakan barang setiap sore/akhir pekan.
   - Pilih rentang tanggal (*Hari Ini, Kemarin, 7 Hari, Bulan Ini, atau Kustom*).
   - Tinjau total kuantitas terjual, omset kotor, modal HPP, dan laba kotor.
   - Klik tombol hijau **"Ekspor Excel"** untuk mengunduh rincian lengkap 11 kolom format spreadsheet.
2. **Laporan Transaksi Harian (`/laporan`)**:
   - Digunakan untuk audit komparasi kasir harian per struk.
   - Klik **"Ekspor Excel"** untuk pencadangan data transaksi.
3. **Laporan Neraca Bulanan (`/keuangan-laporan`)**:
   - Memantau arus kas bersih: `Total Pendapatan Penjualan + Top Up Saldo - Pengeluaran Belanja Supplier`.

---

### SOP-M08: Manajemen Akun Pengguna & Backup Data
1. **Manajemen Akun (`/manajemen-user`)**:
   - Setiap petugas kasir wajib memiliki akun masing-masing (dilarang menggunakan akun bersama).
   - Jika kasir berhenti bertugas, segera nonaktifkan akun atau ubah kata sandinya.
2. **Pencadangan Data Rutin (`/backup-export`)**:
   - Lakukan pencadangan (*backup export*) ke file Excel multi-sheet setiap akhir bulan.
   - Simpan salinan file cadangan pada penyimpanan awan (*Google Drive*) atau media eksternal pesantren.

---

## BAB IV: PROTOKOL PENANGANAN KENDALA (TROUBLESHOOTING & FAQ)

### Kasus 1: Saldo Tabungan Santri Tidak Cukup
- **Indikasi:** Muncul notifikasi *"Saldo santri tidak mencukupi"*.
- **Tindakan Kasir:**
  1. Informasikan sisa saldo santri dengan sopan.
  2. Minta santri mengurangi barang belanjaannya hingga total belanja `<= saldo`.
  3. Arahkan santri/wali santri untuk melakukan Top-Up saldo ke kantor tata usaha/manajer.

### Kasus 2: Santri Membeli Kitab/Seragam Tetapi Ditolak Overlimit
- **Penyebab:** Produk tersebut belum ditandai sebagai *Bebas Limit Jajan*.
- **Tindakan Kasir/Manajer:**
  1. Manajer dapat memasukkan PIN Otorisasi di layar kasir untuk meloloskan transaksi saat itu.
  2. Selanjutnya, Manajer membuka menu **Data Produk**, edit produk tersebut, dan beri centang pada kotak **"Bebas Limit Jajan Harian"** agar ke depannya tidak terkena limit lagi.

### Kasus 3: Barcode Kemasan Pabrik Tidak Terbaca Scanner
- **Tindakan Kasir:**
  1. Bersihkan kaca barcode scanner dengan kain microfiber kering.
  2. Ketikkan kode barang (misal: `PRD-0042`) atau nama barang pada kolom pencarian cepat di layar POS kasir.
  3. Tekan `Enter` untuk memasukkan ke keranjang belanja.

### Kasus 4: Printer Struk Thermal Macet atau Tinta Kosong
- **Tindakan Kasir:**
  1. Periksa tuas penutup printer thermal; pastikan gulungan kertas thermal tidak miring.
  2. Pastikan sisi kertas termal yang sensitif panas menghadap ke atas (arah head printer).
  3. Buka menu **Laporan Transaksi**, cari transaksi terakhir, dan klik tombol **Cetak Ulang Struk**.

### Kasus 5: Selisih Kas Tunai Saat Serah Terima Sif
- **Tindakan Kasir & Manajer:**
  1. Buka **Dashboard Kasir** dan bandingkan *Nominal Diproses* dengan fisik uang tunai.
  2. Periksa apakah terdapat transaksi **Tarik Tunai** santri yang belum disesuaikan pembukuannya.
  3. Cek kembali riwayat transaksi kasir di **Laporan Transaksi** dengan filter nama kasir bertugas.

---

## BAB V: DISIPLIN KERJA & INTEGRITAS OPERASIONAL

1. **Prinsip Kejujuran & Amanah**:
   - Dana saldo santri adalah titipan (*wadi'ah*) dari wali santri kepada pesantren. Seluruh pencatatan kasir harus transparan dan dapat dipertanggungjawabkan di dunia dan akhirat.
2. **Kerahasiaan Kredensial**:
   - Setiap pengguna dilarang membagikan password akun pribadi dan PIN Otorisasi kepada orang lain.
3. **Tertib Administrasi**:
   - Seluruh barang masuk dari supplier wajib diinput melalui menu *Pembelian (Restock)* pada hari yang sama dengan kedatangan barang fisik.
   - Dilarang menjual barang di luar sistem POS (transaksi tanpa struk dilarang keras).

---

*(Dokumen ini disahkan sebagai pedoman operasional baku Kantin Pesantren Mafatih. Perubahan dan pembaruan terhadap dokumen ini wajib atas persetujuan Kepala Pengelola Kantin & Pimpinan Pesantren).*
