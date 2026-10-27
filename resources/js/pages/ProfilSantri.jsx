import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
    FaArrowLeft, FaUser, FaWallet, FaMoneyBillWave, 
    FaShoppingCart, FaCalendarAlt, FaSearch, FaFileExcel, 
    FaPrint, FaSpinner, FaTimes, FaCheckCircle, 
    FaExclamationTriangle, FaHistory, FaExchangeAlt, 
    FaReceipt, FaQrcode, FaArrowDown, FaArrowUp,
    FaRegCreditCard, FaEdit
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import api from '../services/api';
import { formatRupiah } from '../utils/format';
import ModalTopUpSantri from '../components/santri/ModalTopUpSantri';
import ModalFormSantri from '../components/santri/ModalFormSantri';
import * as XLSX from 'xlsx';

export default function ProfilSantri() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [santri, setSantri] = useState(null);
    const [statistik, setStatistik] = useState({
        total_belanja: 0,
        total_tarik_tunai: 0,
        total_topup: 0,
        belanja_bulan_ini: 0,
        total_mutasi: 0,
    });
    const [mutasiList, setMutasiList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadingMutasi, setLoadingMutasi] = useState(false);

    // Filter Mutasi State
    const [kategoriTab, setKategoriTab] = useState('semua'); // 'semua' | 'belanja' | 'tarik_tunai' | 'topup'
    const [searchKeyword, setSearchKeyword] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [perPage, setPerPage] = useState('20');
    const [pagination, setPagination] = useState({
        currentPage: 1,
        lastPage: 1,
        total: 0,
    });

    // Modals State
    const [isTopUpModalOpen, setIsTopUpModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [selectedDetailTrx, setSelectedDetailTrx] = useState(null);
    const [isExporting, setIsExporting] = useState(false);

    // Fetch Profil Santri & Mutasi
    const fetchProfil = async (page = 1, rowsPerPage = perPage, kat = kategoriTab, kw = searchKeyword, sDate = startDate, eDate = endDate) => {
        setLoadingMutasi(true);
        try {
            const params = {
                page,
                per_page: rowsPerPage,
                jenis: kat,
                cari: kw,
            };

            if (sDate && eDate) {
                params.start_date = sDate;
                params.end_date = eDate;
            }

            const response = await api.get(`/admin/santri/${id}`, { params });

            if (response.data.status) {
                const data = response.data.data;
                setSantri(data.santri);
                setStatistik(data.statistik);
                setMutasiList(data.mutasi.data || []);
                setPagination({
                    currentPage: data.mutasi.current_page,
                    lastPage: data.mutasi.last_page,
                    total: data.mutasi.total,
                });
            }
        } catch (error) {
            console.error('Gagal mengambil profil santri:', error);
            toast.error(error.response?.data?.message || 'Gagal memuat profil santri.');
        } finally {
            setLoading(false);
            setLoadingMutasi(false);
        }
    };

    useEffect(() => {
        fetchProfil(1, perPage, kategoriTab, searchKeyword, startDate, endDate);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id, kategoriTab]);

    const handleSearch = (e) => {
        if (e) e.preventDefault();
        fetchProfil(1, perPage, kategoriTab, searchKeyword, startDate, endDate);
    };

    const handleResetFilter = () => {
        setSearchKeyword('');
        setStartDate('');
        setEndDate('');
        fetchProfil(1, perPage, kategoriTab, '', '', '');
    };

    const handlePageChange = (newPage) => {
        if (newPage >= 1 && newPage <= pagination.lastPage) {
            fetchProfil(newPage, perPage, kategoriTab, searchKeyword, startDate, endDate);
        }
    };

    const handlePerPageChange = (e) => {
        const val = e.target.value;
        setPerPage(val);
        fetchProfil(1, val, kategoriTab, searchKeyword, startDate, endDate);
    };

    // Export Buku Mutasi ke Excel
    const handleExportExcel = async () => {
        if (!santri || mutasiList.length === 0) {
            return toast.warning('Tidak ada data mutasi untuk diekspor.');
        }

        setIsExporting(true);
        try {
            toast.info('Menyiapkan berkas Excel buku mutasi...');
            const response = await api.get(`/admin/santri/${id}`, {
                params: {
                    per_page: 'all',
                    jenis: kategoriTab,
                    cari: searchKeyword,
                    start_date: startDate,
                    end_date: endDate,
                }
            });

            if (!response.data.status) {
                throw new Error('Gagal mengambil data mutasi.');
            }

            const allMutasi = response.data.data.mutasi.data || [];

            const exportRows = allMutasi.map((m, idx) => ({
                'No': idx + 1,
                'Tanggal': new Date(m.tanggal).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }),
                'Kode Transaksi': m.kode_trx,
                'Jenis Mutasi': m.label_kategori,
                'Keterangan': m.keterangan,
                'Arus Kas': m.arus === 'masuk' ? 'MASUK (+)' : 'KELUAR (-)',
                'Nominal (Rp)': m.nominal,
                'Saldo Akhir (Rp)': m.saldo_akhir ?? '-',
                'Petugas': m.petugas,
            }));

            const worksheet = XLSX.utils.json_to_sheet(exportRows);
            worksheet['!cols'] = [
                { wch: 6 },
                { wch: 20 },
                { wch: 18 },
                { wch: 18 },
                { wch: 35 },
                { wch: 14 },
                { wch: 16 },
                { wch: 16 },
                { wch: 20 },
            ];

            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, 'Buku Mutasi');

            const today = new Date().toISOString().split('T')[0];
            XLSX.writeFile(workbook, `Mutasi_${santri.nis}_${santri.nama.replace(/\s+/g, '_')}_${today}.xlsx`);
            toast.success('Buku mutasi berhasil diekspor ke Excel!');
        } catch (error) {
            console.error(error);
            toast.error('Gagal mengekspor data ke Excel.');
        } finally {
            setIsExporting(false);
        }
    };

    if (loading && !santri) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px] text-slate-500 gap-3">
                <FaSpinner className="animate-spin text-3xl text-emerald-600" />
                <p className="text-sm font-semibold">Memuat profil dan mutasi santri...</p>
            </div>
        );
    }

    if (!santri) {
        return (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center space-y-3">
                <FaExclamationTriangle className="text-amber-500 text-3xl mx-auto" />
                <h2 className="text-lg font-bold text-slate-800">Santri Tidak Ditemukan</h2>
                <p className="text-sm text-slate-500">Data santri dengan ID ini mungkin sudah dihapus.</p>
                <button
                    onClick={() => navigate('/santri')}
                    className="px-4 py-2 bg-slate-800 text-white rounded-lg text-sm font-semibold hover:bg-slate-900 transition"
                >
                    Kembali ke Data Santri
                </button>
            </div>
        );
    }

    const isMinus = santri.is_hutang || santri.saldo < 0;

    return (
        <div className="space-y-6">
            
            {/* Modal Top Up */}
            <ModalTopUpSantri
                isOpen={isTopUpModalOpen}
                onClose={() => setIsTopUpModalOpen(false)}
                santri={santri}
                onSuccess={() => fetchProfil(pagination.currentPage, perPage, kategoriTab, searchKeyword, startDate, endDate)}
            />

            {/* Modal Edit Santri */}
            <ModalFormSantri
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                editData={santri}
                onSuccess={() => fetchProfil(pagination.currentPage, perPage, kategoriTab, searchKeyword, startDate, endDate)}
            />

            {/* Modal Detail Barang Belanja */}
            {selectedDetailTrx && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
                    <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95 duration-150">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-2">
                                <FaReceipt className="text-emerald-600 text-lg" />
                                <h3 className="font-bold text-slate-800 text-base">
                                    Rincian Belanja Kasir
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedDetailTrx(null)}
                                className="text-slate-400 hover:text-slate-600 p-1"
                            >
                                <FaTimes />
                            </button>
                        </div>

                        <div className="bg-slate-50 p-3.5 rounded-xl text-xs space-y-1.5 border border-slate-100">
                            <div className="flex justify-between text-slate-600">
                                <span>Nomor Transaksi:</span>
                                <span className="font-mono font-bold text-slate-800">{selectedDetailTrx.kode_trx}</span>
                            </div>
                            <div className="flex justify-between text-slate-600">
                                <span>Waktu:</span>
                                <span className="font-medium text-slate-700">
                                    {new Date(selectedDetailTrx.tanggal).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                                </span>
                            </div>
                            <div className="flex justify-between text-slate-600">
                                <span>Kasir Pelayan:</span>
                                <span className="font-semibold text-slate-800">{selectedDetailTrx.petugas}</span>
                            </div>
                        </div>

                        {/* Tabel Item Belanja */}
                        <div className="border border-slate-200 rounded-xl overflow-hidden max-h-64 overflow-y-auto">
                            <table className="w-full text-xs text-left">
                                <thead className="bg-slate-100 text-slate-700 font-bold uppercase">
                                    <tr>
                                        <th className="px-3.5 py-2.5">Produk</th>
                                        <th className="px-3 py-2.5 text-center">Qty</th>
                                        <th className="px-3 py-2.5 text-right">Harga</th>
                                        <th className="px-3.5 py-2.5 text-right">Subtotal</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {selectedDetailTrx.detail_items && selectedDetailTrx.detail_items.length > 0 ? (
                                        selectedDetailTrx.detail_items.map((item, idx) => (
                                            <tr key={idx} className="hover:bg-slate-50">
                                                <td className="px-3.5 py-2">
                                                    <div className="font-semibold text-slate-800">{item.nama}</div>
                                                    <div className="text-[10px] font-mono text-slate-400">{item.kode || item.barcode || '-'}</div>
                                                </td>
                                                <td className="px-3 py-2 text-center font-bold text-slate-700">{item.jumlah}</td>
                                                <td className="px-3 py-2 text-right text-slate-600">{formatRupiah(item.harga_satuan)}</td>
                                                <td className="px-3.5 py-2 text-right font-bold text-slate-800">{formatRupiah(item.subtotal)}</td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="4" className="px-3.5 py-4 text-center text-slate-500 italic">
                                                {selectedDetailTrx.keterangan || 'Belanja manual / Tanpa rincian produk barcode.'}
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                            <div>
                                <span className="text-xs text-slate-500">Total Belanja:</span>
                                <div className="text-lg font-black text-slate-900">{formatRupiah(selectedDetailTrx.nominal)}</div>
                            </div>
                            <div className="flex gap-2">
                                <a
                                    href={`/print-struk/${selectedDetailTrx.id}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-lg transition flex items-center gap-1.5"
                                >
                                    <FaPrint /> Cetak Struk 58mm
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ==========================================
                HEADER & NAVIGASI KEMBALI
                ========================================== */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => navigate('/santri')}
                        className="p-2.5 bg-white hover:bg-slate-100 text-slate-700 rounded-xl border border-slate-200 shadow-xs transition"
                        title="Kembali ke Data Santri"
                    >
                        <FaArrowLeft />
                    </button>
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-xl font-bold text-slate-900">
                                {santri.nama}
                            </h1>
                            {isMinus ? (
                                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
                                    Hutang ke Pesantren
                                </span>
                            ) : (
                                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                                    Aktif
                                </span>
                            )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                            NIS: <strong className="font-mono text-slate-700">{santri.nis}</strong> | 
                            Kelas: <strong>{santri.tingkat_kelas || '-'}</strong> | 
                            RFID: <span className="font-mono">{santri.rfid_tag || 'Belum terdaftar'}</span>
                        </p>
                    </div>
                </div>

                {/* Tombol Aksi Cepat */}
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        onClick={() => setIsTopUpModalOpen(true)}
                        className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm transition active:scale-95"
                    >
                        <FaWallet /> Top Up Saldo
                    </button>
                    <button
                        onClick={() => navigate(`/tarik-saldo?nis=${santri.nis}`)}
                        className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm transition active:scale-95"
                    >
                        <FaMoneyBillWave /> Tarik Tunai
                    </button>
                    <a
                        href={`/print-barcode?ids=${santri.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded-xl text-xs font-semibold transition"
                    >
                        <FaPrint /> Cetak Kartu
                    </a>
                    <button
                        onClick={() => setIsEditModalOpen(true)}
                        className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded-xl text-xs transition"
                        title="Edit Data Santri"
                    >
                        <FaEdit />
                    </button>
                </div>
            </div>

            {/* ==========================================
                KARTU METRIK KEUANGAN SANTRI
                ========================================== */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                
                {/* 1. Saldo Saat Ini / Hutang */}
                <div className={`p-5 rounded-2xl shadow-sm border flex items-center justify-between ${
                    isMinus 
                        ? 'bg-gradient-to-br from-rose-600 to-red-700 text-white border-rose-300' 
                        : 'bg-gradient-to-br from-emerald-600 to-teal-700 text-white border-emerald-300'
                }`}>
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-white/80">
                            {isMinus ? 'Saldo Minus (Hutang)' : 'Saldo Tersedia'}
                        </p>
                        <h3 className="text-2xl font-black mt-1">
                            {formatRupiah(santri.saldo)}
                        </h3>
                        <p className="text-[11px] text-white/85 mt-1 flex items-center gap-1">
                            {isMinus ? (
                                <><FaExclamationTriangle /> Menjadi piutang santri</>
                            ) : (
                                <><FaCheckCircle /> Dana aktif di kantin</>
                            )}
                        </p>
                    </div>
                    <div className="p-3.5 bg-white/10 rounded-2xl text-2xl text-white">
                        <FaWallet />
                    </div>
                </div>

                {/* 2. Limit Harian & Sisa Kuota Hari Ini */}
                <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Limit Belanja Harian
                        </p>
                        <h3 className="text-2xl font-black text-slate-800 mt-1">
                            {formatRupiah(santri.limit_trx)}
                        </h3>
                        <p className="text-[11px] text-emerald-600 font-semibold mt-1">
                            Sisa hari ini: {formatRupiah(santri.sisa_limit_hari_ini ?? santri.limit_trx)}
                        </p>
                    </div>
                    <div className="p-3.5 bg-blue-50 text-blue-600 rounded-2xl text-2xl">
                        <FaRegCreditCard />
                    </div>
                </div>

                {/* 3. Total Belanja Kantin (Jajan) */}
                <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Total Belanja (Kantin)
                        </p>
                        <h3 className="text-2xl font-black text-slate-800 mt-1">
                            {formatRupiah(statistik.total_belanja)}
                        </h3>
                        <p className="text-[11px] text-slate-500 mt-1">
                            Bulan ini: {formatRupiah(statistik.belanja_bulan_ini)}
                        </p>
                    </div>
                    <div className="p-3.5 bg-amber-50 text-amber-600 rounded-2xl text-2xl">
                        <FaShoppingCart />
                    </div>
                </div>

                {/* 4. Total Top Up & Tarik Tunai */}
                <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Arus Masuk & Keluar Tunai
                        </p>
                        <h3 className="text-sm font-bold text-emerald-600 mt-1 flex items-center gap-1">
                            <FaArrowDown className="text-xs" /> Topup: {formatRupiah(statistik.total_topup)}
                        </h3>
                        <p className="text-sm font-bold text-blue-600 mt-1 flex items-center gap-1">
                            <FaArrowUp className="text-xs" /> Tarik: {formatRupiah(statistik.total_tarik_tunai)}
                        </p>
                    </div>
                    <div className="p-3.5 bg-purple-50 text-purple-600 rounded-2xl text-2xl">
                        <FaExchangeAlt />
                    </div>
                </div>

            </div>

            {/* ==========================================
                TABEL BUKU MUTASI TERPADU (LEDGER)
                ========================================== */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                
                {/* Header Tab Kategori */}
                <div className="border-b border-slate-200 bg-slate-50/50 p-4 sm:p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                        <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                            <FaHistory className="text-emerald-600" /> Buku Mutasi Rekening Santri
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Menampilkan riwayat gabungan seluruh belanja kantin, setoran top up, dan penarikan uang saku.
                        </p>
                    </div>

                    {/* Tombol Kategori Mutasi */}
                    <div className="flex flex-wrap gap-1.5 p-1 bg-slate-200/70 rounded-xl self-stretch sm:self-auto">
                        <button
                            onClick={() => setKategoriTab('semua')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                                kategoriTab === 'semua'
                                    ? 'bg-white text-slate-900 shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            Semua ({statistik.total_mutasi})
                        </button>
                        <button
                            onClick={() => setKategoriTab('belanja')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                                kategoriTab === 'belanja'
                                    ? 'bg-white text-emerald-700 shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            Belanja Kantin
                        </button>
                        <button
                            onClick={() => setKategoriTab('tarik_tunai')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                                kategoriTab === 'tarik_tunai'
                                    ? 'bg-white text-blue-700 shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            Tarik Saldo
                        </button>
                        <button
                            onClick={() => setKategoriTab('topup')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                                kategoriTab === 'topup'
                                    ? 'bg-white text-teal-700 shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            Top Up
                        </button>
                    </div>
                </div>

                {/* Filter Toolbar (Tanggal, Pencarian, Export) */}
                <div className="p-4 border-b border-slate-200 bg-white flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
                    
                    <div className="flex flex-col sm:flex-row gap-2.5 flex-1 items-stretch sm:items-center">
                        {/* Filter Rentang Tanggal */}
                        <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
                            <FaCalendarAlt className="text-slate-400 text-xs" />
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="text-xs bg-transparent border-0 focus:outline-none text-slate-700"
                            />
                            <span className="text-xs text-slate-400">s/d</span>
                            <input
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                className="text-xs bg-transparent border-0 focus:outline-none text-slate-700"
                            />
                        </div>

                        {/* Search Input */}
                        <form onSubmit={handleSearch} className="relative flex-1 max-w-md">
                            <input
                                type="text"
                                value={searchKeyword}
                                onChange={(e) => setSearchKeyword(e.target.value)}
                                placeholder="Cari kode transaksi, produk, catatan..."
                                className="w-full pl-8 pr-16 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-800 focus:bg-white focus:outline-none focus:border-emerald-500"
                            />
                            <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-400">
                                <FaSearch className="text-[10px]" />
                            </div>
                            <button
                                type="submit"
                                className="absolute right-1 top-1 bottom-1 px-2.5 bg-slate-800 text-white rounded text-[11px] font-semibold hover:bg-slate-900 transition"
                            >
                                Cari
                            </button>
                        </form>

                        {(startDate || endDate || searchKeyword) && (
                            <button
                                type="button"
                                onClick={handleResetFilter}
                                className="text-xs text-slate-500 hover:text-red-600 font-semibold px-2 py-1"
                            >
                                Reset
                            </button>
                        )}
                    </div>

                    <div className="flex items-center gap-2 self-end md:self-auto">
                        <select
                            value={perPage}
                            onChange={handlePerPageChange}
                            className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:border-emerald-500"
                        >
                            <option value="15">15 per hal</option>
                            <option value="25">25 per hal</option>
                            <option value="50">50 per hal</option>
                            <option value="all">Semua Mutasi</option>
                        </select>

                        <button
                            type="button"
                            onClick={handleExportExcel}
                            disabled={isExporting || mutasiList.length === 0}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-bold transition disabled:opacity-50"
                        >
                            {isExporting ? <FaSpinner className="animate-spin" /> : <FaFileExcel />}
                            Export Excel
                        </button>
                    </div>
                </div>

                {/* Tabel Data Mutasi */}
                <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left text-slate-600">
                        <thead className="bg-slate-100 uppercase text-slate-700 font-bold border-b border-slate-200">
                            <tr>
                                <th className="px-5 py-3">Waktu & Tanggal</th>
                                <th className="px-5 py-3">Kode Trx</th>
                                <th className="px-5 py-3">Jenis Mutasi</th>
                                <th className="px-5 py-3">Keperluan / Rincian</th>
                                <th className="px-5 py-3 text-right">Arus Dana</th>
                                <th className="px-5 py-3 text-right">Saldo Akhir</th>
                                <th className="px-5 py-3">Petugas</th>
                                <th className="px-5 py-3 text-center w-24">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loadingMutasi ? (
                                <tr>
                                    <td colSpan="8" className="py-12 text-center text-slate-500">
                                        <FaSpinner className="animate-spin text-2xl text-emerald-600 mx-auto mb-2" />
                                        <span>Memuat riwayat transaksi...</span>
                                    </td>
                                </tr>
                            ) : mutasiList.length === 0 ? (
                                <tr>
                                    <td colSpan="8" className="py-12 text-center text-slate-500">
                                        <FaReceipt className="text-slate-300 text-3xl mx-auto mb-2" />
                                        <p className="font-semibold text-slate-700">Belum ada riwayat mutasi.</p>
                                        <p className="text-[11px] text-slate-400">Santri ini belum memiliki transaksi pada filter yang dipilih.</p>
                                    </td>
                                </tr>
                            ) : (
                                mutasiList.map((item, idx) => {
                                    const isMasuk = item.arus === 'masuk';
                                    return (
                                        <tr key={idx} className="hover:bg-slate-50/80 transition">
                                            {/* Tanggal & Waktu */}
                                            <td className="px-5 py-3.5 whitespace-nowrap">
                                                <div className="font-semibold text-slate-800">
                                                    {new Date(item.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                </div>
                                                <div className="text-[10px] text-slate-400">
                                                    {new Date(item.tanggal).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB
                                                </div>
                                            </td>

                                            {/* Kode Transaksi */}
                                            <td className="px-5 py-3.5 font-mono font-bold text-slate-900 whitespace-nowrap">
                                                {item.kode_trx}
                                            </td>

                                            {/* Jenis Mutasi Badge */}
                                            <td className="px-5 py-3.5 whitespace-nowrap">
                                                {item.jenis_kategori === 'belanja' && (
                                                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-800 border border-slate-200">
                                                        Belanja Kantin
                                                    </span>
                                                )}
                                                {item.jenis_kategori === 'tarik_tunai' && (
                                                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                                                        Tarik Tunai
                                                    </span>
                                                )}
                                                {item.jenis_kategori === 'topup' && (
                                                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                                        Top Up Saldo
                                                    </span>
                                                )}
                                            </td>

                                            {/* Rincian / Catatan */}
                                            <td className="px-5 py-3.5 max-w-xs">
                                                <p className="font-medium text-slate-800 truncate" title={item.keterangan}>
                                                    {item.keterangan}
                                                </p>
                                                {item.detail_items && item.detail_items.length > 0 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedDetailTrx(item)}
                                                        className="text-[11px] text-emerald-600 hover:underline font-semibold mt-0.5"
                                                    >
                                                        Lihat {item.detail_items.length} item barang...
                                                    </button>
                                                )}
                                            </td>

                                            {/* Arus Dana (Nominal) */}
                                            <td className="px-5 py-3.5 text-right font-bold whitespace-nowrap">
                                                {isMasuk ? (
                                                    <span className="text-emerald-600">
                                                        + {formatRupiah(item.nominal)}
                                                    </span>
                                                ) : (
                                                    <span className="text-slate-900">
                                                        - {formatRupiah(item.nominal)}
                                                    </span>
                                                )}
                                            </td>

                                            {/* Saldo Akhir */}
                                            <td className="px-5 py-3.5 text-right font-mono font-medium text-slate-700 whitespace-nowrap">
                                                {item.saldo_akhir !== null ? formatRupiah(item.saldo_akhir) : '-'}
                                            </td>

                                            {/* Petugas Kasir / Admin */}
                                            <td className="px-5 py-3.5 text-slate-700 whitespace-nowrap">
                                                {item.petugas}
                                            </td>

                                            {/* Aksi */}
                                            <td className="px-5 py-3.5 text-center whitespace-nowrap">
                                                {item.jenis_kategori === 'belanja' && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedDetailTrx(item)}
                                                        className="p-1.5 text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition"
                                                        title="Lihat Detail Transaksi"
                                                    >
                                                        <FaReceipt />
                                                    </button>
                                                )}
                                                {item.jenis_kategori === 'tarik_tunai' && (
                                                    <a
                                                        href={`/print-struk-tarik-saldo/${item.id}`}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition inline-block"
                                                        title="Cetak Struk Tarik Tunai"
                                                    >
                                                        <FaPrint />
                                                    </a>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Footer & Pagination */}
                <div className="p-4 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
                    <div>
                        Menampilkan <strong>{mutasiList.length}</strong> dari <strong>{pagination.total}</strong> mutasi tercatat
                    </div>

                    {pagination.lastPage > 1 && (
                        <div className="flex items-center gap-1">
                            <button
                                onClick={() => handlePageChange(pagination.currentPage - 1)}
                                disabled={pagination.currentPage <= 1}
                                className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-50 transition"
                            >
                                Sebelumnya
                            </button>
                            <span className="px-3 py-1 font-semibold text-slate-700">
                                {pagination.currentPage} / {pagination.lastPage}
                            </span>
                            <button
                                onClick={() => handlePageChange(pagination.currentPage + 1)}
                                disabled={pagination.currentPage >= pagination.lastPage}
                                className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-50 transition"
                            >
                                Selanjutnya
                            </button>
                        </div>
                    )}
                </div>

            </div>

        </div>
    );
}

