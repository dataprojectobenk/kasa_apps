<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AuthTokenTest extends TestCase
{
    use RefreshDatabase;

    public function test_unauthenticated_request_returns_401(): void
    {
        $response = $this->getJson('/api/v1/admin/me');
        $response->assertStatus(401);
    }

    public function test_invalid_token_returns_401(): void
    {
        $response = $this->withHeaders([
            'Authorization' => 'Bearer invalid_fake_token_12345',
        ])->getJson('/api/v1/admin/me');

        $response->assertStatus(401);
    }

    public function test_valid_token_returns_user_data(): void
    {
        $user = User::create([
            'nama' => 'Staff Kasir',
            'username' => 'staff123',
            'role' => 'k',
            'password' => bcrypt('password123'),
        ]);

        Sanctum::actingAs($user, ['user']);

        $response = $this->getJson('/api/v1/admin/me');

        $response->assertStatus(200)
            ->assertJson([
                'status' => true,
                'data' => [
                    'username' => 'staff123',
                    'nama' => 'Staff Kasir',
                ],
            ]);
    }
}

