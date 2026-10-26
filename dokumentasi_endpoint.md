# Dokumentasi Lengkap Endpoint API POS Kantin & Integrasi BWA
**Kasa Apps (POS Kantin Pesantren Mafatih)**  
*Terakhir Diperbarui: 26 Oktober 2026*

---

## 1. Ikhtisar & Arsitektur API

Aplikasi **kasa_apps** menyediakan antarmuka REST API untuk kebutuhan:
1. **POS Web Kasir & Manajemen Back-Office** (Admin/Kasir).
2. **Integrasi Eksternal BWA (Bina Wali Asuh)**: Menghubungkan aplikasi eksternal untuk pencatatan belanja santri tanpa detail barang (hanya total nominal) dan penarikan uang saku darurat.
3. **Portal Mandiri Santri**: Pengecekan saldo, mutasi transaksi, dan pengaturan limit harian.

### Konvensi Base URL & Header
- **Base URL Pengembangan:** `http://localhost:8000/api/v1` (atau `http://127.0.0.1:8000/api/v1`)
- **Base URL Produksi:** `https://pos.mafatih.id/api/v1` (sesuai domain server)
- **Header Wajib (JSON):**
  ```http
  Accept: application/json
  Content-Type: application/json
  ```

### Mekanisme Autentikasi
1. **Sanctum Bearer Token (Admin / Kasir / Santri):**
   ```http
   Authorization: Bearer <access_token>
   ```
2. **Public API Key BWA (Khusus Endpoint Publik BWA):**
   ```http
   X-API-KEY: <PUBLIC_API_KEY_DARI_ENV>
   ```
   *Rate Limiting publik BWA: 60 request/menit.*

---

## 2. Modul Integrasi Eksternal BWA (Bina Wali Asuh)

Sistem BWA tidak mengelola detail stok barcode kantin, melainkan mengirimkan **total nominal belanja saja** atau mengajukan **penarikan saldo uang saku (kebutuhan mendesak)**.

### Peraturan Bisnis Penting:
1. **Transaksi `BELANJA`:**
   - **Wajib Cek Saldo:** Dilarang menghasilkan saldo minus (`saldo < nominal` ditolak dengan status 400).
   - **Wajib Cek Limit Harian:** Total belanja santri dalam sehari tidak boleh melebihi `limit_trx` harian. Jika overlimit, transaksi ditolak (status 400).
   - Menambah omset kantin dan menambah akumulasi `total_trx` santri.
2. **Transaksi `TARIK_TUNAI` (Kebutuhan Mendesak / Uang Saku):**
   - **Wajib Mengirimkan `pin_otorisasi`:** PIN diverifikasi terhadap PIN dinamis yang dikelola oleh Pengurus/Manager.
   - **Bebas Limit Belanja:** Penarikan uang saku tidak memotong kuota belanja harian kantin santri dan tidak dihitung ke omset penjualan kantin.
   - **Boleh Saldo Minus (Hutang ke Pesantren):** Jika saldo santri tidak mencukupi, sistem tetap memproses dan saldo akhir bernilai negatif (`saldo_akhir < 0`), yang otomatis tercatat sebagai piutang santri ke pesantren.

---

### 2.1. Eksekusi Transaksi Belanja & Tarik Saldo BWA
Endpoint ini melayani posting transaksi belanja (tanpa detail barang) maupun penarikan tunai uang saku darurat.

- **Method:** `POST`
- **URL:** 
  - `/api/v1/admin/bwa/transaksi`
  - `/api/v1/admin/bwa/tarik-saldo` *(Alias URL yang sama)*
- **Autentikasi:** Bearer Token (Sanctum `user`)

#### Parameter Request (Body JSON)
| Parameter | Tipe | Wajib? | Keterangan |
| :--- | :--- | :--- | :--- |
| `nis` | String | **Ya** | Nomor Induk Santri (harus terdaftar). |
| `nominal` | Numeric | **Ya** | Nominal transaksi (minimal 100). |
| `keterangan` | String | **Ya** | Catatan peruntukan / keperluan transaksi. |
| `jenis_transaksi` | String | Opsional | Nilai: `BELANJA` (default) atau `TARIK_TUNAI`. |
| `trx_date` | Date/DateTime | Opsional | Tanggal transaksi (default: waktu server `now()`). Format `YYYY-MM-DD HH:mm:ss`. |
| `pin_otorisasi` | String | Kondisional | **Wajib jika `jenis_transaksi = TARIK_TUNAI`** (PIN 6 digit dinamis). |

