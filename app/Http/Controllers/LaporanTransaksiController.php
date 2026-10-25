<?php

namespace App\Http\Controllers;

use App\Models\Transaksi;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class LaporanTransaksiController extends Controller
{
    public function index(Request $request)
    {
        $user = Auth::user();

        // Mulai query dengan eager loading untuk efisiensi database (N+1 Problem teratasi)
        $query = Transaksi::with(['santri:id,nama,nis', 'pengguna:id,nama']);

        // Jika yang login adalah Kasir, paksa hanya melihat transaksinya sendiri
        if ($user->role === 'k') {
            $query->where('pengguna_id', $user->id);
        }

        // --- FILTERING ---
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('kode_trx', 'like', "%{$search}%")
                    ->orWhere('keterangan_insidental', 'like', "%{$search}%")
                    ->orWhereHas('santri', function ($qSantri) use ($search) {
                        $qSantri->where('nama', 'like', "%{$search}%")
                            ->orWhere('nis', 'like', "%{$search}%");
                    });
            });
        }

        if ($request->filled('jenis_transaksi')) {
            $query->where('jenis_transaksi', $request->jenis_transaksi);
        }

        if ($request->filled('tanggal_awal') && $request->filled('tanggal_akhir')) {
            // Menggunakan whereBetween, pastikan tanggal_akhir mencakup hingga jam 23:59:59
            $query->whereBetween('created_at', [
                $request->tanggal_awal . ' 00:00:00',
                $request->tanggal_akhir . ' 23:59:59'
            ]);
        } elseif ($request->filled('tanggal_awal')) {
            $query->whereDate('created_at', '>=', $request->tanggal_awal);
        } elseif ($request->filled('tanggal_akhir')) {
            $query->whereDate('created_at', '<=', $request->tanggal_akhir);
        }

        // Ambil data dengan paginasi, urutkan dari yang paling baru
        $transaksi = $query->latest()->paginate($request->input('per_page', 10));

        return response()->json([
            'success' => true,
            'message' => 'Data riwayat transaksi berhasil diambil',
            'data' => $transaksi
        ]);
    }

    // Endpoint opsional untuk melihat detail barang apa saja yang dibeli di satu nota
    public function show(int $id)
    {
        $transaksi = Transaksi::with([
            'santri:id,nama,nis,saldo',
            'pengguna:id,nama',
            'detail.produk:id,kode,deskripsi'
        ])->find($id);

        if (!$transaksi) {
            return response()->json(['success' => false, 'message' => 'Transaksi tidak ditemukan'], 404);
        }

        return response()->json([
            'success' => true,
            'data' => $transaksi
        ]);
    }
}