<?php

namespace App\Http\Controllers;

use App\Helpers\CodeGenerator;
use App\Models\Produk;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ProdukController extends Controller
{
    public function index(Request $request)
    {
        $query = Produk::query();
        if ($request->filled("cari")) {
            $cari = trim($request->input("cari"));
            $query->where(function ($q) use ($cari) {
                $q->where("deskripsi", "like", "%" . $cari . "%")
                  ->orWhere('kode', 'like', '%' . $cari . '%')
                  ->orWhere('barcode', 'like', '%' . $cari . '%');
            });
        }
        $produk = $query->latest('id')->paginate(10);
        return response()->json(['status' => 'true', 'data' => $produk]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'deskripsi' => 'required|string|max:255',
            'harga_beli' => 'required|numeric|min:0',
            'harga_jual' => 'required|numeric|min:0',
            'barcode' => 'nullable|string|max:64|unique:produks,barcode',
            'stok' => 'nullable|integer|min:0',
            'bebas_limit' => 'nullable|boolean',
        ], [
            'barcode.unique' => 'Barcode kemasan pabrik ini sudah terdaftar pada produk lain.',
        ]);

        $barcode = $request->filled('barcode') ? trim($request->input('barcode')) : null;

        $request->merge([
            'kode' => CodeGenerator::produkKodeGenerator(4),
            'barcode' => $barcode,
            'stok' => $request->input('stok', 0),
            'bebas_limit' => $request->boolean('bebas_limit'),
        ]);

        $produk = Produk::create($request->all());
        return response()->json(['status' => 'true', 'data' => $produk, 'message' => 'Produk berhasil ditambahkan'], 201);
    }

    public function update(Request $request, Produk $produk)
    {
        $request->validate([
            'deskripsi' => 'required|string|max:255',
            'harga_beli' => 'required|numeric|min:0',
            'harga_jual' => 'required|numeric|min:0',
            'barcode' => 'nullable|string|max:64|unique:produks,barcode,' . $produk->id,
            'stok' => 'nullable|integer|min:0',
            'bebas_limit' => 'nullable|boolean',
        ], [
            'barcode.unique' => 'Barcode kemasan pabrik ini sudah terdaftar pada produk lain.',
        ]);

        $data = $request->all();
        $data['barcode'] = $request->filled('barcode') ? trim($request->input('barcode')) : null;
        $data['bebas_limit'] = $request->boolean('bebas_limit');

        $produk->update($data);
        return response()->json(['status' => 'true', 'data' => $produk, 'message' => 'Produk berhasil disimpan'], 200);
    }

    public function destroy(Request $request, Produk $produk)
    {
        $produk = $produk->delete();
        return response()->json(['status' => 'true', 'message' => 'Produk berhasil dihapus']);
    }

    // --- Cari Data Produk untuk Kasir (Scan Barcode Pabrik, Scan Kode, atau Ketik Nama) ---
    public function search(Request $request)
    {
        $keyword = trim($request->query('q', ''));

        if (!$keyword) {
            return response()->json([
                'status' => false,
                'message' => 'Keyword pencarian tidak boleh kosong.'
            ], 400);
        }

        // 1. Pencarian Prioritas (Exact Match): Scan Barcode Kemasan Pabrik ATAU Kode Internal Sistem
        $produk = Produk::where('barcode', $keyword)
            ->orWhere('kode', $keyword)
            ->first();

        if ($produk) {
            return response()->json([
                'status' => true,
                'message' => 'Produk ditemukan.',
                'tipe_hasil' => 'exact', // Frontend kasir langsung memasukkan ini ke Keranjang (Cart)
                'data' => [$produk]
            ]);
        }

        // 2. Pencarian Alternatif (Partial Match): Jika Kasir mengetik nama barang manual atau potongan kode/barcode
        $produks = Produk::where(function ($q) use ($keyword) {
            $q->where('deskripsi', 'like', "%{$keyword}%")
              ->orWhere('kode', 'like', "%{$keyword}%")
              ->orWhere('barcode', 'like', "%{$keyword}%");
        })
            ->limit(10)
            ->get();

        if ($produks->isNotEmpty()) {
            return response()->json([
                'status' => true,
                'message' => 'Produk ditemukan.',
                'tipe_hasil' => 'list', // Frontend menampilkan daftar pilihan barang
                'data' => $produks
            ]);
        }

        return response()->json([
            'status' => false,
            'message' => 'Produk tidak ditemukan atau belum terdaftar.'
        ], 404);
    }

    public function importJson(Request $request)
    {
        $request->validate([
            'data' => 'required|array'
        ]);
        $data = $request->input('data');

        DB::beginTransaction();
        try {
            foreach ($data as $row) {
                if (empty($row['deskripsi'])) {
                    continue;
                }

                $barcode = !empty($row['barcode']) ? trim((string)$row['barcode']) : null;

                // Cari produk yang sudah ada berdasarkan barcode (jika ada) atau deskripsi
                $existingQuery = Produk::query();
                if ($barcode) {
                    $existingQuery->where('barcode', $barcode);
                } else {
                    $existingQuery->where('deskripsi', $row['deskripsi']);
                }
                $produk = $existingQuery->first();

                if (!$produk) {
                    $kode = CodeGenerator::produkKodeGenerator(4);
                    Produk::create([
                        'kode' => $kode,
                        'barcode' => $barcode,
                        'deskripsi' => $row['deskripsi'],
                        'harga_beli' => $row['harga_beli'] ?? 0,
                        'harga_jual' => $row['harga_jual'] ?? 0,
                        'stok' => $row['stok'] ?? 0
                    ]);
                } else {
                    $produk->update([
                        'barcode' => $barcode ?? $produk->barcode,
                        'deskripsi' => $row['deskripsi'],
                        'harga_beli' => $row['harga_beli'] ?? $produk->harga_beli,
                        'harga_jual' => $row['harga_jual'] ?? $produk->harga_jual,
                        'stok' => $row['stok'] ?? $produk->stok
                    ]);
                }
            }

            DB::commit();
            return response()->json([
                'status' => true,
                'message' => 'Data produk berhasil diimpor dan disinkronisasi.'
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'status' => false,
                'message' => 'Terjadi kesalahan saat menyimpan data: ' . $e->getMessage()
            ], 500);
        }
    }
}
