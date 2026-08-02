import { useState, useEffect } from 'react';
import { FaUserPlus, FaEdit, FaTrash, FaUserShield, FaCashRegister, FaSearch, FaKey, FaTimes } from 'react-icons/fa';
import { toast } from 'react-toastify';
import api from '../services/api';

export default function ManajemenPengguna() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [keyword, setKeyword] = useState('');
    
    // State Modal & Form
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isEdit, setIsEdit] = useState(false);
    const [formData, setFormData] = useState({
        id: null,
        nama: '',
        username: '',
        role: 'k',
    });

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const response = await api.get('/admin/users');
            if (response.data.status) {
                // Filter lokal berdasarkan keyword (karena biasanya jumlah user internal tidak banyak)
                const filteredUsers = response.data.data.filter(user => 
                    user.nama.toLowerCase().includes(keyword.toLowerCase()) || 
                    user.username.toLowerCase().includes(keyword.toLowerCase())
                );
                setUsers(filteredUsers);
            }
        } catch (error) {
            toast.error('Gagal mengambil data pengguna.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, [keyword]); // Refresh saat pencarian berubah

    const handleSearch = (e) => {
        e.preventDefault();
        fetchUsers();
    };

    const handleAdd = () => {
        setIsEdit(false);
        setFormData({ id: null, nama: '', username: '', role: 'k' });
        setIsModalOpen(true);
    };

    const handleEdit = (user) => {
        setIsEdit(true);
        setFormData({ ...user });
        setIsModalOpen(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (isEdit) {
                const response = await api.put(`/admin/users/${formData.id}`, formData);
                if (response.data.status) toast.success(response.data.pesan);
            } else {
                const response = await api.post('/admin/users', formData);
                // Menampilkan toast success yang lebih lama agar admin terbaca password defaultnya
                if (response.data.status) toast.success(response.data.pesan, { autoClose: 5000 });
            }
            setIsModalOpen(false);
            fetchUsers();
        } catch (error) {
            toast.error(error.response?.data?.pesan || 'Terjadi kesalahan sistem.');
        }
    };

    const handleDelete = async (id, nama) => {
        if (window.confirm(`PERINGATAN: Apakah Anda yakin ingin menghapus akun "${nama}"?`)) {
            try {
                const response = await api.delete(`/admin/users/${id}`);
                if (response.data.status) {
                    toast.success(response.data.pesan);
                    fetchUsers();
                }
            } catch (error) {
                toast.error(error.response?.data?.pesan || 'Gagal menghapus pengguna.');
            }
        }
    };

    const handleResetPassword = async (id, nama) => {
        if (window.confirm(`Yakin ingin mereset password akun "${nama}" ke default ("password123")?`)) {
            try {
                const response = await api.post(`/admin/users/${id}/reset-password`);
                if (response.data.status) {
                    toast.success(response.data.pesan, { autoClose: 4000 });
                }
            } catch (error) {
                toast.error(error.response?.data?.pesan || 'Gagal mereset password.');
            }
        }
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            
            {/* Header Halaman (Konsisten dengan DataSantri.jsx) */}
            <div className="p-6 border-b border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                
                {/* Bagian Judul */}
                <div className="shrink-0">
                    <h2 className="text-xl font-bold text-slate-800">Manajemen Pengguna</h2>
                    <p className="text-sm text-slate-500">Kelola akun Admin dan Kasir Kantin</p>
                </div>

                {/* Bagian Aksi (Pencarian & Tombol) */}
                <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto flex-wrap justify-end">
                    
                    {/* Form Pencarian */}
                    <form onSubmit={handleSearch} className="flex gap-2 w-full sm:w-auto flex-1 sm:flex-none">
                        <input
                            type="text"
                            placeholder="Cari nama / username..."
                            className="w-full sm:w-56 lg:w-64 border border-slate-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                            value={keyword}
                            onChange={(e) => setKeyword(e.target.value)}
                        />
                        <button
                            type="submit"
                            className="flex items-center justify-center shrink-0 bg-slate-100 hover:bg-slate-200 text-slate-600 px-4 py-2 rounded-lg text-sm transition-colors"
                            title="Cari Data"
                        >
                            <FaSearch />
                        </button>
                    </form>

                    {/* Grup Tombol Aksi */}
                    <div className="flex gap-2 w-full sm:w-auto">
                        <button 
                            onClick={handleAdd}
                            className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shadow-sm"
                        >
                            <FaUserPlus /> Tambah Pengguna
                        </button>
                    </div>

                </div>
            </div>

            {/* Tabel Data */}
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-slate-600">
                    <thead className="text-xs text-slate-700 uppercase bg-white border-b border-slate-200">
                        <tr>
                            <th className="px-6 py-4">Nama Lengkap</th>
                            <th className="px-6 py-4">Username</th>
                            <th className="px-6 py-4">Hak Akses (Role)</th>
                            <th className="px-6 py-4 text-center">Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan="4"  className="px-6 py-8 text-center text-slate-500">Memuat data...</td></tr>
                        ) : users.length === 0 ? (
                            <tr><td colSpan="4" className="px-6 py-8 text-center text-slate-500">Belum ada data pengguna.</td></tr>
                        ) : users.map((user) => (
                            <tr key={user.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                                <td className="px-6 py-4 font-medium text-slate-800">{user.nama}</td>
                                <td className="px-6 py-4">{user.username}</td>
                                <td className="px-6 py-4">
                                    <span className={`flex items-center gap-1 w-max px-2.5 py-1 rounded-full text-xs font-bold ${user.role === 'admin' ? 'bg-indigo-100 text-indigo-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                        {user.role === 'm' ? <FaUserShield /> : <FaCashRegister />} {user.role.toUpperCase()}
                                    </span>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex justify-center gap-2">
                                        <button 
                                            onClick={() => handleResetPassword(user.id, user.nama)} 
                                            className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" 
                                            title="Reset Password ke Default"
                                        >
                                            <FaKey />
                                        </button>
                                        <button 
                                            onClick={() => handleEdit(user)} 
                                            className="p-2 text-amber-500 hover:bg-amber-50 rounded-lg transition-colors" 
                                            title="Edit Data"
                                        >
                                            <FaEdit />
                                        </button>
                                        <button 
                                            onClick={() => handleDelete(user.id, user.nama)} 
                                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors" 
                                            title="Hapus Data"
                                        >
                                            <FaTrash />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Modal Form Tambah/Edit */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl animate-fade-in-up">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="font-bold text-lg text-slate-800">{isEdit ? 'Edit Data Pengguna' : 'Tambah Pengguna Baru'}</h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-red-500 transition-colors">
                                <FaTimes size={20} />
                            </button>
                        </div>

                        {!isEdit && (
                            <div className="mb-4 p-3 bg-blue-50 text-blue-800 text-xs rounded-lg border border-blue-100 font-medium">
                                Info: Pengguna baru akan dibuatkan password otomatis <strong>"password123"</strong>. Pengguna dapat mengubahnya nanti.
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1">Nama Lengkap</label>
                                <input type="text" required value={formData.nama} onChange={(e) => setFormData({...formData, nama: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none" />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1">Username (Untuk Login)</label>
                                <input type="text" required value={formData.username} onChange={(e) => setFormData({...formData, username: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none" />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1">Role / Hak Akses</label>
                                <select value={formData.role} onChange={(e) => setFormData({...formData, role: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none bg-white">
                                    <option value="k">Kasir (Akses POS Saja)</option>
                                    <option value="m">Admin (Laporan & Pengaturan)</option>
                                </select>
                            </div>
                            
                            <div className="flex justify-end gap-2 pt-4">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm font-medium transition-colors">Batal</button>
                                <button type="submit" className="px-4 py-2 text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg text-sm font-bold transition-colors">Simpan Data</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}