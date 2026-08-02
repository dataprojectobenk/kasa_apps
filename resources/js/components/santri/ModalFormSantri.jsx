import { useState, useEffect } from 'react';
import { FaTimes, FaSave } from 'react-icons/fa';
import { toast } from 'react-toastify';
import api from '../../services/api';

export default function ModalFormSantri({ isOpen, onClose, onSuccess, editData }) {
    const initialForm = {
        nis: '',
        nama: '',
        tingkat_kelas: '', // Tambahan state tingkat kelas
        rfid_tag: '',
        pin: '123456',
        password: 'password',
        limit_trx: 50000,
    };

    const [formData, setFormData] = useState(initialForm);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (isOpen) {
            if (editData) {
                setFormData({
                    nis: editData.nis || '',
                    nama: editData.nama || '',
                    tingkat_kelas: editData.tingkat_kelas || '', // Ambil data tingkat kelas jika mode edit
                    rfid_tag: editData.rfid_tag || '',
                    limit_trx: editData.limit_trx || 50000,
                    pin: '', 
                    password: '', 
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
                response = await api.put(`/admin/santri/${editData.id}`, formData);
            } else {
                response = await api.post('/admin/santri', formData);
            }

            if (response.data.status || response.status === 200 || response.status === 201) {
                toast.success(response.data.pesan || 'Data berhasil disimpan!');
                onSuccess();
                onClose();
            } else {
                toast.error(response.data.pesan || 'Gagal menyimpan data.');
            }
        } catch (error) {
            if (error.response?.status === 422) {
                const errors = error.response.data.errors;
                const firstError = Object.values(errors)[0][0];
                toast.error(firstError);
            } else {
                toast.error('Terjadi kesalahan pada server.');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 transition-opacity">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl mx-4 overflow-hidden animate-fade-in-up">

                <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200 bg-slate-50">
                    <h3 className="text-lg font-bold text-slate-800">
                        {editData ? 'Edit Data Santri' : 'Tambah Data Santri Baru'}
                    </h3>
                    <button onClick={onClose} className="text-slate-400 hover:text-red-500 focus:outline-none">
                        <FaTimes className="text-xl" />
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
                        
                        <div>
                            <label className="block font-medium text-slate-700 mb-1">NIS (Nomor Induk) *</label>
                            <input type="text" name="nis" value={formData.nis} onChange={handleChange} required className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500" />
                        </div>

                        <div>
                            <label className="block font-medium text-slate-700 mb-1">Nama Lengkap *</label>
                            <input type="text" name="nama" value={formData.nama} onChange={handleChange} required className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500" />
                        </div>

                        {/* Input Tingkat Kelas Baru */}
                        <div>
                            <label className="block font-medium text-slate-700 mb-1">Tingkat Kelas</label>
                            <input type="text" name="tingkat_kelas" value={formData.tingkat_kelas} onChange={handleChange} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500" placeholder="Contoh: 7A, 10 MIPA" />
                        </div>

                        <div>
                            <label className="block font-medium text-slate-700 mb-1">RFID Tag</label>
                            <input type="text" name="rfid_tag" value={formData.rfid_tag} onChange={handleChange} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500" autoComplete="off" />
                        </div>

                        <div>
                            <label className="block font-medium text-slate-700 mb-1">Limit Transaksi Harian *</label>
                            <input type="number" name="limit_trx" value={formData.limit_trx} onChange={handleChange} required min="0" className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500" />
                        </div>

                        <div>
                            <label className="block font-medium text-slate-700 mb-1">PIN Transaksi Kasir {editData ? '' : '*'}</label>
                            <input type="text" name="pin" value={formData.pin} onChange={handleChange} required={!editData} maxLength="6" className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500" placeholder={editData ? '(Kosongkan jika tidak diubah)' : '6 Digit Angka'} />
                        </div>

                        <div>
                            <label className="block font-medium text-slate-700 mb-1">Password Akses Wali {editData ? '' : '*'}</label>
                            <input type="text" name="password" value={formData.password} onChange={handleChange} required={!editData} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500" placeholder={editData ? '(Kosongkan jika tidak diubah)' : 'Password login ortu'} />
                        </div>
                    </div>

                    <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-end gap-3">
                        <button type="button" onClick={onClose} className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors">Batal</button>
                        <button type="submit" disabled={loading} className="px-4 py-2 text-white bg-emerald-600 rounded-lg flex items-center gap-2 hover:bg-emerald-700 transition-colors disabled:opacity-50">
                            <FaSave /> {loading ? 'Menyimpan...' : 'Simpan Data'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}