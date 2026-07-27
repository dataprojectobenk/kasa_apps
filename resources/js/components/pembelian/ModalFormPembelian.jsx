import { useState, useEffect, useRef } from 'react';
import { FaTimesCircle, FaPlus, FaTrash, FaSearch, FaSpinner } from 'react-icons/fa';
import { toast } from 'react-toastify';
import api from '../../services/api';
import { formatRupiah } from '../../utils/format';

export default function ModalFormPembelian({ isOpen, onClose, onSuccess }) {
    const [loading, setLoading] = useState(false);
    
    const [tanggal, setTanggal] = useState(new Date().toISOString().split('T')[0]);
    const [items, setItems] = useState([
        { produk_id: '', keyword: '', jumlah: 1, harga_beli: 0, isDropdownOpen: false, searchResults: [], isLoadingSearch: false, focusedIndex: 0 }
    ]);

    const typingTimer = useRef(null);
    const dropdownRefs = useRef([]); 

    useEffect(() => {
        if (isOpen) {
            resetForm();
        }
    }, [isOpen]);

    const resetForm = () => {
        setTanggal(new Date().toISOString().split('T')[0]);
        setItems([{ produk_id: '', keyword: '', jumlah: 1, harga_beli: 0, isDropdownOpen: false, searchResults: [], isLoadingSearch: false, focusedIndex: 0 }]);
    };

    const handleItemChange = (index, field, value) => {
        const newItems = [...items];
        newItems[index][field] = value;
        setItems(newItems);
    };

    // --- FUNGSI BARU: PENANGANAN INPUT ANGKA BEBAS HURUF ---
    const handleNumberChange = (index, field, value) => {
        // Hapus semua karakter selain angka 0-9 menggunakan Regex
        const cleanValue = value.toString().replace(/\D/g, '');
        // Biarkan kosong jika user menekan backspace sampai habis (jangan paksa jadi 0)
        handleItemChange(index, field, cleanValue === '' ? '' : Number(cleanValue));
    };

    // --- LOGIKA ENTER UNTUK TAMBAH BARIS ---
    const handleInputKeyDown = (e, index) => {
        if (e.key === 'Enter') {
            e.preventDefault(); 
            
            if (index === items.length - 1) {
                handleAddItem();
            }
        }
    };

    const handleKeywordChange = (index, value) => {
        const newItems = [...items];
        newItems[index].keyword = value;
        newItems[index].isDropdownOpen = true;
        newItems[index].produk_id = ''; 
        newItems[index].isLoadingSearch = true;
        newItems[index].focusedIndex = 0; 
        setItems(newItems);

        if (typingTimer.current) clearTimeout(typingTimer.current);

        if (value.trim().length < 2) {
            const resetItems = [...items];
            resetItems[index].searchResults = [];
            resetItems[index].isLoadingSearch = false;
            setItems(resetItems);
            return;
        }

        typingTimer.current = setTimeout(async () => {
            try {
                const response = await api.get(`/admin/produk/search?q=${value}`);
                
                setItems(prevItems => {
                    const updated = [...prevItems];
                    if (updated[index]) {
                        if (response.data.status) {
                            updated[index].searchResults = Array.isArray(response.data.data) 
                                ? response.data.data 
                                : [response.data.data];
                        } else {
                            updated[index].searchResults = [];
                        }
                        updated[index].isLoadingSearch = false;
                        updated[index].focusedIndex = 0; 
                    }
                    return updated;
                });
            } catch (error) {
                setItems(prevItems => {
                    const updated = [...prevItems];
                    if (updated[index]) {
                        updated[index].searchResults = [];
                        updated[index].isLoadingSearch = false;
                    }
                    return updated;
                });
            }
        }, 300);
    };

    const handleKeyDown = (e, index) => {
        const item = items[index];

        if (e.key === 'Enter') {
            e.preventDefault(); 
        }

        if (!item.isDropdownOpen || item.searchResults.length === 0) return;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            const nextIndex = Math.min(item.focusedIndex + 1, item.searchResults.length - 1);
            handleItemChange(index, 'focusedIndex', nextIndex);
            
            const listElement = dropdownRefs.current[index]?.children[nextIndex];
            if (listElement) listElement.scrollIntoView({ block: 'nearest' });

        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            const prevIndex = Math.max(item.focusedIndex - 1, 0);
            handleItemChange(index, 'focusedIndex', prevIndex);
            
            const listElement = dropdownRefs.current[index]?.children[prevIndex];
            if (listElement) listElement.scrollIntoView({ block: 'nearest' });

        } else if (e.key === 'Enter' || e.key === 'Tab') {
            if (item.focusedIndex >= 0 && item.searchResults[item.focusedIndex]) {
                e.preventDefault();
                handleSelectProduct(index, item.searchResults[item.focusedIndex]);
            }
        }
    };

    const handleSelectProduct = (index, produk) => {
        const newItems = [...items];
        newItems[index].produk_id = produk.id;
        newItems[index].keyword = `${produk.kode} - ${produk.deskripsi}`;
        newItems[index].harga_beli = produk.harga_beli || 0; 
        newItems[index].isDropdownOpen = false;
        setItems(newItems);
    };

    const handleBlurDropdown = (index) => {
        setTimeout(() => {
            setItems(prevItems => {
                const updated = [...prevItems];
                if (updated[index]) {
                    updated[index].isDropdownOpen = false;
                }
                return updated;
            });
        }, 200);
    };

    const handleAddItem = () => {
        setItems([...items, { produk_id: '', keyword: '', jumlah: 1, harga_beli: 0, isDropdownOpen: false, searchResults: [], isLoadingSearch: false, focusedIndex: 0 }]);
    };

    const handleRemoveItem = (index) => {
        setItems(items.filter((_, i) => i !== index));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        // Validasi: pastikan qty bukan string kosong dan > 0
        if (items.some(item => !item.produk_id || !item.jumlah || item.jumlah < 1 || item.harga_beli === '')) {
            return toast.warning('Pastikan semua produk telah dipilih, dan Jumlah/Harga Beli terisi dengan benar.');
        }

        setLoading(true);
        try {
            const payload = { tanggal, items };
            const response = await api.post('/admin/pembelian', payload); 
            
            if (response.data.success) {
                toast.success('Pembelian berhasil disimpan');
                onSuccess();
                onClose();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Gagal menyimpan transaksi pembelian.');
        } finally {
            setLoading(false);
        }
    };

    // Pastikan fallback ke 0 jika state sedang berupa string kosong (saat kasir sedang menghapus teks)
    const grandTotal = items.reduce((total, item) => total + ((item.jumlah || 0) * (item.harga_beli || 0)), 0);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 transition-opacity">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl mx-4 overflow-hidden flex flex-col max-h-[90vh] animate-fade-in-up">
                
                <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200 bg-slate-50">
                    <h3 className="text-lg font-bold text-slate-800">Tambah Transaksi Pembelian (Restock)</h3>
                    <button onClick={onClose} className="text-slate-400 hover:text-red-500 transition-colors p-1">
                        <FaTimesCircle className="text-2xl" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6">
                    <div className="mb-6">
                        <label className="block text-sm font-medium text-slate-700 mb-1">Tanggal Transaksi</label>
                        <input 
                            type="date" 
                            required
                            value={tanggal}
                            onChange={(e) => setTanggal(e.target.value)}
                            className="w-full md:w-1/3 px-4 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                        />
                    </div>

                    <div className="border border-slate-200 rounded-lg overflow-hidden pb-10">
                        <table className="w-full text-sm text-left text-slate-600">
                            <thead className="text-xs uppercase bg-slate-50 text-slate-700 border-b border-slate-200">
                                <tr>
                                    <th className="px-4 py-3">Pencarian Produk Server-Side</th>
                                    <th className="px-4 py-3 text-right">Harga Beli Satuan</th>
                                    <th className="px-4 py-3 text-center w-32">Qty</th>
                                    <th className="px-4 py-3 text-right">Subtotal</th>
                                    <th className="px-4 py-3 text-center w-16">Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.map((item, index) => (
                                    <tr key={index} className="border-b border-slate-100 hover:bg-slate-50 align-top">
                                        <td className="px-4 py-3 relative">
                                            <div className="relative">
                                                {item.isLoadingSearch ? (
                                                    <FaSpinner className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs animate-spin" />
                                                ) : (
                                                    <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
                                                )}
                                                <input
                                                    type="text"
                                                    placeholder="Ketik produk atau barcode..."
                                                    value={item.keyword}
                                                    onChange={(e) => handleKeywordChange(index, e.target.value)}
                                                    onFocus={() => handleItemChange(index, 'isDropdownOpen', true)}
                                                    onBlur={() => handleBlurDropdown(index)}
                                                    onKeyDown={(e) => handleKeyDown(e, index)}
                                                    className={`w-full pl-8 pr-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                                                        !item.produk_id && item.keyword.length > 0 ? 'border-amber-400 bg-amber-50' : 'border-slate-300'
                                                    }`}
                                                />
                                            </div>
                                            
                                            {item.isDropdownOpen && item.keyword.length >= 2 && (
                                                <ul 
                                                    ref={el => dropdownRefs.current[index] = el}
                                                    className="absolute z-20 left-4 right-4 mt-1 bg-white border border-slate-200 rounded-lg shadow-xl max-h-48 overflow-y-auto"
                                                >
                                                    {item.isLoadingSearch ? (
                                                        <li className="px-4 py-3 text-slate-500 text-sm italic text-center">Mencari di database...</li>
                                                    ) : item.searchResults.length === 0 ? (
                                                        <li className="px-4 py-3 text-slate-500 text-sm italic text-center">Produk tidak ditemukan</li>
                                                    ) : (
                                                        item.searchResults.map((p, pIndex) => (
                                                            <li 
                                                                key={p.id} 
                                                                onClick={() => handleSelectProduct(index, p)}
                                                                onMouseEnter={() => handleItemChange(index, 'focusedIndex', pIndex)}
                                                                className={`px-4 py-2 cursor-pointer border-b border-slate-50 last:border-0 flex flex-col transition-colors ${
                                                                    item.focusedIndex === pIndex ? 'bg-emerald-100' : 'hover:bg-emerald-50'
                                                                }`}
                                                            >
                                                                <span className="font-semibold text-slate-800">{p.deskripsi}</span>
                                                                <span className="text-xs text-emerald-600 font-mono">Kode: {p.kode} | Harga Beli: {formatRupiah(p.harga_beli)}</span>
                                                            </li>
                                                        ))
                                                    )}
                                                </ul>
                                            )}
                                            {!item.produk_id && item.keyword && !item.isDropdownOpen && !item.isLoadingSearch && (
                                                <div className="text-[10px] text-amber-600 mt-1 font-medium">*Harap pilih produk dari dropdown</div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            <input
                                                type="text" 
                                                inputMode="numeric"
                                                required
                                                value={item.harga_beli}
                                                onChange={(e) => handleNumberChange(index, 'harga_beli', e.target.value)}
                                                onKeyDown={(e) => handleInputKeyDown(e, index)}
                                                className="w-full px-3 py-2 text-right border border-slate-300 rounded focus:outline-none focus:border-emerald-500 font-medium"
                                            />
                                        </td>
                                        <td className="px-4 py-3">
                                            <input
                                                type="text" 
                                                inputMode="numeric"
                                                required
                                                value={item.jumlah}
                                                onChange={(e) => handleNumberChange(index, 'jumlah', e.target.value)}
                                                onKeyDown={(e) => handleInputKeyDown(e, index)}
                                                className="w-full px-3 py-2 text-center border border-slate-300 rounded focus:outline-none focus:border-emerald-500 font-medium"
                                            />
                                        </td>
                                        <td className="px-4 py-3 text-right font-bold text-slate-800 pt-5">
                                            {formatRupiah((item.jumlah || 0) * (item.harga_beli || 0))}
                                        </td>
                                        <td className="px-4 py-3 text-center pt-5">
                                            <button 
                                                type="button" 
                                                onClick={() => handleRemoveItem(index)}
                                                disabled={items.length === 1}
                                                className="p-2 text-red-500 hover:bg-red-50 rounded disabled:opacity-30 transition-colors"
                                            >
                                                <FaTrash />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    
                    <button 
                        type="button" 
                        onClick={handleAddItem}
                        className="mt-4 flex items-center gap-2 text-sm bg-slate-100 text-slate-700 hover:bg-slate-200 px-4 py-2 rounded-lg font-medium transition-colors border border-slate-200 shadow-sm"
                    >
                        <FaPlus /> Tambah Baris Transaksi
                    </button>
                </div>

                <div className="p-6 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row justify-between items-center gap-4">
                    <div>
                        <p className="text-sm text-slate-500 font-medium">Grand Total Pengeluaran</p>
                        <p className="text-3xl font-black text-emerald-600 tracking-tight">{formatRupiah(grandTotal)}</p>
                    </div>
                    <div className="flex gap-3 w-full sm:w-auto">
                        <button 
                            type="button" 
                            onClick={onClose}
                            className="flex-1 sm:flex-none px-6 py-2.5 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-100 font-medium transition-colors"
                        >
                            Batal
                        </button>
                        <button 
                            onClick={handleSubmit}
                            disabled={loading}
                            className="flex-1 sm:flex-none px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white rounded-lg font-bold transition-colors shadow-lg hover:shadow-xl disabled:shadow-none"
                        >
                            {loading ? 'Menyimpan Data...' : 'Simpan Transaksi & Restok'}
                        </button>
                    </div>
                </div>

            </div>
        </div>
    );
}