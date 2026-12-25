<?php

namespace Tests\Feature;

use App\Models\Perfume;
use App\Models\Setting;
use App\Models\User;
use App\Services\Stock\BottleData;
use App\Services\Stock\StockService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class HomeTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @param  array<string, mixed>  $attributes
     * @param  array<int, int>  $prices
     */
    private function perfume(array $attributes = [], array $prices = [20 => 40_000], int $remaining = 500): Perfume
    {
        $perfume = Perfume::factory()->create(['scene_color' => '#c6a15b', ...$attributes]);

        foreach ($prices as $size => $price) {
            $perfume->prices()->create(['size' => $size, 'price' => $price]);
        }

        app(StockService::class)->receiveBottle(
            $perfume,
            new BottleData(1000, $remaining, 1_000_000, null),
            User::factory()->admin()->create(),
        );

        return $perfume;
    }

    public function test_an_empty_shop_shows_sizes_without_invented_numbers(): void
    {
        $this->get('/')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('welcome')
            ->where('sizes', [
                ['size' => 20, 'price' => null, 'usage' => null],
                ['size' => 50, 'price' => null, 'usage' => null],
                ['size' => 100, 'price' => null, 'usage' => null],
            ])
            ->where('scents', []));
    }

    public function test_starting_prices_only_count_decants_that_can_be_bought(): void
    {
        $this->perfume(prices: [20 => 40_000, 50 => 90_000]);
        $this->perfume(prices: [20 => 30_000, 50 => 60_000], remaining: 30);
        $this->perfume(['is_visible' => false], [20 => 1_000]);

        $this->get('/')->assertInertia(fn (Assert $page) => $page
            ->where('sizes.0.price', 30_000)
            ->where('sizes.1.price', 90_000)
            ->where('sizes.2.price', null));
    }

    public function test_usage_estimates_appear_once_the_owner_fills_them(): void
    {
        Setting::create(['key' => 'usage_estimates', 'value' => ['50' => 'Isian pemilik']]);

        $this->get('/')->assertInertia(fn (Assert $page) => $page
            ->where('sizes.0.usage', null)
            ->where('sizes.1.usage', 'Isian pemilik'));
    }

    public function test_the_scene_uses_at_most_three_chosen_perfumes_in_stock(): void
    {
        $this->perfume(['name' => 'Tanpa warna', 'scene_color' => null]);
        $this->perfume(['name' => 'Habis'], remaining: 0);
        $this->perfume(['name' => 'Tersembunyi', 'is_visible' => false]);
        $this->perfume(['name' => 'Satu', 'top_notes' => 'Bergamot', 'scene_ingredients' => ['bergamot', 'kayu-manis']]);
        $this->perfume(['name' => 'Dua']);
        $this->perfume(['name' => 'Tiga']);
        $this->perfume(['name' => 'Empat']);

        $this->get('/')->assertInertia(fn (Assert $page) => $page
            ->has('scents', 3)
            ->where('scents.0.name', 'Satu')
            ->where('scents.0.color', '#c6a15b')
            ->where('scents.0.ingredients', ['bergamot', 'kayu-manis'])
            ->where('scents.0.notes.top', 'Bergamot')
            ->where('scents.1.ingredients', [])
            ->where('scents.2.name', 'Tiga'));
    }
}
