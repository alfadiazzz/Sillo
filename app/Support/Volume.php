<?php

namespace App\Support;

use InvalidArgumentException;

/**
 * Mengubah tulisan ml dari formulir, misalnya "52,5", menjadi persepuluh ml tanpa float.
 */
final class Volume
{
    public const PATTERN = '/^\d{1,4}([.,]\d)?$/';

    public static function parse(string $ml): int
    {
        if (! preg_match(self::PATTERN, $ml)) {
            throw new InvalidArgumentException('Volume harus berupa angka dengan paling banyak satu angka di belakang koma.');
        }

        [$whole, $tenth] = [...explode('.', str_replace(',', '.', $ml)), '0'];

        return (int) $whole * 10 + (int) $tenth;
    }
}
