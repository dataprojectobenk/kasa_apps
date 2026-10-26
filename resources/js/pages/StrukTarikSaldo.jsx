import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../services/api';
import { formatRupiah } from '../utils/format';

export default function StrukTarikSaldo() {
    const { id } = useParams();
    const [transaksi, setTransaksi] = useState(null);
    const [error, setError] = useState(false);

    useEffect(() => {
        const fetchTransaksi = async () => {
            try {
                const response = await api.get(`/admin/tarik-saldo/${id}`);
                if (response.data.status) {
                    setTransaksi(response.data.data);
                    setTimeout(() => {
                        window.print();
                    }, 500);
                }
            } catch (err) {
                console.error('Gagal memuat bukti penarikan', err);
                setError(true);
            }
        };

        fetchTransaksi();
    }, [id]);

    useEffect(() => {
        const handleAfterPrint = () => window.close();
        window.addEventListener('afterprint', handleAfterPrint);
        return () => window.removeEventListener('afterprint', handleAfterPrint);
    }, []);

    if (error) return <div className="p-4 text-center font-sans text-sm text-red-600">Gagal memuat data bukti penarikan saldo.</div>;
    if (!transaksi) return <div className="p-4 text-center font-sans text-sm text-slate-500">Menyiapkan struk...</div>;

    return (
        <div className="bg-white text-black p-4 font-mono text-[12px] leading-tight" style={{ width: '58mm', margin: '0 auto' }}>
            {/* Header Struk */}
            <div className="text-center mb-3">
                <h2 className="font-bold text-[13px] uppercase">Kantin Pesantren</h2>
                <h2 className="font-bold text-[13px] uppercase">Mafatih Purwakarta</h2>
                <p className="text-[10px] text-slate-600">Bukti Pengambilan Uang Saku</p>
            </div>

            <div className="border-b border-dashed border-black mb-2 pb-2 text-[10px]">
                <div className="flex justify-between">
                    <span>Tgl:</span>
                    <span>{new Date(transaksi.tanggal || transaksi.created_at).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })}</span>
                </div>
                <div className="flex justify-between">
                    <span>No. Trx:</span>
                    <span className="font-bold">{transaksi.kode_trx}</span>
                </div>
                <div className="flex justify-between">
                    <span>Petugas:</span>
                    <span>{transaksi.pengguna?.nama || 'Petugas'}</span>
                </div>
            </div>

            {/* Identitas Santri */}
            <div className="border-b border-dashed border-black mb-2 pb-2 text-[10px] space-y-0.5">
                <div className="flex justify-between">
                    <span>NIS:</span>
                    <span className="font-bold">{transaksi.santri?.nis}</span>
                </div>
                <div className="flex justify-between">
                    <span>Nama:</span>
                    <span className="font-bold uppercase truncate max-w-[32mm]">{transaksi.santri?.nama}</span>
                </div>
                <div className="flex justify-between">
                    <span>Kelas:</span>
                    <span>{transaksi.santri?.tingkat_kelas || '-'}</span>
                </div>
            </div>

            {/* Rincian Penarikan */}
            <div className="border-b border-dashed border-black mb-2 pb-2">
                <div className="text-[10px] text-slate-600 uppercase mb-1">Keperluan / Catatan:</div>
                <div className="text-[11px] font-bold bg-slate-100 p-1 rounded mb-2 wrap-break-word">
                    {transaksi.keterangan_insidental || '-'}
                </div>

                <div className="flex justify-between font-bold text-[13px] pt-1">
                    <span>Nominal:</span>
                    <span>{formatRupiah(transaksi.total)}</span>
                </div>
            </div>

            {/* Sisa Saldo Santri & Status Hutang */}
            <div className="border-b border-dashed border-black mb-3 pb-2 text-[11px]">
                {parseFloat(transaksi.saldo_akhir) < 0 ? (
                    <div className="space-y-1">
                        <div className="flex justify-between font-bold">
                            <span>Status Saldo:</span>
                            <span className="text-[10px] uppercase font-bold text-red-600">MINUS (HUTANG)</span>
                        </div>
                        <div className="flex justify-between font-black text-[12px]">
                            <span>Hutang ke Pesantren:</span>
                            <span>{formatRupiah(Math.abs(transaksi.saldo_akhir))}</span>
                        </div>
                    </div>
                ) : (
                    <div className="flex justify-between">
                        <span>Sisa Saldo:</span>
                        <span className="font-bold">{formatRupiah(transaksi.saldo_akhir)}</span>
                    </div>
                )}
            </div>

            {/* Tanda Tangan */}
            <div className="pt-2 text-[9px] text-center">
                <div className="grid grid-cols-2 gap-2 mt-2">
                    <div>
                        <p>Petugas Kasir,</p>
                        <div className="h-10"></div>
                        <p className="border-t border-dotted border-black pt-0.5">({transaksi.pengguna?.nama || 'Kasir'})</p>
                    </div>
                    <div>
                        <p>Penerima,</p>
                        <div className="h-10"></div>
                        <p className="border-t border-dotted border-black pt-0.5">({transaksi.santri?.nama || 'Santri'})</p>
                    </div>
                </div>
                <p className="mt-3 text-[8px] text-slate-500">Simpan bukti ini sebagai tanda terima sah.</p>
            </div>
        </div>
    );
}
