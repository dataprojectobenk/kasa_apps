<?php

namespace Tests\Feature;

use App\Models\Santri;
use App\Models\TopupHistory;
use App\Models\Transaksi;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class VerifyLedgerTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Test audit command when no santri data exists.
     */
    public function test_it_handles_empty_santri_table(): void
    {
        $this->artisan('audit:santri-ledger')
            ->expectsOutputToContain('Tidak ada data santri untuk diaudit.')
            ->assertSuccessful();
    }

    /**
     * Test audit command when all santri balances match their transaction mutations.
     */
    public function test_it_reports_synced_when_all_santri_balances_are_correct(): void
    {
        // Santri dengan saldo awal 100.000
        $santri = Santri::create([
            'nis' => '1001',
            'nama' => 'Santri Sinkron',
            'saldo' => 100000.00,
        ]);

        // Topup 150.000 (kredit)
        TopupHistory::create([
            'santri_id' => $santri->id,
            'nominal' => 150000.00,
            'status' => 'Berhasil',
            'tanggal' => now(),
        ]);

        // Belanja 50.000 (debit)
        Transaksi::create([
            'kode_trx' => 'TRX-TEST-0001',
            'santri_id' => $santri->id,
            'total' => 50000.00,
            'status' => 'PAID',
            'tanggal' => now(),
        ]);

        // Saldo riil = 150.000 - 50.000 = 100.000 (sama dengan saldo tercatat)
        $this->artisan('audit:santri-ledger')
            ->expectsOutputToContain('Semua saldo santri sinkron dengan riwayat mutasi transaksi.')
            ->assertSuccessful();
    }

    /**
     * Test audit command detects unsynchronized balances and displays the table without modifying DB.
     */
    public function test_it_detects_unsynced_balances_and_displays_table_without_modifying_db(): void
    {
        // Santri dengan saldo tercatat 250.000 (anomali)
        $santri = Santri::create([
            'nis' => '1002',
            'nama' => 'Santri Anomali',
            'saldo' => 250000.00,
        ]);

        // Topup 150.000
        TopupHistory::create([
            'santri_id' => $santri->id,
            'nominal' => 150000.00,
            'status' => 'Berhasil',
            'tanggal' => now(),
        ]);

        // Belanja 50.000
        Transaksi::create([
            'kode_trx' => 'TRX-TEST-0002',
            'santri_id' => $santri->id,
            'total' => 50000.00,
            'status' => 'PAID',
            'tanggal' => now(),
        ]);

        // Saldo riil seharusnya = 100.000, selisih 150.000
        $this->artisan('audit:santri-ledger')
            ->expectsOutputToContain('Ditemukan 1 santri dengan saldo tidak sinkron:')
            ->expectsOutputToContain('Santri Anomali')
            ->expectsOutputToContain('Gunakan opsi --fix untuk memperbaiki')
            ->assertSuccessful();

        // Pastikan saldo di database TIDAK berubah karena tidak ada flag --fix
        $this->assertEquals(250000.00, (float) $santri->fresh()->saldo);
    }

    /**
     * Test audit command with --fix option successfully fixes unsynchronized balances.
     */
    public function test_it_fixes_unsynced_balances_when_fix_option_is_provided(): void
    {
        // Santri dengan saldo tercatat tidak sesuai
        $santri = Santri::create([
            'nis' => '1003',
            'nama' => 'Santri Butuh Fix',
            'saldo' => 300000.00,
        ]);

        // Topup 200.000
        TopupHistory::create([
            'santri_id' => $santri->id,
            'nominal' => 200000.00,
            'status' => 'Berhasil',
            'tanggal' => now(),
        ]);

        // Belanja 80.000
        Transaksi::create([
            'kode_trx' => 'TRX-TEST-0003',
            'santri_id' => $santri->id,
            'total' => 80000.00,
            'status' => 'PAID',
            'tanggal' => now(),
        ]);

        // Saldo riil = 200.000 - 80.000 = 120.000
        $this->artisan('audit:santri-ledger --fix')
            ->expectsOutputToContain('Ditemukan 1 santri dengan saldo tidak sinkron:')
            ->expectsOutputToContain('Menyesuaikan saldo santri dengan total riwayat transaksi riil...')
            ->expectsOutputToContain('Berhasil memperbaiki 1 saldo santri.')
            ->assertSuccessful();

        // Verifikasi saldo di database terupdate ke nilai riil
        $this->assertEquals(120000.00, (float) $santri->fresh()->saldo);

        // Jalankan audit kembali, kini harus berstatus sinkron
        $this->artisan('audit:santri-ledger')
            ->expectsOutputToContain('Semua saldo santri sinkron dengan riwayat mutasi transaksi.')
            ->assertSuccessful();
    }

    /**
     * Test audit command ignores VOID transactions and cancelled topups.
     */
    public function test_it_ignores_void_transactions_and_cancelled_topups(): void
    {
        $santri = Santri::create([
            'nis' => '1004',
            'nama' => 'Santri Void Test',
            'saldo' => 100000.00,
        ]);

        // Topup berhasil 100.000 (dihitung)
        TopupHistory::create([
            'santri_id' => $santri->id,
            'nominal' => 100000.00,
            'status' => 'Berhasil',
            'tanggal' => now(),
        ]);

        // Topup dibatalkan 50.000 (tidak boleh dihitung)
        TopupHistory::create([
            'santri_id' => $santri->id,
            'nominal' => 50000.00,
            'status' => 'Dibatalkan',
            'tanggal' => now(),
        ]);

        // Transaksi VOID 40.000 (tidak boleh dihitung)
        Transaksi::create([
            'kode_trx' => 'TRX-TEST-0004',
            'santri_id' => $santri->id,
            'total' => 40000.00,
            'status' => 'VOID',
            'tanggal' => now(),
        ]);

        // Saldo riil = 100.000, saldo tercatat = 100.000 -> sinkron
        $this->artisan('audit:santri-ledger')
            ->expectsOutputToContain('Semua saldo santri sinkron dengan riwayat mutasi transaksi.')
            ->assertSuccessful();
    }
}
