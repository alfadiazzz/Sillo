<?php

namespace App\Services\Checkout;

use App\Models\Voucher;

/**
 * Hitungan belanjaan dari server. Baris yang habis tidak ikut dijumlahkan.
 */
final readonly class Quote
{
    /**
     * @param  list<QuoteLine>  $lines  termasuk setiap isi paket coba
     * @param  array<string, array{name: string|null, total: int, seen: int, discount: int, soldOut: bool}>  $packs
     */
    public function __construct(
        public array $lines,
        public array $packs,
        public int $itemsTotal,
        public int $packDiscount,
        public ?Voucher $voucher,
        public ?string $voucherProblem,
        public int $voucherDiscount,
    ) {}

    public function total(): int
    {
        return $this->itemsTotal - $this->packDiscount - $this->voucherDiscount;
    }

    public function hasSoldOut(): bool
    {
        return collect($this->lines)->contains(fn (QuoteLine $line) => $line->soldOut);
    }

    public function count(): int
    {
        return array_sum(array_map(fn (QuoteLine $line) => $line->soldOut ? 0 : $line->quantity, $this->lines));
    }
}
