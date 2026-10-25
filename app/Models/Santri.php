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

    
}
