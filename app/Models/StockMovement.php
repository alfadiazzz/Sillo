<?php

namespace App\Models;

use App\Enums\StockMovementType;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;
use LogicException;

/**
 * Catatan perubahan stok. Hanya bisa ditambah, tidak bisa diubah atau dihapus.
 *
 * @property int $id
 * @property StockMovementType $type
 * @property int $remaining_delta
 * @property int $reserved_delta
 * @property int $remaining_after
 * @property int $reserved_after
 * @property string|null $reason
 * @property Carbon $created_at
 */
class StockMovement extends Model
{
    public const UPDATED_AT = null;

    protected static function booted(): void
    {
        $refuse = fn () => throw new LogicException('Riwayat stok tidak boleh diubah.');

        static::updating($refuse);
        static::deleting($refuse);
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['type' => StockMovementType::class];
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return BelongsTo<OrderItem, $this> */
    public function orderItem(): BelongsTo
    {
        return $this->belongsTo(OrderItem::class);
    }
}
