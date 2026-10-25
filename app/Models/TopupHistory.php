<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TopupHistory extends Model
{
    /** @use HasFactory<\Database\Factories\TopupHistoryFactory> */
    use HasFactory;

    public $guarded = [];

    // relasi belongsto
    public function santri(){
        return $this->belongsTo(Santri::class,'santri_id','id')->withTrashed();
    }

    public function pengguna(){
        return $this->belongsTo(User::class,'pengguna_id','id');
    }
}
