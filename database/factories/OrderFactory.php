<?php

namespace Database\Factories;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Perfume;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Order>
 */
class OrderFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return ['number' => Str::upper(Str::random(12))];
    }

    public function withItem(Perfume $perfume, int $size, int $quantity = 1): static
    {
        return $this->afterCreating(function (Order $order) use ($perfume, $size, $quantity) {
            (new OrderItem)->forceFill([
                'order_id' => $order->id,
                'perfume_id' => $perfume->id,
                'perfume_name' => $perfume->name,
                'size' => $size,
                'quantity' => $quantity,
                'unit_price' => 85_000,
            ])->save();
        });
    }
}
