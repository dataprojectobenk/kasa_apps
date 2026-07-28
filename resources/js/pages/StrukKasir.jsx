import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../services/api';
import { formatRupiah } from '../utils/format';

export default function StrukKasir() {
    const { id } = useParams();
    const [transaksi, setTransaksi] = useState(null);
    const [error, setError] = useState(false);

    useEffect(() => {
        const fetchTransaksi = async () => {
            try {
                // Menggunakan endpoint detail transaksi yang sudah kita buat sebelumnya
                const response = await api.get(`/admin/laporan/transaksi/${id}`);
                if (response.data.success) {
                    setTransaksi(response.data.data);

                    // Trigger dialog print browser setelah data ter-render (delay sedikit agar DOM siap)
                    setTimeout(() => {
                        window.print();
                    }, 500);
                }
            } catch (err) {
                console.error('Gagal memuat struk', err);
                setError(true);
            }
        };

        fetchTransaksi();
    }, [id]);

    // Opsional: Tutup tab secara otomatis setelah dialog print selesai/ditutup
    useEffect(() => {
        const handleAfterPrint = () => window.close();
        window.addEventListener('afterprint', handleAfterPrint);
        return () => window.removeEventListener('afterprint', handleAfterPrint);
    }, []);

    if (error) return <div className="p-4 text-center">Gagal memuat data struk.</div>;
    if (!transaksi) return <div className="p-4 text-center">Menyiapkan struk...</div>;

    return (
        <div className="bg-white text-black p-4 font-mono text-[12px] leading-tight" style={{ width: '58mm', margin: '0 auto' }}>
            {/* Header Struk */}
            <div className="text-center mb-4">
                <h2 className="font-bold text-[14px]">KANTIN PESANTREN</h2>
                <h2 className="font-bold text-[14px]">MAFATIH PURWAKARTA</h2>
                <p className="text-[10px]">Jl. Pesantren No. 1, Purwakarta</p>
            </div>

            <div className="border-b border-dashed border-black mb-2 pb-2 text-[10px]">
                <div className="flex justify-between">
                    <span>Tgl:</span>
                    <span>{new Date(transaksi.created_at).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })}</span>
                </div>
                <div className="flex justify-between">
                    <span>No:</span>
                    <span>{transaksi.kode_trx}</span>
                </div>
                <div className="flex justify-between">
                    <span>Ksr:</span>
                    <span>{transaksi.pengguna?.nama || 'Kasir'}</span>
                </div>
                <div className="flex justify-between">
                    <span>Snt:</span>
                    <span>{transaksi.santri?.nama || 'Umum'} ({transaksi.santri?.nis || '-'})</span>
                </div>
            </div>

            {/* Daftar Item Pembelian */}
            <div className="border-b border-dashed border-black mb-2 pb-2">
                {transaksi.detail?.map((item, index) => (
                    <div key={index} className="mb-1">
                        <div className="font-semibold">{item.produk?.deskripsi}</div>
                        <div className="flex justify-between text-[10px]">
                            <span>{item.jumlah} x {formatRupiah((item.harga_jual) || 0)}</span>
                            <span>{formatRupiah(item.jumlah * item.harga_jual)}</span>
                        </div>
                    </div>
                ))}
            </div>

            {/* Total Pembayaran */}
            <div className="mb-4">
                <div className="flex justify-between font-bold text-[14px]">
                    <span>TOTAL</span>
                    <span>{formatRupiah(transaksi.total)}</span>
                </div>
                {transaksi.santri && (
                    <div className="flex justify-between text-[10px] mt-1 text-gray-700">
                        <span>Sisa Saldo</span>
                        <span>{formatRupiah(transaksi.santri.saldo)}</span>
                    </div>
                )}
            </div>

            {/* Footer Struk */}
            <div className="text-center text-[10px]">
                <p>Terima kasih atas kunjungannya.</p>
                <p>Barang yang sudah dibeli tidak</p>
                <p>dapat ditukar/dikembalikan.</p>
            </div>

            {/* CSS untuk memotong margin browser bawaan saat print */}
            <style>
                {`
                    @media print {
                        @page {
                            margin: 0;
                            size: 58mm auto;
                        }
                        body {
                            margin: 0cm;
                        }
                    }
                `}
            </style>
        </div>
    );
}