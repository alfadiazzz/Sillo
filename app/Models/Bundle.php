<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

/**
 * Paket coba yang disusun admin.
 *
 * @property int $id
 * @property string $name
 * @property bool $is_visible
 */
#[Fillable(['name', 'is_visible'])]
class Bundle extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['is_visible' => 'boolean'];
    }

    /** @return BelongsToMany<Perfume, $this> */
    public function perfumes(): BelongsToMany
    {
        return $this->belongsToMany(Perfume::class, 'bundle_items')->orderBy('bundle_items.id');
    }
}
