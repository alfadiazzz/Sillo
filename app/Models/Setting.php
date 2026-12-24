<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * @property string $key
 * @property mixed $value
 */
#[Fillable(['key', 'value'])]
class Setting extends Model
{
    protected $primaryKey = 'key';

    protected $keyType = 'string';

    public $incrementing = false;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['value' => 'json'];
    }

    /**
     * Volume yang hilang saat menuang satu decant, dalam persepuluh ml.
     */
    public static function shrinkage(): int
    {
        return (int) (static::query()->find('shrinkage')->value ?? 3);
    }
}
