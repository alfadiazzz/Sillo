<?php

namespace App\Models;

use App\Enums\AllocationStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * Satu baris sama dengan satu decant dari satu botol.
 *
 * @property int $id
 * @property int $order_item_id
 * @property int $bottle_id
 * @property int $size persepuluh ml
 * @property int $shrinkage persepuluh ml
 * @property int $cost rupiah, modal decant saat dipesan
 * @property AllocationStatus $status
 * @property Carbon|null $poured_at
 * @property-read int $volume
 */
class BottleAllocation extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'size' => 'integer',
            'shrinkage' => 'integer',
            'cost' => 'integer',
            'status' => AllocationStatus::class,
            'poured_at' => 'datetime',
        ];
    }

    public function getVolumeAttribute(): int
    {
        return $this->size + $this->shrinkage;
    }

    /** @return BelongsTo<Bottle, $this> */
    public function bottle(): BelongsTo
    {
        return $this->belongsTo(Bottle::class);
    }

    /** @return BelongsTo<OrderItem, $this> */
    public function orderItem(): BelongsTo
    {
        return $this->belongsTo(OrderItem::class);
    }
}
