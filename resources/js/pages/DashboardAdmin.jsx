import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
    FaWallet, FaShoppingCart, FaBoxOpen, FaUsers, 
    FaCashRegister, FaCoins, FaSyncAlt, FaArrowRight,
    FaFire, FaExclamationTriangle, FaReceipt, FaCheckCircle,
    FaBarcode, FaBoxes, FaChartLine
} from 'react-icons/fa';
import api from '../services/api';
import { formatRupiah } from '../utils/format';
import { toast } from 'react-toastify';
import {
    Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import { Line } from 'react-chartjs-2';

// Registrasi modul Chart.js
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

export default function DashboardAdmin() {
    const [stats, setStats] = useState({
        summary: {
            totalPenjualanHariIni: 0,
            jumlahTransaksiHariIni: 0,
            estimasiLabaHariIni: 0,
            totalTopUpBulanIni: 0,
            totalTopUpHariIni: 0,
            totalSaldoSantriMengendap: 0,
            totalPembelianBulanIni: 0,
            jumlahProdukMenipis: 0,
            jumlahProdukHabis: 0,
            totalProdukAktif: 0,
            jumlahSantriAktif: 0,
            rataRataSales7Hari: 0,
            rataRataTopUp7Hari: 0
        },
        chartData: [],
        topProduk: [],
        transaksiTerbaru: [],
        produkStokKritis: []
    });

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchStats = async (isManualRefresh = false) => {
        if (isManualRefresh) setRefreshing(true);
        try {
            const response = await api.get('/admin/dashboard/stats');
            if (response.data.success) {
                setStats(response.data.data);
                if (isManualRefresh) toast.success('Data analitik berhasil diperbarui.');
            }
        } catch (error) {
            console.error(error);
            toast.error('Gagal mengambil data statistik dashboard.');
        } finally {
            setLoading(false);
            if (isManualRefresh) setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchStats();
    }, []);

    // Format Tanggal Hari Ini
    const todayFormatted = new Date().toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });

    // Konfigurasi Data & Opsi Grafik Chart.js
    const chartDataConfig = {
        labels: stats.chartData.map(d => d.tanggal),
        datasets: [
            {
                label: 'Penjualan Kantin',
                data: stats.chartData.map(d => d.penjualan),
                borderColor: '#10b981', // Emerald 500
                backgroundColor: 'rgba(16, 185, 129, 0.08)',
                fill: true,
                tension: 0.35,
                borderWidth: 2.5,
                pointBackgroundColor: '#10b981',
                pointBorderColor: '#ffffff',
                pointBorderWidth: 2,
                pointRadius: 4,
                pointHoverRadius: 6,
            },
            {
                label: 'Top Up Saldo Santri',
                data: stats.chartData.map(d => d.topup),
                borderColor: '#3b82f6', // Blue 500
                backgroundColor: 'rgba(59, 130, 246, 0.08)',
                fill: true,
                tension: 0.35,
                borderWidth: 2.5,
                pointBackgroundColor: '#3b82f6',
                pointBorderColor: '#ffffff',
                pointBorderWidth: 2,
                pointRadius: 4,
                pointHoverRadius: 6,
            }
        ],
    };

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
            mode: 'index',
            intersect: false,
        },
        plugins: {
            legend: {
                position: 'top',
                align: 'end',
                labels: {
                    boxWidth: 12,
                    boxHeight: 12,
                    usePointStyle: true,
                    pointStyle: 'circle',
                    font: { size: 11, weight: '600' },
                    color: '#475569'
                }
            },
            tooltip: {
                backgroundColor: 'rgba(15, 23, 42, 0.9)',
                titleFont: { size: 12, weight: 'bold' },
                bodyFont: { size: 12 },
                padding: 10,
                cornerRadius: 8,
                callbacks: {
                    label: (context) => ` ${context.dataset.label}: ${formatRupiah(context.raw)}`
                }
            }
        },
        scales: {
            x: {
                grid: { display: false },
                ticks: { font: { size: 11 }, color: '#64748b' }
            },
            y: {
                grid: { color: 'rgba(241, 245, 249, 1)' },
                ticks: {
                    callback: (value) => value >= 1000000 ? `${(value / 1000000).toFixed(1)}jt` : `${value / 1000}k`,
                    font: { size: 11 },
                    color: '#64748b'
                }
            }
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-slate-500 space-y-3">
                <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-sm font-semibold tracking-wide animate-pulse">Menyiapkan analitik manajemen...</p>
            </div>
        );
    }

    return (
        <div className="space-y-5 sm:space-y-6 max-w-7xl mx-auto">
            
            {/* ================= HEADER DASHBOARD ================= */}
            <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                <div>
                    <div className="flex items-center gap-2">
                        <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">Dashboard Manajemen</h2>
                        <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full border border-emerald-200 uppercase tracking-wider">
                            Live POS
                        </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                        Ringkasan finansial dan operasional Kantin Pesantren Mafatih • <span className="font-semibold text-slate-700">{todayFormatted}</span>
                    </p>
                </div>
                
                <div className="flex items-center gap-2 self-start sm:self-auto">
                    <button
                        onClick={() => fetchStats(true)}
                        disabled={refreshing}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-all disabled:opacity-50"
                        title="Segarkan data terkini"
                    >
                        <FaSyncAlt className={`text-xs ${refreshing ? 'animate-spin text-emerald-600' : ''}`} />
                        <span>{refreshing ? 'Memperbarui...' : 'Segarkan'}</span>
                    </button>
                    <Link
                        to="/laporan"
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all shadow-2xs"
                    >
                        <span>Laporan Lengkap</span>
                        <FaArrowRight className="text-[10px]" />
                    </Link>
                </div>
            </div>

            {/* ================= TIER 1: 4 KARTU METRIK UTAMA (KPI) ================= */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 sm:gap-4 lg:gap-5">
                
                {/* KPI 1: Penjualan Hari Ini */}
                <div className="bg-white p-4 sm:p-4.5 rounded-xl border border-slate-200/90 shadow-2xs hover:border-emerald-300 transition-all flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Penjualan Hari Ini</span>
                        <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
                            <FaCashRegister className="text-lg" />
                        </div>
                    </div>
                    <div>
                        <h3 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight" title={formatRupiah(stats.summary.totalPenjualanHariIni)}>
                            {formatRupiah(stats.summary.totalPenjualanHariIni)}
                        </h3>
                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 text-xs">
                            <span className="text-slate-500 font-medium">{stats.summary.jumlahTransaksiHariIni || 0} transaksi</span>
                            <span className="text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded text-[11px]" title="Estimasi keuntungan kotor hari ini">
                                Laba: {formatRupiah(stats.summary.estimasiLabaHariIni || 0)}
                            </span>
                        </div>
                    </div>
                </div>

                {/* KPI 2: Top Up Bulan Ini */}
                <div className="bg-white p-4 sm:p-4.5 rounded-xl border border-slate-200/90 shadow-2xs hover:border-blue-300 transition-all flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Top Up Bulan Ini</span>
                        <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                            <FaWallet className="text-lg" />
                        </div>
                    </div>
                    <div>
                        <h3 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight" title={formatRupiah(stats.summary.totalTopUpBulanIni)}>
                            {formatRupiah(stats.summary.totalTopUpBulanIni)}
                        </h3>
                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 text-xs">
                            <span className="text-slate-500 font-medium">Hari ini:</span>
                            <span className="text-blue-700 font-bold bg-blue-50 px-1.5 py-0.5 rounded text-[11px]">
                                {formatRupiah(stats.summary.totalTopUpHariIni || 0)}
                            </span>
                        </div>
                    </div>
                </div>

                {/* KPI 3: Saldo Mengendap Santri (Kewajiban Tabungan) */}
                <div className="bg-white p-4 sm:p-4.5 rounded-xl border border-slate-200/90 shadow-2xs hover:border-amber-300 transition-all flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Saldo Titipan Santri</span>
                        <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl">
                            <FaCoins className="text-lg" />
                        </div>
                    </div>
                    <div>
                        <h3 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight" title={formatRupiah(stats.summary.totalSaldoSantriMengendap)}>
                            {formatRupiah(stats.summary.totalSaldoSantriMengendap)}
                        </h3>
                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 text-xs">
                            <span className="text-slate-500 font-medium">Santri terdaftar:</span>
                            <span className="text-amber-800 font-bold bg-amber-50 px-1.5 py-0.5 rounded text-[11px]">
                                {stats.summary.jumlahSantriAktif || 0} Santri
                            </span>
                        </div>
                    </div>
                </div>

                {/* KPI 4: Monitoring Stok & Restock */}
                <div className="bg-white p-4 sm:p-4.5 rounded-xl border border-slate-200/90 shadow-2xs hover:border-purple-300 transition-all flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Stok Perlu Restock</span>
                        <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl">
                            <FaBoxes className="text-lg" />
                        </div>
                    </div>
                    <div>
                        <div className="flex items-baseline gap-2">
                            <h3 className="text-xl sm:text-2xl font-black text-purple-700 tracking-tight">
                                {(stats.summary.jumlahProdukMenipis || 0) + (stats.summary.jumlahProdukHabis || 0)}
                            </h3>
                            <span className="text-xs font-bold text-slate-500">SKU Kritis</span>
                        </div>
                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 text-xs">
                            <span className="text-red-600 font-bold text-[11px]">
                                {stats.summary.jumlahProdukHabis || 0} Habis
                            </span>
                            <span className="text-slate-500 text-[11px]">
                                Total: {stats.summary.totalProdukAktif || 0} SKU
                            </span>
                        </div>
                    </div>
                </div>

            </div>

            {/* ================= TIER 2: GRAFIK TREN 7 HARI & TOP 5 PRODUK TERLARIS ================= */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                
                {/* Kolom Kiri (8 Col): Grafik Tren 7 Hari Terakhir */}
                <div className="xl:col-span-8 bg-white p-4 sm:p-5 rounded-xl border border-slate-200/90 shadow-2xs flex flex-col justify-between">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-2 mb-3">
                        <div>
                            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                                <FaChartLine className="text-emerald-600" />
                                Tren Transaksi & Top Up (7 Hari Terakhir)
                            </h3>
                            <p className="text-xs text-slate-400 mt-0.5">
                                Perbandingan volume perputaran kas masuk santri vs transaksi kasir
                            </p>
                        </div>
                        <div className="flex items-center gap-3 text-xs self-start sm:self-auto">
                            <div className="text-right">
                                <span className="text-[10px] text-slate-400 block uppercase font-bold">Rata-rata Harian:</span>
                                <span className="font-bold text-slate-700">
                                    {formatRupiah(stats.summary.rataRataSales7Hari || 0)}
                                </span>
                            </div>
                        </div>
                    </div>
                    
                    <div className="h-68 sm:h-76 w-full">
                        <Line options={chartOptions} data={chartDataConfig} />
                    </div>
                </div>

                {/* Kolom Kanan (4 Col): Top 5 Produk Terlaris Hari Ini */}
                <div className="xl:col-span-4 bg-white p-4 sm:p-5 rounded-xl border border-slate-200/90 shadow-2xs flex flex-col justify-between">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
                        <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                            <FaFire className="text-amber-500" />
                            Produk Terlaris Hari Ini
                        </h3>
                        <Link 
                            to="/laporan-stok-terjual" 
                            className="text-xs text-emerald-600 hover:text-emerald-700 font-bold flex items-center gap-1"
                        >
                            Lihat Semua <FaArrowRight className="text-[9px]" />
                        </Link>
                    </div>

                    <div className="flex-1 space-y-2.5">
                        {stats.topProduk && stats.topProduk.length > 0 ? (
                            stats.topProduk.map((item, index) => {
                                const rankColors = [
                                    'bg-amber-100 text-amber-800 border-amber-200', // Rank 1
                                    'bg-slate-200 text-slate-800 border-slate-300', // Rank 2
                                    'bg-amber-50 text-amber-900 border-amber-100', // Rank 3
                                    'bg-slate-100 text-slate-600 border-slate-200', // Rank 4
                                    'bg-slate-100 text-slate-600 border-slate-200'  // Rank 5
                                ];

                                return (
                                    <div key={item.id} className="p-2.5 bg-slate-50/70 hover:bg-slate-100/70 rounded-lg border border-slate-100 flex items-center justify-between gap-3 transition-colors">
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            <span className={`w-6 h-6 rounded-md flex items-center justify-center font-black text-xs shrink-0 border ${rankColors[index] || 'bg-slate-100'}`}>
                                                {index + 1}
                                            </span>
                                            <div className="min-w-0">
                                                <p className="text-xs font-bold text-slate-800 truncate" title={item.deskripsi}>
                                                    {item.deskripsi}
                                                </p>
                                                <p className="text-[10px] text-slate-400 font-mono">
                                                    {item.kode || '-'}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="text-right shrink-0">
                                            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-black text-xs">
                                                {item.total_terjual} pcs
                                            </span>
                                            <p className="text-[10px] text-slate-500 font-medium mt-0.5">
                                                {formatRupiah(item.total_omset)}
                                            </p>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="py-12 text-center text-slate-400">
                                <FaBoxOpen className="text-3xl mx-auto mb-2 opacity-30" />
                                <p className="text-xs font-medium">Belum ada transaksi produk hari ini.</p>
                                <p className="text-[10px] text-slate-400 mt-0.5">Data terlaris akan otomatis muncul saat kasir memproses struk.</p>
                            </div>
                        )}
                    </div>
                </div>

            </div>

            {/* ================= TIER 3: LIVE RECENT TRANSACTIONS & URGENT RESTOCK ALERT ================= */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                
                {/* 5 Transaksi Kasir Terakhir (Live Feed) */}
                <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200/90 shadow-2xs">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
                        <div className="flex items-center gap-2">
                            <FaReceipt className="text-blue-600" />
                            <h3 className="text-base font-bold text-slate-800">5 Transaksi Kasir Terakhir</h3>
                        </div>
                        <Link 
                            to="/laporan" 
                            className="text-xs text-blue-600 hover:text-blue-700 font-bold flex items-center gap-1"
                        >
                            Riwayat Lengkap <FaArrowRight className="text-[9px]" />
                        </Link>
                    </div>

                    <div className="space-y-2">
                        {stats.transaksiTerbaru && stats.transaksiTerbaru.length > 0 ? (
                            stats.transaksiTerbaru.map((trx) => (
                                <div key={trx.id} className="p-2.5 bg-slate-50/60 hover:bg-slate-100/60 rounded-lg border border-slate-100 flex items-center justify-between gap-3 text-xs transition-colors">
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-1.5 font-bold text-slate-800">
                                            <span className="truncate">{trx.santri?.nama || 'Santri Umum'}</span>
                                            {trx.santri?.nis && (
                                                <span className="text-[10px] text-slate-400 font-mono font-normal">({trx.santri.nis})</span>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400">
                                            <span className="font-mono text-slate-500">{trx.kode_trx}</span>
                                            <span>•</span>
                                            <span>Kasir: {trx.pengguna?.nama || 'Petugas'}</span>
                                        </div>
                                    </div>
                                    <div className="text-right shrink-0">
                                        <span className="font-black text-emerald-700 text-xs sm:text-sm">
                                            {formatRupiah(trx.total)}
                                        </span>
                                        <p className="text-[10px] text-slate-400 mt-0.5">
                                            {new Date(trx.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB
                                        </p>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <p className="py-8 text-center text-xs text-slate-400 font-medium">
                                Belum ada riwayat transaksi yang tercatat.
                            </p>
                        )}
                    </div>
                </div>

                {/* Peringatan Stok Kritis (Urgent Restock) */}
                <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200/90 shadow-2xs">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
                        <div className="flex items-center gap-2">
                            <FaExclamationTriangle className="text-red-500" />
                            <h3 className="text-base font-bold text-slate-800">Peringatan Stok Kritis & Habis</h3>
                        </div>
                        <Link 
                            to="/pembelian" 
                            className="text-xs text-purple-600 hover:text-purple-700 font-bold flex items-center gap-1"
                        >
                            Buat Pembelian <FaArrowRight className="text-[9px]" />
                        </Link>
                    </div>

                    <div className="space-y-2">
                        {stats.produkStokKritis && stats.produkStokKritis.length > 0 ? (
                            stats.produkStokKritis.map((prod) => (
                                <div key={prod.id} className="p-2.5 bg-slate-50/60 hover:bg-slate-100/60 rounded-lg border border-slate-100 flex items-center justify-between gap-3 text-xs transition-colors">
                                    <div className="min-w-0">
                                        <p className="font-bold text-slate-800 truncate" title={prod.deskripsi}>
                                            {prod.deskripsi}
                                        </p>
                                        <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                                            <span className="font-mono">{prod.kode || '-'}</span>
                                            <span>•</span>
                                            <span>Jual: {formatRupiah(prod.harga_jual)}</span>
                                        </div>
                                    </div>
                                    <div className="text-right shrink-0">
                                        <span className={`px-2.5 py-1 rounded-md text-xs font-black inline-block ${
                                            prod.stok <= 0 
                                                ? 'bg-red-100 text-red-700 border border-red-200' 
                                                : 'bg-amber-100 text-amber-800 border border-amber-200'
                                        }`}>
                                            {prod.stok <= 0 ? 'Habis (0)' : `${prod.stok} pcs`}
                                        </span>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="py-8 text-center text-slate-400 text-xs">
                                <FaCheckCircle className="text-emerald-500 text-2xl mx-auto mb-1.5 opacity-80" />
                                <span>Seluruh stok barang aman terkendali.</span>
                            </div>
                        )}
                    </div>
                </div>

            </div>

        </div>
    );
}
