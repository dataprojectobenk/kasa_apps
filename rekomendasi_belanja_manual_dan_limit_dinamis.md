# REVISI REKOMENDASI SISTEM & DOKUMENTASI API BWA
## Standarisasi Belanja Kantin (Barcode, Manual & BWA) Terikat Limit Mutlak serta Tarik Tunai Kebutuhan Mendesak (Hutang Santri)
**Aplikasi:** POS Kantin Pesantren (`kasa_apps`) & POS Eksternal BWA  
**Dokumen Revisi Resmi Berdasarkan Arahan Pengguna**  
**Tanggal:** 26 Oktober 2026  
**Status:** Menunggu Persetujuan Pengguna *(Tidak ada file kode yang diubah)*  

---

## 1. Ringkasan Alur Bisnis Resmi Pesantren

Berdasarkan keputusan resmi pengurus:
1. **Semua Belanja Kantin Terikat Limit Harian Secara Mutlak:**
   - Berlaku untuk seluruh kanal belanja kantin:
     - **Kasir Web POS Internal:** Belanja scan barcode katalog maupun input barang manual non-katalog.
     - **Aplikasi Kasir Eksternal BWA:** Belanja dengan input total nominal saja (tanpa detail rincian produk).
   - Seluruh belanja kantin diakumulasi bersama terhadap limit harian jajan santri.
   - **Jika limit sudah terlewat/habis, santri TIDAK DAPAT BELANJA (mutlak ditolak sistem)**.
   - Saldo santri saat belanja kantin **wajib mencukupi** (dilarang jajan di kantin dengan saldo minus).
2. **Kebutuhan Mendesak Disalurkan Lewat Tarik Tunai (Diizinkan Saldo Minus/Hutang):**
   - Kebutuhan darurat/mendesak (ongkos pulang mudik, beli kitab/seragam, biaya berobat dokter, dll.) dilayani melalui modul khusus **Tarik Saldo** (atau endpoint Tarik Tunai BWA).
   - Penarikan tunai kebutuhan mendesak **DIIZINKAN meskipun saldo santri tidak mencukupi**.
   - Sisa kekurangan saldo otomatis menjadi **Saldo Minus / Tercatat sebagai Hutang Santri ke Pesantren**.
   - Wajib mencantumkan alasan/keterangan darurat dan diverifikasi dengan PIN Otorisasi Pengurus/Kasir.
   - Transaksi tarik tunai **tidak dihitung sebagai omset kantin** dan **tidak memotong kuota limit harian belanja**.

---

## 2. Diagram Alur Operasional Sistem (POS Web & BWA)

```mermaid
flowchart TD
    A["Santri Melakukan Transaksi"] --> B{"Jenis Transaksi & Kanal?"}

    %% KANAL 1: BELANJA KANTIN (WEB POS & BWA)
    B -->|"1. Belanja Kantin<br/>(Web POS / BWA Total Belanja)"| C["Validasi Limit Belanja Harian"]
    C --> D{"Apakah:<br/>Belanja Hari Ini + Belanja Baru <= Limit Santri?"}
    D -->|"TIDAK (Overlimit)"| E["❌ TRANSAKSI DITOLAK MUTLAK<br/>Status HTTP 400<br/>'Melebihi limit harian santri'"]
    D -->|"YA (Dalam Kuota)"| F{"Apakah Saldo Santri Cukup?<br/>(Total Belanja <= Saldo)"}
    F -->|"TIDAK (Saldo Kurang)"| G["❌ TRANSAKSI DITOLAK<br/>Status HTTP 400<br/>'Saldo santri tidak mencukupi'"]
    F -->|"YA (Saldo Cukup)"| H["✅ TRANSAKSI BERHASIL<br/>- Saldo Santri Terpotong<br/>- Kuota Jajan Hari Ini Berkurang<br/>- Masuk Omset Penjualan Kantin"]

    %% KANAL 2: TARIK TUNAI KEBUTUHAN MENDESAK
    B -->|"2. Tarik Tunai Mendesak<br/>(Uang Saku, Berobat, Mudik)"| I["Verifikasi PIN Otorisasi & Keterangan"]
    I --> J{"PIN Valid & Keterangan Diisi?"}
    J -->|"TIDAK"| K["❌ DITOLAK<br/>PIN salah / alasan kosong"]
    J -->|"YA"| L{"Apakah Saldo Santri Cukup?"}
    L -->|"CUKUP"| M["✅ Penarikan Normal:<br/>Saldo Berkurang, Tetap Positif"]
    L -->|"KURANG / HABIS"| N["⚠️ PENARIKAN DARURAT DIIZINKAN:<br/>Saldo Menjadi MINUS (Negatif)<br/>Tercatat sebagai HUTANG SANTRI KE PESANTREN"]
    M --> O["Cetak Bukti Struk / Catat Transaksi<br/>(Tidak Mencemari Omset Kantin)"]
    N --> O
```

