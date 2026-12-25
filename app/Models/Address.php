<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property int $user_id
 * @property string $label
 * @property string $name
 * @property string $phone
 * @property string $address
 * @property int $destination_id
 * @property string $destination_label
 * @property string $province
 * @property bool $is_main
 */
#[Fillable(['label', 'name', 'phone', 'address', 'destination_id', 'destination_label', 'province', 'is_main'])]
class Address extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['is_main' => 'boolean'];
    }
}
