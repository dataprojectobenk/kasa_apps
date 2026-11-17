import { useState, useEffect } from 'react';
import { FaCashRegister, FaMoneyBillWave, FaHistory, FaSyncAlt } from 'react-icons/fa';
import api from '../services/api';
import { formatRupiah } from '../utils/format';
import { toast } from 'react-toastify';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

export default function DashboardKasir() {
    const [stats, setStats] = useState({
        summary: { jumlahTransaksiHariIni: 0, nominalDiprosesHariIni: 0 },
        transaksiTerakhir: [],
        chartData: []
    });
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchStats = async (isManual = false) => {
        if (isManual) setRefreshing(true);
        try {
            const response = await api.get('/admin/dashboard/stats');
            if (response.data.success) {
                setStats(response.data.data);
                if (isManual) toast.success('Data performa kasir diperbarui.');
            }
        } catch (error) {
            console.error(error);
            toast.error('Gagal mengambil data metrik kasir.');
        } finally {
            setLoading(false);
            if (isManual) setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchStats();
    }, []);

    const todayFormatted = new Date().toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });

    const chartDataConfig = {
        labels: stats.chartData.map(d => d.tanggal),
        datasets: [{
            label: 'Nominal Transaksi (Rp)',
            data: stats.chartData.map(d => d.nominal_diproses),
            borderColor: '#6366f1', // Indigo 500
            backgroundColor: 'rgba(99, 102, 241, 0.08)',
            tension: 0.35,
            fill: true,
            borderWidth: 2.5,
            pointBackgroundColor: '#6366f1',
            pointBorderColor: '#ffffff',
            pointBorderWidth: 2,
            pointRadius: 4,
            pointHoverRadius: 6,
        }],
    };

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            tooltip: { 
                backgroundColor: 'rgba(15, 23, 42, 0.9)',
                titleFont: { size: 12, weight: 'bold' },
                bodyFont: { size: 12 },
                padding: 10,
                cornerRadius: 8,
                callbacks: { label: (context) => ` Total: ${formatRupiah(context.raw)}` } 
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
                <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-sm font-semibold tracking-wide animate-pulse">Menyiapkan area kerja kasir...</p>
            </div>
        );
    }

    return (
        <div className="space-y-5 sm:space-y-6 max-w-7xl mx-auto">
            
            {/* Header Sif Kasir */}
            <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                <div>
                    <div className="flex items-center gap-2">
                        <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">Ringkasan Sif Kasir</h2>
                        <span className="text-[10px] font-bold bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-full border border-indigo-200 uppercase tracking-wider">
                            Shift Aktif
                        </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                        Pantau performa pelayanan dan riwayat transaksi terbaru Anda • <span className="font-semibold text-slate-700">{todayFormatted}</span>
                    </p>
                </div>

                <button
                    onClick={() => fetchStats(true)}
                    disabled={refreshing}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-all disabled:opacity-50 self-start sm:self-auto"
                >
                    <FaSyncAlt className={`text-xs ${refreshing ? 'animate-spin text-indigo-600' : ''}`} />
                    <span>{refreshing ? 'Memperbarui...' : 'Segarkan'}</span>
                </button>
            </div>

            {/* Kartu Metrik Kasir */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                <div className="bg-linear-to-br from-indigo-600 to-indigo-700 text-white p-4.5 sm:p-5 rounded-xl shadow-sm flex items-center justify-between gap-4">
                    <div>
                        <p className="text-indigo-100 font-bold text-xs uppercase tracking-wider mb-1">Santri Dilayani Hari Ini</p>
                        <h3 className="text-2xl sm:text-3xl font-black tracking-tight">{stats.summary.jumlahTransaksiHariIni} <span className="text-base font-semibold text-indigo-200">Transaksi</span></h3>
                    </div>
                    <div className="p-3.5 bg-white/15 backdrop-blur-xs rounded-xl text-2xl text-white">
                        <FaCashRegister />
                    </div>
                </div>

                <div className="bg-linear-to-br from-emerald-600 to-emerald-700 text-white p-4.5 sm:p-5 rounded-xl shadow-sm flex items-center justify-between gap-4">
                    <div>
                        <p className="text-emerald-100 font-bold text-xs uppercase tracking-wider mb-1">Nominal Diproses Hari Ini</p>
                        <h3 className="text-2xl sm:text-3xl font-black tracking-tight truncate">{formatRupiah(stats.summary.nominalDiprosesHariIni)}</h3>
                    </div>
                    <div className="p-3.5 bg-white/15 backdrop-blur-xs rounded-xl text-2xl text-white">
                        <FaMoneyBillWave />
                    </div>
                </div>
            </div>

            {/* Grid Grafik & Transaksi Terakhir */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Grafik Performa Kasir */}
                <div className="lg:col-span-7 xl:col-span-8 bg-white p-4 sm:p-5 rounded-xl shadow-2xs border border-slate-200/90 flex flex-col justify-between">
                    <div className="pb-3 border-b border-slate-100 mb-3">
                        <h3 className="text-base font-bold text-slate-800">Kinerja Pelayanan 7 Hari Terakhir</h3>
                        <p className="text-xs text-slate-400 mt-0.5">Total nominal transaksi yang telah berhasil Anda selesaikan</p>
                    </div>
                    <div className="h-68 sm:h-76 w-full">
                        <Line options={chartOptions} data={chartDataConfig} />
                    </div>
                </div>

                {/* Tabel Transaksi Terakhir */}
                <div className="lg:col-span-5 xl:col-span-4 bg-white p-4 sm:p-5 rounded-xl shadow-2xs border border-slate-200/90 flex flex-col justify-between">
                    <div className="pb-3 border-b border-slate-100 mb-3 flex items-center justify-between">
                        <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                            <FaHistory className="text-indigo-500" />
                            5 Transaksi Terakhir
                        </h3>
                        <span className="text-[11px] font-semibold text-slate-400">Shift Anda</span>
                    </div>

                    <div className="flex-1 space-y-2.5">
                        {stats.transaksiTerakhir.length === 0 ? (
                            <div className="py-12 text-center text-slate-400 text-xs">
                                Belum ada transaksi yang diproses pada sif ini.
                            </div>
                        ) : (
                            stats.transaksiTerakhir.map(trx => (
                                <div key={trx.id} className="p-2.5 bg-slate-50/70 hover:bg-slate-100/70 rounded-lg border border-slate-100 flex justify-between items-center text-xs transition-colors">
                                    <div className="min-w-0 pr-2">
                                        <p className="font-bold text-slate-800 truncate">{trx.santri?.nama || 'Santri Umum'}</p>
                                        <p className="text-[11px] text-slate-400 mt-0.5 font-mono">
                                            {new Date(trx.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB • {trx.kode_trx || `TRX-${trx.id}`}
                                        </p>
                                    </div>
                                    <span className="font-black text-emerald-700 text-xs sm:text-sm shrink-0">
                                        {formatRupiah(trx.total)}
                                    </span>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

        </div>
    );
}
