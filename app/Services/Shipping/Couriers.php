<?php

namespace App\Services\Shipping;

/**
 * Layanan kurir yang bisa dinyalakan admin. Semuanya mati sampai kurirnya memastikan mau membawa parfum.
 *
 * Kode AnterAja belum bisa dipastikan dari dokumentasi RajaOngkir, jadi perlu dicek dengan kunci asli.
 */
final class Couriers
{
    /** kode kurir, nama yang tampil, dan kode layanan yang dianggap sama. JNE dalam kota memakai CTC, bukan REG. */
    public const ALL = [
        'jne:REG' => ['jne', 'JNE REG', ['REG', 'CTC']],
        'sicepat:REG' => ['sicepat', 'SiCepat REG', ['REG']],
        'jnt:EZ' => ['jnt', 'J&T EZ', ['EZ']],
        'anteraja:REG' => ['anteraja', 'AnterAja Reguler', ['REG']],
    ];

    public static function name(string $key): string
    {
        return self::ALL[$key][1] ?? $key;
    }

    public static function find(string $courier, string $service): ?string
    {
        foreach (self::ALL as $key => [$code, , $services]) {
            if ($code === strtolower($courier) && in_array(strtoupper($service), $services, true)) {
                return $key;
            }
        }

        return null;
    }
}
