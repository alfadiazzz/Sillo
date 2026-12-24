<?php

namespace App\Models;

use App\Enums\TagType;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

/**
 * @property int $id
 * @property TagType $type
 * @property string $name
 */
#[Fillable(['type', 'name'])]
class Tag extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['type' => TagType::class];
    }

    /** @return BelongsToMany<Perfume, $this> */
    public function perfumes(): BelongsToMany
    {
        return $this->belongsToMany(Perfume::class);
    }
}
