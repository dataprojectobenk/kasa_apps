<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Waktu batas peralihan dari UTC ke Asia/Jakarta (WIB).
     * Seluruh data yang dibuat sebelum waktu ini tersimpan dalam jam UTC (-7 jam dari WIB).
     */
    private string $cutoff = '2026-11-17 17:45:00';

    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // $driver = DB::getDriverName();

        // if (in_array($driver, ['mysql', 'mariadb'])) {
        //     DB::statement("
        //         UPDATE transaksis 
        //         SET tanggal = DATE_ADD(tanggal, INTERVAL 7 HOUR),
        //             created_at = DATE_ADD(created_at, INTERVAL 7 HOUR),
        //             updated_at = DATE_ADD(updated_at, INTERVAL 7 HOUR)
        //         WHERE created_at < '{$this->cutoff}'
        //     ");

        //     DB::statement("
        //         UPDATE topup_histories 
        //         SET tanggal = DATE_ADD(tanggal, INTERVAL 7 HOUR),
        //             created_at = DATE_ADD(created_at, INTERVAL 7 HOUR),
        //             updated_at = DATE_ADD(updated_at, INTERVAL 7 HOUR)
        //         WHERE created_at < '{$this->cutoff}'
        //     ");

        //     DB::statement("
        //         UPDATE pembelians 
        //         SET tanggal = DATE_ADD(tanggal, INTERVAL 7 HOUR),
        //             created_at = DATE_ADD(created_at, INTERVAL 7 HOUR),
        //             updated_at = DATE_ADD(updated_at, INTERVAL 7 HOUR)
        //         WHERE created_at < '{$this->cutoff}'
        //     ");
        // } elseif ($driver === 'sqlite') {
        //     DB::statement("
        //         UPDATE transaksis 
        //         SET tanggal = datetime(tanggal, '+7 hours'),
        //             created_at = datetime(created_at, '+7 hours'),
        //             updated_at = datetime(updated_at, '+7 hours')
        //         WHERE created_at < '{$this->cutoff}'
        //     ");

        //     DB::statement("
        //         UPDATE topup_histories 
        //         SET tanggal = datetime(tanggal, '+7 hours'),
        //             created_at = datetime(created_at, '+7 hours'),
        //             updated_at = datetime(updated_at, '+7 hours')
        //         WHERE created_at < '{$this->cutoff}'
        //     ");

        //     DB::statement("
        //         UPDATE pembelians 
        //         SET tanggal = datetime(tanggal, '+7 hours'),
        //             created_at = datetime(created_at, '+7 hours'),
        //             updated_at = datetime(updated_at, '+7 hours')
        //         WHERE created_at < '{$this->cutoff}'
        //     ");
        // }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // $driver = DB::getDriverName();

        // if (in_array($driver, ['mysql', 'mariadb'])) {
        //     DB::statement("
        //         UPDATE transaksis 
        //         SET tanggal = DATE_SUB(tanggal, INTERVAL 7 HOUR),
        //             created_at = DATE_SUB(created_at, INTERVAL 7 HOUR),
        //             updated_at = DATE_SUB(updated_at, INTERVAL 7 HOUR)
        //         WHERE created_at < '{$this->cutoff}'
        //     ");

        //     DB::statement("
        //         UPDATE topup_histories 
        //         SET tanggal = DATE_SUB(tanggal, INTERVAL 7 HOUR),
        //             created_at = DATE_SUB(created_at, INTERVAL 7 HOUR),
        //             updated_at = DATE_SUB(updated_at, INTERVAL 7 HOUR)
        //         WHERE created_at < '{$this->cutoff}'
        //     ");

        //     DB::statement("
        //         UPDATE pembelians 
        //         SET tanggal = DATE_SUB(tanggal, INTERVAL 7 HOUR),
        //             created_at = DATE_SUB(created_at, INTERVAL 7 HOUR),
        //             updated_at = DATE_SUB(updated_at, INTERVAL 7 HOUR)
        //         WHERE created_at < '{$this->cutoff}'
        //     ");
        // } elseif ($driver === 'sqlite') {
        //     DB::statement("
        //         UPDATE transaksis 
        //         SET tanggal = datetime(tanggal, '-7 hours'),
        //             created_at = datetime(created_at, '-7 hours'),
        //             updated_at = datetime(updated_at, '-7 hours')
        //         WHERE created_at < '{$this->cutoff}'
        //     ");

        //     DB::statement("
        //         UPDATE topup_histories 
        //         SET tanggal = datetime(tanggal, '-7 hours'),
        //             created_at = datetime(created_at, '-7 hours'),
        //             updated_at = datetime(updated_at, '-7 hours')
        //         WHERE created_at < '{$this->cutoff}'
        //     ");

        //     DB::statement("
        //         UPDATE pembelians 
        //         SET tanggal = datetime(tanggal, '-7 hours'),
        //             created_at = datetime(created_at, '-7 hours'),
        //             updated_at = datetime(updated_at, '-7 hours')
        //         WHERE created_at < '{$this->cutoff}'
        //     ");
        // }
    }
};
