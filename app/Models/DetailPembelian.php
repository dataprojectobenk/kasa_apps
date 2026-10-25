<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DetailPembelian extends Model
{
    /** @use HasFactory<\Database\Factories\DetailPembelianFactory> */
    use HasFactory;

    public $guarded = [];


    public function pembelian(){
        return $this->belongsTo(Pembelian::class,'pembelian_id','id');
    }

    public function produk(){
        return $this->belongsTo(Produk::class,'produk_id','id')->withTrashed();
    }
}
