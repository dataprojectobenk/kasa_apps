import { Navigate, Outlet } from 'react-router-dom';
import { toast } from 'react-toastify';
import { getToken, getUser } from '../utils/auth'; // Sesuaikan path jika berbeda

export default function ProtectedRoute({ allowedRoles }) {
    const token = getToken();
    const user = getUser();

    // 1. Cek Authentikasi: Jika tidak ada token atau data user, lempar ke Login
    if (!token || !user) {
        return <Navigate to="/login" replace />;
    }

    // 2. Cek Otorisasi (RBAC): Jika rute ini dibatasi untuk role tertentu
    if (allowedRoles && !allowedRoles.includes(user.role)) {
        // Tampilkan pesan penolakan
        toast.error('Akses ditolak. Halaman ini bukan untuk Anda.');
        
        // Arahkan user kembali ke "rumahnya" masing-masing
        return <Navigate to={user.role === 'k' ? '/pos' : '/dashboard'} replace />;
    }

    // 3. Lolos semua pengecekan, render halaman
    return <Outlet />;
}