---

#### Contoh Request 1: Belanja Kantin BWA (Total Saja)
```bash
curl -X POST "http://localhost:8000/api/v1/admin/bwa/transaksi" \
  -H "Authorization: Bearer 1|kasirTokenAbc..." \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{
    "nis": "11002",
    "nominal": 15000,
    "keterangan": "Belanja Kitab & Buku Tulis via BWA",
    "jenis_transaksi": "BELANJA"
  }'
```

##### Respons Sukses (HTTP 201 Created):
```json
{
  "status": true,
  "pesan": "Transaksi belanja BWA berhasil diproses!",
  "data": {
    "transaksi": {
      "id": 142,
      "kode_trx": "TRX-202610-0089",
      "santri_id": 12,
      "pengguna_id": 1,
      "total": 15000,
      "saldo_akhir": 45000,
      "status": "PAID",
      "tanggal": "2026-10-26T13:10:00.000000Z",
      "jenis_transaksi": "BELANJA",
      "is_insidental": true,
      "keterangan_insidental": "Belanja Kitab & Buku Tulis via BWA"
    },
    "sisa_saldo": 45000,
    "limit_harian": 20000,
    "belanja_hari_ini": 15000,
    "sisa_limit_hari_ini": 5000
  }
}
```

##### Respons Ditolak Karena Overlimit (HTTP 400 Bad Request):
```json
{
  "status": false,
  "pesan": "Transaksi ditolak! Total belanja melebihi sisa limit harian santri. Sisa kuota hari ini: Rp 5.000",
  "error_code": "OVERLIMIT",
  "data": {
    "limit_harian": 20000,
    "belanja_hari_ini": 15000,
    "sisa_limit_hari_ini": 5000,
    "nominal_diminta": 10000
  }
}
```

##### Respons Ditolak Karena Saldo Tidak Mencukupi (HTTP 400 Bad Request):
```json
{
  "status": false,
  "pesan": "Transaksi ditolak! Saldo santri tidak mencukupi untuk belanja. Saldo saat ini: Rp 4.000",
  "error_code": "INSUFFICIENT_BALANCE",
  "data": {
    "saldo_saat_ini": 4000,
    "nominal_diminta": 15000
  }
}
```

---

#### Contoh Request 2: Tarik Tunai Kebutuhan Mendesak BWA (Boleh Saldo Minus)
```bash
curl -X POST "http://localhost:8000/api/v1/admin/bwa/tarik-saldo" \
  -H "Authorization: Bearer 1|kasirTokenAbc..." \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{
    "nis": "11002",
    "nominal": 50000,
    "keterangan": "Uang saku berobat ke klinik dokter",
    "jenis_transaksi": "TARIK_TUNAI",
    "pin_otorisasi": "852963"
  }'
```

##### Respons Sukses Saldo Masih Positif (HTTP 201 Created):
```json
{
  "status": true,
  "pesan": "Penarikan saldo tunai berhasil diproses!",
  "is_hutang": false,
  "data": {
    "transaksi": {
      "id": 143,
      "kode_trx": "WD-202610-0012",
      "santri_id": 12,
      "pengguna_id": 1,
      "total": 50000,
      "saldo_akhir": 25000,
      "status": "PAID",
      "tanggal": "2026-10-26T13:12:00.000000Z",
      "jenis_transaksi": "TARIK_TUNAI",
      "is_insidental": true,
      "keterangan_insidental": "Uang saku berobat ke klinik dokter"
    },
    "sisa_saldo": 25000,
    "is_hutang": false,
    "nominal_hutang": 0
  }
}
```

##### Respons Sukses Saldo Minus / Hutang ke Pesantren (HTTP 201 Created):
```json
{
  "status": true,
  "pesan": "Penarikan kebutuhan mendesak berhasil! Saldo minus Rp 30.000 (Tercatat sebagai hutang santri ke pesantren).",
  "is_hutang": true,
  "data": {
    "transaksi": {
      "id": 144,
      "kode_trx": "WD-202610-0013",
      "santri_id": 12,
      "pengguna_id": 1,
      "total": 50000,
      "saldo_akhir": -30000,
      "status": "PAID",
      "tanggal": "2026-10-26T13:15:00.000000Z",
      "jenis_transaksi": "TARIK_TUNAI",
      "is_insidental": true,
      "keterangan_insidental": "Uang saku berobat ke klinik dokter"
    },
    "sisa_saldo": -30000,
    "is_hutang": true,
    "nominal_hutang": 30000
  }
}
```

