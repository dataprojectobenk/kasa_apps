<?php

namespace App\Http\Controllers;

use App\Models\Pembelian;
use App\Models\Produk;
use App\Models\Santri;
use App\Models\Transaksi;
use App\Models\TopupHistory;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Carbon\Carbon;

class DashboardController extends Controller
{
    /**
     * Endpoint utama untuk mengambil data dashboard.
     * Mengarahkan ke metode spesifik berdasarkan role pengguna.
     */
    public function index(Request $request)
    {
        $user = Auth::user();

        if ($user->role === 'm') {
            return $this->getManagerStats();
        } elseif ($user->role === 'k') {
            return $this->getKasirStats($user);
        }

        return response()->json([
            'success' => false,
            'message' => 'Akses ditolak. Role tidak dikenali.'
        ], 403);
    }

    /**
     * ==========================================
     * LOGIKA DASHBOARD: MANAGER (ADMIN)
     * ==========================================
     */
    private function getManagerStats()
    {
        $today = Carbon::today();
        $thisMonth = Carbon::now()->month;
        $thisYear = Carbon::now()->year;

        // 1. Data Summary (Angka Besar)
        $totalPenjualan = Transaksi::whereDate('created_at', $today)
            ->where('status', 'PAID')
            ->sum('total');

        $totalPembelian = Pembelian::whereMonth('tanggal', $thisMonth)
            ->whereYear('tanggal', $thisYear)
            ->where('status', 'completed')
            ->sum('total');

        $totalTopUp = TopupHistory::whereMonth('tanggal', $thisMonth)
            ->whereYear('tanggal', $thisYear)
            ->where('status', 'Berhasil')
            ->sum('nominal');

        $produkMenipis = Produk::where('stok', '<=', 10)->count();
        $santriAktif = Santri::count();

        // 2. Data Grafik (Tren 7 Hari Terakhir: Uang Keluar vs Uang Masuk)
        $chartData = [];
        for ($i = 6; $i >= 0; $i--) {
            $date = Carbon::today()->subDays($i);
            $dateString = $date->format('Y-m-d');
            $displayDate = $date->format('d M');

            $dailySales = Transaksi::whereDate('created_at', $dateString)
                ->where('status', 'PAID')
                ->sum('total');

            $dailyTopUp = TopupHistory::whereDate('tanggal', $dateString)
                ->where('status', 'Berhasil')
                ->sum('nominal');

            $chartData[] = [
                'tanggal' => $displayDate,
                'penjualan' => $dailySales,
                'topup' => $dailyTopUp,
            ];
        }

        return response()->json([
            'success' => true,
            'role' => 'm',
            'data' => [
                'summary' => [
                    'totalPenjualanHariIni' => $totalPenjualan,
                    'totalPembelianBulanIni' => $totalPembelian,
                    'totalTopUpBulanIni' => $totalTopUp,
                    'jumlahProdukMenipis' => $produkMenipis,
                    'jumlahSantriAktif' => $santriAktif,
                ],
                'chartData' => $chartData
            ]
        ]);
    }

    /**
     * ==========================================
     * LOGIKA DASHBOARD: KASIR
     * ==========================================
     */
    private function getKasirStats($user)
    {
        $today = Carbon::today();

        // 1. Data Summary Kasir HARI INI
        $jumlahTransaksi = Transaksi::where('pengguna_id', $user->id)
            ->whereDate('created_at', $today)
            ->where('status', 'PAID')
            ->count();

        $nominalDiproses = Transaksi::where('pengguna_id', $user->id)
            ->whereDate('created_at', $today)
            ->where('status', 'PAID')
            ->sum('total');

        // 2. Data Tabel: 5 Transaksi Terakhir (Untuk validasi/komplain santri)
        $transaksiTerakhir = Transaksi::with('santri:id,nama,nis')
            ->where('pengguna_id', $user->id)
            ->whereDate('created_at', $today)
            ->latest()
            ->take(5)
            ->get(['id', 'santri_id', 'total', 'kode_trx', 'status', 'created_at']);

        // 3. Data Grafik (Tren Kinerja Kasir 7 Hari Terakhir)
        $chartData = [];
        for ($i = 6; $i >= 0; $i--) {
            $date = Carbon::today()->subDays($i);
            $dateString = $date->format('Y-m-d');
            $displayDate = $date->format('d M');

            // Hitung total nominal transaksi HANYA untuk kasir yang sedang login
            $dailyPerformance = Transaksi::where('pengguna_id', $user->id)
                ->whereDate('created_at', $dateString)
                ->where('status', 'PAID')
                ->sum('total');

            $chartData[] = [
                'tanggal' => $displayDate,
                'nominal_diproses' => (double) $dailyPerformance,
            ];
        }

        return response()->json([
            'success' => true,
            'role' => 'k',
            'data' => [
                'summary' => [
                    'jumlahTransaksiHariIni' => $jumlahTransaksi,
                    'nominalDiprosesHariIni' => (double) $nominalDiproses,
                ],
                'transaksiTerakhir' => $transaksiTerakhir,
                'chartData' => $chartData
            ]
        ]);
    }
}