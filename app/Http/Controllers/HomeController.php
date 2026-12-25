<?php

namespace App\Http\Controllers;

use App\Enums\BottleStatus;
use App\Enums\DecantSize;
use App\Enums\ImageStatus;
use App\Http\Resources\ImageSources;
use App\Http\Resources\Shop\PerfumeCard;
use App\Models\Perfume;
use App\Models\Setting;
use App\Services\Stock\StockService;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    private const SCENE_PERFUMES = 3;

    private const PICKS = 6;

    public function __invoke(StockService $stock): Response
    {
        $perfumes = Perfume::query()
            ->where('is_visible', true)
            ->with(['prices', 'images' => fn ($images) => $images->where('status', ImageStatus::Ready)->orderBy('id')])
            ->orderBy('id')
            ->get();
        $available = $stock->availability($perfumes->modelKeys());

        $buyable = $perfumes->filter(fn (Perfume $perfume) => $perfume->buyableSizes($available[$perfume->id]) !== []);

        return Inertia::render('welcome', [
            'sizes' => $this->sizes($perfumes, $available),
            'scents' => $this->scents($buyable),
            'picks' => $this->picks($buyable, $available),
            'spotlight' => $this->spotlight($buyable),
        ]);
    }

    /**
     * Harga mulai per ukuran, hanya dari decant yang sedang bisa dibeli.
     *
     * @param  Collection<int, Perfume>  $perfumes
     * @param  array<int, array<int, int>>  $available
     * @return list<array{size: int, price: int|null, usage: string|null}>
     */
    private function sizes(Collection $perfumes, array $available): array
    {
        $usage = Setting::usageEstimates();

        return array_map(fn (DecantSize $size) => [
            'size' => $size->value,
            'price' => $perfumes
                ->filter(fn (Perfume $perfume) => $available[$perfume->id][$size->value] > 0)
                ->map(fn (Perfume $perfume) => $perfume->prices->firstWhere('size', $size->value)?->price)
                ->filter()
                ->min(),
            'usage' => $usage[$size->value] ?? null,
        ], DecantSize::cases());
    }

    /**
     * Parfum untuk langkah pilih wangi: yang warnanya diisi admin.
     *
     * @param  Collection<int, Perfume>  $buyable
     * @return list<array<string, mixed>>
     */
    private function scents(Collection $buyable): array
    {
        return array_values($buyable
            ->filter(fn (Perfume $perfume) => $perfume->scene_color !== null)
            ->take(self::SCENE_PERFUMES)
            ->map(fn (Perfume $perfume) => [
                'id' => $perfume->id,
                'slug' => $perfume->slug,
                'name' => $perfume->name,
                'brand' => $perfume->brand,
                'color' => $perfume->scene_color,
                'ingredients' => $perfume->scene_ingredients ?? [],
                'notes' => [
                    'top' => $perfume->top_notes,
                    'middle' => $perfume->middle_notes,
                    'base' => $perfume->base_notes,
                ],
            ])
            ->all());
    }

    /**
     * Koleksi pilihan: parfum terbaru yang bisa dibeli.
     *
     * @param  Collection<int, Perfume>  $buyable
     * @param  array<int, array<int, int>>  $available
     * @return list<array<string, mixed>>
     */
    private function picks(Collection $buyable, array $available): array
    {
        return array_values($buyable->sortByDesc('id')->take(self::PICKS)->map(function (Perfume $perfume) use ($available) {
            $image = $perfume->images->first();

            return [
                ...PerfumeCard::make($perfume, $available[$perfume->id]),
                'image' => $image === null ? null : [
                    'alt' => $image->alt,
                    'sources' => ImageSources::make($image),
                ],
            ];
        })->all());
    }

    /**
     * Satu parfum untuk bagian kesan pemilik parfum. Yang sudah punya kesan didahulukan.
     *
     * @param  Collection<int, Perfume>  $buyable
     * @return array{slug: string, name: string, brand: string, impression: string|null, remaining: int, initial: int}|null
     */
    private function spotlight(Collection $buyable): ?array
    {
        $perfume = $buyable->first(fn (Perfume $perfume) => filled($perfume->impression)) ?? $buyable->first();

        if ($perfume === null) {
            return null;
        }

        $bottles = $perfume->bottles()->where('status', BottleStatus::Active)->get(['remaining', 'initial_volume']);

        return [
            'slug' => $perfume->slug,
            'name' => $perfume->name,
            'brand' => $perfume->brand,
            'impression' => $perfume->impression,
            'remaining' => (int) $bottles->sum('remaining'),
            'initial' => (int) $bottles->sum('initial_volume'),
        ];
    }
}
