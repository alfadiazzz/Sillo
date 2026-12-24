<?php

namespace App\Models;

use App\Enums\BottleStatus;
use Database\Factories\BottleFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Kolom volume sengaja tidak fillable. Perubahannya hanya lewat StockService.
 *
 * @property int $id
 * @property int $perfume_id
 * @property int $initial_volume persepuluh ml
 * @property int $remaining persepuluh ml
 * @property int $reserved persepuluh ml
 * @property int $purchase_price rupiah
 * @property string|null $batch_code
 * @property BottleStatus $status
 * @property-read int $free
 */
#[Fillable(['purchase_price', 'batch_code', 'status'])]
class Bottle extends Model
{
    /** @use HasFactory<BottleFactory> */
    use HasFactory;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'initial_volume' => 'integer',
            'remaining' => 'integer',
            'reserved' => 'integer',
            'purchase_price' => 'integer',
            'status' => BottleStatus::class,
        ];
    }

    public function getFreeAttribute(): int
    {
        return $this->remaining - $this->reserved;
    }

    /** @return BelongsTo<Perfume, $this> */
    public function perfume(): BelongsTo
    {
        return $this->belongsTo(Perfume::class);
    }

    /** @return HasMany<StockMovement, $this> */
    public function movements(): HasMany
    {
        return $this->hasMany(StockMovement::class);
    }

    /** @return HasMany<BottleAllocation, $this> */
    public function allocations(): HasMany
    {
        return $this->hasMany(BottleAllocation::class);
    }

    /** @return HasMany<PerfumeImage, $this> */
    public function images(): HasMany
    {
        return $this->hasMany(PerfumeImage::class);
    }
}
