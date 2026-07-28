import { useState, useEffect } from 'react';
import { FaCashRegister, FaMoneyBillWave, FaHistory } from 'react-icons/fa';
import api from '../services/api';
import { formatRupiah } from '../utils/format';
import { toast } from 'react-toastify';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

export default function DashboardKasir() {
    const [stats, setStats] = useState({
        summary: { jumlahTransaksiHariIni: 0, nominalDiprosesHariIni: 0 },
        transaksiTerakhir: [],
        chartData: []
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const response = await api.get('/admin/dashboard/stats');
                if (response.data.success) setStats(response.data.data);
            } catch (error) {
                toast.error('Gagal mengambil data metrik kasir.');
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, []);

    const chartDataConfig = {
        labels: stats.chartData.map(d => d.tanggal),
        datasets: [{
            label: 'Nominal Transaksi (Rp)',
            data: stats.chartData.map(d => d.nominal_diproses),
            borderColor: '#6366f1', // Indigo 500
            backgroundColor: 'rgba(99, 102, 241, 0.5)',
            tension: 0.4,
            fill: true,
        }],
    };

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            tooltip: { callbacks: { label: (context) => ` Total: ${formatRupiah(context.raw)}` } }
        },
        scales: { y: { ticks: { callback: (value) => `Rp ${value / 1000}K` } } }
    };

    if (loading) return <div className="p-6 text-center text-slate-500 animate-pulse">Menyiapkan area kerja...</div>;

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-slate-800">Ringkasan Sif Kasir</h2>
                <p className="text-sm text-slate-500">Pantau performa pelayanan dan riwayat transaksi terbaru Anda.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Kartu Metrik */}
                <div className="bg-indigo-600 text-white p-6 rounded-xl shadow-md flex items-center gap-4">
                    <div className="p-4 bg-indigo-500 rounded-full text-2xl"><FaCashRegister /></div>
                    <div>
                        <p className="text-indigo-100 font-medium">Santri Dilayani Hari Ini</p>
                        <h3 className="text-3xl font-black">{stats.summary.jumlahTransaksiHariIni} Transaksi</h3>
                    </div>
                </div>
                <div className="bg-emerald-600 text-white p-6 rounded-xl shadow-md flex items-center gap-4">
                    <div className="p-4 bg-emerald-500 rounded-full text-2xl"><FaMoneyBillWave /></div>
                    <div>
                        <p className="text-emerald-100 font-medium">Nominal Diproses Hari Ini</p>
                        <h3 className="text-3xl font-black">{formatRupiah(stats.summary.nominalDiprosesHariIni)}</h3>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Grafik Performa Kasir */}
                <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                    <h3 className="text-lg font-bold text-slate-800 mb-4">Kinerja 7 Hari Terakhir</h3>
                    <div className="h-87.5 w-full">
                        <Line options={chartOptions} data={chartDataConfig} />
                    </div>
                </div>

                {/* Tabel Transaksi Terakhir */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                    <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <FaHistory className="text-slate-400"/> 5 Transaksi Terakhir
                    </h3>
                    <div className="space-y-4">
                        {stats.transaksiTerakhir.length === 0 ? (
                            <p className="text-sm text-slate-500 text-center py-4">Belum ada transaksi hari ini.</p>
                        ) : (
                            stats.transaksiTerakhir.map(trx => (
                                <div key={trx.id} className="flex justify-between items-center border-b border-slate-100 pb-2 last:border-0">
                                    <div>
                                        <p className="font-semibold text-slate-800 text-sm">{trx.santri?.nama || 'Santri Umum'}</p>
                                        <p className="text-xs text-slate-400">{new Date(trx.created_at).toLocaleTimeString('id-ID', {hour: '2-digit', minute:'2-digit'})} • {trx.kode_trx || `TRX-${trx.id}`}</p>
                                    </div>
                                    <span className="font-bold text-emerald-600 text-sm">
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