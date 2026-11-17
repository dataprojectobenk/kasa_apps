<?php

namespace App\Http\Controllers;

use App\Models\DetailPembelian;
use App\Models\Pembelian;
use App\Models\Produk;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class PembelianController extends Controller
{
    public function index(Request $request)
    {
        $query = Pembelian::with([
            'pengguna:id,nama',
            'detail.produk:id,kode,deskripsi'
        ]);

        if ($request->filled('search')) {
            $query->where('kode_trx', 'like', '%' . $request->search . '%');
        }

        if ($request->filled('tanggal_awal') && $request->filled('tanggal_akhir')) {
            $query->whereBetween('tanggal', [
                $request->tanggal_awal,
                $request->tanggal_akhir
            ]);
        }

        $data = $query
            ->latest()
            ->paginate($request->input('per_page', 10));

        return response()->json([
            'success' => true,
            'message' => 'Data pembelian berhasil diambil.',
            'data' => $data
        ]);
    }

    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'tanggal' => 'required|date',
            'items' => 'required|array|min:1',

            'items.*.produk_id' => 'required|exists:produks,id',
            'items.*.jumlah' => 'required|integer|min:1',
            'items.*.harga_beli' => 'required|numeric|min:0',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validasi gagal.',
                'errors' => $validator->errors()
            ], 422);
        }

        DB::beginTransaction();

        try {
            $total = 0;

            $pembelian = Pembelian::create([

                'tanggal' => $request->tanggal,
                'pengguna_id' => Auth::id(),
                'total' => 0,
                'status' => 'completed'
            ]);

            foreach ($request->items as $item) {

                $subtotal = $item['jumlah'] * $item['harga_beli'];

                DetailPembelian::create([
                    'pembelian_id' => $pembelian->id,
                    'produk_id' => $item['produk_id'],
                    'harga_beli' => $item['harga_beli'],
                    'jumlah' => $item['jumlah'],
                    'subtotal' => $subtotal
                ]);

                Produk::where('id', $item['produk_id'])
                    ->increment('stok', $item['jumlah']);

                $total += $subtotal;
            }

            $pembelian->update([
                'total' => $total
            ]);

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Pembelian berhasil disimpan.',
                'data' => Pembelian::with([
                    'pengguna',
                    'detail.produk'
                ])->find($pembelian->id)
            ], 201);

        } catch (\Exception $e) {

            DB::rollBack();

            return response()->json([
                'success' => false,
                'message' => 'Pembelian gagal disimpan.',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function show($id)
    {
        $pembelianId = $id instanceof Pembelian ? $id->id : $id;
        $pembelian = Pembelian::with([
            'pengguna:id,nama,username',
            'detail.produk:id,kode,barcode,deskripsi,harga_beli,harga_jual,stok'
        ])->find($pembelianId);

        if (!$pembelian) {
            return response()->json([
                'success' => false,
                'message' => 'Data pembelian tidak ditemukan.'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Detail pembelian berhasil diambil.',
            'data' => $pembelian
        ]);
    }

    public function cancel(int $id)
    {
        DB::beginTransaction();

        try {

            $pembelian = Pembelian::with('detail')->find($id);

            if (!$pembelian) {
                return response()->json([
                    'success' => false,
                    'message' => 'Data pembelian tidak ditemukan.'
                ], 404);
            }

            if ($pembelian->status == 'cancel') {
                return response()->json([
                    'success' => false,
                    'message' => 'Pembelian sudah dibatalkan.'
                ], 400);
            }

            foreach ($pembelian->detail as $detail) {

                Produk::where('id', $detail->produk_id)
                    ->decrement('stok', $detail->jumlah);

            }

            $pembelian->update([
                'status' => 'cancel'
            ]);

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Pembelian berhasil dibatalkan.'
            ]);

        } catch (\Exception $e) {

            DB::rollBack();

            return response()->json([
                'success' => false,
                'message' => 'Pembatalan gagal.',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function receipt(int $id)
    {
        $pembelian = Pembelian::with([
            'pengguna:id,nama',
            'detail.produk:id,deskripsi,kode'
        ])->find($id);

        if (!$pembelian) {

            return response()->json([
                'success' => false,
                'message' => 'Data pembelian tidak ditemukan.'
            ], 404);

        }

        return response()->json([
            'success' => true,
            'message' => 'Data receipt.',
            'data' => $pembelian
        ]);
    }
}
