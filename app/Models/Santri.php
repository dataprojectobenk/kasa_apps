<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Laravel\Sanctum\HasApiTokens;

use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Database\Eloquent\SoftDeletes;

class Santri extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\SantriFactory> */
    use HasFactory, HasApiTokens, Notifiable, SoftDeletes;

    public $guarded = [];

    // relasi has many
    public function topup(){
        return $this->hasMany(TopupHistory::class,'santri_id','id');
    }

    public function transaksi(){
        return $this->hasMany(Transaksi::class,'santri_id','id');
    }

    /**
     * Hitung akumulasi belanja yang terkena limit harian pada tanggal tertentu (default: hari ini).
     * Produk bertanda bebas_limit (seragam/kitab) dikecualikan dari perhitungan limit jajan harian.
     */
    public function hitungBelanjaKenaLimitHariIni(?\Carbon\Carbon $date = null): float
    {
        $date = $date ?? \Carbon\Carbon::today();

        // 1. Total dari detail transaksi produk katalog yang TIDAK bebas limit
        $katalogKenaLimit = (float) DetailTransaksi::whereHas('transaksi', function ($q) use ($date) {
            $q->where('santri_id', $this->id)
              ->whereDate('tanggal', $date)
              ->where('status', 'PAID')
              ->where('jenis_transaksi', '!=', 'TARIK_TUNAI');
        })
        ->whereHas('produk', function ($q) {
            $q->withTrashed()->where('bebas_limit', false);
        })
        ->selectRaw('COALESCE(SUM(harga_jual * jumlah), 0) as total')
        ->value('total');

        // 2. Transaksi belanja manual non-barcode (selisih antara total transaksi dengan total detailnya)
        $transaksis = Transaksi::where('santri_id', $this->id)
            ->whereDate('tanggal', $date)
            ->where('status', 'PAID')
            ->where('jenis_transaksi', '!=', 'TARIK_TUNAI')
            ->withSum('detail as total_detail', \Illuminate\Support\Facades\DB::raw('harga_jual * jumlah'))
            ->get();

        $manualKenaLimit = 0;
        foreach ($transaksis as $trx) {
            $selisih = (float) $trx->total - (float) ($trx->total_detail ?? 0);
            if ($selisih > 0) {
                $manualKenaLimit += $selisih;
            }
        }

        return $katalogKenaLimit + $manualKenaLimit;
    }
}