---

## 3. Matriks Perbandingan: Belanja Web, Belanja BWA, dan Tarik Tunai

| Parameter | Belanja Web POS (Katalog & Manual) | Belanja via Aplikasi BWA | Tarik Tunai Kebutuhan Mendesak (Web & BWA) |
|---|---|---|---|
| **Data yang Dikirim** | Barcode item ATAU Nama manual + Qty | **Hanya Total Nominal Belanja** | Nominal Tunai + Alasan + PIN |
| **Batas Limit Harian** | **Mutlak Terikat Limit** | **Mutlak Terikat Limit** | Bebas Limit (Bukan jajan harian) |
| **Jika Overlimit** | **Ditolak (Tidak Bisa Belanja)** | **Ditolak (HTTP 400)** | Tidak Berlaku |
| **Kecukupan Saldo** | **Wajib Cukup** (Dilarang minus) | **Wajib Cukup** (Dilarang minus) | **Boleh Saldo Minus (Menjadi Hutang)** |
| **Kebutuhan PIN** | Tanpa PIN (Kasir cepat) | Tanpa PIN | **Wajib PIN Otorisasi Pengurus** |
| **Dampak Akuntansi** | Omset Penjualan Kantin | Omset Penjualan Kantin | Pengeluaran Kas Titipan / Piutang Pesantren |
| **Jenis Transaksi DB** | `'BELANJA'` | `'BELANJA'` | `'TARIK_TUNAI'` |

---

## 4. Dokumentasi Resmi Endpoint API BWA

Bagian ini adalah panduan integrasi bagi pengembang aplikasi BWA untuk melakukan transaksi belanja dan penarikan tunai.

### A. Endpoint 1: Belanja Kantin via BWA (Hanya Total Belanja)
Digunakan ketika santri berbelanja di kasir BWA. Aplikasi BWA hanya mengirimkan total nominal belanja tanpa rincian produk.

* **URL Endpoint:** `POST /api/v1/admin/bwa/transaksi`
* **Metode HTTP:** `POST`
* **Header Wajib:**
  ```http
  Content-Type: application/json
  Accept: application/json
  Authorization: Bearer <TOKEN_ADMIN_ATAU_KASIR>
  ```
  *(Opsional: Jika menggunakan API Key publik: `X-API-KEY: <PUBLIC_API_KEY>`)*

#### Request Body (JSON):
```json
{
  "nis": "12345",
  "nominal": 15000,
  "trx_date": "2026-10-26 10:30:00",
  "keterangan": "Belanja Kantin BWA",
  "jenis_transaksi": "BELANJA"
}
```

#### Keterangan Parameter:
| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `nis` | String | Ya | NIS santri yang valid dan aktif di database. |
| `nominal` | Number | Ya | Total nominal belanja santri (minimal 100). |
| `trx_date` | String (Datetime) | Ya | Format `YYYY-MM-DD HH:mm:ss` atau `YYYY-MM-DD`. |
| `keterangan` | String | Ya | Catatan belanja (contoh: "Belanja Kantin BWA", "Snack & Minuman"). |
| `jenis_transaksi` | String | Tidak | Default `'BELANJA'`. Mengidentifikasi ini sebagai penjualan kantin. |