##### Respons Ditolak Karena PIN Salah (HTTP 403 Forbidden):
```json
{
  "status": false,
  "pesan": "PIN Otorisasi salah! Penarikan saldo tunai ditolak."
}
```

---

### 2.2. Query Transaksi Publik BWA (Dengan X-API-KEY)

Endpoint berikut tidak membutuhkan Bearer token login kasir, melainkan diamankan dengan header `X-API-KEY`.

#### 1. Daftar Santri & Ringkasan Transaksi
- **Method:** `GET`
- **URL:** `/api/v1/bwa/santri/transaksi`
- **Query Params:**
  - `nis`: Filter berdasarkan nomor induk santri spesifik.
  - `tanggal`: Filter transaksi pada tanggal tertentu (`YYYY-MM-DD`).
- **Header:** `X-API-KEY: <API_KEY>`

#### 2. Riwayat Transaksi Santri Spesifik
- **Method:** `GET`
- **URL:** `/api/v1/bwa/santri/transaksi/{nis}`
- **Header:** `X-API-KEY: <API_KEY>`

#### 3. Riwayat Transaksi Santri per Tanggal
- **Method:** `GET`
- **URL:** `/api/v1/bwa/santri/transaksi/{nis}/{tgl}`
- **Header:** `X-API-KEY: <API_KEY>`

#### 4. Seluruh Transaksi Berdasarkan Tanggal
- **Method:** `GET`
- **URL:** `/api/v1/bwa/transaksi/{tgl}`
- **Header:** `X-API-KEY: <API_KEY>`

---

## 3. Modul Web POS Kasir (Kantin)

### 3.1. Pencarian Santri Cepat (RFID / NIS / Nama)
- **Method:** `GET`
- **URL:** `/api/v1/admin/santri/search?q={keyword}`
- **Autentikasi:** Bearer Token (Sanctum `user`)

#### Hasil Pencarian:
- Jika `q` cocok persis dengan **RFID tag** atau **NIS**, mengembalikan data santri tunggal (`tipe_hasil: "exact"`).
- Jika `q` berupa ketikan teks nama santri, mengembalikan daftar santri yang mirip (`tipe_hasil: "list"`).
- Respons otomatis memuat kalkulasi limit harian dan status hutang santri:
  - `belanja_hari_ini`: Akumulasi belanja kantin hari ini.
  - `sisa_limit_hari_ini`: Sisa kuota belanja harian hari ini.
  - `is_hutang`: `true` jika saldo saat ini bernilai negatif (`< 0`).
  - `nominal_hutang`: Nilai mutlak saldo minus santri.

##### Contoh Respons (`tipe_hasil: "exact"`):
```json
{
  "status": true,
  "message": "Santri ditemukan.",
  "tipe_hasil": "exact",
  "data": {
    "id": 57,
    "nis": "12345",
    "nama": "Muhammad Fatih",
    "tingkat_kelas": "8A",
    "rfid_tag": "0009827162",
    "saldo": 80500,
    "limit_trx": 25000,
    "belanja_hari_ini": 5000,
    "sisa_limit_hari_ini": 20000,
    "is_hutang": false,
    "nominal_hutang": 0
  }
}
```

---

### 3.2. Pencarian Cepat Produk (Barcode / Nama)
- **Method:** `GET`
- **URL:** `/api/v1/admin/produk/search?q={keyword}`
- **Autentikasi:** Bearer Token

---

### 3.3. Simpan Transaksi POS Kasir (Barcode + Belanja Manual)
Mendukung transaksi campuran: barang fisik barcode dan/atau belanja manual non-barcode. Dilengkapi proteksi *Idempotency Key* untuk mencegah double-submit saat koneksi melambat.

- **Method:** `POST`
- **URL:** `/api/v1/admin/transaksi`
- **Autentikasi:** Bearer Token

