<?php

namespace App\Http\Controllers\Admin;

use App\Enums\SceneIngredient;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\PerfumeRequest;
use App\Http\Resources\Admin\BottleSummary;
use App\Http\Resources\Admin\ImageSummary;
use App\Models\Perfume;
use App\Models\Tag;
use App\Services\Stock\StockService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class PerfumeController extends Controller
{
    public function index(StockService $stock): Response
    {
        $perfumes = Perfume::query()
            ->with('prices')
            ->withCount('bottles')
            ->withSum('bottles', 'remaining')
            ->orderBy('brand')->orderBy('name')
            ->get();
        $available = $stock->availability($perfumes->modelKeys());

        return Inertia::render('admin/perfumes/index', [
            'perfumes' => $perfumes->map(fn (Perfume $perfume) => [
                'id' => $perfume->id,
                'name' => $perfume->name,
                'brand' => $perfume->brand,
                'is_visible' => $perfume->is_visible,
                'bottles_count' => (int) $perfume->getAttribute('bottles_count'),
                'remaining' => (int) $perfume->getAttribute('bottles_sum_remaining'),
                'available' => $available[$perfume->id],
                'prices' => (object) $perfume->prices->pluck('price', 'size')->all(),
            ]),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('admin/perfumes/create', [
            'tags' => $this->tags(),
            'ingredients' => SceneIngredient::options(),
        ]);
    }

    public function store(PerfumeRequest $request): RedirectResponse
    {
        $perfume = DB::transaction(function () use ($request) {
            $perfume = Perfume::create([...$request->perfumeData(), 'slug' => $this->uniqueSlug($request)]);
            $this->syncDetails($perfume, $request);

            return $perfume;
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Parfum disimpan. Sekarang tambahkan foto dan botolnya.']);

        return to_route('admin.perfumes.edit', $perfume);
    }

    public function edit(Perfume $perfume, StockService $stock): Response
    {
        $perfume->load(['prices', 'tags', 'images', 'bottles']);

        return Inertia::render('admin/perfumes/edit', [
            'perfume' => [
                ...$perfume->only([
                    'id', 'name', 'slug', 'brand', 'tagline', 'gender', 'concentration', 'release_year',
                    'top_notes', 'middle_notes', 'base_notes', 'impression', 'best_for', 'longevity',
                    'official_video_url', 'notes_source_url', 'is_visible', 'scene_color', 'scene_ingredients',
                ]),
                'prices' => (object) $perfume->prices->pluck('price', 'size')->all(),
                'tags' => $perfume->tags->modelKeys(),
            ],
            'images' => $perfume->images->map(ImageSummary::make(...)),
            'bottles' => $perfume->bottles->map(BottleSummary::make(...)),
            'available' => $stock->availability([$perfume->id])[$perfume->id],
            'tags' => $this->tags(),
            'ingredients' => SceneIngredient::options(),
        ]);
    }

    public function update(PerfumeRequest $request, Perfume $perfume): RedirectResponse
    {
        DB::transaction(function () use ($request, $perfume) {
            $perfume->update($request->perfumeData());
            $this->syncDetails($perfume, $request);
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Perubahan disimpan.']);

        return back();
    }

    private function syncDetails(Perfume $perfume, PerfumeRequest $request): void
    {
        $prices = $request->prices();
        $perfume->prices()->whereNotIn('size', array_keys($prices))->delete();

        foreach ($prices as $size => $price) {
            $perfume->prices()->updateOrCreate(['size' => $size], ['price' => $price]);
        }

        $perfume->tags()->sync($request->validated('tags'));
    }

    private function uniqueSlug(PerfumeRequest $request): string
    {
        $base = Str::slug($request->validated('brand').' '.$request->validated('name')) ?: 'parfum';
        $slug = $base;

        for ($i = 2; Perfume::query()->where('slug', $slug)->exists(); $i++) {
            $slug = "{$base}-{$i}";
        }

        return $slug;
    }

    /** @return list<array<string, mixed>> */
    private function tags(): array
    {
        return array_values(Tag::query()->orderBy('type')->orderBy('name')->get()
            ->map(fn (Tag $tag) => $tag->only(['id', 'type', 'name']))
            ->all());
    }
}
