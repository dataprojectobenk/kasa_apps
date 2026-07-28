import { useState, useEffect } from 'react';
import { FaTimesCircle, FaReceipt, FaUserGraduate, FaCashRegister, FaSpinner, FaPrint } from 'react-icons/fa';
import { toast } from 'react-toastify';
import api from '../../services/api';
import { formatRupiah } from '../../utils/format';

export default function ModalDetailTransaksi({ isOpen, onClose, transaksiId }) {
    const [loading, setLoading] = useState(false);
    const [detailData, setDetailData] = useState(null);

    useEffect(() => {
        if (isOpen && transaksiId) {
            fetchDetailTransaksi();
        } else {
            // Reset state saat modal ditutup
            setDetailData(null);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen, transaksiId]);

    const fetchDetailTransaksi = async () => {
        setLoading(true);
        try {
            const response = await api.get(`/admin/laporan/transaksi/${transaksiId}`);
            if (response.data.success) {
                setDetailData(response.data.data);
            }
        } catch (error) {
            toast.error('Gagal mengambil rincian transaksi.');
            onClose(); // Tutup modal jika gagal
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 transition-opacity">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl mx-4 overflow-hidden flex flex-col max-h-[90vh] animate-fade-in-up">

                {/* Header Modal */}
                <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200 bg-slate-50">
                    <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                        <FaReceipt className="text-emerald-600" /> Detail Transaksi
                    </h3>
                    <button onClick={onClose} className="text-slate-400 hover:text-red-500 transition-colors p-1">
                        <FaTimesCircle className="text-2xl" />
                    </button>
                </div>

                {/* Body Modal (Scrollable) */}
                <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
                    {loading || !detailData ? (
                        <div className="flex flex-col items-center justify-center py-12 text-slate-500">
                            <FaSpinner className="text-4xl animate-spin text-emerald-500 mb-4" />
                            <p className="font-medium">Memuat data transaksi...</p>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {/* Informasi Meta Transaksi */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
                                    <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider mb-1">Informasi Nota</p>
                                    <div className="flex justify-between items-center mb-2">
                                        <span className="text-slate-600 text-sm">Nomor:</span>
                                        <span className="font-mono font-bold text-slate-800">{detailData.kode_trx}</span>
                                    </div>
                                    <div className="flex justify-between items-center mb-2">
                                        <span className="text-slate-600 text-sm">Tanggal:</span>
                                        <span className="font-medium text-slate-800 text-sm">
                                            {new Date(detailData.created_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-slate-600 text-sm">Status:</span>
                                        <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${detailData.status === 'PAID' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                                            }`}>
                                            {detailData.status === 'PAID' ? 'Sukses' : 'Batal'}
                                        </span>
                                    </div>
                                </div>

                                <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm flex flex-col justify-center">
                                    <div className="flex items-center gap-3 mb-3">
                                        <div className="p-2 bg-indigo-100 text-indigo-600 rounded-full"><FaUserGraduate /></div>
                                        <div>
                                            <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Santri / Pembeli</p>
                                            <p className="font-bold text-slate-800">{detailData.santri?.nama || 'Non-Member'}</p>
                                            <p className="text-xs text-slate-500">{detailData.santri?.nis || '-'}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
                                        <div className="p-2 bg-slate-100 text-slate-600 rounded-full"><FaCashRegister /></div>
                                        <div>
                                            <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Kasir</p>
                                            <p className="font-medium text-slate-800 text-sm">{detailData.pengguna?.nama || '-'}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Tabel Item Pembelian */}
                            <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
                                <table className="w-full text-sm text-left text-slate-600">
                                    <thead className="text-xs uppercase bg-slate-100 text-slate-700 border-b border-slate-200">
                                        <tr>
                                            <th className="px-4 py-3">Produk</th>
                                            <th className="px-4 py-3 text-right">Harga</th>
                                            <th className="px-4 py-3 text-center">Qty</th>
                                            <th className="px-4 py-3 text-right">Subtotal</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {detailData.detail?.length > 0 ? (
                                            detailData.detail.map((item, index) => (
                                                <tr key={index} className="border-b border-slate-100 hover:bg-slate-50">
                                                    <td className="px-4 py-3">
                                                        <div className="font-bold text-slate-800">{item.produk?.deskripsi || 'Produk Tidak Ditemukan'}</div>
                                                        <div className="text-xs text-slate-400 font-mono">{item.produk?.kode || '-'}</div>
                                                    </td>
                                                    {/* Asumsi tabel detail transaksi memiliki kolom harga_jual atau mengambil hasil bagi subtotal/jumlah */}
                                                    <td className="px-4 py-3 text-right font-medium">
                                                        {formatRupiah((item.harga_jual) || 0)}
                                                    </td>
                                                    <td className="px-4 py-3 text-center">
                                                        <span className="px-2 py-1 bg-slate-100 rounded text-xs font-bold">{item.jumlah}</span>
                                                    </td>
                                                    <td className="px-4 py-3 text-right font-bold text-slate-800">
                                                        {formatRupiah(item.harga_jual * item.jumlah)}
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan="4" className="px-4 py-6 text-center text-slate-500 italic">
                                                    Detail item tidak ditemukan.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>

                                {/* Grand Total Area */}
                                <div className="bg-slate-50 p-4 border-t border-slate-200 flex justify-end items-center gap-6">
                                    <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Grand Total:</span>
                                    <span className="text-2xl font-black text-emerald-600 tracking-tight">
                                        {formatRupiah(detailData.total)}
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer Modal */}
                <div className="p-6 border-t border-slate-200 bg-white flex justify-between items-center gap-4">
                    <button
                        type="button"
                        onClick={() => window.open(`/print-struk/${detailData.id}`, '_blank')}
                        disabled={loading || !detailData}
                        className="flex items-center gap-2 px-6 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 disabled:opacity-50 border border-indigo-200 rounded-lg font-medium transition-colors"
                    >
                        <FaPrint /> Cetak Ulang Struk
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-6 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg font-medium transition-colors shadow-sm"
                    >
                        Tutup
                    </button>
                </div>

            </div>
        </div>
    );
}