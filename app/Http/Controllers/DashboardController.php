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
        $todayStart = Carbon::today()->startOfDay();
        $todayEnd = Carbon::today()->endOfDay();
        $monthStart = Carbon::now()->startOfMonth();
        $monthEnd = Carbon::now()->endOfMonth();

        // 1. Data Summary (Angka Besar)
        $totalPenjualan = (float) Transaksi::whereBetween('created_at', [$todayStart, $todayEnd])
            ->where('status', 'PAID')
            ->sum('total');

        $totalPembelian = (float) Pembelian::whereBetween('tanggal', [$monthStart, $monthEnd])
            ->where('status', 'completed')
            ->sum('total');

        $totalTopUp = (float) TopupHistory::whereBetween('tanggal', [$monthStart, $monthEnd])
            ->where('status', 'Berhasil')
            ->sum('nominal');

        $produkMenipis = Produk::where('stok', '<=', 10)->count();
        $santriAktif = Santri::count();

        // 2. Data Grafik (Tren 7 Hari Terakhir: Uang Keluar vs Uang Masuk)
        $sevenDaysStart = Carbon::today()->subDays(6)->startOfDay();
        $sevenDaysEnd = Carbon::today()->endOfDay();

        $dailySales = Transaksi::where('status', 'PAID')
            ->whereBetween('created_at', [$sevenDaysStart, $sevenDaysEnd])
            ->selectRaw('DATE(created_at) as tgl, SUM(total) as total')
            ->groupBy('tgl')
            ->pluck('total', 'tgl');

        $dailyTopUp = TopupHistory::where('status', 'Berhasil')
            ->whereBetween('tanggal', [$sevenDaysStart, $sevenDaysEnd])
            ->selectRaw('DATE(tanggal) as tgl, SUM(nominal) as total')
            ->groupBy('tgl')
            ->pluck('total', 'tgl');

        $chartData = [];
        for ($i = 6; $i >= 0; $i--) {
            $date = Carbon::today()->subDays($i);
            $dateString = $date->format('Y-m-d');
            $displayDate = $date->format('d M');

            $chartData[] = [
                'tanggal' => $displayDate,
                'penjualan' => (float) ($dailySales[$dateString] ?? 0),
                'topup' => (float) ($dailyTopUp[$dateString] ?? 0),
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
        $todayStart = Carbon::today()->startOfDay();
        $todayEnd = Carbon::today()->endOfDay();

        // 1. Data Summary Kasir HARI INI
        $jumlahTransaksi = Transaksi::where('pengguna_id', $user->id)
            ->whereBetween('created_at', [$todayStart, $todayEnd])
            ->where('status', 'PAID')
            ->count();

        $nominalDiproses = (float) Transaksi::where('pengguna_id', $user->id)
            ->whereBetween('created_at', [$todayStart, $todayEnd])
            ->where('status', 'PAID')
            ->sum('total');

        // 2. Data Tabel: 5 Transaksi Terakhir (Untuk validasi/komplain santri)
        $transaksiTerakhir = Transaksi::with('santri:id,nama,nis')
            ->where('pengguna_id', $user->id)
            ->whereBetween('created_at', [$todayStart, $todayEnd])
            ->latest()
            ->take(5)
            ->get(['id', 'santri_id', 'total', 'kode_trx', 'status', 'created_at']);

        // 3. Data Grafik (Tren Kinerja Kasir 7 Hari Terakhir)
        $sevenDaysStart = Carbon::today()->subDays(6)->startOfDay();
        $sevenDaysEnd = Carbon::today()->endOfDay();

        $dailyPerformance = Transaksi::where('pengguna_id', $user->id)
            ->where('status', 'PAID')
            ->whereBetween('created_at', [$sevenDaysStart, $sevenDaysEnd])
            ->selectRaw('DATE(created_at) as tgl, SUM(total) as total')
            ->groupBy('tgl')
            ->pluck('total', 'tgl');

        $chartData = [];
        for ($i = 6; $i >= 0; $i--) {
            $date = Carbon::today()->subDays($i);
            $dateString = $date->format('Y-m-d');
            $displayDate = $date->format('d M');

            $chartData[] = [
                'tanggal' => $displayDate,
                'nominal_diproses' => (double) ($dailyPerformance[$dateString] ?? 0),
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