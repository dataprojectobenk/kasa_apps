import { useState, useEffect, useRef } from 'react';
import { FaPlus, FaEdit, FaTrash, FaBoxOpen, FaSearch, FaWordpress, FaFileUpload, FaFileExcel, FaTimes, FaSpinner, FaBarcode } from 'react-icons/fa';
import { toast } from 'react-toastify';
import api from '../services/api';
import { formatRupiah } from '../utils/format';
import ModalFormProduk from '../components/produk/ModalFormProduk';

import * as XLSX from 'xlsx';

export default function DataProduk() {
    const [produks, setProduks] = useState([]);
    const [loading, setLoading] = useState(false);
    const [pagination, setPagination] = useState({
        currentPage: 1,
        lastPage: 1,
        total: 0,
    });

    // State untuk Import
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);
    const [isImporting, setIsImporting] = useState(false);
    const fileInputRef = useRef(null);


    // --- TAMBAHAN: State untuk pencarian ---
    const [keyword, setKeyword] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editData, setEditData] = useState(null);

    const fetchProduks = async (page = 1, searchQuery = keyword) => {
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


    // Fitur download dari excel
    const handleDownloadTemplate = () => {
        const templateData = [
            {
                deskripsi: 'Mie Instan Goreng',
                barcode: '8998866200225',
                harga_beli: 2500,
                harga_jual: 3500,
                stok: 24
            }
        ];
        const sheet = XLSX.utils.json_to_sheet(templateData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, sheet, "Template Data Produk");
        XLSX.writeFile(workbook, "Template_Import_Produk.xlsx");
    }

    const handleImportExcel = (e) => {
        e.preventDefault();
        const file = fileInputRef.current?.files[0];
        if (!file) {
            toast.warning('Pilih file Excel terlebih dahulu')
            return;
        }

        setIsImporting(true);
        const reader = new FileReader();
        reader.onload = async (evt) => {
            try {
                const bstr = evt.target.result;
                const workbook = XLSX.read(bstr, { type: 'binary' });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                const jsonData = XLSX.utils.sheet_to_json(worksheet);

                // mapping format kolom
                const formattedData = jsonData.map(row => ({
                    deskripsi: row['deskripsi'],
                    barcode: row['barcode'] ? String(row['barcode']).trim() : null,
                    harga_beli: row['harga_beli'],
                    harga_jual: row['harga_jual'],
                    stok: row['stok']
                }));

                const response = await api.post('/admin/produk/import-json', { data: formattedData })

                if (response.data.status) {
                    toast.success(response.data.message || 'Berhasil mengimpor data')
                    setIsImportModalOpen(false)
                    fetchProduks(1)
                }
            } catch (error) {
                console.error(error)
                toast.error('Gagal memproses file Excel. Pastikan format kolom sesuai dengan template');
            } finally {
                setIsImporting(false);
            }
        }
        reader.readAsBinaryString(file);
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden relative">

            <ModalFormProduk
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSuccess={() => fetchProduks(pagination.currentPage)}
                editData={editData}
            />

            {/* MODAL IMPORT EXCEL */}
            {isImportModalOpen && (
                <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-bold text-lg text-slate-800">Import Data Santri</h3>
                            <button onClick={() => setIsImportModalOpen(false)} className="text-slate-400 hover:text-red-500">
                                <FaTimes />
                            </button>
                        </div>

                        <div className="mb-4 p-3 bg-blue-50 text-blue-800 text-sm rounded-lg border border-blue-100">
                            <strong>Langkah-langkah:</strong>
                            <ol className="list-decimal ml-4 mt-1 font-medium text-xs space-y-1">
                                <li>Unduh template file Excel terlebih dahulu.</li>
                                <li>Isi data santri tanpa mengubah nama kolom (baris pertama).</li>
                                <li>Unggah kembali file tersebut di bawah ini.</li>
                            </ol>
                            <button
                                type="button"
                                onClick={handleDownloadTemplate}
                                className="mt-3 flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition-colors"
                            >
                                <FaFileExcel /> Unduh Template .xlsx
                            </button>
                        </div>

                        <form onSubmit={handleImportExcel}>
                            <input
                                type="file"
                                ref={fileInputRef}
                                accept=".xlsx, .xls"
                                className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 mb-6"
                            />

                            <button
                                type="submit"
                                disabled={isImporting}
                                className="w-full flex justify-center items-center gap-2 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold disabled:opacity-50 transition-colors"
                            >
                                {isImporting ? <><FaSpinner className="animate-spin" /> Memproses...</> : 'Mulai Import'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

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
                            placeholder="Cari kode / barcode / nama..."
                            className="w-full sm:w-72 border border-slate-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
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

                    <div className="flex gap-2 w-ful sm:w-auto">
                        <button
                            onClick={() => setIsImportModalOpen(true)}
                            className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap"
                        >
                            <FaFileUpload /> Import Excel
                        </button>
                        <button
                            onClick={handleAdd}
                            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                        >
                            <FaPlus /> Tambah Produk
                        </button>
                    </div>
                </div>
            </div>

            {/* Table Data */}
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-slate-600">
                    <thead className="text-xs text-slate-700 uppercase bg-slate-50 border-b border-slate-200">
                        <tr>
                            <th className="px-6 py-4">Kode & Barcode</th>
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
                                    <td className="px-6 py-4">
                                        <div className="font-mono font-bold text-slate-800 text-xs">
                                            {produk.kode}
                                        </div>
                                        {produk.barcode ? (
                                            <div className="font-mono text-[11px] text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100 inline-flex items-center gap-1 mt-1">
                                                <FaBarcode className="text-[10px]" /> {produk.barcode}
                                            </div>
                                        ) : (
                                            <span className="block text-[11px] text-slate-400 mt-0.5 italic">
                                                -
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 font-medium">
                                        <div>{produk.deskripsi}</div>
                                        {produk.bebas_limit ? (
                                            <span className="inline-block mt-1 text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200 px-1.5 py-0.5 rounded">
                                                Bebas Limit Jajan
                                            </span>
                                        ) : null}
                                    </td>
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