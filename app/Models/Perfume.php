<?php

namespace App\Models;

use App\Enums\Gender;
use Database\Factories\PerfumeFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property string $name
 * @property string $slug
 * @property string $brand
 * @property Gender $gender
 * @property bool $is_visible
 * @property string|null $scene_color warna cairan di beranda, dipakai di beranda dan gambar botol di toko
 * @property list<string>|null $scene_ingredients nilai SceneIngredient
 * @property string|null $top_notes
 * @property string|null $middle_notes
 * @property string|null $base_notes
 * @property string|null $tagline
 * @property string|null $impression
 * @property string|null $official_video_url
 */
#[Fillable([
    'name', 'slug', 'brand', 'tagline', 'gender', 'concentration', 'release_year', 'top_notes',
    'middle_notes', 'base_notes', 'impression', 'best_for', 'longevity', 'official_video_url',
    'notes_source_url', 'is_visible', 'scene_color', 'scene_ingredients',
])]
class Perfume extends Model
{
    /** @use HasFactory<PerfumeFactory> */
    use HasFactory;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'gender' => Gender::class,
            'is_visible' => 'boolean',
            'scene_ingredients' => 'array',
        ];
    }

    /** @return HasMany<PerfumePrice, $this> */
    public function prices(): HasMany
    {
        return $this->hasMany(PerfumePrice::class);
    }

    /**
     * Ukuran yang punya harga dan stoknya cukup, dalam persepuluh ml.
     *
     * @param  array<int, int>  $available  jumlah decant per ukuran dari StockService
     * @return list<int>
     */
    public function buyableSizes(array $available): array
    {
        return array_values($this->prices->pluck('size')
            ->filter(fn (int $size) => $available[$size] > 0)
            ->sort()
            ->all());
    }

    /** @return HasMany<Bottle, $this> */
    public function bottles(): HasMany
    {
        return $this->hasMany(Bottle::class);
    }

    /**
     * Foto parfum, tanpa foto milik botol tertentu.
     *
     * @return HasMany<PerfumeImage, $this>
     */
    public function images(): HasMany
    {
        return $this->hasMany(PerfumeImage::class)->whereNull('bottle_id');
    }

    /** @return BelongsToMany<Tag, $this> */
    public function tags(): BelongsToMany
    {
        return $this->belongsToMany(Tag::class);
    }
}
