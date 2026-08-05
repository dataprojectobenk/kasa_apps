<?php

namespace App\Http\Controllers;

use App\Models\DetailTransaksi;
use App\Models\Pembelian;
use App\Models\TopupHistory;
use App\Models\Transaksi;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class LaporanController extends Controller
{
    public function laporanBulanan(Request $request)
    {
        // Default ke bulan dan tahun saat ini jika tidak ada filter
        $bulan = $request->bulan ?? date('m');
        $tahun = $request->tahun ?? date('Y');

        // 1. Total Penjualan Kantin (Uang keluar dari saldo santri)
        // Asumsi Anda memiliki model Transaksi yang mencatat belanja santri
        $totalPenjualan = Transaksi::whereMonth('created_at', $bulan)
            ->whereYear('created_at', $tahun)
            ->sum('total');

        // 2. Total Top Up / Uang Masuk (Hanya yang statusnya Berhasil)
        $totalTopup = TopupHistory::where('status', 'Berhasil')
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

   public function neracaBulanan(Request $request)
    {
        $year = $request->input('year', date('Y'));
        $month = $request->input('month', date('m'));

        // 1. Total Uang Masuk dari Seluruh Transaksi (PAID)
        $totalSemuaTransaksi = Transaksi::where('status', 'PAID')
            ->whereYear('tanggal', $year)
            ->whereMonth('tanggal', $month)
            ->sum('total');

        // 2. Kalkulasi khusus Produk dari tabel detail_transaksis
        $produkMetrics = DetailTransaksi::whereHas('transaksi', function ($query) use ($year, $month) {
            $query->where('status', 'PAID')
                  ->whereYear('tanggal', $year)
                  ->whereMonth('tanggal', $month);
        })
        ->selectRaw('
            COALESCE(SUM(harga_jual * jumlah), 0) as omset_produk,
            COALESCE(SUM(harga_beli * jumlah), 0) as hpp_produk
        ')
        ->first();

        $omsetProduk = (float) $produkMetrics->omset_produk;
        $hppProduk = (float) $produkMetrics->hpp_produk;

        // 3. Pendapatan Insidental = Total Transaksi - Omset Produk
        // Menampung transaksi murni insidental (tanpa detail) maupun selisih nilai campuran
        $insidentalTotal = max(0, $totalSemuaTransaksi - $omsetProduk);
        $labaKotorProduk = $omsetProduk - $hppProduk;

        // 4. Pengeluaran Belanja Stok (Kulakan)
        $pembelianTotal = Pembelian::where('status', 'completed')
            ->whereYear('tanggal', $year)
            ->whereMonth('tanggal', $month)
            ->sum('total');

        // 5. Inflow Deposit Topup Santri
        $topupTotal = TopupHistory::where('status', 'Berhasil')
            ->whereYear('tanggal', $year)
            ->whereMonth('tanggal', $month)
            ->sum('nominal');

        // 6. Trend Penjualan Harian
        $dailyTrend = Transaksi::where('status', 'PAID')
            ->whereYear('tanggal', $year)
            ->whereMonth('tanggal', $month)
            ->leftJoin('detail_transaksis', 'transaksis.id', '=', 'detail_transaksis.transaksi_id')
            ->groupBy(DB::raw('DATE(transaksis.tanggal)'))
            ->selectRaw('
                DATE(transaksis.tanggal) as tanggal,
                SUM(transaksis.total) as total_omset,
                COALESCE(SUM(detail_transaksis.harga_beli * detail_transaksis.jumlah), 0) as total_hpp
            ')
            ->orderBy('tanggal', 'ASC')
            ->get();

        return response()->json([
            'status' => 'success',
            'meta' => [
                'bulan' => (int) $month,
                'tahun' => (int) $year,
            ],
            'ringkasan' => [
                'omset_produk'          => $omsetProduk,
                'hpp_produk'            => $hppProduk,
                'laba_kotor_produk'     => $labaKotorProduk,
                'pendapatan_insidental' => $insidentalTotal,
                'total_pendapatan'      => $totalSemuaTransaksi, // Omset Produk + Insidental
                'pengeluaran_kulakan'   => (float) $pembelianTotal,
                'kas_masuk_topup'       => (float) $topupTotal,
                'est_margin_persen'     => $omsetProduk > 0 ? round(($labaKotorProduk / $omsetProduk) * 100, 2) : 0,
            ],
            'trend_harian' => $dailyTrend
        ]);
    }
}
