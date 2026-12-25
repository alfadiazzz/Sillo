<?php

namespace App\Http\Resources\Shop;

use App\Models\Perfume;

/**
 * Data parfum untuk kartu di toko. Relasi `prices` harus sudah dimuat.
 */
final class PerfumeCard
{
    /**
     * @param  array<int, int>  $available  jumlah decant per ukuran
     * @param  int|null  $size  ukuran yang sedang difilter, dalam persepuluh ml
     * @return array{id: int, slug: string, name: string, brand: string, tagline: string|null, color: string|null, price: int|null, sizes: list<int>, soldOut: bool}
     */
    public static function make(Perfume $perfume, array $available, ?int $size = null): array
    {
        $sizes = $perfume->buyableSizes($available);

        return [
            'id' => $perfume->id,
            'slug' => $perfume->slug,
            'name' => $perfume->name,
            'brand' => $perfume->brand,
            'tagline' => $perfume->tagline,
            'color' => $perfume->scene_color,
            'price' => self::price($perfume, $sizes, $size),
            'sizes' => $sizes,
            'soldOut' => $sizes === [],
        ];
    }

    /**
     * Harga pada ukuran yang difilter, atau harga terendah yang bisa dibeli.
     * Parfum yang habis memakai harga terendahnya, supaya batas harga tetap berlaku.
     *
     * @param  list<int>  $sizes
     */
    private static function price(Perfume $perfume, array $sizes, ?int $size): ?int
    {
        if ($size !== null) {
            return $perfume->prices->firstWhere('size', $size)?->price;
        }

        return ($sizes === [] ? $perfume->prices : $perfume->prices->whereIn('size', $sizes))->min('price');
    }
}
