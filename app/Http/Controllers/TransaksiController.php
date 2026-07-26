<?php

namespace App\Http\Controllers;

use App\Helpers\CodeGenerator;
use App\Models\DetailTransaksi;
use App\Models\Produk;
use App\Models\Santri;
use App\Models\Transaksi;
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
        $request->validate([
            "nis" => "required|exists:santris,nis",
            "items" => "required|array|min:1",
            "items.*.kode" => "required|exists:produks,kode",
            "items.*.jumlah" => "required|integer|min:1"
        ]);

        DB::beginTransaction();
        try {
            $santri = Santri::lockForUpdate()
                ->where('nis', $request->nis)
                ->firstOrFail();
            $total = 0;
            $items = [];
            foreach ($request->items as $item) {
                $produk = Produk::lockForUpdate()
                    ->where('kode', $item['kode'])
                    ->firstOrFail();
                if ($produk->stok < $item['jumlah']) {
                    throw new \Exception("Stok {$produk->deskripsi} tidak mencukupi");
                }
                $subtotal = $produk->harga_jual * $item["jumlah"];

                $total += $subtotal;
                $items[] = [
                    "produk" => $produk,
                    "jumlah" => $item["jumlah"],
                    "harga_beli" => $produk->harga_beli,
                    "harga_jual" => $produk->harga_jual,
                ];
            }

            if ($santri->saldo < $total) {
                throw new \Exception("Saldo santri tidak mencukupi.");
            }

            $trx = Transaksi::create([
                "kode_trx" => CodeGenerator::transaksiKodeGenerator("TRX", Transaksi::class, "kode_trx", 4),
                "santri_id" => $santri->id,
                "tanggal" => now(),
                "total" => $total,
                "pengguna_id" => Auth::id(),
            ]);
            foreach ($items as $item) {
                DetailTransaksi::create([
                    "transaksi_id" => $trx->id,
                    "produk_id" => $item["produk"]->id,
                    "harga_beli" => $item["harga_beli"],
                    "harga_jual" => $item["harga_jual"],
                    "jumlah" => $item["jumlah"],
                ]);

                $item['produk']->decrement('stok', $item['jumlah']);
            }

            $santri->decrement('saldo', $total);
            $santri->increment('total_trx', $total);

            DB::commit();
            return response()->json([
                'success' => true,
                'message' => "Transaksi berhasil",
                "data" => $trx->load('detail'),
            ]);

        } catch (Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 422);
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
