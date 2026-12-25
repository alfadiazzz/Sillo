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

    /**
     * Perkiraan pemakaian per ukuran yang ditulis pemilik. Kosong berarti tidak ditampilkan.
     *
     * @return array<int|string, string>
     */
    public static function usageEstimates(): array
    {
        return (array) (static::query()->find('usage_estimates')->value ?? []);
    }
}
