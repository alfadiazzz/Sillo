<?php

namespace App\Models;

use App\Enums\ImageStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $perfume_id
 * @property int|null $bottle_id
 * @property string $key
 * @property string $original_path
 * @property list<int>|null $widths
 * @property int|null $width
 * @property int|null $height
 * @property string $alt
 * @property ImageStatus $status
 */
class PerfumeImage extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'widths' => 'array',
            'status' => ImageStatus::class,
        ];
    }

    /** @return BelongsTo<Perfume, $this> */
    public function perfume(): BelongsTo
    {
        return $this->belongsTo(Perfume::class);
    }

    public function pathFor(int $width): string
    {
        return "parfum/{$this->key}-{$width}.webp";
    }
}
