<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;

class AkademikRaportGateway
{
    /**
     * Ambil daftar semester e-rapor berstatus published milik santri dari layanan Akademik.
     *
     * @return array{ok: bool, status_code: int, message?: string, data?: mixed}
     */
    public function fetchSemesters(string $nis): array
    {
        $cleanNis = rawurlencode(trim($nis));

        return $this->get("/portal-wali/santri/{$cleanNis}/semesters");
    }

    /**
     * Ambil detail dokumen e-rapor published santri dari layanan Akademik.
     *
     * @return array{ok: bool, status_code: int, message?: string, data?: mixed}
     */
    public function fetchRaport(string $nis, ?int $semesterId = null): array
    {
        $cleanNis = rawurlencode(trim($nis));
        $query = $semesterId && $semesterId > 0 ? ['semester_id' => $semesterId] : [];

        return $this->get("/portal-wali/santri/{$cleanNis}/raport", $query);
    }

    /**
     * @param  array<string, mixed>  $query
     * @return array{ok: bool, status_code: int, message?: string, data?: mixed}
     */
    private function get(string $endpoint, array $query = []): array
    {
        $baseUrl = rtrim((string) config('services.akademik.base_url', ''), '/');
        $apiKey = (string) config('services.akademik.api_key', '');
        $apiSecret = (string) config('services.akademik.api_secret', '');
        $timeout = max(2, (int) config('services.akademik.timeout', 5));

        if ($baseUrl === '' || $apiKey === '') {
            return [
                'ok' => false,
                'status_code' => 503,
                'message' => 'Layanan integrasi E-Rapor akademik belum dikonfigurasi.',
            ];
        }

        $headers = [
            'Accept' => 'application/json',
            'X-API-KEY' => $apiKey,
        ];

        if ($apiSecret !== '') {
            $timestamp = (string) time();
            $canonicalPath = '/api/v1'.$endpoint;
            $headers['X-TIMESTAMP'] = $timestamp;
            $headers['X-SIGNATURE'] = hash_hmac('sha256', "{$timestamp}.GET.{$canonicalPath}", $apiSecret);
        }

        try {
            $response = Http::withHeaders($headers)
                ->timeout($timeout)
                ->get($baseUrl.$endpoint, $query);
        } catch (ConnectionException) {
            return [
                'ok' => false,
                'status_code' => 503,
                'message' => 'Layanan E-Rapor akademik sedang tidak dapat dihubungi. Silakan coba beberapa saat lagi.',
            ];
        }

        $body = $response->json();
        if ($response->successful()) {
            return [
                'ok' => true,
                'status_code' => $response->status(),
                'data' => is_array($body) ? ($body['data'] ?? $body) : null,
            ];
        }

        $statusCode = $response->status();
        if ($statusCode >= 500 || $statusCode === 401 || $statusCode === 403) {
            return [
                'ok' => false,
                'status_code' => 503,
                'message' => 'Layanan E-Rapor akademik sedang mengalami gangguan sementara.',
            ];
        }

        return [
            'ok' => false,
            'status_code' => $statusCode,
            'message' => is_array($body) ? ($body['message'] ?? 'Data e-rapor tidak ditemukan.') : 'Data e-rapor tidak ditemukan.',
        ];
    }
}
