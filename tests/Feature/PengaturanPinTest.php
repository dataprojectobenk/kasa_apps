<?php

namespace Tests\Feature;

use App\Models\Pengaturan;
use App\Models\Santri;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PengaturanPinTest extends TestCase
{
    use RefreshDatabase;

    private User $manager;
    private User $kasir;
    private Santri $santri;

    protected function setUp(): void
    {
        parent::setUp();
        Cache::flush();

        $this->manager = User::create([
            'nama' => 'Pak Manager',
            'username' => 'manager1',
            'role' => 'm',
            'password' => bcrypt('ManagerSecret123!'),
        ]);

        $this->kasir = User::create([
            'nama' => 'Petugas Kasir',
            'username' => 'kasir1',
            'role' => 'k',
            'password' => bcrypt('KasirSecret123!'),
        ]);

        $this->santri = Santri::create([
            'nis' => '12345',
            'nama' => 'Ahmad Fatih',
            'tingkat_kelas' => '8A',
            'saldo' => 50000,
            'limit_trx' => 20000,
        ]);
    }

    public function test_kasir_cannot_view_or_update_pin(): void
    {
        Sanctum::actingAs($this->kasir, ['user']);

        $resGet = $this->getJson('/api/v1/admin/pengaturan/pin-info');
        $resGet->assertStatus(403);

        $resPost = $this->postJson('/api/v1/admin/pengaturan/pin-otorisasi', [
            'password_admin' => 'KasirSecret123!',
            'pin_baru' => '888999',
            'konfirmasi_pin' => '888999',
        ]);
        $resPost->assertStatus(403);
    }

    public function test_manager_can_view_pin_info(): void
    {
        Sanctum::actingAs($this->manager, ['user']);

        $response = $this->getJson('/api/v1/admin/pengaturan/pin-info');
        $response->assertStatus(200)
            ->assertJsonPath('status', true)
            ->assertJsonStructure([
                'status',
                'data' => [
                    'is_configured',
                    'updated_at',
                    'updated_by',
                    'keterangan',
                ]
            ]);
    }

    public function test_manager_cannot_update_pin_with_wrong_password(): void
    {
        Sanctum::actingAs($this->manager, ['user']);

        $response = $this->postJson('/api/v1/admin/pengaturan/pin-otorisasi', [
            'password_admin' => 'WrongPassword!',
            'pin_baru' => '999888',
            'konfirmasi_pin' => '999888',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['password_admin']);
    }

    public function test_manager_cannot_update_pin_with_invalid_format(): void
    {
        Sanctum::actingAs($this->manager, ['user']);

        // Test non-6-digits
        $res1 = $this->postJson('/api/v1/admin/pengaturan/pin-otorisasi', [
            'password_admin' => 'ManagerSecret123!',
            'pin_baru' => '1234',
            'konfirmasi_pin' => '1234',
        ]);
        $res1->assertStatus(422)
            ->assertJsonValidationErrors(['pin_baru']);

        // Test mismatch confirmation
        $res2 = $this->postJson('/api/v1/admin/pengaturan/pin-otorisasi', [
            'password_admin' => 'ManagerSecret123!',
            'pin_baru' => '123456',
            'konfirmasi_pin' => '654321',
        ]);
        $res2->assertStatus(422)
            ->assertJsonValidationErrors(['konfirmasi_pin']);
    }

    public function test_manager_can_update_pin_successfully(): void
    {
        Sanctum::actingAs($this->manager, ['user']);

        $response = $this->postJson('/api/v1/admin/pengaturan/pin-otorisasi', [
            'password_admin' => 'ManagerSecret123!',
            'pin_baru' => '789123',
            'konfirmasi_pin' => '789123',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('status', true);

        // Verify in database
        $this->assertDatabaseHas('pengaturans', [
            'kunci' => 'pin_otorisasi',
            'updated_by' => $this->manager->id,
        ]);

        // Verify with helper
        $this->assertTrue(Pengaturan::verifyPin('789123'));
        $this->assertFalse(Pengaturan::verifyPin('123456'));
    }

    public function test_tarik_saldo_works_with_new_pin_and_rejects_old(): void
    {
        // 1. Manager updates PIN
        Sanctum::actingAs($this->manager, ['user']);
        $this->postJson('/api/v1/admin/pengaturan/pin-otorisasi', [
            'password_admin' => 'ManagerSecret123!',
            'pin_baru' => '654321',
            'konfirmasi_pin' => '654321',
        ]);

        // 2. Kasir tries to withdraw with old default PIN (should fail)
        Sanctum::actingAs($this->kasir, ['user']);
        $oldRes = $this->postJson('/api/v1/admin/tarik-saldo', [
            'nis' => '12345',
            'nominal' => 10000,
            'keterangan' => 'Tarik uang saku darurat',
            'pin_otorisasi' => '123456',
        ]);
        $oldRes->assertStatus(403);

        // 3. Kasir withdraws with new PIN (should succeed)
        $newRes = $this->postJson('/api/v1/admin/tarik-saldo', [
            'nis' => '12345',
            'nominal' => 10000,
            'keterangan' => 'Tarik uang saku darurat',
            'pin_otorisasi' => '654321',
        ]);
        $newRes->assertStatus(201)
            ->assertJsonPath('status', true);
    }

    public function test_bwa_tarik_saldo_works_with_new_pin(): void
    {
        // 1. Manager updates PIN
        Sanctum::actingAs($this->manager, ['user']);
        $this->postJson('/api/v1/admin/pengaturan/pin-otorisasi', [
            'password_admin' => 'ManagerSecret123!',
            'pin_baru' => '999111',
            'konfirmasi_pin' => '999111',
        ]);

        // 2. BWA tarik saldo with wrong PIN
        Sanctum::actingAs($this->kasir, ['user']);
        $wrongRes = $this->postJson('/api/v1/admin/bwa/tarik-saldo', [
            'nis' => '12345',
            'nominal' => 15000,
            'keterangan' => 'Tarik BWA darurat',
            'jenis_transaksi' => 'TARIK_TUNAI',
            'pin_otorisasi' => '123456',
        ]);
        $wrongRes->assertStatus(403);

        // 3. BWA tarik saldo with correct new PIN
        $correctRes = $this->postJson('/api/v1/admin/bwa/tarik-saldo', [
            'nis' => '12345',
            'nominal' => 15000,
            'keterangan' => 'Tarik BWA darurat',
            'jenis_transaksi' => 'TARIK_TUNAI',
            'pin_otorisasi' => '999111',
        ]);
        $correctRes->assertStatus(201)
            ->assertJsonPath('status', true);
    }
}
