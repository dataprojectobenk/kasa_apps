import { useState, useEffect } from 'react';
import { FaTimes, FaWallet, FaCheck } from 'react-icons/fa';
import { toast } from 'react-toastify';
import api from '../../services/api'
import { formatRupiah } from '../../utils/format';

export default function ModalTopUpSantri({ isOpen, onClose, onSuccess, santri }) {
    const [nominal, setNominal] = useState('');
    const [loading, setLoading] = useState(false);

    // Opsi nominal cepat untuk kasir
    const quickNominals = [20000, 50000, 100000, 200000];

    // Reset form setiap kali modal dibuka
    useEffect(() => {
        if (isOpen) {
            setNominal('');
        }
    }, [isOpen, santri]);

    if (!isOpen || !santri) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Validasi dasar di frontend
        const parsedNominal = parseInt(nominal, 10);
        if (!parsedNominal || parsedNominal < 1000) {
            toast.warning('Nominal top-up minimal Rp 1.000');
            return;
        }

        setLoading(true);

        try {
            const response = await api.post(`/admin/santri/${santri.id}/topup`, {
                nominal: parsedNominal
            });

            if (response.data.status) {
                // === UPGRADE NOTIFIKASI KASIR DI SINI ===
                toast.success(
                    <div className="flex flex-col gap-1">
                        <span className="font-bold text-lg border-b pb-1 mb-1 border-emerald-200">Top Up Berhasil! ✅</span>
                        <span className="text-sm">Santri: <strong>{santri.nama}</strong></span>
                        <span className="text-sm">Nominal: <strong>{formatRupiah(parsedNominal)}</strong></span>
                        <span className="text-sm text-emerald-800 bg-emerald-100 p-1 rounded mt-1">
                            Saldo Baru: <strong>{formatRupiah(response.data.data.saldo_baru)}</strong>
                        </span>
                    </div>,
                    {
                        position: "top-right", // Posisikan di tengah atas agar sangat terlihat oleh kasir
                        autoClose: 5000,        // Tahan lebih lama (5 detik)
                        hideProgressBar: false,
                        closeOnClick: true,
                        pauseOnHover: true,
                        draggable: true,
                        theme: "light",
                    }
                );
                // ========================================

                onSuccess(); // Refresh data tabel
                onClose();   // Tutup modal
            } else {
                toast.error(response.data.pesan || 'Gagal melakukan top up.');
            }
        } catch (error) {
            const errorMsg = error.response?.data?.pesan || error.response?.data?.message || 'Terjadi kesalahan pada server.';
            toast.error(errorMsg);
        } finally {
            setLoading(false);
        }
    };
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 transition-opacity">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md mx-4 overflow-hidden animate-fade-in-up">

                {/* Header */}
                <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200 bg-slate-50">
                    <div className="flex items-center gap-2 text-emerald-600">
                        <FaWallet className="text-xl" />
                        <h3 className="text-lg font-bold text-slate-800">Top Up Saldo</h3>
                    </div>
                    <button onClick={onClose} className="text-slate-400 hover:text-red-500 transition-colors p-1">
                        <FaTimes className="text-xl" />
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="p-6">
                        {/* Info Santri */}
                        <div className="bg-slate-100 p-4 rounded-lg mb-6 flex justify-between items-center">
                            <div>
                                <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Santri</p>
                                <p className="font-bold text-slate-800 text-lg">{santri.nama}</p>
                                <p className="text-sm text-slate-500">NIS: {santri.nis}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Saldo Saat Ini</p>
                                <p className="font-bold text-emerald-600">{formatRupiah(santri.saldo)}</p>
                            </div>
                        </div>

                        {/* Input Nominal */}
                        <div className="mb-4">
                            <label className="block font-medium text-slate-700 mb-2">Nominal Top Up *</label>
                            <div className="relative">
                                <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-500 font-semibold">
                                    Rp
                                </span>
                                <input
                                    type="number"
                                    required
                                    min="1000"
                                    value={nominal}
                                    onChange={(e) => setNominal(e.target.value)}
                                    className="w-full pl-12 pr-4 py-3 text-lg font-bold text-slate-800 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                    placeholder="0"
                                />
                            </div>
                        </div>

                        {/* Quick Select Buttons */}
                        <div className="grid grid-cols-2 gap-2 mb-2">
                            {quickNominals.map((amount) => (
                                <button
                                    key={amount}
                                    type="button"
                                    onClick={() => setNominal(amount)}
                                    className={`py-2 px-3 border rounded-lg text-sm font-medium transition-colors ${parseInt(nominal) === amount
                                        ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300'
                                        }`}
                                >
                                    {formatRupiah(amount)}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={loading || !nominal}
                            className="flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? 'Memproses...' : <><FaCheck /> Proses Top Up</>}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}