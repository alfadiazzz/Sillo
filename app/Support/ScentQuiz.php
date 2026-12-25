<?php

namespace App\Support;

use App\Enums\DecantSize;
use App\Enums\TagType;
use App\Models\Perfume;
use App\Models\Tag;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

/**
 * Menilai kecocokan parfum dari tag yang diisi admin. Aroma yang dihindari dan harga di atas budget
 * selalu menyingkirkan parfum, sebanyak apa pun yang cocok.
 */
final class ScentQuiz
{
    private const RESULTS = 3;

    /** Pilihan, tulisannya, dan kata yang dicari di nama tag suasana atau kegunaan. */
    private const OCCASIONS = [
        'santai' => ['Santai sehari-hari', ['santai', 'harian']],
        'kerja' => ['Kerja atau kuliah', ['kerja', 'kuliah', 'kantor']],
        'acara' => ['Acara khusus', ['acara', 'pesta', 'kencan']],
        'bebas' => ['Belum tahu', []],
    ];

    private const MOODS = [
        'panas' => ['Siang yang panas', ['siang', 'panas']],
        'ac' => ['Ruangan ber-AC', ['ac', 'ruangan', 'kerja', 'kantor']],
        'malam' => ['Malam yang sejuk', ['malam', 'sejuk']],
        'bebas' => ['Bebas', []],
    ];

    private const BUDGETS = [25_000, 30_000, 35_000];

    /** Aroma yang biasanya dipakai saat panas, walaupun belum ada tag suasananya. */
    private const FRESH = 'segar';

    /**
     * @param  list<string>  $liked
     * @param  list<string>  $avoided
     */
    private function __construct(
        private readonly string $occasion,
        private readonly string $mood,
        private readonly array $liked,
        private readonly array $avoided,
        private readonly ?int $budget,
    ) {}

    /** @param  array<string, mixed>  $data */
    public static function from(array $data): self
    {
        return new self(
            $data['untuk'],
            $data['suasana'],
            array_values($data['suka']),
            array_values($data['hindari'] ?? []),
            isset($data['budget']) ? (int) $data['budget'] : null,
        );
    }

    /** @return array<string, mixed> */
    public static function rules(): array
    {
        return [
            'untuk' => ['required', 'in:'.implode(',', array_keys(self::OCCASIONS))],
            'suasana' => ['required', 'in:'.implode(',', array_keys(self::MOODS))],
            'suka' => ['required', 'array', 'max:20'],
            'suka.*' => ['string', 'max:60'],
            'hindari' => ['nullable', 'array', 'max:20'],
            'hindari.*' => ['string', 'max:60'],
            'budget' => ['nullable', 'in:'.implode(',', self::BUDGETS)],
        ];
    }

    /**
     * @param  Collection<int, Tag>  $scents
     * @return array<string, mixed>
     */
    public static function options(Collection $scents): array
    {
        $list = fn (array $options) => array_map(
            fn (string $value) => ['value' => $value, 'label' => $options[$value][0]],
            array_keys($options),
        );

        return [
            'untuk' => $list(self::OCCASIONS),
            'suasana' => $list(self::MOODS),
            'aroma' => $scents->map(fn (Tag $tag) => ['value' => Str::slug($tag->name), 'label' => $tag->name])->values()->all(),
            'budget' => self::BUDGETS,
        ];
    }

    /**
     * Relasi `prices` dan `tags` harus sudah dimuat.
     *
     * @param  Collection<int, Perfume>  $perfumes
     * @param  array<int, array<int, int>>  $available
     * @return list<array{perfume: Perfume, reason: string}>
     */
    public function match(Collection $perfumes, array $available): array
    {
        return array_values($perfumes
            ->filter(fn (Perfume $perfume) => $perfume->buyableSizes($available[$perfume->id]) !== [] && $this->affordable($perfume))
            ->map(fn (Perfume $perfume) => $this->score($perfume))
            ->filter()
            ->sortBy([['score', 'desc'], ['id', 'desc']])
            ->take(self::RESULTS)
            ->map(fn (array $row) => ['perfume' => $row['perfume'], 'reason' => $row['reason']])
            ->all());
    }

    private function affordable(Perfume $perfume): bool
    {
        $price = $perfume->prices->firstWhere('size', DecantSize::Ml5->value)?->price;

        return $this->budget === null || ($price !== null && $price <= $this->budget);
    }

    /** @return array{id: int, score: int, perfume: Perfume, reason: string}|null */
    private function score(Perfume $perfume): ?array
    {
        $scents = $perfume->tags->where('type', TagType::Scent)->mapWithKeys(fn (Tag $tag) => [Str::slug($tag->name) => Str::lower($tag->name)]);
        $liked = $scents->only($this->liked);

        if ($liked->isEmpty() || $scents->hasAny($this->avoided)) {
            return null;
        }

        [$occasion, $occasionWords] = self::OCCASIONS[$this->occasion];
        [$mood, $moodWords] = self::MOODS[$this->mood];
        $fits = [
            Str::lcfirst($occasion) => $this->tagged($perfume, $occasionWords),
            Str::lcfirst($mood) => $this->tagged($perfume, $moodWords) || ($this->mood === 'panas' && $scents->has(self::FRESH)),
        ];
        $matched = array_keys(array_filter($fits));

        return [
            'id' => $perfume->id,
            'score' => $liked->count() + count($matched),
            'perfume' => $perfume,
            'reason' => 'Ada aroma '.$liked->values()->join(', ', ' dan ').' yang kamu suka'
                .($matched === [] ? '.' : ', dan cocok untuk '.implode(' serta ', $matched).'.'),
        ];
    }

    /** @param  list<string>  $words */
    private function tagged(Perfume $perfume, array $words): bool
    {
        return $perfume->tags->contains(fn (Tag $tag) => $tag->type !== TagType::Scent
            && array_intersect(explode('-', Str::slug($tag->name)), $words) !== []);
    }
}
