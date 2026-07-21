<?php

namespace App\Helpers;

use App\Models\Produk;
use Carbon\Carbon;
use Illuminate\Support\Facades\Cache;

class CodeGenerator
{
    public static function transaksiKodeGenerator(
        string $prefix,
        string $modelClass,
        string $column = 'kode',
        int $padding = 4
    ) {
        // dapatkan tanggal sekarang 
        $now = Carbon::now();
        $tahunBulan = $now->format('Ym');
        $patternSearch = "{$prefix}-{$tahunBulan}-%";

        // Menggunakan cache lock selama 5 detik agar aman dari Race condition 
        return Cache::lock("generate_code_{$prefix}_{$tahunBulan}", 5)->block(3, function () use ($prefix, $modelClass, $column, $padding, $tahunBulan, $patternSearch) {
            // cari data terakhir dari tabel
            $lastRecord = $modelClass::where($column, 'like', $patternSearch)->orderBy('id', 'desc')->first();

            if (!$lastRecord) {
                $nextNumber = 1;
            } else {
                // ambil string kode terakhir
                $lastCode = $lastRecord->{$column};

                $part = explode('-', $lastCode);
                // ambil bagian angka urut dan tambahkan 1
                $lastNumber = (int) end($part);
                $nextNumber = $lastNumber + 1;
            }

            $formattedNumber = str_pad($nextNumber,$padding,0,STR_PAD_LEFT);
            return "{$prefix}-{$tahunBulan}-{$formattedNumber}";
        });
    }

    public static function produkKodeGenerator(int $padding = 5):string{
        $lastkode = Produk::orderBy('id','desc')->first();
        $nextNumber = !$lastkode?1:($lastkode->id + 1);

        return 'PRD-'.str_pad($nextNumber,$padding,0,STR_PAD_LEFT);
    }
}