import { useState, useEffect } from 'react';
import { 
    FaBoxes, FaSearch, FaFilter, FaUndo, 
    FaFileExcel, FaSpinner, FaCoins, FaCashRegister, 
    FaChartPie, FaCalendarAlt, FaBarcode 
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

    // Pengaturan Rentang Cepat
    const handleQuickRange = (rangeKey) => {
        setQuickRange(rangeKey);
        const now = new Date();
        let awal = todayStr;
        let akhir = todayStr;

        if (rangeKey === 'today') {
            awal = todayStr;
            akhir = todayStr;
        } else if (rangeKey === 'yesterday') {
            const y = new Date();
            y.setDate(now.getDate() - 1);
            awal = y.toISOString().split('T')[0];
            akhir = awal;
        } else if (rangeKey === 'last7') {
            const d7 = new Date();
            d7.setDate(now.getDate() - 6);
            awal = d7.toISOString().split('T')[0];
            akhir = todayStr;
        } else if (rangeKey === 'thisMonth') {
            const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
            awal = firstDay.toISOString().split('T')[0];
            akhir = todayStr;
        }

        const newFilters = { ...filters, tanggal_awal: awal, tanggal_akhir: akhir };
        setFilters(newFilters);
        fetchLaporan(newFilters);
    };

    const handleFilterSubmit = (e) => {
        e.preventDefault();
        setQuickRange('custom');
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
        fetchLaporan(resetData);
    };

    // Ekspor Excel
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

            // Sheet 2: Daftar Item Terjual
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
        <div className="space-y-6">

            {/* Header Halaman */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                        <FaBoxes className="text-emerald-600 text-2xl" /> Laporan Stok Barang Terjual
                    </h2>
                    <p className="text-sm text-slate-500 mt-1">
                        Rekapitulasi kuantitas barang yang keluar/laku terjual, perputaran stok, omset, dan laba kotor harian.
                    </p>
                </div>

                {/* Tombol Aksi Header */}
                <div className="flex items-center gap-2">
                    <button
                        onClick={handleExportExcel}
                        disabled={isExporting || laporan.produk_terjual.length === 0}
                        className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-semibold transition-all shadow-sm disabled:opacity-50"
                    >
                        <FaFileExcel className="text-base" /> {isExporting ? 'Mengunduh...' : 'Ekspor Excel'}
                    </button>
                </div>
            </div>

            {/* Quick Filter Buttons & Form Filter */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-4">
                <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 pb-3">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mr-2 flex items-center gap-1.5">
                        <FaCalendarAlt /> Periode:
                    </span>
                    <button
                        type="button"
                        onClick={() => handleQuickRange('today')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                            quickRange === 'today' 
                                ? 'bg-emerald-600 text-white shadow-sm' 
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                    >
                        Hari Ini
                    </button>
                    <button
                        type="button"
                        onClick={() => handleQuickRange('yesterday')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                            quickRange === 'yesterday' 
                                ? 'bg-emerald-600 text-white shadow-sm' 
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                    >
                        Kemarin
                    </button>
                    <button
                        type="button"
                        onClick={() => handleQuickRange('last7')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                            quickRange === 'last7' 
                                ? 'bg-emerald-600 text-white shadow-sm' 
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                    >
                        7 Hari Terakhir
                    </button>
                    <button
                        type="button"
                        onClick={() => handleQuickRange('thisMonth')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                            quickRange === 'thisMonth' 
                                ? 'bg-emerald-600 text-white shadow-sm' 
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                    >
                        Bulan Ini
                    </button>
                </div>

                <form onSubmit={handleFilterSubmit} className="flex flex-wrap gap-4 items-end">
                    <div className="flex-1 min-w-50">
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Cari Produk / Barcode / Kode</label>
                        <div className="relative">
                            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Ketik nama produk, barcode, atau kode..."
                                value={filters.search}
                                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Tanggal Mulai</label>
                        <input
                            type="date"
                            value={filters.tanggal_awal}
                            onChange={(e) => {
                                setFilters({ ...filters, tanggal_awal: e.target.value });
                                setQuickRange('custom');
                            }}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Tanggal Sampai</label>
                        <input
                            type="date"
                            value={filters.tanggal_akhir}
                            onChange={(e) => {
                                setFilters({ ...filters, tanggal_akhir: e.target.value });
                                setQuickRange('custom');
                            }}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                        />
                    </div>

                    <div className="flex gap-2">
                        <button
                            type="submit"
                            className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-sm font-semibold transition-colors"
                        >
                            <FaFilter /> Terapkan Filter
                        </button>
                        <button
                            type="button"
                            onClick={handleResetFilter}
                            className="flex items-center gap-2 px-4 py-2 border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 rounded-lg text-sm font-semibold transition-colors"
                        >
                            <FaUndo /> Reset
                        </button>
                    </div>
                </form>
            </div>

            {/* KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
                    <div className="p-3.5 bg-blue-50 text-blue-600 rounded-xl">
                        <FaBoxes className="text-2xl" />
                    </div>
                    <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Terjual</p>
                        <h4 className="text-2xl font-black text-slate-800 mt-0.5">
                            {laporan.ringkasan.total_item_terjual.toLocaleString('id-ID')} <span className="text-xs font-bold text-slate-500">pcs</span>
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">{laporan.ringkasan.total_jenis_produk} varian produk laku</p>
                    </div>
                </div>

                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
                    <div className="p-3.5 bg-emerald-50 text-emerald-600 rounded-xl">
                        <FaCashRegister className="text-2xl" />
                    </div>
                    <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Omset Penjualan</p>
                        <h4 className="text-2xl font-black text-emerald-600 mt-0.5">
                            {formatRupiah(laporan.ringkasan.total_omset)}
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">Total penerimaan kas kotor</p>
                    </div>
                </div>

                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
                    <div className="p-3.5 bg-amber-50 text-amber-600 rounded-xl">
                        <FaCoins className="text-2xl" />
                    </div>
                    <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total HPP / Modal</p>
                        <h4 className="text-2xl font-black text-slate-800 mt-0.5">
                            {formatRupiah(laporan.ringkasan.total_hpp)}
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">Harga pokok barang terjual</p>
                    </div>
                </div>

                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
                    <div className="p-3.5 bg-purple-50 text-purple-600 rounded-xl">
                        <FaChartPie className="text-2xl" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Estimasi Laba</p>
                            <span className="text-[10px] font-bold bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded">
                                {laporan.ringkasan.margin_persen}%
                            </span>
                        </div>
                        <h4 className="text-2xl font-black text-purple-700 mt-0.5">
                            {formatRupiah(laporan.ringkasan.total_laba_kotor)}
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">Laba kotor (Omset - HPP)</p>
                    </div>
                </div>
            </div>

            {/* Table Data Stok Terjual */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
                    <h3 className="font-bold text-slate-800 text-sm">
                        Rincian Kuantitas Barang Keluar ({filters.tanggal_awal} s/d {filters.tanggal_akhir})
                    </h3>
                    <span className="text-xs text-slate-500">
                        Menampilkan {laporan.produk_terjual.length} produk
                    </span>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left text-slate-600">
                        <thead className="text-xs uppercase bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                            <tr>
                                <th className="px-4 py-3.5 text-center w-12">No</th>
                                <th className="px-4 py-3.5">Kode / Barcode</th>
                                <th className="px-4 py-3.5">Nama Produk</th>
                                <th className="px-4 py-3.5 text-center">Sisa Stok</th>
                                <th className="px-4 py-3.5 text-right">Harga Beli</th>
                                <th className="px-4 py-3.5 text-right">Harga Jual</th>
                                <th className="px-4 py-3.5 text-center bg-emerald-50 text-emerald-800">Qty Terjual</th>
                                <th className="px-4 py-3.5 text-right">Total Omset</th>
                                <th className="px-4 py-3.5 text-right">Total HPP</th>
                                <th className="px-4 py-3.5 text-right">Laba Kotor</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="10" className="px-6 py-12 text-center text-slate-500">
                                        <FaSpinner className="animate-spin text-2xl mx-auto mb-2 text-emerald-600" />
                                        <span>Memuat data stok barang terjual...</span>
                                    </td>
                                </tr>
                            ) : laporan.produk_terjual.length === 0 ? (
                                <tr>
                                    <td colSpan="10" className="px-6 py-12 text-center text-slate-400">
                                        <FaBoxes className="text-4xl mx-auto mb-2 opacity-30" />
                                        <span>Tidak ada riwayat penjualan produk pada periode yang dipilih.</span>
                                    </td>
                                </tr>
                            ) : (
                                laporan.produk_terjual.map((item, idx) => (
                                    <tr key={item.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                                        <td className="px-4 py-3 text-center text-slate-400 font-medium">{idx + 1}</td>
                                        <td className="px-4 py-3 font-mono text-xs">
                                            <div className="font-semibold text-slate-800">{item.kode || '-'}</div>
                                            {item.barcode ? (
                                                <div className="text-[10px] text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100 w-fit mt-0.5 flex items-center gap-1 font-mono">
                                                    <FaBarcode className="text-[9px]" /> {item.barcode}
                                                </div>
                                            ) : (
                                                <span className="text-[10px] text-slate-400">-</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 font-bold text-slate-800">
                                            {item.deskripsi}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                                                item.sisa_stok <= 0 
                                                    ? 'bg-red-100 text-red-700' 
                                                    : item.sisa_stok <= 5 
                                                        ? 'bg-amber-100 text-amber-800' 
                                                        : 'bg-slate-100 text-slate-700'
                                            }`}>
                                                {item.sisa_stok}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-right text-slate-600">
                                            {formatRupiah(item.harga_beli)}
                                        </td>
                                        <td className="px-4 py-3 text-right text-slate-800 font-medium">
                                            {formatRupiah(item.harga_jual)}
                                        </td>
                                        <td className="px-4 py-3 text-center bg-emerald-50/50">
                                            <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-full font-black text-xs">
                                                {item.total_terjual} pcs
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-right font-bold text-emerald-600">
                                            {formatRupiah(item.total_omset)}
                                        </td>
                                        <td className="px-4 py-3 text-right font-medium text-slate-600">
                                            {formatRupiah(item.total_hpp)}
                                        </td>
                                        <td className="px-4 py-3 text-right font-bold text-purple-700">
                                            {formatRupiah(item.laba_kotor)}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                        {!loading && laporan.produk_terjual.length > 0 && (
                            <tfoot className="bg-slate-100 font-bold text-slate-800 border-t-2 border-slate-300">
                                <tr>
                                    <td colSpan="6" className="px-4 py-3.5 text-right uppercase text-xs tracking-wider">
                                        Total Keseluruhan:
                                    </td>
                                    <td className="px-4 py-3.5 text-center bg-emerald-100 text-emerald-900 font-black">
                                        {laporan.ringkasan.total_item_terjual} pcs
                                    </td>
                                    <td className="px-4 py-3.5 text-right text-emerald-700">
                                        {formatRupiah(laporan.ringkasan.total_omset)}
                                    </td>
                                    <td className="px-4 py-3.5 text-right text-slate-700">
                                        {formatRupiah(laporan.ringkasan.total_hpp)}
                                    </td>
                                    <td className="px-4 py-3.5 text-right text-purple-800 font-black">
                                        {formatRupiah(laporan.ringkasan.total_laba_kotor)}
                                    </td>
                                </tr>
                            </tfoot>
                        )}
                    </table>
                </div>
            </div>
        </div>
    );
}
