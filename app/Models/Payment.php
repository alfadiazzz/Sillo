<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $order_id
 * @property string|null $token
 * @property string|null $redirect_url
 * @property string|null $transaction_id
 * @property string|null $method
 * @property string|null $status
 * @property int|null $refund_amount
 * @property string|null $refund_reference
 * @property Carbon|null $refunded_at
 */
class Payment extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['refunded_at' => 'datetime'];
    }

    public function methodLabel(): ?string
    {
        return match ($this->method) {
            null => null,
            'qris' => 'QRIS',
            'gopay' => 'GoPay',
            'bank_transfer', 'echannel', 'permata' => 'transfer bank',
            default => $this->method,
        };
    }
}
