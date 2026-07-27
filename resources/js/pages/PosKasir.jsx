import { useState, useRef, useEffect } from 'react';
import { FaUserGraduate, FaBarcode, FaShoppingCart, FaTrash, FaCheckCircle, FaTimesCircle } from 'react-icons/fa';
import { toast } from 'react-toastify';
import api from '../services/api';
import { formatRupiah } from '../utils/format';

export default function PosKasir() {

    
    // State Kasir
    const [santri, setSantri] = useState(null);
    const [cart, setCart] = useState([]);
    const [loading, setLoading] = useState(false);

    // Input States
    const [inputSantri, setInputSantri] = useState('');
    const [inputProduk, setInputProduk] = useState('');

    // Refs untuk UX Auto-Focus
    const inputProdukRef = useRef(null);
    const inputSantriRef = useRef(null);

    // Kalkulasi Total
    const totalBelanja = cart.reduce((total, item) => total + (item.harga_jual * item.jumlah), 0);

    // Fokuskan ke input barang secara default saat halaman dimuat
    useEffect(() => {
        inputProdukRef.current?.focus();
    }, []);

    // --- LOGIKA SCAN SANTRI ---
    const handleScanSantri = async (e) => {
        if (e.key === 'Enter' && inputSantri.trim() !== '') {
            try {
                const response = await api.get(`/admin/santri/search?q=${inputSantri}`);
                if (response.data.status && response.data.tipe_hasil === 'exact') {
                    setSantri(response.data.data);
                    toast.success(`Santri terpilih: ${response.data.data.nama}`);
                    setInputSantri('');
                    inputProdukRef.current?.focus(); // Pindah fokus otomatis ke scan barang
                } else {
                    toast.warning('Gunakan NIS atau RFID yang spesifik.');
                }
            } catch (error) {
                toast.error(error.response?.data?.pesan || 'Santri tidak ditemukan.');
            }
        }
    };

    // --- LOGIKA SCAN BARANG ---
    const handleScanProduk = async (e) => {
        if (e.key === 'Enter' && inputProduk.trim() !== '') {
            try {
                const response = await api.get(`/admin/produk/search?q=${inputProduk}`);
                if (response.data.status && response.data.tipe_hasil === 'exact') {
                    const produkInfo = response.data.data[0];
                    addToCart(produkInfo);
                    setInputProduk('');
                } else {
                    toast.info('Barang tidak ditemukan atau butuh pencarian spesifik.');
                }
            } catch (error) {
                toast.error(error.response?.data?.pesan || 'Produk tidak terdaftar.');
            }
        }
    };

    // --- LOGIKA KERANJANG (CART) ---
    const addToCart = (produk) => {
        setCart((prevCart) => {
            const existItem = prevCart.find((item) => item.kode === produk.kode);

            if (existItem) {
                // Cek limit stok
                if (existItem.jumlah + 1 > produk.stok) {
                    toast.warning(`Stok ${produk.deskripsi} tidak mencukupi (Sisa: ${produk.stok})`);
                    return prevCart;
                }
                return prevCart.map((item) =>
                    item.kode === produk.kode ? { ...item, jumlah: item.jumlah + 1 } : item
                );
            } else {
                if (produk.stok < 1) {
                    toast.error('Stok produk habis!');
                    return prevCart;
                }
                return [...prevCart, { ...produk, jumlah: 1 }];
            }
        });
    };

    const ubahJumlah = (kode, value) => {
        const jml = parseInt(value) || 1;
        setCart(cart.map(item => item.kode === kode ? { ...item, jumlah: jml } : item));
    };

    const hapusDariCart = (kode) => {
        setCart(cart.filter((item) => item.kode !== kode));
    };

    // --- LOGIKA CHECKOUT (BAYAR) ---
    const handleCheckout = async () => {
        if (!santri) return toast.warning('Silakan scan kartu Santri terlebih dahulu!');
        if (cart.length === 0) return toast.warning('Keranjang masih kosong!');
        if (totalBelanja > santri.saldo) return toast.error('Saldo santri tidak mencukupi!');
        if (totalBelanja > santri.limit_trx) return toast.error('Total melebihi sisa limit harian santri!');

        setLoading(true);

        try {
            // Susun Payload sesuai kesepakatan API
            const payload = {
                nis: santri.nis,
                items: cart.map(item => ({
                    kode: item.kode,
                    jumlah: item.jumlah
                }))
            };

            const response = await api.post('/admin/transaksi', payload);

            if (response.data.status) {
                toast.success(
                    <div className="text-center">
                        <h3 className="font-bold text-lg">Pembayaran Sukses! 🎉</h3>
                        <p className="text-sm">Sisa Saldo: {formatRupiah(response.data.data.sisa_saldo)}</p>
                    </div>,
                    { position: 'top-center', autoClose: 4000 }
                );

                // Reset State untuk antrean berikutnya
                setCart([]);
                setSantri(null);
                setInputProduk('');
                inputSantriRef.current?.focus(); // Fokus ke scan santri baru
            }
        } catch (error) {
            toast.error(error.response?.data?.pesan || 'Gagal memproses transaksi.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-8rem)]">

            {/* =========================================
          KOLOM KIRI: KERANJANG & SCAN BARANG
      ========================================= */}
            <div className="flex-1 flex flex-col bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                {/* Header & Input Barang */}
                <div className="p-4 border-b border-slate-200 bg-slate-50 flex gap-4 items-center">
                    <div className="flex-1 relative">
                        <FaBarcode className="absolute top-1/2 -translate-y-1/2 left-4 text-slate-400 text-lg" />
                        <input
                            ref={inputProdukRef}
                            type="text"
                            value={inputProduk}
                            onChange={(e) => setInputProduk(e.target.value)}
                            onKeyDown={handleScanProduk}
                            placeholder="Scan Barcode Barang [Enter]"
                            className="w-full pl-12 pr-4 py-3 bg-white border border-slate-300 rounded-lg text-lg focus:ring-2 focus:ring-emerald-500 font-medium"
                        />
                    </div>
                    <button
                        onClick={() => setCart([])}
                        className="px-4 py-3 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg font-medium transition-colors"
                    >
                        Kosongkan
                    </button>
                </div>

                {/* Tabel Keranjang */}
                <div className="flex-1 overflow-auto">
                    <table className="w-full text-left text-sm text-slate-600">
                        <thead className="sticky top-0 bg-slate-100 text-xs uppercase font-semibold text-slate-700 shadow-sm z-10">
                            <tr>
                                <th className="px-4 py-3">Produk</th>
                                <th className="px-4 py-3 text-right">Harga</th>
                                <th className="px-4 py-3 text-center w-24">Qty</th>
                                <th className="px-4 py-3 text-right">Subtotal</th>
                                <th className="px-4 py-3 text-center"></th>
                            </tr>
                        </thead>
                        <tbody>
                            {cart.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="text-center py-20 text-slate-400">
                                        <FaShoppingCart className="text-4xl mx-auto mb-3 opacity-20" />
                                        Keranjang belanja masih kosong
                                    </td>
                                </tr>
                            ) : (
                                cart.map((item, index) => (
                                    <tr key={index} className="border-b border-slate-100 hover:bg-slate-50">
                                        <td className="px-4 py-3">
                                            <div className="font-bold text-slate-800">{item.deskripsi}</div>
                                            <div className="text-xs text-slate-400 font-mono">{item.kode}</div>
                                        </td>
                                        <td className="px-4 py-3 text-right font-medium">{formatRupiah(item.harga_jual)}</td>
                                        <td className="px-4 py-3 text-center">
                                            <input
                                                type="number"
                                                min="1"
                                                max={item.stok}
                                                value={item.jumlah}
                                                onChange={(e) => ubahJumlah(item.kode, e.target.value)}
                                                className="w-16 px-2 py-1 text-center border border-slate-300 rounded focus:outline-none focus:border-emerald-500"
                                            />
                                        </td>
                                        <td className="px-4 py-3 text-right font-bold text-slate-800">
                                            {formatRupiah(item.harga_jual * item.jumlah)}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <button onClick={() => hapusDariCart(item.kode)} className="text-red-500 hover:text-red-700 p-2">
                                                <FaTrash />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* =========================================
          KOLOM KANAN: PROFIL SANTRI & CHECKOUT
      ========================================= */}
            <div className="w-full lg:w-96 flex flex-col gap-4">

                {/* Card Identifikasi Santri */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
                    <div className="relative mb-4">
                        <FaUserGraduate className="absolute top-1/2 -translate-y-1/2 left-4 text-slate-400 text-lg" />
                        <input
                            ref={inputSantriRef}
                            type="text"
                            value={inputSantri}
                            onChange={(e) => setInputSantri(e.target.value)}
                            onKeyDown={handleScanSantri}
                            placeholder="Tap RFID / NIS Santri [Enter]"
                            className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 font-medium"
                        />
                    </div>

                    {santri ? (
                        <div className="bg-emerald-50 border border-emerald-100 rounded-lg p-4 animate-fade-in-up">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="h-10 w-10 bg-emerald-200 text-emerald-700 rounded-full flex items-center justify-center font-bold text-lg">
                                    {santri.nama.charAt(0)}
                                </div>
                                <div>
                                    <h4 className="font-bold text-slate-800 leading-tight">{santri.nama}</h4>
                                    <p className="text-xs text-emerald-600 font-semibold">{santri.nis}</p>
                                </div>
                            </div>
                            <div className="space-y-2 text-sm pt-2 border-t border-emerald-200">
                                <div className="flex justify-between">
                                    <span className="text-slate-600">Saldo Tersedia</span>
                                    <span className="font-bold text-slate-800">{formatRupiah(santri.saldo)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-600">Sisa Limit Harian</span>
                                    {/* Logic sederhana sisa limit (perlu disesuaikan jika limit sudah terpotong transaksi lain hari ini) */}
                                    <span className="font-bold text-slate-800">{formatRupiah(santri.limit_trx)}</span>
                                </div>
                            </div>
                            <button
                                onClick={() => setSantri(null)}
                                className="w-full mt-3 py-1.5 text-xs font-semibold text-red-500 hover:bg-red-50 rounded border border-red-100 transition-colors"
                            >
                                Ganti Santri
                            </button>
                        </div>
                    ) : (
                        <div className="text-center py-6 border-2 border-dashed border-slate-200 rounded-lg bg-slate-50">
                            <p className="text-sm text-slate-400">Menunggu identifikasi santri...</p>
                        </div>
                    )}
                </div>

                {/* Card Ringkasan Pembayaran */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 flex-1 flex flex-col justify-end">
                    <h3 className="text-slate-500 font-semibold mb-2">Total Tagihan</h3>
                    <div className="text-4xl font-black text-emerald-600 mb-6 tracking-tight">
                        {formatRupiah(totalBelanja)}
                    </div>

                    <ul className="text-sm space-y-2 mb-6">
                        <li className="flex justify-between items-center">
                            <span className="flex items-center gap-2 text-slate-600">
                                {santri ? <FaCheckCircle className="text-emerald-500" /> : <FaTimesCircle className="text-red-400" />}
                                Status Santri
                            </span>
                            <span className="font-medium">{santri ? 'Terhubung' : 'Kosong'}</span>
                        </li>
                        <li className="flex justify-between items-center">
                            <span className="flex items-center gap-2 text-slate-600">
                                {cart.length > 0 ? <FaCheckCircle className="text-emerald-500" /> : <FaTimesCircle className="text-red-400" />}
                                Status Keranjang
                            </span>
                            <span className="font-medium">{cart.length} Item</span>
                        </li>
                    </ul>

                    <button
                        onClick={handleCheckout}
                        disabled={loading || cart.length === 0 || !santri}
                        className="w-full py-4 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-lg font-bold rounded-xl transition-all shadow-lg hover:shadow-xl disabled:shadow-none"
                    >
                        {loading ? 'MEMPROSES...' : 'BAYAR SEKARANG'}
                    </button>
                </div>

            </div>
        </div>
    );
}