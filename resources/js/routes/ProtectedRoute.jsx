import { Navigate, Outlet } from 'react-router-dom';
import { getToken, getUser } from '../utils/auth';
import { toast } from 'react-toastify';

export default function ProtectedRoute({ allowedRoles }) {
    const token = getToken();
    const user = getUser();
  
    // 1. Cek Autentikasi: Pastikan user punya token dan data user tersimpan
    if (!token || !user) {
        return <Navigate to="/login" replace />;
    }

    // 2. Cek Otorisasi (RBAC): Jika rute ini dibatasi, cek apakah role user ada di dalam daftar yang diizinkan
    if (allowedRoles && !allowedRoles.includes(user.role)) {
        
        // Tampilkan pesan error agar kasir tahu dia diblokir
        toast.error('Akses ditolak! Anda tidak memiliki izin untuk halaman ini.');
        
        // Lempar kembali ke halaman yang seharusnya sesuai role mereka
        return <Navigate to={user.role === 'k' ? '/kasir' : '/dashboard'} replace />;
    }

    // 3. Jika aman, render halamannya
    return <Outlet />;
}