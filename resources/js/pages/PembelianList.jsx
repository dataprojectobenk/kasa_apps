import { useState, useEffect } from 'react';
import { FaPlus, FaBan, FaClipboardList, FaSearch, FaFilter, FaUndo, FaFileExcel } from 'react-icons/fa';
import { toast } from 'react-toastify';
import api from '../services/api';
import { formatRupiah } from '../utils/format';
import ModalFormPembelian from '../components/pembelian/ModalFormPembelian';
import * as XLSX from 'xlsx';

export default function PembelianList() {
    const [pembelians, setPembelians] = useState([]);
    const [loading, setLoading] = useState(false);
    const [isExporting, setIsExporting] = useState(false);
    const [pagination, setPagination] = useState({
        currentPage: 1,
        lastPage: 1,
        total: 0,
    });

    // State untuk Filter
    const [filters, setFilters] = useState({
        search: '',
        tanggal_awal: '',
        tanggal_akhir: ''
    });

    const [isModalOpen, setIsModalOpen] = useState(false);

    const fetchPembelians = async (page = 1) => {
        setLoading(true);
        try {
            const response = await api.get(`/admin/pembelian`, {
                params: {
                    page: page,
                    search: filters.search,
                    tanggal_awal: filters.tanggal_awal,
                    tanggal_akhir: filters.tanggal_akhir
                }
            });
            const result = response.data;

            if (result.success || result.status) {
                setPembelians(result.data.data);
                setPagination({
                    currentPage: result.data.current_page,
                    lastPage: result.data.last_page,
                    total: result.data.total,
                });
            }
        } catch (error) {
            toast.error('Gagal mengambil data riwayat pembelian.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPembelians();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleFilterSubmit = (e) => {
        e.preventDefault();
        fetchPembelians(1);
    };

    const handleResetFilter = () => {
        setFilters({ search: '', tanggal_awal: '', tanggal_akhir: '' });
        // Karena state update bersifat asinkron, kita langsung panggil fungsi api dengan params kosong
        setTimeout(() => fetchPembelians(1), 0); 
    };

    const handleCancel = async (id, kode) => {
        if (window.confirm(`PERINGATAN: Yakin ingin membatalkan transaksi ${kode || id}? Stok barang akan dikurangi secara otomatis.`)) {
            try {
                const response = await api.post(`/admin/pembelian/${id}/cancel`);
                if (response.data.success) {
                    toast.success(response.data.message || 'Transaksi berhasil dibatalkan');
                    fetchPembelians(pagination.currentPage);
                }
            } catch (error) {
                toast.error(error.response?.data?.message || 'Gagal membatalkan transaksi.');
            }
        }
    };

    const handlePageChange = (newPage) => {
        if (newPage >= 1 && newPage <= pagination.lastPage) {
            fetchPembelians(newPage);
        }
    };

    const handleExportExcel = async () => {
        setIsExporting(true);
        const toastId = toast.loading('Menyiapkan file Excel rincian pembelian...');
        try {
            const res = await api.get('/admin/backup/export', {
                params: {
                    type: 'pembelian',
                    search: filters.search,
                    tanggal_awal: filters.tanggal_awal,
                    tanggal_akhir: filters.tanggal_akhir
                }
            });

            if (!res.data.status) throw new Error('Gagal mengambil data.');

            const data = res.data.data;
            const workbook = XLSX.utils.book_new();

            if (data.pembelian && data.pembelian.length > 0) {
                const wsPb = XLSX.utils.json_to_sheet(data.pembelian);
                wsPb['!cols'] = [{ wch: 6 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 40 }, { wch: 12 }, { wch: 15 }];
                XLSX.utils.book_append_sheet(workbook, wsPb, 'Ringkasan Pembelian');
            }

            if (data.pembelian_detail && data.pembelian_detail.length > 0) {
                const wsPbDetail = XLSX.utils.json_to_sheet(data.pembelian_detail);
                wsPbDetail['!cols'] = [{ wch: 6 }, { wch: 18 }, { wch: 18 }, { wch: 15 }, { wch: 15 }, { wch: 16 }, { wch: 30 }, { wch: 18 }, { wch: 12 }, { wch: 18 }, { wch: 12 }];
                XLSX.utils.book_append_sheet(workbook, wsPbDetail, 'Detail Item Pembelian');
            }

            const tglKet = filters.tanggal_awal ? `${filters.tanggal_awal}_sd_${filters.tanggal_akhir || 'kini'}` : 'Semua';
            const filename = `Riwayat_Pembelian_Supplier_${tglKet}.xlsx`;
            XLSX.writeFile(workbook, filename);
            toast.update(toastId, { render: 'File Excel riwayat pembelian berhasil diunduh.', type: 'success', isLoading: false, autoClose: 3000 });
        } catch (error) {
            console.error(error);
            toast.update(toastId, { render: 'Gagal mengekspor riwayat pembelian.', type: 'error', isLoading: false, autoClose: 3000 });
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden relative">
            
            <ModalFormPembelian
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSuccess={() => fetchPembelians(pagination.currentPage)}
            />

            {/* Header */}
            <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                        <FaClipboardList className="text-emerald-600" /> Riwayat Pembelian (Restock)
                    </h2>
                    <p className="text-sm text-slate-500 mt-1">Total {pagination.total} transaksi tercatat</p>
                </div>
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                >
                    <FaPlus /> Tambah Pembelian
                </button>
            </div>

            {/* Filter Section */}
            <form onSubmit={handleFilterSubmit} className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap gap-4 items-end">
                <div className="flex-1 min-w-50">
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Cari Kode Trx / Nota</label>
                    <div className="relative">
                        <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input 
                            type="text" 
                            placeholder="Ketik kode..."
                            value={filters.search}
                            onChange={(e) => setFilters({...filters, search: e.target.value})}
                            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                        />
                    </div>
                </div>
                <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Tanggal Awal</label>
                    <input 
                        type="date" 
                        value={filters.tanggal_awal}
                        onChange={(e) => setFilters({...filters, tanggal_awal: e.target.value})}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                </div>
                <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Tanggal Akhir</label>
                    <input 
                        type="date" 
                        value={filters.tanggal_akhir}
                        onChange={(e) => setFilters({...filters, tanggal_akhir: e.target.value})}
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
                        title="Ekspor riwayat pembelian beserta rincian item per baris"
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
                            <th className="px-6 py-4">Tanggal</th>
                            <th className="px-6 py-4">Kasir / Admin</th>
                            <th className="px-6 py-4 text-right">Total Nominal</th>
                            <th className="px-6 py-4 text-center">Status</th>
                            <th className="px-6 py-4 text-center">Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan="5" className="px-6 py-8 text-center text-slate-500">Memuat data pembelian...</td>
                            </tr>
                        ) : pembelians.length === 0 ? (
                            <tr>
                                <td colSpan="5" className="px-6 py-8 text-center text-slate-500">Tidak ada data ditemukan.</td>
                            </tr>
                        ) : (
                            pembelians.map((trx) => (
                                <tr key={trx.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                                    <td className="px-6 py-4 font-medium">{new Date(trx.tanggal).toISOString().substring(0,10)}</td>
                                    <td className="px-6 py-4">{trx.pengguna?.name || trx.pengguna?.nama || '-'}</td>
                                    <td className="px-6 py-4 text-right font-bold text-slate-800">
                                        {formatRupiah(trx.total)}
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                                            trx.status === 'completed' 
                                                ? 'bg-emerald-100 text-emerald-700' 
                                                : 'bg-red-100 text-red-700'
                                        }`}>
                                            {trx.status === 'completed' ? 'Selesai' : 'Batal'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex justify-center gap-2">
                                            {trx.status !== 'cancel' && (
                                                <button 
                                                    onClick={() => handleCancel(trx.id, trx.kode_trx)} 
                                                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors flex items-center gap-1 text-xs font-medium" 
                                                    title="Batalkan Transaksi"
                                                >
                                                    <FaBan /> Batalkan
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination Controls */}
            {/* ... (Bagian Pagination Sama Persis dengan sebelumnya) ... */}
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