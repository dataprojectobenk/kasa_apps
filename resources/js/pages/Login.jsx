import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FaUser, FaLock, FaStore } from 'react-icons/fa';
import api from '../services/api';
import { setAuth, getUser } from '../utils/auth';

export default function Login() {
    const [formData, setFormData] = useState({ username: '', password: '' });
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    // Cek apakah user diarahkan ke login karena sesi berakhir / token invalid
    useEffect(() => {
        const authMsg = sessionStorage.getItem('auth_message');
        if (authMsg) {
            toast.warning(authMsg, { autoClose: 4000 });
            sessionStorage.removeItem('auth_message');
        }
    }, []);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const response = await api.post('/admin/login', formData);
            const { status, message, data } = response.data;

            if (status === 'true' || status === true) {
                setAuth(data.token, data.user);
                toast.success( message || 'Login Berhasil!');

                // Redirect berdasarkan kebutuhan dashboard
                navigate(`${getUser().role =='m'?'/dashboard':'/dashboard-kasir'}`);
            } else {
                toast.error( message || 'Login gagal, periksa kembali akun Anda.');
            }
        } catch (error) {
            console.log(error);
            
            const errorMsg = error.response?.data?.message || 'Terjadi kesalahan pada server.';
            toast.error(errorMsg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8">
                {/* Header Header Pesantren */}
                <div className="text-center mb-8">
                    <div className="inline-flex p-3 bg-emerald-100 text-emerald-600 rounded-full mb-3">
                        <FaStore className="text-3xl" />
                    </div>
                    <h2 className="text-2xl font-bold text-slate-800">POS Mafatih Purwakarta</h2>
                    <p className="text-sm text-slate-500 mt-1">Masuk untuk mengelola kasir & santri</p>
                </div>

                {/* Form Login */}
                <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
                        <div className="relative">
                            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                                <FaUser />
                            </span>
                            <input
                                type="text"
                                name="username"
                                value={formData.username}
                                onChange={handleChange}
                                required
                                className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition"
                                placeholder="Masukkan username"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                        <div className="relative">
                            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                                <FaLock />
                            </span>
                            <input
                                type="password"
                                name="password"
                                value={formData.password}
                                onChange={handleChange}
                                required
                                className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition"
                                placeholder="Masukkan password"
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 rounded-lg transition duration-200 disabled:opacity-50"
                    >
                        {loading ? 'Proses Masuk...' : 'Masuk Sistem'}
                    </button>
                </form>
            </div>
        </div>
    );
}