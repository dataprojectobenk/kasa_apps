import { useState, useEffect } from 'react';
import { FaSearch, FaFilter, FaUndo, FaReceipt, FaEye, FaFileExcel } from 'react-icons/fa';
import { toast } from 'react-toastify';
import api from '../services/api';
import { formatRupiah } from '../utils/format';
import ModalDetailTransaksi from '../components/laporan/ModalDetailTransaksi';
import * as XLSX from 'xlsx';

export default function DataTransaksi() {

    const [isModalDetailOpen, setIsModalDetailOpen] = useState(false);
    const [selectedTransaksiId, setSelectedTransaksiId] = useState(null);
    const [isExporting, setIsExporting] = useState(false);

    const handleOpenDetail = (id) => {
        setSelectedTransaksiId(id);
        setIsModalDetailOpen(true);
    };

    const [transaksi, setTransaksi] = useState([]);
    const [loading, setLoading] = useState(false);
    const [pagination, setPagination] = useState({
        currentPage: 1,
        lastPage: 1,
        total: 0,
    });

    const [filters, setFilters] = useState({
        search: '',
        tanggal_awal: '',
        tanggal_akhir: ''
    });

    const fetchTransaksi = async (page = 1) => {
        setLoading(true);
        try {
            const response = await api.get('/admin/laporan/transaksi', {
                params: {
                    page: page,
                    search: filters.search,
                    tanggal_awal: filters.tanggal_awal,
                    tanggal_akhir: filters.tanggal_akhir
                }
            });

            const result = response.data;
            if (result.success) {
                setTransaksi(result.data.data);
                setPagination({
                    currentPage: result.data.current_page,
                    lastPage: result.data.last_page,
                    total: result.data.total,
                });
            }
        } catch (error) {
            toast.error('Gagal mengambil data riwayat transaksi.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTransaksi();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleFilterSubmit = (e) => {
        e.preventDefault();
        fetchTransaksi(1);
    };

    const handleResetFilter = () => {
        setFilters({ search: '', tanggal_awal: '', tanggal_akhir: '' });
        setTimeout(() => fetchTransaksi(1), 0);
    };

    const handlePageChange = (newPage) => {
        if (newPage >= 1 && newPage <= pagination.lastPage) {
            fetchTransaksi(newPage);
        }
    };

    const handleExportExcel = async () => {
        setIsExporting(true);
        const toastId = toast.loading('Menyiapkan file Excel rincian transaksi...');
        try {
            const res = await api.get('/admin/backup/export', {
                params: {
                    type: 'transaksi',
                    search: filters.search,
                    tanggal_awal: filters.tanggal_awal,
                    tanggal_akhir: filters.tanggal_akhir
                }
            });

            if (!res.data.status) throw new Error('Gagal mengambil data.');

            const data = res.data.data;
            const workbook = XLSX.utils.book_new();

            if (data.transaksi && data.transaksi.length > 0) {
                const wsTrx = XLSX.utils.json_to_sheet(data.transaksi);
                wsTrx['!cols'] = [{ wch: 6 }, { wch: 18 }, { wch: 18 }, { wch: 15 }, { wch: 25 }, { wch: 18 }, { wch: 40 }, { wch: 18 }, { wch: 20 }, { wch: 10 }, { wch: 15 }];
                XLSX.utils.book_append_sheet(workbook, wsTrx, 'Ringkasan Transaksi');
            }

            if (data.transaksi_detail && data.transaksi_detail.length > 0) {
                const wsDetail = XLSX.utils.json_to_sheet(data.transaksi_detail);
                wsDetail['!cols'] = [{ wch: 6 }, { wch: 18 }, { wch: 18 }, { wch: 12 }, { wch: 22 }, { wch: 15 }, { wch: 16 }, { wch: 30 }, { wch: 16 }, { wch: 12 }, { wch: 16 }, { wch: 16 }, { wch: 15 }, { wch: 10 }];
                XLSX.utils.book_append_sheet(workbook, wsDetail, 'Detail Item Transaksi');
            }

            const tglKet = filters.tanggal_awal ? `${filters.tanggal_awal}_sd_${filters.tanggal_akhir || 'kini'}` : 'Semua';
            const filename = `Riwayat_Transaksi_Santri_${tglKet}.xlsx`;
            XLSX.writeFile(workbook, filename);
            toast.update(toastId, { render: 'File Excel riwayat transaksi berhasil diunduh.', type: 'success', isLoading: false, autoClose: 3000 });
        } catch (error) {
            console.error(error);
            toast.update(toastId, { render: 'Gagal mengekspor riwayat transaksi.', type: 'error', isLoading: false, autoClose: 3000 });
        } finally {
            setIsExporting(false);
        }
    };

    const totalTampil = transaksi.reduce((acc, curr) => acc + (Number(curr.total) || 0), 0);

    return (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden relative">

            <ModalDetailTransaksi
                isOpen={isModalDetailOpen}
                onClose={() => setIsModalDetailOpen(false)}
                transaksiId={selectedTransaksiId}
            />

            {/* Header */}
            <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                        <FaReceipt className="text-emerald-600" /> Riwayat Transaksi Santri
                    </h2>
                    <p className="text-sm text-slate-500 mt-1">Total {pagination.total} transaksi tercatat</p>
                </div>
            </div>

            {/* Filter Section */}
            <form onSubmit={handleFilterSubmit} className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap gap-4 items-end">
                <div className="flex-1 min-w-50">
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Cari Nota / Nama / NIS Santri</label>
                    <div className="relative">
                        <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Ketik kata kunci..."
                            value={filters.search}
                            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                        />
                    </div>
                </div>
                <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Tanggal Awal</label>
                    <input
                        type="date"
                        value={filters.tanggal_awal}
                        onChange={(e) => setFilters({ ...filters, tanggal_awal: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                </div>
                <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Tanggal Akhir</label>
                    <input
                        type="date"
                        value={filters.tanggal_akhir}
                        onChange={(e) => setFilters({ ...filters, tanggal_akhir: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                </div>
                <div className="flex gap-2">
                    <button type="submit" className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-800 text-white rounded-lg text-sm font-medium transition-colors">
                        <FaFilter /> Filter
                    </button>
                    <button type="button" onClick={handleResetFilter} className="flex items-center gap-2 px-4 py-2 border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 rounded-lg text-sm font-medium transition-colors">
                        <FaUndo /> Reset
                    </button>
                    <button
                        type="button"
                        onClick={handleExportExcel}
                        disabled={isExporting}
                        className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium transition-colors shadow-sm disabled:opacity-50"
                        title="Ekspor riwayat transaksi beserta rincian item per baris"
                    >
                        <FaFileExcel /> {isExporting ? 'Mengunduh...' : 'Ekspor Excel'}
                    </button>
                </div>
            </form>

            {/* Table Data */}
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-slate-600">
                    <thead className="text-xs text-slate-700 uppercase bg-white border-b border-slate-200">
                        <tr>
                            <th className="px-6 py-4">Waktu & Nota</th>
                            <th className="px-6 py-4">Santri</th>
                            <th className="px-6 py-4">Kasir</th>
                            <th className="px-6 py-4 text-center">Status</th>
                            <th className="px-6 py-4 text-right">Total Transaksi</th>
                            <th className="px-6 py-4 text-center">Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan="6" className="px-6 py-8 text-center text-slate-500">Memuat data transaksi...</td>
                            </tr>
                        ) : transaksi.length === 0 ? (
                            <tr>
                                <td colSpan="6" className="px-6 py-8 text-center text-slate-500">Tidak ada data ditemukan.</td>
                            </tr>
                        ) : (
                            transaksi.map((trx) => (
                                <tr key={trx.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                                    <td className="px-6 py-4">
                                        <div className="font-semibold text-slate-800 flex items-center gap-2">
                                            {trx.kode_trx}
                                            {/* Badge Darurat Jika is_insidental true */}
                                            {trx.is_insidental && (
                                                <span className="px-2 py-0.5 bg-red-100 text-red-600 rounded text-[10px] uppercase font-bold tracking-wider">
                                                    Darurat
                                                </span>
                                            )}
                                        </div>
                                        {/* Tampilkan Keterangan Darurat */}
                                        {trx.is_insidental ? (
                                            <div className="text-xs text-red-500 font-medium my-1">
                                                Ket: {trx.keterangan_insidental}
                                            </div>
                                        ):""}
                                        <div className="text-xs text-slate-500 mt-0.5">
                                            {new Date(trx.created_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="font-medium text-slate-800">{trx.santri?.nama || 'Non-Member'}</div>
                                        <div className="text-xs text-slate-500">{trx.santri?.nis || '-'}</div>
                                    </td>
                                    <td className="px-6 py-4">{trx.pengguna?.nama || '-'}</td>
                                    <td className="px-6 py-4 text-center">
                                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${trx.status === 'completed' || trx.status === 'PAID' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                                            }`}>
                                            {trx.status === 'PAID' ? 'Sukses' : 'Batal'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-right font-bold text-slate-800">
                                        {formatRupiah(trx.total)}
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex justify-center">
                                            <button
                                                className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors flex items-center gap-1 text-xs font-medium"
                                                title="Lihat Detail"
                                                onClick={() => handleOpenDetail(trx.id)}
                                            >
                                                <FaEye /> Detail
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                    {!loading && transaksi.length > 0 && (
                        <tfoot className="bg-slate-50 font-bold">
                            <tr>
                                <td colSpan="4" className="px-6 py-4 text-right text-slate-700">Total Nominal di Halaman Ini:</td>
                                <td className="px-6 py-4 text-right text-emerald-700 text-base">{formatRupiah(totalTampil)}</td>
                                <td></td>
                            </tr>
                        </tfoot>
                    )}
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
                        className="px-3 py-1.5 text-sm font-medium border border-slate-300 bg-white rounded-md hover:bg-slate-50 disabled:opacity-50"
                    >
                        Sebelumnya
                    </button>
                    <button
                        onClick={() => handlePageChange(pagination.currentPage + 1)}
                        disabled={pagination.currentPage === pagination.lastPage || loading}
                        className="px-3 py-1.5 text-sm font-medium border border-slate-300 bg-white rounded-md hover:bg-slate-50 disabled:opacity-50"
                    >
                        Selanjutnya
                    </button>
                </div>
            </div>
        </div>
    );
}