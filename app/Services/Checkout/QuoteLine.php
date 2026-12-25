<?php

namespace App\Services\Checkout;

use App\Models\Perfume;

final class QuoteLine
{
    /** Potongan rupiah untuk seluruh baris. */
    public int $discount = 0;

    public function __construct(
        public readonly string $key,
        public readonly ?Perfume $perfume,
        public readonly int $size,
        public readonly int $quantity,
        public readonly int $price,
        public readonly int $seenPrice,
        public readonly ?string $pack = null,
        public bool $soldOut = false,
    ) {}

    public function subtotal(): int
    {
        return $this->price * $this->quantity;
    }
}
