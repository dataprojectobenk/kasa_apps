import { useState, useEffect } from 'react';
import { 
    FaCalendarAlt, 
    FaMoneyBillWave, 
    FaWallet, 
    FaChartLine, 
    FaSpinner 
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import api from '../services/api';
import { formatRupiah } from '../utils/format';

export default function LaporanKeuangan() {
    const currentDate = new Date();
    const [bulan, setBulan] = useState(currentDate.getMonth() + 1); // 1-12
    const [tahun, setTahun] = useState(currentDate.getFullYear());
    
    const [loading, setLoading] = useState(false);
    const [laporan, setLaporan] = useState({
        total_penjualan: 0,
        total_topup_masuk: 0,
        total_saldo_mengendap: 0
    });

    const fetchLaporan = async () => {
        setLoading(true);
        try {
            const response = await api.get('/admin/laporan/bulanan', {
                params: { bulan, tahun }
            });

            if (response.data.status) {
                setLaporan(response.data.data);
            }
        } catch (error) {
            toast.error('Gagal memuat laporan keuangan.');
        } finally {
            setLoading(false);
        }
    };

    // Ambil data setiap kali bulan atau tahun diubah
    useEffect(() => {
        fetchLaporan();
    }, [bulan, tahun]);

    // Opsi array untuk dropdown bulan
    const daftarBulan = [
        { nilai: 1, label: 'Januari' }, { nilai: 2, label: 'Februari' },
        { nilai: 3, label: 'Maret' }, { nilai: 4, label: 'April' },
        { nilai: 5, label: 'Mei' }, { nilai: 6, label: 'Juni' },
        { nilai: 7, label: 'Juli' }, { nilai: 8, label: 'Agustus' },
        { nilai: 9, label: 'September' }, { nilai: 10, label: 'Oktober' },
        { nilai: 11, label: 'November' }, { nilai: 12, label: 'Desember' }
    ];

    return (
        <div className="space-y-6">
            
            {/* Header & Filter Rentang Waktu */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-slate-800">Laporan Keuangan Bulanan</h2>
                    <p className="text-sm text-slate-500">Ringkasan perputaran dana Kantin dan saldo santri</p>
                </div>

                <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                    <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                        <FaCalendarAlt className="text-slate-400 mr-2" />
                        <select 
                            className="bg-transparent text-sm font-semibold text-slate-700 focus:outline-none cursor-pointer"
                            value={bulan}
                            onChange={(e) => setBulan(e.target.value)}
                        >
                            {daftarBulan.map(b => (
                                <option key={b.nilai} value={b.nilai}>{b.label}</option>
                            ))}
                        </select>
                    </div>

                    <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                        <select 
                            className="bg-transparent text-sm font-semibold text-slate-700 focus:outline-none cursor-pointer"
                            value={tahun}
                            onChange={(e) => setTahun(e.target.value)}
                        >
                            <option value="2026">2026</option>
                            <option value="2025">2025</option>
                            <option value="2024">2024</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Loading Indicator */}
            {loading && (
                <div className="flex justify-center items-center py-8">
                    <FaSpinner className="animate-spin text-3xl text-emerald-500" />
                </div>
            )}

            {/* Metrik Kartu (Summary Cards) */}
            {!loading && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    
                    {/* Kartu Uang Masuk (Top Up) */}
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 relative overflow-hidden group">
                        <div className="absolute -right-4 -top-4 w-24 h-24 bg-blue-50 rounded-full transition-transform group-hover:scale-150"></div>
                        <div className="relative z-10 flex justify-between items-start">
                            <div>
                                <p className="text-sm font-semibold text-slate-500 mb-1">Total Top Up Masuk</p>
                                <h3 className="text-3xl font-black text-blue-600">{formatRupiah(laporan.total_topup_masuk)}</h3>
                                <p className="text-xs text-slate-400 mt-2">Dana riil yang diterima Kantin</p>
                            </div>
                            <div className="p-3 bg-blue-100 text-blue-600 rounded-xl">
                                <FaWallet className="text-xl" />
                            </div>
                        </div>
                    </div>

                    {/* Kartu Omset Penjualan Kantin */}
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 relative overflow-hidden group">
                        <div className="absolute -right-4 -top-4 w-24 h-24 bg-emerald-50 rounded-full transition-transform group-hover:scale-150"></div>
                        <div className="relative z-10 flex justify-between items-start">
                            <div>
                                <p className="text-sm font-semibold text-slate-500 mb-1">Omset Penjualan Kantin</p>
                                <h3 className="text-3xl font-black text-emerald-600">{formatRupiah(laporan.total_penjualan)}</h3>
                                <p className="text-xs text-slate-400 mt-2">Pemotongan dari saldo dompet santri</p>
                            </div>
                            <div className="p-3 bg-emerald-100 text-emerald-600 rounded-xl">
                                <FaChartLine className="text-xl" />
                            </div>
                        </div>
                    </div>

                    {/* Kartu Saldo Mengendap (Liabilitas) */}
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 relative overflow-hidden group">
                        <div className="absolute -right-4 -top-4 w-24 h-24 bg-amber-50 rounded-full transition-transform group-hover:scale-150"></div>
                        <div className="relative z-10 flex justify-between items-start">
                            <div>
                                <p className="text-sm font-semibold text-slate-500 mb-1">Total Saldo Siswa</p>
                                <h3 className="text-3xl font-black text-amber-500">{formatRupiah(laporan.total_saldo_mengendap)}</h3>
                                <p className="text-xs text-slate-400 mt-2">Total liabilitas/kewajiban Kantin saat ini</p>
                            </div>
                            <div className="p-3 bg-amber-100 text-amber-500 rounded-xl">
                                <FaMoneyBillWave className="text-xl" />
                            </div>
                        </div>
                    </div>

                </div>
            )}

            {/* Area Informasi Tambahan */}
            <div className="bg-slate-50 p-6 rounded-xl border border-slate-200">
                <h4 className="text-sm font-bold text-slate-800 mb-2">Panduan Membaca Laporan:</h4>
                <ul className="text-sm text-slate-600 space-y-2 list-disc ml-4">
                    <li><strong>Total Top Up Masuk:</strong> Adalah uang tunai (cash) yang disetorkan oleh santri/orang tua ke Kantin selama bulan berjalan.</li>
                    <li><strong>Omset Penjualan Kantin:</strong> Adalah total daya beli santri yang dihabiskan melalui mesin POS Kantin. Ini adalah pemasukan riil kantin.</li>
                    <li><strong>Total Saldo Siswa:</strong> Bersifat <em>Real-Time</em> (tidak dipengaruhi filter bulan). Angka ini menunjukkan total hutang Kantin kepada seluruh santri berupa saldo dompet digital yang belum terpakai.</li>
                </ul>
            </div>

        </div>
    );
}