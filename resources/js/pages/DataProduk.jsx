import { useState, useEffect } from 'react';
import { FaPlus, FaEdit, FaTrash, FaBoxOpen, FaSearch } from 'react-icons/fa';
import { toast } from 'react-toastify';
import api from '../services/api';
import { formatRupiah } from '../utils/format';
import ModalFormProduk from '../components/produk/ModalFormProduk';

export default function DataProduk() {
    const [produks, setProduks] = useState([]);
    const [loading, setLoading] = useState(false);
    const [pagination, setPagination] = useState({
        currentPage: 1,
        lastPage: 1,
        total: 0,
    });

    // --- TAMBAHAN: State untuk pencarian ---
    const [keyword, setKeyword] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editData, setEditData] = useState(null);

    const fetchProduks = async(page = 1, searchQuery = keyword) => {
        setLoading(true);
        try {
            const response = await api.get(`/admin/produk?page=${page}&cari=${searchQuery}`);
            const result = response.data;

            if (result.status) {
                setProduks(result.data.data);
                setPagination({
                    currentPage: result.data.current_page,
                    lastPage: result.data.last_page,
                    total: result.data.total,
                });
            }
        } catch (error) {
            toast.error('Gagal mengambil data produk.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProduks();
    }, []);

    const handleAdd = () => {
        setEditData(null);
        setIsModalOpen(true);
    };

    const handleEdit = (produk) => {
        setEditData(produk);
        setIsModalOpen(true);
    };

    const handleDelete = async (id, nama) => {
        if (window.confirm(`Yakin ingin menghapus produk "${nama}"?`)) {
            try {
                const response = await api.delete(`/admin/produk/${id}`);
                console.log(response)
                if (response.data.status) {
                    toast.success(response.data.message || 'Produk berhasil dihapus');
                    fetchProduks(pagination.currentPage);
                }
            } catch (error) {
                toast.error(error.response?.data?.message || 'Gagal menghapus produk. Barang mungkin sudah ada di histori transaksi.');
            }
        }
    };

    // --- TAMBAHAN: Fungsi trigger pencarian ---
    const handleSearch = (e) => {
        e.preventDefault();
        fetchProduks(1, keyword); // Reset ke halaman 1 saat mencari
    };

    const handlePageChange = (newPage) => {
        if (newPage >= 1 && newPage <= pagination.lastPage) {
            fetchProduks(newPage);
        }
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden relative">

            <ModalFormProduk
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSuccess={() => fetchProduks(pagination.currentPage)}
                editData={editData}
            />

            {/* Header */}
            <div className="p-6 border-b border-slate-200 flex flex-col lg:flex-row lg:justify-between items-start lg:items-center gap-4">
                <div>
                    <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                        <FaBoxOpen className="text-emerald-600" /> Data Produk Kantin
                    </h2>
                    <p className="text-sm text-slate-500 mt-1">Total {pagination.total} jenis barang terdaftar</p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
                    {/* Form Pencarian */}
                    <form onSubmit={handleSearch} className="flex gap-2 w-full sm:w-auto">
                        <input
                            type="text"
                            placeholder="Cari kode / deskripsi"
                            className="w-full sm:w-64 border border-slate-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                            value={keyword}
                            onChange={(e) => setKeyword(e.target.value)}
                        />
                        <button
                            type="submit"
                            className="flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-slate-600 px-4 py-2 rounded-lg text-sm transition-colors"
                            title="Cari Data"
                        >
                            <FaSearch />
                        </button>
                    </form>
                    <button
                        onClick={handleAdd}
                        className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                    >
                        <FaPlus /> Tambah Produk
                    </button>
                </div>
            </div>

            {/* Table Data */}
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-slate-600">
                    <thead className="text-xs text-slate-700 uppercase bg-slate-50 border-b border-slate-200">
                        <tr>
                            <th className="px-6 py-4">Kode / Barcode</th>
                            <th className="px-6 py-4">Nama Produk</th>
                            <th className="px-6 py-4 text-right">Harga Beli</th>
                            <th className="px-6 py-4 text-right">Harga Jual</th>
                            <th className="px-6 py-4 text-center">Stok</th>
                            <th className="px-6 py-4 text-center">Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan="6" className="px-6 py-8 text-center text-slate-500">Memuat data barang...</td>
                            </tr>
                        ) : produks.length === 0 ? (
                            <tr>
                                <td colSpan="6" className="px-6 py-8 text-center text-slate-500">Belum ada data produk.</td>
                            </tr>
                        ) : (
                            produks.map((produk) => (
                                <tr key={produk.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                                    <td className="px-6 py-4 font-mono font-medium text-slate-800">{produk.kode}</td>
                                    <td className="px-6 py-4 font-medium">{produk.deskripsi}</td>
                                    <td className="px-6 py-4 text-right text-slate-500">{formatRupiah(produk.harga_beli)}</td>
                                    <td className="px-6 py-4 text-right font-bold text-emerald-700">{formatRupiah(produk.harga_jual)}</td>
                                    <td className="px-6 py-4 text-center">
                                        {/* Logika UX Peringatan Stok */}
                                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${produk.stok <= 10
                                            ? 'bg-red-100 text-red-700 border border-red-200'
                                            : 'bg-emerald-100 text-emerald-700'
                                            }`}>
                                            {produk.stok}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex justify-center gap-2">
                                            <button onClick={() => handleEdit(produk)} className="p-2 text-amber-500 hover:bg-amber-50 rounded-lg transition-colors" title="Edit Data">
                                                <FaEdit />
                                            </button>
                                            <button onClick={() => handleDelete(produk.id, produk.deskripsi)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Hapus Data">
                                                <FaTrash />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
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