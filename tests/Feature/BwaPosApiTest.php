<?php

namespace Tests\Feature;

use App\Models\Santri;
use App\Models\Transaksi;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class BwaPosApiTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;
    private Santri $santri;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::create([
            'nama' => 'Admin POS BWA',
            'username' => 'adminbwa',
            'role' => 'k',
            'password' => bcrypt('secret123'),
        ]);

        Sanctum::actingAs($this->admin, ['user']);

        $this->santri = Santri::create([
            'nis' => '22001',
            'nama' => 'Santri BWA Test',
            'tingkat_kelas' => '9B',
            'saldo' => 45000,
            'limit_trx' => 20000,
        ]);
    }

    public function test_bwa_belanja_berhasil_dan_memotong_limit_dan_saldo(): void
    {
        $response = $this->postJson('/api/v1/admin/bwa/transaksi', [
            'nis' => '22001',
            'nominal' => 12000,
            'trx_date' => now()->toDateTimeString(),
            'keterangan' => 'Belanja Kantin BWA',
            'jenis_transaksi' => 'BELANJA',
        ]);

        $response->assertStatus(201)
            ->assertJson([
                'status' => true,
                'data' => [
                    'sisa_saldo' => 33000,
                    'limit_harian' => 20000,
                    'belanja_hari_ini' => 12000,
                    'sisa_limit_hari_ini' => 8000,
                ],
            ]);

        $this->assertEquals(33000, (float) $this->santri->fresh()->saldo);
        $this->assertDatabaseHas('transaksis', [
            'santri_id' => $this->santri->id,
            'total' => 12000,
            'jenis_transaksi' => 'BELANJA',
        ]);
    }

    public function test_bwa_belanja_ditolak_jika_overlimit(): void
    {
        // Sudah belanja Rp 15.000 (sisa kuota Rp 5.000)
        Transaksi::create([
            'santri_id' => $this->santri->id,
            'pengguna_id' => $this->admin->id,
            'total' => 15000,
            'saldo_akhir' => 30000,
            'status' => 'PAID',
            'tanggal' => now(),
            'jenis_transaksi' => 'BELANJA',
        ]);

        $response = $this->postJson('/api/v1/admin/bwa/transaksi', [
            'nis' => '22001',
            'nominal' => 10000, // melebihi sisa Rp 5.000
            'trx_date' => now()->toDateTimeString(),
            'keterangan' => 'Belanja BWA Melebihi Kuota',
        ]);

        $response->assertStatus(400)
            ->assertJson([
                'status' => false,
                'error_code' => 'OVERLIMIT',
            ]);

        // Saldo tidak berkurang
        $this->assertEquals(45000, (float) $this->santri->fresh()->saldo);
    }

    public function test_bwa_belanja_ditolak_jika_saldo_tidak_cukup(): void
    {
        $santriMinim = Santri::create([
            'nis' => '22002',
            'nama' => 'Santri Minim Saldo',
            'saldo' => 5000,
            'limit_trx' => 20000,
        ]);

        $response = $this->postJson('/api/v1/admin/bwa/transaksi', [
            'nis' => '22002',
            'nominal' => 10000, // saldo hanya 5.000
            'trx_date' => now()->toDateTimeString(),
            'keterangan' => 'Belanja saldo kurang',
        ]);

        $response->assertStatus(400)
            ->assertJson([
                'status' => false,
                'error_code' => 'INSUFFICIENT_BALANCE',
            ]);
    }

    public function test_bwa_tarik_tunai_mendesak_boleh_saldo_minus_menjadi_hutang(): void
    {
        $response = $this->postJson('/api/v1/admin/bwa/transaksi', [
            'nis' => '22001',
            'nominal' => 60000, // saldo awal 45.000 -> saldo akhir -15.000
            'trx_date' => now()->toDateTimeString(),
            'keterangan' => 'Uang saku darurat izin berobat',
            'jenis_transaksi' => 'TARIK_TUNAI',
            'pin_otorisasi' => env('PIN_INSIDENTAL', '123456'),
        ]);

        $response->assertStatus(201)
            ->assertJson([
                'status' => true,
                'is_hutang' => true,
                'data' => [
                    'sisa_saldo' => -15000,
                    'is_hutang' => true,
                    'nominal_hutang' => 15000,
                ],
            ]);

        $this->assertEquals(-15000, (float) $this->santri->fresh()->saldo);
        $this->assertDatabaseHas('transaksis', [
            'santri_id' => $this->santri->id,
            'total' => 60000,
            'jenis_transaksi' => 'TARIK_TUNAI',
        ]);
    }

    public function test_bwa_tarik_tunai_ditolak_jika_pin_salah(): void
    {
        $response = $this->postJson('/api/v1/admin/bwa/transaksi', [
            'nis' => '22001',
            'nominal' => 20000,
            'trx_date' => now()->toDateTimeString(),
            'keterangan' => 'Tarik tunai PIN ngawur',
            'jenis_transaksi' => 'TARIK_TUNAI',
            'pin_otorisasi' => '000000',
        ]);

        $response->assertStatus(403)
            ->assertJson([
                'status' => false,
                'pesan' => 'PIN Otorisasi salah! Penarikan saldo tunai ditolak.',
            ]);
    }

    public function test_bwa_show_returns_santri_with_realtime_limit_info(): void
    {
        // Belanja hari ini Rp 7.000
        Transaksi::create([
            'santri_id' => $this->santri->id,
            'pengguna_id' => $this->admin->id,
            'total' => 7000,
            'saldo_akhir' => 38000,
            'status' => 'PAID',
            'tanggal' => now(),
            'jenis_transaksi' => 'BELANJA',
        ]);

        $response = $this->withHeaders([
            'X-API-KEY' => config('app.public_api_key'),
        ])->getJson('/api/bwa/santri/transaksi/22001');

        $response->assertStatus(200)
            ->assertJson([
                'nis' => '22001',
                'limit_trx' => 20000,
                'belanja_hari_ini' => 7000,
                'sisa_limit_hari_ini' => 13000,
                'is_hutang' => false,
            ]);
    }
}
