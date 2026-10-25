<?php

namespace Tests\Feature;

use App\Models\Produk;
use App\Models\Santri;
use App\Models\TopupHistory;
use App\Models\Transaksi;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PerformanceOptimizationTest extends TestCase
{
    use RefreshDatabase;

    public function test_manager_dashboard_stats_returns_optimized_aggregated_data(): void
    {
        $manager = User::create([
            'nama' => 'Manager Test',
            'username' => 'managertest',
            'role' => 'm',
            'password' => bcrypt('password'),
        ]);

        Sanctum::actingAs($manager, ['user']);

        $santri = Santri::create([
            'nis' => '1001',
            'nama' => 'Santri One',
            'saldo' => 50000,
        ]);

        Transaksi::create([
            'kode_trx' => 'TRX-TEST-DASH-1',
            'santri_id' => $santri->id,
            'pengguna_id' => $manager->id,
            'total' => 25000,
            'status' => 'PAID',
            'tanggal' => now(),
        ]);

        TopupHistory::create([
            'santri_id' => $santri->id,
            'pengguna_id' => $manager->id,
            'nominal' => 50000,
            'status' => 'Berhasil',
            'tanggal' => now(),
        ]);

        $response = $this->getJson('/api/v1/admin/dashboard/stats');

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'role' => 'm',
            ])
            ->assertJsonStructure([
                'success',
                'role',
                'data' => [
                    'summary' => [
                        'totalPenjualanHariIni',
                        'totalPembelianBulanIni',
                        'totalTopUpBulanIni',
                        'jumlahProdukMenipis',
                        'jumlahSantriAktif',
                    ],
                    'chartData',
                ],
            ]);

        $chartData = $response->json('data.chartData');
        $this->assertCount(7, $chartData);
    }

    public function test_kasir_dashboard_stats_returns_aggregated_data_for_authenticated_kasir(): void
    {
        $kasir = User::create([
            'nama' => 'Kasir Test',
            'username' => 'kasirtest',
            'role' => 'k',
            'password' => bcrypt('password'),
        ]);

        Sanctum::actingAs($kasir, ['user']);

        $santri = Santri::create([
            'nis' => '1002',
            'nama' => 'Santri Two',
            'saldo' => 30000,
        ]);

        Transaksi::create([
            'kode_trx' => 'TRX-TEST-KASIR-1',
            'santri_id' => $santri->id,
            'pengguna_id' => $kasir->id,
            'total' => 15000,
            'status' => 'PAID',
            'tanggal' => now(),
        ]);

        $response = $this->getJson('/api/v1/admin/dashboard/stats');

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'role' => 'k',
            ])
            ->assertJsonStructure([
                'success',
                'role',
                'data' => [
                    'summary' => [
                        'jumlahTransaksiHariIni',
                        'nominalDiprosesHariIni',
                    ],
                    'transaksiTerakhir',
                    'chartData',
                ],
            ]);

        $this->assertEquals(15000, $response->json('data.summary.nominalDiprosesHariIni'));
        $this->assertEquals(1, $response->json('data.summary.jumlahTransaksiHariIni'));
    }

    public function test_pos_api_index_supports_pagination_and_query_limits(): void
    {
        config(['app.public_api_key' => 'test-api-key']);

        Santri::create([
            'nis' => '1003',
            'nama' => 'Santri Three',
            'saldo' => 20000,
        ]);

        // Request with apiKey
        $response = $this->withHeaders(['X-API-KEY' => 'test-api-key'])
            ->getJson('/api/bwa/santri/transaksi?per_page=10');

        $response->assertStatus(200);
        $this->assertArrayHasKey('data', $response->json());
    }

    public function test_portal_santri_history_supports_limit(): void
    {
        $santri = Santri::create([
            'nis' => '1004',
            'nama' => 'Santri Portal',
            'saldo' => 50000,
            'password' => bcrypt('password'),
        ]);

        Sanctum::actingAs($santri, ['santri']);

        Transaksi::create([
            'kode_trx' => 'TRX-PORTAL-1',
            'santri_id' => $santri->id,
            'total' => 10000,
            'status' => 'PAID',
            'tanggal' => now(),
        ]);

        TopupHistory::create([
            'santri_id' => $santri->id,
            'nominal' => 25000,
            'status' => 'Berhasil',
            'tanggal' => now(),
        ]);

        $response = $this->getJson('/api/v1/santri/transaksi?limit=10');

        $response->assertStatus(200)
            ->assertJson([
                'status' => true,
            ]);

        $mutasi = $response->json('data.data');
        $this->assertCount(2, $mutasi);
    }

    public function test_neraca_bulanan_trend_avoids_cartesian_product_inflation(): void
    {
        $manager = User::create([
            'nama' => 'Manager Laporan',
            'username' => 'mgrlaporan',
            'role' => 'm',
            'password' => bcrypt('password'),
        ]);

        Sanctum::actingAs($manager, ['user']);

        $santri = Santri::create([
            'nis' => '1005',
            'nama' => 'Santri Multi Item',
            'saldo' => 100000,
        ]);

        $transaksi = Transaksi::create([
            'kode_trx' => 'TRX-MULTI-ITEM',
            'santri_id' => $santri->id,
            'pengguna_id' => $manager->id,
            'total' => 50000,
            'status' => 'PAID',
            'tanggal' => now(),
        ]);

        $p1 = Produk::create([
            'kode' => 'PRD-M1',
            'deskripsi' => 'Item 1',
            'harga_beli' => 5000,
            'harga_jual' => 10000,
            'stok' => 10,
        ]);

        $p2 = Produk::create([
            'kode' => 'PRD-M2',
            'deskripsi' => 'Item 2',
            'harga_beli' => 15000,
            'harga_jual' => 40000,
            'stok' => 10,
        ]);

        // 2 items detail for 1 transaction
        \App\Models\DetailTransaksi::create([
            'transaksi_id' => $transaksi->id,
            'produk_id' => $p1->id,
            'harga_beli' => 5000,
            'harga_jual' => 10000,
            'jumlah' => 1,
        ]);

        \App\Models\DetailTransaksi::create([
            'transaksi_id' => $transaksi->id,
            'produk_id' => $p2->id,
            'harga_beli' => 15000,
            'harga_jual' => 40000,
            'jumlah' => 1,
        ]);

        $year = now()->year;
        $month = now()->month;

        $response = $this->getJson("/api/v1/admin/laporan/neraca-bulanan?year={$year}&month={$month}");

        $response->assertStatus(200);

        // Daily trend must report omset = 50.000, NOT 100.000 (no cartesian product duplication)
        $trend = $response->json('trend_harian');
        $this->assertNotEmpty($trend);
        $todayTrend = collect($trend)->firstWhere('tanggal', now()->format('Y-m-d'));
        $this->assertNotNull($todayTrend);
        $this->assertEquals(50000, $todayTrend['total_omset']);
        $this->assertEquals(20000, $todayTrend['total_hpp']); // 5000 + 15000
    }

    public function test_soft_deleted_santri_remains_accessible_in_historical_transactions(): void
    {
        $santri = Santri::create([
            'nis' => '1006',
            'nama' => 'Santri Mau Dihapus',
            'saldo' => 50000,
        ]);

        $transaksi = Transaksi::create([
            'kode_trx' => 'TRX-SOFT-DELETE',
            'santri_id' => $santri->id,
            'total' => 25000,
            'status' => 'PAID',
            'tanggal' => now(),
        ]);

        // Soft delete santri
        $santri->delete();

        // Ensure santri is not in active list
        $this->assertNull(Santri::find($santri->id));
        $this->assertNotNull(Santri::withTrashed()->find($santri->id));

        // Transaksi still safely loads santri name via withTrashed
        $trxLoaded = Transaksi::with('santri')->find($transaksi->id);
        $this->assertNotNull($trxLoaded->santri);
        $this->assertEquals('Santri Mau Dihapus', $trxLoaded->santri->nama);
    }

    public function test_spa_catch_all_route_shields_static_files_and_bot_scans(): void
    {
        // 1. Normal frontend SPA navigation should return 200 view
        $this->get('/dashboard')->assertStatus(200);
        $this->get('/kasir')->assertStatus(200);

        // 2. Static files or bot probes should NOT match SPA and return 404
        $this->get('/wp-login.php')->assertStatus(404);
        $this->get('/.env')->assertStatus(404);
        $this->get('/backup.sql')->assertStatus(404);
        $this->get('/favicon.ico')->assertStatus(404);
        $this->get('/build/assets/missing.js')->assertStatus(404);
    }

    public function test_auth_login_endpoints_have_rate_limiting(): void
    {
        // Hit 10 times with invalid credentials
        for ($i = 0; $i < 10; $i++) {
            $this->postJson('/api/v1/admin/login', [
                'username' => 'wronguser',
                'password' => 'wrongpass',
            ]);
        }

        // The 11th request must be throttled with HTTP 429
        $response = $this->postJson('/api/v1/admin/login', [
            'username' => 'wronguser',
            'password' => 'wrongpass',
        ]);

        $response->assertStatus(429);
    }
}

