<?php

namespace Database\Seeders;

use App\Helpers\CodeGenerator;
use App\Models\Produk;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class ProdukSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $products = [
            ['deskripsi' => 'Indomie Goreng', 'harga_beli' => 2800, 'harga_jual' => 3500, 'stok' => 150],
            ['deskripsi' => 'Indomie Soto', 'harga_beli' => 2800, 'harga_jual' => 3500, 'stok' => 120],
            ['deskripsi' => 'Teh Botol Sosro', 'harga_beli' => 4000, 'harga_jual' => 5000, 'stok' => 90],
            ['deskripsi' => 'Air Mineral 600ml', 'harga_beli' => 2000, 'harga_jual' => 3000, 'stok' => 200],
            ['deskripsi' => 'Roti Coklat', 'harga_beli' => 3500, 'harga_jual' => 5000, 'stok' => 80],
            ['deskripsi' => 'Susu Ultra Milk 250ml', 'harga_beli' => 5000, 'harga_jual' => 6500, 'stok' => 70],
            ['deskripsi' => 'Chitato Sapi Panggang', 'harga_beli' => 7000, 'harga_jual' => 8500, 'stok' => 50],
            ['deskripsi' => 'Qtela Singkong', 'harga_beli' => 5500, 'harga_jual' => 7000, 'stok' => 60],
            ['deskripsi' => 'SilverQueen Mini', 'harga_beli' => 9000, 'harga_jual' => 11000, 'stok' => 40],
            ['deskripsi' => 'Good Day Cappuccino', 'harga_beli' => 2500, 'harga_jual' => 3500, 'stok' => 100],
            ['deskripsi' => 'Roma Kelapa', 'harga_beli' => 4500, 'harga_jual' => 5500, 'stok' => 90],
            ['deskripsi' => 'Oreo Vanilla', 'harga_beli' => 6000, 'harga_jual' => 7500, 'stok' => 60],
            ['deskripsi' => 'Pocari Sweat', 'harga_beli' => 6000, 'harga_jual' => 8000, 'stok' => 50],
            ['deskripsi' => 'Mizone', 'harga_beli' => 4500, 'harga_jual' => 6000, 'stok' => 70],
            ['deskripsi' => 'Pulpy Orange', 'harga_beli' => 5500, 'harga_jual' => 7000, 'stok' => 65],
            ['deskripsi' => 'Le Minerale 1.5L', 'harga_beli' => 4500, 'harga_jual' => 6000, 'stok' => 40],
            ['deskripsi' => 'Nabati Wafer', 'harga_beli' => 1800, 'harga_jual' => 2500, 'stok' => 150],
            ['deskripsi' => 'Taro Net', 'harga_beli' => 4500, 'harga_jual' => 6000, 'stok' => 80],
            ['deskripsi' => 'Nextar Brownies', 'harga_beli' => 2000, 'harga_jual' => 3000, 'stok' => 120],
            ['deskripsi' => 'Aqua Gelas', 'harga_beli' => 600, 'harga_jual' => 1000, 'stok' => 500],
        ];
        foreach($products as $product){
            Produk::create([
                'deskripsi'=> $product['deskripsi'],
                'harga_beli'=> $product['harga_beli'],
                'harga_jual'=> $product['harga_jual'],
                'stok'=> $product['stok'],
                'kode'=> CodeGenerator::produkKodeGenerator(4),
            ]);
        }
    }
}
