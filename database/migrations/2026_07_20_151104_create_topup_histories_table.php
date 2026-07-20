<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('topup_histories', function (Blueprint $table) {
            $table->id();
            $table->integer('santri_id')->nullable();
            $table->dateTime('tanggal')->nullable();
            $table->decimal('nominal',12,2)->nullable();
            $table->string('status')->nullable();
            $table->integer('pengguna_id')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('topup_histories');
    }
};
