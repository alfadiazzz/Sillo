<?php

namespace App\Exceptions;

use RuntimeException;

class StockAdjustmentException extends RuntimeException
{
    /**
     * @param  list<string>  $orderNumbers  pesanan yang terdampak
     */
    public function __construct(string $message, public readonly array $orderNumbers = [])
    {
        parent::__construct($message);
    }
}
