<?php

namespace App\Http\Resources\Admin;

use App\Models\Bottle;

final class BottleSummary
{
    /** @return array<string, mixed> */
    public static function make(Bottle $bottle): array
    {
        return $bottle->only([
            'id', 'perfume_id', 'initial_volume', 'remaining', 'reserved', 'purchase_price', 'batch_code', 'status',
        ]);
    }
}
