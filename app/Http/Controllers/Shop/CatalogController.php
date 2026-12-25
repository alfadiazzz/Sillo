<?php

namespace App\Http\Controllers\Shop;

use App\Enums\Gender;
use App\Enums\TagType;
use App\Http\Controllers\Controller;
use App\Http\Resources\Shop\PerfumeCard;
use App\Models\Perfume;
use App\Models\Tag;
use App\Services\Stock\StockService;
use App\Support\CatalogFilters;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class CatalogController extends Controller
{
    /**
     * Penyaringan dilakukan di PHP karena stok dihitung per botol, dan isi rak hanya puluhan parfum.
     */
    public function __invoke(Request $request, StockService $stock): Response
    {
        $filters = CatalogFilters::fromRequest($request);
        $perfumes = Perfume::query()
            ->where('is_visible', true)
            ->with(['prices', 'tags'])
            ->orderByDesc('id')
            ->get();
        $available = $stock->availability($perfumes->modelKeys());

        $cards = $perfumes
            ->filter(fn (Perfume $perfume) => $this->matches($perfume, $filters))
            ->map(fn (Perfume $perfume) => PerfumeCard::make($perfume, $available[$perfume->id], $filters->size))
            ->filter(fn (array $card) => ($filters->size === null || in_array($filters->size, $card['sizes'], true))
                && ($filters->maxPrice === null || ($card['price'] !== null && $card['price'] <= $filters->maxPrice))
                && ! ($filters->inStock && $card['soldOut']))
            ->sortBy(fn (array $card) => [
                $card['soldOut'],
                $filters->sort === CatalogFilters::CHEAPEST ? $card['price'] : 0,
            ]);

        return Inertia::render('koleksi', [
            'perfumes' => array_values($cards->all()),
            'total' => $perfumes->count(),
            'filters' => $filters->toArray(),
            'options' => $this->options($perfumes),
        ]);
    }

    private function matches(Perfume $perfume, CatalogFilters $filters): bool
    {
        $text = $this->normalize("{$perfume->name} {$perfume->brand}");

        foreach (explode(' ', $this->normalize($filters->search)) as $word) {
            if ($word !== '' && ! str_contains($text, $word)) {
                return false;
            }
        }

        return $this->hasAny($perfume, TagType::Scent, $filters->scents)
            && $this->hasAny($perfume, TagType::Mood, $filters->moods)
            && ($filters->genders === [] || in_array($perfume->gender->value, $filters->genders, true));
    }

    private function normalize(string $text): string
    {
        return Str::lower(Str::ascii($text));
    }

    /** @param  list<string>  $slugs */
    private function hasAny(Perfume $perfume, TagType $type, array $slugs): bool
    {
        return $slugs === [] || $perfume->tags->contains(
            fn (Tag $tag) => $tag->type === $type && in_array(Str::slug($tag->name), $slugs, true),
        );
    }

    /**
     * Hanya pilihan yang benar-benar dipakai parfum di rak.
     *
     * @param  Collection<int, Perfume>  $perfumes
     * @return array{aroma: list<array{value: string, label: string}>, suasana: list<array{value: string, label: string}>, untuk: list<array{value: string, label: string}>}
     */
    private function options(Collection $perfumes): array
    {
        $tags = $perfumes->flatMap(fn (Perfume $perfume) => $perfume->tags)->unique('id')->sortBy('id');
        $of = fn (TagType $type) => array_values($tags
            ->filter(fn (Tag $tag) => $tag->type === $type)
            ->map(fn (Tag $tag) => ['value' => Str::slug($tag->name), 'label' => $tag->name])
            ->all());
        $genders = array_filter(Gender::cases(), fn (Gender $gender) => $perfumes->contains('gender', $gender));

        return [
            'aroma' => $of(TagType::Scent),
            'suasana' => $of(TagType::Mood),
            'untuk' => array_values(array_map(fn (Gender $gender) => [
                'value' => $gender->value,
                'label' => Str::ucfirst($gender->value),
            ], $genders)),
        ];
    }
}
