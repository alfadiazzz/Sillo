<?php

namespace Tests\Feature\Shop;

use App\Enums\TagType;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class CatalogTest extends TestCase
{
    use RefreshDatabase;
    use StocksPerfumes;

    /** @param  list<string>  $names */
    private function assertCatalog(string $query, array $names): void
    {
        $this->get('/koleksi?'.$query)->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('koleksi')
            ->where('perfumes', fn ($perfumes) => collect($perfumes)->pluck('name')->all() === $names));
    }

    private function fillShelf(): void
    {
        $ceri = $this->perfume(['name' => 'Dark Secret', 'brand' => 'Mykonos', 'gender' => 'pria'], [20 => 15_500, 50 => 29_500], scents: ['Buah', 'Rempah']);
        $this->tag($ceri, TagType::Mood, ['Malam']);
        $mawar = $this->perfume(['name' => 'Sparkling Rosé', 'brand' => 'Mykonos', 'gender' => 'wanita'], [20 => 12_000, 50 => 40_000], scents: ['Bunga']);
        $this->tag($mawar, TagType::Mood, ['Santai']);
        $this->perfume(['name' => 'Island', 'brand' => 'Khadlaj', 'gender' => 'unisex'], [20 => 14_000], remaining: 0, scents: ['Buah']);
        $this->perfume(['name' => 'Tersembunyi', 'is_visible' => false], scents: ['Rahasia']);
    }

    public function test_it_lists_visible_perfumes_newest_first_with_sold_out_ones_last(): void
    {
        $this->fillShelf();

        $this->assertCatalog('', ['Sparkling Rosé', 'Dark Secret', 'Island']);
        $this->get('/koleksi')->assertInertia(fn (Assert $page) => $page
            ->where('total', 3)
            ->where('perfumes.0.price', 12_000)
            ->where('perfumes.0.sizes', [20, 50])
            ->where('perfumes.2.soldOut', true));
    }

    /** @return array<string, array{string, list<string>}> */
    public static function filters(): array
    {
        return [
            'nama tanpa aksen' => ['q=rose', ['Sparkling Rosé']],
            'merek dan nama' => ['q=mykonos+dark', ['Dark Secret']],
            'tidak ditemukan' => ['q=oud', []],
            'karakter khusus dicari apa adanya' => ['q=%25', []],
            'aroma, salah satu cukup' => ['aroma[]=buah&aroma[]=bunga', ['Sparkling Rosé', 'Dark Secret', 'Island']],
            'aroma dan suasana harus cocok' => ['aroma[]=buah&suasana[]=malam', ['Dark Secret']],
            'untuk' => ['untuk[]=wanita&untuk[]=pria', ['Sparkling Rosé', 'Dark Secret']],
            'ukuran hanya yang bisa dibeli' => ['ukuran=5', ['Sparkling Rosé', 'Dark Secret']],
            'harga mulai' => ['maks=14000', ['Sparkling Rosé', 'Island']],
            'harga pada ukuran' => ['ukuran=5&maks=30000', ['Dark Secret']],
            'sembunyikan yang habis' => ['aroma[]=buah&ada=1', ['Dark Secret']],
            'termurah' => ['urut=termurah', ['Sparkling Rosé', 'Dark Secret', 'Island']],
            'termurah pada ukuran' => ['urut=termurah&ukuran=5', ['Dark Secret', 'Sparkling Rosé']],
            'isian ngawur diabaikan' => ['q[]=x&aroma=buah&aroma[][]=x&ukuran=7&maks=abc&urut=acak&untuk[]=robot', ['Sparkling Rosé', 'Dark Secret', 'Island']],
        ];
    }

    /** @param  list<string>  $names */
    #[DataProvider('filters')]
    public function test_filters(string $query, array $names): void
    {
        $this->fillShelf();

        $this->assertCatalog($query, $names);
    }

    public function test_the_card_price_follows_the_chosen_size(): void
    {
        $this->fillShelf();

        $this->get('/koleksi?ukuran=5&urut=termurah')->assertInertia(fn (Assert $page) => $page
            ->where('perfumes.0.price', 29_500)
            ->where('filters.ukuran', 5)
            ->where('filters.urut', 'termurah'));
    }

    public function test_only_options_used_by_visible_perfumes_are_offered(): void
    {
        $this->fillShelf();

        $this->get('/koleksi')->assertInertia(fn (Assert $page) => $page
            ->where('options.aroma', [
                ['value' => 'buah', 'label' => 'Buah'],
                ['value' => 'rempah', 'label' => 'Rempah'],
                ['value' => 'bunga', 'label' => 'Bunga'],
            ])
            ->where('options.suasana.0.value', 'malam')
            ->where('options.untuk', [
                ['value' => 'wanita', 'label' => 'Wanita'],
                ['value' => 'pria', 'label' => 'Pria'],
                ['value' => 'unisex', 'label' => 'Unisex'],
            ]));
    }

    public function test_an_empty_shelf_still_opens(): void
    {
        $this->get('/koleksi')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('perfumes', [])
            ->where('total', 0)
            ->where('options.aroma', []));
    }
}
