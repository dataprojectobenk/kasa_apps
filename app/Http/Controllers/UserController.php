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
        if (!$user)
            return response()->json(['status' => false, 'pesan' => 'Username tidak terdaftar'], 401);

        if (Hash::check($request->input('password'), $user->password)) {
            $user->tokens()->delete();
            $token = $user->createToken('user-token', ['user'])->plainTextToken;
            return response()->json([
                'message' => 'login berhasil',
                'status' => 'true',
                'data' => [
                    'token' => $token,
                    'user' => $user,
                ]
            ], 201);
        }
        return response()->json(['message' => 'Password salah'], 401);
    }
    public function logout(Request $request)
    {
        $request->user()->tokens()->delete();
        return response()->json(['status' => true, 'message' => 'Logout berhasil'], 200);
    }

    public function me(Request $request)
    {
        return response()->json([
            'status' => true,
            'data' => $request->user(),
        ]);
    }

    public function index()
    {
        $users = User::latest()->get();
        return response()->json(['status' => true, 'data' => $users]);
    }
    public function store(Request $request)
    {
        // return $request->nama;
        $request->validate([
            'nama' => 'required|string|max:255',
            'username' => 'required|string|unique:users,username',
            'role' => 'required|in:m,k'
        ]);


        $user = User::create([
            'nama' => $request->nama,
            'username' => $request->username,
            'role' => $request->role,
            'password' => Hash::make('password123')
        ]);

        return response()->json(['status' => true, 'data' => $user, 'pesan' => 'Pengguna berhasil disimpan'], 201);
    }

    public function update(Request $request, int $id)
    {
        $user = User::findOrFail($id);

        $request->validate([
            'nama' => 'required|string|max:255',
            'username' => 'required|string|unique:users,username,' . $user->id,
            'role' => 'required|in:m,k' // Password opsional saat update
        ]);

        $user->nama = $request->nama;
        $user->username = $request->username;
        $user->role = $request->role;

        if ($request->filled('password')) {
            $user->password = Hash::make($request->password);
        }

        $user->save();

        return response()->json(['status' => true, 'pesan' => 'Data pengguna berhasil diperbarui.']);
    }
    public function destroy(Request $request, int $id)
    {

        User::findOrFail($id)->delete();
        return response()->json(['status' => true, 'pesan' => 'Pengguna berhasil dihapus.']);
    }

    public function changePassword(Request $request)
    {
        // 1. Validasi Input
        $request->validate([
            'password_lama' => 'required',
            'password_baru' => 'required|min:6|confirmed', // Wajib ada input 'password_baru_confirmation' dari React
        ], [
            'password_lama.required' => 'Password lama wajib diisi.',
            'password_baru.required' => 'Password baru wajib diisi.',
            'password_baru.min' => 'Password baru minimal 6 karakter.',
            'password_baru.confirmed' => 'Konfirmasi password baru tidak cocok.'
        ]);

        $user = $request->user();

        // 2. Cek kecocokan password lama dengan di database
        if (!Hash::check($request->password_lama, $user->password)) {
            return response()->json([
                'status' => false,
                'pesan' => 'Password lama yang Anda masukkan salah.'
            ], 400); // 400 Bad Request
        }

        // 3. Eksekusi Perubahan Password
        $user->password = Hash::make($request->password_baru);
        $user->save();

        return response()->json([
            'status' => true,
            'pesan' => 'Password berhasil diperbarui. Silakan gunakan password baru untuk login selanjutnya.'
        ]);
    }

    public function resetPassword(int $id)
    {


        $user = User::findOrFail($id);
        $user->password = Hash::make('password123'); // Kembalikan ke default
        $user->save();

        return response()->json(['status' => true, 'pesan' => 'Password pengguna ' . $user->nama . ' berhasil direset menjadi "password123".']);
    }
}
