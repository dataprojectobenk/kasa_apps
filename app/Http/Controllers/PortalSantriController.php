<?php

namespace App\Http\Controllers;

use App\Models\Santri;
use App\Models\Transaksi;
use App\Services\AkademikRaportGateway;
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
        $limit = (int) $request->input('limit', 50);

        $transaksiQuery = Transaksi::where('santri_id', $user->id)
            ->select('id', 'kode_trx', 'total as nominal', 'is_insidental', 'keterangan_insidental', 'saldo_akhir', 'created_at')
            ->latest('created_at');

        $topupQuery = \App\Models\TopupHistory::where('santri_id', $user->id)
            ->where('status', 'Berhasil')
            ->select('id', 'id as kode_trx', 'nominal', 'saldo_akhir', 'created_at')
            ->latest('created_at');

        if ($request->filled('bulan') && $request->filled('tahun')) {
            $transaksiQuery->whereMonth('created_at', $request->bulan)->whereYear('created_at', $request->tahun);
            $topupQuery->whereMonth('created_at', $request->bulan)->whereYear('created_at', $request->tahun);
        } else {
            $transaksiQuery->limit($limit);
            $topupQuery->limit($limit);
        }

        $transaksi = $transaksiQuery->get()
            ->map(function ($item) {
                $item->jenis = 'keluar';
                $item->keterangan = !$item->is_insidental ? 'Belanja Kantin' : $item->keterangan_insidental;
                return $item;
            });

        $topup = $topupQuery->get()
            ->map(function ($item) {
                $item->jenis = 'masuk';
                $item->keterangan = 'Top Up Saldo';
                $item->kode_trx = 'TU-' . str_pad($item->id, 5, '0', STR_PAD_LEFT);
                return $item;
            });

        $mutasi = $transaksi->concat($topup)->sortByDesc('created_at')->values();

        return response()->json(['status' => true, 'data' => ['data' => $mutasi]]);
    }

    public function showHistory(Request $request,int $id)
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

    public function updateLimit(Request $request)
    {
        $request->validate([
            'limit_trx' => 'required|numeric|min:0'
        ], [
            'limit_trx.min' => 'Limit transaksi tidak boleh kurang dari Rp 0.'
        ]);

        $user = $request->user();
        $user->limit_trx = $request->limit_trx;
        $user->save();

        return response()->json([
            'status' => true,
            'message' => 'Limit transaksi harian berhasil diperbarui.',
            'data' => ['limit_trx' => $user->limit_trx]
        ]);
    }

    public function raportSemesters(Request $request, AkademikRaportGateway $gateway)
    {
        $nis = trim((string) ($request->user()?->nis ?? ''));
        if ($nis === '') {
            return response()->json([
                'status' => false,
                'message' => 'NIS santri belum terhubung pada akun ini.',
            ], 422);
        }

        $result = $gateway->fetchSemesters($nis);

        if (! $result['ok']) {
            return response()->json([
                'status' => false,
                'message' => $result['message'],
            ], $result['status_code']);
        }

        return response()->json([
            'status' => true,
            'data' => $result['data'],
        ]);
    }

    public function raportDetail(Request $request, AkademikRaportGateway $gateway)
    {
        $nis = trim((string) ($request->user()?->nis ?? ''));
        if ($nis === '') {
            return response()->json([
                'status' => false,
                'message' => 'NIS santri belum terhubung pada akun ini.',
            ], 422);
        }

        $semesterId = $request->integer('semester_id') ?: null;
        $result = $gateway->fetchRaport($nis, $semesterId);

        if (! $result['ok']) {
            return response()->json([
                'status' => false,
                'message' => $result['message'],
            ], $result['status_code']);
        }

        return response()->json([
            'status' => true,
            'data' => $result['data'],
        ]);
    }
}