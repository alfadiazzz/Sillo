<?php

namespace App\Support;

final class Money
{
    /**
     * Membagi jumlah rupiah menurut bobot dengan metode sisa terbesar, jadi hasilnya selalu pas dijumlahkan.
     *
     * @template TKey of array-key
     *
     * @param  array<TKey, int>  $weights
     * @return array<TKey, int>
     */
    public static function split(int $amount, array $weights): array
    {
        $total = array_sum($weights);

        if ($total === 0) {
            return array_map(fn () => 0, $weights);
        }

        $shares = array_map(fn (int $weight) => intdiv($amount * $weight, $total), $weights);
        $remainders = array_map(fn (int $weight) => ($amount * $weight) % $total, $weights);
        arsort($remainders);

        foreach (array_slice(array_keys($remainders), 0, $amount - array_sum($shares)) as $key) {
            $shares[$key]++;
        }

        return $shares;
    }

    public static function format(int $amount): string
    {
        return ($amount < 0 ? '-' : '').'Rp'.number_format(abs($amount), 0, ',', '.');
    }
}
