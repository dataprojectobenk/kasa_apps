<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DetailTransaksi extends Model
{
    /** @use HasFactory<\Database\Factories\DetailTransaksiFactory> */
    use HasFactory;

    public $guarded = [];


    // relasi belongs to

    public function transaksi(){
        return $this->belongsTo(Transaksi::class,'transaksi_id','id');
    }
    public function produk(){
        return $this->belongsTo(Produk::class,'produk_id','id')->withTrashed();
    }
}
