<?php

namespace App\Http\Controllers\BWA;

use App\Http\Controllers\Controller;
use App\Models\Santri;
use App\Models\Transaksi;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class PosApiController extends Controller
{
    public function index(Request $request)
    {
        $query = Santri::query()->select([
            "id",
            "nis",
            "nama"
        ]);

        if ($request->filled('nis')) {
            $query->where('nis', $request->nis);
        }

        $query->with([
            'transaksi' => function ($q) use ($request) {
                if ($request->filled('tanggal')) {
                    $q->whereDate('tanggal', $request->tanggal);
                } elseif ($request->filled('start_date') && $request->filled('end_date')) {
                    $q->whereBetween('tanggal', [
                        $request->start_date . ' 00:00:00',
                        $request->end_date . ' 23:59:59'
                    ]);
                } else {
                    // Default batasi transaksi 50 terbaru untuk mencegah memory exhaustion
                    $q->latest('tanggal')->limit(50);
                }
                $q->select('id', 'santri_id', 'kode_trx', 'tanggal', 'total', 'keterangan_insidental', 'saldo_akhir');
            }
        ]);

        if ($request->has('per_page') || $request->has('page')) {
            $hasil = $query->paginate((int) $request->input('per_page', 50));
        } else {
            // Aman untuk legacy client: tetap return array namun dibatasi agar RAM tidak habis
            $hasil = $query->limit((int) $request->input('limit', 150))->get();
        }

        return response()->json($hasil);
    }

    public function show(int $nis)
    {
        $santri = Santri::where("nis", $nis)
            ->with(["transaksi" => function ($query) {
                $query->latest('tanggal')->limit(100);
            }])
            ->select([
                "id",
                "nis",
                "nama"
            ])->first();

        if (!$santri) {
            return response()->json(['message' => 'Santri tidak ditemukan'], 404);
        }

        return response()->json($santri);
    }
    public function showByDate(int $nis, string $tgl)
    {
        $santri = Santri::where("nis", $nis)
            ->with([
                "transaksi" => function ($query) use ($tgl) {
                    $query->whereDate("tanggal", $tgl);
                }
            ])
            ->select([
                "id",
                "nis",
                "nama" 
            ])->first();
        return response()->json($santri);
    }
    public function transaksiByDate(string $tgl)
    {
        $transaksi = Transaksi::whereDate("tanggal", $tgl)
            ->with("santri:id,nis,nama")
            ->select(['id', 'kode_trx', 'tanggal', 'santri_id', 'total', 'keterangan_insidental'])
            ->get();
        return response()->json($transaksi);
    }

    public function postTransaksi(Request $request)
    {
        $request->validate([
            'nis' => 'required|exists:santris,nis',
            'trx_date' => 'required|date',
            'nominal' => 'required',
            'keterangan' => 'required' 

        ]);

        // get data santri
        $santri = Santri::where('nis', $request->input('nis'))->first();

        // simpan data transaksi
        try {
            DB::beginTransaction();

            $santri->decrement('saldo', $request->input('nominal'));
            $saldoSisa = $santri->fresh()->saldo;

            $transaksi = Transaksi::create([
                'santri_id' => $santri->id,
                'pengguna_id' => Auth::id() ?? 1,
                'total' => $request->input('nominal'),
                'saldo_akhir' => $saldoSisa,
                'status' => 'PAID',
                'tanggal' => $request->input('trx_date'),
                'is_insidental' => true,
                'keterangan_insidental' => $request->input('keterangan')
            ]);


            $santri->increment('total_trx', $request->input('nominal'));
            DB::commit();
            return response()->json([
                'status' => true,
                'pesan' => 'Transaksi sukses!',
                'data' => [
                    'transaksi' => $transaksi,
                    'sisa_saldo' => $saldoSisa
                ]
            ], 201);
        } catch (\Throwable $th) {
            DB::rollBack();
            return response()->json(['status' => false, 'pesan' => 'Terjadi kesalahan sistem.', 'error' => $th->getMessage()], 500);
        }

    }
}
