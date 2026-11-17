// src/App.jsx (atau file Main Anda)
import { Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { getUser } from './utils/auth'; // Pastikan path sesuai

// Import Pages
import Login from './pages/Login';
import ProtectedRoute from './routes/ProtectedRoute';
import Layout from './components/Layout';

// Halaman
import DataSantri from './pages/DataSantri';
import DataProduk from './pages/DataProduk';
import PosKasir from './pages/PosKasir';
import PembelianList from './pages/PembelianList';
import DashboardAdmin from './pages/DashboardAdmin';
import DashboardKasir from './pages/DashboardKasir';
import DataTransaksi from './pages/DataTransaksi';
import StrukKasir from './pages/StrukKasir';
import LaporanTopUp from './pages/LaporanTopUp';
import LaporanKeuangan from './pages/LaporanKeurangan';
import ManajemenPengguna from './pages/ManajemenPengguna';
import CetakKartuSantri from './pages/CetakKartuSantri';
import PrintBarcode from './pages/PrintBarcode';
import FormGantiPassword from './pages/FormGantiPassword';
import LaporanNeracaBulanan from './pages/LaporanNeracaBulanan';
import BackupExport from './pages/BackupExport';
import TarikSaldo from './pages/TarikSaldo';
import StrukTarikSaldo from './pages/StrukTarikSaldo';
import PengaturanPin from './pages/PengaturanPin';
import ProfilSantri from './pages/ProfilSantri';
import LaporanProdukTerjual from './pages/LaporanProdukTerjual';

// Komponen Pembantu untuk Redirect Default Berdasarkan Role
const RootRedirect = () => {
  const user = getUser();
  if (user?.role === 'k') return <Navigate to="/kasir" replace />;
  if (user?.role === 'm') return <Navigate to="/dashboard" replace />;
  return <Navigate to="/login" replace />;
};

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
        <Route element={<ProtectedRoute allowedRoles={['m', 'k']} />}>
          <Route path="/print-struk/:id" element={<StrukKasir />} />
          <Route path="/print-struk-tarik-saldo/:id" element={<StrukTarikSaldo />} />
          <Route path="/print-barcode" element={<PrintBarcode />} />
        </Route>

        {/* === PROTECTED ROUTES & LAYOUT WRAPPER === */}
        {/* Semua halaman di dalam blok ini akan dibungkus oleh Layout (Sidebar + Topbar) */}
        <Route element={<ProtectedRoute allowedRoles={['m', 'k']} />}>
          <Route element={<Layout />}>

            {/* Default Route Redirect */}
            <Route path="/" element={<RootRedirect />} />

            {/* -------------------------------------------------------------
              Akses Bersama: Manager ('m') & Kasir ('k')
          ------------------------------------------------------------- */}
            <Route element={<ProtectedRoute allowedRoles={['m', 'k']} />}>
              <Route path="/kasir" element={<PosKasir />} />
              <Route path="/tarik-saldo" element={<TarikSaldo />} />
              <Route path="/laporan" element={<DataTransaksi />} />
              <Route path='/laporan-stok-terjual' element={<LaporanProdukTerjual />} />
              <Route path='/topup-laporan' element={<LaporanTopUp />} />
              <Route path='/keuangan-laporan' element={<LaporanNeracaBulanan />} />
              <Route path='/cetak-kartu' element={<CetakKartuSantri />} />
              <Route path='/ganti-password' element={<FormGantiPassword />} />
              <Route path='/santri/:id' element={<ProfilSantri />} />
            </Route>

            {/* -------------------------------------------------------------
              Akses EKSKLUSIF: Hanya Manager ('m')
          ------------------------------------------------------------- */}
            <Route element={<ProtectedRoute allowedRoles={['m']} />}>
              <Route
                path="/dashboard"
                element={
                  <DashboardAdmin />
                }
              />
              <Route path="/santri" element={<DataSantri />} />
              <Route path="/produk" element={<DataProduk />} />
              <Route path="/pembelian" element={<PembelianList />} />
              <Route path='/manajemen-user' element={<ManajemenPengguna />} />
              <Route path='/pengaturan-pin' element={<PengaturanPin />} />
              <Route path='/backup-export' element={<BackupExport />} />
              {/* Tambahkan rute khusus admin/manager lainnya di sini nanti */}
            </Route>
            <Route element={<ProtectedRoute allowedRoles={['k']} />}>
              <Route
                path="/dashboard-kasir"
                element={
                  <DashboardKasir />
                }
              />
            </Route>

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