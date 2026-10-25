<?php

namespace App\Models;

use App\Helpers\CodeGenerator;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Transaksi extends Model
{
    /** @use HasFactory<\Database\Factories\TransaksiFactory> */
    use HasFactory, SoftDeletes;

    public $guarded = [];

    // relasi has many
    public function detail()
    {
        return $this->hasMany(DetailTransaksi::class, 'transaksi_id', 'id');
    }

    // relasi belongs to
    public function santri()
    {
        return $this->belongsTo(Santri::class, 'santri_id', 'id')->withTrashed();
    }

    public function pengguna()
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
