<?php

namespace App\Http\Controllers;

use App\Helpers\CodeGenerator;
use App\Models\DetailTransaksi;
use App\Models\Produk;
use App\Models\Santri;
use App\Models\Transaksi;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Throwable;

class TransaksiController extends Controller
{
    public function index(Request $request)
    {
        $query = Transaksi::with([
            'santri:id,nis,nama',
            'pengguna:id,nama'
        ]);

        if ($request->filled('tanggal')) {
            $query->whereDate('tanggal', $request->tanggal);
        }

        if ($request->filled('kode')) {
            $query->where('kode_trx', 'like', '%' . $request->kode . '%');
        }

        if ($request->filled('nis')) {
            $query->whereHas('santri', function ($q) use ($request) {
                $q->where('nis', $request->nis);
            });
        }

        if ($request->filled('kasir')) {
            $query->where('pengguna_id', $request->kasir);
        }

        $transaksi = $query
            ->latest()
            ->paginate(
                $request->input('per_page', 10)
            );

        return response()->json($transaksi);
    }
    public function store(Request $request)
    {
        // 1. Validasi Input JSON
        $request->validate([
            'nis' => 'required|exists:santris,nis',
            'is_insidental' => 'nullable|boolean',
            'idempotency_key' => 'nullable|string|max:100',

            'items' => 'nullable|array',
            'items.*.kode' => 'required_with:items|string',
            'items.*.jumlah' => 'required_with:items|integer|min:1',

            // Belanja manual (non-barcode)
            'nominal_insidental' => 'nullable|numeric|min:0',
            'keterangan_insidental' => 'nullable|string',
            'pin_otorisasi' => 'nullable|string'
        ]);

        // Proteksi Idempotency: Cegah double submit saat koneksi lag atau kasir klik berulang
        if ($request->filled('idempotency_key')) {
            $lockKey = "trx_lock_{$request->nis}_{$request->idempotency_key}";
            if (\Illuminate\Support\Facades\Cache::has($lockKey)) {
                return response()->json([
                    'status' => false,
                    'pesan' => 'Transaksi sedang diproses atau sudah terkirim. Mohon tunggu sebentar.'
                ], 429);
            }
            \Illuminate\Support\Facades\Cache::put($lockKey, true, now()->addSeconds(10));
        }

        $santri = Santri::where('nis', $request->nis)->first();

        // 2. Kalkulasi Total Belanja & Pengecekan Barang Bebas Limit
        $totalBelanja = 0;
        $belanjaKenaLimit = 0;
        $detailItems = [];

        // Hitung barang fisik jika ada di keranjang
        if ($request->has('items') && is_array($request->items)) {
            foreach ($request->items as $item) {
                $produk = Produk::where('kode', $item['kode'])
                    ->orWhere('barcode', $item['kode'])
                    ->first();

                if (!$produk) {
                    return response()->json([
                        'status' => false,
                        'pesan' => "Produk dengan kode '{$item['kode']}' tidak ditemukan."
                    ], 404);
                }

                if ($produk->stok < $item['jumlah']) {
                    return response()->json([
                        'status' => false,
                        'pesan' => "Stok produk {$produk->deskripsi} tidak mencukupi. Sisa stok: {$produk->stok}"
                    ], 400);
                }

                $subtotal = ($produk->harga_jual * $item['jumlah']);
                $totalBelanja += $subtotal;

                // Produk bebas limit (misal: Seragam/Kitab) tidak memotong limit jajan harian
                if (!$produk->bebas_limit) {
                    $belanjaKenaLimit += $subtotal;
                }

                $detailItems[] = [
                    'produk_id' => $produk->id,
                    'harga_beli' => $produk->harga_beli,
                    'harga_jual' => $produk->harga_jual,
                    'jumlah' => $item['jumlah'],
                ];
            }
        }

        // Tambahkan nominal belanja manual jika ada (selalu terikat limit)
        if ($request->filled('nominal_insidental') && (float) $request->nominal_insidental > 0) {
            $totalBelanja += (float) $request->nominal_insidental;
            $belanjaKenaLimit += (float) $request->nominal_insidental;
        }

        if ($totalBelanja <= 0) {
            return response()->json([
                'status' => false,
                'pesan' => 'Keranjang belanja masih kosong!'
            ], 400);
        }

        // 3. Validasi Keuangan: Seluruh belanja kantin WAJIB terikat saldo & limit
        // A. Cek Saldo Mencukupi (Belanja kantin dilarang menghasilkan saldo minus)
        if ($santri->saldo < $totalBelanja) {
            return response()->json([
                'status' => false,
                'pesan' => 'Transaksi ditolak! Saldo santri tidak mencukupi untuk belanja. Saldo saat ini: Rp ' . number_format($santri->saldo, 0, ',', '.')
            ], 400);
        }

        // B. Cek Limit Harian (Kalkulasi akumulasi belanja yang terkena limit hari ini)
        $pemakaianHariIni = $santri->hitungBelanjaKenaLimitHariIni();
        $limitHarian = (float) ($santri->limit_trx ?? 20000);
        $sisaLimit = max(0, $limitHarian - $pemakaianHariIni);

        $isOverLimit = $belanjaKenaLimit > $sisaLimit;

        if ($isOverLimit) {
            // Jika belanja terkena limit melebihi kuota jajan, kasir WAJIB menyertakan PIN Otorisasi
            if (!$request->filled('pin_otorisasi')) {
                return response()->json([
                    'status' => false,
                    'pesan' => 'Transaksi ditolak! Belanja melebihi sisa limit harian santri (Sisa kuota: Rp ' . number_format($sisaLimit, 0, ',', '.') . '). Masukkan PIN Otorisasi Pengurus.',
                    'memerlukan_pin' => true,
                    'sisa_limit' => $sisaLimit,
                ], 400);
            }

            // Verifikasi PIN Otorisasi Dinamis
            if (!\App\Models\Pengaturan::verifyPin($request->pin_otorisasi)) {
                return response()->json([
                    'status' => false,
                    'pesan' => 'PIN Otorisasi salah! Transaksi melebihi limit harian ditolak.',
                    'memerlukan_pin' => true,
                ], 403);
            }

            // PIN Valid -> Transaksi diloloskan dengan catatan otorisasi overlimit
            $isInsidental = true;
            $keteranganInsidental = $request->keterangan_insidental ?: 'Disetujui Melebihi Limit (PIN)';
        } else {
            $isInsidental = $request->boolean('is_insidental') || ((float) $request->nominal_insidental > 0);
            $keteranganInsidental = $isInsidental ? ($request->keterangan_insidental ?? 'Belanja Manual') : null;
        }

        // 4. EKSEKUSI DATABASE TRANSACTION
        try {
            DB::beginTransaction();

            $santri->decrement('saldo', $totalBelanja);
            $saldoSisa = $santri->fresh()->saldo;

            $transaksi = Transaksi::create([
                'santri_id' => $santri->id,
                'pengguna_id' => Auth::id() ?? 1,
                'total' => $totalBelanja,
                'saldo_akhir' => $saldoSisa,
                'status' => 'PAID',
                'tanggal' => now(),
                'jenis_transaksi' => 'BELANJA',
                'is_insidental' => $isInsidental,
                'keterangan_insidental' => $keteranganInsidental,
            ]);

            // Simpan detail hanya jika ada barang fisik
            if (!empty($detailItems)) {
                foreach ($detailItems as $detail) {
                    DetailTransaksi::create([
                        'transaksi_id' => $transaksi->id,
                        'produk_id' => $detail['produk_id'],
                        'harga_beli' => $detail['harga_beli'],
                        'harga_jual' => $detail['harga_jual'],
                        'jumlah' => $detail['jumlah'],
                    ]);
                    Produk::where('id', $detail['produk_id'])->decrement('stok', $detail['jumlah']);
                }
            }

            $santri->increment('total_trx', $totalBelanja);

            DB::commit();

            return response()->json([
                'status' => true,
                'pesan' => 'Transaksi sukses!',
                'data' => [
                    'transaksi' => $transaksi,
                    'sisa_saldo' => $saldoSisa
                ]
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['status' => false, 'pesan' => 'Terjadi kesalahan sistem.', 'error' => $e->getMessage()], 500);
        }
    }
    public function show(int $id)
    {
        $transaksi = Transaksi::with([
            'santri',
            'pengguna',
            'detail.produk'
        ])->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $transaksi
        ]);
    }

    public function void(int $id)
    {
        DB::beginTransaction();

        try {

            $transaksi = Transaksi::with('detail.produk')
                ->lockForUpdate()
                ->findOrFail($id);

            if ($transaksi->status === 'VOID') {
                throw new \Exception('Transaksi sudah dibatalkan.');
            }

            $santri = Santri::lockForUpdate()
                ->findOrFail($transaksi->santri_id);

            foreach ($transaksi->detail as $detail) {

                $produk = Produk::lockForUpdate()
                    ->findOrFail($detail->produk_id);

                $produk->increment(
                    'stok',
                    $detail->jumlah
                );
            }

            $santri->increment(
                'saldo',
                $transaksi->total
            );

            $santri->decrement(
                'total_trx',
                $transaksi->total
            );

            $transaksi->update([
                'status' => 'VOID'
            ]);

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Transaksi berhasil dibatalkan.'
            ]);

        } catch (Throwable $e) {

            DB::rollBack();

            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 422);

        }
    }
    public function receipt(int $id)
    {
        $transaksi = Transaksi::with([
            'santri',
            'pengguna',
            'detail.produk'
        ])->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => [
                'kode' => $transaksi->kode_trx,
                'tanggal' => $transaksi->tanggal,
                'kasir' => $transaksi->pengguna->nama,
                'santri' => [
                    'nis' => $transaksi->santri->nis,
                    'nama' => $transaksi->santri->nama
                ],
                'total' => $transaksi->total,
                'status' => $transaksi->status,
                'items' => $transaksi->detail->map(function ($item) {

                    return [
                        'kode' => $item->produk->kode,
                        'produk' => $item->produk->deskripsi,
                        'harga' => $item->harga_jual,
                        'qty' => $item->jumlah,
                        'subtotal' => $item->harga_jual * $item->jumlah
                    ];

                })
            ]
        ]);
    }
}
