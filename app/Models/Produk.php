<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Produk extends Model
{
    /** @use HasFactory<\Database\Factories\ProdukFactory> */
    use HasFactory, SoftDeletes;

    public $guarded = [];

    // relasi has many
    public function detail_transaksi(){
        return $this->hasMany(DetailTransaksi::class,'produk_id','id');
    }

    public function detail_pembelian(){
        return $this->hasMany(DetailPembelian::class,'produk_id','id');
    }
}
