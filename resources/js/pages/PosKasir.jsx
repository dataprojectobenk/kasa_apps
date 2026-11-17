import { useState, useRef, useEffect } from 'react';
import { 
    FaUserGraduate, FaBarcode, FaShoppingCart, FaTrash, 
    FaCheckCircle, FaTimesCircle, FaExclamationTriangle, 
    FaPrint, FaArrowRight, FaSpinner 
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import api from '../services/api';
import { formatRupiah } from '../utils/format';

export default function PosKasir() {

    // State untuk Modal Pencarian Produk (Tipe List)
    const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
    const [searchResults, setSearchResults] = useState([]);

    // State Modal Status Transaksi (Anti-Gagal & Anti-Keliru Kasir)
    const [trxErrorModal, setTrxErrorModal] = useState({ isOpen: false, message: '', details: '' });
    const [trxSuccessModal, setTrxSuccessModal] = useState({ isOpen: false, transaksiId: null, sisaSaldo: 0, total: 0 });

    // State Kasir
    const [santri, setSantri] = useState(null);
    const [cart, setCart] = useState([]);
    const [loading, setLoading] = useState(false);

    // Input States
    const [inputSantri, setInputSantri] = useState('');
    const [inputProduk, setInputProduk] = useState('');

    // --- STATE TAMBAHAN UNTUK TRANSAKSI INSIDENTAL ---
    const [isInsidental, setIsInsidental] = useState(false);
    const [nominalInsidental, setNominalInsidental] = useState(''); // State Baru untuk Nominal Bebas
    const [keteranganInsidental, setKeteranganInsidental] = useState('');
    const [pinOtorisasi, setPinOtorisasi] = useState('');

    // Refs untuk UX Auto-Focus
    const inputProdukRef = useRef(null);
    const inputSantriRef = useRef(null);

    // --- KALKULASI TOTAL (DINAMIS) ---
    const cartTotal = cart.reduce((total, item) => total + (item.harga_jual * item.jumlah), 0);
    const tagihanInsidental = isInsidental ? (parseInt(nominalInsidental) || 0) : 0;
    const totalBelanja = cartTotal + tagihanInsidental;

    // Belanja yang terkena limit harian (produk bebas_limit tidak memotong limit jajan harian)
    const belanjaKenaLimit = cart
        .filter(item => !item.bebas_limit)
        .reduce((total, item) => total + (item.harga_jual * item.jumlah), 0) + tagihanInsidental;

    // Sisa Kuota Limit Real-Time
    const sisaLimitSaatIni = santri 
        ? (santri.sisa_limit_hari_ini !== undefined ? santri.sisa_limit_hari_ini : Math.max(0, (santri.limit_trx ?? 20000) - (santri.belanja_hari_ini || 0)))
        : 0;
    const isOverLimit = santri ? belanjaKenaLimit > sisaLimitSaatIni : false;
    const isKurangSaldo = santri ? totalBelanja > santri.saldo : false;

    useEffect(() => {
        inputProdukRef.current?.focus();
    }, []);

    // // --- AUTO-DETECT SCANNER SANTRI (DEBOUNCE 300ms) ---
    // useEffect(() => {
    //     // Jika input kosong, abaikan
    //     if (inputSantri.trim() === '') return;

    //     // Set timer 300ms. Scanner menembak karakter dalam waktu < 20ms.
    //     // Jika selama 300ms tidak ada ketikan baru, eksekusi pencarian.
    //     const delayDebounceFn = setTimeout(() => {
    //         handleScanSantri(inputSantri);
    //     }, 300);

    //     // Bersihkan timer jika ada karakter baru yang masuk sebelum 300ms
    //     return () => clearTimeout(delayDebounceFn);
    //     // eslint-disable-next-line react-hooks/exhaustive-deps
    // }, [inputSantri]);

    // --- LOGIKA SCAN SANTRI ---
    const handleScanSantri = async (e) => {
        if (e.key === 'Enter' && inputSantri.trim() !== '') {
            try {
                const response = await api.get(`/admin/santri/search?q=${inputSantri}`);
                if (response.data.status && response.data.tipe_hasil === 'exact') {
                    setSantri(response.data.data);
                    toast.success(`Santri terpilih: ${response.data.data.nama}`);
                    setInputSantri('');
                    inputProdukRef.current?.focus();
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

                if (response.data.status) {
                    if (response.data.tipe_hasil === 'exact') {
                        addToCart(response.data.data[0]);
                        setInputProduk('');
                    } else if (response.data.tipe_hasil === 'list') {
                        setSearchResults(response.data.data);
                        setIsSearchModalOpen(true);
                    }
                }
            } catch (error) {
                toast.error(error.response?.data?.pesan || 'Produk tidak ditemukan.');
            }
        }
    };

    // --- LOGIKA PILIH DARI MODAL LIST ---
    const handlePilihDariList = (produk) => {
        addToCart(produk);
        setIsSearchModalOpen(false);
        setInputProduk('');

        setTimeout(() => {
            inputProdukRef.current?.focus();
        }, 100);
    };

    // --- LOGIKA KERANJANG (CART) ---
    const addToCart = (produk) => {
        setCart((prevCart) => {
            const existItem = prevCart.find((item) => item.kode === produk.kode);

            if (existItem) {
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

        if (totalBelanja <= 0) return toast.warning('Keranjang belanja masih kosong!');

        if (isKurangSaldo) {
            return toast.error(`Saldo santri tidak mencukupi! Saldo saat ini: ${formatRupiah(santri.saldo)}`);
        }

        if (isOverLimit && !pinOtorisasi.trim()) {
            return toast.error(`Total belanja melebihi sisa limit harian santri! Masukkan PIN Otorisasi Pengurus.`);
        }

        if (isInsidental) {
            if (tagihanInsidental <= 0) return toast.warning('Nominal belanja manual wajib diisi!');
            if (!keteranganInsidental.trim()) return toast.warning('Nama/keterangan barang manual wajib diisi!');
        }

        setLoading(true);

        const idempotencyKey = `${santri.nis}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

        try {
            const payload = {
                nis: santri.nis,
                idempotency_key: idempotencyKey,
                items: cart.length > 0 ? cart.map(item => ({
                    kode: item.kode,
                    jumlah: item.jumlah
                })) : [],
                is_insidental: isInsidental || isOverLimit,
                nominal_insidental: isInsidental ? tagihanInsidental : null, 
                keterangan_insidental: isInsidental ? keteranganInsidental : (isOverLimit ? 'Disetujui Melebihi Limit (PIN)' : null),
                pin_otorisasi: isOverLimit ? pinOtorisasi : null,
            };

            const response = await api.post('/admin/transaksi', payload);

            if (response.data.status) {
                const transaksiId = response.data.data.transaksi.id;
                const sisaSaldo = response.data.data.sisa_saldo;

                // Tampilkan Modal Sukses (Jelas dan bisa langsung cetak / lanjut)
                setTrxSuccessModal({
                    isOpen: true,
                    transaksiId: transaksiId,
                    sisaSaldo: sisaSaldo,
                    total: totalBelanja,
                });

                // Reset Semua State untuk antrean berikutnya
                setCart([]);
                setSantri(null);
                setInputProduk('');
                setIsInsidental(false);
                setNominalInsidental('');
                setKeteranganInsidental('');
                setPinOtorisasi('');
            }
        } catch (error) {
            const errorMsg = error.response?.data?.pesan 
                || (error.code === 'ECONNABORTED' ? 'Koneksi ke server timeout / terputus.' : null)
                || error.message 
                || 'Gagal memproses transaksi.';

            // BUKA MODAL PERINGATAN GAGAL MENCILOK (Kasir TIDAK BISA SALAH LIHAT)
            setTrxErrorModal({
                isOpen: true,
                message: errorMsg,
                details: 'Transaksi DIBATALKAN oleh sistem. Saldo santri TIDAK berkurang. JANGAN serahkan barang belanjaan kepada santri sebelum transaksi berhasil diulang.'
            });
            toast.error(errorMsg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-8rem)]">

            {/* MODAL PERINGATAN KRITIS: TRANSAKSI GAGAL (KASIR TIDAK BISA SALAH LIHAT) */}
            {trxErrorModal.isOpen && (
                <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border-4 border-red-500 animate-bounce-short">
                        <div className="bg-red-600 text-white p-6 text-center">
                            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-3">
                                <FaExclamationTriangle className="text-4xl text-white animate-pulse" />
                            </div>
                            <h2 className="text-2xl font-black tracking-wide uppercase">TRANSAKSI GAGAL!</h2>
                            <p className="text-red-100 font-bold text-sm mt-1">SALDO SANTRI BELUM TERPOTONG</p>
                        </div>

                        <div className="p-6 space-y-4">
                            <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-900">
                                <p className="font-bold text-xs text-red-700 uppercase tracking-wider mb-1">Penyebab Kegagalan:</p>
                                <p className="font-bold text-base text-red-900">{trxErrorModal.message}</p>
                            </div>

                            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-amber-900 text-sm">
                                <p className="font-bold flex items-center gap-1.5 text-amber-800 text-xs uppercase tracking-wider">
                                    ⚠️ INSTRUKSI KASIR:
                                </p>
                                <p className="mt-1 font-semibold text-slate-800">
                                    {trxErrorModal.details}
                                </p>
                            </div>

                            <button
                                onClick={() => {
                                    setTrxErrorModal({ isOpen: false, message: '', details: '' });
                                    inputSantriRef.current?.focus();
                                }}
                                className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-black text-base transition-colors shadow-lg"
                            >
                                SAYA MENGERTI, TUTUP & COBA LAGI
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL KONFIRMASI: TRANSAKSI SUKSES */}
            {trxSuccessModal.isOpen && (
                <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border-2 border-emerald-500">
                        <div className="bg-emerald-600 text-white p-6 text-center">
                            <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-2">
                                <FaCheckCircle className="text-3xl text-white" />
                            </div>
                            <h2 className="text-2xl font-black tracking-wide">PEMBAYARAN SUKSES!</h2>
                            <p className="text-emerald-100 text-xs mt-0.5">Saldo terpotong dan tercatat di database</p>
                        </div>

                        <div className="p-6 space-y-4">
                            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-slate-500">Total Belanja:</span>
                                    <span className="font-bold text-slate-800">{formatRupiah(trxSuccessModal.total)}</span>
                                </div>
                                <div className="flex justify-between items-center text-sm border-t border-slate-200 pt-2">
                                    <span className="text-slate-500 font-semibold">Sisa Saldo Santri:</span>
                                    <span className="font-black text-emerald-600 text-lg">{formatRupiah(trxSuccessModal.sisaSaldo)}</span>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3 pt-2">
                                <button
                                    onClick={() => {
                                        window.open(`/print-struk/${trxSuccessModal.transaksiId}`, '_blank');
                                    }}
                                    className="flex items-center justify-center gap-2 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold text-sm transition-colors border border-slate-300"
                                >
                                    <FaPrint /> Cetak Struk
                                </button>
                                <button
                                    onClick={() => {
                                        setTrxSuccessModal({ isOpen: false, transaksiId: null, sisaSaldo: 0, total: 0 });
                                        inputSantriRef.current?.focus();
                                    }}
                                    className="flex items-center justify-center gap-2 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm transition-colors shadow-md"
                                >
                                    Lanjut Antrean <FaArrowRight />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL PENCARIAN PRODUK */}
            {isSearchModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 transition-opacity">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl mx-4 overflow-hidden animate-fade-in-up">
                        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200 bg-slate-50">
                            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                                Pilih Produk untuk "{inputProduk}"
                            </h3>
                            <button
                                onClick={() => {
                                    setIsSearchModalOpen(false);
                                    inputProdukRef.current?.focus();
                                }}
                                className="text-slate-400 hover:text-red-500 transition-colors p-1"
                            >
                                <FaTimesCircle className="text-2xl" />
                            </button>
                        </div>

                        <div className="max-h-96 overflow-y-auto p-4">
                            <table className="w-full text-sm text-left text-slate-600">
                                <thead className="text-xs uppercase bg-slate-100 text-slate-700 sticky top-0 shadow-sm">
                                    <tr>
                                        <th className="px-4 py-3">Kode</th>
                                        <th className="px-4 py-3">Nama Produk</th>
                                        <th className="px-4 py-3 text-right">Harga Jual</th>
                                        <th className="px-4 py-3 text-center">Stok</th>
                                        <th className="px-4 py-3 text-center">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {searchResults.map((item) => (
                                        <tr key={item.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                                            <td className="px-4 py-3 font-mono text-xs">
                                                <div className="font-semibold text-slate-800">{item.kode}</div>
                                                {item.barcode && (
                                                    <div className="text-[10px] text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100 w-fit mt-0.5">
                                                        {item.barcode}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 font-medium">{item.deskripsi}</td>
                                            <td className="px-4 py-3 text-right text-emerald-600 font-semibold">
                                                {formatRupiah(item.harga_jual)}
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <span className={`px-2 py-1 rounded text-xs font-bold ${item.stok > 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                                                    }`}>
                                                    {item.stok}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <button
                                                    onClick={() => handlePilihDariList(item)}
                                                    disabled={item.stok < 1}
                                                    className="px-3 py-1.5 bg-emerald-600 text-white rounded text-xs font-medium hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                                >
                                                    {item.stok < 1 ? 'Habis' : 'Pilih'}
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* KOLOM KIRI: KERANJANG & SCAN BARANG */}
            <div className="flex-1 flex flex-col bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-4 border-b border-slate-200 bg-slate-50 flex gap-4 items-center">
                    <div className="flex-1 relative">
                        <FaBarcode className="absolute top-1/2 -translate-y-1/2 left-4 text-slate-400 text-lg" />
                        <input
                            ref={inputProdukRef}
                            type="text"
                            value={inputProduk}
                            onChange={(e) => setInputProduk(e.target.value)}
                            onKeyDown={handleScanProduk}
                            placeholder="Scan Barcode Pabrik / Kode Barang [Enter]"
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
                                            <div className="font-bold text-slate-800 flex items-center gap-1.5 flex-wrap">
                                                <span>{item.deskripsi}</span>
                                                {item.bebas_limit ? (
                                                    <span className="text-[10px] bg-purple-100 text-purple-700 border border-purple-200 px-1.5 py-0.5 rounded font-semibold">
                                                        Bebas Limit
                                                    </span>
                                                ) : null}
                                            </div>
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

            {/* KOLOM KANAN: PROFIL SANTRI & CHECKOUT */}
            <div className="w-full lg:w-96 flex flex-col gap-4 overflow-y-auto pr-1">

                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 shrink-0">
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
                            <div className="space-y-1.5 text-xs pt-2 border-t border-emerald-200">
                                <div className="flex justify-between items-center">
                                    <span className="text-slate-600">Saldo Tersedia:</span>
                                    <span className={`font-bold ${santri.saldo < 0 ? 'text-red-600' : 'text-slate-800'}`}>
                                        {santri.saldo < 0 ? `-${formatRupiah(Math.abs(santri.saldo))} (Hutang)` : formatRupiah(santri.saldo)}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-slate-600">Limit Harian:</span>
                                    <span className="font-semibold text-slate-800">{formatRupiah(santri.limit_trx)}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-slate-600">Belanja Hari Ini:</span>
                                    <span className="font-semibold text-slate-700">{formatRupiah(santri.belanja_hari_ini || 0)}</span>
                                </div>
                                <div className="flex justify-between items-center pt-1 border-t border-emerald-200 font-bold">
                                    <span className="text-slate-700">Sisa Kuota Belanja:</span>
                                    <span className={`px-2 py-0.5 rounded text-xs ${
                                        sisaLimitSaatIni <= 0 
                                            ? 'bg-red-100 text-red-700 font-black' 
                                            : sisaLimitSaatIni <= (santri.limit_trx * 0.5) 
                                                ? 'bg-amber-100 text-amber-800' 
                                                : 'bg-emerald-100 text-emerald-800'
                                    }`}>
                                        {formatRupiah(sisaLimitSaatIni)}
                                    </span>
                                </div>
                            </div>
                            <button
                                onClick={() => {
                                    setSantri(null);
                                    setIsInsidental(false);
                                    setNominalInsidental('');
                                }}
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

                {/* Card Ringkasan Pembayaran & Insidental */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 shrink-0 flex flex-col justify-end min-h-75">
                    <h3 className="text-slate-500 font-semibold mb-2">Total Tagihan</h3>
                    <div className="text-4xl font-black text-emerald-600 mb-4 tracking-tight">
                        {formatRupiah(totalBelanja)}
                    </div>

                    <ul className="text-sm space-y-2 mb-4 border-b border-slate-100 pb-4">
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

                    {/* Toggle & Form Belanja Manual (Non-Barcode) */}
                    <div className="mb-4">
                        <label className="flex items-center cursor-pointer mb-2">
                            <div className="relative">
                                <input
                                    type="checkbox"
                                    className="sr-only"
                                    checked={isInsidental}
                                    onChange={(e) => {
                                        setIsInsidental(e.target.checked);
                                        if (!e.target.checked) {
                                            setNominalInsidental('');
                                            setKeteranganInsidental('');
                                            setPinOtorisasi('');
                                        }
                                    }}
                                />
                                <div className={`block w-10 h-6 rounded-full transition-colors ${isInsidental ? 'bg-emerald-600' : 'bg-slate-200'}`}></div>
                                <div className={`absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${isInsidental ? 'transform translate-x-4' : ''}`}></div>
                            </div>
                            <div className="ml-3 text-xs font-bold text-slate-700 uppercase tracking-wide">
                                + Belanja Manual (Non-Barcode)
                            </div>
                        </label>

                        {isInsidental && (
                            <div className="mt-2 space-y-2 p-3 bg-slate-50 border border-slate-200 rounded-xl animate-fade-in-up">
                                <div className="text-[11px] text-slate-600 font-bold uppercase tracking-wider mb-1">
                                    Barang Titipan / Non-Katalog (Terikat Limit)
                                </div>
                                <div>
                                    <input
                                        type="number"
                                        placeholder="Nominal Harga (Rp) *"
                                        min="1"
                                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white font-bold text-slate-800"
                                        value={nominalInsidental}
                                        onChange={(e) => setNominalInsidental(e.target.value)}
                                        required
                                    />
                                </div>
                                <div>
                                    <input
                                        type="text"
                                        placeholder="Nama / Catatan Barang (Cth: Gorengan Titipan 3x)"
                                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white"
                                        value={keteranganInsidental}
                                        onChange={(e) => setKeteranganInsidental(e.target.value)}
                                        required
                                    />
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Banner Peringatan Overlimit & Input PIN Otorisasi */}
                    {santri && isOverLimit && (
                        <div className="mb-4 p-3.5 bg-amber-50 border border-amber-300 rounded-xl text-xs text-amber-900 space-y-2.5 animate-fade-in">
                            <div className="flex items-start gap-2">
                                <FaExclamationTriangle className="text-amber-600 shrink-0 text-base mt-0.5" />
                                <div>
                                    <span className="font-bold block text-slate-800">BELANJA MELEBIHI LIMIT HARIAN</span>
                                    <p className="text-[11px] text-amber-800 mt-0.5 leading-relaxed">
                                        Total belanja terkena limit: <strong>{formatRupiah(belanjaKenaLimit)}</strong> (Sisa kuota: {formatRupiah(sisaLimitSaatIni)}).
                                        Masukkan PIN Otorisasi Pengurus (Manager) untuk meloloskan transaksi ini.
                                    </p>
                                </div>
                            </div>
                            <div className="pt-2 border-t border-amber-200">
                                <label className="block text-[11px] font-bold text-amber-950 mb-1">
                                    PIN Otorisasi Pengurus (6 Digit) *
                                </label>
                                <input
                                    type="password"
                                    maxLength="6"
                                    placeholder="Ketik 6 Digit PIN Manager..."
                                    value={pinOtorisasi}
                                    onChange={(e) => setPinOtorisasi(e.target.value)}
                                    className="w-full px-3 py-2 text-center text-lg tracking-widest font-mono font-bold bg-white border border-amber-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 text-slate-800 shadow-sm"
                                />
                            </div>
                        </div>
                    )}
                    {santri && !isOverLimit && isKurangSaldo && (
                        <div className="mb-3 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-bold flex items-center gap-2">
                            <FaExclamationTriangle className="text-red-500 shrink-0 text-base" />
                            <span>SALDO SANTRI ({formatRupiah(santri.saldo)}) TIDAK MENCUKUPI UNTUK BELANJA INI.</span>
                        </div>
                    )}

                    <button
                        onClick={handleCheckout}
                        disabled={loading || !santri || totalBelanja <= 0 || isKurangSaldo || (isOverLimit && pinOtorisasi.trim().length < 4)}
                        className={`w-full py-4 text-white text-lg font-bold rounded-xl transition-all shadow-lg hover:shadow-xl disabled:shadow-none disabled:bg-slate-300 ${
                            isKurangSaldo
                                ? 'bg-red-500 cursor-not-allowed'
                                : isOverLimit
                                    ? (pinOtorisasi.trim().length >= 4 ? 'bg-amber-600 hover:bg-amber-700' : 'bg-amber-400 cursor-not-allowed')
                                    : 'bg-slate-900 hover:bg-slate-800'
                        }`}
                    >
                        {loading ? (
                            <span className="flex items-center justify-center gap-2">
                                <FaSpinner className="animate-spin text-xl" /> MEMPROSES TRANSAKSI...
                            </span>
                        ) : isKurangSaldo ? (
                            'SALDO TIDAK MENCUKUPI'
                        ) : isOverLimit ? (
                            pinOtorisasi.trim().length >= 4 ? 'BAYAR DENGAN OTORISASI PIN' : 'MASUKKAN PIN OTORISASI'
                        ) : (
                            'BAYAR SEKARANG'
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}