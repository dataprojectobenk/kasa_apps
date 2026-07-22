<?php

namespace App\Models;

use App\Helpers\CodeGenerator;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Pembelian extends Model
{
    /** @use HasFactory<\Database\Factories\PembelianFactory> */
    use HasFactory;

    public $guarded = [];


    // relasi has many

    public function detail_pembelian()
    {
        return $this->hasMany(DetailPembelian::class, 'pembelian_id', 'id');
    }

    // belongs to
    public function user()
    {
        return $this->belongsTo(User::class, 'pengguna_id', 'id');
    }

    protected static function booted()
    {
        static::creating(function ($model) {
            if (empty($model->kode_trx)) {
                $model->kode_trx = CodeGenerator::transaksiKodeGenerator('TRX', self::class, 'kode_trx', 4);
            }
        });
    }
}
