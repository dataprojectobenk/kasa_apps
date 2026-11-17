<?php

namespace App\Http\Controllers;

use App\Models\DetailTransaksi;
use App\Models\Pembelian;
use App\Models\Santri;
use App\Models\TopupHistory;
use App\Models\Transaksi;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class LaporanController extends Controller
{
    public function laporanBulanan(Request $request)
    {
        // Default ke bulan dan tahun saat ini jika tidak ada filter
        $bulan = (int) ($request->bulan ?? date('m'));
        $tahun = (int) ($request->tahun ?? date('Y'));

        $startDate = Carbon::createFromDate($tahun, $bulan, 1)->startOfMonth();
        $endDate = Carbon::createFromDate($tahun, $bulan, 1)->endOfMonth();

        // 1. Total Penjualan Kantin (Hanya transaksi BELANJA, penarikan uang saku tidak dihitung omset)
        $totalPenjualan = Transaksi::whereBetween('created_at', [$startDate, $endDate])
            ->where('status', 'PAID')
            ->where('jenis_transaksi', '!=', 'TARIK_TUNAI')
            ->sum('total');

        $totalTarikTunai = Transaksi::whereBetween('created_at', [$startDate, $endDate])
            ->where('status', 'PAID')
            ->where('jenis_transaksi', 'TARIK_TUNAI')
            ->sum('total');

        // 2. Total Top Up / Uang Masuk (Hanya yang statusnya Berhasil)
        $totalTopup = TopupHistory::where('status', 'Berhasil')
            ->whereBetween('tanggal', [$startDate, $endDate])
            ->sum('nominal');

        // 3. Saldo Mengendap (Total Liabilitas Kantin kepada seluruh santri saat ini)
        $totalSaldoSiswa = Santri::sum('saldo');

        return response()->json([
            'status' => true,
            'data' => [
                'total_penjualan' => (int) $totalPenjualan,
                'total_topup_masuk' => (int) $totalTopup,
                'total_tarik_tunai' => (int) $totalTarikTunai,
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
        $year = (int) $request->input('year', date('Y'));
        $month = (int) $request->input('month', date('m'));

        $startDate = Carbon::createFromDate($year, $month, 1)->startOfMonth();
        $endDate = Carbon::createFromDate($year, $month, 1)->endOfMonth();

        // 1. Total Penjualan Belanja Kantin (PAID & BUKAN Penarikan Tunai)
        $totalSemuaTransaksi = (float) Transaksi::where('status', 'PAID')
            ->where('jenis_transaksi', '!=', 'TARIK_TUNAI')
            ->whereBetween('tanggal', [$startDate, $endDate])
            ->sum('total');

        $totalTarikTunai = (float) Transaksi::where('status', 'PAID')
            ->where('jenis_transaksi', 'TARIK_TUNAI')
            ->whereBetween('tanggal', [$startDate, $endDate])
            ->sum('total');

        // 2. Kalkulasi khusus Produk dari tabel detail_transaksis
        $produkMetrics = DetailTransaksi::whereHas('transaksi', function ($query) use ($startDate, $endDate) {
            $query->where('status', 'PAID')
                  ->where('jenis_transaksi', '!=', 'TARIK_TUNAI')
                  ->whereBetween('tanggal', [$startDate, $endDate]);
        })
        ->selectRaw('
            COALESCE(SUM(harga_jual * jumlah), 0) as omset_produk,
            COALESCE(SUM(harga_beli * jumlah), 0) as hpp_produk
        ')
        ->first();

        $omsetProduk = (float) ($produkMetrics->omset_produk ?? 0);
        $hppProduk = (float) ($produkMetrics->hpp_produk ?? 0);

        // 3. Pendapatan Insidental = Total Transaksi Belanja - Omset Produk
        $insidentalTotal = max(0, $totalSemuaTransaksi - $omsetProduk);
        $labaKotorProduk = $omsetProduk - $hppProduk;

        // 4. Pengeluaran Belanja Stok (Kulakan)
        $pembelianTotal = (float) Pembelian::where('status', 'completed')
            ->whereBetween('tanggal', [$startDate, $endDate])
            ->sum('total');

        // 5. Inflow Deposit Topup Santri
        $topupTotal = (float) TopupHistory::where('status', 'Berhasil')
            ->whereBetween('tanggal', [$startDate, $endDate])
            ->sum('nominal');

        // 6. Trend Penjualan Harian (Tanpa Cartesian Product inflation & tanpa Tarik Tunai)
        $dailyOmset = Transaksi::where('status', 'PAID')
            ->where('jenis_transaksi', '!=', 'TARIK_TUNAI')
            ->whereBetween('tanggal', [$startDate, $endDate])
            ->selectRaw('DATE(tanggal) as tgl, SUM(total) as total_omset')
            ->groupBy('tgl')
            ->pluck('total_omset', 'tgl');

        $dailyHpp = DetailTransaksi::whereHas('transaksi', function ($q) use ($startDate, $endDate) {
                $q->where('status', 'PAID')->whereBetween('tanggal', [$startDate, $endDate]);
            })
            ->join('transaksis', 'detail_transaksis.transaksi_id', '=', 'transaksis.id')
            ->selectRaw('DATE(transaksis.tanggal) as tgl, SUM(detail_transaksis.harga_beli * detail_transaksis.jumlah) as total_hpp')
            ->groupBy('tgl')
            ->pluck('total_hpp', 'tgl');

        $allDates = $dailyOmset->keys()->merge($dailyHpp->keys())->unique()->sort()->values();

        $dailyTrend = $allDates->map(function ($date) use ($dailyOmset, $dailyHpp) {
            return [
                'tanggal' => $date,
                'total_omset' => (float) ($dailyOmset[$date] ?? 0),
                'total_hpp' => (float) ($dailyHpp[$date] ?? 0),
            ];
        });

        return response()->json([
            'status' => 'success',
            'meta' => [
                'bulan' => $month,
                'tahun' => $year,
            ],
            'ringkasan' => [
                'omset_produk'          => $omsetProduk,
                'hpp_produk'            => $hppProduk,
                'laba_kotor_produk'     => $labaKotorProduk,
                'pendapatan_insidental' => $insidentalTotal,
                'total_pendapatan'      => $totalSemuaTransaksi,
                'total_tarik_tunai'     => $totalTarikTunai,
                'pengeluaran_kulakan'   => $pembelianTotal,
                'kas_masuk_topup'       => $topupTotal,
                'est_margin_persen'     => $omsetProduk > 0 ? round(($labaKotorProduk / $omsetProduk) * 100, 2) : 0,
            ],
            'trend_harian' => $dailyTrend
        ]);
    }

    /**
     * Laporan Kuantitas Stok Barang yang Terjual Harian atau Per Rentang Tanggal.
     */
    public function produkTerjual(Request $request)
    {
        $today = Carbon::today()->toDateString();
        $tanggalAwal = $request->input('tanggal_awal', $request->input('tanggal', $today));
        $tanggalAkhir = $request->input('tanggal_akhir', $tanggalAwal);

        $query = DB::table('detail_transaksis')
            ->join('transaksis', 'detail_transaksis.transaksi_id', '=', 'transaksis.id')
            ->join('produks', 'detail_transaksis.produk_id', '=', 'produks.id')
            ->where('transaksis.status', 'PAID')
            ->where('transaksis.jenis_transaksi', '!=', 'TARIK_TUNAI')
            ->whereBetween('transaksis.tanggal', [
                $tanggalAwal . ' 00:00:00',
                $tanggalAkhir . ' 23:59:59'
            ]);

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('produks.deskripsi', 'like', "%{$search}%")
                  ->orWhere('produks.kode', 'like', "%{$search}%")
                  ->orWhere('produks.barcode', 'like', "%{$search}%");
            });
        }

        $items = $query->selectRaw('
                produks.id,
                produks.kode,
                produks.barcode,
                produks.deskripsi,
                produks.harga_beli,
                produks.harga_jual,
                produks.stok as sisa_stok,
                CAST(SUM(detail_transaksis.jumlah) AS SIGNED) as total_terjual,
                CAST(SUM(detail_transaksis.jumlah * detail_transaksis.harga_jual) AS DOUBLE) as total_omset,
                CAST(SUM(detail_transaksis.jumlah * detail_transaksis.harga_beli) AS DOUBLE) as total_hpp,
                CAST(SUM(detail_transaksis.jumlah * (detail_transaksis.harga_jual - detail_transaksis.harga_beli)) AS DOUBLE) as laba_kotor
            ')
            ->groupBy('produks.id', 'produks.kode', 'produks.barcode', 'produks.deskripsi', 'produks.harga_beli', 'produks.harga_jual', 'produks.stok')
            ->orderByDesc('total_terjual')
            ->get();

        // Ringkasan KPI
        $totalItemTerjual = $items->sum('total_terjual');
        $totalOmset = $items->sum('total_omset');
        $totalHpp = $items->sum('total_hpp');
        $totalLabaKotor = $items->sum('laba_kotor');
        $marginPersen = $totalOmset > 0 ? round(($totalLabaKotor / $totalOmset) * 100, 2) : 0;

        return response()->json([
            'status' => true,
            'message' => 'Laporan stok barang terjual berhasil diambil',
            'filter' => [
                'tanggal_awal' => $tanggalAwal,
                'tanggal_akhir' => $tanggalAkhir,
                'search' => $request->input('search', ''),
            ],
            'ringkasan' => [
                'total_item_terjual' => (int) $totalItemTerjual,
                'total_omset' => (float) $totalOmset,
                'total_hpp' => (float) $totalHpp,
                'total_laba_kotor' => (float) $totalLabaKotor,
                'margin_persen' => (float) $marginPersen,
                'total_jenis_produk' => $items->count(),
            ],
            'data' => $items
        ]);
    }
}
