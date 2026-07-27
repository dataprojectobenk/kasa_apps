<?php

namespace App\Http\Controllers;

use App\Helpers\CodeGenerator;
use App\Models\Produk;
use Illuminate\Http\Request;

class ProdukController extends Controller
{
    public function index(Request $request)
    {
        // return response()->json($request->input("cari"));
        $produk = new Produk();
        if ($request->has("cari")) {
            $produk = $produk->where("deskripsi", "like", "%" . $request->input("cari") . "%")->orWhere('kode', 'like', '%' . $request->input('cari') . '%');
        }
        $produk = $produk->paginate(10);
        return response()->json(['status' => 'true', 'data' => $produk]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'deskripsi' => 'required',
            'harga_beli' => 'required',
            'harga_jual' => 'required',
        ]);

        $request->merge([
            'kode' => CodeGenerator::produkKodeGenerator(4),
            'stok' => $request->input('stok', 0)
        ]);

        $produk = Produk::create($request->all());
        return response()->json(['status' => 'true', 'data' => $produk, 'message' => 'Produk berhasil ditambahkan'], 201);
    }

    public function update(Request $request, Produk $produk)
    {
        $produk->update($request->all());
        return response()->json(['status' => 'true', 'data' => $produk, 'message' => 'Produk berhasil disimpan'], 201);
    }

    public function destroy(Request $request, Produk $produk)
    {
        $produk = $produk->delete();
        return response()->json(['status' => 'true', 'message' => 'Produk berhasil dihapus']);
    }

    // --- Cari Data Produk untuk Kasir ---
    public function search(Request $request)
    {
        $keyword = $request->query('q');

        if (!$keyword) {
            return response()->json([
                'status' => false,
                'message' => 'Keyword pencarian tidak boleh kosong.'
            ], 400);
        }

        // 1. Pencarian Prioritas (Exact Match): Untuk Barcode Scanner
        $produk = Produk::where('kode', $keyword)->first();

        if ($produk) {
            return response()->json([
                'status' => true,
                'message' => 'Produk ditemukan.',
                'tipe_hasil' => 'exact', // Frontend bisa langsung memasukkan ini ke Keranjang (Cart)
                'data' => [$produk] // Tetap dibungkus array agar struktur data seragam saat diolah React
            ]);
        }

        // 2. Pencarian Alternatif (Partial Match): Jika Kasir mengetik nama barang manual
        $produks = Produk::where('deskripsi', 'like', "%{$keyword}%")
            ->limit(10)
            ->get();

        if ($produks->isNotEmpty()) {
            return response()->json([
                'status' => true,
                'message' => 'Produk ditemukan.',
                'tipe_hasil' => 'list', // Frontend harus menampilkan daftar pilihan barang
                'data' => $produks
            ]);
        }

        return response()->json([
            'status' => false,
            'message' => 'Produk tidak ditemukan atau belum terdaftar.'
        ], 404);
    }
}
