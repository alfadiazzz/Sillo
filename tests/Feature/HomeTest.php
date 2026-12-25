<?php

namespace Tests\Feature;

use App\Models\Perfume;
use App\Models\Setting;
use App\Models\User;
use App\Services\Stock\BottleData;
use App\Services\Stock\StockService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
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
            ->where('scents', [])
            ->where('picks', [])
            ->where('spotlight', null));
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

    public function test_picks_are_the_newest_perfumes_that_can_be_bought(): void
    {
        $this->perfume(['name' => 'Habis'], remaining: 0);
        $this->perfume(['name' => 'Tersembunyi', 'is_visible' => false]);

        foreach (range(1, 7) as $number) {
            $this->perfume(['name' => "Parfum {$number}"]);
        }

        $this->get('/')->assertInertia(fn (Assert $page) => $page
            ->has('picks', 6)
            ->where('picks.0.name', 'Parfum 7')
            ->where('picks.5.name', 'Parfum 2')
            ->where('picks.0.image', null));
    }

    public function test_a_pick_only_shows_sizes_and_prices_that_are_in_stock(): void
    {
        $this->perfume(prices: [20 => 40_000, 50 => 90_000, 100 => 10_000], remaining: 60);

        $this->get('/')->assertInertia(fn (Assert $page) => $page
            ->where('picks.0.sizes', [20, 50])
            ->where('picks.0.price', 40_000)
            ->where('picks.0.color', '#c6a15b')
            ->has('picks.0.slug'));
    }

    public function test_a_pick_uses_its_first_finished_photo(): void
    {
        $perfume = $this->perfume();

        foreach (['menunggu', 'siap'] as $status) {
            $perfume->images()->forceCreate([
                'key' => $key = (string) Str::uuid(),
                'original_path' => 'asli.jpg',
                'alt' => "Foto {$status}",
                'status' => $status,
                'widths' => [480],
            ]);
        }

        $this->get('/')->assertInertia(fn (Assert $page) => $page
            ->where('picks.0.image.alt', 'Foto siap')
            ->where('picks.0.image.sources.0.width', 480)
            ->where('picks.0.image.sources.0.url', fn (string $url) => str_ends_with($url, "parfum/{$key}-480.webp")));
    }

    public function test_the_spotlight_prefers_a_perfume_with_an_impression_and_sums_active_bottles(): void
    {
        $this->perfume(['name' => 'Tanpa kesan']);
        $perfume = $this->perfume(['name' => 'Dengan kesan', 'impression' => 'Hangat.'], remaining: 400);
        $owner = User::factory()->admin()->create();
        app(StockService::class)->receiveBottle($perfume, new BottleData(500, 100, 1_000_000, null), $owner);
        $empty = app(StockService::class)->receiveBottle($perfume, new BottleData(1000, 900, 1_000_000, null), $owner);
        $empty->forceFill(['status' => 'nonaktif'])->save();

        $this->get('/')->assertInertia(fn (Assert $page) => $page
            ->where('spotlight.name', 'Dengan kesan')
            ->where('spotlight.impression', 'Hangat.')
            ->where('spotlight.remaining', 500)
            ->where('spotlight.initial', 1500));
    }
}
