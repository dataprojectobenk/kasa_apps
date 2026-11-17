import { useState, useEffect } from 'react';
import { FaTimes, FaSave, FaBarcode, FaCheckCircle, FaQrcode } from 'react-icons/fa';
import { toast } from 'react-toastify';
import api from '../../services/api';

export default function ModalFormProduk({ isOpen, onClose, onSuccess, editData }) {
    const initialForm = {
        kode: '',
        barcode: '',
        deskripsi: '',
        harga_beli: '',
        harga_jual: '',
        stok: '',
        bebas_limit: false,
    };

    const [formData, setFormData] = useState(initialForm);
    const [loading, setLoading] = useState(false);

    // Efek untuk mengisi form saat mode Edit
    useEffect(() => {
        if (isOpen) {
            if (editData) {
                setFormData({
                    kode: editData.kode || '',
                    barcode: editData.barcode || '',
                    deskripsi: editData.deskripsi || '',
                    harga_beli: editData.harga_beli || '',
                    harga_jual: editData.harga_jual || '',
                    stok: editData.stok || '',
                    bebas_limit: Boolean(editData.bebas_limit),
                });
            } else {
                setFormData(initialForm);
            }
        }
    }, [isOpen, editData]);

    if (!isOpen) return null;

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            let response;
            if (editData) {
                response = await api.put(`/admin/produk/${editData.id}`, formData);
            } else {
                response = await api.post('/admin/produk', formData);
            }

            if (response.data.status || response.status === 200 || response.status === 201) {
                toast.success(response.data.message || 'Data produk berhasil disimpan!');
                onSuccess();
                onClose();
            } else {
                toast.error(response.data.message || 'Gagal menyimpan data.');
            }
        } catch (error) {
            if (error.response?.status === 422) {
                const errors = error.response.data.errors;
                const firstError = Object.values(errors)[0][0];
                toast.error(firstError);
            } else {
                toast.error(error.response?.data?.message || 'Terjadi kesalahan pada server saat menyimpan produk.');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 transition-opacity">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl mx-4 overflow-hidden animate-fade-in-up">

                {/* Header Modal */}
                <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200 bg-slate-50">
                    <div className="flex items-center gap-2 text-emerald-700">
                        <FaBarcode className="text-xl" />
                        <h3 className="text-lg font-bold text-slate-800">
                            {editData ? 'Edit Data Produk' : 'Tambah Produk Baru'}
                        </h3>
                    </div>
                    <button onClick={onClose} className="text-slate-400 hover:text-red-500 focus:outline-none transition-colors">
                        <FaTimes className="text-xl" />
                    </button>
                </div>

                {/* Form Body */}
                <form onSubmit={handleSubmit}>
                    <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">

                        {/* Kode Internal Sistem (Otomatis) */}
                        <div>
                            <label className="block font-medium text-slate-700 mb-1">
                                Kode Internal Sistem
                            </label>
                            <input
                                type="text"
                                name="kode"
                                value={editData ? formData.kode : 'Otomatis dibuat sistem'}
                                disabled
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-100 text-slate-500 cursor-not-allowed font-mono text-sm font-semibold tracking-wide"
                            />
                            {!editData && (
                                <span className="text-xs text-emerald-600 mt-1 flex items-center gap-1">
                                    <FaCheckCircle className="shrink-0" /> Kode PRD-XXXX digenerate otomatis.
                                </span>
                            )}
                        </div>

                        {/* Barcode Kemasan Pabrik */}
                        <div>
                            <label className="block font-medium text-slate-700 mb-1 flex items-center justify-between">
                                <span>Barcode Pabrik (Kemasan)</span>
                                <span className="text-[11px] text-slate-400 font-normal">Opsional</span>
                            </label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                                    <FaQrcode />
                                </div>
                                <input
                                    type="text"
                                    name="barcode"
                                    value={formData.barcode}
                                    onChange={handleChange}
                                    className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 font-mono text-sm"
                                    placeholder="Scan barcode kemasan fisik..."
                                    autoComplete="off"
                                />
                            </div>
                            <span className="text-[11px] text-slate-400 mt-1 block">
                                Scan langsung dengan alat scanner barcode.
                            </span>
                        </div>

                        {/* Nama / Deskripsi Produk */}
                        <div className="sm:col-span-2">
                            <label className="block font-medium text-slate-700 mb-1">Nama / Deskripsi Produk *</label>
                            <input
                                type="text"
                                name="deskripsi"
                                value={formData.deskripsi}
                                onChange={handleChange}
                                required
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                                placeholder="Contoh: Susu Ultra Milk Cokelat 200ml"
                            />
                        </div>

                        {/* Harga Beli */}
                        <div>
                            <label className="block font-medium text-slate-700 mb-1">Harga Beli (Modal) *</label>
                            <div className="relative">
                                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">Rp</span>
                                <input
                                    type="number"
                                    name="harga_beli"
                                    value={formData.harga_beli}
                                    onChange={handleChange}
                                    required
                                    min="0"
                                    className="w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                                />
                            </div>
                        </div>

                        {/* Harga Jual */}
                        <div>
                            <label className="block font-medium text-slate-700 mb-1">Harga Jual *</label>
                            <div className="relative">
                                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">Rp</span>
                                <input
                                    type="number"
                                    name="harga_jual"
                                    value={formData.harga_jual}
                                    onChange={handleChange}
                                    required
                                    min="0"
                                    className="w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                                />
                            </div>
                        </div>

                        {/* Stok Awal */}
                        <div>
                            <label className="block font-medium text-slate-700 mb-1">Stok Awal *</label>
                            <input
                                type="number"
                                name="stok"
                                value={formData.stok}
                                onChange={handleChange}
                                required
                                min="0"
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                            />
                        </div>

                        {/* Opsi Bebas Limit Jajan Harian */}
                        <div className="sm:col-span-2 bg-emerald-50/60 border border-emerald-200 rounded-xl p-3.5">
                            <label className="flex items-start gap-3 cursor-pointer">
                                <input
                                    type="checkbox"
                                    name="bebas_limit"
                                    checked={Boolean(formData.bebas_limit)}
                                    onChange={(e) => setFormData(prev => ({ ...prev, bebas_limit: e.target.checked }))}
                                    className="mt-0.5 w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 cursor-pointer"
                                />
                                <div>
                                    <span className="font-bold text-slate-800 text-sm">Bebas Limit Jajan Harian (Kitab / Seragam / Obat)</span>
                                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                                        Centang jika produk ini merupakan kebutuhan santri di luar jajan harian. Saat ditransaksikan, produk ini tidak akan memotong kuota jajan santri dan tidak memerlukan otorisasi limit kasir.
                                    </p>
                                </div>
                            </label>
                        </div>

                    </div>

                    <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-end gap-3">
                        <button type="button" onClick={onClose} className="px-4 py-2 border border-slate-300 text-slate-600 rounded-lg hover:bg-slate-100 transition-colors">
                            Batal
                        </button>
                        <button type="submit" disabled={loading} className="px-4 py-2 text-white bg-emerald-600 rounded-lg flex items-center gap-2 hover:bg-emerald-700 transition-colors">
                            <FaSave /> {loading ? 'Menyimpan...' : 'Simpan Produk'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
