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
        Schema::table('transaksis', function (Blueprint $table) {
            $table->index('santri_id');
            $table->index('pengguna_id');
            $table->index('tanggal');
            $table->index('status');
            $table->index('created_at');
        });

        Schema::table('detail_transaksis', function (Blueprint $table) {
            $table->index('transaksi_id');
            $table->index('produk_id');
        });

        Schema::table('topup_histories', function (Blueprint $table) {
            $table->index('santri_id');
            $table->index('tanggal');
            $table->index('status');
            $table->index('pengguna_id');
        });

        Schema::table('santris', function (Blueprint $table) {
            $table->index('nis');
            $table->index('rfid_tag');
        });

        Schema::table('produks', function (Blueprint $table) {
            $table->index('kode');
        });

        Schema::table('pembelians', function (Blueprint $table) {
            $table->index('tanggal');
            $table->index('pengguna_id');
            $table->index('status');
        });

        Schema::table('detail_pembelians', function (Blueprint $table) {
            $table->index('pembelian_id');
            $table->index('produk_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('detail_pembelians', function (Blueprint $table) {
            $table->dropIndex(['pembelian_id']);
            $table->dropIndex(['produk_id']);
        });

        Schema::table('pembelians', function (Blueprint $table) {
            $table->dropIndex(['tanggal']);
            $table->dropIndex(['pengguna_id']);
            $table->dropIndex(['status']);
        });

        Schema::table('produks', function (Blueprint $table) {
            $table->dropIndex(['kode']);
        });

        Schema::table('santris', function (Blueprint $table) {
            $table->dropIndex(['nis']);
            $table->dropIndex(['rfid_tag']);
        });

        Schema::table('topup_histories', function (Blueprint $table) {
            $table->dropIndex(['santri_id']);
            $table->dropIndex(['tanggal']);
            $table->dropIndex(['status']);
            $table->dropIndex(['pengguna_id']);
        });

        Schema::table('detail_transaksis', function (Blueprint $table) {
            $table->dropIndex(['transaksi_id']);
            $table->dropIndex(['produk_id']);
        });

        Schema::table('transaksis', function (Blueprint $table) {
            $table->dropIndex(['santri_id']);
            $table->dropIndex(['pengguna_id']);
            $table->dropIndex(['tanggal']);
            $table->dropIndex(['status']);
            $table->dropIndex(['created_at']);
        });
    }
};

