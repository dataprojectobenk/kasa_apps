<?php

namespace Database\Seeders;

use App\Models\Santri;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class SantriSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $santri = [
            ['nis'=>'240001','nama'=>'Ahmad Fauzi'],
            ['nis'=>'240002','nama'=>'Muhammad Rizki'],
            ['nis'=>'240003','nama'=>'Abdul Aziz'],
            ['nis'=>'240004','nama'=>'Fajar Ramadhan'],
            ['nis'=>'240005','nama'=>'Yusuf Maulana'],
            ['nis'=>'240006','nama'=>'Ali Imron'],
            ['nis'=>'240007','nama'=>'Bagas Pratama'],
            ['nis'=>'240008','nama'=>'Dimas Saputra'],
            ['nis'=>'240009','nama'=>'Fikri Hidayat'],
            ['nis'=>'240010','nama'=>'Hafidz Rahman'],
            ['nis'=>'240011','nama'=>'Ilham Maulana'],
            ['nis'=>'240012','nama'=>'Junaedi'],
            ['nis'=>'240013','nama'=>'Khoirul Anam'],
            ['nis'=>'240014','nama'=>'Lukman Hakim'],
            ['nis'=>'240015','nama'=>'Miftahul Huda'],
            ['nis'=>'240016','nama'=>'Naufal Akbar'],
            ['nis'=>'240017','nama'=>'Rizky Firmansyah'],
            ['nis'=>'240018','nama'=>'Syahrul Ramadhan'],
            ['nis'=>'240019','nama'=>'Taufik Hidayat'],
            ['nis'=>'240020','nama'=>'Wildan Maulana'],
        ];

        foreach ($santri as $index => $item) {

            Santri::create([
                'nis'        => $item['nis'],
                'rfid_tag'   => 'RFID'.str_pad($index + 1, 4, '0', STR_PAD_LEFT),
                'nama'       => $item['nama'],
                'saldo'      => rand(50000, 300000),
                'pin'        => Hash::make('123456'),
                'password'   => Hash::make('password'),
                'limit_trx'  => 50000,
                'total_trx'  => 0,
            ]);
        }
    }
}
