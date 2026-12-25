<?php

namespace App\Http\Resources\Shop;

use App\Models\Perfume;

/** Data produk untuk mesin pencari, memakai kosakata schema.org. */
final class ProductSchema
{
    /**
     * @param  list<array{size: int, price: int, available: int}>  $sizes
     * @param  list<array{id: int, alt: string, sources: list<array{width: int, url: string}>}>  $photos
     * @param  array{count: int, average: float|null, items: list<array<string, mixed>>}  $reviews
     * @return array<string, mixed>
     */
    public static function make(Perfume $perfume, array $sizes, array $photos, array $reviews, bool $closed): array
    {
        $url = route('perfume', $perfume);
        $images = array_values(array_filter(array_map(fn (array $photo) => last($photo['sources'])['url'] ?? null, $photos)));

        return [
            '@context' => 'https://schema.org',
            '@type' => 'Product',
            'name' => "Decant {$perfume->name}",
            'brand' => ['@type' => 'Brand', 'name' => $perfume->brand],
            'url' => $url,
            ...filled($perfume->tagline) ? ['description' => $perfume->tagline] : [],
            ...$images === [] ? [] : ['image' => array_map(fn (string $image) => url($image), $images)],
            'offers' => array_map(fn (array $size) => [
                '@type' => 'Offer',
                'name' => ($size['size'] / 10).' ml',
                'price' => $size['price'],
                'priceCurrency' => 'IDR',
                'availability' => 'https://schema.org/'.($size['available'] > 0 && ! $closed ? 'InStock' : 'OutOfStock'),
                'url' => $url,
            ], $sizes),
            // Tanpa ulasan tidak ada nilai, karena angka 0 akan dibaca sebagai penilaian buruk.
            ...$reviews['count'] === 0 ? [] : ['aggregateRating' => [
                '@type' => 'AggregateRating',
                'ratingValue' => $reviews['average'],
                'reviewCount' => $reviews['count'],
            ]],
        ];
    }
}
