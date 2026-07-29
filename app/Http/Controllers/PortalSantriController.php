<?php

namespace App\Http\Controllers;

use App\Models\Santri;
use App\Models\Transaksi;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class PortalSantriController extends Controller
{
    public function login(Request $request)
    {
        $request->validate([
            'nis' => 'required',
            'password' => 'required',
        ]);

        $santri = Santri::where('nis', $request->nis)->first();
        if (!$santri) {
            return response()->json(['status' => false, 'message' => 'NIS tidak terdaftar'], 401);
        }

        if (Hash::check($request->password, $santri->password)) {
            $santri->tokens()->delete();
            $token = $santri->createToken("user-santri", ["santri"])->plainTextToken;

            return response()->json([
                'status' => true,
                'data' => [
                    'token' => $token,
                    'user' => $santri,
                ]
            ]);
        }

        // HTTP 401 Unauthorized agar frontend gampang menangkap error
        return response()->json(['status' => false, 'message' => 'Password tidak sesuai'], 401);
    }

    public function logout(Request $request)
    {
        $request->user()->tokens()->delete();
        return response()->json(['status' => true, 'message' => 'Berhasil logout']);
    }

    public function profile(Request $request)
    {
        return response()->json([
            'status' => true,
            'data' => $request->user()
        ]);
    }

    public function saldo(Request $request)
    {
        $user = $request->user();
        return response()->json([
            'status' => true,
            'data' => [
                'saldo' => $user->saldo,
                'limit_trx' => $user->limit_trx
            ]
        ]);
    }

    public function history(Request $request)
    {
        $user = $request->user();

        // Mengambil riwayat belanja di koperasi
        $transaksi = Transaksi::where('santri_id', $user->id)
            ->latest()
            ->paginate(10);

        return response()->json(['status' => true, 'data' => $transaksi]);
    }

    public function showHistory(Request $request, $id)
    {
        $transaksi = Transaksi::with('detail.produk:id,kode,deskripsi')
            ->where('santri_id', $request->user()->id)
            ->where('id', $id)
            ->first();

        if (!$transaksi) {
            return response()->json(['status' => false, 'message' => 'Transaksi tidak ditemukan'], 404);
        }

        return response()->json(['status' => true, 'data' => $transaksi]);
    }

    public function updatePassword(Request $request)
    {
        $request->validate([
            'password_lama' => 'required',
            'password_baru' => 'required|min:6|confirmed', // Pastikan form frontend mengirim 'password_baru_confirmation'
        ]);

        $user = $request->user();

        // Validasi password lama
        if (!Hash::check($request->password_lama, $user->password)) {
            return response()->json(['status' => false, 'message' => 'Password lama tidak sesuai.'], 400);
        }

        // Update password baru
        $user->password = Hash::make($request->password_baru);
        $user->save();

        // (Opsional) Revoke semua token agar orang tua harus login ulang di device lain
        $user->tokens()->delete();

        return response()->json(['status' => true, 'message' => 'Password berhasil diperbarui. Silakan login kembali.']);
    }
}