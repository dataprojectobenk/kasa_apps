<?php

namespace App\Console\Commands;

use App\Models\Santri;
use App\Models\TopupHistory;
use App\Models\Transaksi;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class VerifyLedgerCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'audit:santri-ledger {--fix : Perbaiki otomatis saldo santri}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Audit sinkronisasi saldo santri terhadap mutasi transaksi riil (kredit/debit) dan perbaiki jika diminta';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('Memulai audit saldo santri terhadap riwayat mutasi transaksi...');

        if (!Schema::hasTable('santris')) {
            $this->error('Tabel santris tidak ditemukan!');
            return Command::FAILURE;
        }

        $hasTopupTable = Schema::hasTable('topup_histories');
        $hasTransaksiTable = Schema::hasTable('transaksis');

        if (Santri::count() === 0) {
            $this->info('Tidak ada data santri untuk diaudit.');
            return Command::SUCCESS;
        }

        // Evaluasi struktur kolom sekali saja di luar perulangan
        $hasJenisColumn = false;
        $columnName = null;
        if ($hasTransaksiTable) {
            if (Schema::hasColumn('transaksis', 'jenis')) {
                $hasJenisColumn = true;
                $columnName = 'jenis';
            } elseif (Schema::hasColumn('transaksis', 'tipe')) {
                $hasJenisColumn = true;
                $columnName = 'tipe';
            }
        }

        $discrepancies = [];

        Santri::orderBy('id')->chunk(100, function ($santris) use (
            $hasTopupTable,
            $hasTransaksiTable,
            $hasJenisColumn,
            $columnName,
            &$discrepancies
        ) {
            foreach ($santris as $santri) {
                $totalKredit = 0.00;
                $totalDebit = 0.00;

                // 1. Akumulasi Kredit (Uang Masuk / Top Up)
                if ($hasTopupTable) {
                    $totalKredit += (float) TopupHistory::where('santri_id', $santri->id)
                        ->where(function ($query) {
                            $query->where('status', 'Berhasil')
                                ->orWhereNull('status');
                        })
                        ->sum('nominal');
                }

                // 2. Akumulasi Debit (Uang Keluar / Belanja Kantin)
                if ($hasTransaksiTable) {
                    if ($hasJenisColumn) {
                        // Kredit dari tabel transaksis jika ada
                        $trxKredit = (float) Transaksi::where('santri_id', $santri->id)
                            ->whereIn($columnName, ['kredit', 'credit', 'masuk', 'topup'])
                            ->where(function ($query) {
                                $query->where('status', '!=', 'VOID')->orWhereNull('status');
                            })
                            ->sum('total');

                        $totalKredit += $trxKredit;

                        // Debit dari tabel transaksis
                        $trxDebit = (float) Transaksi::where('santri_id', $santri->id)
                            ->whereIn($columnName, ['debit', 'keluar', 'belanja'])
                            ->where(function ($query) {
                                $query->where('status', '!=', 'VOID')->orWhereNull('status');
                            })
                            ->sum('total');

                        $totalDebit += $trxDebit;
                    } else {
                        // Default transaksis adalah transaksi belanja (debit)
                        $totalDebit += (float) Transaksi::where('santri_id', $santri->id)
                            ->where(function ($query) {
                                $query->where('status', 'PAID')
                                    ->orWhere(function ($q) {
                                        $q->where('status', '!=', 'VOID')->whereNotNull('status');
                                    })
                                    ->orWhereNull('status');
                            })
                            ->sum('total');
                    }
                }

                $saldoTercatat = (float) ($santri->saldo ?? 0);
                $saldoRiil = round($totalKredit - $totalDebit, 2);
                $selisih = round($saldoTercatat - $saldoRiil, 2);

                if (abs($selisih) > 0.001) {
                    $discrepancies[] = [
                        'santri' => $santri,
                        'id' => $santri->id,
                        'nis' => $santri->nis ?? '-',
                        'nama' => $santri->nama ?? '-',
                        'saldo_tercatat' => $saldoTercatat,
                        'total_kredit' => $totalKredit,
                        'total_debit' => $totalDebit,
                        'saldo_riil' => $saldoRiil,
                        'selisih' => $selisih,
                    ];
                }
            }
        });

        if (empty($discrepancies)) {
            $this->info('Semua saldo santri sinkron dengan riwayat mutasi transaksi.');
            return Command::SUCCESS;
        }

        $this->warn('Ditemukan ' . count($discrepancies) . ' santri dengan saldo tidak sinkron:');

        $tableData = array_map(function ($item) {
            return [
                $item['id'],
                $item['nis'],
                $item['nama'],
                'Rp ' . number_format($item['saldo_tercatat'], 2, ',', '.'),
                'Rp ' . number_format($item['total_kredit'], 2, ',', '.'),
                'Rp ' . number_format($item['total_debit'], 2, ',', '.'),
                'Rp ' . number_format($item['saldo_riil'], 2, ',', '.'),
                'Rp ' . number_format($item['selisih'], 2, ',', '.'),
            ];
        }, $discrepancies);

        $this->table(
            ['ID', 'NIS', 'Nama Santri', 'Saldo Tercatat', 'Total Kredit', 'Total Debit', 'Saldo Riil', 'Selisih'],
            $tableData
        );

        if ($this->option('fix')) {
            $this->info('Menyesuaikan saldo santri dengan total riwayat transaksi riil...');

            DB::transaction(function () use ($discrepancies) {
                foreach ($discrepancies as $item) {
                    $santri = $item['santri'];
                    $santri->saldo = $item['saldo_riil'];
                    $santri->save();
                }
            });

            $this->info('Berhasil memperbaiki ' . count($discrepancies) . ' saldo santri.');
        } else {
            $this->comment('Gunakan opsi --fix untuk memperbaiki saldo yang tidak sinkron secara otomatis.');
        }

        return Command::SUCCESS;
    }
}
