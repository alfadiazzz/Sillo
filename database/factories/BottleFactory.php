<?php

namespace Database\Factories;

use App\Models\Bottle;
use App\Models\Perfume;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * Untuk tes saja. Botol dari factory tidak punya riwayat stok, jadi aplikasi wajib memakai StockService.
 *
 * @extends Factory<Bottle>
 */
class BottleFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'perfume_id' => Perfume::factory(),
            'initial_volume' => 1000,
            'remaining' => 1000,
            'purchase_price' => 1_000_000,
        ];
    }

    public function free(int $volume): static
    {
        return $this->state(['remaining' => $volume]);
    }
}
