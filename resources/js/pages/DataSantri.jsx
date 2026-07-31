import { useState, useEffect } from 'react';
import { FaPlus, FaEdit, FaTrash, FaWallet, FaSearch } from 'react-icons/fa';
import { toast } from 'react-toastify';
import api from '../services/api';
import { formatRupiah } from '../utils/format';
import ModalFormSantri from '../components/santri/ModalFormSantri';
import ModalTopUpSantri from '../components/santri/ModalTopUpSantri';

export default function DataSantri() {
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [editData, setEditData] = useState(null);
    // Tambahkan state untuk Top Up
    const [isTopUpModalOpen, setIsTopUpModalOpen] = useState(false);
    const [selectedSantri, setSelectedSantri] = useState(null);

    // --- TAMBAHAN: State untuk pencarian ---
    const [keyword, setKeyword] = useState('');

    // Fungsi trigger modal top up
    const handleOpenTopUp = (santri) => {
        setSelectedSantri(santri);
        setIsTopUpModalOpen(true);
    };

    // Fungsi Buka Modal Tambah
    const handleAdd = () => {
        setEditData(null); // Pastikan null agar masuk ke mode Tambah
        setIsModalOpen(true);
    };

    // Fungsi Buka Modal Edit
    const handleEdit = (santri) => {
        setEditData(santri); // Set data santri yang diklik
        setIsModalOpen(true);
    };

    // Fungsi Hapus Data
    const handleDelete = async (id, nama) => {
        if (window.confirm(`PERINGATAN: Apakah Anda yakin ingin menghapus data santri "${nama}"? Data yang sudah dihapus tidak bisa dikembalikan.`)) {
            try {
                const response = await api.delete(`/admin/santri/${id}`);
                if (response.data.status) {
                    toast.success(response.data.pesan || 'Data berhasil dihapus');
                    fetchSantris(pagination.currentPage); // Refresh tabel
                }
            } catch (error) {
                const msg = error.response?.data?.pesan || 'Gagal menghapus data. Santri mungkin memiliki riwayat transaksi.';
                toast.error(msg);
            }
        }
    };

    const [santris, setSantris] = useState([]);
    const [loading, setLoading] = useState(false);
    const [pagination, setPagination] = useState({
        currentPage: 1,
        lastPage: 1,
        total: 0,
    });

    // Fungsi untuk mengambil data dari backend
    const fetchSantris = async (page = 1, searchQuery = keyword) => {
        setLoading(true);
        try {
            // Sesuaikan endpoint dengan routing Laravel kamu
            const response = await api.get(`/admin/santri?page=${page}&cari=${searchQuery}`);
            const result = response.data;

            if (result.status) {
                setSantris(result.data.data);
                setPagination({
                    currentPage: result.data.current_page,
                    lastPage: result.data.last_page,
                    total: result.data.total,
                });
            }
        } catch (error) {
            toast.error('Gagal mengambil data santri.');
        } finally {
            setLoading(false);
        }
    };

    // --- TAMBAHAN: Fungsi trigger pencarian ---
    const handleSearch = (e) => {
        e.preventDefault();
        fetchSantris(1, keyword); // Reset ke halaman 1 saat mencari
    };

    useEffect(() => {
        fetchSantris();
    }, []);

    const handlePageChange = (newPage) => {
        if (newPage >= 1 && newPage <= pagination.lastPage) {
            fetchSantris(newPage);
        }
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">

            <ModalFormSantri
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSuccess={() => fetchSantris(pagination.currentPage)}
                editData={editData}
            />

            <ModalTopUpSantri
                isOpen={isTopUpModalOpen}
                onClose={() => {
                    setIsTopUpModalOpen(false);
                    setSelectedSantri(null);
                }}
                santri={selectedSantri}
                onSuccess={() => fetchSantris(pagination.currentPage)}
            />

            {/* Header Halaman */}
            <div className="p-6 border-b border-slate-200 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                <div>
                    <h2 className="text-xl font-bold text-slate-800">Data Santri</h2>
                    <p className="text-sm text-slate-500">Total {pagination.total} santri terdaftar</p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
                    {/* Form Pencarian */}
                    <form onSubmit={handleSearch} className="flex gap-2 w-full sm:w-auto">
                        <input
                            type="text"
                            placeholder="Cari nama santri..."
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

                    <button className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap" onClick={handleAdd}>
                        <FaPlus /> Tambah Santri
                    </button>
                </div>
            </div>

            {/* Tabel Data */}
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-slate-600">
                    <thead className="text-xs text-slate-700 uppercase bg-slate-50 border-b border-slate-200">
                        <tr>
                            <th className="px-6 py-4">NIS / RFID</th>
                            <th className="px-6 py-4">Nama Santri</th>
                            <th className="px-6 py-4 text-right">Saldo</th>
                            <th className="px-6 py-4 text-right">Limit Harian</th>
                            <th className="px-6 py-4 text-center">Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan="5" className="px-6 py-8 text-center text-slate-500">
                                    Memuat data...
                                </td>
                            </tr>
                        ) : santris.length === 0 ? (
                            <tr>
                                <td colSpan="5" className="px-6 py-8 text-center text-slate-500">
                                    Belum ada data santri.
                                </td>
                            </tr>
                        ) : (
                            santris.map((santri) => (
                                <tr key={santri.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                                    <td className="px-6 py-4">
                                        <div className="font-semibold text-slate-800">{santri.nis}</div>
                                        <div className="text-xs text-slate-400">{santri.rfid_tag || 'Belum ada RFID'}</div>
                                    </td>
                                    <td className="px-6 py-4 font-medium">{santri.nama}</td>
                                    <td className="px-6 py-4 text-right font-semibold text-emerald-600">
                                        {formatRupiah(santri.saldo)}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        {formatRupiah(santri.limit_trx)}
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex justify-center gap-2">
                                            <button className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Top Up Saldo" onClick={() => handleOpenTopUp(santri)}>
                                                <FaWallet />
                                            </button>
                                            <button className="p-2 text-amber-500 hover:bg-amber-50 rounded-lg transition-colors" title="Edit Data" onClick={() => handleEdit(santri)}>
                                                <FaEdit />
                                            </button>
                                            <button className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Hapus Data" onClick={() => handleDelete(santri.id, santri.nama)}>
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

            {/* Pagination Controls */}
            <div className="p-4 border-t border-slate-200 flex items-center justify-between">
                <span className="text-sm text-slate-500">
                    Halaman <span className="font-semibold text-slate-800">{pagination.currentPage}</span> dari <span className="font-semibold text-slate-800">{pagination.lastPage}</span>
                </span>
                <div className="flex gap-2">
                    <button
                        onClick={() => handlePageChange(pagination.currentPage - 1)}
                        disabled={pagination.currentPage === 1 || loading}
                        className="px-3 py-1.5 text-sm border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Sebelumnya
                    </button>
                    <button
                        onClick={() => handlePageChange(pagination.currentPage + 1)}
                        disabled={pagination.currentPage === pagination.lastPage || loading}
                        className="px-3 py-1.5 text-sm border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Selanjutnya
                    </button>
                </div>
            </div>
        </div>
    );
}