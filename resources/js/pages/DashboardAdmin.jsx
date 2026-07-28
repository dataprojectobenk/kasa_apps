import { useState, useEffect } from 'react';
import { FaWallet, FaShoppingCart, FaBoxOpen, FaUsers } from 'react-icons/fa';
import api from '../services/api';
import { formatRupiah } from '../utils/format';
import { toast } from 'react-toastify';
import {
    Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend
} from 'chart.js';
import { Line } from 'react-chartjs-2';

// Registrasi modul Chart.js
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

export default function DashboardAdmin() {
    const [stats, setStats] = useState({
        summary: { totalPenjualanHariIni: 0, totalTopUpBulanIni: 0, jumlahProdukMenipis: 0, jumlahSantriAktif: 0 },
        chartData: []
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const response = await api.get('/admin/dashboard/stats');
                if (response.data.success) setStats(response.data.data);
            } catch (error) {
                toast.error('Gagal mengambil data statistik admin.');
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, []);

    const StatCard = ({ title, value, icon, bgColor, textColor }) => (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex items-center gap-4 transition-transform hover:-translate-y-1">
            <div className={`p-4 rounded-full ${bgColor} ${textColor} text-2xl`}>{icon}</div>
            <div>
                <p className="text-sm text-slate-500 font-medium mb-1">{title}</p>
                <h3 className="text-2xl font-black text-slate-800">{value}</h3>
            </div>
        </div>
    );

    // Konfigurasi Data & Opsi Grafik Chart.js
    const chartDataConfig = {
        labels: stats.chartData.map(d => d.tanggal),
        datasets: [
            {
                label: 'Uang Keluar (Penjualan Koperasi)',
                data: stats.chartData.map(d => d.penjualan),
                borderColor: '#10b981', // Emerald 500
                backgroundColor: 'rgba(16, 185, 129, 0.5)',
                tension: 0.3,
            },
            {
                label: 'Uang Masuk (Top Up Saldo)',
                data: stats.chartData.map(d => d.topup),
                borderColor: '#3b82f6', // Blue 500
                backgroundColor: 'rgba(59, 130, 246, 0.5)',
                tension: 0.3,
            }
        ],
    };

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { position: 'top' },
            tooltip: {
                callbacks: {
                    label: (context) => ` ${context.dataset.label}: ${formatRupiah(context.raw)}`
                }
            }
        },
        scales: {
            y: { ticks: { callback: (value) => `Rp ${value / 1000}K` } }
        }
    };

    if (loading) return <div className="p-6 text-center text-slate-500 animate-pulse">Memuat analitik...</div>;

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-slate-800">Dashboard Manajemen</h2>
                <p className="text-sm text-slate-500">Overview finansial Koperasi Pesantren Mafatih.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard title="Penjualan Hari Ini" value={formatRupiah(stats.summary.totalPenjualanHariIni)} icon={<FaShoppingCart />} bgColor="bg-emerald-100" textColor="text-emerald-600" />
                <StatCard title="Top Up Bulan Ini" value={formatRupiah(stats.summary.totalTopUpBulanIni)} icon={<FaWallet />} bgColor="bg-blue-100" textColor="text-blue-600" />
                <StatCard title="Stok Menipis (<10)" value={stats.summary.jumlahProdukMenipis} icon={<FaBoxOpen />} bgColor="bg-amber-100" textColor="text-amber-600" />
                <StatCard title="Santri Aktif" value={stats.summary.jumlahSantriAktif} icon={<FaUsers />} bgColor="bg-indigo-100" textColor="text-indigo-600" />
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h3 className="text-lg font-bold text-slate-800 mb-6">Tren Transaksi & Top Up (7 Hari Terakhir)</h3>
                <div className="h-87.5 w-full">
                    <Line options={chartOptions} data={chartDataConfig} />
                </div>
            </div>
        </div>
    );
}