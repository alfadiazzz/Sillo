<?php

namespace App\Models;

use App\Enums\RejectReason;
use App\Enums\ReviewStatus;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $order_id
 * @property int $perfume_id
 * @property string $name
 * @property int $rating
 * @property string $body
 * @property ReviewStatus $status
 * @property RejectReason|null $reject_reason
 * @property CarbonImmutable $created_at
 */
#[Fillable(['order_id', 'perfume_id', 'name', 'rating', 'body', 'status', 'reject_reason'])]
class Review extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['status' => ReviewStatus::class, 'reject_reason' => RejectReason::class];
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

    /**
     * Ukuran yang dibeli di pesanan ini. Relasi `order.items` harus sudah dimuat.
     *
     * @return list<int>
     */
    public function sizes(): array
    {
        return array_values($this->order?->items->where('perfume_id', $this->perfume_id)->pluck('size')->unique()->sort()->all() ?? []);
    }
}
