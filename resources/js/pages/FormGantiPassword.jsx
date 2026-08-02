import { useState } from 'react';
import { toast } from 'react-toastify';
import { FaLock, FaEye, FaEyeSlash } from 'react-icons/fa';
import api from '../services/api';

export default function FormGantiPassword() {
    const [formData, setFormData] = useState({
        password_lama: '',
        password_baru: '',
        password_baru_confirmation: ''
    });

    const [loading, setLoading] = useState(false);
    
    // State untuk toggle visibilitas password
    const [showOldPassword, setShowOldPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        // Validasi frontend dasar
        if (formData.password_baru !== formData.password_baru_confirmation) {
            return toast.warning('Konfirmasi password baru tidak cocok!');
        }
        if (formData.password_baru.length < 6) {
            return toast.warning('Password baru minimal 6 karakter!');
        }

        setLoading(true);
        try {
            const response = await api.post('/user/change-password', formData);
            
            if (response.data.status) {
                toast.success(response.data.pesan);
                // Reset form setelah sukses
                setFormData({
                    password_lama: '',
                    password_baru: '',
                    password_baru_confirmation: ''
                });
            }
        } catch (error) {
            // Menangkap error dari validasi Laravel atau error server
            const errorMsg = error.response?.data?.pesan || error.response?.data?.message || 'Gagal mengubah password.';
            toast.error(errorMsg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 max-w-xl mx-auto">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-200">
                <div className="p-3 bg-emerald-100 text-emerald-600 rounded-full">
                    <FaLock size={20} />
                </div>
                <div>
                    <h2 className="text-xl font-bold text-slate-800">Ganti Password</h2>
                    <p className="text-sm text-slate-500">Amankan akun Anda dengan password yang kuat</p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
                {/* Input Password Lama */}
                <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Password Saat Ini</label>
                    <div className="relative">
                        <input 
                            type={showOldPassword ? "text" : "password"}
                            name="password_lama"
                            required 
                            value={formData.password_lama} 
                            onChange={handleChange} 
                            className="w-full pl-3 pr-10 py-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none text-sm" 
                            placeholder="Masukkan password lama Anda"
                        />
                        <button 
                            type="button"
                            onClick={() => setShowOldPassword(!showOldPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                            {showOldPassword ? <FaEyeSlash /> : <FaEye />}
                        </button>
                    </div>
                </div>

                {/* Input Password Baru */}
                <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Password Baru</label>
                    <div className="relative">
                        <input 
                            type={showNewPassword ? "text" : "password"}
                            name="password_baru"
                            required 
                            minLength="6"
                            value={formData.password_baru} 
                            onChange={handleChange} 
                            className="w-full pl-3 pr-10 py-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none text-sm" 
                            placeholder="Minimal 6 karakter"
                        />
                        <button 
                            type="button"
                            onClick={() => setShowNewPassword(!showNewPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                            {showNewPassword ? <FaEyeSlash /> : <FaEye />}
                        </button>
                    </div>
                </div>

                {/* Input Konfirmasi Password Baru */}
                <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Konfirmasi Password Baru</label>
                    <div className="relative">
                        <input 
                            type={showConfirmPassword ? "text" : "password"}
                            name="password_baru_confirmation"
                            required 
                            minLength="6"
                            value={formData.password_baru_confirmation} 
                            onChange={handleChange} 
                            className="w-full pl-3 pr-10 py-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none text-sm" 
                            placeholder="Ulangi password baru"
                        />
                        <button 
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                            {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                        </button>
                    </div>
                </div>

                <div className="pt-4 border-t border-slate-100">
                    <button 
                        type="submit" 
                        disabled={loading || !formData.password_lama || !formData.password_baru || !formData.password_baru_confirmation}
                        className="w-full py-2.5 text-white bg-slate-800 hover:bg-slate-900 rounded-lg text-sm font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-2"
                    >
                        {loading ? 'Memproses...' : 'Simpan Password Baru'}
                    </button>
                </div>
            </form>
        </div>
    );
}