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
    public function index()
    {
        $santri = new Santri();
        $hasil = $santri->with("transaksi:id,santri_id,kode_trx,tanggal,total,keterangan_insidental,saldo_akhir")
            ->select([
                "id",
                "nis",
                "nama"
            ])->get();
        return response()->json($hasil);
    }

    public function show(int $nis)
    {
        $santri = Santri::where("nis", $nis)
            ->with("transaksi:id,santri_id,kode_trx,tanggal,total,keterangan_insidental,saldo_akhir")
            ->select([
                "id",
                "nis",
                "nama"
            ])->first();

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
