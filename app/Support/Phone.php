<?php

namespace App\Support;

/** Nomor HP Indonesia, disimpan sebagai 08… tanpa spasi. */
final class Phone
{
    public const PATTERN = '/^08\d{8,11}$/';

    public const MESSAGE = 'Nomor HP diawali 08 dan minimal 10 angka.';

    public static function normalize(string $phone): string
    {
        $digits = (string) preg_replace('/[\s().-]/', '', $phone);

        return (string) preg_replace('/^(\+?62)(?=8)/', '0', $digits);
    }
}
