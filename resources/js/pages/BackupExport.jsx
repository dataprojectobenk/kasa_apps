import { useState, useEffect } from 'react';
import { 
    FaFileExcel, FaSpinner, FaUsers, 
    FaShoppingCart, FaCoins, FaBoxOpen, 
    FaTruckLoading, FaDatabase 
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import api from '../services/api';
import { formatRupiah } from '../utils/format';
import * as XLSX from 'xlsx';

export default function BackupExport() {
    const [loading, setLoading] = useState(true);
    const [downloadingType, setDownloadingType] = useState(null);
    const [summary, setSummary] = useState({
        santri_count: 0,
        transaksi_count: 0,
        topup_count: 0,
        produk_count: 0,
        pembelian_count: 0,
        total_saldo_mengendap: 0,
        server_time: '',
    });

    const fetchSummary = async () => {
        setLoading(true);
        try {
            const res = await api.get('/admin/backup/summary');
            if (res.data.status) {
                setSummary(res.data.data);
            }
        } catch (error) {
            toast.error('Gagal memuat status data.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSummary();
    }, []);

    const getFileTimestamp = () => {
        const d = new Date();
        const date = d.toISOString().split('T')[0];
        const time = d.toTimeString().split(' ')[0].replace(/:/g, '');
        return `${date}_${time}`;
    };

    // Fungsi Ekspor Excel (Multi-Sheet atau Single Sheet)
    const handleExport = async (type = 'all', sheetTitle = 'Data') => {
        setDownloadingType(type);
        const toastId = toast.loading('Menyiapkan file Excel...');

        try {
            const res = await api.get(`/admin/backup/export?type=${type}`);
            if (!res.data.status) {
                throw new Error('Gagal mengambil data.');
            }

            const data = res.data.data;
            const workbook = XLSX.utils.book_new();

            if (type === 'all') {
                if (data.santri && data.santri.length > 0) {
                    const wsSantri = XLSX.utils.json_to_sheet(data.santri);
                    wsSantri['!cols'] = [{ wch: 6 }, { wch: 15 }, { wch: 30 }, { wch: 10 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 18 }];
                    XLSX.utils.book_append_sheet(workbook, wsSantri, 'Data Santri');
                }

                if (data.transaksi && data.transaksi.length > 0) {
                    const wsTrx = XLSX.utils.json_to_sheet(data.transaksi);
                    wsTrx['!cols'] = [{ wch: 6 }, { wch: 18 }, { wch: 18 }, { wch: 15 }, { wch: 25 }, { wch: 18 }, { wch: 40 }, { wch: 18 }, { wch: 20 }, { wch: 10 }, { wch: 15 }];
                    XLSX.utils.book_append_sheet(workbook, wsTrx, 'Transaksi Belanja');
                }

                if (data.transaksi_detail && data.transaksi_detail.length > 0) {
                    const wsTrxDetail = XLSX.utils.json_to_sheet(data.transaksi_detail);
                    wsTrxDetail['!cols'] = [{ wch: 6 }, { wch: 18 }, { wch: 18 }, { wch: 12 }, { wch: 22 }, { wch: 15 }, { wch: 16 }, { wch: 30 }, { wch: 16 }, { wch: 12 }, { wch: 16 }, { wch: 16 }, { wch: 15 }, { wch: 10 }];
                    XLSX.utils.book_append_sheet(workbook, wsTrxDetail, 'Detail Item Transaksi');
                }

                if (data.topup && data.topup.length > 0) {
                    const wsTopup = XLSX.utils.json_to_sheet(data.topup);
                    wsTopup['!cols'] = [{ wch: 6 }, { wch: 10 }, { wch: 18 }, { wch: 15 }, { wch: 30 }, { wch: 16 }, { wch: 12 }, { wch: 15 }];
                    XLSX.utils.book_append_sheet(workbook, wsTopup, 'Riwayat Top Up');
                }

                if (data.produk && data.produk.length > 0) {
                    const wsProduk = XLSX.utils.json_to_sheet(data.produk);
                    wsProduk['!cols'] = [{ wch: 6 }, { wch: 15 }, { wch: 16 }, { wch: 35 }, { wch: 16 }, { wch: 16 }, { wch: 12 }];
                    XLSX.utils.book_append_sheet(workbook, wsProduk, 'Master Produk');
                }

                if (data.pembelian && data.pembelian.length > 0) {
                    const wsPembelian = XLSX.utils.json_to_sheet(data.pembelian);
                    wsPembelian['!cols'] = [{ wch: 6 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 40 }, { wch: 12 }, { wch: 15 }];
                    XLSX.utils.book_append_sheet(workbook, wsPembelian, 'Pembelian Supplier');
                }

                if (data.pembelian_detail && data.pembelian_detail.length > 0) {
                    const wsPbDetail = XLSX.utils.json_to_sheet(data.pembelian_detail);
                    wsPbDetail['!cols'] = [{ wch: 6 }, { wch: 18 }, { wch: 18 }, { wch: 15 }, { wch: 15 }, { wch: 16 }, { wch: 30 }, { wch: 18 }, { wch: 12 }, { wch: 18 }, { wch: 12 }];
                    XLSX.utils.book_append_sheet(workbook, wsPbDetail, 'Detail Item Pembelian');
                }

                const filename = `Backup_POS_Lengkap_${getFileTimestamp()}.xlsx`;
                XLSX.writeFile(workbook, filename);
                toast.update(toastId, { render: 'File backup Excel berhasil diunduh.', type: 'success', isLoading: false, autoClose: 3000 });

            } else {
                if (type === 'transaksi') {
                    if (data.transaksi && data.transaksi.length > 0) {
                        const wsTrx = XLSX.utils.json_to_sheet(data.transaksi);
                        wsTrx['!cols'] = [{ wch: 6 }, { wch: 18 }, { wch: 18 }, { wch: 15 }, { wch: 25 }, { wch: 18 }, { wch: 40 }, { wch: 18 }, { wch: 20 }, { wch: 10 }, { wch: 15 }];
                        XLSX.utils.book_append_sheet(workbook, wsTrx, 'Ringkasan Transaksi');
                    }
                    if (data.transaksi_detail && data.transaksi_detail.length > 0) {
                        const wsTrxDetail = XLSX.utils.json_to_sheet(data.transaksi_detail);
                        wsTrxDetail['!cols'] = [{ wch: 6 }, { wch: 18 }, { wch: 18 }, { wch: 12 }, { wch: 22 }, { wch: 15 }, { wch: 16 }, { wch: 30 }, { wch: 16 }, { wch: 12 }, { wch: 16 }, { wch: 16 }, { wch: 15 }, { wch: 10 }];
                        XLSX.utils.book_append_sheet(workbook, wsTrxDetail, 'Detail Item Transaksi');
                    }
                } else if (type === 'pembelian') {
                    if (data.pembelian && data.pembelian.length > 0) {
                        const wsPembelian = XLSX.utils.json_to_sheet(data.pembelian);
                        wsPembelian['!cols'] = [{ wch: 6 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 40 }, { wch: 12 }, { wch: 15 }];
                        XLSX.utils.book_append_sheet(workbook, wsPembelian, 'Ringkasan Pembelian');
                    }
                    if (data.pembelian_detail && data.pembelian_detail.length > 0) {
                        const wsPbDetail = XLSX.utils.json_to_sheet(data.pembelian_detail);
                        wsPbDetail['!cols'] = [{ wch: 6 }, { wch: 18 }, { wch: 18 }, { wch: 15 }, { wch: 15 }, { wch: 16 }, { wch: 30 }, { wch: 18 }, { wch: 12 }, { wch: 18 }, { wch: 12 }];
                        XLSX.utils.book_append_sheet(workbook, wsPbDetail, 'Detail Item Pembelian');
                    }
                } else {
                    const singleData = data[type] || [];
                    if (singleData.length === 0) {
                        toast.update(toastId, { render: 'Tidak ada data untuk diekspor.', type: 'warning', isLoading: false, autoClose: 3000 });
                        return;
                    }

                    const ws = XLSX.utils.json_to_sheet(singleData);
                    XLSX.utils.book_append_sheet(workbook, ws, sheetTitle);
                }

                const filename = `Export_${sheetTitle.replace(/\s+/g, '_')}_${getFileTimestamp()}.xlsx`;
                XLSX.writeFile(workbook, filename);
                toast.update(toastId, { render: `Data ${sheetTitle} berhasil diunduh.`, type: 'success', isLoading: false, autoClose: 3000 });
            }

        } catch (error) {
            console.error(error);
            toast.update(toastId, { render: 'Gagal mengekspor data ke Excel.', type: 'error', isLoading: false, autoClose: 3000 });
        } finally {
            setDownloadingType(null);
        }
    };

    // Fungsi Ekspor Database ke File .SQL
    const handleExportSql = async () => {
        setDownloadingType('sql');
        const toastId = toast.loading('Menyiapkan file SQL database...');

        try {
            const response = await api.get('/admin/backup/database-sql', {
                responseType: 'blob'
            });

            const blob = new Blob([response.data], { type: 'application/sql' });
            const downloadUrl = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = downloadUrl;
            link.download = `backup_database_kantin_${getFileTimestamp()}.sql`;
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(downloadUrl);

            toast.update(toastId, {
                render: 'File database (.sql) berhasil diunduh.',
                type: 'success',
                isLoading: false,
                autoClose: 3000
            });
        } catch (error) {
            console.error(error);
            toast.update(toastId, {
                render: 'Gagal mengunduh file database SQL.',
                type: 'error',
                isLoading: false,
                autoClose: 3000
            });
        } finally {
            setDownloadingType(null);
        }
    };

    return (
        <div className="space-y-6">

            {/* Header Halaman */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h2 className="text-xl font-bold text-slate-800">Ekspor Data & Backup</h2>
                    <p className="text-sm text-slate-500 mt-0.5">Unduh data santri, transaksi kasir, dan struktur database dalam format Excel (.xlsx) atau SQL (.sql).</p>
                </div>
                <button
                    onClick={fetchSummary}
                    disabled={loading}
                    className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors border border-slate-300 disabled:opacity-50"
                >
                    {loading ? 'Memuat...' : 'Perbarui Status'}
                </button>
            </div>

            {/* Ringkasan Jumlah Data */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                    <p className="text-xs text-slate-500 font-medium">Data Santri</p>
                    <h3 className="text-xl font-bold text-slate-800 mt-1">{summary.santri_count} Santri</h3>
                    <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">Saldo: {formatRupiah(summary.total_saldo_mengendap)}</p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                    <p className="text-xs text-slate-500 font-medium">Transaksi Kasir</p>
                    <h3 className="text-xl font-bold text-slate-800 mt-1">{summary.transaksi_count} Transaksi</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">Riwayat belanja</p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                    <p className="text-xs text-slate-500 font-medium">Top Up Saldo</p>
                    <h3 className="text-xl font-bold text-slate-800 mt-1">{summary.topup_count} Transaksi</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">Setoran masuk</p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                    <p className="text-xs text-slate-500 font-medium">Master Produk</p>
                    <h3 className="text-xl font-bold text-slate-800 mt-1">{summary.produk_count} Item</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">Barang & stok</p>
                </div>
            </div>

            {/* Opsi Backup Utama (Excel & SQL) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

                {/* 1. Backup Excel Multi-Sheet */}
                <div className="bg-emerald-50/40 rounded-xl border border-emerald-200 p-5 shadow-sm flex flex-col justify-between">
                    <div>
                        <div className="flex items-center gap-2">
                            <h3 className="font-bold text-base text-slate-800">Backup Semua Data (Excel)</h3>
                            <span className="text-[11px] font-semibold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded border border-emerald-200">
                                Multi-Sheet
                            </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">
                            Seluruh data (Santri, Transaksi, Top Up, Produk, dan Pembelian) digabung ke dalam 1 file spreadsheet dengan sheet terpisah.
                        </p>
                    </div>
                    <div className="pt-4">
                        <button
                            onClick={() => handleExport('all', 'Semua Data')}
                            disabled={downloadingType !== null}
                            className="flex items-center justify-center gap-2 w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors disabled:opacity-50 shadow-sm"
                        >
                            {downloadingType === 'all' ? (
                                <><FaSpinner className="animate-spin text-sm" /> Menyiapkan File Excel...</>
                            ) : (
                                <><FaFileExcel className="text-sm" /> Unduh Backup Excel (.xlsx)</>
                            )}
                        </button>
                    </div>
                </div>

                {/* 2. Backup SQL Raw Dump */}
                <div className="bg-blue-50/40 rounded-xl border border-blue-200 p-5 shadow-sm flex flex-col justify-between">
                    <div>
                        <div className="flex items-center gap-2">
                            <h3 className="font-bold text-base text-slate-800">Export Database (SQL)</h3>
                            <span className="text-[11px] font-semibold bg-blue-100 text-blue-800 px-2 py-0.5 rounded border border-blue-200">
                                Format .SQL
                            </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">
                            Salinan struktur tabel dan seluruh isi database. Dapat langsung diimpor ke phpMyAdmin, HeidiSQL, DBeaver, atau MySQL CLI.
                        </p>
                    </div>
                    <div className="pt-4">
                        <button
                            onClick={handleExportSql}
                            disabled={downloadingType !== null}
                            className="flex items-center justify-center gap-2 w-full py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold transition-colors disabled:opacity-50 shadow-sm"
                        >
                            {downloadingType === 'sql' ? (
                                <><FaSpinner className="animate-spin text-sm" /> Menyiapkan File SQL...</>
                            ) : (
                                <><FaDatabase className="text-sm text-blue-400" /> Unduh Database (.sql)</>
                            )}
                        </button>
                    </div>
                </div>

            </div>

            {/* Tabel Ekspor per Modul */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-5 border-b border-slate-200">
                    <h3 className="font-bold text-base text-slate-800">Ekspor per Modul (Excel)</h3>
                    <p className="text-xs text-slate-500 mt-0.5">Pilih modul data tertentu yang ingin diunduh secara terpisah.</p>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left text-slate-600">
                        <thead className="text-xs text-slate-700 uppercase bg-slate-50 border-b border-slate-200">
                            <tr>
                                <th className="px-6 py-3.5">Modul Data</th>
                                <th className="px-6 py-3.5">Keterangan</th>
                                <th className="px-6 py-3.5 text-center">Jumlah Data</th>
                                <th className="px-6 py-3.5 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            <tr className="hover:bg-slate-50/80 transition-colors">
                                <td className="px-6 py-4 font-bold text-slate-800 flex items-center gap-2.5">
                                    <FaUsers className="text-slate-400 text-base" /> Data Santri
                                </td>
                                <td className="px-6 py-4 text-xs text-slate-500">
                                    Daftar nama, NIS, kelas, nomor kartu RFID, batas limit harian, dan saldo tersisa.
                                </td>
                                <td className="px-6 py-4 text-center font-semibold text-slate-700">
                                    {summary.santri_count}
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <button
                                        onClick={() => handleExport('santri', 'Data Santri')}
                                        disabled={downloadingType !== null}
                                        className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold border border-slate-300 transition-colors disabled:opacity-50 inline-flex items-center gap-1.5"
                                    >
                                        {downloadingType === 'santri' ? <FaSpinner className="animate-spin" /> : <FaFileExcel className="text-emerald-600" />} Unduh .xlsx
                                    </button>
                                </td>
                            </tr>

                            <tr className="hover:bg-slate-50/80 transition-colors">
                                <td className="px-6 py-4 font-bold text-slate-800 flex items-center gap-2.5">
                                    <FaShoppingCart className="text-slate-400 text-base" /> Transaksi Kasir
                                </td>
                                <td className="px-6 py-4 text-xs text-slate-500">
                                    Catatan riwayat transaksi belanja kantin dan transaksi insidental santri.
                                </td>
                                <td className="px-6 py-4 text-center font-semibold text-slate-700">
                                    {summary.transaksi_count}
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <button
                                        onClick={() => handleExport('transaksi', 'Transaksi Belanja')}
                                        disabled={downloadingType !== null}
                                        className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold border border-slate-300 transition-colors disabled:opacity-50 inline-flex items-center gap-1.5"
                                    >
                                        {downloadingType === 'transaksi' ? <FaSpinner className="animate-spin" /> : <FaFileExcel className="text-emerald-600" />} Unduh .xlsx
                                    </button>
                                </td>
                            </tr>

                            <tr className="hover:bg-slate-50/80 transition-colors">
                                <td className="px-6 py-4 font-bold text-slate-800 flex items-center gap-2.5">
                                    <FaCoins className="text-slate-400 text-base" /> Riwayat Top Up
                                </td>
                                <td className="px-6 py-4 text-xs text-slate-500">
                                    Riwayat pengisian saldo santri, nominal, tanggal, status, dan petugas yang melayani.
                                </td>
                                <td className="px-6 py-4 text-center font-semibold text-slate-700">
                                    {summary.topup_count}
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <button
                                        onClick={() => handleExport('topup', 'Riwayat Top Up')}
                                        disabled={downloadingType !== null}
                                        className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold border border-slate-300 transition-colors disabled:opacity-50 inline-flex items-center gap-1.5"
                                    >
                                        {downloadingType === 'topup' ? <FaSpinner className="animate-spin" /> : <FaFileExcel className="text-emerald-600" />} Unduh .xlsx
                                    </button>
                                </td>
                            </tr>

                            <tr className="hover:bg-slate-50/80 transition-colors">
                                <td className="px-6 py-4 font-bold text-slate-800 flex items-center gap-2.5">
                                    <FaBoxOpen className="text-slate-400 text-base" /> Data Produk
                                </td>
                                <td className="px-6 py-4 text-xs text-slate-500">
                                    Daftar master produk, barcode, harga beli (HPP), harga jual, dan sisa stok kantin.
                                </td>
                                <td className="px-6 py-4 text-center font-semibold text-slate-700">
                                    {summary.produk_count}
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <button
                                        onClick={() => handleExport('produk', 'Master Produk')}
                                        disabled={downloadingType !== null}
                                        className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold border border-slate-300 transition-colors disabled:opacity-50 inline-flex items-center gap-1.5"
                                    >
                                        {downloadingType === 'produk' ? <FaSpinner className="animate-spin" /> : <FaFileExcel className="text-emerald-600" />} Unduh .xlsx
                                    </button>
                                </td>
                            </tr>

                            <tr className="hover:bg-slate-50/80 transition-colors">
                                <td className="px-6 py-4 font-bold text-slate-800 flex items-center gap-2.5">
                                    <FaTruckLoading className="text-slate-400 text-base" /> Pembelian Supplier
                                </td>
                                <td className="px-6 py-4 text-xs text-slate-500">
                                    Riwayat faktur belanja kulakan produk dari supplier untuk restock kantin.
                                </td>
                                <td className="px-6 py-4 text-center font-semibold text-slate-700">
                                    {summary.pembelian_count}
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <button
                                        onClick={() => handleExport('pembelian', 'Pembelian Supplier')}
                                        disabled={downloadingType !== null}
                                        className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold border border-slate-300 transition-colors disabled:opacity-50 inline-flex items-center gap-1.5"
                                    >
                                        {downloadingType === 'pembelian' ? <FaSpinner className="animate-spin" /> : <FaFileExcel className="text-emerald-600" />} Unduh .xlsx
                                    </button>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

        </div>
    );
}
