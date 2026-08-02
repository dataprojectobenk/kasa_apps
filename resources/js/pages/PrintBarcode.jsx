import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Barcode from 'react-barcode';
import api from '../services/api';

export default function PrintBarcode() {
    const [searchParams] = useSearchParams();
    const [santris, setSantris] = useState([]);
    const [loading, setLoading] = useState(true);

    const kelas = searchParams.get('kelas') || 'Semua';
    const search = searchParams.get('search') || '';
    const ids = searchParams.get('ids') || '';

    useEffect(() => {
        const fetchSantriForPrint = async () => {
            try {
                const response = await api.get('/admin/santri/print-filter', {
                    params: { kelas, search, ids }
                });
                if (response.data.status) {
                    setSantris(response.data.data);
                    
                    // Trigger dialog print otomatis setelah data ter-render
                    setTimeout(() => {
                        window.print();
                    }, 800);
                }
            } catch (error) {
                console.error('Gagal memuat data untuk cetak barcode', error);
            } finally {
                setLoading(false);
            }
        };

        fetchSantriForPrint();
    }, [kelas, search, ids]);

    // Opsional: Tutup tab secara otomatis setelah dialog print selesai/ditutup
    useEffect(() => {
        const handleAfterPrint = () => window.close();
        window.addEventListener('afterprint', handleAfterPrint);
        return () => window.removeEventListener('afterprint', handleAfterPrint);
    }, []);

    if (loading) {
        return <div className="p-8 text-center font-mono text-sm">Menyiapkan data kartu barcode...</div>;
    }

    if (santris.length === 0) {
        return <div className="p-8 text-center font-mono text-sm">Tidak ada data santri yang dipilih untuk dicetak.</div>;
    }

    return (
        <div className="bg-white text-black p-0 m-0">
            {/* Grid Kontainer Kartu A4 */}
            <div className="print-grid">
                {santris.map((santri, index) => (
                    <div key={index} className="id-card">
                        {/* Header Kartu */}
                        <div className="card-header">
                            <h1 className="text-[10px] font-black tracking-widest text-emerald-800 m-0 leading-tight">Kantin PESANTREN</h1>
                            <h2 className="text-[9px] font-bold text-slate-700 m-0 leading-tight">MAFATIH PURWAKARTA</h2>
                        </div>
                        
                        {/* Body Kartu (Data Santri) */}
                        <div className="card-body">
                            <div className="text-[11px] font-black text-slate-900 uppercase truncate px-2 text-center mt-1">
                                {santri.nama}
                            </div>
                            <div className="text-[9px] font-semibold text-slate-600 mt-0.5">
                                NIS: {santri.nis} | KELAS: {santri.tingkat_kelas || '-'}
                            </div>
                        </div>

                        {/* Barcode Area */}
                        <div className="card-barcode">
                            <Barcode 
                                value={santri.nis} 
                                format="CODE128" 
                                width={1.3} 
                                height={28} 
                                displayValue={true} 
                                fontSize={9} 
                                margin={0}
                            />
                        </div>
                    </div>
                ))}
            </div>

            {/* CSS Presisi untuk Halaman A4 & Ukuran ID Card */}
            <style>
                {`
                @page {
                    size: A4 portrait;
                    margin: 10mm;
                }
                body {
                    margin: 0;
                    padding: 0;
                    background-color: white;
                    -webkit-print-color-adjust: exact;
                    print-color-adjust: exact;
                }
                .print-grid {
                    display: grid;
                    grid-template-columns: repeat(2, 85.6mm);
                    gap: 10mm 10mm;
                    justify-content: center;
                    align-content: start;
                }
                .id-card {
                    width: 85.6mm;
                    height: 54mm;
                    border: 1px dashed #cbd5e1;
                    border-radius: 4px;
                    background-color: white;
                    display: flex;
                    flex-direction: column;
                    box-sizing: border-box;
                    overflow: hidden;
                    page-break-inside: avoid;
                }
                .card-header {
                    background-color: #ecfdf5 !important;
                    border-bottom: 2px solid #10b981 !important;
                    text-align: center;
                    padding: 4px 0;
                }
                .card-body {
                    flex: 1;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                }
                .card-barcode {
                    padding-bottom: 4px;
                    display: flex;
                    justify-content: center;
                }
                `}
            </style>
        </div>
    );
}