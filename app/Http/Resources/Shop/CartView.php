<?php

namespace App\Http\Resources\Shop;

use App\Services\Checkout\Quote;
use App\Services\Checkout\QuoteLine;

/**
 * Isi keranjang untuk halaman keranjang dan ringkasan checkout.
 */
final class CartView
{
    /** @return array<string, mixed> */
    public static function make(Quote $quote): array
    {
        $lines = collect($quote->lines);

        return [
            'lines' => $lines->whereNull('pack')->map(self::line(...))->values()->all(),
            'packs' => collect($quote->packs)->map(fn (array $pack, string $key) => [
                'key' => $key,
                'name' => $pack['name'] ?? 'Paket coba pilihanmu',
                'perfumes' => $lines->where('pack', $key)->map(self::line(...))->values()->all(),
                'total' => $pack['total'] + $pack['discount'],
                'soldOut' => $pack['soldOut'],
                'seenTotal' => $pack['seen'],
                'price' => $pack['total'],
            ])->values()->all(),
            'count' => $quote->count(),
            'itemsTotal' => $quote->itemsTotal,
            'packDiscount' => $quote->packDiscount,
            'voucher' => $quote->voucher === null ? null : [
                'code' => $quote->voucher->code,
                'label' => $quote->voucher->label(),
                'problem' => $quote->voucherProblem,
            ],
            'voucherDiscount' => $quote->voucherDiscount,
            'total' => $quote->total(),
            'soldOut' => $quote->hasSoldOut(),
        ];
    }

    /** @return array<string, mixed> */
    private static function line(QuoteLine $line): array
    {
        return [
            'key' => $line->key,
            'name' => $line->perfume->name ?? 'Parfum ini',
            'brand' => $line->perfume->brand ?? '',
            'slug' => $line->perfume?->is_visible ? $line->perfume->slug : null,
            'color' => $line->perfume?->scene_color,
            'size' => $line->size,
            'quantity' => $line->quantity,
            'price' => $line->price,
            'seenPrice' => $line->seenPrice,
            'soldOut' => $line->soldOut,
        ];
    }
}
