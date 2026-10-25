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

            'items' => 'required_unless:is_insidental,true|array',
            'items.*.kode' => 'required_with:items|exists:produks,kode',
            'items.*.jumlah' => 'required_with:items|integer|min:1',

            // PERBAIKAN: Tambahkan exclude_if agar field diabaikan saat is_insidental = false
            'nominal_insidental' => 'exclude_if:is_insidental,false|required_if:is_insidental,true|numeric|min:1',
            'keterangan_insidental' => 'exclude_if:is_insidental,false|required_if:is_insidental,true|string',
            'pin_otorisasi' => 'exclude_if:is_insidental,false|required_if:is_insidental,true'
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

        $isInsidental = $request->boolean('is_insidental');

        if ($isInsidental) {
            $pinRahasia = env('PIN_INSIDENTAL', '123456');
            if ($request->pin_otorisasi !== $pinRahasia) {
                return response()->json(['status' => false, 'pesan' => 'PIN Otorisasi salah! Transaksi ditolak.'], 403);
            }
        }

        $santri = Santri::where('nis', $request->nis)->first();

        // 2. Kalkulasi Total Belanja (Fisik + Insidental)
        $totalBelanja = 0;
        $detailItems = [];

        // Hitung barang fisik jika ada di keranjang
        if ($request->has('items') && is_array($request->items)) {
            foreach ($request->items as $item) {
                $produk = Produk::where('kode', $item['kode'])->first();

                if ($produk->stok < $item['jumlah']) {
                    return response()->json([
                        'status' => false,
                        'pesan' => "Stok produk {$produk->deskripsi} tidak mencukupi. Sisa stok: {$produk->stok}"
                    ], 400);
                }

                $totalBelanja += ($produk->harga_jual * $item['jumlah']);

                $detailItems[] = [
                    'produk_id' => $produk->id,
                    'harga_beli' => $produk->harga_beli,
                    'harga_jual' => $produk->harga_jual,
                    'jumlah' => $item['jumlah'],
                ];
            }
        }

        // Tambahkan nominal insidental jika mode darurat aktif
        if ($isInsidental) {
            $totalBelanja += $request->nominal_insidental;
        }

        // 3. Validasi Keuangan Normal (Hanya jika BUKAN insidental)
        if (!$isInsidental) {
            if ($santri->saldo < $totalBelanja) {
                return response()->json(['status' => false, 'pesan' => 'Saldo santri tidak mencukupi!'], 400);
            }

            $pemakaianHariIni = Transaksi::where('santri_id', $santri->id)
                ->whereDate('tanggal', Carbon::today())
                ->where('is_insidental', false)
                ->sum('total');

            if (($pemakaianHariIni + $totalBelanja) > $santri->limit_trx) {
                return response()->json([
                    'status' => false,
                    'pesan' => 'Melebihi limit belanja harian! Sisa limit hari ini: Rp ' . number_format($santri->limit_trx - $pemakaianHariIni, 0, ',', '.')
                ], 400);
            }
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
                'is_insidental' => $isInsidental,
                'keterangan_insidental' => $isInsidental ? $request->keterangan_insidental : null,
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