#### Parameter Request
```json
{
  "nis": "12345",
  "idempotency_key": "trx_uuid_unique_12345",
  "items": [
    { "kode": "PRD-001", "jumlah": 2 },
    { "kode": "PRD-005", "jumlah": 1 }
  ],
  "nominal_insidental": 5000,
  "keterangan_insidental": "Gorengan titipan wali santri"
}
```

#### Aturan Validasi:
1. `saldo < totalBelanja` -> Ditolak (HTTP 400). Belanja kantin tidak boleh membuat saldo minus.
2. `totalBelanja > sisa_limit_hari_ini` -> Ditolak (HTTP 400).
3. Jika stok produk barcode tidak cukup -> Ditolak (HTTP 400).

---

### 3.4. Riwayat Transaksi Kasir & Multi-Filter
- **Method:** `GET`
- **URL:** `/api/v1/admin/transaksi`
- **Query Params:**
  - `tanggal`: Filter tanggal `YYYY-MM-DD`
  - `kode`: Pencarian kode transaksi `TRX-XXXX`
  - `nis`: Filter NIS santri
  - `kasir`: ID petugas kasir
  - `per_page`: Jumlah baris per halaman (default 10, atau `all` untuk seluruh data)

---

### 3.5. Pembatalan Transaksi (Void)
- **Method:** `POST`
- **URL:** `/api/v1/admin/transaksi/{id}/void`
- **Keterangan:** Mengembalikan saldo santri, mengembalikan stok barang, dan mengubah status transaksi menjadi `VOID`.

---

## 4. Modul Tarik Saldo (Uang Saku Santri)

### 4.1. Eksekusi Tarik Tunai Uang Saku
- **Method:** `POST`
- **URL:** `/api/v1/admin/tarik-saldo`
- **Autentikasi:** Bearer Token

#### Parameter Request
| Field | Tipe | Wajib? | Keterangan |
| :--- | :--- | :--- | :--- |
| `nis` | String | **Ya** | Nomor Induk Santri. |
| `nominal` | Numeric | **Ya** | Minimal Rp 1.000. |
| `keterangan` | String | **Ya** | Keperluan penarikan uang saku. |
| `pin_otorisasi` | String | **Ya** | PIN 6 digit dinamis. |

#### Contoh Request:
```json
{
  "nis": "12345",
  "nominal": 20000,
  "keterangan": "Beli obat batuk di apotek luar",
  "pin_otorisasi": "852963"
}
```

---

### 4.2. Laporan Riwayat Tarik Saldo
- **Method:** `GET`
- **URL:** `/api/v1/admin/laporan/tarik-saldo`
- **Query Params:**
  - `start_date`: Tanggal awal (`YYYY-MM-DD`)
  - `end_date`: Tanggal akhir (`YYYY-MM-DD`)
  - `cari`: Kata kunci pencarian nama, NIS, atau catatan keterangan
  - `per_page`: `10`, `25`, `50`, `100`, atau `all`
- **Respons Tambahan:** Menyertakan objek `total_penarikan` untuk rekapitulasi buku kas.

---

### 4.3. Detail & Cetak Struk Penarikan (58mm Thermal)
- **Method:** `GET`
- **URL:** `/api/v1/admin/tarik-saldo/{id}`
- **Keterangan:** Mengembalikan detail transaksi kode `WD-XXXX`, identitas santri, nama kasir pelayan, sisa saldo/status hutang santri, dan format siap cetak pada struk thermal 58mm.

---

## 5. Modul Pengaturan PIN Otorisasi Dinamis

Fitur ini memungkinkan Admin / Manajer mengganti PIN otorisasi langsung dari aplikasi web tanpa perlu membuka file `.env` atau *hardcode* di server.

### 5.1. Informasi Status PIN Saat Ini
- **Method:** `GET`
- **URL:** `/api/v1/admin/pengaturan/pin-info`
- **Autentikasi:** Bearer Token (Khusus role Manager `'m'`)

##### Contoh Respons (HTTP 200 OK):
```json
{
  "status": true,
  "data": {
    "is_configured": true,
    "updated_at": "2026-10-26T13:21:42.000000Z",
    "updated_by": "Ustaz Abdullah (Manager)",
    "keterangan": "PIN 6 digit untuk mengesahkan Penarikan Saldo Kebutuhan Mendesak (Tarik Tunai)."
  }
}
```

---

