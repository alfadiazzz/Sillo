<?php

namespace App\Services\Checkout;

use App\Enums\DecantSize;
use App\Models\Perfume;
use App\Models\Setting;
use App\Models\Voucher;
use App\Services\Stock\StockService;
use App\Support\Money;

/**
 * Satu-satunya tempat menghitung harga belanjaan. Harga selalu dibaca dari database.
 */
class PricingService
{
    public function __construct(private readonly StockService $stock) {}

    public function quote(Cart $cart): Quote
    {
        $lines = $this->lines($cart);
        $this->markSoldOut($lines);
        $packs = $this->packs($cart, $lines);

        $buyable = array_filter($lines, fn (QuoteLine $line) => ! $line->soldOut);
        $itemsTotal = array_sum(array_map(fn (QuoteLine $line) => $line->subtotal(), $buyable));
        $packDiscount = array_sum(array_column($packs, 'discount'));
        $afterPacks = $itemsTotal - $packDiscount;

        $voucher = $cart->voucher === null ? null : Voucher::query()->firstWhere('code', $cart->voucher);
        $problem = match (true) {
            $cart->voucher === null => null,
            $voucher === null => 'Kode voucher ini tidak ada.',
            default => $voucher->problem($afterPacks),
        };
        $voucherDiscount = $voucher !== null && $problem === null ? $voucher->discountFor($afterPacks) : 0;
        $this->spread($voucherDiscount, $buyable);

        return new Quote(array_values($lines), $packs, $itemsTotal, $packDiscount, $voucher, $problem, $voucherDiscount);
    }

    /** Diskon satu paket coba, dibulatkan ke rupiah terdekat. */
    public static function packDiscount(int $subtotal): int
    {
        return intdiv($subtotal * (int) Setting::read('pack_discount') + 50, 100);
    }

    /** @return array<string, QuoteLine> */
    private function lines(Cart $cart): array
    {
        $ids = [...array_column($cart->lines, 'perfume'), ...array_merge([], ...array_column($cart->packs, 'perfumes'))];
        $perfumes = Perfume::query()->whereKey($ids)->with('prices')->get()->keyBy('id');
        $lines = [];

        $make = function (string $key, int $id, int $size, int $quantity, int $seen, ?string $pack) use ($perfumes, &$lines): void {
            $perfume = $perfumes->get($id);
            $price = $perfume?->is_visible ? $perfume->prices->firstWhere('size', $size)?->price : null;
            $lines[$key] = new QuoteLine($key, $perfume, $size, $quantity, $price ?? $seen, $seen, $pack, $price === null);
        };

        foreach ($cart->lines as $key => $line) {
            $make($key, $line['perfume'], $line['size'], $line['quantity'], $line['price'], null);
        }

        foreach ($cart->packs as $key => $pack) {
            foreach ($pack['perfumes'] as $id) {
                $make("{$key}-{$id}", $id, DecantSize::Ml2->value, 1, 0, $key);
            }
        }

        return $lines;
    }

    /** @param  array<string, QuoteLine>  $lines */
    private function markSoldOut(array $lines): void
    {
        $wants = [];

        foreach ($lines as $key => $line) {
            if (! $line->soldOut && $line->perfume !== null) {
                $wants[$key] = ['perfume' => $line->perfume->id, 'size' => $line->size, 'quantity' => $line->quantity];
            }
        }

        foreach ($this->stock->shortages($wants) as $key) {
            $lines[$key]->soldOut = true;
        }
    }

    /**
     * @param  array<string, QuoteLine>  $lines
     * @return array<string, array{name: string|null, total: int, seen: int, discount: int, soldOut: bool}>
     */
    private function packs(Cart $cart, array $lines): array
    {
        $packs = [];

        foreach ($cart->packs as $key => $pack) {
            $contents = array_filter($lines, fn (QuoteLine $line) => $line->pack === $key);
            $soldOut = collect($contents)->contains(fn (QuoteLine $line) => $line->soldOut);
            $subtotal = array_sum(array_map(fn (QuoteLine $line) => $line->subtotal(), $contents));
            $discount = $soldOut ? 0 : self::packDiscount($subtotal);

            // Paket hanya dijual utuh, jadi satu isi yang habis menghentikan seluruh paketnya.
            foreach ($contents as $line) {
                $line->soldOut = $soldOut;
            }

            $this->spread($discount, $contents);
            $packs[$key] = [
                'name' => $pack['name'],
                'total' => $subtotal - $discount,
                'seen' => $pack['price'],
                'discount' => $discount,
                'soldOut' => $soldOut,
            ];
        }

        return $packs;
    }

    /** @param  array<string, QuoteLine>  $lines */
    private function spread(int $discount, array $lines): void
    {
        $shares = Money::split($discount, array_map(fn (QuoteLine $line) => $line->subtotal() - $line->discount, $lines));

        foreach ($shares as $key => $share) {
            $lines[$key]->discount += $share;
        }
    }
}
