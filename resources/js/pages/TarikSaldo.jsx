import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { 
    FaMoneyBillWave, FaSearch, FaPrint, FaHistory, 
    FaCheckCircle, FaSpinner, FaFileExcel, FaTimes, 
    FaWallet, FaExclamationTriangle, FaUserCheck 
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import api from '../services/api';
import { formatRupiah } from '../utils/format';
import * as XLSX from 'xlsx';

export default function TarikSaldo() {
    const [searchParams] = useSearchParams();
    const nisParam = searchParams.get('nis');
    const [activeTab, setActiveTab] = useState('form'); // 'form' | 'riwayat'

    // --- STATE FORM TARIK SALDO ---
    const [keywordSantri, setKeywordSantri] = useState('');
    const [santri, setSantri] = useState(null);
    const [searchingSantri, setSearchingSantri] = useState(false);
    const [nominal, setNominal] = useState('');
    const [keterangan, setKeterangan] = useState('');
    const [pinOtorisasi, setPinOtorisasi] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const inputSantriRef = useRef(null);

    // State Modal Sukses
    const [successModal, setSuccessModal] = useState({
        isOpen: false,
        transaksi: null,
        sisaSaldo: 0,
    });

    // --- STATE RIWAYAT PENARIKAN ---
    const [riwayat, setRiwayat] = useState([]);
    const [loadingRiwayat, setLoadingRiwayat] = useState(false);
    const [totalPenarikan, setTotalPenarikan] = useState(0);
    const [filterCari, setFilterCari] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [pagination, setPagination] = useState({
        currentPage: 1,
        lastPage: 1,
        total: 0,
    });

    // Cari Santri berdasarkan NIS atau RFID
    const searchSantriByKeyword = async (kw) => {
        if (!kw) return;
        setSearchingSantri(true);
        try {
            const res = await api.get(`/admin/santri/search?q=${encodeURIComponent(kw)}`);
            if (res.data.status) {
                if (res.data.tipe_hasil === 'exact') {
                    setSantri(res.data.data);
                } else if (res.data.data && res.data.data.length > 0) {
                    setSantri(res.data.data[0]);
                } else {
                    toast.error('Data santri tidak ditemukan.');
                    setSantri(null);
                }
            }
        } catch (err) {
            toast.error(err.response?.data?.message || 'Santri tidak ditemukan.');
            setSantri(null);
        } finally {
            setSearchingSantri(false);
        }
    };

    const handleCariSantri = async (e) => {
        if (e) e.preventDefault();
        const kw = keywordSantri.trim();
        if (!kw) return toast.warning('Masukkan NIS atau scan kartu santri.');
        searchSantriByKeyword(kw);
    };

    useEffect(() => {
        if (nisParam) {
            setKeywordSantri(nisParam);
            searchSantriByKeyword(nisParam);
        }
    }, [nisParam]);

    // Eksekusi Tarik Tunai
    const handleSubmitTarik = async (e) => {
        e.preventDefault();
        if (!santri) return toast.warning('Pilih data santri terlebih dahulu.');

        const nominalNum = parseFloat(nominal);
        if (isNaN(nominalNum) || nominalNum < 1000) {
            return toast.warning('Nominal penarikan minimal Rp 1.000.');
        }

        if (!keterangan.trim()) {
            return toast.warning('Keterangan / keperluan penarikan wajib diisi.');
        }

        if (!pinOtorisasi.trim()) {
            return toast.warning('PIN Otorisasi wajib diisi.');
        }

        setSubmitting(true);
        try {
            const payload = {
                nis: santri.nis,
                nominal: nominalNum,
                keterangan: keterangan.trim(),
                pin_otorisasi: pinOtorisasi,
            };

            const res = await api.post('/admin/tarik-saldo', payload);

            if (res.data.status) {
                const trx = res.data.data.transaksi;
                const sisa = res.data.data.sisa_saldo;

                setSuccessModal({
                    isOpen: true,
                    transaksi: trx,
                    sisaSaldo: sisa,
                });

                // Reset form
                setNominal('');
                setKeterangan('');
                setPinOtorisasi('');
                setSantri({ ...santri, saldo: sisa });
            }
        } catch (err) {
            const msg = err.response?.data?.pesan || 'Gagal memproses penarikan saldo.';
            toast.error(msg);
        } finally {
            setSubmitting(false);
        }
    };

    // Ambil Data Riwayat Penarikan
    const fetchRiwayat = async (page = 1) => {
        setLoadingRiwayat(true);
        try {
            const res = await api.get('/admin/laporan/tarik-saldo', {
                params: {
                    page: page,
                    cari: filterCari,
                    start_date: startDate,
                    end_date: endDate,
                }
            });

            if (res.data.status) {
                setRiwayat(res.data.data.data || []);
                setTotalPenarikan(res.data.total_penarikan || 0);
                setPagination({
                    currentPage: res.data.data.current_page,
                    lastPage: res.data.data.last_page,
                    total: res.data.data.total,
                });
            }
        } catch (err) {
            toast.error('Gagal memuat riwayat penarikan.');
        } finally {
            setLoadingRiwayat(false);
        }
    };

    useEffect(() => {
        if (activeTab === 'riwayat') {
            fetchRiwayat(1);
        }
    }, [activeTab]);

    const handleFilterSubmit = (e) => {
        e.preventDefault();
        fetchRiwayat(1);
    };

    const handleResetFilter = () => {
        setFilterCari('');
        setStartDate('');
        setEndDate('');
        setTimeout(() => fetchRiwayat(1), 50);
    };

    // Export Riwayat ke Excel
    const handleExportRiwayat = async () => {
        const toastId = toast.loading('Menyiapkan file Excel...');
        try {
            const res = await api.get('/admin/laporan/tarik-saldo', {
                params: {
                    per_page: 'all',
                    cari: filterCari,
                    start_date: startDate,
                    end_date: endDate,
                }
            });

            const rows = res.data.data.data || [];
            if (rows.length === 0) {
                toast.update(toastId, { render: 'Tidak ada data untuk diexport.', type: 'warning', isLoading: false, autoClose: 3000 });
                return;
            }

            const exportData = rows.map((r, idx) => ({
                'No': idx + 1,
                'No. Transaksi': r.kode_trx,
                'Tanggal': r.tanggal ? new Date(r.tanggal).toLocaleString('id-ID') : '-',
                'NIS': r.santri?.nis || '-',
                'Nama Santri': r.santri?.nama || '-',
                'Kelas': r.santri?.tingkat_kelas || '-',
                'Nominal Tarik (Rp)': parseFloat(r.total) || 0,
                'Sisa Saldo (Rp)': parseFloat(r.saldo_akhir) || 0,
                'Keperluan / Catatan': r.keterangan_insidental || '-',
                'Petugas': r.pengguna?.nama || '-',
            }));

            // Tambahkan baris total di akhir
            exportData.push({
                'No': '',
                'No. Transaksi': '',
                'Tanggal': '',
                'NIS': '',
                'Nama Santri': 'TOTAL PENARIKAN',
                'Kelas': '',
                'Nominal Tarik (Rp)': res.data.total_penarikan || 0,
                'Sisa Saldo (Rp)': '',
                'Keperluan / Catatan': '',
                'Petugas': '',
            });

            const ws = XLSX.utils.json_to_sheet(exportData);
            ws['!cols'] = [
                { wch: 6 },
                { wch: 18 },
                { wch: 20 },
                { wch: 12 },
                { wch: 28 },
                { wch: 10 },
                { wch: 18 },
                { wch: 18 },
                { wch: 35 },
                { wch: 18 },
            ];

            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, 'Riwayat Tarik Tunai');
            const dStr = new Date().toISOString().split('T')[0];
            XLSX.writeFile(wb, `Riwayat_Tarik_Saldo_${dStr}.xlsx`);

            toast.update(toastId, { render: 'File berhasil diunduh.', type: 'success', isLoading: false, autoClose: 3000 });
        } catch (err) {
            console.error(err);
            toast.update(toastId, { render: 'Gagal mengekspor riwayat.', type: 'error', isLoading: false, autoClose: 3000 });
        }
    };

    return (
        <div className="space-y-6">

            {/* MODAL KONFIRMASI SUKSES PENARIKAN */}
            {successModal.isOpen && (
                <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border-2 border-emerald-500">
                        <div className="bg-emerald-600 text-white p-6 text-center">
                            <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-2">
                                <FaCheckCircle className="text-3xl text-white" />
                            </div>
                            <h2 className="text-xl font-bold tracking-wide">PENARIKAN BERHASIL!</h2>
                            <p className="text-emerald-100 text-xs mt-0.5">Uang saku santri siap diserahkan</p>
                        </div>

                        <div className="p-6 space-y-4">
                            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-slate-500">Santri:</span>
                                    <span className="font-bold text-slate-800">{successModal.transaksi?.santri?.nama} ({successModal.transaksi?.santri?.nis})</span>
                                </div>
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-slate-500">Nominal Tarik:</span>
                                    <span className="font-bold text-slate-900 text-base">{formatRupiah(successModal.transaksi?.total)}</span>
                                </div>
                                <div className="flex justify-between items-center text-xs">
                                    <span className="text-slate-500">Keperluan:</span>
                                    <span className="font-medium text-slate-700 italic max-w-50 truncate">{successModal.transaksi?.keterangan_insidental}</span>
                                </div>
                                <div className="flex justify-between items-center text-sm border-t border-slate-200 pt-2">
                                    <span className="text-slate-500 font-semibold">{successModal.sisaSaldo < 0 ? 'Hutang Santri:' : 'Sisa Saldo:'}</span>
                                    <span className={`font-bold text-base ${successModal.sisaSaldo < 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                                        {successModal.sisaSaldo < 0 ? `-${formatRupiah(Math.abs(successModal.sisaSaldo))} (Hutang)` : formatRupiah(successModal.sisaSaldo)}
                                    </span>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3 pt-2">
                                <button
                                    onClick={() => window.open(`/print-struk-tarik-saldo/${successModal.transaksi?.id}`, '_blank')}
                                    className="flex items-center justify-center gap-2 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold text-sm transition-colors border border-slate-300"
                                >
                                    <FaPrint /> Cetak Bukti
                                </button>
                                <button
                                    onClick={() => {
                                        setSuccessModal({ isOpen: false, transaksi: null, sisaSaldo: 0 });
                                        setSantri(null);
                                        setKeywordSantri('');
                                        inputSantriRef.current?.focus();
                                    }}
                                    className="flex items-center justify-center gap-2 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm transition-colors shadow-md"
                                >
                                    Selesai
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Header Halaman & Navigasi Tab */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h2 className="text-xl font-bold text-slate-800">Tarik Saldo (Uang Saku)</h2>
                    <p className="text-sm text-slate-500 mt-0.5">Layanan penarikan uang saku tunai dari saldo titipan santri.</p>
                </div>

                {/* Tab Switcher */}
                <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                    <button
                        onClick={() => setActiveTab('form')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                            activeTab === 'form' 
                                ? 'bg-white text-emerald-700 shadow-sm' 
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        <FaMoneyBillWave /> Form Penarikan
                    </button>
                    <button
                        onClick={() => setActiveTab('riwayat')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                            activeTab === 'riwayat' 
                                ? 'bg-white text-emerald-700 shadow-sm' 
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        <FaHistory /> Riwayat Penarikan
                    </button>
                </div>
            </div>

            {/* ===================== TAB 1: FORM PENARIKAN ===================== */}
            {activeTab === 'form' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

                    {/* Kolom Kiri: Pencarian & Data Santri (5 Kolom) */}
                    <div className="lg:col-span-5 space-y-4">
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
                            <h3 className="font-bold text-sm text-slate-800 mb-3 flex items-center gap-2">
                                <FaSearch className="text-slate-400" /> Identitas Santri
                            </h3>

                            <form onSubmit={handleCariSantri} className="flex gap-2 mb-4">
                                <input
                                    type="text"
                                    ref={inputSantriRef}
                                    placeholder="Ketik NIS atau scan kartu RFID..."
                                    className="flex-1 border border-slate-300 rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:border-emerald-500"
                                    value={keywordSantri}
                                    onChange={(e) => setKeywordSantri(e.target.value)}
                                    autoFocus
                                />
                                <button
                                    type="submit"
                                    disabled={searchingSantri}
                                    className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-50"
                                >
                                    {searchingSantri ? <FaSpinner className="animate-spin" /> : 'Cari'}
                                </button>
                            </form>

                            {/* Card Info Santri yang Sedang Dipilih */}
                            {santri ? (
                                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 animate-fade-in">
                                    <div className="flex items-start justify-between border-b border-slate-200 pb-3">
                                        <div>
                                            <h4 className="font-bold text-base text-slate-900">{santri.nama}</h4>
                                            <p className="text-xs text-slate-500">NIS: <span className="font-mono font-semibold text-slate-700">{santri.nis}</span> | Kelas: {santri.tingkat_kelas || '-'}</p>
                                        </div>
                                        <span className="text-[11px] font-semibold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">
                                            Aktif
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between pt-1">
                                        <div>
                                            <p className="text-xs text-slate-500 font-medium">Saldo Tersedia:</p>
                                            <h3 className="text-2xl font-black text-emerald-600 mt-0.5">
                                                {formatRupiah(santri.saldo)}
                                            </h3>
                                        </div>
                                        <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl text-xl">
                                            <FaWallet />
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="text-center py-8 text-slate-400 border border-dashed border-slate-200 rounded-xl">
                                    <p className="text-xs">Silakan scan kartu atau masukkan NIS santri untuk melihat sisa saldo.</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Kolom Kanan: Form Penarikan Uang (7 Kolom) */}
                    <div className="lg:col-span-7">
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                            <h3 className="font-bold text-base text-slate-800 mb-4 flex items-center gap-2">
                                <FaMoneyBillWave className="text-emerald-600" /> Rincian Pengambilan Uang Saku
                            </h3>

                            <form onSubmit={handleSubmitTarik} className="space-y-5">
                                {/* Input Nominal */}
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                        Nominal Penarikan (Rp) *
                                    </label>
                                    <input
                                        type="number"
                                        min="1000"
                                        step="1000"
                                        placeholder="Contoh: 50000"
                                        className="w-full text-lg font-bold border border-slate-300 rounded-xl px-4 py-2.5 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                                        value={nominal}
                                        onChange={(e) => setNominal(e.target.value)}
                                        required
                                    />

                                    {/* Tombol Nominal Cepat */}
                                    <div className="flex flex-wrap gap-2 mt-2">
                                        {[10000, 20000, 50000, 100000].map((val) => (
                                            <button
                                                key={val}
                                                type="button"
                                                onClick={() => setNominal(val.toString())}
                                                className="px-2.5 py-1 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors border border-slate-200"
                                            >
                                                +{formatRupiah(val)}
                                            </button>
                                        ))}
                                        {santri && santri.saldo > 0 && (
                                            <button
                                                type="button"
                                                onClick={() => setNominal(santri.saldo.toString())}
                                                className="px-2.5 py-1 text-xs font-bold bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-lg transition-colors border border-amber-200"
                                            >
                                                Tarik Semua ({formatRupiah(santri.saldo)})
                                            </button>
                                        )}
                                    </div>

                                    {/* Peringatan Penarikan Melebihi Saldo Menjadi Hutang */}
                                    {santri && parseFloat(nominal) > santri.saldo && (
                                        <div className="mt-2.5 p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5 text-xs text-amber-800 animate-fade-in-up">
                                            <FaExclamationTriangle className="text-amber-600 text-sm mt-0.5 shrink-0" />
                                            <div>
                                                <span className="font-bold">Kebutuhan Mendesak (Melebihi Saldo):</span> Saldo santri saat ini {formatRupiah(santri.saldo)}. Penarikan sebesar {formatRupiah(parseFloat(nominal))} akan menghasilkan saldo minus dan tercatat sebagai <strong>Hutang Santri ke Pesantren</strong> sebesar {formatRupiah(parseFloat(nominal) - santri.saldo)}.
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Input Keterangan Keperluan */}
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                        Catatan / Keperluan Penarikan *
                                    </label>
                                    <textarea
                                        rows="2"
                                        placeholder="Tuliskan alasan penarikan (misal: Ongkos pulang mudik, Beli buku paket fiqih, Biaya berobat ke dokter)..."
                                        className="w-full text-sm border border-slate-300 rounded-xl px-4 py-2.5 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                                        value={keterangan}
                                        onChange={(e) => setKeterangan(e.target.value)}
                                        required
                                    />
                                    <p className="text-[11px] text-slate-400 mt-1">Catatan ini dapat dicari di laporan untuk audit penelusuran uang santri.</p>
                                </div>

                                {/* Input PIN Otorisasi */}
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                        PIN Otorisasi Kasir / Pengurus *
                                    </label>
                                    <input
                                        type="password"
                                        maxLength="6"
                                        placeholder="Masukkan PIN otorisasi..."
                                        className="w-full text-sm font-mono tracking-widest border border-slate-300 rounded-xl px-4 py-2.5 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                                        value={pinOtorisasi}
                                        onChange={(e) => setPinOtorisasi(e.target.value)}
                                        required
                                    />
                                </div>

                                {/* Tombol Submit */}
                                <button
                                    type="submit"
                                    disabled={submitting || !santri || !nominal}
                                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:shadow-none flex items-center justify-center gap-2"
                                >
                                    {submitting ? (
                                        <><FaSpinner className="animate-spin" /> Memproses Penarikan...</>
                                    ) : (
                                        <><FaMoneyBillWave /> Konfirmasi & Tarik Saldo</>
                                    )}
                                </button>
                            </form>
                        </div>
                    </div>

                </div>
            )}

            {/* ===================== TAB 2: RIWAYAT & PENCARIAN CATATAN ===================== */}
            {activeTab === 'riwayat' && (
                <div className="space-y-4">

                    {/* Filter Pencarian Fleksibel */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
                        <form onSubmit={handleFilterSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                            {/* Pencarian multi-kolom termasuk keterangan */}
                            <div className="sm:col-span-5">
                                <label className="block text-xs font-bold text-slate-600 mb-1">
                                    Cari Nama, NIS, atau Catatan Keperluan:
                                </label>
                                <div className="relative">
                                    <input
                                        type="text"
                                        placeholder="Ketik kata kunci pencarian..."
                                        className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
                                        value={filterCari}
                                        onChange={(e) => setFilterCari(e.target.value)}
                                    />
                                    <FaSearch className="absolute left-3 top-3 text-slate-400 text-xs" />
                                </div>
                            </div>

                            <div className="sm:col-span-2">
                                <label className="block text-xs font-bold text-slate-600 mb-1">Dari Tanggal:</label>
                                <input
                                    type="date"
                                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
                                    value={startDate}
                                    onChange={(e) => setStartDate(e.target.value)}
                                />
                            </div>

                            <div className="sm:col-span-2">
                                <label className="block text-xs font-bold text-slate-600 mb-1">Sampai Tanggal:</label>
                                <input
                                    type="date"
                                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
                                    value={endDate}
                                    onChange={(e) => setEndDate(e.target.value)}
                                />
                            </div>

                            <div className="sm:col-span-3 flex gap-2">
                                <button
                                    type="submit"
                                    disabled={loadingRiwayat}
                                    className="flex-1 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold transition-colors"
                                >
                                    {loadingRiwayat ? <FaSpinner className="animate-spin mx-auto" /> : 'Terapkan Filter'}
                                </button>
                                <button
                                    type="button"
                                    onClick={handleResetFilter}
                                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs font-semibold transition-colors border border-slate-300"
                                    title="Reset Filter"
                                >
                                    Reset
                                </button>
                                <button
                                    type="button"
                                    onClick={handleExportRiwayat}
                                    className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-bold transition-colors border border-emerald-200 flex items-center gap-1"
                                    title="Export Excel"
                                >
                                    <FaFileExcel />
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* Ringkasan Total Penarikan Periode */}
                    <div className="bg-emerald-50/50 border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                        <div>
                            <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Total Penarikan Periode Ini</p>
                            <h3 className="text-2xl font-black text-slate-800 mt-0.5">{formatRupiah(totalPenarikan)}</h3>
                        </div>
                        <span className="text-xs font-bold bg-white text-slate-700 px-3 py-1 rounded-lg border border-slate-200">
                            Total {pagination.total} Transaksi Penarikan
                        </span>
                    </div>

                    {/* Tabel Riwayat */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left text-slate-600">
                                <thead className="text-xs text-slate-700 uppercase bg-slate-50 border-b border-slate-200">
                                    <tr>
                                        <th className="px-5 py-3.5">No. Trx / Waktu</th>
                                        <th className="px-5 py-3.5">Santri</th>
                                        <th className="px-5 py-3.5 text-right">Nominal Tarik</th>
                                        <th className="px-5 py-3.5">Keperluan / Catatan</th>
                                        <th className="px-5 py-3.5 text-right">Sisa Saldo</th>
                                        <th className="px-5 py-3.5">Petugas</th>
                                        <th className="px-5 py-3.5 text-center">Cetak</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {loadingRiwayat ? (
                                        <tr>
                                            <td colSpan="7" className="text-center py-8 text-slate-400">
                                                <FaSpinner className="animate-spin inline mr-2" /> Memuat data riwayat...
                                            </td>
                                        </tr>
                                    ) : riwayat.length === 0 ? (
                                        <tr>
                                            <td colSpan="7" className="text-center py-8 text-slate-400">
                                                Belum ada riwayat penarikan saldo yang sesuai filter.
                                            </td>
                                        </tr>
                                    ) : (
                                        riwayat.map((trx) => (
                                            <tr key={trx.id} className="hover:bg-slate-50 transition-colors">
                                                <td className="px-5 py-3.5">
                                                    <div className="font-mono font-bold text-slate-800">{trx.kode_trx}</div>
                                                    <div className="text-[11px] text-slate-400">
                                                        {new Date(trx.tanggal || trx.created_at).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })}
                                                    </div>
                                                </td>
                                                <td className="px-5 py-3.5">
                                                    <div className="font-semibold text-slate-800">{trx.santri?.nama || 'Umum'}</div>
                                                    <div className="text-xs text-slate-400">NIS: {trx.santri?.nis} ({trx.santri?.tingkat_kelas || '-'})</div>
                                                </td>
                                                <td className="px-5 py-3.5 text-right font-black text-rose-600">
                                                    -{formatRupiah(trx.total)}
                                                </td>
                                                <td className="px-5 py-3.5 text-xs text-slate-700 max-w-62.5">
                                                    <span className="bg-slate-100 px-2 py-1 rounded inline-block wrap-break-word">
                                                        {trx.keterangan_insidental || '-'}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-3.5 text-right font-semibold text-emerald-600">
                                                    {formatRupiah(trx.saldo_akhir)}
                                                </td>
                                                <td className="px-5 py-3.5 text-xs text-slate-500">
                                                    {trx.pengguna?.nama || '-'}
                                                </td>
                                                <td className="px-5 py-3.5 text-center">
                                                    <button
                                                        onClick={() => window.open(`/print-struk-tarik-saldo/${trx.id}`, '_blank')}
                                                        className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
                                                        title="Cetak Bukti Penarikan"
                                                    >
                                                        <FaPrint />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination Footer */}
                        {pagination.lastPage > 1 && (
                            <div className="p-4 border-t border-slate-200 flex justify-between items-center text-xs text-slate-500">
                                <span>Halaman {pagination.currentPage} dari {pagination.lastPage}</span>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => fetchRiwayat(pagination.currentPage - 1)}
                                        disabled={pagination.currentPage === 1 || loadingRiwayat}
                                        className="px-3 py-1.5 border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50"
                                    >
                                        Sebelumnya
                                    </button>
                                    <button
                                        onClick={() => fetchRiwayat(pagination.currentPage + 1)}
                                        disabled={pagination.currentPage === pagination.lastPage || loadingRiwayat}
                                        className="px-3 py-1.5 border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50"
                                    >
                                        Selanjutnya
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                </div>
            )}

        </div>
    );
}
