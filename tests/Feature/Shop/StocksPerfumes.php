<?php

namespace Tests\Feature\Shop;

use App\Enums\TagType;
use App\Models\Bottle;
use App\Models\Perfume;
use App\Models\Tag;
use App\Models\User;
use App\Services\Stock\BottleData;
use App\Services\Stock\StockService;

trait StocksPerfumes
{
    /**
     * @param  array<string, mixed>  $attributes
     * @param  array<int, int>  $prices
     * @param  list<string>  $scents
     */
    private function perfume(array $attributes = [], array $prices = [20 => 40_000], int $remaining = 500, array $scents = []): Perfume
    {
        $perfume = Perfume::factory()->create($attributes);

        foreach ($prices as $size => $price) {
            $perfume->prices()->create(['size' => $size, 'price' => $price]);
        }

        $this->tag($perfume, TagType::Scent, $scents);
        $this->bottle($perfume, $remaining);

        return $perfume;
    }

    private function bottle(Perfume $perfume, int $remaining, int $initial = 1000, ?string $batch = null): Bottle
    {
        return app(StockService::class)->receiveBottle(
            $perfume,
            new BottleData($initial, $remaining, 1_234_567, $batch),
            User::factory()->admin()->create(),
        );
    }

    /** @param  list<string>  $names */
    private function tag(Perfume $perfume, TagType $type, array $names): void
    {
        foreach ($names as $name) {
            $perfume->tags()->attach(Tag::firstOrCreate(['type' => $type, 'name' => $name]));
        }
    }
}
