<?php

namespace App\Http\Controllers;

use App\Models\Pembelian;
use App\Models\Produk;
use App\Models\Santri;
use App\Models\TopupHistory;
use App\Models\Transaksi;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class BackupExportController extends Controller
{
    /**
     * Ringkasan data untuk Pusat Backup & Export.
     */
    public function summary()
    {
        return response()->json([
            'status' => true,
            'data' => [
                'santri_count' => Santri::count(),
                'transaksi_count' => Transaksi::count(),
                'topup_count' => TopupHistory::count(),
                'produk_count' => Produk::count(),
                'pembelian_count' => Pembelian::count(),
                'total_saldo_mengendap' => (float) Santri::sum('saldo'),
                'server_time' => now()->toIso8601String(),
            ]
        ]);
    }

    /**
     * Export data lengkap untuk pembuatan file Excel offline.
     */
    public function exportData(Request $request)
    {
        $type = $request->query('type', 'all');
        $result = [];

        if ($type === 'santri' || $type === 'all') {
            $santris = Santri::orderBy('nama', 'asc')->get();
            $result['santri'] = $santris->map(function ($s, $idx) {
                return [
                    'No' => $idx + 1,
                    'NIS' => $s->nis,
                    'Nama Lengkap' => $s->nama,
                    'Kelas' => $s->tingkat_kelas ?? '-',
                    'RFID Tag' => $s->rfid_tag ?? '-',
                    'Saldo (Rp)' => (float) $s->saldo,
                    'Limit Harian (Rp)' => (float) $s->limit_trx,
                    'Tanggal Terdaftar' => $s->created_at ? $s->created_at->format('Y-m-d H:i') : '-',
                ];
            });
        }

        if ($type === 'transaksi' || $type === 'all') {
            $transaksis = Transaksi::with(['santri:id,nis,nama', 'pengguna:id,nama'])
                ->orderBy('id', 'desc')
                ->get();

            $result['transaksi'] = $transaksis->map(function ($t, $idx) {
                return [
                    'No' => $idx + 1,
                    'Kode Trx' => $t->kode_trx ?? "TRX-{$t->id}",
                    'Tanggal' => $t->tanggal ? date('Y-m-d H:i', strtotime($t->tanggal)) : ($t->created_at ? $t->created_at->format('Y-m-d H:i') : '-'),
                    'NIS' => $t->santri->nis ?? '-',
                    'Nama Santri' => $t->santri->nama ?? 'Umum',
                    'Total Belanja (Rp)' => (float) $t->total,
                    'Tipe Transaksi' => $t->is_insidental ? 'Insidental/Darurat' : 'Belanja Reguler',
                    'Keterangan' => $t->keterangan_insidental ?? '-',
                    'Status' => $t->status,
                    'Kasir' => $t->pengguna->nama ?? 'Kasir',
                ];
            });
        }

        if ($type === 'topup' || $type === 'all') {
            $topups = TopupHistory::with(['santri:id,nis,nama', 'pengguna:id,nama'])
                ->orderBy('id', 'desc')
                ->get();

            $result['topup'] = $topups->map(function ($tp, $idx) {
                return [
                    'No' => $idx + 1,
                    'ID Topup' => $tp->id,
                    'Tanggal' => $tp->tanggal ? date('Y-m-d H:i', strtotime($tp->tanggal)) : ($tp->created_at ? $tp->created_at->format('Y-m-d H:i') : '-'),
                    'NIS' => $tp->santri->nis ?? '-',
                    'Nama Santri' => $tp->santri->nama ?? '-',
                    'Nominal (Rp)' => (float) $tp->nominal,
                    'Status' => $tp->status,
                    'Petugas' => $tp->pengguna->nama ?? 'Admin',
                ];
            });
        }

        if ($type === 'produk' || $type === 'all') {
            $produks = Produk::orderBy('deskripsi', 'asc')->get();
            $result['produk'] = $produks->map(function ($p, $idx) {
                return [
                    'No' => $idx + 1,
                    'Kode Produk' => $p->kode ?? '-',
                    'Nama / Deskripsi' => $p->deskripsi ?? '-',
                    'Harga Beli (Rp)' => (float) $p->harga_beli,
                    'Harga Jual (Rp)' => (float) $p->harga_jual,
                    'Sisa Stok' => (int) $p->stok,
                ];
            });
        }

        if ($type === 'pembelian' || $type === 'all') {
            $pembelians = Pembelian::with(['pengguna:id,nama'])
                ->orderBy('id', 'desc')
                ->get();

            $result['pembelian'] = $pembelians->map(function ($pm, $idx) {
                return [
                    'No' => $idx + 1,
                    'Kode Trx' => $pm->kode_trx ?? "PB-{$pm->id}",
                    'Tanggal' => $pm->tanggal ? date('Y-m-d H:i', strtotime($pm->tanggal)) : ($pm->created_at ? $pm->created_at->format('Y-m-d H:i') : '-'),
                    'Total Pembelian (Rp)' => (float) $pm->total,
                    'Status' => $pm->status,
                    'Petugas' => $pm->pengguna->nama ?? 'Admin',
                ];
            });
        }

        return response()->json([
            'status' => true,
            'type' => $type,
            'data' => $result
        ]);
    }

    /**
     * Ekspor seluruh struktur dan data database dalam format SQL (.sql).
     * Dapat langsung diimpor ke phpMyAdmin, DBeaver, HeidiSQL, atau mysql CLI.
     */
    public function exportSql()
    {
        $dbName = config('database.connections.' . config('database.default') . '.database', 'kantin_mafatih');
        $filename = 'backup_database_' . preg_replace('/[^a-zA-Z0-9_-]/', '_', basename($dbName)) . '_' . date('Y-m-d_His') . '.sql';

        return response()->streamDownload(function () use ($dbName) {
            $pdo = DB::connection()->getPdo();
            $driver = DB::getDriverName();

            echo "-- =============================================================\n";
            echo "-- BACKUP DATABASE: {$dbName}\n";
            echo "-- APLIKASI: POS KANTIN MAFATIH (kasa_apps)\n";
            echo "-- WAKTU EXPORT: " . date('Y-m-d H:i:s') . "\n";
            echo "-- DRIVER: {$driver}\n";
            echo "-- =============================================================\n\n";

            if ($driver === 'sqlite') {
                echo "PRAGMA foreign_keys = OFF;\n\n";

                $tables = DB::select("SELECT name, sql FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name");

                foreach ($tables as $t) {
                    $tableName = $t->name;
                    $createSql = $t->sql;

                    echo "-- -------------------------------------------------------------\n";
                    echo "-- Struktur tabel: `{$tableName}`\n";
                    echo "-- -------------------------------------------------------------\n";
                    echo "DROP TABLE IF EXISTS `{$tableName}`;\n";
                    echo $createSql . ";\n\n";

                    $this->dumpTableDataSql($tableName, $pdo);
                }

                echo "PRAGMA foreign_keys = ON;\n";
            } else {
                // MySQL / MariaDB
                echo "SET FOREIGN_KEY_CHECKS = 0;\n";
                echo "SET SQL_MODE = 'NO_AUTO_VALUE_ON_ZERO';\n";
                echo "SET time_zone = '+00:00';\n";
                echo "/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;\n";
                echo "/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;\n";
                echo "/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;\n";
                echo "/*!40101 SET NAMES utf8mb4 */;\n\n";

                $rawTables = DB::select('SHOW TABLES');
                $tableNames = [];
                foreach ($rawTables as $row) {
                    $tableNames[] = array_values((array) $row)[0];
                }

                sort($tableNames);

                foreach ($tableNames as $tableName) {
                    echo "-- -------------------------------------------------------------\n";
                    echo "-- Struktur tabel: `{$tableName}`\n";
                    echo "-- -------------------------------------------------------------\n";
                    echo "DROP TABLE IF EXISTS `{$tableName}`;\n";

                    $createRes = DB::select("SHOW CREATE TABLE `{$tableName}`");
                    $createSql = ((array) $createRes[0])['Create Table'] ?? null;

                    if ($createSql) {
                        echo $createSql . ";\n\n";
                    }

                    $this->dumpTableDataSql($tableName, $pdo);
                }

                echo "SET FOREIGN_KEY_CHECKS = 1;\n";
                echo "/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;\n";
                echo "/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;\n";
                echo "/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;\n";
            }
        }, $filename, [
            'Content-Type' => 'application/sql; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="' . $filename . '"',
            'Cache-Control' => 'no-cache, no-store, must-revalidate',
            'Pragma' => 'no-cache',
            'Expires' => '0',
        ]);
    }

    /**
     * Helper untuk mengekspor data isi tabel dalam statement INSERT SQL.
     */
    private function dumpTableDataSql(string $tableName, \PDO $pdo): void
    {
        $count = DB::table($tableName)->count();
        if ($count === 0) {
            echo "\n";
            return;
        }

        echo "-- Data untuk tabel `{$tableName}` ({$count} baris)\n";

        $perPage = 200;
        $pages = ceil($count / $perPage);

        for ($page = 1; $page <= $pages; $page++) {
            $rows = DB::table($tableName)->forPage($page, $perPage)->get();
            if ($rows->isEmpty()) {
                continue;
            }

            $firstRow = (array) $rows->first();
            $columnNames = array_keys($firstRow);
            $quotedColumns = array_map(fn($col) => "`{$col}`", $columnNames);

            echo "INSERT INTO `{$tableName}` (" . implode(', ', $quotedColumns) . ") VALUES\n";

            $rowLines = [];
            foreach ($rows as $row) {
                $values = [];
                $rowArr = (array) $row;
                foreach ($columnNames as $col) {
                    $val = $rowArr[$col] ?? null;
                    if (is_null($val)) {
                        $values[] = 'NULL';
                    } elseif (is_int($val) || is_float($val)) {
                        $values[] = (string) $val;
                    } else {
                        $values[] = $pdo->quote((string) $val);
                    }
                }
                $rowLines[] = '(' . implode(', ', $values) . ')';
            }

            echo implode(",\n", $rowLines) . ";\n";
        }

        echo "\n";
    }
}

