<?php

namespace Tests\Feature\Shop;

use App\Models\Perfume;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class PerfumePageTest extends TestCase
{
    use RefreshDatabase;
    use StocksPerfumes;

    public function test_it_shows_every_priced_size_with_its_stock(): void
    {
        $this->perfume(['slug' => 'dark-secret', 'name' => 'Dark Secret'], [100 => 64_500, 20 => 15_500], remaining: 60);

        $this->get('/parfum/dark-secret')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('parfum')
            ->where('perfume.name', 'Dark Secret')
            ->where('perfume.sizes', [
                ['size' => 20, 'price' => 15_500, 'available' => 2],
                ['size' => 100, 'price' => 64_500, 'available' => 0],
            ]));
    }

    public function test_hidden_and_unknown_perfumes_are_not_found(): void
    {
        $this->perfume(['slug' => 'rahasia', 'is_visible' => false]);

        $this->get('/parfum/rahasia')->assertNotFound()
            ->assertInertia(fn (Assert $page) => $page->component('error')->where('status', 404));
        $this->get('/parfum/tidak-ada')->assertNotFound();
        $this->get('/alamat-ngawur')->assertNotFound()
            ->assertInertia(fn (Assert $page) => $page->component('error')->where('auth.user', null));
    }

    public function test_only_active_bottles_are_counted_and_their_cost_stays_private(): void
    {
        $perfume = $this->perfume(['slug' => 'a'], remaining: 400);
        $this->bottle($perfume, 100, 500, 'B-2');
        $this->bottle($perfume, 900, 1000, 'B-3')->forceFill(['status' => 'nonaktif'])->save();

        $this->get('/parfum/a')
            ->assertInertia(fn (Assert $page) => $page
                ->where('perfume.bottles', ['count' => 2, 'remaining' => 500, 'initial' => 1500, 'batches' => ['B-2']]))
            ->assertDontSee('1234567')
            ->assertDontSee('purchase_price');
    }

    public function test_a_perfume_without_active_bottles_has_no_gauge(): void
    {
        $perfume = Perfume::factory()->create(['slug' => 'kosong']);
        $perfume->prices()->create(['size' => 20, 'price' => 10_000]);

        $this->get('/parfum/kosong')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('perfume.bottles', null)
            ->where('perfume.sizes.0.available', 0)
            ->where('perfume.photos', [])
            ->where('similar', []));
    }

    public function test_photos_are_finished_and_never_from_an_inactive_bottle(): void
    {
        $perfume = $this->perfume(['slug' => 'foto']);
        $active = $perfume->bottles()->firstOrFail();
        $inactive = $this->bottle($perfume, 100);
        $inactive->forceFill(['status' => 'nonaktif'])->save();

        foreach ([['batch', $active->id, 'siap'], ['lama', $inactive->id, 'siap'], ['proses', null, 'menunggu'], ['botol', null, 'siap']] as [$alt, $bottle, $status]) {
            $perfume->images()->forceCreate([
                'bottle_id' => $bottle, 'key' => (string) Str::uuid(), 'original_path' => 'asli.jpg',
                'alt' => $alt, 'status' => $status, 'widths' => [480],
            ]);
        }

        $this->get('/parfum/foto')->assertInertia(fn (Assert $page) => $page
            ->has('perfume.photos', 2)
            ->where('perfume.photos.0.alt', 'botol')
            ->where('perfume.photos.1.alt', 'batch')
            ->missing('perfume.photos.0.original_path'));
    }

    /** @return array<string, array{string, string|null, string}> */
    public static function videos(): array
    {
        return [
            'tiktok' => ['https://www.tiktok.com/@merek/video/7368091888529837318?lang=id', 'https://www.tiktok.com/player/v1/7368091888529837318', 'TikTok'],
            'tiktok tanpa id' => ['https://www.tiktok.com/@merek', null, 'TikTok'],
            'youtube' => ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ', 'YouTube'],
            'youtu.be' => ['https://youtu.be/dQw4w9WgXcQ?si=x', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ', 'YouTube'],
            'shorts' => ['https://youtube.com/shorts/dQw4w9WgXcQ', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ', 'YouTube'],
        ];
    }

    #[DataProvider('videos')]
    public function test_the_brand_video_gets_a_player_only_when_the_link_has_an_id(string $url, ?string $embed, string $provider): void
    {
        $this->perfume(['slug' => 'video', 'official_video_url' => $url]);

        $this->get('/parfum/video')->assertInertia(fn (Assert $page) => $page
            ->where('perfume.video.url', $url)
            ->where('perfume.video.embed', $embed)
            ->where('perfume.video.provider', $provider));
    }

    public function test_similar_perfumes_share_the_most_scents_and_can_be_bought(): void
    {
        $this->perfume(['slug' => 'utama'], scents: ['Manis', 'Kayu']);
        $this->perfume(['name' => 'Satu sama'], scents: ['Manis']);
        $this->perfume(['name' => 'Dua sama'], scents: ['Manis', 'Kayu']);
        $this->perfume(['name' => 'Beda'], scents: ['Segar']);
        $this->perfume(['name' => 'Habis'], remaining: 0, scents: ['Manis', 'Kayu']);
        $this->perfume(['name' => 'Tersembunyi', 'is_visible' => false], scents: ['Manis', 'Kayu']);

        $this->get('/parfum/utama')->assertInertia(fn (Assert $page) => $page
            ->has('similar', 2)
            ->where('similar.0.name', 'Dua sama')
            ->where('similar.1.name', 'Satu sama'));
    }

    public function test_at_most_four_similar_perfumes_are_shown(): void
    {
        $this->perfume(['slug' => 'utama'], scents: ['Manis']);

        foreach (range(1, 5) as $ignored) {
            $this->perfume(scents: ['Manis']);
        }

        $this->get('/parfum/utama')->assertInertia(fn (Assert $page) => $page->has('similar', 4));
    }
}
