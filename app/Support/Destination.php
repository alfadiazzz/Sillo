<?php

namespace App\Support;

use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Validation\ValidationException;

/**
 * Tujuan pengiriman yang dipilih pembeli, dibungkus supaya id dan provinsinya tidak bisa diubah dari browser.
 */
final class Destination
{
    /** @param  array{id: int, label: string, province: string}  $destination */
    public static function seal(array $destination): string
    {
        return Crypt::encryptString((string) json_encode($destination));
    }

    /**
     * @return array{id: int, label: string, province: string}
     *
     * @throws ValidationException
     */
    public static function open(string $sealed, string $field = 'destination'): array
    {
        try {
            /** @var array{id: int, label: string, province: string} */
            return json_decode(Crypt::decryptString($sealed), true, flags: JSON_THROW_ON_ERROR);
        } catch (DecryptException) {
            throw ValidationException::withMessages([$field => 'Cari dan pilih lagi kecamatan atau kotamu.']);
        }
    }
}
