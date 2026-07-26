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

        $user = User::where('username', $request->username)->first();
        if (!$user) return response()->json(['status'=>false,'pesan'=>'Username tidak terdaftar'],401);

        if (Hash::check($request->input('password'),$user->password)) {
            $user->tokens()->delete();
            $token = $user->createToken('user-token',['user'])->plainTextToken;
            return response()->json(['message' => 'login berhasil', 'status' => 'true', 'data' =>[
                'token'=> $token,
                'user'=>$user,
            ]], 201);
        }
        return response()->json(['message' => 'Password salah'], 401);
    }
    public function logout(Request $request)
    {
        $request->user()->tokens()->delete();
        return response()->json(['status' => true, 'message' => 'Logout berhasil'], 200);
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

        return response()->json(['status' => true, 'data' => $user, 'message' => 'Pengguna berhasil disimpan'], 201);
    }

    public function update(Request $request, int $id)
    {
        $user = User::find($id);
        if (!$user)
            return response()->json(['status' => false, 'message' => 'Pengguna tidak ditemukan'], 205);

        // cek ketersediaan username
        $cek = User::where('id', '<>', $id)->where('username', $request->username)->first();
        if ($cek)
            return response()->json(['status' => false, 'message' => 'Username tidak tersedia'], 205);

        $user->update($request->all());
        return response()->json(['status' => true, 'data' => $user, 'message' => 'Pengguna berhasil disimpan'], 201);
    }
    public function destroy(Request $request,int $id)
    {
        $user = User::find($id);
        if (!$user)
            return response()->json(['status' => false, 'message' => 'Pengguna tidak ditemukan'], 205);
        $user->delete();
        return response()->json(['status' => true, 'data' => $user, 'message' => 'Pengguna berhasil dihapus'], 202);
    }
}
