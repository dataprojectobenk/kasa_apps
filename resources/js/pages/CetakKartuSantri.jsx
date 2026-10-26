import { useState, useEffect } from 'react';
import { 
    FaPrint, FaSearch, FaCheckSquare, FaRegSquare, 
    FaUsers, FaBarcode, FaIdCard, FaSpinner, 
    FaTimes, FaEye, FaFilter, FaCheck, FaTimesCircle
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import Barcode from 'react-barcode';
import api from '../services/api';

export default function CetakKartuSantri() {
    const [santris, setSantris] = useState([]);
    const [loading, setLoading] = useState(false);

    // Filter State
    const [kelas, setKelas] = useState('Semua');
    const [search, setSearch] = useState('');

    // Selection State
    const [selectedIds, setSelectedIds] = useState([]);

    // Modal Preview State
    const [previewSantri, setPreviewSantri] = useState(null);

    const fetchSantris = async () => {
        setLoading(true);
        try {
            const response = await api.get('/admin/santri/print-filter', {
                params: { kelas, search }
            });

            if (response.data.status) {
                setSantris(response.data.data || []);
                // Reset seleksi ketika filter berubah
                setSelectedIds([]);
            }
        } catch (error) {
            toast.error('Gagal mengambil data santri.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSantris();
    }, [kelas]);

    const handleSearch = (e) => {
        if (e) e.preventDefault();
        fetchSantris();
    };

    const handleResetSearch = () => {
        setSearch('');
        // Panggil langsung tanpa query search
        (async () => {
            setLoading(true);
            try {
                const response = await api.get('/admin/santri/print-filter', {
                    params: { kelas, search: '' }
                });
                if (response.data.status) {
                    setSantris(response.data.data || []);
                    setSelectedIds([]);
                }
            } catch {
                toast.error('Gagal memuat data santri.');
            } finally {
                setLoading(false);
            }
        })();
    };

    const handleSelectAll = () => {
        if (selectedIds.length === santris.length && santris.length > 0) {
            setSelectedIds([]); // Deselect all
        } else {
            setSelectedIds(santris.map(s => s.id)); // Select all
        }
    };

    const toggleSelect = (id) => {
        if (selectedIds.includes(id)) {
            setSelectedIds(selectedIds.filter(item => item !== id));
        } else {
            setSelectedIds([...selectedIds, id]);
        }
    };

    const handlePrint = () => {
        if (selectedIds.length === 0) {
            return toast.warning('Pilih minimal 1 santri untuk dicetak!');
        }
        window.open(`/print-barcode?ids=${selectedIds.join(',')}`, '_blank');
    };

    const handlePrintSingle = (id) => {
        window.open(`/print-barcode?ids=${id}`, '_blank');
    };

    // Ambil data santri yang terpilih saja untuk di-render di area print
    const selectedSantrisData = santris.filter(s => selectedIds.includes(s.id));

    return (
        <div className="space-y-6">

            {/* ==========================================
                WIDGET STATISTIK & INFORMASI CETAK
                ========================================== */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                
                {/* Widget 1: Kartu Siap Cetak (Highlight) */}
                <div className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-5 rounded-2xl shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-100">
                            Kartu Terpilih Siap Cetak
                        </p>
                        <h3 className="text-2xl font-black mt-1">
                            {selectedIds.length} <span className="text-sm font-semibold text-emerald-100">Santri</span>
                        </h3>
                        <p className="text-[11px] text-emerald-100/90 mt-1 flex items-center gap-1.5">
                            <FaCheckSquare className="shrink-0 text-emerald-200" /> 
                            {selectedIds.length > 0 ? 'Siap dikirim ke printer' : 'Centang santri di tabel'}
                        </p>
                    </div>
                    <div className="p-3.5 bg-white/10 rounded-2xl text-2xl text-white">
                        <FaPrint />
                    </div>
                </div>

                {/* Widget 2: Total Santri Hasil Filter */}
                <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Santri Tersedia
                        </p>
                        <h3 className="text-2xl font-black text-slate-800 mt-1">
                            {santris.length} <span className="text-sm font-semibold text-slate-500">Santri</span>
                        </h3>
                        <p className="text-[11px] text-slate-500 mt-1">
                            Filter: {kelas === 'Semua' ? 'Semua Kelas' : `Kelas ${kelas}`}
                        </p>
                    </div>
                    <div className="p-3.5 bg-slate-100 text-slate-600 rounded-2xl text-2xl">
                        <FaUsers />
                    </div>
                </div>

                {/* Widget 3: Format & Dimensi Kartu */}
                <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Standar Ukuran Kartu
                        </p>
                        <h3 className="text-lg font-black text-slate-800 mt-1">
                            ID Card KTP / CR80
                        </h3>
                        <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1.5">
                            <FaBarcode className="text-slate-400" /> 85.6 mm × 54 mm (A4 Portrait)
                        </p>
                    </div>
                    <div className="p-3.5 bg-blue-50 text-blue-600 rounded-2xl text-2xl">
                        <FaIdCard />
                    </div>
                </div>

            </div>

            {/* ==========================================
                AREA KONTEN TABEL & FILTER
                ========================================== */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden print:hidden">
                
                {/* Header Kartu */}
                <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-50/50">
                    <div className="flex items-center gap-3">
                        <div className="p-3 bg-emerald-100 text-emerald-700 rounded-xl">
                            <FaBarcode size={22} />
                        </div>
                        <div>
                            <h2 className="text-lg sm:text-xl font-bold text-slate-800">
                                Cetak Kartu Barcode Santri
                            </h2>
                            <p className="text-xs sm:text-sm text-slate-500">
                                Pilih dan cetak kartu barcode identitas santri untuk transaksi kasir (Kertas A4).
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5 w-full md:w-auto">
                        <button
                            onClick={handlePrint}
                            disabled={selectedIds.length === 0}
                            className={`w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold shadow-sm transition active:scale-95 ${
                                selectedIds.length === 0
                                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                    : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20'
                            }`}
                        >
                            <FaPrint /> Cetak {selectedIds.length > 0 ? `${selectedIds.length} Kartu` : 'Kartu Terpilih'}
                        </button>
                    </div>
                </div>

                {/* Filter Bar & Pencarian */}
                <div className="p-4 border-b border-slate-200 bg-white flex flex-col sm:flex-row gap-3 items-stretch sm:items-end justify-between">
                    
                    <div className="flex flex-col sm:flex-row gap-3 flex-1 items-stretch sm:items-end">
                        {/* Selector Filter Kelas */}
                        <div className="w-full sm:w-48">
                            <label className="block text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1.5">
                                <FaFilter className="text-[10px] text-slate-400" /> Tingkat Kelas
                            </label>
                            <select
                                value={kelas}
                                onChange={(e) => setKelas(e.target.value)}
                                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-700 focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
                            >
                                <option value="Semua">Semua Kelas</option>
                                <option value="7">Kelas 7</option>
                                <option value="8">Kelas 8</option>
                                <option value="9">Kelas 9</option>
                                <option value="10">Kelas 10</option>
                                <option value="11">Kelas 11</option>
                                <option value="12">Kelas 12</option>
                            </select>
                        </div>

                        {/* Input Pencarian Nama / NIS */}
                        <form onSubmit={handleSearch} className="flex-1">
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                                Cari Nama atau NIS
                            </label>
                            <div className="relative flex items-center">
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Ketik nama atau nomor induk..."
                                    className="w-full pl-9 pr-20 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-700 focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
                                />
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                                    <FaSearch className="text-xs" />
                                </div>
                                {search && (
                                    <button
                                        type="button"
                                        onClick={handleResetSearch}
                                        className="absolute right-12 text-slate-400 hover:text-slate-600 text-xs p-1"
                                        title="Hapus pencarian"
                                    >
                                        <FaTimesCircle />
                                    </button>
                                )}
                                <button 
                                    type="submit" 
                                    className="absolute right-1 px-3 py-1 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-md transition"
                                >
                                    Cari
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* Quick Selection Actions */}
                    <div className="flex items-center gap-2 shrink-0 pt-1 sm:pt-0">
                        <button
                            type="button"
                            onClick={handleSelectAll}
                            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition flex items-center gap-1.5"
                        >
                            {selectedIds.length === santris.length && santris.length > 0 ? (
                                <>
                                    <FaCheckSquare className="text-emerald-600" /> Batal Pilih Semua
                                </>
                            ) : (
                                <>
                                    <FaRegSquare className="text-slate-500" /> Pilih Semua di Layar
                                </>
                            )}
                        </button>
                    </div>
                </div>

                {/* Tabel Data Santri */}
                <div className="overflow-x-auto max-h-[560px]">
                    <table className="w-full text-sm text-left text-slate-600 relative">
                        <thead className="text-xs uppercase bg-slate-100 text-slate-700 sticky top-0 z-10 border-b border-slate-200">
                            <tr>
                                <th 
                                    className="px-5 py-3.5 w-16 text-center cursor-pointer select-none" 
                                    onClick={handleSelectAll}
                                    title="Pilih / Batal Pilih Semua"
                                >
                                    {selectedIds.length === santris.length && santris.length > 0 ? (
                                        <FaCheckSquare className="text-emerald-600 text-lg mx-auto" />
                                    ) : (
                                        <FaRegSquare className="text-slate-400 text-lg mx-auto" />
                                    )}
                                </th>
                                <th className="px-5 py-3.5">NIS</th>
                                <th className="px-5 py-3.5">Nama Santri</th>
                                <th className="px-5 py-3.5">Kelas</th>
                                <th className="px-5 py-3.5">RFID Card</th>
                                <th className="px-5 py-3.5 text-center w-36">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan="6" className="text-center py-12 text-slate-500">
                                        <div className="flex flex-col items-center justify-center gap-2">
                                            <FaSpinner className="animate-spin text-emerald-600 text-2xl" />
                                            <span className="text-xs font-medium">Memuat data santri...</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : santris.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="text-center py-12 text-slate-500">
                                        <div className="flex flex-col items-center justify-center gap-2">
                                            <FaUsers className="text-slate-300 text-3xl" />
                                            <p className="text-sm font-semibold text-slate-700">Tidak ada data santri ditemukan</p>
                                            <p className="text-xs text-slate-400">Coba ubah kata kunci pencarian atau filter kelas.</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                santris.map((santri) => {
                                    const isSelected = selectedIds.includes(santri.id);
                                    return (
                                        <tr
                                            key={santri.id}
                                            onClick={() => toggleSelect(santri.id)}
                                            className={`cursor-pointer transition-colors ${
                                                isSelected 
                                                    ? 'bg-emerald-50/70 hover:bg-emerald-100/60' 
                                                    : 'hover:bg-slate-50'
                                            }`}
                                        >
                                            {/* Checkbox */}
                                            <td className="px-5 py-3.5 text-center" onClick={(e) => e.stopPropagation()}>
                                                <button
                                                    type="button"
                                                    onClick={() => toggleSelect(santri.id)}
                                                    className="focus:outline-none"
                                                >
                                                    {isSelected ? (
                                                        <FaCheckSquare className="text-emerald-600 text-lg mx-auto" />
                                                    ) : (
                                                        <FaRegSquare className="text-slate-300 hover:text-slate-400 text-lg mx-auto transition" />
                                                    )}
                                                </button>
                                            </td>

                                            {/* NIS */}
                                            <td className="px-5 py-3.5 font-mono font-bold text-slate-900">
                                                <span className="px-2.5 py-1 bg-slate-100 rounded-md text-xs">
                                                    {santri.nis}
                                                </span>
                                            </td>

                                            {/* Nama */}
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center gap-2.5">
                                                    <div className="w-8 h-8 rounded-full bg-slate-800 text-emerald-400 font-bold text-xs flex items-center justify-center shrink-0">
                                                        {santri.nama?.charAt(0) || 'S'}
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-slate-800 leading-tight">
                                                            {santri.nama}
                                                        </p>
                                                        <p className="text-[11px] text-slate-400">
                                                            Santri Pesantren Mafatih
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Kelas */}
                                            <td className="px-5 py-3.5">
                                                <span className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-full text-xs font-semibold">
                                                    Kelas {santri.tingkat_kelas || '-'}
                                                </span>
                                            </td>

                                            {/* RFID Card Tag */}
                                            <td className="px-5 py-3.5">
                                                {santri.rfid_tag ? (
                                                    <span className="font-mono text-xs text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                                                        {santri.rfid_tag}
                                                    </span>
                                                ) : (
                                                    <span className="text-xs text-slate-300">-</span>
                                                )}
                                            </td>

                                            {/* Aksi */}
                                            <td className="px-5 py-3.5 text-center" onClick={(e) => e.stopPropagation()}>
                                                <div className="flex items-center justify-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => setPreviewSantri(santri)}
                                                        className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg text-xs font-semibold transition"
                                                        title="Pratinjau Kartu"
                                                    >
                                                        <FaEye className="text-sm" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handlePrintSingle(santri.id)}
                                                        className="p-1.5 text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg text-xs font-semibold transition"
                                                        title="Cetak Kartu Ini"
                                                    >
                                                        <FaPrint className="text-sm" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Footer Tabel */}
                <div className="p-4 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
                    <div>
                        Menampilkan <strong>{santris.length}</strong> santri | 
                        Terpilih: <strong className="text-emerald-700">{selectedIds.length}</strong> santri
                    </div>
                    <div>
                        Format cetak standar 2 kolom A4 (85.6 mm × 54 mm)
                    </div>
                </div>

            </div>

            {/* ==========================================
                FLOATING BOTTOM ACTION BAR (SAAT ADA SELEKSI)
                ========================================== */}
            {selectedIds.length > 0 && (
                <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900 text-white px-6 py-3.5 rounded-2xl shadow-2xl flex items-center gap-5 border border-slate-700 animate-in fade-in slide-in-from-bottom-4 duration-200">
                    <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                        <span className="text-sm font-semibold">
                            <strong>{selectedIds.length}</strong> kartu santri terpilih
                        </span>
                    </div>

                    <div className="flex items-center gap-2 border-l border-slate-700 pl-4">
                        <button
                            type="button"
                            onClick={() => setSelectedIds([])}
                            className="text-xs text-slate-400 hover:text-white transition px-2 py-1"
                        >
                            Batal Pilih
                        </button>
                        <button
                            type="button"
                            onClick={handlePrint}
                            className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs px-4 py-2 rounded-xl flex items-center gap-2 shadow-lg transition active:scale-95"
                        >
                            <FaPrint /> Cetak Sekarang
                        </button>
                    </div>
                </div>
            )}

            {/* ==========================================
                MODAL PRATINJAU KARTU SANTRI
                ========================================== */}
            {previewSantri && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
                    <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in zoom-in-95 duration-150">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-2">
                                <FaIdCard className="text-emerald-600 text-lg" />
                                <h3 className="font-bold text-slate-800 text-base">
                                    Pratinjau Kartu Santri
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setPreviewSantri(null)}
                                className="text-slate-400 hover:text-slate-600 p-1"
                            >
                                <FaTimes />
                            </button>
                        </div>

                        {/* Mockup Kartu 85.6mm x 54mm */}
                        <div className="flex justify-center p-3 bg-slate-100 rounded-xl">
                            <div className="w-[320px] h-[202px] bg-white rounded-xl shadow-md border border-slate-300 flex flex-col overflow-hidden relative select-none">
                                {/* Header Kartu */}
                                <div className="bg-gradient-to-r from-emerald-800 to-teal-800 text-white text-center py-2 px-3 border-b-2 border-emerald-400">
                                    <h4 className="text-[11px] font-black tracking-widest uppercase text-emerald-200">
                                        Kantin Pesantren
                                    </h4>
                                    <h5 className="text-[10px] font-bold tracking-wider text-white">
                                        MAFATIh PURWAKARTA
                                    </h5>
                                </div>

                                {/* Body Kartu */}
                                <div className="flex-1 flex flex-col items-center justify-center px-4 py-1.5 text-center">
                                    <div className="text-[13px] font-black text-slate-900 uppercase leading-snug line-clamp-1">
                                        {previewSantri.nama}
                                    </div>
                                    <div className="text-[10px] font-semibold text-slate-600 mt-1 flex items-center gap-2">
                                        <span className="font-mono bg-slate-100 px-2 py-0.5 rounded">
                                            NIS: {previewSantri.nis}
                                        </span>
                                        <span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded font-bold">
                                            Kelas {previewSantri.tingkat_kelas || '-'}
                                        </span>
                                    </div>
                                </div>

                                {/* Barcode Area */}
                                <div className="pb-3 flex justify-center">
                                    <Barcode
                                        value={previewSantri.nis}
                                        format="CODE128"
                                        width={1.4}
                                        height={32}
                                        displayValue={true}
                                        fontSize={10}
                                        margin={0}
                                    />
                                </div>

                                {/* Watermark dekorasi */}
                                <div className="absolute right-2 bottom-1 text-[8px] font-bold text-slate-300 tracking-wider">
                                    KASA POS
                                </div>
                            </div>
                        </div>

                        {/* Tombol Aksi Modal */}
                        <div className="flex items-center justify-end gap-2.5 pt-2">
                            <button
                                type="button"
                                onClick={() => setPreviewSantri(null)}
                                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition"
                            >
                                Tutup
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    handlePrintSingle(previewSantri.id);
                                    setPreviewSantri(null);
                                }}
                                className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition flex items-center gap-2 shadow-sm"
                            >
                                <FaPrint /> Cetak Kartu Ini
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ==========================================
                AREA PRINT (HANYA TERLIHAT SAAT DICETAK LANGSUNG)
                ========================================== */}
            <div id='print-area' className="hidden print:block print:w-full">
                <div className="print-grid">
                    {selectedSantrisData.map((santri, index) => (
                        <div key={index} className="id-card">
                            {/* Header Kartu */}
                            <div className="card-header">
                                <h1 className="text-[10px] font-black tracking-widest text-emerald-800 m-0 leading-tight">
                                    Kantin PESANTREN
                                </h1>
                                <h2 className="text-[9px] font-bold text-slate-700 m-0 leading-tight">
                                    MAFATIh PURWAKARTA
                                </h2>
                            </div>

                            {/* Body Kartu (Data Santri) */}
                            <div className="card-body">
                                <div className="text-[12px] font-black text-slate-900 uppercase truncate px-2 text-center mt-2">
                                    {santri.nama}
                                </div>
                                <div className="text-[10px] font-semibold text-slate-600 mt-1">
                                    NIS: {santri.nis} | KELAS: {santri.tingkat_kelas || '-'}
                                </div>
                            </div>

                            {/* Barcode Area */}
                            <div className="card-barcode">
                                <Barcode
                                    value={santri.nis}
                                    format="CODE128"
                                    width={1.5}
                                    height={30}
                                    displayValue={true}
                                    fontSize={10}
                                    margin={0}
                                />
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* ==========================================
                CSS KHUSUS UNTUK UKURAN KARTU & HALAMAN A4
                ========================================== */}
            <style>
                {`
                @media print {
                    body * {
                        visibility: hidden;
                    }

                    #print-area, #print-area * {
                        visibility: visible;
                    }

                    #print-area {
                        position: absolute;
                        left: 0;
                        top: 0;
                        width: 100%;
                        margin: 0;
                        padding: 0;
                    }

                    @page {
                        size: A4 portrait;
                        margin: 10mm;
                    }

                    body {
                        margin: 0;
                        -webkit-print-color-adjust: exact;
                        print-color-adjust: exact;
                    }

                    .print-grid {
                        display: grid;
                        grid-template-columns: repeat(2, 1fr);
                        gap: 10mm;
                        justify-content: center;
                        align-content: start;
                    }

                    .id-card {
                        width: 85.6mm;
                        height: 54mm;
                        border: 1px dashed #cbd5e1;
                        border-radius: 4px;
                        background-color: white;
                        display: flex;
                        flex-direction: column;
                        box-sizing: border-box;
                        overflow: hidden;
                        page-break-inside: avoid;
                    }

                    .card-header {
                        background-color: #ecfdf5 !important; 
                        border-bottom: 2px solid #10b981 !important;
                        text-align: center;
                        padding: 4px 0;
                    }

                    .card-body {
                        flex: 1;
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        justify-content: center;
                    }

                    .card-barcode {
                        padding-bottom: 6px;
                        display: flex;
                        justify-content: center;
                    }
                }
                `}
            </style>
        </div>
    );
}
