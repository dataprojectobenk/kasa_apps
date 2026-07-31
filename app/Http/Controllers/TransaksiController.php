<?php

namespace App\Http\Controllers;

use App\Helpers\CodeGenerator;
use App\Models\DetailTransaksi;
use App\Models\Produk;
use App\Models\Santri;
use App\Models\Transaksi;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Throwable;

class TransaksiController extends Controller
{
    public function index(Request $request)
    {
        $query = Transaksi::with([
            'santri:id,nis,nama',
            'pengguna:id,nama'
        ]);

        if ($request->filled('tanggal')) {
            $query->whereDate('tanggal', $request->tanggal);
        }

        if ($request->filled('kode')) {
            $query->where('kode_trx', 'like', '%' . $request->kode . '%');
        }

        if ($request->filled('nis')) {
            $query->whereHas('santri', function ($q) use ($request) {
                $q->where('nis', $request->nis);
            });
        }

        if ($request->filled('kasir')) {
            $query->where('pengguna_id', $request->kasir);
        }

        $transaksi = $query
            ->latest()
            ->paginate(
                $request->input('per_page', 10)
            );

        return response()->json($transaksi);
    }
    public function store(Request $request)
    {
        // 1. Validasi Input JSON (Menyesuaikan payload dari React)
        $request->validate([
            'nis' => 'required|exists:santris,nis',
            'items' => 'required|array|min:1',
            'items.*.kode' => 'required|exists:produks,kode',
            'items.*.jumlah' => 'required|integer|min:1',
        ]);

        // Cari data santri berdasarkan NIS
        $santri = Santri::where('nis', $request->nis)->first();

        // 2. Kalkulasi Total Belanja & Cek Stok Produk
        $totalBelanja = 0;
        $detailItems = []; // Array sementara untuk menyimpan data sebelum masuk DB

        foreach ($request->items as $item) {
            // Cari produk berdasarkan Kode Barcode
            $produk = Produk::where('kode', $item['kode'])->first();

            // Validasi ketersediaan stok
            if ($produk->stok < $item['jumlah']) {
                return response()->json([
                    'status' => false,
                    'pesan' => "Stok produk {$produk->deskripsi} tidak mencukupi. Sisa stok: {$produk->stok}"
                ], 400);
            }

            $subtotal = $produk->harga_jual * $item['jumlah'];
            $totalBelanja += $subtotal;

            $detailItems[] = [
                'produk_id' => $produk->id,           // Ambil ID untuk foreign key detail_transaksis
                'harga_beli' => $produk->harga_beli,  // Harga modal untuk laporan
                'harga_jual' => $produk->harga_jual,
                'jumlah' => $item['jumlah'],
            ];
        }

        // 3. Validasi Keuangan: Saldo & Limit Harian Santri
        if ($santri->saldo < $totalBelanja) {
            return response()->json([
                'status' => false,
                'pesan' => 'Saldo santri tidak mencukupi!'
            ], 400);
        }

        // Cek total pemakaian belanja khusus HARI INI
        $pemakaianHariIni = Transaksi::where('santri_id', $santri->id)
            ->whereDate('tanggal', Carbon::today())
            ->sum('total');

        if (($pemakaianHariIni + $totalBelanja) > $santri->limit_trx) {
            return response()->json([
                'status' => false,
                'pesan' => 'Melebihi limit belanja harian! Sisa limit hari ini: Rp ' . number_format($santri->limit_trx - $pemakaianHariIni, 0, ',', '.')
            ], 400);
        }

        // 4. EKSEKUSI DATABASE TRANSACTION (Aman & Atomik)
        try {
            DB::beginTransaction();

            // Buat Kode Transaksi (Misal: TRX-20260727-0001)
            // C. Potong Saldo Santri & Tambahkan Riwayat Total Belanja
            $santri->decrement('saldo', $totalBelanja);
            $saldoSisa = $santri->fresh()->saldo;

            // A. Simpan Header Transaksi Utama
            $transaksi = Transaksi::create([

                'santri_id' => $santri->id,
                'pengguna_id' => Auth::id() ?? 1, // ID Kasir (fallback 1 jika testing tanpa token)
                'total' => $totalBelanja,
                'saldo_akhir' => $saldoSisa,
                'status' => 'PAID',
                'tanggal' => now(),
            ]);

            // B. Simpan Detail Belanja & Kurangi Stok Otomatis
            foreach ($detailItems as $detail) {
                DetailTransaksi::create([
                    'transaksi_id' => $transaksi->id,
                    'produk_id' => $detail['produk_id'],
                    'harga_beli' => $detail['harga_beli'],
                    'harga_jual' => $detail['harga_jual'],
                    'jumlah' => $detail['jumlah'],
                ]);

                // Kurangi stok produk
                Produk::where('id', $detail['produk_id'])->decrement('stok', $detail['jumlah']);
            }


            $santri->increment('total_trx', $totalBelanja); // Akumulasi total transaksi (sepanjang masa)

            DB::commit();

            return response()->json([
                'status' => true,
                'pesan' => 'Transaksi sukses!',
                'data' => [
                    'transaksi' => $transaksi,
                    'sisa_saldo' => $santri->fresh()->saldo // Kirim sisa saldo terbaru untuk di-update di UI kasir
                ]
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'status' => false,
                'pesan' => 'Terjadi kesalahan saat memproses transaksi kasir.',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function show(int $id)
    {
        $transaksi = Transaksi::with([
            'santri',
            'pengguna',
            'detail.produk'
        ])->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $transaksi
        ]);
    }

    public function void(int $id)
    {
        DB::beginTransaction();

        try {

            $transaksi = Transaksi::with('detail.produk')
                ->lockForUpdate()
                ->findOrFail($id);

            if ($transaksi->status === 'VOID') {
                throw new \Exception('Transaksi sudah dibatalkan.');
            }

            $santri = Santri::lockForUpdate()
                ->findOrFail($transaksi->santri_id);

            foreach ($transaksi->detail as $detail) {

                $produk = Produk::lockForUpdate()
                    ->findOrFail($detail->produk_id);

                $produk->increment(
                    'stok',
                    $detail->jumlah
                );
            }

            $santri->increment(
                'saldo',
                $transaksi->total
            );

            $santri->decrement(
                'total_trx',
                $transaksi->total
            );

            $transaksi->update([
                'status' => 'VOID'
            ]);

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Transaksi berhasil dibatalkan.'
            ]);

        } catch (Throwable $e) {

            DB::rollBack();

            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 422);

        }
    }
    public function receipt(int $id)
    {
        $transaksi = Transaksi::with([
            'santri',
            'pengguna',
            'detail.produk'
        ])->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => [
                'kode' => $transaksi->kode_trx,
                'tanggal' => $transaksi->tanggal,
                'kasir' => $transaksi->pengguna->nama,
                'santri' => [
                    'nis' => $transaksi->santri->nis,
                    'nama' => $transaksi->santri->nama
                ],
                'total' => $transaksi->total,
                'status' => $transaksi->status,
                'items' => $transaksi->detail->map(function ($item) {

                    return [
                        'kode' => $item->produk->kode,
                        'produk' => $item->produk->deskripsi,
                        'harga' => $item->harga_jual,
                        'qty' => $item->jumlah,
                        'subtotal' => $item->harga_jual * $item->jumlah
                    ];

                })
            ]
        ]);
    }
}
