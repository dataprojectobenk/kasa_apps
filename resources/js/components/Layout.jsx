import { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
    FaBars,
    FaHome,
    FaCashRegister,
    FaUsers,
    FaBox,
    FaBoxes,
    FaShoppingCart,
    FaChartBar,
    FaSignOutAlt,
    FaChartLine,
    FaDatabase,
    FaMoneyBillWave,
    FaKey
} from 'react-icons/fa';
import { clearAuth, getUser } from '../utils/auth';
import { FaBarcode, FaChartDiagram, FaGear, FaGears, FaUserGear } from 'react-icons/fa6';

export default function Layout() {
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const location = useLocation();
    const navigate = useNavigate();
    const user = getUser(); // Mengambil data user yang sedang login

    // Definisi Menu Navigasi Berdasarkan Kategori Peruntukan
    const menuGroups = [
        {
            groupTitle: 'Operasional',
            items: [
                { title: 'Dashboard', path: '/dashboard', icon: <FaHome />, role: ['m'] },
                { title: 'Dashboard', path: '/dashboard-kasir', icon: <FaHome />, role: ['k'] },
                { title: 'POS Kasir', path: '/kasir', icon: <FaCashRegister />, role: ['m', 'k'] },
                { title: 'Tarik Saldo', path: '/tarik-saldo', icon: <FaMoneyBillWave />, role: ['m', 'k'] },
            ]
        },
        {
            groupTitle: 'Master Data',
            items: [
                { title: 'Data Santri', path: '/santri', icon: <FaUsers />, role: ['m'] },
                { title: 'Data Produk', path: '/produk', icon: <FaBox />, role: ['m'] },
                { title: 'Pembelian (Restock)', path: '/pembelian', icon: <FaShoppingCart />, role: ['m'] },
                { title: 'Cetak Kartu', path: '/cetak-kartu', icon: <FaBarcode />, role: ['m'] },
            ]
        },
        {
            groupTitle: 'Laporan',
            items: [
                { title: 'Laporan Transaksi', path: '/laporan', icon: <FaChartBar />, role: ['m', 'k'] },
                { title: 'Stok Terjual', path: '/laporan-stok-terjual', icon: <FaBoxes />, role: ['m', 'k'] },
                { title: 'Laporan TopUp', path: '/topup-laporan', icon: <FaChartDiagram />, role: ['m', 'k'] },
                { title: 'Laporan Keuangan', path: '/keuangan-laporan', icon: <FaChartLine />, role: ['m', 'k'] },
            ]
        },
        {
            groupTitle: 'Pengaturan & Sistem',
            items: [
                { title: 'Manajemen Pengguna', path: '/manajemen-user', icon: <FaUserGear />, role: ['m'] },
                { title: 'Pengaturan PIN', path: '/pengaturan-pin', icon: <FaKey />, role: ['m'] },
                { title: 'Backup & Export', path: '/backup-export', icon: <FaDatabase />, role: ['m'] },
            ]
        }
    ];

    const handleLogout = () => {
        clearAuth();
        navigate('/login');
    };

    return (
        <div className="flex h-screen bg-slate-50 font-sans">

            {/* === SIDEBAR === */}
            <aside
                className={`${isSidebarOpen ? 'w-64' : 'w-20'
                    } bg-slate-900 text-white transition-all duration-300 flex flex-col shadow-xl`}
            >
                {/* Logo Area */}
                <div className="h-16 flex items-center justify-center border-b border-slate-700 px-4">
                    <FaCashRegister className="text-emerald-400 text-2xl shrink-0" />
                    <h1 className={`ml-3 font-bold text-lg whitespace-nowrap overflow-hidden transition-all duration-300 ${!isSidebarOpen && 'hidden'}`}>
                        POS Mafatih
                    </h1>
                </div>

                {/* Menu Links Berdasarkan Kategori */}
                <nav className="flex-1 overflow-y-auto py-3 space-y-3 sidebar-scrollbar">
                    {menuGroups.map((group, groupIdx) => {
                        const visibleItems = group.items.filter(item => item.role.includes(user?.role));
                        if (visibleItems.length === 0) return null;

                        return (
                            <div key={groupIdx} className={groupIdx > 0 ? 'pt-2.5 border-t border-slate-800' : ''}>
                                {/* Divider & Judul Kategori */}
                                {isSidebarOpen ? (
                                    <div className="px-4 pb-1.5 text-[10px] font-bold tracking-wider uppercase text-slate-400">
                                        {group.groupTitle}
                                    </div>
                                ) : (
                                    <div className="h-2" />
                                )}

                                <ul className="space-y-1 px-3">
                                    {visibleItems.map((menu, itemIdx) => {
                                        const isActive = location.pathname === menu.path;
                                        return (
                                            <li key={itemIdx}>
                                                <Link
                                                    to={menu.path}
                                                    title={!isSidebarOpen ? menu.title : undefined}
                                                    className={`flex items-center px-3 py-2.5 rounded-lg transition-colors duration-200 text-sm font-medium ${isActive
                                                        ? 'bg-emerald-600 text-white shadow-sm'
                                                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                                                        }`}
                                                >
                                                    <span className="text-xl shrink-0">{menu.icon}</span>
                                                    <span className={`ml-3 whitespace-nowrap transition-all duration-300 ${!isSidebarOpen && 'hidden'}`}>
                                                        {menu.title}
                                                    </span>
                                                </Link>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        );
                    })}
                </nav>

                {/* User Info Bottom */}
                <div className={`p-4 border-t border-slate-700 ${!isSidebarOpen && 'text-center'} flex items-center justify-between`}>
                    <div>
                        <p className={`text-sm text-slate-400 ${!isSidebarOpen && 'hidden'}`}>Login sebagai:</p>
                        <p className="font-semibold text-emerald-400 truncate">
                            {user?.nama || 'Admin'}
                        </p>
                    </div>
                    <Link to={'/ganti-password'} className={`${!isSidebarOpen && 'hidden'}`}><FaGear/></Link>
                </div>
            </aside>

            {/* === MAIN CONTENT AREA === */}
            <div className="flex-1 flex flex-col overflow-hidden">

                {/* === TOPBAR === */}
                <header className="h-16 bg-white shadow-sm flex items-center justify-between px-6 z-10">
                    <button
                        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                        className="text-slate-500 hover:text-emerald-600 focus:outline-none transition-colors p-2"
                    >
                        <FaBars className="text-xl" />
                    </button>

                    <div className="flex items-center gap-4">
                        <span className="text-sm font-medium text-slate-600">
                            {new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                        </span>
                        <button
                            onClick={handleLogout}
                            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition-colors"
                        >
                            <FaSignOutAlt />
                            <span className="hidden sm:inline">Keluar</span>
                        </button>
                    </div>
                </header>

                {/* === DYNAMIC PAGE CONTENT === */}
                <main className="flex-1 overflow-x-hidden overflow-y-auto bg-slate-50 p-3.5 sm:p-5 lg:p-6 content-scrollbar">
                    {/* Outlet merender komponen halaman sesuai route yang aktif */}
                    <Outlet />
                </main>
            </div>

        </div>
    );
}