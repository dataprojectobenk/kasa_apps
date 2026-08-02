<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

class LaporanController extends Controller
{
    public function laporanBulanan(Request $request)
    {
        // Default ke bulan dan tahun saat ini jika tidak ada filter
        $bulan = $request->bulan ?? date('m');
        $tahun = $request->tahun ?? date('Y');

        // 1. Total Penjualan Kantin (Uang keluar dari saldo santri)
        // Asumsi Anda memiliki model Transaksi yang mencatat belanja santri
        $totalPenjualan = \App\Models\Transaksi::whereMonth('created_at', $bulan)
            ->whereYear('created_at', $tahun)
            ->sum('total');

        // 2. Total Top Up / Uang Masuk (Hanya yang statusnya Berhasil)
        $totalTopup = \App\Models\TopupHistory::where('status', 'Berhasil')
            ->whereMonth('created_at', $bulan)
            ->whereYear('created_at', $tahun)
            ->sum('nominal');

        // 3. Saldo Mengendap (Total Liabilitas Kantin kepada seluruh santri saat ini)
        $totalSaldoSiswa = \App\Models\Santri::sum('saldo');

        return response()->json([
            'status' => true,
            'data' => [
                'total_penjualan' => (int) $totalPenjualan,
                'total_topup_masuk' => (int) $totalTopup,
                'total_saldo_mengendap' => (int) $totalSaldoSiswa,
                'periode' => [
                    'bulan' => $bulan,
                    'tahun' => $tahun
                ]
            ]
        ]);
    }
}
