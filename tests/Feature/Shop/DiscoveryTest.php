<?php

namespace Tests\Feature\Shop;

use App\Enums\TagType;
use App\Models\Bundle;
use App\Models\Setting;
use App\Services\Checkout\Cart;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia as Assert;
use Symfony\Component\HttpFoundation\Response;
use Tests\TestCase;

class DiscoveryTest extends TestCase
{
    use RefreshDatabase;
    use StocksPerfumes;

    /**
     * @param  array<string, mixed>  $changes
     * @return list<string>
     */
    private function names(array $changes = []): array
    {
        $names = [];
        $this->get('/kuis/hasil?'.http_build_query(['untuk' => 'kerja', 'suasana' => 'malam', 'suka' => ['buah', 'rempah'], 'hindari' => ['segar'], 'budget' => 30_000, ...$changes]))
            ->assertInertia(function (Assert $page) use (&$names) {
                $names = array_column($page->component('kuis-hasil')->toArray()['props']['results'], 'name');
            });

        return $names;
    }

    public function test_the_quiz_ranks_matches_and_always_drops_avoided_scents(): void
    {
        $prices = [20 => 15_000, 50 => 28_000];
        $best = $this->perfume(['name' => 'Terbaik'], $prices, scents: ['Buah', 'Rempah']);
        $this->tag($best, TagType::Mood, ['Malam']);
        $this->tag($best, TagType::Occasion, ['Kerja']);
        $this->perfume(['name' => 'Sebagian'], $prices, scents: ['Buah']);
        $avoided = $this->perfume(['name' => 'Dihindari'], $prices, scents: ['Buah', 'Rempah', 'Segar']);
        $this->tag($avoided, TagType::Mood, ['Malam', 'Kerja']);
        $this->perfume(['name' => 'Kemahalan'], [50 => 31_000], scents: ['Buah', 'Rempah']);
        $this->perfume(['name' => 'Habis'], $prices, remaining: 0, scents: ['Buah', 'Rempah']);
        $this->perfume(['name' => 'Tersembunyi', 'is_visible' => false], $prices, scents: ['Buah']);
        $this->perfume(['name' => 'Tidak disuka'], $prices, scents: ['Kayu']);

        $this->assertSame(['Terbaik', 'Sebagian'], $this->names());
        $this->assertEqualsCanonicalizing(['Terbaik', 'Dihindari', 'Kemahalan'], $this->names(['hindari' => [], 'budget' => null]));
        $this->assertSame([], $this->names(['suka' => ['bunga']]));
        $this->get('/kuis/hasil?untuk=salah')->assertRedirect('/kuis');
        $this->get('/kuis?untuk[]=x&suka=y&langkah=99')->assertOk();
    }

    public function test_quiz_results_go_to_the_cart_as_samples_once(): void
    {
        $ids = [$this->perfume()->id, $this->perfume()->id, $this->perfume(remaining: 0)->id];

        $response = $this->post('/keranjang/coba', ['perfumes' => $ids])->assertRedirect('/keranjang');
        $this->assertSame([[$ids[0], 20, 1, 40_000], [$ids[1], 20, 1, 40_000]], $this->cartOf($response)['l']);
    }

    public function test_a_pack_needs_five_different_perfumes_in_stock(): void
    {
        Setting::put('pack_discount', 10);
        $ids = array_map(fn () => $this->perfume(prices: [20 => 20_005])->id, range(1, 5));
        $empty = $this->perfume(remaining: 0)->id;
        $hidden = $this->perfume(['is_visible' => false])->id;
        $post = fn (array $perfumes) => $this->from('/paket-coba')->post('/paket-coba', ['perfumes' => $perfumes]);

        $post([$ids[0], $ids[0], $ids[1], $ids[2], $ids[3]])->assertSessionHasErrors();
        $post(array_slice($ids, 0, 4))->assertSessionHasErrors('perfumes');
        $post([...array_slice($ids, 0, 4), $empty])->assertSessionHasErrors('pack');
        $post([...array_slice($ids, 0, 4), $hidden])->assertSessionHasErrors('pack');

        // 100.025 dikurangi 10% yang dibulatkan
        $pack = array_values($this->cartOf($post($ids)->assertRedirect('/keranjang'))['p'])[0];
        $this->assertSame([$ids, null, 90_022], $pack);

        $this->withCredentials()->withCookie(Cart::COOKIE, (string) json_encode(['l' => [], 'p' => ['pabc' => $pack], 'v' => null]))
            ->get('/keranjang')->assertInertia(fn (Assert $page) => $page
            ->where('cart.packs.0.price', 90_022)->where('cart.packs.0.seenTotal', 90_022)->where('cart.packDiscount', 10_003));
    }

    public function test_bundles_are_offered_only_when_complete_and_keep_their_name(): void
    {
        $ids = array_map(fn () => $this->perfume()->id, range(1, 5));
        $empty = $this->perfume(remaining: 0)->id;
        Bundle::create(['name' => 'Paket malam', 'is_visible' => true])->perfumes()->attach($ids);
        Bundle::create(['name' => 'Paket habis', 'is_visible' => true])->perfumes()->attach([...array_slice($ids, 0, 4), $empty]);
        Bundle::create(['name' => 'Rahasia', 'is_visible' => false])->perfumes()->attach($ids);

        $this->get('/paket-coba')->assertInertia(fn (Assert $page) => $page->has('perfumes', 6)->has('bundles', 1)->where('bundles.0.name', 'Paket malam'));
        $pack = array_values($this->cartOf($this->post('/paket-coba', ['perfumes' => array_reverse($ids)]))['p'])[0];
        $this->assertSame('Paket malam', $pack[1]);
    }

    /**
     * @param  TestResponse<Response>  $response
     * @return array<string, mixed>
     */
    private function cartOf(TestResponse $response): array
    {
        return json_decode((string) $response->getCookie(Cart::COOKIE)?->getValue(), true);
    }
}