### 5.2. Perbarui PIN Otorisasi
- **Method:** `POST`
- **URL:** `/api/v1/admin/pengaturan/pin-otorisasi`
- **Autentikasi:** Bearer Token (Khusus role Manager `'m'`)

#### Parameter Request:
```json
{
  "password_admin": "PasswordLoginManager123!",
  "pin_baru": "852963",
  "konfirmasi_pin": "852963"
}
```

#### Aturan & Keamanan:
- `password_admin`: Wajib cocok dengan password login akun pengurus yang sedang aktif.
- `pin_baru`: Wajib tepat 6 digit angka numerik.
- `konfirmasi_pin`: Wajib sama persis dengan `pin_baru`.
- PIN disimpan dalam database dengan enkripsi satu arah (**Bcrypt Hash**) dan otomatis memperbarui memori cache sistem seketika.

---

## 6. Modul Santri & Manajemen Saldo

### 6.1. Top Up Saldo Santri
- **Method:** `POST`
- **URL:** `/api/v1/admin/santri/{id}/topup`
- **Parameter:**
  ```json
  {
    "nominal": 100000,
    "catatan": "Setoran tunai dari wali santri"
  }
  ```

### 6.2. Pembatalan Top Up (Cancel Top Up)
- **Method:** `POST`
- **URL:** `/api/v1/admin/topup/{id}/cancel`
- **Aturan:** Menarik kembali saldo santri. Jika saldo santri saat ini sudah digunakan belanja dan kurang dari nominal top up, sistem menolak pembatalan demi mencegah manipulasi.

### 6.3. Riwayat Laporan Top Up
- **Method:** `GET`
- **URL:** `/api/v1/admin/laporan/topup`
- **Query Params:** `status`, `start_date`, `end_date`, `cari`

---

## 7. Modul Backup Data & Database SQL

- **Ringkasan Data:** `GET /api/v1/admin/backup/summary`
- **Ekspor Excel Multi-Sheet:** `GET /api/v1/admin/backup/export?type=all` *(Tipe: `all`, `santri`, `transaksi`, `topup`, `produk`, `pembelian`)*
- **Dump Database SQL:** `GET /api/v1/admin/backup/database-sql`  
  *Menghasilkan file `.sql` murni yang siap direstore ke phpMyAdmin / HeidiSQL tanpa ketergantungan utility mysqldump OS.*

---

## 8. Modul Portal Santri & Wali (Mobile / Web Santri)

- **Login Santri:** `POST /api/v1/santri/login`  
  *Body:* `{"nis": "11002", "password": "..."}`  
  *Mengembalikan Sanctum Bearer Token dengan ability `santri`.*
- **Profil Santri:** `GET /api/v1/santri/profile`
- **Cek Saldo & Limit:** `GET /api/v1/santri/saldo`
- **Riwayat Mutasi Saldo:** `GET /api/v1/santri/transaksi?limit=50&bulan=10&tahun=2026`
- **Ubah Limit Belanja Harian:** `POST /api/v1/santri/update-limit`  
  *Body:* `{"limit_trx": 25000}`
- **Ubah Password Santri:** `POST /api/v1/santri/update-password`
- **Logout Santri:** `POST /api/v1/santri/logout`

---

## 9. Tabel Ringkasan Status Kode HTTP

| Kode HTTP | Status | Arti & Penjelasan dalam Sistem |
| :---: | :--- | :--- |
| `200` | **OK** | Permintaan data berhasil diambil atau diupdate. |
| `201` | **Created** | Transaksi baru berhasil dibuat (Belanja, Tarik Tunai, Top Up). |
| `400` | **Bad Request** | Kesalahan validasi bisnis (saldo tidak cukup, overlimit belanja harian, stok habis). |
| `401` | **Unauthorized** | Token autentikasi kedaluwarsa atau API Key tidak valid. |
| `403` | **Forbidden** | PIN otorisasi salah, atau kasir mencoba mengakses menu manajer. |
| `404` | **Not Found** | Santri, produk, atau transaksi tidak ditemukan. |
| `422` | **Unprocessable Content** | Validasi form gagal (format PIN bukan 6 digit, password salah). |
| `429` | **Too Many Requests** | Terdeteksi klik berulang/double-submit (*Idempotency Lock*) atau melebihi batas rate limiter. |
| `500` | **Server Error** | Kendala koneksi database internal (otomatis di-rollback). |

