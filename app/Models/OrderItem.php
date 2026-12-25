<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property int $order_id
 * @property int $perfume_id
 * @property string $perfume_name
 * @property int $size persepuluh ml
 * @property int $quantity
 * @property int $unit_price rupiah
 * @property int $discount rupiah, untuk seluruh item
 * @property int $payment_fee rupiah, untuk seluruh item
 * @property int|null $pack nomor paket coba di pesanan ini
 */
class OrderItem extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'size' => 'integer',
            'quantity' => 'integer',
            'unit_price' => 'integer',
            'discount' => 'integer',
            'payment_fee' => 'integer',
        ];
    }

    /** @return BelongsTo<Order, $this> */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    /** @return BelongsTo<Perfume, $this> */
    public function perfume(): BelongsTo
    {
        return $this->belongsTo(Perfume::class);
    }

    /** @return HasMany<BottleAllocation, $this> */
    public function allocations(): HasMany
    {
        return $this->hasMany(BottleAllocation::class);
    }
}
