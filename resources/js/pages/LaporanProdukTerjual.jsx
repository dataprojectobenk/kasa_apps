import { useState, useEffect, useMemo } from 'react';
import { 
    FaBoxes, FaSearch, FaFilter, FaUndo, 
    FaFileExcel, FaSpinner, FaCoins, FaCashRegister, 
    FaChartPie, FaCalendarAlt, FaBarcode, FaColumns,
    FaChevronDown, FaChevronUp
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import api from '../services/api';
import { formatRupiah } from '../utils/format';
import * as XLSX from 'xlsx';

export default function LaporanProdukTerjual() {
    const todayStr = new Date().toISOString().split('T')[0];

    const [filters, setFilters] = useState({
        tanggal_awal: todayStr,
        tanggal_akhir: todayStr,
        search: ''
    });

    const [quickRange, setQuickRange] = useState('today');
    const [showCustomDate, setShowCustomDate] = useState(false);
    const [viewMode, setViewMode] = useState('compact'); // 'compact' (HD-optimized) | 'detailed' (10 columns)
    const [loading, setLoading] = useState(false);
    const [isExporting, setIsExporting] = useState(false);

    const [laporan, setLaporan] = useState({
        ringkasan: {
            total_item_terjual: 0,
            total_omset: 0,
            total_hpp: 0,
            total_laba_kotor: 0,
            margin_persen: 0,
            total_jenis_produk: 0
        },
        produk_terjual: []
    });

    const fetchLaporan = async (customFilters = filters) => {
        setLoading(true);
        try {
            const res = await api.get('/admin/laporan/produk-terjual', {
                params: {
                    tanggal_awal: customFilters.tanggal_awal,
                    tanggal_akhir: customFilters.tanggal_akhir,
                    search: customFilters.search
                }
            });

            if (res.data.status) {
                setLaporan({
                    ringkasan: res.data.ringkasan,
                    produk_terjual: res.data.data || []
                });
            }
        } catch (error) {
            console.error(error);
            toast.error(error.response?.data?.message || 'Gagal memuat laporan stok terjual.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLaporan();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Filter Periode Cepat
    const handleQuickRange = (rangeKey) => {
        setQuickRange(rangeKey);
        const now = new Date();
        let awal = todayStr;
        let akhir = todayStr;

        if (rangeKey === 'today') {
            awal = todayStr;
            akhir = todayStr;
            setShowCustomDate(false);
        } else if (rangeKey === 'yesterday') {
            const y = new Date();
            y.setDate(now.getDate() - 1);
            awal = y.toISOString().split('T')[0];
            akhir = awal;
            setShowCustomDate(false);
        } else if (rangeKey === 'last7') {
            const d7 = new Date();
            d7.setDate(now.getDate() - 6);
            awal = d7.toISOString().split('T')[0];
            akhir = todayStr;
            setShowCustomDate(false);
        } else if (rangeKey === 'thisMonth') {
            const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
            awal = firstDay.toISOString().split('T')[0];
            akhir = todayStr;
            setShowCustomDate(false);
        } else if (rangeKey === 'custom') {
            setShowCustomDate(prev => !prev);
            return;
        }

        const newFilters = { ...filters, tanggal_awal: awal, tanggal_akhir: akhir };
        setFilters(newFilters);
        fetchLaporan(newFilters);
    };

    const handleFilterSubmit = (e) => {
        e.preventDefault();
        fetchLaporan();
    };

    const handleResetFilter = () => {
        const resetData = {
            tanggal_awal: todayStr,
            tanggal_akhir: todayStr,
            search: ''
        };
        setFilters(resetData);
        setQuickRange('today');
        setShowCustomDate(false);
        fetchLaporan(resetData);
    };

    // Ekspor Excel (Selalu mengekspor data komprehensif lengkap)
    const handleExportExcel = () => {
        if (!laporan.produk_terjual || laporan.produk_terjual.length === 0) {
            toast.warning('Tidak ada data produk terjual untuk diekspor.');
            return;
        }

        setIsExporting(true);
        const toastId = toast.loading('Menyiapkan file Excel...');

        try {
            const workbook = XLSX.utils.book_new();

            // Sheet 1: Ringkasan
            const summaryRows = [
                { Parameter: 'Periode Awal', Nilai: filters.tanggal_awal },
                { Parameter: 'Periode Akhir', Nilai: filters.tanggal_akhir },
                { Parameter: 'Total Kuantitas Terjual', Nilai: `${laporan.ringkasan.total_item_terjual} pcs` },
                { Parameter: 'Total Omset Penjualan', Nilai: laporan.ringkasan.total_omset },
                { Parameter: 'Total Modal (HPP)', Nilai: laporan.ringkasan.total_hpp },
                { Parameter: 'Estimasi Laba Kotor', Nilai: laporan.ringkasan.total_laba_kotor },
                { Parameter: 'Estimasi Margin Keuntungan', Nilai: `${laporan.ringkasan.margin_persen}%` },
                { Parameter: 'Jumlah Varian Produk Terjual', Nilai: laporan.ringkasan.total_jenis_produk },
            ];
            const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
            wsSummary['!cols'] = [{ wch: 28 }, { wch: 25 }];
            XLSX.utils.book_append_sheet(workbook, wsSummary, 'Ringkasan Laporan');

            // Sheet 2: Daftar Item Terjual Lengkap
            const detailRows = laporan.produk_terjual.map((item, idx) => ({
                'No': idx + 1,
                'Kode Produk': item.kode || '-',
                'Barcode Pabrik': item.barcode || '-',
                'Nama Produk': item.deskripsi || '-',
                'Sisa Stok Saat Ini': Number(item.sisa_stok) || 0,
                'Harga Beli / HPP (Rp)': Number(item.harga_beli) || 0,
                'Harga Jual (Rp)': Number(item.harga_jual) || 0,
                'Jumlah Terjual (Pcs)': Number(item.total_terjual) || 0,
                'Total Omset (Rp)': Number(item.total_omset) || 0,
                'Total HPP Modal (Rp)': Number(item.total_hpp) || 0,
                'Laba Kotor (Rp)': Number(item.laba_kotor) || 0,
            }));

            const wsDetail = XLSX.utils.json_to_sheet(detailRows);
            wsDetail['!cols'] = [
                { wch: 6 },
                { wch: 15 },
                { wch: 18 },
                { wch: 35 },
                { wch: 18 },
                { wch: 20 },
                { wch: 18 },
                { wch: 20 },
                { wch: 20 },
                { wch: 20 },
                { wch: 20 }
            ];
            XLSX.utils.book_append_sheet(workbook, wsDetail, 'Stok Produk Terjual');

            const tglKet = `${filters.tanggal_awal}_sd_${filters.tanggal_akhir}`;
            const filename = `Laporan_Stok_Terjual_${tglKet}.xlsx`;
            XLSX.writeFile(workbook, filename);

            toast.update(toastId, {
                render: 'File Excel laporan stok terjual berhasil diunduh.',
                type: 'success',
                isLoading: false,
                autoClose: 3000
            });
        } catch (error) {
            console.error(error);
            toast.update(toastId, {
                render: 'Gagal mengekspor data ke Excel.',
                type: 'error',
                isLoading: false,
                autoClose: 3000
            });
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <div className="space-y-4">

            {/* TOOLBAR UTAMA TERPADU (Compact All-in-One Bar) */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-3">
                {/* Baris Atas: Judul, Tombol Periode Cepat & Ekspor Excel */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    
                    {/* Judul & Badge Ringkas */}
                    <div className="flex items-center gap-2.5">
                        <div className="p-2 bg-emerald-100 text-emerald-700 rounded-lg shrink-0">
                            <FaBoxes className="text-lg" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-base sm:text-lg font-bold text-slate-800 leading-tight">
                                    Stok Barang Terjual
                                </h2>
                                <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-[11px] font-bold">
                                    {laporan.ringkasan.total_item_terjual} pcs keluar
                                </span>
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">
                                Periode: <span className="font-semibold text-slate-700">{filters.tanggal_awal}</span> s/d <span className="font-semibold text-slate-700">{filters.tanggal_akhir}</span>
                            </p>
                        </div>
                    </div>

                    {/* Tombol Periode Cepat & Aksi */}
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <div className="inline-flex bg-slate-100 p-1 rounded-lg border border-slate-200">
                            <button
                                type="button"
                                onClick={() => handleQuickRange('today')}
                                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                                    quickRange === 'today' && !showCustomDate
                                        ? 'bg-white text-emerald-700 shadow-2xs font-bold' 
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                Hari Ini
                            </button>
                            <button
                                type="button"
                                onClick={() => handleQuickRange('yesterday')}
                                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                                    quickRange === 'yesterday' && !showCustomDate
                                        ? 'bg-white text-emerald-700 shadow-2xs font-bold' 
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                Kemarin
                            </button>
                            <button
                                type="button"
                                onClick={() => handleQuickRange('last7')}
                                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                                    quickRange === 'last7' && !showCustomDate
                                        ? 'bg-white text-emerald-700 shadow-2xs font-bold' 
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                7 Hari
                            </button>
                            <button
                                type="button"
                                onClick={() => handleQuickRange('thisMonth')}
                                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                                    quickRange === 'thisMonth' && !showCustomDate
                                        ? 'bg-white text-emerald-700 shadow-2xs font-bold' 
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                Bulan Ini
                            </button>
                            <button
                                type="button"
                                onClick={() => handleQuickRange('custom')}
                                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all flex items-center gap-1 ${
                                    showCustomDate || quickRange === 'custom'
                                        ? 'bg-emerald-600 text-white shadow-2xs font-bold' 
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                                title="Buka rentang tanggal khusus"
                            >
                                <FaCalendarAlt className="text-[10px]" /> Kustom {showCustomDate ? <FaChevronUp className="text-[9px]" /> : <FaChevronDown className="text-[9px]" />}
                            </button>
                        </div>

                        {/* Tombol Ekspor Excel */}
                        <button
                            type="button"
                            onClick={handleExportExcel}
                            disabled={isExporting || laporan.produk_terjual.length === 0}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all shadow-2xs disabled:opacity-50 shrink-0"
                            title="Unduh file Excel rincian stok terjual"
                        >
                            <FaFileExcel className="text-xs" /> {isExporting ? 'Mengunduh...' : 'Ekspor Excel'}
                        </button>
                    </div>
                </div>

                {/* Form Filter Rentang Tanggal Kustom (Collapsible / Compact) */}
                {showCustomDate && (
                    <form onSubmit={handleFilterSubmit} className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2.5 animate-fade-in text-xs">
                        <span className="font-bold text-slate-600 uppercase tracking-wider text-[11px]">Rentang:</span>
                        <input
                            type="date"
                            value={filters.tanggal_awal}
                            onChange={(e) => {
                                setFilters({ ...filters, tanggal_awal: e.target.value });
                                setQuickRange('custom');
                            }}
                            className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none bg-white font-medium"
                        />
                        <span className="text-slate-400">s/d</span>
                        <input
                            type="date"
                            value={filters.tanggal_akhir}
                            onChange={(e) => {
                                setFilters({ ...filters, tanggal_akhir: e.target.value });
                                setQuickRange('custom');
                            }}
                            className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none bg-white font-medium"
                        />
                        <button
                            type="submit"
                            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg font-bold flex items-center gap-1 transition-colors"
                        >
                            <FaFilter className="text-[10px]" /> Terapkan
                        </button>
                        <button
                            type="button"
                            onClick={handleResetFilter}
                            className="px-2.5 py-1.5 border border-slate-300 text-slate-600 hover:bg-slate-100 rounded-lg font-medium flex items-center gap-1 transition-colors"
                        >
                            <FaUndo className="text-[10px]" /> Reset
                        </button>
                    </form>
                )}

                {/* Baris Pencarian Cepat & Toggle Mode Tampilan */}
                <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2.5">
                    <form onSubmit={handleFilterSubmit} className="relative w-full sm:w-80">
                        <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
                        <input
                            type="text"
                            placeholder="Cari nama barang / barcode / kode [Enter]..."
                            value={filters.search}
                            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                            className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none bg-slate-50/50"
                        />
                    </form>

                    {/* Sakelar Mode Tampilan (Ringkas HD vs Kolom Lengkap) */}
                    <div className="flex items-center gap-2 self-end sm:self-auto">
                        <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                            <FaColumns className="text-slate-400" /> Tampilan:
                        </span>
                        <div className="inline-flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs font-semibold">
                            <button
                                type="button"
                                onClick={() => setViewMode('compact')}
                                className={`px-2.5 py-1 rounded-md transition-all ${
                                    viewMode === 'compact'
                                        ? 'bg-white text-emerald-700 shadow-2xs font-bold'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                                title="Mode Ramping Optimal untuk Layar HD (6 Kolom padat tanpa horizontal scroll)"
                            >
                                Ringkas (HD)
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode('detailed')}
                                className={`px-2.5 py-1 rounded-md transition-all ${
                                    viewMode === 'detailed'
                                        ? 'bg-white text-emerald-700 shadow-2xs font-bold'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                                title="Mode Kolom Lengkap Terpisah (10 Kolom tradisional)"
                            >
                                Kolom Penuh
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* STRIP METRIK KPI RAMPAK (Compact Metric Strip) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
                {/* KPI 1: Total Terjual */}
                <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-3">
                    <div className="p-2.5 bg-blue-50 text-blue-600 rounded-lg shrink-0">
                        <FaBoxes className="text-lg" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider truncate">
                            Total Terjual
                        </p>
                        <h4 className="text-base sm:text-lg font-black text-slate-800 leading-tight mt-0.5">
                            {laporan.ringkasan.total_item_terjual.toLocaleString('id-ID')} <span className="text-xs font-bold text-slate-500 font-sans">pcs</span>
                        </h4>
                        <p className="text-[10px] text-slate-400 truncate">{laporan.ringkasan.total_jenis_produk} SKU laku</p>
                    </div>
                </div>

                {/* KPI 2: Omset Penjualan */}
                <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-3">
                    <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-lg shrink-0">
                        <FaCashRegister className="text-lg" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider truncate">
                            Omset Penjualan
                        </p>
                        <h4 className="text-base sm:text-lg font-black text-emerald-600 leading-tight mt-0.5 truncate">
                            {formatRupiah(laporan.ringkasan.total_omset)}
                        </h4>
                        <p className="text-[10px] text-slate-400 truncate">Penerimaan kotor</p>
                    </div>
                </div>

                {/* KPI 3: Modal HPP */}
                <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-3">
                    <div className="p-2.5 bg-amber-50 text-amber-600 rounded-lg shrink-0">
                        <FaCoins className="text-lg" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider truncate">
                            Total Modal (HPP)
                        </p>
                        <h4 className="text-base sm:text-lg font-black text-slate-800 leading-tight mt-0.5 truncate">
                            {formatRupiah(laporan.ringkasan.total_hpp)}
                        </h4>
                        <p className="text-[10px] text-slate-400 truncate">Modal barang laku</p>
                    </div>
                </div>

                {/* KPI 4: Estimasi Laba */}
                <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-3">
                    <div className="p-2.5 bg-purple-50 text-purple-600 rounded-lg shrink-0">
                        <FaChartPie className="text-lg" />
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                            <p className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider truncate">
                                Laba Kotor
                            </p>
                            <span className="text-[10px] font-bold bg-purple-100 text-purple-700 px-1 py-0.2 rounded shrink-0">
                                {laporan.ringkasan.margin_persen}%
                            </span>
                        </div>
                        <h4 className="text-base sm:text-lg font-black text-purple-700 leading-tight mt-0.5 truncate">
                            {formatRupiah(laporan.ringkasan.total_laba_kotor)}
                        </h4>
                        <p className="text-[10px] text-slate-400 truncate">Omset - Modal</p>
                    </div>
                </div>
            </div>

            {/* TABEL DATA STOK TERJUAL (Sticky Header & HD Optimized) */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50 flex justify-between items-center text-xs">
                    <span className="font-bold text-slate-700">
                        Daftar Produk Terjual ({laporan.produk_terjual.length} SKU ditemukan)
                    </span>
                    <span className="text-slate-400 font-medium">
                        {viewMode === 'compact' ? 'Mode Tampilan: Ringkas (Ramah Layar HD)' : 'Mode Tampilan: 10 Kolom Lengkap'}
                    </span>
                </div>

                <div className="overflow-x-auto max-h-[calc(100vh-21rem)] overflow-y-auto">
                    {viewMode === 'compact' ? (
                        /* ================= MODE RINGKAS (6 KOLOM PADAT RAMAH LAYAR HD) ================= */
                        <table className="w-full text-xs text-left text-slate-600">
                            <thead className="sticky top-0 z-10 bg-slate-100 text-[11px] uppercase text-slate-700 font-bold border-b border-slate-200 shadow-2xs">
                                <tr>
                                    <th className="px-3 py-2.5 text-center w-10">No</th>
                                    <th className="px-3 py-2.5">Produk & Barcode</th>
                                    <th className="px-3 py-2.5 text-right w-28">Harga Satuan</th>
                                    <th className="px-3 py-2.5 text-center w-22">Sisa Stok</th>
                                    <th className="px-3 py-2.5 text-center w-28 bg-emerald-100/60 text-emerald-900">Qty Terjual</th>
                                    <th className="px-3 py-2.5 text-right w-36">Omset & HPP</th>
                                    <th className="px-3 py-2.5 text-right w-36">Laba Kotor</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {loading ? (
                                    <tr>
                                        <td colSpan="7" className="px-4 py-12 text-center text-slate-500">
                                            <FaSpinner className="animate-spin text-2xl mx-auto mb-2 text-emerald-600" />
                                            <span>Memuat data stok barang terjual...</span>
                                        </td>
                                    </tr>
                                ) : laporan.produk_terjual.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" className="px-4 py-12 text-center text-slate-400">
                                            <FaBoxes className="text-4xl mx-auto mb-2 opacity-30" />
                                            <span>Tidak ada data penjualan produk pada periode yang dipilih.</span>
                                        </td>
                                    </tr>
                                ) : (
                                    laporan.produk_terjual.map((item, idx) => (
                                        <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                                            <td className="px-3 py-2.5 text-center text-slate-400 font-medium">{idx + 1}</td>
                                            
                                            {/* Kolom 1: Produk & Barcode */}
                                            <td className="px-3 py-2.5">
                                                <div className="font-bold text-slate-800 text-xs sm:text-sm line-clamp-1" title={item.deskripsi}>
                                                    {item.deskripsi}
                                                </div>
                                                <div className="flex items-center gap-1.5 mt-0.5 font-mono text-[11px] text-slate-500">
                                                    <span>{item.kode || '-'}</span>
                                                    {item.barcode && (
                                                        <span className="text-[10px] text-blue-700 bg-blue-50 px-1 py-0.2 rounded border border-blue-100 inline-flex items-center gap-1">
                                                            <FaBarcode className="text-[8px]" /> {item.barcode}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>

                                            {/* Kolom 2: Harga Jual & Harga Modal */}
                                            <td className="px-3 py-2.5 text-right whitespace-nowrap">
                                                <div className="font-bold text-slate-800">{formatRupiah(item.harga_jual)}</div>
                                                <div className="text-[10px] text-slate-400 mt-0.5">Modal: {formatRupiah(item.harga_beli)}</div>
                                            </td>

                                            {/* Kolom 3: Sisa Stok Saat Ini */}
                                            <td className="px-3 py-2.5 text-center whitespace-nowrap">
                                                <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                                                    item.sisa_stok <= 0 
                                                        ? 'bg-red-100 text-red-700 border border-red-200' 
                                                        : item.sisa_stok <= 5 
                                                            ? 'bg-amber-100 text-amber-800 border border-amber-200' 
                                                            : 'bg-slate-100 text-slate-700'
                                                }`}>
                                                    {item.sisa_stok} pcs
                                                </span>
                                            </td>

                                            {/* Kolom 4: Qty Terjual (Highlight Utama) */}
                                            <td className="px-3 py-2.5 text-center bg-emerald-50/40 whitespace-nowrap">
                                                <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg font-black text-xs">
                                                    {item.total_terjual} pcs
                                                </span>
                                            </td>

                                            {/* Kolom 5: Omset & HPP */}
                                            <td className="px-3 py-2.5 text-right whitespace-nowrap">
                                                <div className="font-bold text-emerald-700 text-xs sm:text-sm">
                                                    {formatRupiah(item.total_omset)}
                                                </div>
                                                <div className="text-[10px] text-slate-400 mt-0.5">
                                                    HPP: {formatRupiah(item.total_hpp)}
                                                </div>
                                            </td>

                                            {/* Kolom 6: Laba Kotor & Margin */}
                                            <td className="px-3 py-2.5 text-right whitespace-nowrap">
                                                <div className="font-black text-purple-700 text-xs sm:text-sm">
                                                    {formatRupiah(item.laba_kotor)}
                                                </div>
                                                <div className="text-[10px] text-purple-600 mt-0.5 font-semibold">
                                                    Margin: {item.total_omset > 0 ? Math.round((item.laba_kotor / item.total_omset) * 100) : 0}%
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                            {!loading && laporan.produk_terjual.length > 0 && (
                                <tfoot className="sticky bottom-0 bg-slate-100 font-bold text-slate-800 border-t-2 border-slate-300 shadow-md text-xs">
                                    <tr>
                                        <td colSpan="4" className="px-3 py-3 text-right uppercase text-[11px] tracking-wider">
                                            Total Keseluruhan:
                                        </td>
                                        <td className="px-3 py-3 text-center bg-emerald-100 text-emerald-950 font-black text-xs sm:text-sm whitespace-nowrap">
                                            {laporan.ringkasan.total_item_terjual} pcs
                                        </td>
                                        <td className="px-3 py-3 text-right whitespace-nowrap">
                                            <div className="text-emerald-800 font-black text-xs sm:text-sm">
                                                {formatRupiah(laporan.ringkasan.total_omset)}
                                            </div>
                                            <div className="text-[10px] text-slate-500 font-normal">
                                                HPP: {formatRupiah(laporan.ringkasan.total_hpp)}
                                            </div>
                                        </td>
                                        <td className="px-3 py-3 text-right text-purple-800 font-black text-xs sm:text-sm whitespace-nowrap">
                                            {formatRupiah(laporan.ringkasan.total_laba_kotor)}
                                        </td>
                                    </tr>
                                </tfoot>
                            )}
                        </table>
                    ) : (
                        /* ================= MODE LENGKAP (10 KOLOM TRADISIONAL) ================= */
                        <table className="w-full text-xs text-left text-slate-600">
                            <thead className="sticky top-0 z-10 bg-slate-100 text-[11px] uppercase text-slate-700 font-bold border-b border-slate-200 shadow-2xs">
                                <tr>
                                    <th className="px-3 py-2.5 text-center w-10">No</th>
                                    <th className="px-3 py-2.5">Kode / Barcode</th>
                                    <th className="px-3 py-2.5 min-w-40">Nama Produk</th>
                                    <th className="px-3 py-2.5 text-center w-20">Sisa Stok</th>
                                    <th className="px-3 py-2.5 text-right w-24">Harga Beli</th>
                                    <th className="px-3 py-2.5 text-right w-24">Harga Jual</th>
                                    <th className="px-3 py-2.5 text-center w-24 bg-emerald-50 text-emerald-800">Qty Terjual</th>
                                    <th className="px-3 py-2.5 text-right w-28">Total Omset</th>
                                    <th className="px-3 py-2.5 text-right w-28">Total HPP</th>
                                    <th className="px-3 py-2.5 text-right w-28">Laba Kotor</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {loading ? (
                                    <tr>
                                        <td colSpan="10" className="px-4 py-12 text-center text-slate-500">
                                            <FaSpinner className="animate-spin text-2xl mx-auto mb-2 text-emerald-600" />
                                            <span>Memuat data stok barang terjual...</span>
                                        </td>
                                    </tr>
                                ) : laporan.produk_terjual.length === 0 ? (
                                    <tr>
                                        <td colSpan="10" className="px-4 py-12 text-center text-slate-400">
                                            <FaBoxes className="text-4xl mx-auto mb-2 opacity-30" />
                                            <span>Tidak ada riwayat penjualan produk pada periode yang dipilih.</span>
                                        </td>
                                    </tr>
                                ) : (
                                    laporan.produk_terjual.map((item, idx) => (
                                        <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-3 py-2 text-center text-slate-400 font-medium">{idx + 1}</td>
                                            <td className="px-3 py-2 font-mono text-xs whitespace-nowrap">
                                                <div className="font-semibold text-slate-800">{item.kode || '-'}</div>
                                                {item.barcode && (
                                                    <div className="text-[10px] text-blue-600 bg-blue-50 px-1.5 py-0.2 rounded border border-blue-100 w-fit mt-0.5 flex items-center gap-1 font-mono">
                                                        <FaBarcode className="text-[8px]" /> {item.barcode}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-3 py-2 font-bold text-slate-800">
                                                {item.deskripsi}
                                            </td>
                                            <td className="px-3 py-2 text-center whitespace-nowrap">
                                                <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                                                    item.sisa_stok <= 0 
                                                        ? 'bg-red-100 text-red-700' 
                                                        : item.sisa_stok <= 5 
                                                            ? 'bg-amber-100 text-amber-800' 
                                                            : 'bg-slate-100 text-slate-700'
                                                }`}>
                                                    {item.sisa_stok}
                                                </span>
                                            </td>
                                            <td className="px-3 py-2 text-right text-slate-600 whitespace-nowrap">
                                                {formatRupiah(item.harga_beli)}
                                            </td>
                                            <td className="px-3 py-2 text-right text-slate-800 font-medium whitespace-nowrap">
                                                {formatRupiah(item.harga_jual)}
                                            </td>
                                            <td className="px-3 py-2 text-center bg-emerald-50/50 whitespace-nowrap">
                                                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full font-black text-xs">
                                                    {item.total_terjual} pcs
                                                </span>
                                            </td>
                                            <td className="px-3 py-2 text-right font-bold text-emerald-600 whitespace-nowrap">
                                                {formatRupiah(item.total_omset)}
                                            </td>
                                            <td className="px-3 py-2 text-right font-medium text-slate-600 whitespace-nowrap">
                                                {formatRupiah(item.total_hpp)}
                                            </td>
                                            <td className="px-3 py-2 text-right font-bold text-purple-700 whitespace-nowrap">
                                                {formatRupiah(item.laba_kotor)}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                            {!loading && laporan.produk_terjual.length > 0 && (
                                <tfoot className="sticky bottom-0 bg-slate-100 font-bold text-slate-800 border-t-2 border-slate-300 shadow-md text-xs">
                                    <tr>
                                        <td colSpan="6" className="px-3 py-2.5 text-right uppercase text-[11px] tracking-wider">
                                            Total Keseluruhan:
                                        </td>
                                        <td className="px-3 py-2.5 text-center bg-emerald-100 text-emerald-900 font-black whitespace-nowrap">
                                            {laporan.ringkasan.total_item_terjual} pcs
                                        </td>
                                        <td className="px-3 py-2.5 text-right text-emerald-700 whitespace-nowrap">
                                            {formatRupiah(laporan.ringkasan.total_omset)}
                                        </td>
                                        <td className="px-3 py-2.5 text-right text-slate-700 whitespace-nowrap">
                                            {formatRupiah(laporan.ringkasan.total_hpp)}
                                        </td>
                                        <td className="px-3 py-2.5 text-right text-purple-800 font-black whitespace-nowrap">
                                            {formatRupiah(laporan.ringkasan.total_laba_kotor)}
                                        </td>
                                    </tr>
                                </tfoot>
                            )}
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
}
