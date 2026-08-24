<?php

namespace App\Http\Controllers\BWA;

use App\Http\Controllers\Controller;
use App\Models\Santri;
use App\Models\Transaksi;
use Illuminate\Http\Request;

class PosApiController extends Controller
{
    public function index(){
        $santri = new Santri();
        $hasil = $santri->with("transaksi:id,santri_id,kode_trx,tanggal,total,keterangan_insidental,saldo_akhir")
        ->select([
            "id","nis","nama"
        ])->get();
        return response()->json($hasil );
    }

    public function show(int $nis){
        $santri = Santri::where("nis", $nis)
        ->with("transaksi:id,santri_id,kode_trx,tanggal,total,keterangan_insidental,saldo_akhir")
        ->select([
            "id","nis","nama"
        ])->first();
        
        return response()->json($santri);
    }
    public function showByDate(int $nis,string $tgl){
        $santri = Santri::where("nis", $nis)
        ->with([
            "transaksi"=>function($query)use($tgl){
                $query->whereDate("tanggal",$tgl);
            }
        ])
         ->select([
            "id","nis","nama"
        ])->first();
        return response()->json($santri);
    }
    public function transaksiByDate(string $tgl){
        $transaksi = Transaksi::whereDate("tanggal",$tgl)
        ->with("santri:id,nis,nama")
        ->select(['id','kode_trx','tanggal','santri_id','total','keterangan_insidental'])
        ->get();
        return response()->json($transaksi);
    }
}
