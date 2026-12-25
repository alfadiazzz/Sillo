<?php

namespace App\Services\Shipping;

final class Provinces
{
    public const ALL = [
        'Aceh', 'Sumatera Utara', 'Sumatera Barat', 'Riau', 'Kepulauan Riau', 'Jambi', 'Sumatera Selatan',
        'Kepulauan Bangka Belitung', 'Bengkulu', 'Lampung', 'DKI Jakarta', 'Jawa Barat', 'Banten', 'Jawa Tengah',
        'DI Yogyakarta', 'Jawa Timur', 'Bali', 'Nusa Tenggara Barat', 'Nusa Tenggara Timur', 'Kalimantan Barat',
        'Kalimantan Tengah', 'Kalimantan Selatan', 'Kalimantan Timur', 'Kalimantan Utara', 'Sulawesi Utara',
        'Gorontalo', 'Sulawesi Tengah', 'Sulawesi Barat', 'Sulawesi Selatan', 'Sulawesi Tenggara', 'Maluku',
        'Maluku Utara', 'Papua', 'Papua Barat', 'Papua Barat Daya', 'Papua Tengah', 'Papua Pegunungan', 'Papua Selatan',
    ];

    /**
     * Nama dari RajaOngkir bisa ditulis berbeda, misalnya "Nusa Tenggara Barat (NTB)" atau "Bangka Belitung".
     */
    public static function normalize(string $name): string
    {
        $name = strtoupper(trim((string) preg_replace('/\(.*?\)|\./', '', $name)));

        return match ($name) {
            'DAERAH ISTIMEWA YOGYAKARTA', 'YOGYAKARTA' => 'DI YOGYAKARTA',
            'JAKARTA', 'DAERAH KHUSUS IBUKOTA JAKARTA', 'DAERAH KHUSUS JAKARTA' => 'DKI JAKARTA',
            'BANGKA BELITUNG' => 'KEPULAUAN BANGKA BELITUNG',
            'NANGGROE ACEH DARUSSALAM' => 'ACEH',
            default => $name,
        };
    }
}
