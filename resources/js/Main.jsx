// src/App.jsx
import { Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Import Pages
import Login from './pages/Login';
import ProtectedRoute from './routes/ProtectedRoute';
import Layout from './components/Layout';

// TODO: Import halaman lain nanti setelah dibuat
// import Dashboard from './pages/Dashboard';
// import PosKasir from './pages/PosKasir';
import DataSantri from './pages/DataSantri';
import DataProduk from './pages/DataProduk';
import PosKasir from './pages/PosKasir';
import PembelianList from './pages/PembelianList';

export default function Main() {
  return (
    <>
      {/* Konfigurasi Global Toast Notifikasi */}
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        theme="colored"
      />

      <Routes>
        {/* === PUBLIC ROUTES === */}
        <Route path="/login" element={<Login />} />

        {/* === PROTECTED ROUTES === */}
        {/* Semua halaman di dalam blok ini wajib memiliki Token Auth */}
        {/* Protected Routes & Layout Wrapper */}
        <Route element={<ProtectedRoute />}>

          {/* Semua halaman di dalam blok ini akan dibungkus oleh Layout (Sidebar + Topbar) */}
          <Route element={<Layout />}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />

            <Route path="/dashboard" element={<div className="bg-white p-6 rounded-xl shadow-sm"><h1>Dashboard Admin</h1></div>} />
            <Route path="/kasir" element={<PosKasir />} />
            <Route path="/santri" element={<DataSantri />} />
            <Route path="/produk" element={<DataProduk />} />
            <Route path="/pembelian" element={<PembelianList />} />

            {/* Tambahkan rute lainnya di sini nanti */}
          </Route>

        </Route>
        {/* === 404 NOT FOUND === */}
        <Route
          path="*"
          element={
            <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-600">
              <div className="text-center">
                <h1 className="text-6xl font-bold mb-4">404</h1>
                <p>Halaman tidak ditemukan.</p>
              </div>
            </div>
          }
        />
      </Routes>
    </>
  );
}