#### Respon Sukses (HTTP 201 Created):
```json
{
  "status": true,
  "pesan": "Transaksi belanja BWA berhasil diproses!",
  "data": {
    "kode_trx": "TRX-202610-0089",
    "nis": "12345",
    "nama_santri": "Ahmad Fatih",
    "total_belanja": 15000,
    "sisa_saldo": 70000,
    "limit_harian": 20000,
    "belanja_hari_ini": 15000,
    "sisa_limit_hari_ini": 5000
  }
}
```

#### Respon Error 1: Melebihi Limit Belanja Harian (HTTP 400 Bad Request):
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

#### Respon Error 2: Saldo Santri Tidak Cukup (HTTP 400 Bad Request):
```json
{
  "status": false,
  "pesan": "Transaksi ditolak! Saldo santri tidak mencukupi untuk belanja. Saldo saat ini: Rp 8.000",
  "error_code": "INSUFFICIENT_BALANCE",
  "data": {
    "saldo_saat_ini": 8000,
    "nominal_diminta": 15000
  }
}
```

---

### B. Endpoint 2: Tarik Tunai Kebutuhan Mendesak via BWA (Hutang Santri)
Digunakan saat santri membutuhkan uang tunai untuk keperluan darurat (berobat, mudik, bayar kitab, dll.).

* **URL Endpoint:** `POST /api/v1/admin/bwa/tarik-saldo`  
  *(Atau dapat melalui `POST /api/v1/admin/bwa/transaksi` dengan parameter `"jenis_transaksi": "TARIK_TUNAI"`)*
* **Metode HTTP:** `POST`
* **Header Wajib:**
  ```http
  Content-Type: application/json
  Accept: application/json
  Authorization: Bearer <TOKEN_ADMIN_ATAU_KASIR>
  ```

#### Request Body (JSON):
```json
{
  "nis": "12345",
  "nominal": 50000,
  "trx_date": "2026-10-26 11:00:00",
  "keterangan": "Uang saku darurat biaya berobat klinik",
  "pin_otorisasi": "123456",
  "jenis_transaksi": "TARIK_TUNAI"
}
```

#### Keterangan Parameter:
| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `nis` | String | Ya | NIS santri penerima uang tunai. |
| `nominal` | Number | Ya | Nominal uang tunai yang ditarik (minimal Rp 1.000). |
| `trx_date` | String (Datetime) | Ya | Waktu transaksi penarikan. |
| `keterangan` | String | Ya | **Wajib diisi.** Alasan penarikan untuk keperluan audit & penelusuran. |
| `pin_otorisasi` | String | Ya | **Wajib diisi.** PIN otorisasi pengurus/kasir (default: `PIN_INSIDENTAL`). |
| `jenis_transaksi` | String | Ya | Nilai wajib: `"TARIK_TUNAI"`. |

#### Respon Sukses (Kasus 1: Saldo Mencukupi - HTTP 201 Created):
```json
{
  "status": true,
  "pesan": "Penarikan saldo tunai berhasil diproses!",
  "is_hutang": false,
  "data": {
    "kode_trx": "WD-202610-0012",
    "nis": "12345",
    "nama_santri": "Ahmad Fatih",
    "nominal_tarik": 50000,
    "sisa_saldo": 20000,
    "is_hutang": false,
    "nominal_hutang": 0
  }
}
```

#### Respon Sukses (Kasus 2: Saldo Kurang / Menjadi Hutang Pesantren - HTTP 201 Created):
```json
{
  "status": true,
  "pesan": "Penarikan kebutuhan mendesak berhasil diproses! Saldo santri menjadi minus Rp 30.000 (Tercatat sebagai hutang santri ke pesantren).",
  "is_hutang": true,
  "data": {
    "kode_trx": "WD-202610-0013",
    "nis": "12345",
    "nama_santri": "Ahmad Fatih",
    "nominal_tarik": 50000,
    "sisa_saldo": -30000,
    "is_hutang": true,
    "nominal_hutang": 30000
  }
}
```

#### Respon Error: PIN Otorisasi Salah (HTTP 403 Forbidden):
```json
{
  "status": false,
  "pesan": "PIN Otorisasi salah! Penarikan saldo tunai ditolak."
}
```

