<?php

namespace Tests\Feature;

use App\Models\Produk;
use App\Models\Santri;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProdukBarcodeTest extends TestCase
{
    use RefreshDatabase;

    private User $kasir;
    private Santri $santri;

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
            'nis' => '12345',
            'nama' => 'Muhammad Fatih',
            'tingkat_kelas' => '8A',
            'saldo' => 100000,
            'limit_trx' => 50000,
        ]);
    }

    public function test_can_create_and_update_product_with_factory_barcode(): void
    {
        // 1. Simpan produk baru dengan barcode pabrik
        $response = $this->postJson('/api/v1/admin/produk', [
            'deskripsi' => 'Susu Ultra Milk 200ml',
            'harga_beli' => 4500,
            'harga_jual' => 6000,
            'stok' => 50,
            'barcode' => '8992753123456',
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('status', 'true');

        $this->assertDatabaseHas('produks', [
            'deskripsi' => 'Susu Ultra Milk 200ml',
            'barcode' => '8992753123456',
        ]);

        $produk = Produk::where('barcode', '8992753123456')->first();
        $this->assertNotNull($produk);
        $this->assertNotEmpty($produk->kode);

        // 2. Cegah duplikasi barcode pabrik
        $resDuplicate = $this->postJson('/api/v1/admin/produk', [
            'deskripsi' => 'Susu Ultra Lain',
            'harga_beli' => 4500,
            'harga_jual' => 6000,
            'stok' => 10,
            'barcode' => '8992753123456',
        ]);
        $resDuplicate->assertStatus(422)
            ->assertJsonValidationErrors(['barcode']);

        // 3. Update produk barcode
        $resUpdate = $this->putJson("/api/v1/admin/produk/{$produk->id}", [
            'deskripsi' => 'Susu Ultra Milk Cokelat 200ml',
            'harga_beli' => 4800,
            'harga_jual' => 6500,
            'stok' => 45,
            'barcode' => '8992753999999',
        ]);
        $resUpdate->assertStatus(200);

        $this->assertDatabaseHas('produks', [
            'id' => $produk->id,
            'barcode' => '8992753999999',
            'deskripsi' => 'Susu Ultra Milk Cokelat 200ml',
        ]);
    }

    public function test_search_exact_match_by_factory_barcode(): void
    {
        $produk = Produk::create([
            'kode' => 'PRD-0088',
            'barcode' => '8998866200225',
            'deskripsi' => 'Indomie Goreng Spesial',
            'harga_beli' => 2500,
            'harga_jual' => 3500,
            'stok' => 100,
        ]);

        // Scan barcode fisik pabrik
        $response = $this->getJson('/api/v1/admin/produk/search?q=8998866200225');

        $response->assertStatus(200)
            ->assertJsonPath('status', true)
            ->assertJsonPath('tipe_hasil', 'exact')
            ->assertJsonPath('data.0.id', $produk->id)
            ->assertJsonPath('data.0.barcode', '8998866200225');
    }

    public function test_search_exact_match_by_system_kode(): void
    {
        $produk = Produk::create([
            'kode' => 'PRD-0099',
            'barcode' => '8991234567890',
            'deskripsi' => 'Teh Botol Sosro',
            'harga_beli' => 3000,
            'harga_jual' => 4000,
            'stok' => 50,
        ]);

        // Scan kode internal sistem
        $response = $this->getJson('/api/v1/admin/produk/search?q=PRD-0099');

        $response->assertStatus(200)
            ->assertJsonPath('status', true)
            ->assertJsonPath('tipe_hasil', 'exact')
            ->assertJsonPath('data.0.id', $produk->id)
            ->assertJsonPath('data.0.kode', 'PRD-0099');
    }

    public function test_search_partial_match_by_name_or_barcode(): void
    {
        Produk::create([
            'kode' => 'PRD-0101',
            'barcode' => '8993005111111',
            'deskripsi' => 'Wafer Tango Cokelat 110g',
            'harga_beli' => 6000,
            'harga_jual' => 8000,
            'stok' => 20,
        ]);

        Produk::create([
            'kode' => 'PRD-0102',
            'barcode' => '8993005222222',
            'deskripsi' => 'Wafer Tango Vanilla 110g',
            'harga_beli' => 6000,
            'harga_jual' => 8000,
            'stok' => 20,
        ]);

        // Cari dengan kata kunci "Tango"
        $resName = $this->getJson('/api/v1/admin/produk/search?q=Tango');
        $resName->assertStatus(200)
            ->assertJsonPath('status', true)
            ->assertJsonPath('tipe_hasil', 'list')
            ->assertJsonCount(2, 'data');

        // Cari dengan potongan barcode "3005"
        $resBarcode = $this->getJson('/api/v1/admin/produk/search?q=3005');
        $resBarcode->assertStatus(200)
            ->assertJsonPath('status', true)
            ->assertJsonPath('tipe_hasil', 'list');
    }

    public function test_pos_checkout_with_factory_barcode_product(): void
    {
        $produk = Produk::create([
            'kode' => 'PRD-0555',
            'barcode' => '8997001234567',
            'deskripsi' => 'Roti Aoka Cokelat',
            'harga_beli' => 2000,
            'harga_jual' => 3000,
            'stok' => 15,
        ]);

        // Kasir checkout item dengan kode produk atau barcode pabrik
        $response = $this->postJson('/api/v1/admin/transaksi', [
            'nis' => '12345',
            'items' => [
                [
                    'kode' => '8997001234567', // Scanner mengirim barcode pabrik
                    'jumlah' => 2,
                ]
            ]
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('status', true)
            ->assertJsonPath('data.transaksi.total', 6000)
            ->assertJsonPath('data.sisa_saldo', 94000);

        // Verifikasi stok berkurang
        $this->assertEquals(13, $produk->fresh()->stok);
    }

    public function test_import_json_with_barcode(): void
    {
        $importData = [
            [
                'deskripsi' => 'Biskuit Roma Kelapa 300g',
                'barcode' => '8991001002003',
                'harga_beli' => 8000,
                'harga_jual' => 10500,
                'stok' => 30,
            ],
            [
                'deskripsi' => 'Gorengan Tempe (Tanpa Barcode)',
                'harga_beli' => 800,
                'harga_jual' => 1000,
                'stok' => 50,
            ]
        ];

        $response = $this->postJson('/api/v1/admin/produk/import-json', [
            'data' => $importData
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('status', true);

        $this->assertDatabaseHas('produks', [
            'deskripsi' => 'Biskuit Roma Kelapa 300g',
            'barcode' => '8991001002003',
        ]);

        $this->assertDatabaseHas('produks', [
            'deskripsi' => 'Gorengan Tempe (Tanpa Barcode)',
            'barcode' => null,
        ]);
    }
}
