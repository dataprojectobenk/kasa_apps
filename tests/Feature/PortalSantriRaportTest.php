<?php

namespace Tests\Feature;

use App\Models\Santri;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request as HttpClientRequest;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PortalSantriRaportTest extends TestCase
{
    use RefreshDatabase;

    public function test_santri_bff_forwards_signed_request_to_akademik_using_authenticated_nis(): void
    {
        config([
            'services.akademik.base_url' => 'https://pesantren.mafatih.or.id/akademik/api/v1',
            'services.akademik.api_key' => 'kantin-portal-key',
            'services.akademik.api_secret' => 'kantin-portal-secret',
        ]);

        $santri = Santri::create([
            'nis' => '261099',
            'nama' => 'Santri BFF Test',
            'tingkat_kelas' => 12,
            'saldo' => 50000,
            'limit_trx' => 20000,
            'password' => Hash::make('secret123'),
        ]);

        Sanctum::actingAs($santri, ['santri']);

        Http::fake([
            'https://pesantren.mafatih.or.id/akademik/api/v1/portal-wali/santri/261099/raport*' => Http::response([
                'status' => true,
                'data' => [
                    'raport' => [
                        'santri' => ['nis' => '261099', 'nama_lengkap' => 'Santri BFF Test'],
                        'rekap' => ['peringkat' => 2],
                    ],
                    'available_semesters' => [
                        ['semester_id' => 1, 'tahun_ajaran' => '2025 - 2026', 'semester' => 'Ganjil'],
                    ],
                ],
            ], 200),
        ]);

        $this->getJson('/api/v1/santri/raport?semester_id=1')
            ->assertOk()
            ->assertJsonPath('status', true)
            ->assertJsonPath('data.raport.santri.nis', '261099')
            ->assertJsonPath('data.raport.rekap.peringkat', 2);

        Http::assertSent(function (HttpClientRequest $req): bool {
            $timestamp = $req->header('X-TIMESTAMP')[0] ?? '';
            $expectedSig = hash_hmac('sha256', "{$timestamp}.GET./api/v1/portal-wali/santri/261099/raport", 'kantin-portal-secret');

            return str_starts_with($req->url(), 'https://pesantren.mafatih.or.id/akademik/api/v1/portal-wali/santri/261099/raport')
                && ($req->header('X-API-KEY')[0] ?? '') === 'kantin-portal-key'
                && hash_equals($expectedSig, $req->header('X-SIGNATURE')[0] ?? '');
        });
    }

    public function test_santri_bff_gracefully_handles_akademik_unavailable_or_404(): void
    {
        config([
            'services.akademik.base_url' => 'http://127.0.0.1:8001/api/v1',
            'services.akademik.api_key' => 'kantin-portal-key',
            'services.akademik.api_secret' => 'kantin-portal-secret',
        ]);

        $santri = Santri::create([
            'nis' => '261100',
            'nama' => 'Santri Offline Test',
            'tingkat_kelas' => 10,
            'saldo' => 0,
            'limit_trx' => 10000,
            'password' => Hash::make('secret123'),
        ]);

        Sanctum::actingAs($santri, ['santri']);

        Http::fake([
            'http://127.0.0.1:8001/api/v1/portal-wali/santri/261100/raport*' => Http::response([
                'message' => 'Belum ada e-rapor yang dipublikasikan untuk santri ini.',
            ], 404),
            'http://127.0.0.1:8001/api/v1/portal-wali/santri/261100/semesters*' => Http::response(
                ['message' => 'Internal Server Error'],
                500,
            ),
        ]);

        $this->getJson('/api/v1/santri/raport')
            ->assertNotFound()
            ->assertJsonPath('status', false);

        $this->getJson('/api/v1/santri/raport/semesters')
            ->assertStatus(503)
            ->assertJsonPath('status', false);
    }
}
