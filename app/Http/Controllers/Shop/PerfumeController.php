<?php

namespace App\Http\Controllers\Shop;

use App\Enums\BottleStatus;
use App\Enums\ImageStatus;
use App\Enums\ReviewStatus;
use App\Enums\TagType;
use App\Http\Controllers\Controller;
use App\Http\Resources\ImageSources;
use App\Http\Resources\Shop\PerfumeCard;
use App\Http\Resources\Shop\ProductSchema;
use App\Models\Bottle;
use App\Models\Perfume;
use App\Models\PerfumeImage;
use App\Models\PerfumePrice;
use App\Models\Review;
use App\Models\Setting;
use App\Models\Tag;
use App\Services\Stock\StockService;
use App\Support\BrandVideo;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PerfumeController extends Controller
{
    private const SIMILAR = 4;

    // shortcut: ulasan ke-51 dan seterusnya tidak tampil, tambahkan halaman kalau sudah sebanyak itu.
    private const REVIEWS = 50;

    public function __invoke(Request $request, Perfume $perfume, StockService $stock): Response
    {
        abort_unless($perfume->is_visible, 404);

        $perfume->load(['prices', 'tags']);
        $available = $stock->availability([$perfume->id])[$perfume->id];
        $bottles = $perfume->bottles()->where('status', BottleStatus::Active)->orderBy('id')->get();

        $sizes = array_values($perfume->prices->sortBy('size')->map(fn (PerfumePrice $price) => [
            'size' => $price->size,
            'price' => $price->price,
            'available' => $available[$price->size],
        ])->all());
        $photos = $this->photos($perfume, $bottles);
        $reviews = $this->reviews($perfume);

        return Inertia::render('parfum', [
            'perfume' => [
                ...$perfume->only([
                    'id', 'name', 'brand', 'tagline', 'concentration', 'release_year', 'impression', 'best_for',
                    'longevity', 'notes_source_url',
                ]),
                'color' => $perfume->scene_color,
                'notes' => [
                    'top' => $perfume->top_notes,
                    'middle' => $perfume->middle_notes,
                    'base' => $perfume->base_notes,
                ],
                'sizes' => $sizes,
                'bottles' => $this->bottles($bottles),
                'photos' => $photos,
                'video' => BrandVideo::make($perfume->official_video_url),
            ],
            'wished' => $request->user()?->wishlist()->whereKey($perfume->id)->exists() ?? false,
            'reviews' => $reviews,
            'schema' => ProductSchema::make($perfume, $sizes, $photos, $reviews, Setting::salesClosed()),
            'similar' => $this->similar($perfume, $stock),
        ]);
    }

    /**
     * @param  Collection<int, Bottle>  $bottles
     * @return array{count: int, remaining: int, initial: int, batches: list<string>}|null
     */
    private function bottles(Collection $bottles): ?array
    {
        if ($bottles->isEmpty()) {
            return null;
        }

        return [
            'count' => $bottles->count(),
            'remaining' => (int) $bottles->sum('remaining'),
            'initial' => (int) $bottles->sum('initial_volume'),
            'batches' => array_values($bottles->pluck('batch_code')->filter()->unique()->all()),
        ];
    }

    /**
     * Foto parfum, lalu foto kode batch dari botol yang masih dipakai.
     *
     * @param  Collection<int, Bottle>  $bottles
     * @return list<array{id: int, alt: string, sources: list<array{width: int, url: string}>}>
     */
    private function photos(Perfume $perfume, Collection $bottles): array
    {
        $images = PerfumeImage::query()
            ->where('perfume_id', $perfume->id)
            ->where('status', ImageStatus::Ready)
            ->where(fn ($query) => $query->whereNull('bottle_id')->orWhereIn('bottle_id', $bottles->modelKeys()))
            ->orderByRaw('bottle_id is not null')
            ->orderBy('id')
            ->get();

        return array_values($images->map(fn (PerfumeImage $image) => [
            'id' => $image->id,
            'alt' => $image->alt,
            'sources' => ImageSources::make($image),
        ])->all());
    }

    /** @return array{count: int, average: float|null, items: list<array<string, mixed>>} */
    private function reviews(Perfume $perfume): array
    {
        $shown = Review::query()->where('perfume_id', $perfume->id)->where('status', ReviewStatus::Shown);
        $average = (clone $shown)->avg('rating');

        return [
            'count' => (clone $shown)->count(),
            'average' => $average === null ? null : round((float) $average, 1),
            'items' => array_values($shown->with('order.items')->latest('id')->limit(self::REVIEWS)->get()
                ->map(fn (Review $review) => [
                    ...$review->only(['id', 'name', 'rating', 'body']),
                    'sizes' => $review->sizes(),
                    'boughtAt' => $review->order?->created_at,
                ])->all()),
        ];
    }

    /**
     * Parfum yang paling banyak berbagi tag aroma dan masih bisa dibeli.
     *
     * @return list<array<string, mixed>>
     */
    private function similar(Perfume $perfume, StockService $stock): array
    {
        $scents = $perfume->tags->filter(fn (Tag $tag) => $tag->type === TagType::Scent)->modelKeys();

        if ($scents === []) {
            return [];
        }

        $perfumes = Perfume::query()
            ->where('is_visible', true)
            ->whereKeyNot($perfume->id)
            ->whereHas('tags', fn ($tags) => $tags->whereKey($scents))
            ->withCount(['tags as shared' => fn ($tags) => $tags->whereKey($scents)])
            ->with('prices')
            ->orderByDesc('shared')
            ->orderByDesc('id')
            ->get();
        $available = $stock->availability($perfumes->modelKeys());

        return array_values($perfumes
            ->map(fn (Perfume $perfume) => PerfumeCard::make($perfume, $available[$perfume->id]))
            ->where('soldOut', false)
            ->take(self::SIMILAR)
            ->all());
    }
}
