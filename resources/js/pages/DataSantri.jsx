import { useState, useEffect, useRef } from 'react';
import { FaPlus, FaEdit, FaTrash, FaWallet, FaSearch, FaFileDownload, FaFileUpload, FaFileExcel, FaSpinner, FaTimes } from 'react-icons/fa';
import { toast } from 'react-toastify';
import api from '../services/api';
import { formatRupiah } from '../utils/format';
import ModalFormSantri from '../components/santri/ModalFormSantri';
import ModalTopUpSantri from '../components/santri/ModalTopUpSantri';
import * as XLSX from 'xlsx';

export default function DataSantri() {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editData, setEditData] = useState(null);
    const [isTopUpModalOpen, setIsTopUpModalOpen] = useState(false);
    const [selectedSantri, setSelectedSantri] = useState(null);
    const [keyword, setKeyword] = useState('');

    // State untuk Import
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);
    const [isImporting, setIsImporting] = useState(false);
    const fileInputRef = useRef(null);

    const [santris, setSantris] = useState([]);
    const [loading, setLoading] = useState(false);
    const [pagination, setPagination] = useState({
        currentPage: 1,
        lastPage: 1,
        total: 0,
    });

    const fetchSantris = async (page = 1, searchQuery = keyword) => {
        setLoading(true);
        try {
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

    useEffect(() => {
        fetchSantris();
    }, []);

    const handleSearch = (e) => {
        e.preventDefault();
        fetchSantris(1, keyword);
    };

    const handlePageChange = (newPage) => {
        if (newPage >= 1 && newPage <= pagination.lastPage) {
            fetchSantris(newPage);
        }
    };

    const handleAdd = () => {
        setEditData(null);
        setIsModalOpen(true);
    };

    const handleEdit = (santri) => {
        setEditData(santri);
        setIsModalOpen(true);
    };

    const handleDelete = async (id, nama) => {
        if (window.confirm(`PERINGATAN: Apakah Anda yakin ingin menghapus data santri "${nama}"? Data yang sudah dihapus tidak bisa dikembalikan.`)) {
            try {
                const response = await api.delete(`/admin/santri/${id}`);
                if (response.data.status) {
                    toast.success(response.data.pesan || 'Data berhasil dihapus');
                    fetchSantris(pagination.currentPage);
                }
            } catch (error) {
                const msg = error.response?.data?.pesan || 'Gagal menghapus data. Santri mungkin memiliki riwayat transaksi.';
                toast.error(msg);
            }
        }
    };

    const handleOpenTopUp = (santri) => {
        setSelectedSantri(santri);
        setIsTopUpModalOpen(true);
    };

    // --- FITUR DOWNLOAD TEMPLATE EXCEL ---
    const handleDownloadTemplate = () => {
        const templateData = [
            {
                'NIS': '12345678',
                'Kelas': '7A',
                'Nama Lengkap': 'Fulan bin Fulan',
                'Saldo': 0,
                'Limit Harian': 20000
            }
        ];
        const worksheet = XLSX.utils.json_to_sheet(templateData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Template Data Santri");
        XLSX.writeFile(workbook, "Template_Import_Santri.xlsx");
    };

    // --- FITUR IMPORT EXCEL (SheetJS) ---
    const handleImportSubmit = (e) => {
        e.preventDefault();
        const file = fileInputRef.current?.files[0];

        if (!file) {
            toast.warning('Pilih file Excel terlebih dahulu');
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

                // Mapping format kolom
                const formattedData = jsonData.map(row => ({
                    nis: row['NIS'],
                    tingkat_kelas: row['Kelas'],
                    nama: row['Nama Lengkap'],
                    saldo: row['Saldo'] || 0,
                    limit_trx: row['Limit Harian'] || 20000
                }));

                const response = await api.post('/admin/santri/import-json', { data: formattedData });

                if (response.data.status) {
                    toast.success(response.data.message || 'Berhasil mengimpor data');
                    setIsImportModalOpen(false);
                    fetchSantris(1); // Reset ke halaman 1
                }
            } catch (error) {
                console.error(error);
                toast.error('Gagal memproses file Excel. Pastikan format kolom sesuai dengan template.');
            } finally {
                setIsImporting(false);
            }
        };

        reader.readAsBinaryString(file);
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

                        <form onSubmit={handleImportSubmit}>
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

            {/* Header Halaman */}
            <div className="p-6 border-b border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                
                {/* Bagian Judul */}
                <div className="shrink-0">
                    <h2 className="text-xl font-bold text-slate-800">Data Santri</h2>
                    <p className="text-sm text-slate-500">Total {pagination.total} santri terdaftar</p>
                </div>

                {/* Bagian Aksi (Pencarian & Tombol) */}
                <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto flex-wrap justify-end">
                    
                    {/* Form Pencarian */}
                    <form onSubmit={handleSearch} className="flex gap-2 w-full sm:w-auto flex-1 sm:flex-none">
                        <input
                            type="text"
                            placeholder="Cari nama santri..."
                            className="w-full sm:w-56 lg:w-64 border border-slate-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                            value={keyword}
                            onChange={(e) => setKeyword(e.target.value)}
                        />
                        <button
                            type="submit"
                            className="flex items-center justify-center shrink-0 bg-slate-100 hover:bg-slate-200 text-slate-600 px-4 py-2 rounded-lg text-sm transition-colors"
                            title="Cari Data"
                        >
                            <FaSearch />
                        </button>
                    </form>

                    {/* Grup Tombol Aksi */}
                    <div className="flex gap-2 w-full sm:w-auto">
                        <button 
                            onClick={() => setIsImportModalOpen(true)}
                            className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap"
                        >
                            <FaFileUpload /> Import Excel
                        </button>

                        <button 
                            onClick={handleAdd}
                            className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shadow-sm"
                        >
                            <FaPlus /> Tambah Santri
                        </button>
                    </div>

                </div>
            </div>

            {/* Tabel Data */}
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-slate-600">
                    <thead className="text-xs text-slate-700 uppercase bg-slate-50 border-b border-slate-200">
                        <tr>
                            <th className="px-6 py-4">NIS / RFID</th>
                            <th className="px-6 py-4">Nama & Kelas</th>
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
                                    <td className="px-6 py-4">
                                        <div className="font-medium text-slate-800">{santri.nama}</div>
                                        <div className="text-xs text-slate-500">Kelas: {santri.tingkat_kelas || '-'}</div>
                                    </td>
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