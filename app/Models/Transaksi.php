<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Transaksi extends Model
{
    /** @use HasFactory<\Database\Factories\TransaksiFactory> */
    use HasFactory;

    public $guarded = [];

    // relasi has many
    public function detail_transaksi(){
        return $this->hasMany(DetailTransaksi::class,'transaksi_id','id');
    }

    // relasi belongs to
    public function santri(){
        return $this->belongsTo(Santri::class,'santri_id','id');
    }

    public function user(){
        return $this->belongsTo(User::class,'pengguna_id','id');
    }


}
