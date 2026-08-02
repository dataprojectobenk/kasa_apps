import { useState, useEffect } from 'react';
import { FaPrint, FaSearch, FaCheckSquare, FaRegSquare } from 'react-icons/fa';
import { toast } from 'react-toastify';
import Barcode from 'react-barcode';
import api from '../services/api';

export default function CetakKartuSantri() {
    const [santris, setSantris] = useState([]);
    const [loading, setLoading] = useState(false);

    // Filter State
    const [kelas, setKelas] = useState('Semua');
    const [search, setSearch] = useState('');

    // Selection State
    const [selectedIds, setSelectedIds] = useState([]);

    const fetchSantris = async () => {
        setLoading(true);

        try {
            const response = await api.get('/admin/santri/print-filter', {
                params: { kelas, search }
            });
            console.log(response)
            if (response.data.status) {
                console.log("hello");

                setSantris(response.data.data);
                // Reset seleksi ketika filter berubah
                setSelectedIds([]);
            }
        } catch (error) {
            toast.error('Gagal mengambil data santri.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSantris();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [kelas]);

    const handleSearch = (e) => {
        e.preventDefault();
        fetchSantris();
    };

    const handleSelectAll = () => {
        if (selectedIds.length === santris.length) {
            setSelectedIds([]); // Deselect all
        } else {
            setSelectedIds(santris.map(s => s.id)); // Select all
        }
    };

    const toggleSelect = (id) => {
        if (selectedIds.includes(id)) {
            setSelectedIds(selectedIds.filter(item => item !== id));
        } else {
            setSelectedIds([...selectedIds, id]);
        }
    };

    const handlePrint = () => {
        if (selectedIds.length === 0) {
            return toast.warning('Pilih minimal 1 santri untuk dicetak!');
        }
        window.open(`/print-barcode?ids=${selectedIds.join(',')}`, '_blank');
    };

    // Ambil data santri yang terpilih saja untuk di-render di area print
    const selectedSantrisData = santris.filter(s => selectedIds.includes(s.id));

    return (
        <div className="relative">

            {/* ==========================================
                AREA LAYAR (TIDAK TERCETAK DI KERTAS)
                ========================================== */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden print:hidden">
                <div className="p-6 border-b border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-50">
                    <div>
                        <h2 className="text-xl font-bold text-slate-800">Cetak Kartu Barcode</h2>
                        <p className="text-sm text-slate-500">Filter dan pilih santri untuk dicetak massal (Ukuran KTP)</p>
                    </div>

                    <button
                        onClick={handlePrint}
                        disabled={selectedIds.length === 0}
                        className="flex items-center gap-2 bg-slate-800 hover:bg-slate-900 text-white px-6 py-2.5 rounded-lg text-sm font-bold transition-colors disabled:opacity-50"
                    >
                        <FaPrint /> Cetak {selectedIds.length} Kartu
                    </button>
                </div>

                <div className="p-4 border-b border-slate-200 flex flex-wrap gap-4 items-end bg-white">
                    <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Filter Kelas</label>
                        <select
                            value={kelas}
                            onChange={(e) => setKelas(e.target.value)}
                            className="w-40 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
                        >
                            <option value="Semua">Semua Kelas</option>
                            <option value="7">Kelas 7</option>
                            <option value="8">Kelas 8</option>
                            <option value="9">Kelas 9</option>
                            <option value="10">Kelas 10</option>
                            <option value="11">Kelas 11</option>
                            <option value="12">Kelas 12</option>
                        </select>
                    </div>
                    <form onSubmit={handleSearch} className="flex-1 min-w-30">
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Cari Nama / NIS</label>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Ketik kata kunci..."
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
                            />
                            <button type="submit" className="px-4 py-2 bg-slate-100 border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-200">
                                <FaSearch />
                            </button>
                        </div>
                    </form>
                </div>

                <div className="overflow-x-auto max-h-125">
                    <table className="w-full text-sm text-left text-slate-600 relative">
                        <thead className="text-xs uppercase bg-slate-100 text-slate-700 sticky top-0 z-10">
                            <tr>
                                <th className="px-6 py-4 w-16 text-center cursor-pointer" onClick={handleSelectAll}>
                                    {selectedIds.length === santris.length && santris.length > 0 ? (
                                        <FaCheckSquare className="text-emerald-600 text-lg mx-auto" />
                                    ) : (
                                        <FaRegSquare className="text-slate-400 text-lg mx-auto" />
                                    )}
                                </th>
                                <th className="px-6 py-4">NIS</th>
                                <th className="px-6 py-4">Nama Lengkap</th>
                                <th className="px-6 py-4">Kelas</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan="4" className="text-center py-8">Memuat data...</td></tr>
                            ) : santris.length === 0 ? (
                                <tr><td colSpan="4" className="text-center py-8">Tidak ada data ditemukan.</td></tr>
                            ) : (
                                santris.map((santri) => (
                                    <tr
                                        key={santri.id}
                                        onClick={() => toggleSelect(santri.id)}
                                        className={`border-b cursor-pointer transition-colors ${selectedIds.includes(santri.id) ? 'bg-emerald-50' : 'hover:bg-slate-50'}`}
                                    >
                                        <td className="px-6 py-4 text-center">
                                            {selectedIds.includes(santri.id) ? (
                                                <FaCheckSquare className="text-emerald-600 text-lg mx-auto" />
                                            ) : (
                                                <FaRegSquare className="text-slate-300 text-lg mx-auto" />
                                            )}
                                        </td>
                                        <td className="px-6 py-4 font-mono font-semibold">{santri.nis}</td>
                                        <td className="px-6 py-4 font-bold text-slate-800">{santri.nama}</td>
                                        <td className="px-6 py-4">{santri.tingkat_kelas || '-'}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* ==========================================
                AREA PRINT (HANYA TERLIHAT SAAT DICETAK)
                ========================================== */}
            <div id='print-area' className="hidden print:block print:w-full">
                <div className="print-grid">
                    {selectedSantrisData.map((santri, index) => (
                        <div key={index} className="id-card">
                            {/* Header Kartu */}
                            <div className="card-header">
                                <h1 className="text-[10px] font-black tracking-widest text-emerald-800">Kantin PESANTREN</h1>
                                <h2 className="text-[9px] font-bold text-slate-700">MAFATIh PURWAKARTA</h2>
                            </div>

                            {/* Body Kartu (Data Santri) */}
                            <div className="card-body">
                                <div className="text-[12px] font-black text-slate-900 uppercase truncate px-2 text-center mt-2">
                                    {santri.nama}
                                </div>
                                <div className="text-[10px] font-semibold text-slate-600 mt-1">
                                    NIS: {santri.nis} | KELAS: {santri.tingkat_kelas || '-'}
                                </div>
                            </div>

                            {/* Barcode Area */}
                            <div className="card-barcode">
                                <Barcode
                                    value={santri.nis}
                                    format="CODE128"
                                    width={1.5}
                                    height={30}
                                    displayValue={true}
                                    fontSize={10}
                                    margin={0}
                                />
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* ==========================================
                CSS KHUSUS UNTUK UKURAN KARTU & HALAMAN A4
                ========================================== */}
            <style>
                {`
                @media print {
                    /* 1. Sembunyikan SEMUA elemen di halaman (Sidebar, Navbar, dll) */
                    body * {
                        visibility: hidden;
                    }

                    /* 2. Tampilkan HANYA elemen yang berada di dalam area cetak kita */
                    #print-area, #print-area * {
                        visibility: visible;
                    }

                    /* 3. Posisikan area cetak mutlak di pojok kiri atas kertas A4 */
                    #print-area {
                        position: absolute;
                        left: 0;
                        top: 0;
                        width: 100%;
                        margin: 0;
                        padding: 0;
                    }

                    @page {
                        size: A4 portrait;
                        margin: 10mm; /* Margin tepi kertas A4 */
                    }

                    body {
                        margin: 0;
                        -webkit-print-color-adjust: exact; /* Memaksa warna background tercetak di Chrome/Safari */
                        print-color-adjust: exact;
                    }

                    .print-grid {
                        display: grid;
                        grid-template-columns: repeat(2, 1fr);
                        gap: 10mm; /* Jarak antar kartu */
                        justify-content: center;
                        align-content: start;
                    }

                    .id-card {
                        width: 85.6mm;
                        height: 54mm;
                        border: 1px dashed #cbd5e1; /* Menggunakan garis putus-putus sebagai panduan potong gunting */
                        border-radius: 4px;
                        background-color: white;
                        display: flex;
                        flex-direction: column;
                        box-sizing: border-box;
                        overflow: hidden;
                        page-break-inside: avoid; /* Mencegah kartu terpotong pindah halaman */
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
                        padding-bottom: 6px;
                        display: flex;
                        justify-content: center;
                    }
                }
                `}
            </style>
        </div>
    );
}