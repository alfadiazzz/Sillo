<?php

namespace App\Http\Controllers;

use App\Enums\DecantSize;
use App\Models\Perfume;
use App\Models\Setting;
use App\Services\Stock\StockService;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    private const SCENE_PERFUMES = 3;

    public function __invoke(StockService $stock): Response
    {
        $perfumes = Perfume::query()->where('is_visible', true)->with('prices')->orderBy('id')->get();
        $available = $stock->availability($perfumes->modelKeys());

        return Inertia::render('welcome', [
            'sizes' => $this->sizes($perfumes, $available),
            'scents' => $this->scents($perfumes, $available),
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
     * Parfum untuk langkah pilih wangi: yang warnanya diisi admin dan stoknya ada.
     *
     * @param  Collection<int, Perfume>  $perfumes
     * @param  array<int, array<int, int>>  $available
     * @return list<array<string, mixed>>
     */
    private function scents(Collection $perfumes, array $available): array
    {
        return array_values($perfumes
            ->filter(fn (Perfume $perfume) => $perfume->scene_color !== null
                && $perfume->prices->contains(fn ($price) => $available[$perfume->id][$price->size] > 0))
            ->take(self::SCENE_PERFUMES)
            ->map(fn (Perfume $perfume) => [
                'id' => $perfume->id,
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
}