---

### C. Endpoint 3: Cek Profil, Saldo & Sisa Limit Santri untuk BWA
Digunakan oleh aplikasi BWA untuk menampilkan informasi santri sebelum kasir memasukkan nominal belanja.

* **URL Endpoint:** `GET /api/v1/bwa/santri/transaksi/{nis}`
* **Metode HTTP:** `GET`
* **Header:**
  ```http
  Accept: application/json
  X-API-KEY: <PUBLIC_API_KEY>
  ```

#### Respon JSON (HTTP 200 OK):
```json
{
  "id": 57,
  "nis": "12345",
  "nama": "Ahmad Fatih",
  "tingkat_kelas": "8A",
  "saldo": 85000,
  "is_hutang": false,
  "nominal_hutang": 0,
  "limit_trx": 20000,
  "belanja_hari_ini": 12000,
  "sisa_limit_hari_ini": 8000
}
```
*(Catatan: Jika `saldo < 0`, field `is_hutang` bernilai `true` dan `nominal_hutang` berisi nilai absolut saldo minusnya).*

---

## 5. Rencana Modifikasi File Kode yang Diperlukan

| File | Bagian yang Disesuaikan | Tujuan Penyesuaian |
|---|---|---|
| `app/Http/Controllers/BWA/PosApiController.php` | Method `postTransaksi` & `show` | 1. Menerapkan validasi limit belanja mutlak pada transaksi belanja BWA.<br/>2. Memvalidasi kecukupan saldo saat belanja BWA (tidak boleh minus).<br/>3. Mengizinkan penarikan tunai darurat saldo minus (hutang) jika `jenis_transaksi == 'TARIK_TUNAI'`.<br/>4. Mengembalikan data `belanja_hari_ini` dan `sisa_limit_hari_ini` pada `show`. |
| `app/Http/Controllers/SantriController.php` | Method `search` | Menghitung akumulasi belanja hari ini dan sisa limit real-time untuk POS Web kasir. |
| `app/Http/Controllers/TransaksiController.php` | Method `store` | Menegakkan validasi limit mutlak dan saldo pada belanja Web POS (barcode & manual). |
| `app/Http/Controllers/TarikSaldoController.php` | Method `store` | Mengizinkan saldo minus (hutang santri) untuk modul Web Tarik Saldo. |
| `resources/js/pages/PosKasir.jsx` | Keranjang & Kolom Santri | 1. Menampilkan panel kuota limit dinamis (Hijau/Kuning/Merah).<br/>2. Tombol `[+ Input Barang Manual]` masuk langsung ke keranjang.<br/>3. Tombol bayar terkunci (disabled) jika total belanja overlimit. |
| `resources/js/pages/TarikSaldo.jsx` & `StrukTarikSaldo.jsx` | Form & Format Struk 58mm | Menampilkan status hutang jika penarikan darurat menghasilkan saldo minus. |
| `tests/Feature/BwaPosApiTest.php` | Unit & Feature Test Baru | Menguji validasi limit belanja BWA, penolakan overlimit BWA, dan tarik tunai hutang BWA. |

---

## 6. Persetujuan untuk Mulai Eksekusi

Mohon tinjau dokumen revisi rekomendasi dan spesifikasi endpoint API BWA di atas.

> 🔒 **Status Saat Ini:** Seluruh file kode program **masih utuh dan belum diubah**.

Jika Anda telah menyetujui dokumentasi dan rancangan teknis ini, silakan ketik **"Lanjutkan"** atau **"Mulai Eksekusi"** agar kami dapat menerapkan seluruh penyesuaian di atas secara tertib, presisi, dan teruji otomatis.

> 🔒 **Status Saat Ini:** Seluruh file kode program **masih utuh dan belum diubah**.

Jika Anda telah menyetujui dokumentasi dan rancangan teknis ini, silakan ketik **"Lanjutkan"** atau **"Mulai Eksekusi"** agar kami dapat menerapkan seluruh penyesuaian di atas secara tertib, presisi, dan teruji otomatis.

