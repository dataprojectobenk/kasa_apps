<?php

namespace Tests\Feature;

use App\Models\Santri;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SantriReconciliationTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::create([
            'nama' => 'Admin Test',
            'username' => 'admintest',
            'role' => 'a',
            'password' => bcrypt('secret123'),
        ]);

        Sanctum::actingAs($this->admin, ['user']);
    }

    public function test_santri_index_returns_bank_reconciliation_aggregates(): void
    {
        Santri::create([
            'nis' => '1001',
            'nama' => 'Santri Ahmad',
            'tingkat_kelas' => '7A',
            'saldo' => 150000,
            'limit_trx' => 20000,
        ]);

        Santri::create([
            'nis' => '1002',
            'nama' => 'Santri Budi',
            'tingkat_kelas' => '7B',
            'saldo' => 250000,
            'limit_trx' => 25000,
        ]);

        Santri::create([
            'nis' => '1003',
            'nama' => 'Santri Cecep',
            'tingkat_kelas' => '8A',
            'saldo' => 100000,
            'limit_trx' => 20000,
        ]);

        $response = $this->getJson('/api/v1/admin/santri');

        $response->assertStatus(200)
            ->assertJson([
                'status' => true,
                'ringkasan' => [
                    'total_saldo_mengendap' => 500000,
                    'total_santri_aktif' => 3,
                    'total_saldo_filtered' => 500000,
                ],
            ]);
    }

    public function test_santri_index_supports_per_page_all_to_display_all_records(): void
    {
        for ($i = 1; $i <= 15; $i++) {
            Santri::create([
                'nis' => 'NIS-' . str_pad((string) $i, 4, '0', STR_PAD_LEFT),
                'nama' => 'Santri ' . $i,
                'saldo' => 50000,
                'limit_trx' => 20000,
            ]);
        }

        // 1. Default: per_page=10 -> last_page=2
        $resDefault = $this->getJson('/api/v1/admin/santri');
        $resDefault->assertStatus(200)
            ->assertJsonPath('data.per_page', 10)
            ->assertJsonPath('data.last_page', 2)
            ->assertJsonPath('data.total', 15);

        // 2. per_page=all -> all 15 in 1 page
        $resAll = $this->getJson('/api/v1/admin/santri?per_page=all');
        $resAll->assertStatus(200)
            ->assertJsonPath('data.per_page', 15)
            ->assertJsonPath('data.last_page', 1)
            ->assertJsonPath('data.total', 15);
        $this->assertCount(15, $resAll->json('data.data'));
    }

    public function test_santri_index_searches_across_multiple_fields_and_calculates_filtered_saldo(): void
    {
        Santri::create([
            'nis' => '9901',
            'nama' => 'Ahmad Fauzi',
            'tingkat_kelas' => '9A',
            'rfid_tag' => 'TAG-FAUZI',
            'saldo' => 120000,
        ]);

        Santri::create([
            'nis' => '9902',
            'nama' => 'Budi Santoso',
            'tingkat_kelas' => '9B',
            'rfid_tag' => 'TAG-BUDI',
            'saldo' => 80000,
        ]);

        // Search by kelas '9A'
        $resKelas = $this->getJson('/api/v1/admin/santri?cari=9A');
        $resKelas->assertStatus(200)
            ->assertJsonPath('data.total', 1)
            ->assertJsonPath('data.data.0.nama', 'Ahmad Fauzi')
            ->assertJsonPath('ringkasan.total_saldo_mengendap', 200000)
            ->assertJsonPath('ringkasan.total_saldo_filtered', 120000);

        // Search by RFID 'TAG-BUDI'
        $resRfid = $this->getJson('/api/v1/admin/santri?cari=TAG-BUDI');
        $resRfid->assertStatus(200)
            ->assertJsonPath('data.total', 1)
            ->assertJsonPath('data.data.0.nama', 'Budi Santoso');
    }
}

