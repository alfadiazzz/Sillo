<?php

namespace App\Support;

use App\Enums\DecantSize;
use App\Enums\Gender;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/**
 * Pilihan pembeli di alamat halaman koleksi. Isian yang tidak dikenal diabaikan,
 * supaya tautan lama atau salah ketik tetap membuka koleksi.
 */
final readonly class CatalogFilters
{
    public const NEWEST = 'terbaru';

    public const CHEAPEST = 'termurah';

    /**
     * @param  int|null  $size  persepuluh ml
     * @param  list<string>  $scents
     * @param  list<string>  $moods
     * @param  list<string>  $genders
     */
    private function __construct(
        public string $search,
        public ?int $size,
        public ?int $maxPrice,
        public array $scents,
        public array $moods,
        public array $genders,
        public bool $inStock,
        public string $sort,
    ) {}

    public static function fromRequest(Request $request): self
    {
        $search = $request->query('q');
        $size = $request->query('ukuran');
        $maxPrice = $request->query('maks');

        return new self(
            search: is_string($search) ? Str::limit(trim($search), 100, '') : '',
            size: is_numeric($size) ? DecantSize::tryFrom((int) round((float) $size * 10))?->value : null,
            maxPrice: is_string($maxPrice) && preg_match('/^[1-9]\d{0,8}$/', $maxPrice) === 1 ? (int) $maxPrice : null,
            scents: self::strings($request, 'aroma'),
            moods: self::strings($request, 'suasana'),
            genders: array_values(array_intersect(self::strings($request, 'untuk'), array_column(Gender::cases(), 'value'))),
            inStock: $request->query('ada') === '1',
            sort: $request->query('urut') === self::CHEAPEST ? self::CHEAPEST : self::NEWEST,
        );
    }

    /** @return array{q: string, ukuran: int|null, maks: int|null, aroma: list<string>, suasana: list<string>, untuk: list<string>, ada: bool, urut: string} */
    public function toArray(): array
    {
        return [
            'q' => $this->search,
            'ukuran' => $this->size === null ? null : intdiv($this->size, 10),
            'maks' => $this->maxPrice,
            'aroma' => $this->scents,
            'suasana' => $this->moods,
            'untuk' => $this->genders,
            'ada' => $this->inStock,
            'urut' => $this->sort,
        ];
    }

    /** @return list<string> */
    private static function strings(Request $request, string $key): array
    {
        $values = $request->query($key);

        return is_array($values) ? array_values(array_unique(array_filter($values, is_string(...)))) : [];
    }
}
