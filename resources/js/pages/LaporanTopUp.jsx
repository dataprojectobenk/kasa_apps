import { useState, useEffect } from 'react';
import {
    FaSearch,
    FaFilter,
    FaTimesCircle,
    FaUndoAlt,
    FaCalendarAlt
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import api from '../services/api';
import { formatRupiah } from '../utils/format';

export default function LaporanTopUp() {
    const [topups, setTopups] = useState([]);
    const [loading, setLoading] = useState(false);

    // State Filter
    const [keyword, setKeyword] = useState('');
    const [status, setStatus] = useState('Semua');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    const [pagination, setPagination] = useState({
        currentPage: 1,
        lastPage: 1,
        total: 0,
    });

    const fetchTopups = async (page = 1) => {
        setLoading(true);
        try {
            const response = await api.get('/admin/laporan/topup', {
                params: {
                    page: page,
                    cari: keyword,
                    status: status,
                    start_date: startDate,
                    end_date: endDate
                }
            });

            if (response.data.status) {
                setTopups(response.data.data.data);
                setPagination({
                    currentPage: response.data.data.current_page,
                    lastPage: response.data.data.last_page,
                    total: response.data.data.total,
                });
            }
        } catch (error) {
            toast.error('Gagal memuat laporan Top Up.');
        } finally {
            setLoading(false);
        }
    };

    // Panggil fetch setiap kali komponen dimuat
    useEffect(() => {
        fetchTopups(1);
    }, []);

    // Handler form submit (Trigger filter & pencarian)
    const handleFilterSubmit = (e) => {
        e.preventDefault();
        fetchTopups(1); // Kembali ke halaman 1 saat filter diterapkan
    };

    // Handler Pembatalan Top Up (Revert)
    const handleCancelTopup = async (topupId) => {
        if (!window.confirm('PERINGATAN: Yakin ingin membatalkan transaksi ini? Saldo santri akan dikurangi secara otomatis.')) {
            return;
        }

        try {
            const response = await api.post(`/admin/topup/${topupId}/cancel`);

            if (response.data.status) {
                toast.success(response.data.message);
                fetchTopups(pagination.currentPage); // Refresh tabel di halaman saat ini
            }
        } catch (error) {
            const errorMessage = error.response?.data?.message || 'Gagal membatalkan Top Up.';
            toast.error(errorMessage);
        }
    };

    const handlePageChange = (newPage) => {
        if (newPage >= 1 && newPage <= pagination.lastPage) {
            fetchTopups(newPage);
        }
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">

            {/* Header & Filter Section */}
            <div className="p-6 border-b border-slate-200 bg-slate-50">
                <div className="mb-5">
                    <h2 className="text-xl font-bold text-slate-800">Laporan Top Up Saldo</h2>
                    <p className="text-sm text-slate-500">Monitor transaksi masuk dan pembatalan (Total: {pagination.total} transaksi)</p>
                </div>

                {/* Perubahan utama: Menggunakan flex-wrap dan items-end */}
                {/* Form Filter dengan CSS Grid yang Sangat Presisi */}
                <form onSubmit={handleFilterSubmit} className="grid grid-cols-12 gap-4 items-end">
                    
                    {/* Pencarian */}
                    <div className="col-span-12 md:col-span-8 lg:col-span-4">
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Cari Santri (NIS / Nama)</label>
                        <div className="relative">
                            <input
                                type="text"
                                placeholder="Masukkan kata kunci..."
                                className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                                value={keyword}
                                onChange={(e) => setKeyword(e.target.value)}
                            />
                            <FaSearch className="absolute left-3 top-2.5 text-slate-400" />
                        </div>
                    </div>

                    {/* Filter Status */}
                    <div className="col-span-12 md:col-span-4 lg:col-span-2">
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
                        <select
                            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                        >
                            <option value="Semua">Semua Status</option>
                            <option value="Berhasil">Berhasil</option>
                            <option value="Dibatalkan">Dibatalkan</option>
                        </select>
                    </div>

                    {/* Filter Tanggal (Dari) */}
                    <div className="col-span-6 md:col-span-4 lg:col-span-2">
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Dari Tanggal</label>
                        <input
                            type="date"
                            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                        />
                    </div>

                    {/* Filter Tanggal (Sampai) */}
                    <div className="col-span-6 md:col-span-4 lg:col-span-2">
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Sampai</label>
                        <input
                            type="date"
                            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                        />
                    </div>

                    {/* Tombol Terapkan */}
                    <div className="col-span-12 md:col-span-4 lg:col-span-2">
                        <button
                            type="submit"
                            className="w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                        >
                            <FaFilter /> Filter
                        </button>
                    </div>
                </form>
            </div>
            {/* Tabel Data */}
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-slate-600">
                    <thead className="text-xs text-slate-700 uppercase bg-slate-100 border-b border-slate-200">
                        <tr>
                            <th className="px-6 py-4">Waktu Transaksi</th>
                            <th className="px-6 py-4">Santri</th>
                            <th className="px-6 py-4 text-right">Nominal Top Up</th>
                            <th className="px-6 py-4">Status</th>
                            <th className="px-6 py-4 text-center">Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan="5" className="px-6 py-10 text-center text-slate-500">
                                    <div className="flex justify-center items-center gap-2">
                                        <FaSearch className="animate-spin text-emerald-500" /> Memuat data laporan...
                                    </div>
                                </td>
                            </tr>
                        ) : topups.length === 0 ? (
                            <tr>
                                <td colSpan="5" className="px-6 py-10 text-center text-slate-500">
                                    Data laporan Top Up tidak ditemukan.
                                </td>
                            </tr>
                        ) : (
                            topups.map((trx) => (
                                <tr key={trx.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                                    <td className="px-6 py-4">
                                        <div className="font-semibold text-slate-800">
                                            {new Date(trx.created_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}
                                        </div>
                                        <div className="text-xs text-slate-400">
                                            {new Date(trx.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="font-bold text-slate-800">{trx.santri?.nama || 'Santri Dihapus'}</div>
                                        <div className="text-xs text-slate-500">NIS: {trx.santri?.nis}</div>
                                    </td>
                                    <td className="px-6 py-4 text-right font-black text-blue-600">
                                        + {formatRupiah(trx.nominal)}
                                        <div className="text-[10px] text-slate-400 font-normal uppercase">
                                            Oleh: {trx.pengguna?.nama || 'Admin'}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${trx.status === 'Berhasil'
                                            ? 'bg-emerald-100 text-emerald-700'
                                            : 'bg-red-100 text-red-700'
                                            }`}>
                                            {trx.status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        {trx.status === 'Berhasil' ? (
                                            <button
                                                onClick={() => handleCancelTopup(trx.id)}
                                                className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-md text-xs font-bold transition-colors inline-flex items-center gap-1.5"
                                                title="Batalkan Transaksi (Tarik Saldo)"
                                            >
                                                <FaUndoAlt /> Batalkan
                                            </button>
                                        ) : (
                                            <span className="text-slate-300 text-xs inline-flex items-center gap-1">
                                                <FaTimesCircle /> Dibatalkan
                                            </span>
                                        )}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination Controls */}
            <div className="p-4 border-t border-slate-200 flex items-center justify-between bg-slate-50">
                <span className="text-sm text-slate-500">
                    Halaman <span className="font-semibold text-slate-800">{pagination.currentPage}</span> dari <span className="font-semibold text-slate-800">{pagination.lastPage}</span>
                </span>
                <div className="flex gap-2">
                    <button
                        onClick={() => handlePageChange(pagination.currentPage - 1)}
                        disabled={pagination.currentPage === 1 || loading}
                        className="px-3 py-1.5 text-sm border border-slate-300 rounded-md bg-white hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                    >
                        Sebelumnya
                    </button>
                    <button
                        onClick={() => handlePageChange(pagination.currentPage + 1)}
                        disabled={pagination.currentPage === pagination.lastPage || loading}
                        className="px-3 py-1.5 text-sm border border-slate-300 rounded-md bg-white hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                    >
                        Selanjutnya
                    </button>
                </div>
            </div>
        </div>
    );
}