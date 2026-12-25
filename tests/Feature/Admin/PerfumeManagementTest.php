<?php

namespace Tests\Feature\Admin;

use App\Enums\TagType;
use App\Models\Perfume;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PerfumeManagementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->actingAs(User::factory()->admin()->create());
    }

    /**
     * @param  array<string, mixed>  $changes
     * @return array<string, mixed>
     */
    private function data(array $changes = []): array
    {
        return [
            'name' => 'Kayu Senja',
            'brand' => 'Merek Contoh',
            'gender' => 'unisex',
            'is_visible' => true,
            'prices' => ['20' => '38000', '50' => '85000', '100' => ''],
            'tags' => [],
            ...$changes,
        ];
    }

    public function test_a_perfume_is_saved_with_prices_and_tags(): void
    {
        $tag = Tag::create(['type' => TagType::Scent, 'name' => 'Kayu']);

        $this->post(route('admin.perfumes.store'), $this->data(['tags' => [$tag->id]]))->assertSessionHasNoErrors();

        $perfume = Perfume::sole();
        $this->assertSame('merek-contoh-kayu-senja', $perfume->slug);
        $this->assertSame([20 => 38000, 50 => 85000], $perfume->prices()->orderBy('size')->pluck('price', 'size')->all());
        $this->assertTrue($perfume->tags->contains($tag));
    }

    public function test_two_perfumes_with_the_same_name_get_different_addresses(): void
    {
        $this->post(route('admin.perfumes.store'), $this->data());
        $this->post(route('admin.perfumes.store'), $this->data());

        $this->assertSame(['merek-contoh-kayu-senja', 'merek-contoh-kayu-senja-2'], Perfume::orderBy('id')->pluck('slug')->all());
    }

    public function test_updating_changes_prices_and_keeps_the_address(): void
    {
        $this->post(route('admin.perfumes.store'), $this->data());
        $perfume = Perfume::sole();

        $this->put(route('admin.perfumes.update', $perfume), $this->data([
            'name' => 'Kayu Malam',
            'prices' => ['20' => '', '50' => '90000', '100' => '170000'],
        ]))->assertSessionHasNoErrors();

        $perfume->refresh();
        $this->assertSame(['Kayu Malam', 'merek-contoh-kayu-senja'], [$perfume->name, $perfume->slug]);
        $this->assertSame([50 => 90000, 100 => 170000], $perfume->prices()->orderBy('size')->pluck('price', 'size')->all());
    }

    public function test_a_visible_perfume_needs_a_price(): void
    {
        $prices = ['20' => '', '50' => '', '100' => ''];

        $this->post(route('admin.perfumes.store'), $this->data(['prices' => $prices]))->assertSessionHasErrors('is_visible');
        $this->post(route('admin.perfumes.store'), $this->data(['prices' => $prices, 'is_visible' => false]))->assertSessionHasNoErrors();
    }

    public function test_unknown_sizes_and_broken_prices_are_refused(): void
    {
        $this->post(route('admin.perfumes.store'), $this->data(['prices' => ['30' => '1000']]))->assertSessionHasErrors('prices');
        $this->post(route('admin.perfumes.store'), $this->data(['prices' => ['20' => '-5']]))->assertSessionHasErrors('prices.20');
        $this->post(route('admin.perfumes.store'), $this->data(['prices' => ['20' => '38.500,5']]))->assertSessionHasErrors('prices.20');
        $this->assertSame(0, Perfume::count());
    }

    public function test_official_video_must_be_a_tiktok_or_youtube_link(): void
    {
        foreach (['javascript:alert(1)', 'http://www.tiktok.com/@a/video/1', 'https://tiktok.com.contoh.id/video/1'] as $url) {
            $this->post(route('admin.perfumes.store'), $this->data(['official_video_url' => $url]))
                ->assertSessionHasErrors('official_video_url');
        }

        $this->post(route('admin.perfumes.store'), $this->data(['official_video_url' => 'https://www.tiktok.com/@merek/video/1']))
            ->assertSessionHasNoErrors();
    }

    public function test_scene_details_are_saved_and_checked(): void
    {
        $this->post(route('admin.perfumes.store'), $this->data([
            'scene_color' => '#8A3B12',
            'scene_ingredients' => ['bergamot', 'kayu-manis'],
        ]))->assertSessionHasNoErrors();

        $perfume = Perfume::sole();
        $this->assertSame(['#8a3b12', ['bergamot', 'kayu-manis']], [$perfume->scene_color, $perfume->scene_ingredients]);

        $this->post(route('admin.perfumes.store'), $this->data(['scene_color' => 'merah']))->assertSessionHasErrors('scene_color');
        $this->post(route('admin.perfumes.store'), $this->data(['scene_ingredients' => ['vanila']]))
            ->assertSessionHasErrors('scene_ingredients.0');
    }

    public function test_the_list_shows_availability_per_size(): void
    {
        $perfume = Perfume::factory()->create();
        $this->post(route('admin.bottles.store', $perfume), ['initial_volume' => '100', 'remaining' => '70', 'purchase_price' => '1500000']);

        $this->get(route('admin.perfumes.index'))->assertInertia(fn (Assert $page) => $page
            ->component('admin/perfumes/index')
            ->where('perfumes.0.available.50', 13)
            ->where('perfumes.0.remaining', 700));
    }

    public function test_tags_can_be_added_once_and_only_removed_when_unused(): void
    {
        $this->post(route('admin.tags.store'), ['type' => 'aroma', 'name' => 'Kayu'])->assertSessionHasNoErrors();
        $this->post(route('admin.tags.store'), ['type' => 'aroma', 'name' => 'Kayu'])->assertSessionHasErrors('name');
        $tag = Tag::sole();
        $perfume = Perfume::factory()->create();
        $perfume->tags()->attach($tag);

        $this->delete(route('admin.tags.destroy', $tag))->assertSessionHasErrors('tag');
        $perfume->tags()->detach();
        $this->delete(route('admin.tags.destroy', $tag))->assertSessionHasNoErrors();

        $this->assertSame(0, Tag::count());
    }
}
