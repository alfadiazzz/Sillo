<?php

namespace App\Services\Stock;

/**
 * Data botol baru. Volume dalam persepuluh ml, harga dalam rupiah.
 */
final readonly class BottleData
{
    public function __construct(
        public int $initialVolume,
        public int $remaining,
        public int $purchasePrice,
        public ?string $batchCode = null,
    ) {}
}
