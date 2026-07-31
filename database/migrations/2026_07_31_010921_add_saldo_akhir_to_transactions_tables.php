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
        Schema::table('transactions_tables', function (Blueprint $table) {
            //
            Schema::table('transaksis', function (Blueprint $table) {
                $table->decimal('saldo_akhir', 10, 2)->default(0)->after('total');
            });

            Schema::table('topup_histories', function (Blueprint $table) {
                $table->decimal('saldo_akhir', 10, 2)->default(0)->after('nominal');
            });
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('transactions_tables', function (Blueprint $table) {
            //
            Schema::table('transaksis', function (Blueprint $table) {
                $table->dropColumn('saldo_akhir');
            });

            Schema::table('topup_histories', function (Blueprint $table) {
                $table->dropColumn('saldo_akhir');
            });
        });
    }
};
