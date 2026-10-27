<?php

namespace Tests\Feature;

use App\Models\DetailTransaksi;
use App\Models\Produk;
use App\Models\Santri;
use App\Models\TopupHistory;
use App\Models\Transaksi;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProfilSantriTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;
    private Santri $santri;
    private Produk $produk;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::create([
            'nama' => 'Ustaz Pengurus',
            'username' => 'admin1',
            'role' => 'm',
            'password' => bcrypt('password123'),
        ]);

        Sanctum::actingAs($this->admin, ['user']);

        $this->santri = Santri::create([
            'nis' => '12001',
            'nama' => 'Ahmad Al-Fatih',
            'tingkat_kelas' => '8B',
            'rfid_tag' => 'RFID-998877',
            'saldo' => 45000,
            'limit_trx' => 20000,
        ]);

        $this->produk = Produk::create([
            'kode' => 'PRD-001',
            'barcode' => '8991112223334',
            'deskripsi' => 'Roti Manis Cokelat',
            'harga_beli' => 2000,
            'harga_jual' => 3000,
            'stok' => 50,
        ]);
    }

    public function test_can_fetch_santri_profile_and_financial_summary(): void
    {
        // 1. Buat transaksi Top Up
        TopupHistory::create([
            'santri_id' => $this->santri->id,
            'nominal' => 50000,
            'status' => 'Berhasil',
            'tanggal' => now()->subDays(2),
            'pengguna_id' => $this->admin->id,
        ]);

        // 2. Buat transaksi Belanja Kantin
        $trxBelanja = Transaksi::create([
            'kode_trx' => 'TRX-202610-0001',
            'santri_id' => $this->santri->id,
            'pengguna_id' => $this->admin->id,
            'total' => 6000,
            'saldo_akhir' => 44000,
            'status' => 'PAID',
            'tanggal' => now()->subDay(),
            'jenis_transaksi' => 'BELANJA',
        ]);
        DetailTransaksi::create([
            'transaksi_id' => $trxBelanja->id,
            'produk_id' => $this->produk->id,
            'harga_beli' => 2000,
            'harga_jual' => 3000,
            'jumlah' => 2,
        ]);

        // 3. Buat transaksi Tarik Saldo (Uang Saku)
        Transaksi::create([
            'kode_trx' => 'WD-202610-0001',
            'santri_id' => $this->santri->id,
            'pengguna_id' => $this->admin->id,
            'total' => 10000,
            'saldo_akhir' => 34000,
            'status' => 'PAID',
            'tanggal' => now(),
            'jenis_transaksi' => 'TARIK_TUNAI',
            'is_insidental' => true,
            'keterangan_insidental' => 'Beli buku tulis di koperasi',
        ]);

        // Request API Profil Santri
        $response = $this->getJson("/api/v1/admin/santri/{$this->santri->id}");

        $response->assertStatus(200)
            ->assertJsonPath('status', true)
            ->assertJsonPath('data.santri.nama', 'Ahmad Al-Fatih')
            ->assertJsonPath('data.santri.nis', '12001')
            ->assertJsonPath('data.statistik.total_topup', 50000)
            ->assertJsonPath('data.statistik.total_belanja', 6000)
            ->assertJsonPath('data.statistik.total_tarik_tunai', 10000)
            ->assertJsonPath('data.statistik.total_mutasi', 3);

        // Mutasi terurut dari yang terbaru
        $mutasi = $response->json('data.mutasi.data');
        $this->assertCount(3, $mutasi);
        $this->assertEquals('WD-202610-0001', $mutasi[0]['kode_trx']);
        $this->assertEquals('TRX-202610-0001', $mutasi[1]['kode_trx']);
        $this->assertStringStartsWith('TU-', $mutasi[2]['kode_trx']);
    }

    public function test_can_filter_mutasi_by_category(): void
    {
        TopupHistory::create([
            'santri_id' => $this->santri->id,
            'nominal' => 25000,
            'status' => 'Berhasil',
            'tanggal' => now(),
            'pengguna_id' => $this->admin->id,
        ]);

        Transaksi::create([
            'kode_trx' => 'TRX-TEST-01',
            'santri_id' => $this->santri->id,
            'pengguna_id' => $this->admin->id,
            'total' => 5000,
            'saldo_akhir' => 20000,
            'status' => 'PAID',
            'tanggal' => now(),
            'jenis_transaksi' => 'BELANJA',
        ]);

        Transaksi::create([
            'kode_trx' => 'WD-TEST-01',
            'santri_id' => $this->santri->id,
            'pengguna_id' => $this->admin->id,
            'total' => 10000,
            'saldo_akhir' => 10000,
            'status' => 'PAID',
            'tanggal' => now(),
            'jenis_transaksi' => 'TARIK_TUNAI',
            'keterangan_insidental' => 'Tarik uang saku',
        ]);

        // Filter: Belanja Saja
        $resBelanja = $this->getJson("/api/v1/admin/santri/{$this->santri->id}?jenis=belanja");
        $resBelanja->assertStatus(200)
            ->assertJsonCount(1, 'data.mutasi.data')
            ->assertJsonPath('data.mutasi.data.0.kode_trx', 'TRX-TEST-01');

        // Filter: Tarik Tunai Saja
        $resTarik = $this->getJson("/api/v1/admin/santri/{$this->santri->id}?jenis=tarik_tunai");
        $resTarik->assertStatus(200)
            ->assertJsonCount(1, 'data.mutasi.data')
            ->assertJsonPath('data.mutasi.data.0.kode_trx', 'WD-TEST-01');

        // Filter: Top Up Saja
        $resTopup = $this->getJson("/api/v1/admin/santri/{$this->santri->id}?jenis=topup");
        $resTopup->assertStatus(200)
            ->assertJsonCount(1, 'data.mutasi.data');
    }

    public function test_returns_404_for_non_existent_santri(): void
    {
        $response = $this->getJson('/api/v1/admin/santri/999999');
        $response->assertStatus(404)
            ->assertJsonPath('status', false);
    }
}

