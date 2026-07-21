<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;

class UserController extends Controller
{
    public function login(Request $request)
    {
        $request->validate(['username' => 'required', 'password' => 'required']);

        $credential = $request->only(['username', 'password']);

        if (Auth::attempt($credential)) {
            Auth::user()->tokens()->delete();
            $token = Auth::user()->createToken($request->username)->plainTextToken;
            return response()->json(['pesan' => 'login berhasil', 'status' => 'true', 'token' => $token], 201);
        }
        return response()->json(['pesan' => 'gagal login'], 401);
    }
    public function logout(Request $request)
    {
        Auth::user()->tokens()->delete();
        return response()->json(['status' => true, 'pesan' => 'Logout berhasil'], 200);
    }
    public function store(Request $request)
    {
        // return $request->nama;
        $request->validate([
            'nama' => 'required',
            'username' => 'required|unique:users',
            'role' => 'required'
        ]);


        $user = User::create([
            'nama' => $request->nama,
            'username' => $request->username,
            'role' => $request->role,
            'password' => Hash::make('12345')
        ]);

        return response()->json(['status' => true, 'data' => $user, 'pesan' => 'Pengguna berhasil disimpan'], 201);
    }

    public function update(Request $request, $id)
    {
        $user = User::find($id);
        if (!$user)
            return response()->json(['status' => false, 'pesan' => 'Pengguna tidak ditemukan'], 205);

        // cek ketersediaan username
        $cek = User::where('id', '<>', $id)->where('username', $request->username)->first();
        if ($cek)
            return response()->json(['status' => false, 'pesan' => 'Username tidak tersedia'], 205);

        $user->update($request->all());
        return response()->json(['status' => true, 'data' => $user, 'pesan' => 'Pengguna berhasil disimpan'], 201);
    }
    public function destroy(Request $request, $id)
    {
        $user = User::find($id);
        if (!$user)
            return response()->json(['status' => false, 'pesan' => 'Pengguna tidak ditemukan'], 205);
        $user->delete();
        return response()->json(['status' => true, 'data' => $user, 'pesan' => 'Pengguna berhasil dihapus'], 202);
    }
}
