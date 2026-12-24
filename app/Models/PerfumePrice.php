<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $size persepuluh ml
 * @property int $price rupiah
 */
#[Fillable(['size', 'price'])]
class PerfumePrice extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['size' => 'integer', 'price' => 'integer'];
    }
}
