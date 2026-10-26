import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { 
    FaKey, FaLock, FaEye, FaEyeSlash, FaShieldAlt, 
    FaCheck, FaTimes, FaUserShield, FaExclamationCircle,
    FaMoneyBillWave, FaClock, FaUser
} from 'react-icons/fa';
import api from '../services/api';

export default function PengaturanPin() {
    const [pinInfo, setPinInfo] = useState({
        is_configured: false,
        updated_at: null,
        updated_by: '-',
        keterangan: ''
    });
    const [loadingInfo, setLoadingInfo] = useState(true);

    const [passwordAdmin, setPasswordAdmin] = useState('');
    const [pinBaru, setPinBaru] = useState('');
    const [konfirmasiPin, setKonfirmasiPin] = useState('');

    const [showPassword, setShowPassword] = useState(false);
    const [showPin, setShowPin] = useState(false);
    const [showKonfirmasi, setShowKonfirmasi] = useState(false);

    const [submitting, setSubmitting] = useState(false);

    const fetchPinInfo = async () => {
        try {
            setLoadingInfo(true);
            const response = await api.get('/admin/pengaturan/pin-info');
            if (response.data.status) {
                setPinInfo(response.data.data);
            }
        } catch (error) {
            console.error('Gagal memuat status PIN:', error);
        } finally {
            setLoadingInfo(false);
        }
    };

    useEffect(() => {
        fetchPinInfo();
    }, []);

    // Filter hanya digit angka (maksimal 6 karakter)
    const handlePinInput = (val, setter) => {
        const numeric = val.replace(/\D/g, '').slice(0, 6);
        setter(numeric);
    };

    // Validasi interaktif
    const isPinSixDigits = pinBaru.length === 6;
    const isConfirmMatching = isPinSixDigits && pinBaru === konfirmasiPin;
    const isFormReady = passwordAdmin.trim() !== '' && isPinSixDigits && isConfirmMatching;

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!passwordAdmin) {
            return toast.warning('Harap masukkan password login Anda.');
        }
        if (!isPinSixDigits) {
            return toast.warning('PIN baru harus 6 digit angka.');
        }
        if (pinBaru !== konfirmasiPin) {
            return toast.warning('Konfirmasi PIN baru belum sesuai.');
        }

        setSubmitting(true);
        try {
            const response = await api.post('/admin/pengaturan/pin-otorisasi', {
                password_admin: passwordAdmin,
                pin_baru: pinBaru,
                konfirmasi_pin: konfirmasiPin,
            });

            if (response.data.status) {
                toast.success('PIN otorisasi berhasil diganti.');
                setPasswordAdmin('');
                setPinBaru('');
                setKonfirmasiPin('');
                fetchPinInfo();
            }
        } catch (error) {
            const pesanError = error.response?.data?.pesan || 
                               error.response?.data?.errors?.password_admin?.[0] ||
                               error.response?.data?.errors?.pin_baru?.[0] ||
                               'Terjadi kendala saat memperbarui PIN.';
            toast.error(pesanError);
        } finally {
            setSubmitting(false);
        }
    };

    const formatTanggal = (isoString) => {
        if (!isoString) return null;
        try {
            const date = new Date(isoString);
            return new Intl.DateTimeFormat('id-ID', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
            }).format(date);
        } catch {
            return isoString;
        }
    };

    return (
        <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-6">
            {/* Header Halaman */}
            <div className="bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start sm:items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-slate-900 text-emerald-400 flex items-center justify-center shrink-0 shadow-sm">
                        <FaKey className="text-xl" />
                    </div>
                    <div>
                        <h1 className="text-lg sm:text-xl font-bold text-slate-900">
                            PIN Otorisasi Kasir & Tarik Tunai
                        </h1>
                        <p className="text-sm text-slate-500 mt-0.5">
                            Kode pengaman untuk menyetujui penarikan uang saku santri dan otorisasi kebutuhan mendesak.
                        </p>
                    </div>
                </div>

                {/* Status Ringkas */}
                <div className="shrink-0">
                    {loadingInfo ? (
                        <div className="h-8 w-32 bg-slate-100 rounded-lg animate-pulse" />
                    ) : pinInfo.is_configured ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                            PIN Khusus Aktif
                        </span>
                    ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            <FaExclamationCircle />
                            Masih PIN Standar Bawaan
                        </span>
                    )}
                </div>
            </div>

            {/* Konten Utama */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Kolom Kiri: Formulir Ganti PIN (7 Kolom) */}
                <div className="lg:col-span-7">
                    <form 
                        onSubmit={handleSubmit}
                        className="bg-white rounded-xl border border-slate-200/90 shadow-sm p-5 sm:p-6 space-y-5"
                    >
                        <div className="border-b border-slate-100 pb-3">
                            <h2 className="text-base font-bold text-slate-800">
                                Perbarui PIN Otorisasi
                            </h2>
                            <p className="text-xs text-slate-500 mt-0.5">
                                Masukkan password akun pengurus Anda untuk mengonfirmasi perubahan ini.
                            </p>
                        </div>

                        {/* Input 1: Password Akun Login Saat Ini */}
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-slate-700">
                                Password Akun Anda Saat Ini
                            </label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                                    <FaLock className="text-sm" />
                                </div>
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={passwordAdmin}
                                    onChange={(e) => setPasswordAdmin(e.target.value)}
                                    placeholder="Ketik password login akun Anda"
                                    required
                                    className="w-full pl-9 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none"
                                >
                                    {showPassword ? <FaEyeSlash className="text-sm" /> : <FaEye className="text-sm" />}
                                </button>
                            </div>
                        </div>

                        {/* Input 2 & 3: PIN Baru dan Konfirmasi */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                            {/* PIN Baru */}
                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                    <label className="block text-xs font-semibold text-slate-700">
                                        PIN Baru (6 Angka)
                                    </label>
                                    <span className="text-[11px] font-mono text-slate-400">
                                        {pinBaru.length}/6
                                    </span>
                                </div>
                                <div className="relative">
                                    <input
                                        type={showPin ? 'text' : 'password'}
                                        value={pinBaru}
                                        onChange={(e) => handlePinInput(e.target.value, setPinBaru)}
                                        placeholder="••••••"
                                        maxLength={6}
                                        inputMode="numeric"
                                        autoComplete="off"
                                        required
                                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-center font-mono text-lg tracking-[0.35em] text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition placeholder:tracking-normal"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPin(!showPin)}
                                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none"
                                    >
                                        {showPin ? <FaEyeSlash className="text-sm" /> : <FaEye className="text-sm" />}
                                    </button>
                                </div>
                            </div>

                            {/* Ulangi PIN Baru */}
                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                    <label className="block text-xs font-semibold text-slate-700">
                                        Ulangi PIN Baru
                                    </label>
                                    <span className="text-[11px] font-mono text-slate-400">
                                        {konfirmasiPin.length}/6
                                    </span>
                                </div>
                                <div className="relative">
                                    <input
                                        type={showKonfirmasi ? 'text' : 'password'}
                                        value={konfirmasiPin}
                                        onChange={(e) => handlePinInput(e.target.value, setKonfirmasiPin)}
                                        placeholder="••••••"
                                        maxLength={6}
                                        inputMode="numeric"
                                        autoComplete="off"
                                        required
                                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-center font-mono text-lg tracking-[0.35em] text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition placeholder:tracking-normal"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowKonfirmasi(!showKonfirmasi)}
                                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none"
                                    >
                                        {showKonfirmasi ? <FaEyeSlash className="text-sm" /> : <FaEye className="text-sm" />}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Indikator Validasi Ringan */}
                        <div className="bg-slate-50 rounded-lg p-3 border border-slate-100 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs">
                            <span className={`inline-flex items-center gap-1.5 font-medium ${
                                isPinSixDigits ? 'text-emerald-600' : 'text-slate-400'
                            }`}>
                                {isPinSixDigits ? <FaCheck className="text-[10px]" /> : <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />}
                                Tepat 6 angka
                            </span>
                            <span className={`inline-flex items-center gap-1.5 font-medium ${
                                isConfirmMatching ? 'text-emerald-600' : (konfirmasiPin.length > 0 ? 'text-rose-500' : 'text-slate-400')
                            }`}>
                                {isConfirmMatching ? (
                                    <FaCheck className="text-[10px]" />
                                ) : (konfirmasiPin.length > 0 ? (
                                    <FaTimes className="text-[10px]" />
                                ) : (
                                    <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                                ))}
                                Konfirmasi cocok
                            </span>
                        </div>

                        {/* Tombol Simpan */}
                        <div className="pt-2 flex items-center justify-end">
                            <button
                                type="submit"
                                disabled={submitting || !isFormReady}
                                className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition flex items-center gap-2 ${
                                    submitting || !isFormReady
                                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                        : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm active:scale-95'
                                }`}
                            >
                                <FaShieldAlt className="text-xs" />
                                {submitting ? 'Menyimpan...' : 'Simpan PIN Baru'}
                            </button>
                        </div>
                    </form>
                </div>

                {/* Kolom Kanan: Informasi Penggunaan & Log Terakhir (5 Kolom) */}
                <div className="lg:col-span-5 space-y-5">
                    
                    {/* Kartu Catatan Pembaruan Terakhir */}
                    <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm p-5 space-y-3">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                            <FaClock className="text-slate-400" /> Riwayat Pembaruan
                        </h3>

                        {loadingInfo ? (
                            <div className="space-y-2 animate-pulse">
                                <div className="h-4 bg-slate-100 rounded w-3/4"></div>
                                <div className="h-4 bg-slate-100 rounded w-1/2"></div>
                            </div>
                        ) : (
                            <div className="space-y-2.5 text-xs text-slate-600">
                                <div className="flex items-start justify-between gap-2 py-1.5 border-b border-slate-100">
                                    <span className="text-slate-400">Terakhir diganti:</span>
                                    <span className="font-medium text-slate-800 text-right">
                                        {formatTanggal(pinInfo.updated_at) || 'Belum pernah diganti'}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between gap-2 py-1">
                                    <span className="text-slate-400">Diperbarui oleh:</span>
                                    <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                                        <FaUser className="text-[10px] text-slate-400" />
                                        {pinInfo.updated_by || 'Sistem'}
                                    </span>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Kartu Konteks Operasional */}
                    <div className="bg-slate-900 text-slate-200 rounded-xl p-5 shadow-sm space-y-3.5">
                        <div className="flex items-center gap-2 text-white font-bold text-sm">
                            <FaMoneyBillWave className="text-emerald-400" />
                            Kapan PIN Ini Digunakan?
                        </div>
                        <ul className="text-xs text-slate-300 space-y-2.5 leading-relaxed">
                            <li className="flex items-start gap-2">
                                <span className="text-emerald-400 font-bold shrink-0">•</span>
                                <span>
                                    <strong className="text-white">Tarik Saldo di Kasir:</strong> Untuk mengesahkan pengambilan uang saku santri secara tunai.
                                </span>
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="text-emerald-400 font-bold shrink-0">•</span>
                                <span>
                                    <strong className="text-white">Kebutuhan Mendesak (Saldo Minus):</strong> Sebagai otorisasi saat saldo santri tidak mencukupi dan dicatat sebagai hutang ke pesantren.
                                </span>
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="text-emerald-400 font-bold shrink-0">•</span>
                                <span>
                                    <strong className="text-white">Aplikasi BWA:</strong> Sinkron otomatis dengan permohonan tarik tunai yang dikirim dari sistem BWA.
                                </span>
                            </li>
                        </ul>

                        <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 leading-normal">
                            <em>Pesan Pengurus:</em> Berikan PIN ini hanya kepada kasir atau petugas piket yang sedang bertugas. Hindari kombinasi angka yang mudah ditebak.
                        </div>
                    </div>

                </div>

            </div>
        </div>
    );
}
