import { useState, useEffect } from 'react';
import { 
    FaTimesCircle, FaBoxes, FaUserTie, FaCalendarAlt, 
    FaBarcode, FaPrint, FaSpinner, FaCheckCircle, FaBan 
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import api from '../../services/api';
import { formatRupiah } from '../../utils/format';

export default function ModalDetailPembelian({ isOpen, onClose, pembelianId }) {
    const [loading, setLoading] = useState(false);
    const [detailData, setDetailData] = useState(null);

    useEffect(() => {
        if (isOpen && pembelianId) {
            fetchDetailPembelian();
        } else {
            setDetailData(null);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen, pembelianId]);

    const fetchDetailPembelian = async () => {
        setLoading(true);
        try {
            const response = await api.get(`/admin/pembelian/${pembelianId}`);
            if (response.data.success || response.data.status) {
                setDetailData(response.data.data);
            } else {
                toast.error(response.data.message || 'Gagal memuat detail pembelian.');
                onClose();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Gagal mengambil rincian data pembelian.');
            onClose();
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    // Kalkulasi total kuantitas barang masuk (pcs)
    const totalPcsMasuk = detailData?.detail?.reduce(
        (acc, item) => acc + (parseInt(item.jumlah) || 0), 0
    ) || 0;

    const totalJenisBarang = detailData?.detail?.length || 0;

    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 transition-opacity p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh] animate-fade-in-up">

                {/* Header Modal */}
                <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200 bg-slate-50">
                    <div className="flex items-center gap-2.5">
                        <div className="p-2 bg-emerald-100 text-emerald-700 rounded-lg">
                            <FaBoxes className="text-lg" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-slate-800 leading-tight">
                                Detail Pembelian (Restock Barang)
                            </h3>
                            <p className="text-xs text-slate-500 mt-0.5">
                                Rincian barang masuk dari supplier & kalkulasi modal
                            </p>
                        </div>
                    </div>
                    <button 
                        onClick={onClose} 
                        className="text-slate-400 hover:text-red-500 transition-colors p-1"
                        title="Tutup Modal"
                    >
                        <FaTimesCircle className="text-2xl" />
                    </button>
                </div>

                {/* Body Modal (Scrollable) */}
                <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50 space-y-6">
                    {loading || !detailData ? (
                        <div className="flex flex-col items-center justify-center py-16 text-slate-500">
                            <FaSpinner className="text-4xl animate-spin text-emerald-600 mb-4" />
                            <p className="font-medium text-slate-600">Memuat rincian nota pembelian...</p>
                        </div>
                    ) : (
                        <>
                            {/* Kartu Informasi Transaksi & Petugas */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {/* Kolom Kiri: Informasi Nota */}
                                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2.5 text-sm">
                                    <p className="text-xs text-slate-500 font-bold uppercase tracking-wider border-b border-slate-100 pb-1.5 flex items-center gap-1.5">
                                        <FaCalendarAlt className="text-emerald-600" /> Informasi Nota Pembelian
                                    </p>
                                    <div className="flex justify-between items-center">
                                        <span className="text-slate-600">Nomor / Kode Trx:</span>
                                        <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2.5 py-0.5 rounded border border-slate-200">
                                            {detailData.kode_trx || `PBL-${detailData.id}`}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-slate-600">Tanggal Transaksi:</span>
                                        <span className="font-medium text-slate-800">
                                            {new Date(detailData.tanggal || detailData.created_at).toLocaleDateString('id-ID', {
                                                day: 'numeric',
                                                month: 'long',
                                                year: 'numeric'
                                            })}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-slate-600">Status Pembelian:</span>
                                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                            detailData.status === 'completed' 
                                                ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' 
                                                : 'bg-red-100 text-red-700 border border-red-200'
                                        }`}>
                                            {detailData.status === 'completed' ? (
                                                <><FaCheckCircle className="text-[11px]" /> Selesai</>
                                            ) : (
                                                <><FaBan className="text-[11px]" /> Dibatalkan</>
                                            )}
                                        </span>
                                    </div>
                                </div>

                                {/* Kolom Kanan: Petugas Penerima & Ringkasan Biaya */}
                                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2.5 text-sm">
                                    <p className="text-xs text-slate-500 font-bold uppercase tracking-wider border-b border-slate-100 pb-1.5 flex items-center gap-1.5">
                                        <FaUserTie className="text-emerald-600" /> Petugas & Total Pembelian
                                    </p>
                                    <div className="flex justify-between items-center">
                                        <span className="text-slate-600">Petugas / Admin:</span>
                                        <span className="font-bold text-slate-800">
                                            {detailData.pengguna?.nama || detailData.pengguna?.name || 'Administrator'}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-slate-600">Waktu Rekam Sistem:</span>
                                        <span className="font-medium text-slate-600 text-xs">
                                            {new Date(detailData.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center pt-1 border-t border-slate-100">
                                        <span className="text-slate-700 font-semibold">Total Biaya Kulakan:</span>
                                        <span className="text-lg font-black text-emerald-700">
                                            {formatRupiah(detailData.total)}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Kartu Ringkasan Metrik (KPI Mini) */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-lg shrink-0">
                                        {totalJenisBarang}
                                    </div>
                                    <div>
                                        <p className="text-[11px] font-bold uppercase text-slate-500">Jenis Barang (SKU)</p>
                                        <p className="text-base font-bold text-slate-800">{totalJenisBarang} Item</p>
                                    </div>
                                </div>
                                <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center font-bold text-lg shrink-0">
                                        {totalPcsMasuk}
                                    </div>
                                    <div>
                                        <p className="text-[11px] font-bold uppercase text-slate-500">Total Kuantitas Masuk</p>
                                        <p className="text-base font-bold text-slate-800">{totalPcsMasuk} Pcs</p>
                                    </div>
                                </div>
                                <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-lg shrink-0">
                                        Rp
                                    </div>
                                    <div>
                                        <p className="text-[11px] font-bold uppercase text-slate-500">Total Pengeluaran</p>
                                        <p className="text-base font-bold text-emerald-700">{formatRupiah(detailData.total)}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Tabel Rincian Item Barang Pembelian */}
                            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                                <div className="px-5 py-3.5 bg-slate-100/70 border-b border-slate-200 flex justify-between items-center">
                                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                                        <FaBoxes className="text-emerald-600" /> Daftar Barang Restock
                                    </h4>
                                    <span className="text-xs text-slate-500 font-semibold">
                                        {detailData.detail?.length || 0} Baris Produk
                                    </span>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm text-left text-slate-600">
                                        <thead className="text-xs uppercase bg-slate-50 text-slate-700 border-b border-slate-200">
                                            <tr>
                                                <th className="px-4 py-3 text-center w-12">No</th>
                                                <th className="px-4 py-3">Kode & Barcode</th>
                                                <th className="px-4 py-3">Nama Produk / Barang</th>
                                                <th className="px-4 py-3 text-right">Harga Beli Satuan</th>
                                                <th className="px-4 py-3 text-center w-24">Qty Masuk</th>
                                                <th className="px-4 py-3 text-right">Subtotal</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {!detailData.detail || detailData.detail.length === 0 ? (
                                                <tr>
                                                    <td colSpan="6" className="text-center py-8 text-slate-400">
                                                        Tidak ada rincian barang tercatat pada nota ini.
                                                    </td>
                                                </tr>
                                            ) : (
                                                detailData.detail.map((item, index) => {
                                                    const subtotal = item.subtotal || (item.jumlah * item.harga_beli);
                                                    return (
                                                        <tr key={item.id || index} className="hover:bg-slate-50/70 transition-colors">
                                                            <td className="px-4 py-3 text-center font-medium text-slate-400 text-xs">
                                                                {index + 1}
                                                            </td>
                                                            <td className="px-4 py-3">
                                                                <div className="font-mono text-xs font-bold text-slate-800">
                                                                    {item.produk?.kode || '-'}
                                                                </div>
                                                                {item.produk?.barcode && (
                                                                    <div className="font-mono text-[10px] text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100 inline-flex items-center gap-1 mt-0.5">
                                                                        <FaBarcode className="text-[9px]" /> {item.produk.barcode}
                                                                    </div>
                                                                )}
                                                            </td>
                                                            <td className="px-4 py-3">
                                                                <div className="font-bold text-slate-800">
                                                                    {item.produk?.deskripsi || item.deskripsi || 'Produk Tidak Ditemukan'}
                                                                </div>
                                                                {item.produk?.stok !== undefined && (
                                                                    <div className="text-[11px] text-slate-400 mt-0.5">
                                                                        Sisa stok saat ini di etalase: <span className="font-semibold text-slate-600">{item.produk.stok}</span>
                                                                    </div>
                                                                )}
                                                            </td>
                                                            <td className="px-4 py-3 text-right font-medium text-slate-700">
                                                                {formatRupiah(item.harga_beli)}
                                                            </td>
                                                            <td className="px-4 py-3 text-center">
                                                                <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-bold">
                                                                    {item.jumlah} pcs
                                                                </span>
                                                            </td>
                                                            <td className="px-4 py-3 text-right font-bold text-slate-900">
                                                                {formatRupiah(subtotal)}
                                                            </td>
                                                        </tr>
                                                    );
                                                })
                                            )}
                                        </tbody>
                                        <tfoot className="bg-slate-50 border-t-2 border-slate-200 text-slate-800">
                                            <tr>
                                                <th colSpan="4" className="px-4 py-3.5 text-right font-bold uppercase text-xs tracking-wider">
                                                    Total Keseluruhan:
                                                </th>
                                                <th className="px-4 py-3.5 text-center font-black text-emerald-700">
                                                    {totalPcsMasuk} pcs
                                                </th>
                                                <th className="px-4 py-3.5 text-right font-black text-base text-emerald-700">
                                                    {formatRupiah(detailData.total)}
                                                </th>
                                            </tr>
                                        </tfoot>
                                    </table>
                                </div>
                            </div>
                        </>
                    )}
                </div>

                {/* Footer Modal */}
                <div className="p-4 sm:p-5 border-t border-slate-200 bg-white flex flex-col sm:flex-row justify-between items-center gap-3">
                    <button
                        type="button"
                        onClick={handlePrint}
                        disabled={loading || !detailData}
                        className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded-lg font-medium text-sm transition-colors disabled:opacity-50"
                        title="Cetak Rincian Restock"
                    >
                        <FaPrint /> Cetak Bukti Restock
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-full sm:w-auto px-6 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg font-bold text-sm transition-colors shadow-sm"
                    >
                        Tutup
                    </button>
                </div>

            </div>
        </div>
    );
}
