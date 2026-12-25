<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $event_key
 * @property int|null $order_id
 * @property array<string, mixed> $payload
 * @property string|null $problem
 * @property Carbon|null $processed_at
 * @property Carbon $created_at
 */
#[Fillable(['event_key', 'payload'])]
class PaymentNotification extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['payload' => 'array', 'processed_at' => 'datetime'];
    }

    /** @return BelongsTo<Order, $this> */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }
}
