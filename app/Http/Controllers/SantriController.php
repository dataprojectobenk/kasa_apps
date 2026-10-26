<?php

namespace App\Http\Controllers;

use App\Models\Santri;
use App\Models\TopupHistory;
use App\Models\Transaksi;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class SantriController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $query = Santri::query();

        // 1. Filter Pencarian Multi-Kolom (Nama, NIS, RFID, Kelas)
        if ($request->filled('cari')) {
            $keyword = trim($request->cari);
            $query->where(function ($q) use ($keyword) {
                $q->where('nama', 'like', "%{$keyword}%")
                    ->orWhere('nis', 'like', "%{$keyword}%")
                    ->orWhere('rfid_tag', 'like', "%{$keyword}%")
                    ->orWhere('tingkat_kelas', 'like', "%{$keyword}%");
            });
        }

        // 2. Sorting Konsisten (Nama Ascending)
        $query->orderBy('nama', 'asc');

        // 3. Ringkasan Rekonsiliasi Bank (Saldo Mengendap)
        $totalSaldoMengendap = (float) Santri::sum('saldo');
        $totalSantriAktif = Santri::count();
        $totalSaldoFiltered = (float) (clone $query)->sum('saldo');

        // 4. Pagination Dinamis (10, 25, 50, 100, atau 'all')
        $perPageParam = $request->query('per_page', 10);
        if ($perPageParam === 'all' || (int)$perPageParam === -1) {
            $totalCount = (clone $query)->count();
            $perPage = $totalCount > 0 ? $totalCount : 10;
        } else {
            $perPage = (int)$perPageParam;
            if ($perPage <= 0 || $perPage > 1000) {
                $perPage = 10;
            }
        }

        $santris = $query->paginate($perPage);

        return response()->json([
            'status' => true,
            'data' => $santris,
            'ringkasan' => [
                'total_saldo_mengendap' => $totalSaldoMengendap,
                'total_santri_aktif' => $totalSantriAktif,
                'total_saldo_filtered' => $totalSaldoFiltered,
            ]
        ]);
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create()
    {
        //
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $request->validate([
            'nis' => 'required',
            'nama' => 'required',
        ]);
        $payload = [
            'password' => Hash::make($request->input('password', 1234)),
            'pin' => Hash::make($request->input('pin', 1234)),
            'saldo' => $request->input('saldo', 0)
        ];
        $request->merge($payload);

        $santri = Santri::create($request->all());
        return response()->json(['status' => true, 'message' => 'Santri berhasil ditambahkan', 'data' => $santri], 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        //
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(string $id)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, int $id)
    {
        $santri = Santri::find($id);

        if (!$santri) {
            return response()->json(['status' => false, 'message' => 'Data santri tidak ditemukan.'], 404);
        }

        // Validasi: NIS dan RFID harus unik, kecuali untuk ID santri ini sendiri
        $request->validate([
            'nis' => 'required|unique:santris,nis,' . $id,
            'nama' => 'required|string|max:255',
            'limit_trx' => 'required|numeric|min:0',
            'rfid_tag' => 'nullable|unique:santris,rfid_tag,' . $id,
        ]);

        $santri->nis = $request->nis;
        $santri->nama = $request->nama;
        $santri->rfid_tag = $request->rfid_tag;
        $santri->limit_trx = $request->limit_trx;
        $santri->tingkat_kelas = $request->tingkat_kelas ?? 0;

        // Hanya update PIN jika form PIN diisi (tidak kosong)
        if ($request->filled('pin')) {
            $santri->pin = bcrypt($request->pin);
        }

        // Hanya update Password jika form Password diisi (tidak kosong)
        if ($request->filled('password')) {
            $santri->password = bcrypt($request->password);
        }

        $santri->save();

        return response()->json([
            'status' => true,
            'message' => 'Data santri berhasil diperbarui.',
            'data' => $santri
        ]);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(int $id)
    {
        $santri = Santri::find($id);

        if (!$santri) {
            return response()->json(['status' => false, 'message' => 'Data santri tidak ditemukan.'], 404);
        }

        // BEST PRACTICE: Cek apakah santri punya relasi transaksi atau topup.
        // Jika pakai hard-delete, ini akan error constraint (atau data historis hilang).
        // Untuk sistem POS, sangat disarankan menggunakan SoftDeletes di Laravel.
        // Asumsi sementara: kita hapus paksa.

        try {
            $santri->delete();
            return response()->json([
                'status' => true,
                'message' => 'Data santri berhasil dihapus.'
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Gagal menghapus! Santri ini mungkin sudah memiliki riwayat transaksi/topup.'
            ], 500);
        }
    }

    public function login(Request $request)
    {
        $request->validate([
            'nis' => 'required',
            'password' => 'required',
        ]);

        $santri = Santri::where('nis', $request->input('nis'))->first();
        if (!$santri)
            return response()->json(['status' => false, 'message' => 'NIS tidak terdaftar'], 401);

        if (Hash::check($request->password, $santri->password)) {

            $santri->tokens()->delete();
            $token = $santri->createToken("user-santri", ["santri"])->plainTextToken;
            return response()->json([
                'status' => true,
                'data' => [
                    'token' => $token,
                    'user' => $santri,
                ]
            ]);
        }
        return response()->json(['status' => false, 'message' => 'Password tidak sesuai']);
    }
    public function logout(Request $request)
    {
        $request->user()->tokens()->delete();
        return response()->json(['status' => true, 'message' => 'Berhasil logout']);
    }

    public function topup(Request $request, int $id)
    {
        // 1. Validasi Input
        $request->validate([
            'nominal' => 'required|numeric|min:1000', // Minimal topup Rp 1.000
        ], [
            'nominal.required' => 'Nominal top up tidak boleh kosong.',
            'nominal.numeric' => 'Nominal harus berupa angka.',
            'nominal.min' => 'Nominal top up minimal Rp 1.000.',
        ]);

        // 2. Cari Data Santri
        $santri = Santri::find($id);

        if (!$santri) {
            return response()->json([
                'status' => false,
                'pesan' => 'Data santri tidak ditemukan.'
            ], 404);
        }

        // 3. Eksekusi Database Transaction (Penting untuk keamanan finansial)
        try {
            DB::beginTransaction();

            // 1. Tambahkan nominal ke saldo santri terlebih dahulu
            $santri->increment('saldo', $request->nominal);

            // 2. Ambil nilai saldo terbaru yang sudah di-update
            $saldoBaru = $santri->fresh()->saldo;

            // 3. Catat ke history beserta saldo akhirnya
            $topup = TopupHistory::create([
                'santri_id' => $santri->id,
                'pengguna_id' => Auth::id(),
                'tanggal' => now(),
                'nominal' => $request->nominal,
                'saldo_akhir' => $saldoBaru, // <-- FITUR BARU
                'status' => 'Berhasil'
            ]);
            DB::commit();

            return response()->json([
                'status' => true,
                'message' => 'Top Up saldo berhasil sebesar Rp ' . number_format($request->nominal, 0, ',', '.'),
                'data' => [
                    'id_santri' => $santri->id,
                    'nama' => $santri->nama,
                    'saldo_baru' => $santri->fresh()->saldo, // Ambil nilai saldo terbaru
                    'id_transaksi_topup' => $topup->id
                ]
            ], 200);

        } catch (\Exception $e) {
            // Jika ada gagal di tengah jalan, batalkan semua perubahan
            DB::rollBack();

            return response()->json([
                'status' => false,
                'message' => 'Terjadi kesalahan sistem saat memproses Top Up.',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Lampirkan informasi kalkulasi limit harian & status keuangan terkini santri.
     */
    private function attachLimitInfo(Santri $santri): Santri
    {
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

        return $santri;
    }

    // --- Cari Data Santri untuk Kasir ---
    public function search(Request $request)
    {
        $keyword = $request->query('q');

        if (!$keyword) {
            return response()->json([
                'status' => false,
                'message' => 'Keyword pencarian tidak boleh kosong.'
            ], 400);
        }

        // 1. Pencarian Prioritas (Exact Match): Untuk Scanner RFID atau ketik NIS
        // Menggunakan first() karena RFID dan NIS bersifat unik (hanya 1 orang)
        $santri = Santri::where('rfid_tag', $keyword)
            ->orWhere('nis', $keyword)
            ->first();


        if ($santri) {
            $santri = $this->attachLimitInfo($santri);
            return response()->json([
                'status' => true,
                'message' => 'Santri ditemukan.',
                'tipe_hasil' => 'exact', // Penanda untuk frontend bahwa ini hasil scan langsung
                'data' => $santri
            ]);
        }

        // 2. Pencarian Alternatif (Partial Match): Jika Kasir mengetik nama manual
        // Menggunakan get() karena bisa mengembalikan lebih dari 1 orang dengan nama mirip
        $santriByName = Santri::where('nama', 'like', "%{$keyword}%")
            ->limit(10) // Batasi 10 agar respons API tetap ringan
            ->get();

        if ($santriByName->isNotEmpty()) {
            $santriByName->transform(fn ($s) => $this->attachLimitInfo($s));
            return response()->json([
                'status' => true,
                'message' => 'Santri ditemukan berdasarkan nama.',
                'tipe_hasil' => 'list', // Penanda untuk frontend untuk menampilkan dropdown/modal pilihan
                'data' => $santriByName
            ]);
        }

        // Jika tidak ketemu sama sekali
        return response()->json([
            'status' => false,
            'message' => 'Data santri tidak ditemukan.'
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
                // Lewati jika NIS atau Nama kosong
                if (empty($row['nis']) || empty($row['nama'])) {
                    continue;
                }

                $santri = Santri::updateOrCreate(
                    ['nis' => $row['nis']], // Cari berdasarkan NIS
                    [
                        'tingkat_kelas' => $row['tingkat_kelas'] ?? null,
                        'nama' => $row['nama'],
                        'saldo' => $row['saldo'] ?? 0,
                        'limit_trx' => $row['limit_trx'] ?? 20000,
                    ]
                );

                // Buatkan password default (berupa NIS) jika ini adalah santri baru
                if ($santri->wasRecentlyCreated) {
                    $santri->password = Hash::make("password");
                    $santri->pin = Hash::make("123456");
                    $santri->save();
                }
            }

            DB::commit();
            return response()->json([
                'status' => true,
                'message' => 'Data santri berhasil diimpor dan disinkronisasi.'
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'status' => false,
                'message' => 'Terjadi kesalahan saat menyimpan data: ' . $e->getMessage()
            ], 500);
        }
    }

    public function cancelTopup(int $id)
    {
        DB::beginTransaction();
        try {
            // 1. Cari data topup
            $topup = TopupHistory::findOrFail($id);

            // 2. Cegah pembatalan ganda
            if ($topup->status === 'Dibatalkan') {
                return response()->json([
                    'status' => false,
                    'message' => 'Transaksi Top Up ini sudah dibatalkan sebelumnya.'
                ], 400);
            }

            $santri = Santri::findOrFail($topup->santri_id);

            // 3. Validasi Keamanan: Pastikan saldo cukup untuk ditarik kembali
            if ($santri->saldo < $topup->nominal) {
                return response()->json([
                    'status' => false,
                    'message' => 'Gagal dibatalkan! Saldo santri saat ini (' . $santri->saldo . ') kurang dari nominal top up (' . $topup->nominal . '). Santri mungkin sudah menggunakan sebagian saldonya.'
                ], 400);
            }

            // 4. Tarik kembali saldo santri
            $santri->decrement('saldo', $topup->nominal);

            // 5. Ubah status transaksi menjadi Dibatalkan
            $topup->update([
                'status' => 'Dibatalkan',
                // Opsional: Anda bisa menambahkan kolom 'keterangan_batal' jika ada
            ]);

            DB::commit();
            return response()->json([
                'status' => true,
                'message' => 'Top Up berhasil dibatalkan. Saldo santri telah dikurangi.'
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'status' => false,
                'message' => 'Terjadi kesalahan sistem: ' . $e->getMessage()
            ], 500);
        }
    }

    public function riwayatTopup(Request $request)
    {
        // Panggil history beserta data santri dan siapa admin yang melayani
        $query = TopupHistory::with(['santri:id,nis,nama,tingkat_kelas', 'pengguna:id,nama'])
            ->latest('created_at'); // Urutkan dari yang terbaru

        // 1. Filter Status
        if ($request->filled('status') && $request->status !== 'Semua') {
            $query->where('status', $request->status);
        }

        // 2. Filter Rentang Tanggal
        if ($request->filled('start_date') && $request->filled('end_date')) {
            // Tambahkan waktu 23:59:59 pada end_date agar mencakup satu hari penuh
            $query->whereBetween('tanggal', [
                $request->start_date . ' 00:00:00',
                $request->end_date . ' 23:59:59'
            ]);
        }

        // 3. Filter Pencarian (NIS / Nama Santri)
        if ($request->filled('cari')) {
            $cari = $request->cari;
            $query->whereHas('santri', function ($q) use ($cari) {
                $q->where('nama', 'like', "%{$cari}%")
                    ->orWhere('nis', 'like', "%{$cari}%");
            });
        }

        // Pagination 15 data per halaman
        $topups = $query->paginate(15);

        return response()->json([
            'status' => true,
            'data' => $topups
        ]);
    }

    public function getForPrint(Request $request)
    {
        $query = Santri::query();

        // Jika dikirim list ID spesifik (misal dari checkbox yang dipilih)
        if ($request->filled('ids')) {
            $ids = explode(',', $request->ids);
            $query->whereIn('id', $ids);
        } 
        // Jika difilter berdasarkan kelas
        elseif ($request->filled('kelas') && $request->kelas !== 'Semua') {
            $query->where('tingkat_kelas', $request->kelas);
        }

        // Pencarian opsional
        if ($request->filled('search')) {
            $query->where(function($q) use ($request) {
                $q->where('nama', 'like', '%' . $request->search . '%')
                  ->orWhere('nis', 'like', '%' . $request->search . '%');
            });
        }

        $santris = $query->orderBy('tingkat_kelas')->orderBy('nama')->get();

        return response()->json([
            'status' => true,
            'data' => $santris
        ]);
    }
}