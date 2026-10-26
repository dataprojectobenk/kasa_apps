<?php

namespace App\Http\Controllers;

use App\Models\Pengaturan;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;

class PengaturanController extends Controller
{
    /**
     * Dapatkan informasi metadata status PIN Otorisasi saat ini.
     * Hanya dapat diakses oleh user dengan role Manager ('m').
     */
    public function getPinInfo(Request $request)
    {
        if (Auth::user()->role !== 'm') {
            return response()->json([
                'status' => false,
                'pesan' => 'Akses ditolak! Menu pengaturan hanya untuk Manager/Admin.'
            ], 403);
        }

        $record = Pengaturan::getPinRecord();

        return response()->json([
            'status' => true,
            'data' => [
                'is_configured' => $record !== null,
                'updated_at' => $record?->updated_at?->toIso8601String(),
                'updated_by' => $record?->updater?->nama ?? 'Default Sistem (.env)',
                'keterangan' => 'PIN 6 digit untuk mengesahkan Penarikan Saldo Kebutuhan Mendesak (Tarik Tunai).'
            ]
        ]);
    }

    /**
     * Perbarui PIN Otorisasi dinamis dengan proteksi konfirmasi password admin.
     * Hanya dapat diakses oleh user dengan role Manager ('m').
     */
    public function updatePinOtorisasi(Request $request)
    {
        if (Auth::user()->role !== 'm') {
            return response()->json([
                'status' => false,
                'pesan' => 'Akses ditolak! Anda tidak memiliki izin untuk mengubah PIN Otorisasi.'
            ], 403);
        }

        $request->validate([
            'password_admin' => 'required|string',
            'pin_baru' => 'required|numeric|digits:6',
            'konfirmasi_pin' => 'required|same:pin_baru',
        ], [
            'password_admin.required' => 'Password akun login Anda saat ini wajib diisi untuk verifikasi keamanan.',
            'pin_baru.required' => 'PIN baru wajib diisi.',
            'pin_baru.numeric' => 'PIN harus berupa angka.',
            'pin_baru.digits' => 'PIN harus tepat 6 digit angka.',
            'konfirmasi_pin.required' => 'Konfirmasi PIN baru wajib diisi.',
            'konfirmasi_pin.same' => 'Konfirmasi PIN tidak cocok dengan PIN baru.',
        ]);

        // Verifikasi keamanan ganda: Password login admin saat ini wajib cocok
        if (!Hash::check($request->password_admin, Auth::user()->password)) {
            return response()->json([
                'status' => false,
                'pesan' => 'Password login Anda salah! Perubahan PIN otorisasi dibatalkan demi keamanan sistem.',
                'errors' => [
                    'password_admin' => ['Password login Anda salah! Perubahan PIN otorisasi dibatalkan demi keamanan sistem.']
                ]
            ], 422);
        }

        // Simpan PIN baru yang di-hash dengan Bcrypt & otomatis flush cache
        $record = Pengaturan::setPinOtorisasi($request->pin_baru, Auth::id());

        return response()->json([
            'status' => true,
            'pesan' => 'PIN Otorisasi berhasil diperbarui! PIN baru telah aktif seketika untuk Web POS dan BWA.',
            'data' => [
                'updated_at' => $record->updated_at->toIso8601String(),
                'updated_by' => Auth::user()->nama,
            ]
        ]);
    }
}
