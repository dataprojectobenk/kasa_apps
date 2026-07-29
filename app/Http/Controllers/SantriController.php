<?php

namespace App\Http\Controllers;

use App\Models\Santri;
use App\Models\TopupHistory;
use App\Models\User;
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
        $user = new Santri();
        // cek if search
        if ($request->has("cari")) {
            $user = $user->where('nama', 'like', '%' . $request->cari . '%');
        }
        return response()->json(['status' => true, 'data' => $user->paginate(10)]);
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
            'saldo'=> $request->input('saldo',0)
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

            // A. Catat ke tabel topup_histories
            $topup = TopupHistory::create([
                'santri_id' => $santri->id,
                'pengguna_id' => Auth::id(), // ID Admin/Kasir dari token JWT/Sanctum
                'tanggal' => now(),
                'nominal' => $request->nominal,
                'status' => 'Berhasil' // Sesuai tipe data varchar di ERD
            ]);

            // B. Tambahkan nominal ke saldo santri
            // increment() adalah fungsi bawaan Laravel yang sangat aman untuk race-condition
            $santri->increment('saldo', $request->nominal);

            // Jika semua berhasil, simpan permanen ke database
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
}
