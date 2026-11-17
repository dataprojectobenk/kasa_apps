<?php

namespace App\Http\Controllers;

use App\Models\Pembelian;
use App\Models\Produk;
use App\Models\Santri;
use App\Models\Transaksi;
use App\Models\TopupHistory;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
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

        // 1. Data Transaksi & Penjualan Hari Ini
        $transaksiHariIni = Transaksi::whereBetween('created_at', [$todayStart, $todayEnd])
            ->where('status', 'PAID')
            ->where('jenis_transaksi', '!=', 'TARIK_TUNAI');

        $totalPenjualanHariIni = (float) (clone $transaksiHariIni)->sum('total');
        $jumlahTransaksiHariIni = (int) (clone $transaksiHariIni)->count();

        // 2. Estimasi Laba Kotor Hari Ini (dari detail transaksi)
        $estimasiLabaHariIni = (float) DB::table('detail_transaksis')
            ->join('transaksis', 'detail_transaksis.transaksi_id', '=', 'transaksis.id')
            ->where('transaksis.status', 'PAID')
            ->where('transaksis.jenis_transaksi', '!=', 'TARIK_TUNAI')
            ->whereBetween('transaksis.created_at', [$todayStart, $todayEnd])
            ->selectRaw('COALESCE(SUM(detail_transaksis.jumlah * (detail_transaksis.harga_jual - detail_transaksis.harga_beli)), 0) as total_laba')
            ->value('total_laba');

        // 3. Data Top Up Saldo
        $totalTopUpBulanIni = (float) TopupHistory::whereBetween('tanggal', [$monthStart, $monthEnd])
            ->where('status', 'Berhasil')
            ->sum('nominal');

        $totalTopUpHariIni = (float) TopupHistory::whereBetween('tanggal', [$todayStart, $todayEnd])
            ->where('status', 'Berhasil')
            ->sum('nominal');

        // 4. Total Saldo Mengendap Seluruh Santri (Kewajiban Tabungan)
        $totalSaldoSantriMengendap = (float) Santri::sum('saldo');
        $jumlahSantriAktif = Santri::count();

        // 5. Data Pengadaan (Pembelian Supplier) Bulan Ini
        $totalPembelianBulanIni = (float) Pembelian::whereBetween('tanggal', [$monthStart, $monthEnd])
            ->where('status', 'completed')
            ->sum('total');

        // 6. Monitoring Stok
        $jumlahProdukMenipis = Produk::where('stok', '<=', 10)->where('stok', '>', 0)->count();
        $jumlahProdukHabis = Produk::where('stok', '<=', 0)->count();
        $totalProdukAktif = Produk::count();

        // 7. Data Grafik (Tren 7 Hari Terakhir: Penjualan vs Top Up)
        $sevenDaysStart = Carbon::today()->subDays(6)->startOfDay();
        $sevenDaysEnd = Carbon::today()->endOfDay();

        $dailySales = Transaksi::where('status', 'PAID')
            ->where('jenis_transaksi', '!=', 'TARIK_TUNAI')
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
        $totalSales7Days = 0;
        $totalTopUp7Days = 0;

        for ($i = 6; $i >= 0; $i--) {
            $date = Carbon::today()->subDays($i);
            $dateString = $date->format('Y-m-d');
            $displayDate = $date->format('d M');

            $salesVal = (float) ($dailySales[$dateString] ?? 0);
            $topupVal = (float) ($dailyTopUp[$dateString] ?? 0);

            $totalSales7Days += $salesVal;
            $totalTopUp7Days += $topupVal;

            $chartData[] = [
                'tanggal' => $displayDate,
                'penjualan' => $salesVal,
                'topup' => $topupVal,
            ];
        }

        // 8. Top 5 Produk Terlaris Hari Ini
        $topProdukHariIni = DB::table('detail_transaksis')
            ->join('transaksis', 'detail_transaksis.transaksi_id', '=', 'transaksis.id')
            ->join('produks', 'detail_transaksis.produk_id', '=', 'produks.id')
            ->where('transaksis.status', 'PAID')
            ->where('transaksis.jenis_transaksi', '!=', 'TARIK_TUNAI')
            ->whereBetween('transaksis.created_at', [$todayStart, $todayEnd])
            ->selectRaw('
                produks.id,
                produks.kode,
                produks.deskripsi,
                CAST(SUM(detail_transaksis.jumlah) AS SIGNED) as total_terjual,
                CAST(SUM(detail_transaksis.jumlah * detail_transaksis.harga_jual) AS DOUBLE) as total_omset
            ')
            ->groupBy('produks.id', 'produks.kode', 'produks.deskripsi')
            ->orderByDesc('total_terjual')
            ->limit(5)
            ->get();

        // 9. 5 Transaksi Kasir Terakhir (Live Feed)
        $transaksiTerbaru = Transaksi::with(['santri:id,nama,nis', 'pengguna:id,nama'])
            ->where('status', 'PAID')
            ->latest('created_at')
            ->limit(5)
            ->get(['id', 'kode_trx', 'santri_id', 'pengguna_id', 'total', 'jenis_transaksi', 'created_at']);

        // 10. 5 Produk Stok Kritis (Urgent Restock)
        $produkStokKritis = Produk::orderBy('stok', 'asc')
            ->limit(5)
            ->get(['id', 'kode', 'barcode', 'deskripsi', 'stok', 'harga_jual', 'harga_beli']);

        return response()->json([
            'success' => true,
            'role' => 'm',
            'data' => [
                'summary' => [
                    'totalPenjualanHariIni' => $totalPenjualanHariIni,
                    'jumlahTransaksiHariIni' => $jumlahTransaksiHariIni,
                    'estimasiLabaHariIni' => $estimasiLabaHariIni,
                    'totalTopUpBulanIni' => $totalTopUpBulanIni,
                    'totalTopUpHariIni' => $totalTopUpHariIni,
                    'totalSaldoSantriMengendap' => $totalSaldoSantriMengendap,
                    'totalPembelianBulanIni' => $totalPembelianBulanIni,
                    'jumlahProdukMenipis' => $jumlahProdukMenipis,
                    'jumlahProdukHabis' => $jumlahProdukHabis,
                    'totalProdukAktif' => $totalProdukAktif,
                    'jumlahSantriAktif' => $jumlahSantriAktif,
                    'rataRataSales7Hari' => round($totalSales7Days / 7, 0),
                    'rataRataTopUp7Hari' => round($totalTopUp7Days / 7, 0),
                ],
                'chartData' => $chartData,
                'topProduk' => $topProdukHariIni,
                'transaksiTerbaru' => $transaksiTerbaru,
                'produkStokKritis' => $produkStokKritis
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