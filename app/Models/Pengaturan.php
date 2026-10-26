<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;

class Pengaturan extends Model
{
    use HasFactory;

    protected $guarded = [];

    public function updater()
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    /**
     * Ambil record pengaturan PIN Otorisasi (dicache untuk performa tinggi).
     */
    public static function getPinRecord(): ?self
    {
        return Cache::rememberForever('setting_pin_otorisasi', function () {
            return self::with('updater:id,nama,username')->where('kunci', 'pin_otorisasi')->first();
        });
    }

    /**
     * Verifikasi apakah input PIN cocok dengan PIN dinamis (atau fallback .env jika belum pernah diatur).
     */
    public static function verifyPin(?string $inputPin): bool
    {
        if (empty($inputPin)) {
            return false;
        }

        $record = self::getPinRecord();

        if ($record && !empty($record->nilai)) {
            // Jika sudah tersimpan di database sebagai Bcrypt hash
            return Hash::check($inputPin, $record->nilai);
        }

        // Fallback aman ke .env jika tabel baru belum diset
        $pinFallback = env('PIN_INSIDENTAL', '123456');
        return hash_equals((string) $pinFallback, (string) $inputPin);
    }

    /**
     * Simpan / Perbarui PIN Otorisasi baru (di-hash dengan Bcrypt & flush cache).
     */
    public static function setPinOtorisasi(string $newPin, ?int $userId = null): self
    {
        $record = self::updateOrCreate(
            ['kunci' => 'pin_otorisasi'],
            [
                'nilai' => Hash::make($newPin),
                'deskripsi' => 'PIN Otorisasi untuk Penarikan Tunai Darurat',
                'updated_by' => $userId,
            ]
        );

        // Hapus cache agar pembaruan langsung aktif seketika
        Cache::forget('setting_pin_otorisasi');

        return $record;
    }
}

