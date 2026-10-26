<?php

namespace Tests\Feature;

use App\Models\Santri;
use App\Models\Transaksi;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TarikSaldoTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;
    private Santri $santri;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::create([
            'nama' => 'Petugas Kasir',
            'username' => 'petugas',
            'role' => 'k',
            'password' => bcrypt('password123'),
        ]);

        Sanctum::actingAs($this->admin, ['user']);

        $this->santri = Santri::create([
            'nis' => '12345',
            'nama' => 'Muhammad Fatih',
            'tingkat_kelas' => '8A',
            'saldo' => 150000,
            'limit_trx' => 20000,
        ]);
    }

    public function test_can_withdraw_cash_successfully(): void
    {
        $response = $this->postJson('/api/v1/admin/tarik-saldo', [
            'nis' => '12345',
            'nominal' => 50000,
            'keterangan' => 'Uang saku beli kitab dan obat',
            'pin_otorisasi' => env('PIN_INSIDENTAL', '123456'),
        ]);

        $response->assertStatus(201)
            ->assertJson([
                'status' => true,
                'data' => [
                    'sisa_saldo' => 100000,
                ],
            ]);

        $this->assertDatabaseHas('santris', [
            'id' => $this->santri->id,
            'saldo' => 100000,
        ]);

        $this->assertDatabaseHas('transaksis', [
            'santri_id' => $this->santri->id,
            'total' => 50000,
            'saldo_akhir' => 100000,
            'jenis_transaksi' => 'TARIK_TUNAI',
            'is_insidental' => true,
            'keterangan_insidental' => 'Uang saku beli kitab dan obat',
        ]);

        $trx = Transaksi::where('santri_id', $this->santri->id)->first();
        $this->assertStringStartsWith('WD', $trx->kode_trx);
    }

    public function test_can_withdraw_cash_when_saldo_is_insufficient_recording_debt(): void
    {
        $response = $this->postJson('/api/v1/admin/tarik-saldo', [
            'nis' => '12345',
            'nominal' => 200000, // Saldo awal 150.000, tarik 200.000
            'keterangan' => 'Kebutuhan mendesak biaya berobat luar',
            'pin_otorisasi' => env('PIN_INSIDENTAL', '123456'),
        ]);

        $response->assertStatus(201)
            ->assertJson([
                'status' => true,
                'is_hutang' => true,
                'data' => [
                    'sisa_saldo' => -50000,
                    'is_hutang' => true,
                    'nominal_hutang' => 50000,
                ],
            ]);

        // Saldo santri menjadi minus 50.000 (hutang ke pesantren)
        $this->assertEquals(-50000, (float) $this->santri->fresh()->saldo);
    }

    public function test_reject_withdraw_with_invalid_pin(): void
    {
        $response = $this->postJson('/api/v1/admin/tarik-saldo', [
            'nis' => '12345',
            'nominal' => 20000,
            'keterangan' => 'Uang saku jajan luar',
            'pin_otorisasi' => '999999', // PIN salah
        ]);

        $response->assertStatus(403)
            ->assertJson([
                'status' => false,
                'pesan' => 'PIN Otorisasi salah! Penarikan saldo ditolak.',
            ]);

        $this->assertEquals(150000, $this->santri->fresh()->saldo);
    }

    public function test_can_search_withdrawal_history_by_notes(): void
    {
        // Buat 2 transaksi penarikan saldo dengan catatan berbeda
        Transaksi::create([
            'kode_trx' => 'WD-0001',
            'santri_id' => $this->santri->id,
            'pengguna_id' => $this->admin->id,
            'total' => 25000,
            'saldo_akhir' => 125000,
            'status' => 'PAID',
            'tanggal' => now(),
            'jenis_transaksi' => 'TARIK_TUNAI',
            'is_insidental' => true,
            'keterangan_insidental' => 'Beli Kitab Kuning Jurumiyah',
        ]);

        Transaksi::create([
            'kode_trx' => 'WD-0002',
            'santri_id' => $this->santri->id,
            'pengguna_id' => $this->admin->id,
            'total' => 50000,
            'saldo_akhir' => 75000,
            'status' => 'PAID',
            'tanggal' => now(),
            'jenis_transaksi' => 'TARIK_TUNAI',
            'is_insidental' => true,
            'keterangan_insidental' => 'Ongkos Pulang Mudik Liburan',
        ]);

        // Cari berdasarkan kata kunci "Kitab"
        $resKitab = $this->getJson('/api/v1/admin/laporan/tarik-saldo?cari=Kitab');
        $resKitab->assertStatus(200);
        $this->assertCount(1, $resKitab->json('data.data'));
        $this->assertEquals('WD-0001', $resKitab->json('data.data.0.kode_trx'));

        // Cari berdasarkan kata kunci "Mudik"
        $resMudik = $this->getJson('/api/v1/admin/laporan/tarik-saldo?cari=Mudik');
        $resMudik->assertStatus(200);
        $this->assertCount(1, $resMudik->json('data.data'));
        $this->assertEquals('WD-0002', $resMudik->json('data.data.0.kode_trx'));
    }

    public function test_tarik_tunai_does_not_inflate_canteen_omset(): void
    {
        // 1. Transaksi Belanja POS Kantin Rp 30.000
        Transaksi::create([
            'kode_trx' => 'TRX-0001',
            'santri_id' => $this->santri->id,
            'pengguna_id' => $this->admin->id,
            'total' => 30000,
            'saldo_akhir' => 120000,
            'status' => 'PAID',
            'tanggal' => now(),
            'jenis_transaksi' => 'BELANJA',
        ]);

        // 2. Transaksi Tarik Saldo (Uang Saku) Rp 70.000
        Transaksi::create([
            'kode_trx' => 'WD-0001',
            'santri_id' => $this->santri->id,
            'pengguna_id' => $this->admin->id,
            'total' => 70000,
            'saldo_akhir' => 50000,
            'status' => 'PAID',
            'tanggal' => now(),
            'jenis_transaksi' => 'TARIK_TUNAI',
            'is_insidental' => true,
            'keterangan_insidental' => 'Pengambilan uang saku',
        ]);

        // Cek laporan bulanan
        $resBulanan = $this->getJson('/api/v1/admin/laporan/bulanan?bulan=' . date('m') . '&tahun=' . date('Y'));
        $resBulanan->assertStatus(200);
        
        // Total penjualan harus hanya Rp 30.000, BUKAN Rp 100.000
        $this->assertEquals(30000, (float) $resBulanan->json('data.total_penjualan'));
        $this->assertEquals(70000, (float) $resBulanan->json('data.total_tarik_tunai'));

        // Cek neraca bulanan
        $resNeraca = $this->getJson('/api/v1/admin/laporan/neraca-bulanan?month=' . date('m') . '&year=' . date('Y'));
        $resNeraca->assertStatus(200);
        // Total pendapatan kantin harus hanya Rp 30.000
        $this->assertEquals(30000, (float) $resNeraca->json('ringkasan.total_pendapatan'));
        $this->assertEquals(70000, (float) $resNeraca->json('ringkasan.total_tarik_tunai'));
    }
}
