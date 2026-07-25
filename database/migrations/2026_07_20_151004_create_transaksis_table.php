<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('transaksis', function (Blueprint $table) {
            $table->id();
            $table->string('kode_trx')->unique();
            $table->integer('santri_id')->nullable();
            $table->integer('pengguna_id')->nullable();
            $table->decimal('total',12,2)->nullable();
            $table->enum('status', ['PAID', 'VOID'])->default('PAID');
            $table->timestamp('tanggal');
            $table->timestamps();
            $table->softDeletes();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('transaksis');
    }
};
