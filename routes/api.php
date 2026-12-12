<?php

use App\Http\Controllers\BackupExportController;
use App\Http\Controllers\BWA\PosApiController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\LaporanController;
use App\Http\Controllers\LaporanTransaksiController;
use App\Http\Controllers\PembelianController;
use App\Http\Controllers\PengaturanController;
use App\Http\Controllers\PortalSantriController;
use App\Http\Controllers\ProdukController;
use App\Http\Controllers\SantriController;
use App\Http\Controllers\TarikSaldoController;
use App\Http\Controllers\TransaksiController;
use App\Http\Controllers\UserController;
use App\Http\Middleware\CheckApiKey;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;


Route::prefix('v1')->group(function () {

    // Public Auth dengan rate limiter (maksimal 10 percobaan per menit untuk cegah brute-force)
    Route::post('/admin/login', [UserController::class, 'login'])->middleware('throttle:10,1');
    Route::post('/santri/login', [PortalSantriController::class, 'login'])->middleware('throttle:10,1');

    Route::middleware('auth:sanctum')->group(function () {

        // ===========================
        // Admin
        // ===========================
        Route::middleware('ability:user')->prefix('admin')->group(function () {

            Route::get('/me', [UserController::class, 'me']);

            // --- ROUTE PENCARIAN (Harus diletakkan sebelum route {id}) ---
            Route::get('/santri/search', [SantriController::class, 'search']);
            Route::get('/produk/search', [ProdukController::class, 'search']);
            Route::get('dashboard/stats', [DashboardController::class, 'index']);
            Route::get('laporan/transaksi', [LaporanTransaksiController::class, 'index']);
            Route::get('laporan/transaksi/{id}', [LaporanTransaksiController::class, 'show']);
            Route::get('laporan/bulanan', [LaporanController::class, 'laporanBulanan']);
            Route::get('laporan/topup', [SantriController::class, 'riwayatTopup']);
            Route::get('laporan/neraca-bulanan', [LaporanController::class, 'neracaBulanan']);
            Route::get('laporan/produk-terjual', [LaporanController::class, 'produkTerjual']);
            Route::post('/santri/import-json', [SantriController::class, 'importjson']);
            Route::post('/produk/import-json', [ProdukController::class, 'importjson']);
            Route::get('/santri/print-filter', [SantriController::class, 'getForPrint']);
            Route::post('/users/change-password', [UserController::class, 'changePassword']);

            // Pusat Backup & Export Data
            Route::get('/backup/summary', [BackupExportController::class, 'summary']);
            Route::get('/backup/export', [BackupExportController::class, 'exportData']);
            Route::get('/backup/database-sql', [BackupExportController::class, 'exportSql']);

            // Fitur Khusus Tarik Saldo (Uang Saku) & Laporan
            Route::post('/tarik-saldo', [TarikSaldoController::class, 'store']);
            Route::get('/laporan/tarik-saldo', [TarikSaldoController::class, 'index']);
            Route::get('/tarik-saldo/{id}', [TarikSaldoController::class, 'show']);

            // Pengaturan Sistem & PIN Otorisasi Dinamis (Manager)
            Route::get('/pengaturan/pin-info', [PengaturanController::class, 'getPinInfo']);
            Route::post('/pengaturan/pin-otorisasi', [PengaturanController::class, 'updatePinOtorisasi']);

            Route::apiResource('/users', UserController::class);
            Route::apiResource('/santri', SantriController::class);
            Route::apiResource('/produk', ProdukController::class);
            Route::post('/santri/{id}/topup', [SantriController::class, 'topup']);
            Route::post('/topup/{id}/cancel', [SantriController::class, 'cancelTopup']);
            Route::post('/users/{id}/reset-password', [UserController::class, 'resetPassword']);


            Route::prefix('transaksi')->group(function () {
                Route::get('/', [TransaksiController::class, 'index']);
                Route::post('/', [TransaksiController::class, 'store']);
                Route::get('/summary', [TransaksiController::class, 'summary']);
                Route::get('/{id}', [TransaksiController::class, 'show']);
                Route::post('/{id}/void', [TransaksiController::class, 'void']);
                Route::get('/{id}/receipt', [TransaksiController::class, 'receipt']);
            });

            Route::prefix('pembelian')->group(function () {
                Route::get('/', [PembelianController::class, 'index']);
                Route::post('/', [PembelianController::class, 'store']);
                Route::get('/{id}', [PembelianController::class, 'show']);

                Route::post('/{id}/cancel', [PembelianController::class, 'cancel']);
                Route::get('/{id}/receipt', [PembelianController::class, 'receipt']);
            });


            Route::post('/logout', [UserController::class, 'logout']);

            /* Bwa api  */
            Route::post('/bwa/transaksi', [PosApiController::class, 'postTransaksi']);
            Route::post('/bwa/tarik-saldo', [PosApiController::class, 'postTransaksi']);
        });

        // ===========================
        // Santri
        // ===========================
        Route::middleware('ability:santri')->prefix('santri')->group(function () {
            Route::get('/profile', [PortalSantriController::class, 'profile']);
            Route::get('/saldo', [PortalSantriController::class, 'saldo']);
            Route::get('/transaksi', [PortalSantriController::class, 'history']);
            Route::get('/transaksi/{id}', [PortalSantriController::class, 'showHistory']);
            Route::post('/update-password', [PortalSantriController::class, 'updatePassword']); // Fitur Baru
            Route::post('/logout', [PortalSantriController::class, 'logout']);
            Route::post('/update-limit', [PortalSantriController::class, 'updateLimit']);
            Route::get('/raport/semesters', [PortalSantriController::class, 'raportSemesters']);
            Route::get('/raport', [PortalSantriController::class, 'raportDetail']);
        });
    });
});


// Tambahkan di routes/api.php
Route::middleware('auth:sanctum')->get('/test-token', function (Request $request) {
    return response()->json([
        'user' => $request->user(),
        'token_abilities' => $request->user()->currentAccessToken()->abilities,
        'has_user_ability' => $request->user()->tokenCan('user'),
    ]);
});


// route public untuk bwa (dengan rate limiting 60 req/menit untuk stabilitas koneksi)
Route::middleware([CheckApiKey::class, 'throttle:60,1'])->group(function () {
    Route::get('/bwa/santri/transaksi', [PosApiController::class, 'index']);
    Route::get('/bwa/santri/transaksi/{nis}', [PosApiController::class, 'show']);
    Route::get('/bwa/santri/transaksi/{nis}/{tgl}', [PosApiController::class, 'showByDate']);
    Route::get('/bwa/transaksi/{tgl}', [PosApiController::class, 'transaksiByDate']);
});