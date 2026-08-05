import { useState, useEffect } from 'react';
import {
    FaChartLine,
    FaCalendarAlt,
    FaFileExcel,
    FaSpinner,
    FaCoins,
    FaShoppingCart,
    FaWallet,
    FaReceipt,
    FaPercentage,
    FaArrowDown,
    FaArrowUp
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import api from '../services/api';
import { formatRupiah } from '../utils/format';
import * as XLSX from 'xlsx';

const NAMA_BULAN = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

export default function LaporanNeracaBulanan() {
    const currentDate = new Date();
    const [month, setMonth] = useState(currentDate.getMonth() + 1);
    const [year, setYear] = useState(currentDate.getFullYear());

    const [loading, setLoading] = useState(false);
    const [dataLaporan, setDataLaporan] = useState({
        ringkasan: {
            omset_produk: 0,
            hpp_produk: 0,
            laba_kotor_produk: 0,
            pendapatan_insidental: 0,
            total_pendapatan: 0,
            pengeluaran_kulakan: 0,
            kas_masuk_topup: 0,
            est_margin_persen: 0
        },
        trend_harian: []
    });

    // Fetch Data Laporan dari API
    const fetchLaporan = async (selectedMonth = month, selectedYear = year) => {
        setLoading(true);
        try {
            const response = await api.get(`/admin/laporan/neraca-bulanan?month=${selectedMonth}&year=${selectedYear}`);
            const result = response.data;

            if (result.status === 'success' || result.status === true) {
                setDataLaporan({
                    ringkasan: result.ringkasan || result.data?.ringkasan,
                    trend_harian: result.trend_harian || result.data?.trend_harian || []
                });
            }
        } catch (error) {
            console.error(error);
            toast.error(error.response?.data?.message || 'Gagal mengambil data laporan neraca.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLaporan();
    }, []);

    // Trigger Filter
    const handleFilterSubmit = (e) => {
        e.preventDefault();
        fetchLaporan(month, year);
    };

    // Export Laporan ke Excel
    const handleExportExcel = () => {
        if (!dataLaporan.trend_harian || dataLaporan.trend_harian.length === 0) {
            toast.warning('Tidak ada data untuk diexport');
            return;
        }

        const ringkasanData = [
            { Parameter: 'Periode', Nilai: `${NAMA_BULAN[month - 1]} ${year}` },
            { Parameter: 'Omset Penjualan Produk', Nilai: dataLaporan.ringkasan.omset_produk },
            { Parameter: 'HPP Produk Terjual', Nilai: dataLaporan.ringkasan.hpp_produk },
            { Parameter: 'Laba Kotor Produk', Nilai: dataLaporan.ringkasan.laba_kotor_produk },
            { Parameter: 'Pendapatan Insidental', Nilai: dataLaporan.ringkasan.pendapatan_insidental },
            { Parameter: 'Total Pendapatan Kantin', Nilai: dataLaporan.ringkasan.total_pendapatan },
            { Parameter: 'Pengeluaran Kulakan/Stok', Nilai: dataLaporan.ringkasan.pengeluaran_kulakan },
            { Parameter: 'Kas Masuk Topup Santri', Nilai: dataLaporan.ringkasan.kas_masuk_topup },
            { Parameter: 'Estimasi Margin Produk (%)', Nilai: `${dataLaporan.ringkasan.est_margin_persen}%` },
        ];

        const trendData = dataLaporan.trend_harian.map((item, idx) => ({
            'No': idx + 1,
            'Tanggal': item.tanggal,
            'Total Omset': item.total_omset,
            'Total HPP': item.total_hpp,
            'Estimasi Laba Kotor': item.total_omset - item.total_hpp
        }));

        const workbook = XLSX.utils.book_new();

        // Sheet Ringkasan
        const sheetRingkasan = XLSX.utils.json_to_sheet(ringkasanData);
        XLSX.utils.book_append_sheet(workbook, sheetRingkasan, "Ringkasan Neraca");

        // Sheet Rincian Harian
        const sheetTrend = XLSX.utils.json_to_sheet(trendData);
        XLSX.utils.book_append_sheet(workbook, sheetTrend, "Rincian Harian");

        XLSX.writeFile(workbook, `Laporan_Neraca_${NAMA_BULAN[month - 1]}_${year}.xlsx`);
        toast.success('Laporan berhasil diunduh dalam format Excel');
    };

    const { ringkasan, trend_harian } = dataLaporan;

    return (
        <div className="space-y-6">

            {/* CONTAINER UTAMA / HEADER & FILTER */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden relative">
                <div className="p-6 border-b border-slate-200 flex flex-col lg:flex-row lg:justify-between items-start lg:items-center gap-4">
                    <div>
                        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                            <FaChartLine className="text-emerald-600" /> Laporan Neraca Bulanan
                        </h2>
                        <p className="text-sm text-slate-500 mt-1">
                            Ringkasan performa keuangan, omset, HPP, dan arus kas kantin periode <span className="font-semibold text-slate-700">{NAMA_BULAN[month - 1]} {year}</span>
                        </p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
                        {/* Form Filter Bulan & Tahun */}
                        <form onSubmit={handleFilterSubmit} className="flex flex-wrap sm:flex-nowrap gap-2 w-full sm:w-auto">
                            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-sm">
                                <FaCalendarAlt className="text-slate-400" />
                                <select
                                    value={month}
                                    onChange={(e) => setMonth(Number(e.target.value))}
                                    className="bg-transparent font-medium text-slate-700 focus:outline-none"
                                >
                                    {NAMA_BULAN.map((nama, idx) => (
                                        <option key={idx + 1} value={idx + 1}>{nama}</option>
                                    ))}
                                </select>
                            </div>

                            <input
                                type="number"
                                min="2020"
                                max="2099"
                                value={year}
                                onChange={(e) => setYear(Number(e.target.value))}
                                className="w-24 border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 focus:outline-none focus:border-emerald-500"
                            />

                            <button
                                type="submit"
                                disabled={loading}
                                className="flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                            >
                                {loading ? <FaSpinner className="animate-spin" /> : 'Tampilkan'}
                            </button>
                        </form>

                        {/* Button Export */}
                        <button
                            onClick={handleExportExcel}
                            className="flex items-center justify-center gap-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap"
                        >
                            <FaFileExcel className="text-emerald-600" /> Export Excel
                        </button>
                    </div>
                </div>
            </div>

            {/* CARDS RINGKASAN METRIK */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

                {/* Omset Penjualan Produk */}
                <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200 flex items-center justify-between">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Omset Produk</p>
                        <h3 className="text-xl font-bold text-slate-800 mt-1">{formatRupiah(ringkasan.omset_produk)}</h3>
                        <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                            <span className="text-emerald-600 font-bold flex items-center"><FaArrowUp className="text-[10px]" /> Sales</span> penjualan rutin
                        </p>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center text-xl">
                        <FaCoins />
                    </div>
                </div>

                {/* HPP Produk */}
                <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200 flex items-center justify-between">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">HPP Terjual</p>
                        <h3 className="text-xl font-bold text-slate-800 mt-1">{formatRupiah(ringkasan.hpp_produk)}</h3>
                        <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                            <span className="text-amber-600 font-bold flex items-center"><FaArrowDown className="text-[10px]" /> Modal</span> Pokok barang
                        </p>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center text-xl">
                        <FaReceipt />
                    </div>
                </div>

                {/* Laba Kotor & Margin */}
                <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200 flex items-center justify-between">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Laba Kotor Produk</p>
                        <h3 className="text-xl font-bold text-emerald-700 mt-1">{formatRupiah(ringkasan.laba_kotor_produk)}</h3>
                        <p className="text-xs text-slate-500 mt-1">
                            Margin Est: <span className="font-bold text-emerald-600">{ringkasan.est_margin_persen}%</span>
                        </p>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center text-xl">
                        <FaPercentage />
                    </div>
                </div>

                {/* Pendapatan Insidental */}
                <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200 flex items-center justify-between">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Insidental</p>
                        <h3 className="text-xl font-bold text-slate-800 mt-1">{formatRupiah(ringkasan.pendapatan_insidental)}</h3>
                        <p className="text-xs text-slate-500 mt-1">Non-produk (Iuran/Klinik)</p>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center text-xl">
                        <FaWallet />
                    </div>
                </div>

            </div>

            {/* SECONDRY METRICS (ARUS KAS KULAKAN & TOPUP) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-red-50 border border-red-100 text-red-600 flex items-center justify-center text-xl shrink-0">
                        <FaShoppingCart />
                    </div>
                    <div className="flex-1">
                        <div className="flex justify-between items-center">
                            <span className="text-xs font-bold text-slate-400 uppercase">Pengeluaran Kulakan (Pembelian Stok)</span>
                            <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-semibold">Kas Keluar</span>
                        </div>
                        <h4 className="text-lg font-bold text-slate-800 mt-0.5">{formatRupiah(ringkasan.pengeluaran_kulakan)}</h4>
                        <p className="text-xs text-slate-500 mt-1">Total belanja barang dagangan ke supplier pada periode ini.</p>
                    </div>
                </div>

                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-teal-50 border border-teal-100 text-teal-600 flex items-center justify-center text-xl shrink-0">
                        <FaWallet />
                    </div>
                    <div className="flex-1">
                        <div className="flex justify-between items-center">
                            <span className="text-xs font-bold text-slate-400 uppercase">Total Kas Masuk Topup Santri</span>
                            <span className="text-xs bg-teal-100 text-teal-700 px-2 py-0.5 rounded-full font-semibold">Deposit Inflow</span>
                        </div>
                        <h4 className="text-lg font-bold text-slate-800 mt-0.5">{formatRupiah(ringkasan.kas_masuk_topup)}</h4>
                        <p className="text-xs text-slate-500 mt-1">Uang tunai/transfer masuk dari pengisian saldo santri.</p>
                    </div>
                </div>

            </div>

            {/* TABEL RINCIAN TREND HARIAN */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-5 border-b border-slate-200 bg-slate-50/50 flex justify-between items-center">
                    <div>
                        <h3 className="font-bold text-slate-800">Rincian Penjualan Harian</h3>
                        <p className="text-xs text-slate-500 mt-0.5">Detail perbandingan omset dan estimasi HPP per tanggal</p>
                    </div>
                    <span className="text-xs bg-slate-200 text-slate-700 font-bold px-2.5 py-1 rounded-full">
                        {trend_harian.length} Hari Transaksi
                    </span>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left text-slate-600">
                        <thead className="text-xs text-slate-700 uppercase bg-slate-50 border-b border-slate-200">
                            <tr>
                                <th className="px-6 py-4">No</th>
                                <th className="px-6 py-4">Tanggal</th>
                                <th className="px-6 py-4 text-right">Total Omset</th>
                                <th className="px-6 py-4 text-right">Total HPP</th>
                                <th className="px-6 py-4 text-right">Est. Laba Kotor</th>
                                <th className="px-6 py-4 text-center">Margin</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="6" className="px-6 py-12 text-center text-slate-500">
                                        <div className="flex items-center justify-center gap-2">
                                            <FaSpinner className="animate-spin text-emerald-600" />
                                            <span>Mengkalkulasi neraca keuangan...</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : trend_harian.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="px-6 py-8 text-center text-slate-500">
                                        Tidak ada transaksi pada bulan {NAMA_BULAN[month - 1]} {year}.
                                    </td>
                                </tr>
                            ) : (
                                trend_harian.map((row, idx) => {
                                    const labaHarian = row.total_omset - row.total_hpp;
                                    const marginHarian = row.total_omset > 0 ? ((labaHarian / row.total_omset) * 100).toFixed(1) : 0;

                                    return (
                                        <tr key={idx} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                                            <td className="px-6 py-4 text-slate-400 font-mono">{idx + 1}</td>
                                            <td className="px-6 py-4 font-medium text-slate-800">
                                                {new Date(row.tanggal).toLocaleDateString('id-ID', {
                                                    weekday: 'long',
                                                    day: 'numeric',
                                                    month: 'long',
                                                    year: 'numeric'
                                                })}
                                            </td>
                                            <td className="px-6 py-4 text-right font-medium text-slate-800">
                                                {formatRupiah(row.total_omset)}
                                            </td>
                                            <td className="px-6 py-4 text-right text-slate-500">
                                                {formatRupiah(row.total_hpp)}
                                            </td>
                                            <td className="px-6 py-4 text-right font-bold text-emerald-700">
                                                {formatRupiah(labaHarian)}
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
                                                    {marginHarian}%
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                        {/* FOOTER TOTAL */}
                        {!loading && trend_harian.length > 0 && (
                            <tfoot className="bg-slate-50 font-bold text-slate-800 border-t-2 border-slate-200">
                                <tr>
                                    <td colSpan="2" className="px-6 py-4 text-right uppercase text-xs tracking-wider">Total Periode Ini:</td>
                                    <td className="px-6 py-4 text-right text-emerald-700">{formatRupiah(ringkasan.omset_produk)}</td>
                                    <td className="px-6 py-4 text-right text-slate-600">{formatRupiah(ringkasan.hpp_produk)}</td>
                                    <td className="px-6 py-4 text-right text-emerald-800">{formatRupiah(ringkasan.laba_kotor_produk)}</td>
                                    <td className="px-6 py-4 text-center">{ringkasan.est_margin_persen}%</td>
                                </tr>
                            </tfoot>
                        )}
                    </table>
                </div>
            </div>

        </div>
    );
}