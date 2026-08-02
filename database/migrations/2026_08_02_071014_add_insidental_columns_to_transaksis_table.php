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
        Schema::table('transaksis', function (Blueprint $table) {
            Schema::table('transaksis', function (Blueprint $table) {
                $table->boolean('is_insidental')->default(false)->after('total');
                $table->string('keterangan_insidental')->nullable()->after('is_insidental');
            });
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('transaksis', function (Blueprint $table) {
            Schema::table('transaksis', function (Blueprint $table) {
                $table->dropColumn(['is_insidental', 'keterangan_insidental']);
            });
        });
    }
};
