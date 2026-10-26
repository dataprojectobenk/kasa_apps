<?php

namespace App\Http\Controllers\BWA;

use App\Helpers\CodeGenerator;
use App\Http\Controllers\Controller;
use App\Models\Santri;
use App\Models\Transaksi;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class PosApiController extends Controller
{
    public function index(Request $request)
    {
        $query = Santri::query()->select([
            "id",
            "nis",
            "nama"
        ]);

        if ($request->filled('nis')) {
            $query->where('nis', $request->nis);
        }

        $query->with([
            'transaksi' => function ($q) use ($request) {
                if ($request->filled('tanggal')) {
                    $q->whereDate('tanggal', $request->tanggal);
                } elseif ($request->filled('start_date') && $request->filled('end_date')) {
                    $q->whereBetween('tanggal', [
                        $request->start_date . ' 00:00:00',
                        $request->end_date . ' 23:59:59'
                    ]);
                } else {
                    // Default batasi transaksi 50 terbaru untuk mencegah memory exhaustion
                    $q->latest('tanggal')->limit(50);
                }
                $q->select('id', 'santri_id', 'kode_trx', 'tanggal', 'total', 'keterangan_insidental', 'saldo_akhir');
            }
        ]);

        if ($request->has('per_page') || $request->has('page')) {
            $hasil = $query->paginate((int) $request->input('per_page', 50));
        } else {
            // Aman untuk legacy client: tetap return array namun dibatasi agar RAM tidak habis
            $hasil = $query->limit((int) $request->input('limit', 150))->get();
        }

        return response()->json($hasil);
    }

    public function show(int $nis)
    {
        $santri = Santri::where("nis", $nis)
            ->with(["transaksi" => function ($query) {
                $query->latest('tanggal')->limit(100);
            }])
            ->select([
                "id",
                "nis",
                "nama",
                "tingkat_kelas",
                "saldo",
                "limit_trx"
            ])->first();

        if (!$santri) {
            return response()->json(['message' => 'Santri tidak ditemukan'], 404);
        }

        // Kalkulasi limit & status keuangan real-time
        $belanjaHariIni = (float) Transaksi::where('santri_id', $santri->id)
            ->whereDate('tanggal', Carbon::today())
            ->where('status', 'PAID')
            ->where('jenis_transaksi', '!=', 'TARIK_TUNAI')
            ->sum('total');

        $limitHarian = (float) ($santri->limit_trx ?? 20000);
        $sisaLimit = max(0, $limitHarian - $belanjaHariIni);
        $saldo = (float) $santri->saldo;
        $isHutang = $saldo < 0;

        $santri->belanja_hari_ini = $belanjaHariIni;
        $santri->sisa_limit_hari_ini = $sisaLimit;
        $santri->is_hutang = $isHutang;
        $santri->nominal_hutang = $isHutang ? abs($saldo) : 0;

        return response()->json($santri);
    }
    public function showByDate(int $nis, string $tgl)
    {
        $santri = Santri::where("nis", $nis)
            ->with([
                "transaksi" => function ($query) use ($tgl) {
                    $query->whereDate("tanggal", $tgl);
                }
            ])
            ->select([
                "id",
                "nis",
                "nama" 
            ])->first();
        return response()->json($santri);
    }
    public function transaksiByDate(string $tgl)
    {
        $transaksi = Transaksi::whereDate("tanggal", $tgl)
            ->with("santri:id,nis,nama")
            ->select(['id', 'kode_trx', 'tanggal', 'santri_id', 'total', 'keterangan_insidental'])
            ->get();
        return response()->json($transaksi);
    }

    public function postTransaksi(Request $request)
    {
        $request->validate([
            'nis' => 'required|exists:santris,nis',
            'nominal' => 'required|numeric|min:100',
            'trx_date' => 'nullable|date',
            'keterangan' => 'required|string',
            'jenis_transaksi' => 'nullable|in:BELANJA,TARIK_TUNAI',
            'pin_otorisasi' => 'nullable|string'
        ]);

        $santri = Santri::where('nis', $request->input('nis'))->firstOrFail();
        $nominal = (float) $request->input('nominal');
        $trxDate = $request->filled('trx_date') ? $request->input('trx_date') : now();
        $isTarikTunai = strtoupper($request->input('jenis_transaksi', 'BELANJA')) === 'TARIK_TUNAI';

        // SKENARIO 1: TARIK TUNAI KEBUTUHAN MENDESAK (UANG SAKU/DARURAT)
        if ($isTarikTunai) {
            $pinRahasia = env('PIN_INSIDENTAL', '123456');
            if ($request->input('pin_otorisasi') !== $pinRahasia) {
                return response()->json([
                    'status' => false,
                    'pesan' => 'PIN Otorisasi salah! Penarikan saldo tunai ditolak.'
                ], 403);
            }

            try {
                DB::beginTransaction();

                // Potong saldo (diizinkan saldo minus sebagai hutang ke pesantren)
                $santri->decrement('saldo', $nominal);
                $saldoSisa = (float) $santri->fresh()->saldo;
                $isHutang = $saldoSisa < 0;

                $kodeTrx = CodeGenerator::transaksiKodeGenerator('WD', Transaksi::class, 'kode_trx', 4);

                $transaksi = Transaksi::create([
                    'kode_trx' => $kodeTrx,
                    'santri_id' => $santri->id,
                    'pengguna_id' => Auth::id() ?? 1,
                    'total' => $nominal,
                    'saldo_akhir' => $saldoSisa,
                    'status' => 'PAID',
                    'tanggal' => $trxDate,
                    'jenis_transaksi' => 'TARIK_TUNAI',
                    'is_insidental' => true,
                    'keterangan_insidental' => $request->input('keterangan'),
                ]);

                DB::commit();

                $pesanSukses = $isHutang
                    ? 'Penarikan kebutuhan mendesak berhasil! Saldo minus Rp ' . number_format(abs($saldoSisa), 0, ',', '.') . ' (Tercatat sebagai hutang santri ke pesantren).'
                    : 'Penarikan saldo tunai berhasil diproses!';

                return response()->json([
                    'status' => true,
                    'pesan' => $pesanSukses,
                    'is_hutang' => $isHutang,
                    'data' => [
                        'transaksi' => $transaksi,
                        'sisa_saldo' => $saldoSisa,
                        'is_hutang' => $isHutang,
                        'nominal_hutang' => $isHutang ? abs($saldoSisa) : 0,
                    ]
                ], 201);
            } catch (\Throwable $th) {
                DB::rollBack();
                return response()->json([
                    'status' => false,
                    'pesan' => 'Terjadi kesalahan sistem saat memproses penarikan saldo.',
                    'error' => $th->getMessage()
                ], 500);
            }
        }

        // SKENARIO 2: BELANJA KANTIN VIA BWA (TOTAL BELANJA SAJA)
        // A. Cek Saldo Mencukupi (Belanja kantin dilarang menghasilkan saldo minus)
        if ($santri->saldo < $nominal) {
            return response()->json([
                'status' => false,
                'pesan' => 'Transaksi ditolak! Saldo santri tidak mencukupi untuk belanja. Saldo saat ini: Rp ' . number_format($santri->saldo, 0, ',', '.'),
                'error_code' => 'INSUFFICIENT_BALANCE',
                'data' => [
                    'saldo_saat_ini' => (float) $santri->saldo,
                    'nominal_diminta' => $nominal,
                ]
            ], 400);
        }

        // B. Cek Limit Belanja Harian Mutlak
        $trxDateCarbon = Carbon::parse($trxDate);
        $pemakaianHariIni = (float) Transaksi::where('santri_id', $santri->id)
            ->whereDate('tanggal', $trxDateCarbon)
            ->where('status', 'PAID')
            ->where('jenis_transaksi', '!=', 'TARIK_TUNAI')
            ->sum('total');

        $limitHarian = (float) ($santri->limit_trx ?? 20000);
        $sisaLimit = max(0, $limitHarian - $pemakaianHariIni);

        if ($nominal > $sisaLimit) {
            return response()->json([
                'status' => false,
                'pesan' => 'Transaksi ditolak! Total belanja melebihi sisa limit harian santri. Sisa kuota hari ini: Rp ' . number_format($sisaLimit, 0, ',', '.'),
                'error_code' => 'OVERLIMIT',
                'data' => [
                    'limit_harian' => $limitHarian,
                    'belanja_hari_ini' => $pemakaianHariIni,
                    'sisa_limit_hari_ini' => $sisaLimit,
                    'nominal_diminta' => $nominal,
                ]
            ], 400);
        }

        // Simpan Transaksi Belanja BWA
        try {
            DB::beginTransaction();

            $santri->decrement('saldo', $nominal);
            $saldoSisa = (float) $santri->fresh()->saldo;

            $transaksi = Transaksi::create([
                'santri_id' => $santri->id,
                'pengguna_id' => Auth::id() ?? 1,
                'total' => $nominal,
                'saldo_akhir' => $saldoSisa,
                'status' => 'PAID',
                'tanggal' => $trxDate,
                'jenis_transaksi' => 'BELANJA',
                'is_insidental' => true,
                'keterangan_insidental' => $request->input('keterangan')
            ]);

            $santri->increment('total_trx', $nominal);
            DB::commit();

            return response()->json([
                'status' => true,
                'pesan' => 'Transaksi belanja BWA berhasil diproses!',
                'data' => [
                    'transaksi' => $transaksi,
                    'sisa_saldo' => $saldoSisa,
                    'limit_harian' => $limitHarian,
                    'belanja_hari_ini' => $pemakaianHariIni + $nominal,
                    'sisa_limit_hari_ini' => max(0, $sisaLimit - $nominal),
                ]
            ], 201);
        } catch (\Throwable $th) {
            DB::rollBack();
            return response()->json(['status' => false, 'pesan' => 'Terjadi kesalahan sistem.', 'error' => $th->getMessage()], 500);
        }
    }
}
