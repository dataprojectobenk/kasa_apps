<?php

namespace Tests\Feature;

use App\Models\Pembelian;
use App\Models\Produk;
use App\Models\Santri;
use App\Models\TopupHistory;
use App\Models\Transaksi;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class BackupExportAndReliabilityTest extends TestCase
{
    use RefreshDatabase;

    private User $manager;

    protected function setUp(): void
    {
        parent::setUp();

        $this->manager = User::create([
            'nama' => 'Manager Test',
            'username' => 'managertest',
            'role' => 'm',
            'password' => bcrypt('secret123'),
        ]);

        Sanctum::actingAs($this->manager, ['user']);
    }

    public function test_backup_summary_returns_complete_table_counts(): void
    {
        Santri::create(['nis' => '101', 'nama' => 'Santri A', 'saldo' => 50000]);
        Produk::create(['kode' => 'BRG1', 'deskripsi' => 'Buku', 'harga_beli' => 3000, 'harga_jual' => 5000, 'stok' => 10]);

        $response = $this->getJson('/api/v1/admin/backup/summary');

        $response->assertStatus(200)
            ->assertJson([
                'status' => true,
                'data' => [
                    'santri_count' => 1,
                    'produk_count' => 1,
                    'total_saldo_mengendap' => 50000,
                ]
            ]);
    }

    public function test_backup_export_data_returns_all_datasets_cleanly(): void
    {
        $santri = Santri::create(['nis' => '201', 'nama' => 'Santri Export', 'saldo' => 80000]);
        $produk = Produk::create(['kode' => 'PRD1', 'deskripsi' => 'Pensil', 'harga_beli' => 1000, 'harga_jual' => 2000, 'stok' => 20]);

        Transaksi::create([
            'kode_trx' => 'TRX-EXP-001',
            'santri_id' => $santri->id,
            'pengguna_id' => $this->manager->id,
            'total' => 2000,
            'status' => 'PAID',
            'tanggal' => now(),
        ]);

        TopupHistory::create([
            'santri_id' => $santri->id,
            'pengguna_id' => $this->manager->id,
            'nominal' => 50000,
            'status' => 'Berhasil',
            'tanggal' => now(),
        ]);

        Pembelian::create([
            'kode_trx' => 'PB-EXP-001',
            'pengguna_id' => $this->manager->id,
            'total' => 20000,
            'status' => 'completed',
            'tanggal' => now(),
        ]);

        $response = $this->getJson('/api/v1/admin/backup/export?type=all');

        $response->assertStatus(200)
            ->assertJson([
                'status' => true,
                'type' => 'all',
            ])
            ->assertJsonStructure([
                'status',
                'type',
                'data' => [
                    'santri',
                    'transaksi',
                    'topup',
                    'produk',
                    'pembelian',
                ]
            ]);

        $this->assertCount(1, $response->json('data.santri'));
        $this->assertCount(1, $response->json('data.transaksi'));
        $this->assertCount(1, $response->json('data.topup'));
        $this->assertCount(1, $response->json('data.produk'));
        $this->assertCount(1, $response->json('data.pembelian'));
    }

    public function test_idempotency_prevents_duplicate_checkout_submissions(): void
    {
        $santri = Santri::create(['nis' => '301', 'nama' => 'Santri Idem', 'saldo' => 100000, 'limit_trx' => 50000]);
        $produk = Produk::create(['kode' => 'IDEM1', 'deskripsi' => 'Roti', 'harga_beli' => 2000, 'harga_jual' => 3000, 'stok' => 10]);

        $key = 'idem-unique-key-123';

        $payload = [
            'nis' => $santri->nis,
            'idempotency_key' => $key,
            'is_insidental' => false,
            'items' => [
                ['kode' => 'IDEM1', 'jumlah' => 1]
            ]
        ];

        // First attempt succeeds
        $res1 = $this->postJson('/api/v1/admin/transaksi', $payload);
        $res1->assertStatus(201)
            ->assertJson(['status' => true]);

        // Second attempt with exact same key immediately rejects with 429
        $res2 = $this->postJson('/api/v1/admin/transaksi', $payload);
        $res2->assertStatus(429)
            ->assertJson([
                'status' => false,
                'pesan' => 'Transaksi sedang diproses atau sudah terkirim. Mohon tunggu sebentar.'
            ]);
    }

    public function test_backup_database_sql_streams_valid_sql_dump(): void
    {
        Santri::create(['nis' => '401', 'nama' => 'Santri SQL', 'saldo' => 75000]);
        Produk::create(['kode' => 'SQLPRD', 'deskripsi' => 'Barang SQL', 'harga_beli' => 5000, 'harga_jual' => 8000, 'stok' => 15]);

        $response = $this->get('/api/v1/admin/backup/database-sql');

        $response->assertStatus(200)
            ->assertHeader('content-type', 'application/sql; charset=UTF-8');

        $content = $response->streamedContent();

        $this->assertStringContainsString('-- BACKUP DATABASE', $content);
        $this->assertStringContainsString('santris', $content);
        $this->assertStringContainsString('produks', $content);
        $this->assertStringContainsString('Santri SQL', $content);
        $this->assertStringContainsString('SQLPRD', $content);
    }
}

