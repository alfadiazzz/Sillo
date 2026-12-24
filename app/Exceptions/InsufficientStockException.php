<?php

namespace App\Exceptions;

use RuntimeException;

class InsufficientStockException extends RuntimeException
{
    public function __construct(public readonly int $perfumeId, public readonly int $size)
    {
        parent::__construct('Stok tidak cukup untuk ukuran yang dipilih.');
    }
}
