<?php

namespace App\Services\Payments;

/**
 * Tanda tangan notifikasi Midtrans: SHA512(order_id + status_code + gross_amount + Signature Secret Key).
 * Kunci ini terpisah dari Server Key. https://docs.midtrans.com/docs/access-keys
 */
final class Signature
{
    /** @param  array<string, mixed>  $payload */
    public static function make(array $payload, string $key): string
    {
        $text = '';

        foreach (['order_id', 'status_code', 'gross_amount'] as $field) {
            $text .= is_scalar($payload[$field] ?? null) ? (string) $payload[$field] : '';
        }

        return hash('sha512', $text.$key);
    }

    /** @param  array<string, mixed>  $payload */
    public static function matches(array $payload, string $key): bool
    {
        $given = $payload['signature_key'] ?? null;

        return is_string($given) && hash_equals(self::make($payload, $key), $given);
    }
}
