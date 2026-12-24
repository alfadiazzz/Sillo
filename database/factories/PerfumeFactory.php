<?php

namespace Database\Factories;

use App\Models\Perfume;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Perfume>
 */
class PerfumeFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'name' => 'Parfum '.fake()->word(),
            'slug' => fake()->unique()->slug(),
            'brand' => 'Merek Contoh',
            'is_visible' => true,
        ];
    }
}
