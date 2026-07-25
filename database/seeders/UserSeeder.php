<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $users=[
            ["nama"=>"admin","username"=>"admin","password"=>Hash::make("1234"),"role"=> "m"],
            ["nama"=>"kasir","username"=>"kasir","password"=>Hash::make("1234"),"role"=> "m"],
        ];
        foreach ($users as $user) {
            User::create($user);
        }
    }
}
