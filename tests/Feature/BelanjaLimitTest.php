<?php

namespace Tests\Feature;

use App\Models\Produk;
use App\Models\Santri;
use App\Models\Transaksi;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class BelanjaLimitTest extends TestCase
{
    use RefreshDatabase;

    private User $kasir;
    private Santri $santri;
    private Produk $produk;

    protected function setUp(): void
    {
        parent::setUp();

        $this->kasir = User::create([
            'nama' => 'Petugas Kasir',
            'username' => 'kasir1',
            'role' => 'k',
            'password' => bcrypt('password123'),
        ]);

        Sanctum::actingAs($this->kasir, ['user']);

        $this->santri = Santri::create([
            'nis' => '11001',
            'nama' => 'Ahmad Santri',
            'tingkat_kelas' => '7A',
            'saldo' => 50000,
            'limit_trx' => 20000,
        ]);

        $this->produk = Produk::create([
            'kode' => 'PRD-001',
            'deskripsi' => 'Roti Coklat',
            'harga_beli' => 3000,
            'harga_jual' => 5000,
            'stok' => 50,
        ]);
    }

    public function test_santri_search_returns_realtime_limit_and_spending(): void
    {
        // 1. Transaksi belanja kemarin Rp 10.000 (tidak boleh memotong limit hari ini)
        Transaksi::create([
            'santri_id' => $this->santri->id,
            'pengguna_id' => $this->kasir->id,
            'total' => 10000,
            'saldo_akhir' => 40000,
            'status' => 'PAID',
            'tanggal' => Carbon::yesterday(),
            'jenis_transaksi' => 'BELANJA',
        ]);

        // 2. Transaksi belanja hari ini Rp 8.000
        Transaksi::create([
            'santri_id' => $this->santri->id,
            'pengguna_id' => $this->kasir->id,
            'total' => 8000,
            'saldo_akhir' => 32000,
            'status' => 'PAID',
            'tanggal' => Carbon::now(),
            'jenis_transaksi' => 'BELANJA',
        ]);

        // 3. Transaksi tarik tunai hari ini Rp 15.000 (TIDAK boleh memotong limit belanja!)
        Transaksi::create([
            'santri_id' => $this->santri->id,
            'pengguna_id' => $this->kasir->id,
            'total' => 15000,
            'saldo_akhir' => 17000,
            'status' => 'PAID',
            'tanggal' => Carbon::now(),
            'jenis_transaksi' => 'TARIK_TUNAI',
        ]);

        $response = $this->getJson('/api/v1/admin/santri/search?q=11001');

        $response->assertStatus(200)
            ->assertJson([
                'status' => true,
                'tipe_hasil' => 'exact',
                'data' => [
                    'nis' => '11001',
                    'limit_trx' => 20000,
                    'belanja_hari_ini' => 8000,
                    'sisa_limit_hari_ini' => 12000,
                ],
            ]);
    }

    public function test_belanja_katalog_barcode_berhasil_jika_dalam_limit(): void
    {
        $response = $this->postJson('/api/v1/admin/transaksi', [
            'nis' => '11001',
            'items' => [
                ['kode' => 'PRD-001', 'jumlah' => 2], // 2 x 5000 = 10.000 (limit 20.000)
            ],
        ]);

        $response->assertStatus(201)
            ->assertJson([
                'status' => true,
            ]);

        $this->assertEquals(40000, $this->santri->fresh()->saldo);
        $this->assertEquals(48, $this->produk->fresh()->stok);
    }

    public function test_belanja_manual_non_barcode_berhasil_dan_terikat_limit(): void
    {
        $response = $this->postJson('/api/v1/admin/transaksi', [
            'nis' => '11001',
            'nominal_insidental' => 12000,
            'keterangan_insidental' => 'Gorengan Titipan 4 pcs',
        ]);

        $response->assertStatus(201)
            ->assertJson([
                'status' => true,
            ]);

        $this->assertEquals(38000, $this->santri->fresh()->saldo);
        $this->assertDatabaseHas('transaksis', [
            'santri_id' => $this->santri->id,
            'total' => 12000,
            'jenis_transaksi' => 'BELANJA',
            'keterangan_insidental' => 'Gorengan Titipan 4 pcs',
        ]);
    }

    public function test_belanja_ditolak_jika_melebihi_limit_harian(): void
    {
        // 1. Belanja pertama Rp 15.000 (sisa limit tinggal Rp 5.000)
        Transaksi::create([
            'santri_id' => $this->santri->id,
            'pengguna_id' => $this->kasir->id,
            'total' => 15000,
            'saldo_akhir' => 35000,
            'status' => 'PAID',
            'tanggal' => Carbon::now(),
            'jenis_transaksi' => 'BELANJA',
        ]);

        // 2. Coba belanja lagi Rp 10.000 (melebihi sisa kuota Rp 5.000)
        $response = $this->postJson('/api/v1/admin/transaksi', [
            'nis' => '11001',
            'items' => [
                ['kode' => 'PRD-001', 'jumlah' => 2], // 2 x 5000 = 10.000
            ],
        ]);

        $response->assertStatus(400)
            ->assertJson([
                'status' => false,
            ]);

        $this->assertStringContainsString('melebihi sisa limit harian', $response->json('pesan'));
    }

    public function test_belanja_kantin_ditolak_jika_saldo_tidak_cukup(): void
    {
        // Santri dengan saldo hanya Rp 2.000, limit Rp 20.000
        $santriMiskin = Santri::create([
            'nis' => '11002',
            'nama' => 'Santri Saldo Tipis',
            'saldo' => 2000,
            'limit_trx' => 20000,
        ]);

        $response = $this->postJson('/api/v1/admin/transaksi', [
            'nis' => '11002',
            'items' => [
                ['kode' => 'PRD-001', 'jumlah' => 1], // 1 x 5000 = 5.000 (saldo hanya 2.000)
            ],
        ]);

        $response->assertStatus(400)
            ->assertJson([
                'status' => false,
            ]);

        $this->assertStringContainsString('Saldo santri tidak mencukupi', $response->json('pesan'));
    }
}
