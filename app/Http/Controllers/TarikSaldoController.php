<?php

namespace App\Http\Controllers;

use App\Helpers\CodeGenerator;
use App\Models\Santri;
use App\Models\Transaksi;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class TarikSaldoController extends Controller
{
    /**
     * Eksekusi transaksi penarikan saldo (Tarik Tunai / Uang Saku Santri).
     */
    public function store(Request $request)
    {
        $request->validate([
            'nis' => 'required|exists:santris,nis',
            'nominal' => 'required|numeric|min:1000',
            'keterangan' => 'required|string|max:255',
            'pin_otorisasi' => 'required|string',
        ], [
            'nis.required' => 'NIS santri wajib diisi.',
            'nis.exists' => 'Data santri dengan NIS tersebut tidak ditemukan.',
            'nominal.required' => 'Nominal penarikan wajib diisi.',
            'nominal.numeric' => 'Nominal harus berupa angka valid.',
            'nominal.min' => 'Nominal penarikan minimal Rp 1.000.',
            'keterangan.required' => 'Keterangan keperluan penarikan uang wajib diisi.',
            'pin_otorisasi.required' => 'PIN Otorisasi wajib diisi.',
        ]);

        // Verifikasi PIN Otorisasi
        $pinRahasia = env('PIN_INSIDENTAL', '123456');
        if ($request->pin_otorisasi !== $pinRahasia) {
            return response()->json([
                'status' => false,
                'pesan' => 'PIN Otorisasi salah! Penarikan saldo ditolak.'
            ], 403);
        }

        $santri = Santri::where('nis', $request->nis)->firstOrFail();
        $nominal = (float) $request->nominal;

        DB::beginTransaction();
        try {
            // Potong saldo santri (kebutuhan mendesak diizinkan saldo minus dan tercatat sebagai hutang ke pesantren)
            $santri->decrement('saldo', $nominal);
            $saldoAkhir = (float) $santri->fresh()->saldo;
            $isHutang = $saldoAkhir < 0;

            // Generate kode transaksi penarikan uang saku (WD: Withdrawal)
            $kodeTrx = CodeGenerator::transaksiKodeGenerator('WD', Transaksi::class, 'kode_trx', 4);

            $transaksi = Transaksi::create([
                'kode_trx' => $kodeTrx,
                'santri_id' => $santri->id,
                'pengguna_id' => Auth::id() ?? 1,
                'total' => $nominal,
                'saldo_akhir' => $saldoAkhir,
                'status' => 'PAID',
                'tanggal' => now(),
                'jenis_transaksi' => 'TARIK_TUNAI',
                'is_insidental' => true,
                'keterangan_insidental' => $request->keterangan,
            ]);

            DB::commit();

            $pesanSukses = $isHutang
                ? 'Penarikan kebutuhan mendesak berhasil diproses! Saldo menjadi minus Rp ' . number_format(abs($saldoAkhir), 0, ',', '.') . ' (Tercatat sebagai hutang santri ke pesantren).'
                : 'Penarikan saldo tunai berhasil diproses!';

            return response()->json([
                'status' => true,
                'pesan' => $pesanSukses,
                'is_hutang' => $isHutang,
                'data' => [
                    'transaksi' => $transaksi->load(['santri', 'pengguna']),
                    'sisa_saldo' => $saldoAkhir,
                    'is_hutang' => $isHutang,
                    'nominal_hutang' => $isHutang ? abs($saldoAkhir) : 0,
                ]
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'status' => false,
                'pesan' => 'Terjadi kesalahan sistem saat memproses penarikan saldo.',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Riwayat penarikan saldo lengkap dengan filter pencarian nama, NIS, dan catatan keterangan.
     */
    public function index(Request $request)
    {
        $query = Transaksi::with(['santri:id,nis,nama,tingkat_kelas', 'pengguna:id,nama'])
            ->where('jenis_transaksi', 'TARIK_TUNAI')
            ->orderByDesc('id');

        // Pencarian multi-kolom (Nama, NIS, dan Catatan / Keterangan Penarikan)
        if ($request->filled('cari')) {
            $keyword = trim($request->cari);
            $query->where(function ($q) use ($keyword) {
                $q->where('keterangan_insidental', 'like', "%{$keyword}%")
                  ->orWhere('kode_trx', 'like', "%{$keyword}%")
                  ->orWhereHas('santri', function ($sq) use ($keyword) {
                      $sq->where('nama', 'like', "%{$keyword}%")
                         ->orWhere('nis', 'like', "%{$keyword}%");
                  });
            });
        }

        // Filter rentang tanggal
        if ($request->filled('start_date') && $request->filled('end_date')) {
            $query->whereBetween('tanggal', [
                $request->start_date . ' 00:00:00',
                $request->end_date . ' 23:59:59'
            ]);
        } elseif ($request->filled('start_date')) {
            $query->whereDate('tanggal', '>=', $request->start_date);
        } elseif ($request->filled('end_date')) {
            $query->whereDate('tanggal', '<=', $request->end_date);
        }

        $totalPenarikan = (float) (clone $query)->sum('total');

        $perPageParam = $request->query('per_page', 10);
        if ($perPageParam === 'all' || (int)$perPageParam === -1) {
            $count = (clone $query)->count();
            $perPage = $count > 0 ? $count : 10;
        } else {
            $perPage = (int)$perPageParam;
            if ($perPage <= 0 || $perPage > 500) {
                $perPage = 10;
            }
        }

        $data = $query->paginate($perPage);

        return response()->json([
            'status' => true,
            'data' => $data,
            'total_penarikan' => $totalPenarikan,
        ]);
    }

    /**
     * Tampilkan detail transaksi penarikan saldo (untuk cetak struk).
     */
    public function show(int $id)
    {
        $transaksi = Transaksi::with(['santri', 'pengguna'])
            ->where('jenis_transaksi', 'TARIK_TUNAI')
            ->findOrFail($id);

        return response()->json([
            'status' => true,
            'data' => $transaksi
        ]);
    }
}

